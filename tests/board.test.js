const test = require("node:test");
const assert = require("node:assert/strict");
const Timer = require("../timer.js");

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
