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

  function safeJsonParse(raw) {
    try {
      return { ok: true, value: JSON.parse(raw) };
    } catch (_err) {
      return { ok: false, value: null };
    }
  }

  function sanitizeSnapshot(raw) {
    if (!raw || typeof raw !== "object") return createDefaultSnapshot();
    const rawTasks = Array.isArray(raw.tasks) ? raw.tasks : [];
    const tasks = [];
    const seenIds = new Set();
    rawTasks.forEach((item) => {
      if (!item || typeof item !== "object") return;
      const check = Board.validateTaskInput(item);
      if (!check.ok) return;
      const id = typeof item.id === "string" && item.id.trim() ? item.id.trim() : null;
      if (!id || seenIds.has(id)) return;
      seenIds.add(id);
      tasks.push({
        id,
        ...check.value,
        completedPomodoros: Number.isInteger(item.completedPomodoros) && item.completedPomodoros >= 0 ? item.completedPomodoros : 0,
        createdAt: typeof item.createdAt === "number" ? item.createdAt : Date.now(),
        updatedAt: typeof item.updatedAt === "number" ? item.updatedAt : Date.now(),
      });
    });
    const rawTimer = raw.timer && typeof raw.timer === "object" ? raw.timer : {};
    const d = rawTimer.durations || {};
    const cleanDurations = {
      focus: Number.isInteger(d.focus) && d.focus >= 60 && d.focus <= 7200 ? d.focus : Timer.DEFAULT_DURATIONS.focus,
      shortBreak: Number.isInteger(d.shortBreak) && d.shortBreak >= 60 && d.shortBreak <= 7200 ? d.shortBreak : Timer.DEFAULT_DURATIONS.shortBreak,
      longBreak: Number.isInteger(d.longBreak) && d.longBreak >= 60 && d.longBreak <= 7200 ? d.longBreak : Timer.DEFAULT_DURATIONS.longBreak,
    };
    const baseTimer = Timer.createTimerState({
      mode: rawTimer.mode,
      durations: cleanDurations,
      remainingSeconds: rawTimer.remainingSeconds,
      running: rawTimer.running,
      completedFocusCount: rawTimer.completedFocusCount,
      activeTaskId: rawTimer.activeTaskId,
    });
    const maxSec = baseTimer.durations[baseTimer.mode];
    const remainingSeconds = Number.isFinite(rawTimer.remainingSeconds)
      ? Math.min(maxSec, Math.max(1, Math.floor(rawTimer.remainingSeconds)))
      : maxSec;
    const hasActive = tasks.some((t) => t.id === baseTimer.activeTaskId);
    const activeTaskId = hasActive ? baseTimer.activeTaskId : null;
    return {
      timer: {
        ...baseTimer,
        remainingSeconds,
        running: false,
        activeTaskId,
      },
      tasks,
    };
  }

  function loadAppState(storage, key) {
    const store = resolveStorage(storage);
    try {
      const raw = store.getItem(key || DEFAULT_STATE_KEY);
      if (!raw) return { snapshot: createDefaultSnapshot(), warning: null };
      const parsed = safeJsonParse(raw);
      if (!parsed.ok) return { snapshot: createDefaultSnapshot(), warning: "Corrupt board JSON ignored." };
      return { snapshot: sanitizeSnapshot(parsed.value), warning: null };
    } catch (_err) {
      return { snapshot: createDefaultSnapshot(), warning: "Failed to load board state." };
    }
  }

  function saveAppState(snapshot, storage, key) {
    const store = resolveStorage(storage);
    try {
      store.setItem(key || DEFAULT_STATE_KEY, JSON.stringify(snapshot));
      return { ok: true };
    } catch (_err) {
      return { ok: false };
    }
  }

  function clearAppState(storage, key) {
    const store = resolveStorage(storage);
    store.removeItem(key || DEFAULT_STATE_KEY);
  }

  function exportBoardJson(snapshot) {
    return JSON.stringify({
      version: 1,
      exportedAt: new Date().toISOString(),
      ...snapshot,
    }, null, 2);
  }

  function importBoardJson(rawJson) {
    let parsed;
    try {
      parsed = JSON.parse(rawJson);
    } catch (_err) {
      return { ok: false, snapshot: null, error: "Invalid JSON syntax." };
    }
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.tasks)) {
      return { ok: false, snapshot: null, error: "JSON must include a tasks array." };
    }
    return { ok: true, snapshot: sanitizeSnapshot(parsed), error: null };
  }

  const api = {
    DEFAULT_STATE_KEY,
    createMemoryStorage,
    resolveStorage,
    createDefaultSnapshot,
    sanitizeSnapshot,
    loadAppState,
    saveAppState,
    clearAppState,
    exportBoardJson,
    importBoardJson,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.AppStorageState = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
