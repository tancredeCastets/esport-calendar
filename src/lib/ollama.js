const BASE = "http://localhost:11434";

// ─── Prompt système ───────────────────────────────

const CURRENT_YEAR = new Date().getFullYear();

const SYSTEM_PROMPT = `You are an esport schedule extractor.
Extract all match and tournament events from the given content.
Return ONLY a valid JSON array — no explanation, no markdown, no code blocks.

Each object must have these exact fields:
  - game:       string or null  (the video game being played — if you cannot identify it clearly, use null)
  - myTeam:     string or null  (the team that OWNS this schedule — provided by the user, never put it in the "team" field)
  - team:       string or null  (the OPPONENT team only — never the user's own team)
  - tournament: string or null  (event or tournament name)
  - date:       string  (ISO format YYYY-MM-DDTHH:MM — if the year is not specified, use ${CURRENT_YEAR})
  - end:        string or null  (ISO format if end time is available)

IMPORTANT RULES:
- If the user says their team is "Solary", then myTeam="Solary" and team=the opponent (never "Solary").
- If the year is missing, always use ${CURRENT_YEAR}, never a past year.
- If you cannot clearly identify the game, set game to null — do not guess.
- If no events are found, return [].`;

// ─── Modèles disponibles ──────────────────────────

export async function getModels() {
  const r = await fetch(`${BASE}/api/tags`);
  if (!r.ok) throw new Error("Ollama inaccessible sur http://localhost:11434");
  const data = await r.json();
  return data.models || [];
}

export function isVisionModel(name) {
  return ["llava", "moondream", "bakllava", "minicpm-v", "vision"].some(
    (k) => name.toLowerCase().includes(k)
  );
}

// ─── Appel API ────────────────────────────────────

async function chat(model, userContent, images = null) {
  const message = { role: "user", content: userContent };
  if (images) message.images = images;

  const r = await fetch(`${BASE}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        message,
      ],
      stream: false,
    }),
  });

  if (!r.ok) throw new Error(`Erreur Ollama: ${r.status}`);
  const data = await r.json();
  return data.message?.content || "";
}

// ─── Parse la réponse JSON ────────────────────────

function parseMatches(content) {
  const match = content.match(/\[[\s\S]*\]/);
  if (!match) return [];
  try {
    return JSON.parse(match[0]);
  } catch {
    return [];
  }
}

// ─── Analyse texte ────────────────────────────────

export async function analyzeText(text, model, myTeam = null) {
  const truncated = text.slice(0, 30000);
  const teamLine = myTeam
    ? `The schedule belongs to the team "${myTeam}". Set myTeam="${myTeam}" for every event. The "team" field must only contain the OPPONENT, never "${myTeam}".`
    : "";
  const prompt = `${teamLine}\nExtract the match schedule from the following content:\n\n${truncated}`;
  const content = await chat(model, prompt);
  return parseMatches(content);
}

// ─── Analyse image ────────────────────────────────

export async function analyzeImage(base64, model, myTeam = null) {
  const year = new Date().getFullYear();
  const teamLine = myTeam
    ? `This schedule belongs to the team "${myTeam}". For every event set myTeam="${myTeam}". The "team" field must only contain the OPPONENT name, never "${myTeam}".`
    : "";

  const prompt = `${teamLine}
Read this esport schedule image carefully. Scan every single row.

For each event, look for:
- DATE: written as "DD/MM" or day abbreviations like "MAR.", "JEU.", "VEN.", "SAM.", "DIM.", "LUN.", "MER." followed by a date. Year = ${year}.
- TIME: written as "HH:MM" or "HHhMM" or "19H00" style. Convert to HH:MM.
- TOURNAMENT: usually the largest or colored text on the row (e.g. "LFL SPRING - PLAYOFFS", "FNCS DIV 1", "TPC #1 - DAY 1").
- OPPONENT: text after "vs." or "vs" on the row. If none visible, set null.
- GAME: identify from logos or context (Fortnite=F logo, League of Legends=diamond logo, Teamfight Tactics=TFT). If unsure, set null.

Do not skip any row. Do not invent data. If a field is not visible, use null.
Return the JSON array only.`;

  const content = await chat(model, prompt, [base64]);
  return parseMatches(content);
}

// ─── Récupération URL ─────────────────────────────
// Passe par le service worker pour contourner le CORS.

export function fetchPageText(url) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ type: "FETCH_URL", url }, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      if (!response?.ok) {
        reject(new Error(response?.error || "Impossible de récupérer l'URL"));
        return;
      }
      const parser = new DOMParser();
      const doc = parser.parseFromString(response.text, "text/html");
      doc.querySelectorAll("script, style, nav, footer, aside").forEach((el) => el.remove());
      const text = doc.body?.textContent?.replace(/\s+/g, " ").trim() || "";
      resolve(text);
    });
  });
}
