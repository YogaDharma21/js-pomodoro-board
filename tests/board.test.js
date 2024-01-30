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
