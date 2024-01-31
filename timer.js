(function (root) {
  "use strict";

  const DEFAULT_DURATIONS = {
    focus: 25 * 60,
    shortBreak: 5 * 60,
    longBreak: 15 * 60,
  };

  function createTimerState(options) {
    const opts = options || {};
    const durations = { ...DEFAULT_DURATIONS, ...(opts.durations || {}) };
    const mode = durations[opts.mode] ? opts.mode : "focus";
    return {
      mode,
      durations,
      remainingSeconds: typeof opts.remainingSeconds === "number" ? opts.remainingSeconds : durations[mode],
      running: Boolean(opts.running),
      completedFocusCount: Number.isInteger(opts.completedFocusCount) ? opts.completedFocusCount : 0,
      longBreakInterval: Number.isInteger(opts.longBreakInterval) && opts.longBreakInterval > 0 ? opts.longBreakInterval : 4,
      activeTaskId: opts.activeTaskId || null,
    };
  }

  function formatClock(totalSeconds) {
    const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return String(mins).padStart(2, "0") + ":" + String(secs).padStart(2, "0");
  }

  function startTimer(state) {
    return { ...state, running: true };
  }

  function pauseTimer(state) {
    return { ...state, running: false };
  }

  function resetTimer(state) {
    return { ...state, running: false, remainingSeconds: state.durations[state.mode] };
  }

  function switchMode(state, mode) {
    if (!state.durations[mode]) return state;
    return {
      ...state,
      mode,
      running: false,
      remainingSeconds: state.durations[mode],
    };
  }

  function resolveNextMode(mode, nextFocusCount, interval) {
    if (mode !== "focus") return "focus";
    return nextFocusCount % interval === 0 ? "longBreak" : "shortBreak";
  }

  function tickTimer(state) {
    if (!state.running) {
      return { state, event: null, completedTaskId: null };
    }
    const nextSec = state.remainingSeconds - 1;
    if (nextSec > 0) {
      return { state: { ...state, remainingSeconds: nextSec }, event: "tick", completedTaskId: null };
    }
    if (state.mode === "focus") {
        const nextCount = state.completedFocusCount + 1;
        const nextMode = resolveNextMode("focus", nextCount, state.longBreakInterval);
        return {
          state: { ...state, mode: nextMode, running: false, remainingSeconds: state.durations[nextMode], completedFocusCount: nextCount },
          event: "focus-complete",
          completedTaskId: state.activeTaskId,
        };
    }
    return {
      state: { ...state, mode: "focus", running: false, remainingSeconds: state.durations.focus },
      event: "break-complete",
      completedTaskId: null,
    };
  }

  function skipPhase(state) {
    const nextMode = resolveNextMode(state.mode, state.completedFocusCount + 1, state.longBreakInterval);
    return {
      ...state,
      mode: nextMode,
      running: false,
      remainingSeconds: state.durations[nextMode],
    };
  }

  function clampMinutes(raw, fallbackMinutes) {
    const n = Math.floor(Number(raw));
    if (!Number.isFinite(n) || n < 1) return fallbackMinutes;
    return Math.min(120, n);
  }

  function updateDurations(state, minutesMap) {
    const m = minutesMap || {};
    const durations = {
      focus: clampMinutes(m.focus, Math.round(state.durations.focus / 60)) * 60,
      shortBreak: clampMinutes(m.shortBreak, Math.round(state.durations.shortBreak / 60)) * 60,
      longBreak: clampMinutes(m.longBreak, Math.round(state.durations.longBreak / 60)) * 60,
    };
    return {
      ...state,
      durations,
      remainingSeconds: state.running ? state.remainingSeconds : durations[state.mode],
    };
  }

  function assignActiveTask(state, taskId) {
    return { ...state, activeTaskId: taskId || null };
  }

  const api = {
    DEFAULT_DURATIONS,
    createTimerState,
    formatClock,
    startTimer,
    pauseTimer,
    resetTimer,
    switchMode,
    resolveNextMode,
    tickTimer,
    skipPhase,
    updateDurations,
    assignActiveTask,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.PomodoroTimer = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
