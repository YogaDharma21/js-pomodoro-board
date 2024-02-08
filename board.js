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
    const estimatePomodoros = Number(src.estimatePomodoros) || 1;
    return {
      ok: errors.length === 0,
      errors,
      value: { title, priority, status, estimatePomodoros },
    };
  }

  const api = {
    COLUMNS,
    PRIORITIES,
    validateTaskInput,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.TaskBoard = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
