const isChrome = typeof chrome !== "undefined" && chrome.storage;

export function loadMatches() {
  return new Promise((resolve) => {
    if (isChrome) {
      chrome.storage.local.get(["matches"], (result) => resolve(result.matches || []));
    } else {
      const raw = localStorage.getItem("matches");
      resolve(raw ? JSON.parse(raw) : []);
    }
  });
}

export function saveMatches(matches) {
  if (isChrome) {
    chrome.storage.local.set({ matches });
  } else {
    localStorage.setItem("matches", JSON.stringify(matches));
  }
}

export function loadCustomGames() {
  return new Promise((resolve) => {
    if (isChrome) {
      chrome.storage.local.get(["customGames"], (result) => resolve(result.customGames || []));
    } else {
      const raw = localStorage.getItem("customGames");
      resolve(raw ? JSON.parse(raw) : []);
    }
  });
}

export function saveCustomGames(games) {
  if (isChrome) {
    chrome.storage.local.set({ customGames: games });
  } else {
    localStorage.setItem("customGames", JSON.stringify(games));
  }
}

export function loadMyTeams() {
  return new Promise((resolve) => {
    if (isChrome) {
      chrome.storage.local.get(["myTeams"], (result) => resolve(result.myTeams || []));
    } else {
      const raw = localStorage.getItem("myTeams");
      resolve(raw ? JSON.parse(raw) : []);
    }
  });
}

export function saveMyTeams(teams) {
  if (isChrome) {
    chrome.storage.local.set({ myTeams: teams });
  } else {
    localStorage.setItem("myTeams", JSON.stringify(teams));
  }
}
