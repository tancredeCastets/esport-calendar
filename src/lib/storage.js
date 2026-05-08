const isChrome = typeof chrome !== "undefined" && chrome.storage;

// ─── Tableau ──────────────────────────────────────

function load(key) {
  return new Promise((resolve) => {
    if (isChrome) {
      chrome.storage.local.get([key], (result) => resolve(result[key] ?? []));
    } else {
      const raw = localStorage.getItem(key);
      resolve(raw ? JSON.parse(raw) : []);
    }
  });
}

// ─── Objet ────────────────────────────────────────

function loadObj(key) {
  return new Promise((resolve) => {
    if (isChrome) {
      chrome.storage.local.get([key], (result) => resolve(result[key] ?? {}));
    } else {
      const raw = localStorage.getItem(key);
      resolve(raw ? JSON.parse(raw) : {});
    }
  });
}

function save(key, value) {
  if (isChrome) {
    chrome.storage.local.set({ [key]: value });
  } else {
    localStorage.setItem(key, JSON.stringify(value));
  }
}

export const loadMatches      = () => load("matches");
export const saveMatches      = (v) => save("matches", v);
export const loadCustomGames  = () => load("customGames");
export const saveCustomGames  = (v) => save("customGames", v);
export const loadMyTeams      = () => load("myTeams");
export const saveMyTeams      = (v) => save("myTeams", v);

// ─── Paramètres jeux & équipes ────────────────────

export const loadGameSettings = () => loadObj("gameSettings");
export const saveGameSettings = (v) => save("gameSettings", v);
export const loadTeamSettings = () => loadObj("teamSettings");
export const saveTeamSettings = (v) => save("teamSettings", v);

// ─── Paramètres API ───────────────────────────────

const DEFAULT_API_SETTINGS = {
  provider:     "ollama",
  apiKey:       "",
  claudeModel:  "claude-haiku-4-5-20250514",
};

export function loadApiSettings() {
  return new Promise((resolve) => {
    if (isChrome) {
      chrome.storage.local.get(["apiSettings"], (r) =>
        resolve(r.apiSettings ?? DEFAULT_API_SETTINGS)
      );
    } else {
      const raw = localStorage.getItem("apiSettings");
      resolve(raw ? JSON.parse(raw) : DEFAULT_API_SETTINGS);
    }
  });
}

export const saveApiSettings = (v) => save("apiSettings", v);
