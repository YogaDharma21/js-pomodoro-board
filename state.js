(function (root) {
  "use strict";

  const Timer =
    typeof module !== "undefined" && module.exports
      ? require("./timer.js")
      : root.PomodoroTimer;
  const Board =
    typeof module !== "undefined" && module.exports
      ? require("./board.js")
      : root.TaskBoard;

  const DEFAULT_STATE_KEY = "pomodoro_board_v1";

  function createMemoryStorage() {
    const store = new Map();
    return {
      getItem(k) { return store.has(k) ? store.get(k) : null; },
      setItem(k, v) { store.set(k, String(v)); },
      removeItem(k) { store.delete(k); },
    };
  }

  function resolveStorage(customStorage) {
    if (customStorage) return customStorage;
    try {
      if (typeof localStorage !== "undefined") return localStorage;
    } catch (_err) {
      return createMemoryStorage();
    }
    return createMemoryStorage();
  }

  function createDefaultSnapshot() {
    return {
      timer: Timer.createTimerState(),
      tasks: [],
    };
  }

  const api = {
    DEFAULT_STATE_KEY,
    createMemoryStorage,
    resolveStorage,
    createDefaultSnapshot,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.AppStorageState = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
