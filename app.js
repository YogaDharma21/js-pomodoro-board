(function (root) {
  "use strict";

  function initApp() {
    if (typeof document === "undefined") return;
    const Timer = root.PomodoroTimer;
    const Board = root.TaskBoard;
    const State = root.AppStorageState;
    if (!Timer || !Board || !State) return;

    let appState = State.loadAppState().snapshot;
    let filters = { query: "", priority: "all", sortByPriority: false };
    let intervalId = null;

    const phaseBtns = Array.from(document.querySelectorAll("[data-phase]"));
    const clockEl = document.getElementById("timer-clock");
    const sessionsEl = document.getElementById("timer-sessions");
    const activeBannerEl = document.getElementById("active-task-banner");
    const startBtn = document.getElementById("timer-start-btn");
    const resetBtn = document.getElementById("timer-reset-btn");
    const skipBtn = document.getElementById("timer-skip-btn");
    const durForm = document.getElementById("duration-form");
    const durFocus = document.getElementById("dur-focus");
    const durShort = document.getElementById("dur-short");
    const durLong = document.getElementById("dur-long");
    const taskForm = document.getElementById("task-form");
    const taskTitleEl = document.getElementById("task-title-input");
    const taskPrioEl = document.getElementById("task-prio-input");
    const taskEstEl = document.getElementById("task-est-input");
    const searchEl = document.getElementById("board-search");
    const prioFilterEl = document.getElementById("board-prio-filter");
    const sortPrioBtn = document.getElementById("sort-prio-btn");
    const errorEl = document.getElementById("board-error");
    const kpiBacklog = document.getElementById("kpi-backlog");
    const kpiDoing = document.getElementById("kpi-doing");
    const kpiDone = document.getElementById("kpi-done");
    const kpiPct = document.getElementById("kpi-pct");
    const countBacklog = document.getElementById("count-backlog");
    const countDoing = document.getElementById("count-doing");
    const countDone = document.getElementById("count-done");
    const colBacklog = document.getElementById("col-backlog");
    const colDoing = document.getElementById("col-doing");
    const colDone = document.getElementById("col-done");
    const exportBtn = document.getElementById("board-export-btn");
    const importInput = document.getElementById("board-import-input");
    const clearDoneBtn = document.getElementById("clear-done-btn");
    const resetBoardBtn = document.getElementById("reset-board-btn");
    const seedBtn = document.getElementById("seed-tasks-btn");

    function persist() {
      State.saveAppState(appState);
    }

    function renderTimer() {
      if (clockEl) clockEl.textContent = Timer.formatClock(appState.timer.remainingSeconds);
      if (sessionsEl) {
        sessionsEl.textContent = appState.timer.completedFocusCount + " Focus Sessions";
      }
      if (startBtn) startBtn.textContent = appState.timer.running ? "Pause" : "Start";
      phaseBtns.forEach((btn) => {
        btn.classList.toggle("is-active", btn.getAttribute("data-phase") === appState.timer.mode);
      });
      if (activeBannerEl) {
        const linked = appState.tasks.find((t) => t.id === appState.timer.activeTaskId);
        activeBannerEl.textContent = linked ? "Focused on: " + linked.title : "No task linked";
      }
      if (appState.timer.running) {
        document.title = Timer.formatClock(appState.timer.remainingSeconds) + " | Pomodoro Study Board";
      }
    }

    function stopTicker() {
      if (intervalId !== null) {
        clearInterval(intervalId);
        intervalId = null;
      }
    }

    function startTicker() {

      intervalId = setInterval(() => {
        const res = Timer.tickTimer(appState.timer);
        let tasks = appState.tasks;
        if (res.event === "focus-complete" && res.completedTaskId) {
          tasks = Board.incrementTaskPomodoro(tasks, res.completedTaskId);
        }
        appState = { ...appState, timer: res.state, tasks };
        if (!appState.timer.running) {
          stopTicker();
          persist();
        }
        renderAll();
      }, 1000);
    }

    function toggleStartPause() {
      if (appState.timer.running) {
        stopTicker();
        appState = { ...appState, timer: Timer.pauseTimer(appState.timer) };
      } else {
        appState = { ...appState, timer: Timer.startTimer(appState.timer) };
        startTicker();
      }
      persist();
      renderAll();
    }

    if (startBtn) startBtn.addEventListener("click", toggleStartPause);
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        stopTicker();
        appState = { ...appState, timer: Timer.resetTimer(appState.timer) };
        persist(); renderAll();
      });
    }
    if (skipBtn) {
      skipBtn.addEventListener("click", () => {
        stopTicker();
        appState = { ...appState, timer: Timer.skipPhase(appState.timer) };
        persist(); renderAll();
      });
    }
    phaseBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        stopTicker();
        appState = { ...appState, timer: Timer.switchMode(appState.timer, btn.getAttribute("data-phase")) };
        persist(); renderAll();
      });
    });
    renderTimer();
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", initApp);
    } else {
      initApp();
    }
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
