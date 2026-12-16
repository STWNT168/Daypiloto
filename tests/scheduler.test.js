const test = require("node:test");
const assert = require("node:assert/strict");
const { scheduleTasks } = require("../scheduler.js");

const date = "2026-12-14";
const options = { date, start: "09:00", end: "13:00" };

test("keeps timed and fixed commitments unchanged and places flexible work around them", () => {
  const fixed = { id: "fixed", title: "Meeting", due: date, time: "10:00", duration: 60, priority: "high" };
  const task = { id: "task", title: "Write report", duration: 90, priority: "critical" };
  const result = scheduleTasks([fixed, task], options);
  assert.deepEqual(result.suggestions.map(item => [item.startTime, item.endTime]), [["11:00", "12:30"]]);
  assert.equal(result.items.find(item => item.task.id === fixed.id).fixed, true);
});

test("reports overlapping fixed commitments without moving them", () => {
  const result = scheduleTasks([
    { id: "a", due: date, time: "09:30", duration: 60 },
    { id: "b", due: date, fixed: true, time: "10:00", duration: 30 }
  ], options);
  assert.equal(result.conflicts.length, 1);
  assert.deepEqual(result.items.map(item => item.startTime), ["09:30", "10:00"]);
});

test("splits opted-in long tasks across available gaps and reports remaining capacity", () => {
  const result = scheduleTasks([
    { id: "fixed", due: date, time: "10:00", duration: 30 },
    { id: "long", duration: 180, allowSplit: true, priority: "high" }
  ], { date, start: "09:00", end: "12:00", maxBlock: 60 });
  assert.deepEqual(result.suggestions.map(item => [item.startTime, item.endTime]), [
    ["09:00", "10:00"], ["10:30", "11:30"], ["11:30", "12:00"]
  ]);
  assert.equal(result.unscheduled[0].remaining, 30);
});

test("does not schedule future tasks and validates planning windows", () => {
  const result = scheduleTasks([{ id: "future", due: "2026-12-15", duration: 30 }], options);
  assert.equal(result.items.length, 0);
  assert.throws(() => scheduleTasks([], { ...options, start: "13:00" }), RangeError);
});
