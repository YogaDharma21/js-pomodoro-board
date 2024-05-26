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
        sessionsEl.className = "badge phase-chip num" + (appState.timer.mode === "shortBreak" ? " is-short" : appState.timer.mode === "longBreak" ? " is-long" : "");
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
      } else {
        document.title = "Pomodoro Study Board";
      }
    }

    function renderColumn(container, items) {
      if (!container) return;
      container.innerHTML = "";
      items.forEach((task) => {
        const card = document.createElement("article");
        card.className = "task-card" + (appState.timer.activeTaskId === task.id ? " is-linked" : "");
        const title = document.createElement("div");
        title.className = "task-title";
        title.textContent = task.title;
        const meta = document.createElement("div");
        meta.className = "task-meta";
        const prio = document.createElement("span");
        prio.className = "badge prio-" + task.priority;
        prio.textContent = task.priority;
        const pomo = document.createElement("span");
        pomo.className = "num";
        pomo.textContent = task.completedPomodoros + " / " + task.estimatePomodoros + " pom";
        meta.append(prio, pomo);
        const actions = document.createElement("div");
        actions.className = "task-actions";
        if (task.status !== "backlog") {
          const backBtn = document.createElement("button");
          backBtn.type = "button";
          backBtn.className = "btn btn-sm";
          backBtn.textContent = "Back";
          backBtn.addEventListener("click", () => {
            appState = { ...appState, tasks: Board.cycleTaskStatus(appState.tasks, task.id, -1) };
            persist(); renderAll();
          });
          actions.appendChild(backBtn);
        }
        if (task.status !== "done") {
          const nextBtn = document.createElement("button");
          nextBtn.type = "button";
          nextBtn.className = "btn btn-sm";
          nextBtn.textContent = "Next";
          nextBtn.addEventListener("click", () => {
            const nextTasks = Board.cycleTaskStatus(appState.tasks, task.id, 1);
            const moved = nextTasks.find((t) => t.id === task.id);
            const nextTimer = moved && moved.status === "done" && appState.timer.activeTaskId === task.id ? Timer.assignActiveTask(appState.timer, null) : appState.timer;
            appState = { ...appState, tasks: nextTasks, timer: nextTimer };
            persist(); renderAll();
          });
          actions.appendChild(nextBtn);
          const linkBtn = document.createElement("button");
          linkBtn.type = "button";
          linkBtn.className = "btn btn-sm";
          linkBtn.textContent = appState.timer.activeTaskId === task.id ? "Unlink" : "Focus";
          linkBtn.addEventListener("click", () => {
            const targetId = appState.timer.activeTaskId === task.id ? null : task.id;
            appState = { ...appState, timer: Timer.assignActiveTask(appState.timer, targetId) };
            persist(); renderAll();
          });
          actions.appendChild(linkBtn);
        }
        const doneBtn = document.createElement("button");
        doneBtn.type = "button";
        doneBtn.className = "btn btn-sm";
        doneBtn.textContent = task.status === "done" ? "Reopen" : "Done";
        doneBtn.addEventListener("click", () => {
          const nextTasks = Board.toggleTaskDone(appState.tasks, task.id);
          const toggled = nextTasks.find((t) => t.id === task.id);
          const nextTimer = toggled && toggled.status === "done" && appState.timer.activeTaskId === task.id ? Timer.assignActiveTask(appState.timer, null) : appState.timer;
          appState = { ...appState, tasks: nextTasks, timer: nextTimer };
          persist(); renderAll();
        });
        actions.appendChild(doneBtn);
        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "btn btn-sm";
        editBtn.textContent = "Edit";
        editBtn.addEventListener("click", () => {
          const nextTitle = typeof window !== "undefined" && typeof window.prompt === "function" ? window.prompt("Task title:", task.title) : null;
          if (nextTitle === null) return;
          const res = Board.editTaskTitle(appState.tasks, task.id, nextTitle);
          if (res.ok) { appState = { ...appState, tasks: res.tasks }; persist(); renderAll(); }
        });
        actions.appendChild(editBtn);
        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "btn btn-sm";
        delBtn.textContent = "Delete";
        delBtn.addEventListener("click", () => {
          const nextTasks = Board.deleteTask(appState.tasks, task.id);
          const nextTimer = appState.timer.activeTaskId === task.id ? Timer.assignActiveTask(appState.timer, null) : appState.timer;
          appState = { ...appState, tasks: nextTasks, timer: nextTimer };
          persist(); renderAll();
        });
        actions.appendChild(delBtn);
        card.append(title, meta, actions);
        container.appendChild(card);
      });
    }

    function renderBoard() {
      const filtered = Board.filterTasks(appState.tasks, filters);
      const ordered = filters.sortByPriority ? Board.sortTasksByPriority(filtered) : filtered;
      const grouped = Board.groupTasksByColumn(ordered);
      renderColumn(colBacklog, grouped.backlog);
      renderColumn(colDoing, grouped.doing);
      renderColumn(colDone, grouped.done);
      if (countBacklog) countBacklog.textContent = String(grouped.backlog.length);
      if (countDoing) countDoing.textContent = String(grouped.doing.length);
      if (countDone) countDone.textContent = String(grouped.done.length);
      const stats = Board.computeBoardStats(appState.tasks);
      if (kpiBacklog) kpiBacklog.textContent = String(stats.backlog);
      if (kpiDoing) kpiDoing.textContent = String(stats.doing);
      if (kpiDone) kpiDone.textContent = String(stats.done);
      if (kpiPct) kpiPct.textContent = stats.completionPct + "%";
    }

    function renderAll() {
      renderTimer();
      renderBoard();
    }

    function stopTicker() {
      if (intervalId !== null) {
        clearInterval(intervalId);
        intervalId = null;
      }
    }

    function startTicker() {
      if (intervalId !== null) return;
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

    if (taskForm) {
      taskForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (errorEl) errorEl.textContent = "";
        const res = Board.addTask(appState.tasks, {
          title: taskTitleEl ? taskTitleEl.value : "",
          priority: taskPrioEl ? taskPrioEl.value : "medium",
          estimatePomodoros: taskEstEl ? taskEstEl.value : 1,
        });
        if (!res.ok) {
          if (errorEl) errorEl.textContent = res.errors.join(" ");
          return;
        }
        appState = { ...appState, tasks: res.tasks };
        persist();
        if (taskTitleEl) taskTitleEl.value = "";
        renderAll();
      });
    }

    if (searchEl) searchEl.addEventListener("input", () => { filters.query = searchEl.value; renderBoard(); });
    if (prioFilterEl) prioFilterEl.addEventListener("change", () => { filters.priority = prioFilterEl.value; renderBoard(); });

    if (durFocus) durFocus.value = String(Math.round(appState.timer.durations.focus / 60));
    if (durShort) durShort.value = String(Math.round(appState.timer.durations.shortBreak / 60));
    if (durLong) durLong.value = String(Math.round(appState.timer.durations.longBreak / 60));
    if (durForm) {
      durForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const updated = Timer.updateDurations(appState.timer, {
          focus: durFocus ? durFocus.value : 25,
          shortBreak: durShort ? durShort.value : 5,
          longBreak: durLong ? durLong.value : 15,
        });
        appState = { ...appState, timer: updated };
        persist(); renderAll();
      });
    }

    if (sortPrioBtn) {
      sortPrioBtn.addEventListener("click", () => {
        filters.sortByPriority = !filters.sortByPriority;
        sortPrioBtn.textContent = filters.sortByPriority ? "Sort: Priority (On)" : "Sort: Priority";
        renderBoard();
      });
    }

    if (exportBtn) {
      exportBtn.addEventListener("click", () => {
        const json = State.exportBoardJson(appState);
        const blob = new Blob([json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "pomodoro-board.json";
        a.click();
        URL.revokeObjectURL(url);
      });
    }
    if (importInput) {
      importInput.addEventListener("change", () => {
        const file = importInput.files && importInput.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const res = State.importBoardJson(String(reader.result || ""));
          if (!res.ok) {
            if (errorEl) errorEl.textContent = res.error;
          } else {
            stopTicker();
            appState = res.snapshot;
            persist(); renderAll();
          }
          importInput.value = "";
        };
        reader.readAsText(file);
      });
    }

    document.addEventListener("keydown", (e) => {
      const tag = e.target && e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === " ") {
        e.preventDefault();
        toggleStartPause();
      } else if (e.key.toLowerCase() === "r") {
        stopTicker();
        appState = { ...appState, timer: Timer.resetTimer(appState.timer) };
        persist(); renderAll();
      }
    });

    if (clearDoneBtn) {
      clearDoneBtn.addEventListener("click", () => {
        appState = { ...appState, tasks: Board.clearDoneTasks(appState.tasks) };
        persist(); renderAll();
      });
    }

    if (seedBtn) {
      seedBtn.addEventListener("click", () => {
        if (appState.tasks.length > 0) return;
        let tasks = appState.tasks;
        [
          { title: "Review data structures notes", priority: "high", estimatePomodoros: 2 },
          { title: "Solve 3 practice exercises", priority: "medium", estimatePomodoros: 3 },
          { title: "Clean up project README", priority: "low", estimatePomodoros: 1 },
        ].forEach((spec) => {
          const res = Board.addTask(tasks, spec);
          if (res.ok) tasks = res.tasks;
        });
        appState = { ...appState, tasks };
        persist(); renderAll();
      });
    }

    if (resetBoardBtn) {
      resetBoardBtn.addEventListener("click", () => {
        stopTicker();
        State.clearAppState();
        appState = State.createDefaultSnapshot();
        renderAll();
      });
    }
    renderAll();
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", initApp);
    } else {
      initApp();
    }
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
