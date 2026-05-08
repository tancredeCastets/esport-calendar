export function notifyBackground(matches) {
  if (typeof chrome !== "undefined" && chrome.runtime) {
    chrome.runtime.sendMessage({ type: "RESCHEDULE_ALARMS", matches }).catch(() => {});
  }
}
