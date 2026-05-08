import { loadMatches } from "./lib/storage.js";

// ─── Notifications ────────────────────────────────

function buildNotification(match, isOngoing = false) {
  const opponent = match.team ? ` vs ${match.team}` : "";
  const body = `${match.myTeam || "Ton équipe"}${opponent} · ${match.game}`;

  const title = isOngoing
    ? (match.tournament ? `🏆 ${match.tournament} — déjà en cours !` : "⚔ Match déjà en cours !")
    : (match.tournament ? `🏆 ${match.tournament} — ça commence !`   : "⚔ Match en cours !");

  return {
    type:    "basic",
    iconUrl: chrome.runtime.getURL("icons/icon48.png"),
    title,
    message: body,
  };
}

// ─── Suivi des matchs déjà notifiés ──────────────

function getNotifiedIds() {
  return new Promise((resolve) => {
    chrome.storage.local.get(["notifiedIds"], (r) => resolve(r.notifiedIds || []));
  });
}

async function markNotified(id) {
  const ids = await getNotifiedIds();
  if (!ids.includes(id)) {
    chrome.storage.local.set({ notifiedIds: [...ids, id] });
  }
}

async function clearNotified(ids) {
  const current = await getNotifiedIds();
  chrome.storage.local.set({ notifiedIds: current.filter((id) => !ids.includes(id)) });
}

// ─── Vérification des matchs en cours ────────────

async function checkOngoingMatches() {
  console.log("[ESC] checkOngoingMatches appelé");
  const matches = await loadMatches();
  const notified = await getNotifiedIds();
  const now = Date.now();

  console.log("[ESC] matches:", matches.length, "notified:", notified);

  for (const match of matches) {
    if (!match.date) continue;
    const startTime = new Date(match.date).getTime();
    if (isNaN(startTime)) continue;
    const endTime   = match.end ? new Date(match.end).getTime() : null;

    const hasStarted      = startTime <= now;
    const hasEnded        = endTime !== null && endTime < now;
    const alreadyNotified = notified.includes(match.id);

    console.log(`[ESC] match ${match.id}: hasStarted=${hasStarted} hasEnded=${hasEnded} alreadyNotified=${alreadyNotified}`);

    if (hasStarted && !hasEnded && !alreadyNotified) {
      console.log("[ESC] Envoi notif pour:", match.id);
      chrome.notifications.create(
        "ongoing-" + match.id,
        buildNotification(match, true),
        (id) => {
          if (chrome.runtime.lastError) {
            console.error("[ESC] Erreur notif:", chrome.runtime.lastError.message);
          } else {
            console.log("[ESC] Notif créée:", id);
          }
        }
      );
      markNotified(match.id);
    }

    if (hasEnded && alreadyNotified) {
      clearNotified([match.id]);
    }
  }
}

// ─── Alarmes ─────────────────────────────────────

async function rescheduleAlarms(matches) {
  const now = Date.now();
  for (const match of matches) {
    chrome.alarms.clear(match.id);
  }
  for (const match of matches) {
    if (!match.date) continue;
    const startTime = new Date(match.date).getTime();
    if (isNaN(startTime)) continue;
    if (startTime > now) {
      chrome.alarms.create(match.id, { when: startTime });
      console.log("[ESC] Alarme créée pour:", match.id, "à", new Date(startTime).toLocaleTimeString());
    }
  }
  clearNotified(matches.map((m) => m.id));
}

// ─── Événements Chrome ───────────────────────────

chrome.runtime.onInstalled.addListener(async () => {
  console.log("[ESC] onInstalled");
  const matches = await loadMatches();
  await rescheduleAlarms(matches);
  await checkOngoingMatches();
});

chrome.runtime.onStartup.addListener(async () => {
  console.log("[ESC] onStartup");
  const matches = await loadMatches();
  await rescheduleAlarms(matches);
  await checkOngoingMatches();
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "RESCHEDULE_ALARMS") {
    rescheduleAlarms(message.matches);
  }

  // Récupère une URL externe et renvoie le HTML brut (contourne le CORS)
  if (message.type === "FETCH_URL") {
    fetch(message.url)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.text();
      })
      .then((text) => sendResponse({ ok: true, text }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  // Liste les modèles Claude disponibles
  if (message.type === "FETCH_CLAUDE_MODELS") {
    (async () => {
      try {
        const r = await fetch("https://api.anthropic.com/v1/models", {
          headers: {
            "x-api-key":                               message.apiKey,
            "anthropic-version":                       "2023-06-01",
            "anthropic-dangerous-direct-browser-access": "true",
          },
        });
        const data = await r.json();
        if (data.error) { sendResponse({ ok: false, error: data.error.message }); return; }
        const models = (data.data || [])
          .filter((m) => m.id.includes("claude"))
          .map((m) => ({ id: m.id, label: m.display_name || m.id }));
        sendResponse({ ok: true, models });
      } catch (err) {
        sendResponse({ ok: false, error: err.message });
      }
    })();
    return true;
  }

  // Appel API Claude (contourne le CORS depuis le popup)
  if (message.type === "CALL_CLAUDE_API") {
    const { apiKey, model, system, userContent } = message;

    // IIFE async pour garder le port ouvert jusqu'à la réponse
    (async () => {
      try {
        const r = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "Content-Type":                            "application/json",
            "x-api-key":                               apiKey,
            "anthropic-version":                       "2023-06-01",
            "anthropic-dangerous-direct-browser-access": "true",
          },
          body: JSON.stringify({
            model,
            max_tokens: 4096,
            system:     system || "You are an esport schedule extractor. Return ONLY a valid JSON array.",
            messages:   [{ role: "user", content: userContent }],
          }),
        });

        const data = await r.json();

        if (data.error) {
          sendResponse({ ok: false, error: data.error.message });
        } else {
          sendResponse({ ok: true, content: data.content?.[0]?.text || "" });
        }
      } catch (err) {
        sendResponse({ ok: false, error: err.message });
      }
    })();

    return true; // Garde le port ouvert pendant l'async
  }
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  console.log("[ESC] Alarme déclenchée:", alarm.name);

  const matches = await loadMatches();
  const match = matches.find((m) => m.id === alarm.name);
  if (!match) return;

  chrome.notifications.create(
    match.id,
    buildNotification(match, false),
    (id) => {
      if (chrome.runtime.lastError) {
        console.error("[ESC] Erreur notif:", chrome.runtime.lastError.message);
      } else {
        console.log("[ESC] Notif créée:", id);
      }
    }
  );
  markNotified(match.id);
});
