// ─── Modèles disponibles ──────────────────────────

// ─── Récupère les modèles disponibles via l'API ───

export async function fetchClaudeModels(apiKey) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(
      { type: "FETCH_CLAUDE_MODELS", apiKey },
      (response) => {
        if (chrome.runtime.lastError) { reject(new Error(chrome.runtime.lastError.message)); return; }
        if (!response?.ok)            { reject(new Error(response?.error || "Erreur API")); return; }
        resolve(response.models);
      }
    );
  });
}

// ─── Prompt système ───────────────────────────────

const CURRENT_YEAR = new Date().getFullYear();

const SYSTEM_PROMPT = `You are an esport schedule extractor.
Extract all match and tournament events from the given content.
Return ONLY a valid JSON array — no explanation, no markdown, no code blocks.

Each object must have these exact fields:
  - game:       string or null  (the video game — identify from logos, icons, or text; common ones: "Valorant", "League of Legends", "CS2", "Fortnite", "Rocket League", "Super Smash Bros")
  - myTeam:     string or null  (the team that OWNS this schedule — provided by the user, never put it in the "team" field)
  - team:       string or null  (the OPPONENT team only — never the user's own team)
  - tournament: string or null  (event or tournament name, e.g. "LFL Spring - Playoffs", "FNCS DIV 1 - JOUR 1")
  - date:       string          (ISO format YYYY-MM-DDTHH:MM — if year not specified use ${CURRENT_YEAR})
  - end:        string or null  (ISO end time if available)

IMPORTANT RULES:
- If the user says their team is "Solary", then myTeam="Solary" and team=the opponent (never "Solary").
- If the year is missing, always use ${CURRENT_YEAR}.
- For game logos: F logo = Fortnite, diamond/hexagon = League of Legends, radiant logo = Valorant, rocket car = Rocket League, smash ball = Super Smash Bros.
- If no events are found, return [].`;

// ─── Appel API via le service worker ─────────────

async function callClaude(apiKey, model, userContent) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(
      { type: "CALL_CLAUDE_API", apiKey, model, system: SYSTEM_PROMPT, userContent },
      (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        if (!response?.ok) {
          reject(new Error(response?.error || "Erreur API Claude"));
          return;
        }
        resolve(response.content);
      }
    );
  });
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

export async function analyzeText(text, apiKey, model, myTeam = null) {
  const truncated = text.slice(0, 30000);
  const teamLine  = myTeam
    ? `The schedule belongs to the team "${myTeam}". Set myTeam="${myTeam}" for every event. The "team" field must only contain the OPPONENT, never "${myTeam}".`
    : "";
  const prompt = `${teamLine}\nExtract the match schedule from the following content:\n\n${truncated}`;
  const content = await callClaude(apiKey, model, prompt);
  return parseMatches(content);
}

// ─── Analyse image ────────────────────────────────

export async function analyzeImage(base64, apiKey, model, myTeam = null) {
  const teamLine = myTeam
    ? `This schedule belongs to the team "${myTeam}". Set myTeam="${myTeam}" for every event. The "team" field must only contain the OPPONENT, never "${myTeam}".`
    : "";

  const prompt = `${teamLine}
Analyze this esport weekly schedule image carefully. Extract every match/event visible.

For each row or event block, extract:
- DATE: look for day labels (LUNDI, MARDI, etc. or MON, TUE, etc.) with a date like "04.05". Year = ${CURRENT_YEAR}.
- TIME: written as "HH:MM" or "HHhMM" or "HH:00". Convert to HH:MM.
- TOURNAMENT: the event name shown (e.g. "FNCS DIV 1 - JOUR 1", "LFL SPRING - PLAYOFFS").
- GAME: identify from logos or context. F logo = Fortnite, smash ball = Super Smash Bros, diamond = League of Legends.
- OPPONENT: text after "VS." if visible. Otherwise null.

Return the JSON array only. Do not skip any event.`;

  const userContent = [
    {
      type:   "image",
      source: { type: "base64", media_type: "image/jpeg", data: base64 },
    },
    { type: "text", text: prompt },
  ];

  const content = await callClaude(apiKey, model, userContent);
  return parseMatches(content);
}

// ─── Récupération URL (via service worker) ────────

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
      const doc    = parser.parseFromString(response.text, "text/html");
      doc.querySelectorAll("script, style, nav, footer, aside").forEach((el) => el.remove());
      const text = doc.body?.textContent?.replace(/\s+/g, " ").trim() || "";
      resolve(text);
    });
  });
}
