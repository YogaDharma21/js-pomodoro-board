const test = require("node:test");
const assert = require("node:assert/strict");
const Timer = require("../timer.js");
const Board = require("../board.js");
const State = require("../state.js");

test("PomodoroTimer formats MM:SS and toggles start/pause/reset", () => {
  assert.equal(Timer.formatClock(1500), "25:00");
  assert.equal(Timer.formatClock(5), "00:05");
  assert.equal(Timer.formatClock(-9), "00:00");
  let st = Timer.createTimerState();
  st = Timer.startTimer(st);
  assert.equal(st.running, true);
  st = Timer.tickTimer(st).state;
  assert.equal(st.remainingSeconds, 1499);
  st = Timer.pauseTimer(st);
  assert.equal(Timer.tickTimer(st).event, null);
  st = Timer.resetTimer(st);
  assert.equal(st.remainingSeconds, 1500);
});

test("PomodoroTimer cycles focus->shortBreak and triggers longBreak on 4th focus", () => {
  let st = Timer.createTimerState({ remainingSeconds: 1, running: true, completedFocusCount: 0 });
  const first = Timer.tickTimer(st);
  assert.equal(first.event, "focus-complete");
  assert.equal(first.state.mode, "shortBreak");
  assert.equal(first.state.completedFocusCount, 1);
  const fourthInput = Timer.createTimerState({ remainingSeconds: 1, running: true, completedFocusCount: 3 });
  const fourth = Timer.tickTimer(fourthInput);
  assert.equal(fourth.state.mode, "longBreak");
  assert.equal(fourth.state.completedFocusCount, 4);
});

test("PomodoroTimer clamps custom durations and skips phases cleanly", () => {
  let st = Timer.createTimerState({ activeTaskId: "t1" });
  st = Timer.updateDurations(st, { focus: 0, shortBreak: 10, longBreak: 200 });
  assert.equal(st.durations.focus, 25 * 60);
  assert.equal(st.durations.shortBreak, 10 * 60);
  assert.equal(st.durations.longBreak, 120 * 60);
  st = Timer.skipPhase(st);
  assert.equal(st.mode, "shortBreak");
  assert.equal(st.activeTaskId, "t1");
});

test("TaskBoard creates, validates, and edits task titles", () => {
  assert.equal(Board.addTask([], { title: "   " }).ok, false);
  const added = Board.addTask([], { title: "Study Trees", priority: "high", estimatePomodoros: 99 }, () => "t1");
  assert.equal(added.ok, true);
  assert.equal(added.task.estimatePomodoros, 12);
  const edited = Board.editTaskTitle(added.tasks, "t1", "Study AVL Trees");
  assert.equal(edited.ok, true);
  assert.equal(edited.tasks[0].title, "Study AVL Trees");
});

test("TaskBoard moves columns, clamps status cycling, and toggles done", () => {
  let tasks = Board.addTask([], { title: "Task 1" }, () => "t1").tasks;
  assert.equal(Board.moveTask(tasks, "t1", "invalid").ok, false);
  tasks = Board.cycleTaskStatus(tasks, "t1", -1);
  assert.equal(tasks[0].status, "backlog");
  tasks = Board.cycleTaskStatus(tasks, "t1", 1);
  assert.equal(tasks[0].status, "doing");
  tasks = Board.toggleTaskDone(tasks, "t1");
  assert.equal(tasks[0].status, "done");
  tasks = Board.toggleTaskDone(tasks, "t1");
  assert.equal(tasks[0].status, "backlog");
});

test("TaskBoard groups by column, filters queries, and increments pomodoros", () => {
  let tasks = Board.addTask([], { title: "Read Ch1", priority: "low" }, () => "a").tasks;
  tasks = Board.addTask(tasks, { title: "Lab Quiz", priority: "high" }, () => "b").tasks;
  tasks = Board.moveTask(tasks, "b", "doing").tasks;
  tasks = Board.incrementTaskPomodoro(tasks, "b");
  assert.equal(tasks[1].completedPomodoros, 1);
  const grouped = Board.groupTasksByColumn(tasks);
  assert.equal(grouped.backlog.length, 1);
  assert.equal(grouped.doing.length, 1);
  assert.equal(Board.filterTasks(tasks, { query: "quiz" }).length, 1);
});

test("TaskBoard computes board statistics accurately on empty and populated lists", () => {
  assert.equal(Board.computeBoardStats([]).completionPct, 0);
  const tasks = [
    { id: "1", title: "A", status: "done", priority: "low", estimatePomodoros: 2, completedPomodoros: 2 },
    { id: "2", title: "B", status: "backlog", priority: "high", estimatePomodoros: 3, completedPomodoros: 0 },
  ];
  const stats = Board.computeBoardStats(tasks);
  assert.equal(stats.completionPct, 50);
  assert.equal(stats.totalCompletedPomodoros, 2);
});

test("TaskBoard sorts tasks descending by priority weight", () => {
  const tasks = [
    { id: "1", title: "Low", status: "backlog", priority: "low", createdAt: 1 },
    { id: "2", title: "High", status: "backlog", priority: "high", createdAt: 2 },
    { id: "3", title: "Med", status: "backlog", priority: "medium", createdAt: 3 },
  ];
  const sorted = Board.sortTasksByPriority(tasks);
  assert.deepEqual(sorted.map((t) => t.id), ["2", "3", "1"]);
});

test("AppStorageState saves and restores state using memory storage", () => {
  const mem = State.createMemoryStorage();
  const tasks = Board.addTask([], { title: "Essay" }, () => "e1").tasks;
  const snap = { timer: Timer.createTimerState({ activeTaskId: "e1", running: true }), tasks };
  assert.equal(State.saveAppState(snap, mem).ok, true);
  const loaded = State.loadAppState(mem);
  assert.equal(loaded.snapshot.tasks.length, 1);
  assert.equal(loaded.snapshot.timer.activeTaskId, "e1");
  assert.equal(loaded.snapshot.timer.running, false);
});

test("AppStorageState repairs corrupt JSON and clears stale activeTaskId", () => {
  const mem = State.createMemoryStorage();
  mem.setItem(State.DEFAULT_STATE_KEY, "{broken");
  const bad = State.loadAppState(mem);
  assert.deepEqual(bad.snapshot.tasks, []);
  assert.ok(bad.warning);
  const repaired = State.sanitizeSnapshot({
    timer: { mode: "focus", remainingSeconds: 999999, activeTaskId: "missing" },
    tasks: [],
  });
  assert.equal(repaired.timer.activeTaskId, null);
  assert.equal(repaired.timer.remainingSeconds, Timer.DEFAULT_DURATIONS.focus);
});

test("AppStorageState exports and validates JSON imports", () => {
  const snap = State.createDefaultSnapshot();
  const json = State.exportBoardJson(snap);
  const ok = State.importBoardJson(json);
  assert.equal(ok.ok, true);
  assert.equal(State.importBoardJson("{}").ok, false);
});

test("Completing a focus tick awards a pomodoro to the linked task", () => {
  let tasks = Board.addTask([], { title: "Algorithms", priority: "high" }, () => "alg1").tasks;
  let timer = Timer.createTimerState({ remainingSeconds: 1, running: true, activeTaskId: "alg1" });
  const tickRes = Timer.tickTimer(timer);
  assert.equal(tickRes.event, "focus-complete");
  if (tickRes.completedTaskId) {
    tasks = Board.incrementTaskPomodoro(tasks, tickRes.completedTaskId);
  }
  assert.equal(tasks[0].completedPomodoros, 1);
});
