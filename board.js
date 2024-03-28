(function (root) {
  "use strict";

  const COLUMNS = ["backlog", "doing", "done"];
  const PRIORITIES = ["low", "medium", "high"];
  const PRIORITY_WEIGHT = { high: 3, medium: 2, low: 1 };

  let idCounter = 0;
  function defaultIdGen() {
    idCounter += 1;
    return "tsk_" + Date.now().toString(36) + "_" + idCounter;
  }

  function validateTaskInput(input) {
    const src = input || {};
    const errors = [];
    const title = String(src.title || "").trim().replace(/\s+/g, " ").slice(0, 100);
    if (!title) errors.push("Task title is required.");
    const priority = PRIORITIES.includes(src.priority) ? src.priority : "medium";
    const status = COLUMNS.includes(src.status) ? src.status : "backlog";
    const rawEst = Math.floor(Number(src.estimatePomodoros));
    const estimatePomodoros = Number.isFinite(rawEst) ? Math.min(12, Math.max(1, rawEst)) : 1;
    return {
      ok: errors.length === 0,
      errors,
      value: { title, priority, status, estimatePomodoros },
    };
  }

  function createTask(input, idGen, nowFn) {
    const check = validateTaskInput(input);
    if (!check.ok) return { ok: false, errors: check.errors, task: null };
    const gen = typeof idGen === "function" ? idGen : defaultIdGen;
    const now = typeof nowFn === "function" ? nowFn() : Date.now();
    const task = {
      id: gen(),
      ...check.value,
      completedPomodoros: 0,
      createdAt: now,
      updatedAt: now,
    };
    return { ok: true, errors: [], task };
  }

  function addTask(tasks, input, idGen, nowFn) {
    const res = createTask(input, idGen, nowFn);
    if (!res.ok) return { ok: false, tasks, task: null, errors: res.errors };
    return { ok: true, tasks: tasks.concat(res.task), task: res.task, errors: [] };
  }

  function updateTaskById(tasks, taskId, updater, nowFn) {
    const now = typeof nowFn === "function" ? nowFn() : Date.now();
    let changed = false;
    const next = tasks.map((t) => {
      if (t.id !== taskId) return t;
      const updated = updater(t, now);
      if (!updated) return t;
      changed = true;
      return { ...updated, updatedAt: now };
    });
    return { tasks: next, changed };
  }

  function moveTask(tasks, taskId, targetStatus, nowFn) {
    if (!COLUMNS.includes(targetStatus)) return { ok: false, tasks };
    const res = updateTaskById(tasks, taskId, (t) => ({ ...t, status: targetStatus }), nowFn);
    return { ok: res.changed, tasks: res.tasks };
  }

  function cycleTaskStatus(tasks, taskId, direction, nowFn) {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return tasks;
    const idx = COLUMNS.indexOf(task.status);
    const step = direction < 0 ? -1 : 1;
    const nextIdx = Math.min(COLUMNS.length - 1, Math.max(0, idx + step));
    return moveTask(tasks, taskId, COLUMNS[nextIdx], nowFn).tasks;
  }

  function toggleTaskDone(tasks, taskId, nowFn) {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return tasks;
    const nextStatus = task.status === "done" ? "backlog" : "done";
    return moveTask(tasks, taskId, nextStatus, nowFn).tasks;
  }

  function deleteTask(tasks, taskId) {
    return tasks.filter((t) => t.id !== taskId);
  }

  function editTaskTitle(tasks, taskId, newTitle, nowFn) {
    const clean = String(newTitle || "").trim().replace(/\s+/g, " ").slice(0, 100);
    if (!clean) return { ok: false, tasks };
    const now = typeof nowFn === "function" ? nowFn() : Date.now();
    let updated = false;
    const next = tasks.map((t) => {
      if (t.id !== taskId) return t;
      updated = true;
      return { ...t, title: clean, updatedAt: now };
    });
    return { ok: updated, tasks: next };
  }

  function clearDoneTasks(tasks) {
    return tasks.filter((t) => t.status !== "done");
  }

  function incrementTaskPomodoro(tasks, taskId, nowFn) {
    const now = typeof nowFn === "function" ? nowFn() : Date.now();
    return tasks.map((t) =>
      t.id === taskId ? { ...t, completedPomodoros: (t.completedPomodoros || 0) + 1, updatedAt: now } : t
    );
  }

  function groupTasksByColumn(tasks) {
    const grouped = { backlog: [], doing: [], done: [] };
    tasks.forEach((t) => {
      if (grouped[t.status]) grouped[t.status].push(t);
    });
    return grouped;
  }

  function filterTasks(tasks, filters) {
    const f = filters || {};
    const q = String(f.query || "").trim().toLowerCase();
    return tasks.filter((t) => {
      if (f.priority && f.priority !== "all" && t.priority !== f.priority) return false;
      if (q && !t.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }

  function sortTasksByPriority(tasks) {
    return tasks.slice().sort((a, b) => {
      const diff = (PRIORITY_WEIGHT[b.priority] || 0) - (PRIORITY_WEIGHT[a.priority] || 0);
      if (diff !== 0) return diff;
      return (a.createdAt || 0) - (b.createdAt || 0);
    });
  }

  function computeBoardStats(tasks) {
    let backlog = 0;
    let doing = 0;
    let done = 0;
    let totalCompletedPomodoros = 0;
    let totalEstimatedPomodoros = 0;
    tasks.forEach((t) => {
      if (t.status === "backlog") backlog += 1;
      else if (t.status === "doing") doing += 1;
      else if (t.status === "done") done += 1;
      totalCompletedPomodoros += t.completedPomodoros || 0;
      totalEstimatedPomodoros += t.estimatePomodoros || 0;
    });
    const total = tasks.length;
    const completionPct = total > 0 ? Math.round((done / total) * 100) : 0;
    return { total, backlog, doing, done, completionPct, totalCompletedPomodoros, totalEstimatedPomodoros };
  }

  const api = {
    COLUMNS,
    PRIORITIES,
    validateTaskInput,
    createTask,
    addTask,
    moveTask,
    cycleTaskStatus,
    toggleTaskDone,
    deleteTask,
    editTaskTitle,
    clearDoneTasks,
    incrementTaskPomodoro,
    groupTasksByColumn,
    filterTasks,
    sortTasksByPriority,
    computeBoardStats,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.TaskBoard = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
