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

  const api = {
    COLUMNS,
    PRIORITIES,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.TaskBoard = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
