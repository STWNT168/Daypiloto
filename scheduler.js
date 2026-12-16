(function (root, factory) {
  const scheduler = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = scheduler;
  root.DayPilotScheduler = scheduler;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const priorities = { critical: 0, high: 1, medium: 2, low: 3 };

  function toMinutes(value) {
    const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(value || ""));
    return match ? Number(match[1]) * 60 + Number(match[2]) : null;
  }

  function fromMinutes(value) {
    return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
  }

  function scheduleTasks(tasks, options) {
    const date = options.date;
    const start = toMinutes(options.start);
    const end = toMinutes(options.end);
    const maxBlock = Math.max(15, Number(options.maxBlock) || 90);
    if (!date || start === null || end === null || start >= end) {
      throw new RangeError("A valid date and increasing planning window are required.");
    }

    const eligible = tasks.filter(task => !task.done && (!task.due || task.due <= date));
    const fixed = eligible.filter(task => Boolean(task.fixed || task.time) && (!task.due || task.due === date));
    const flexible = eligible.filter(task => !fixed.includes(task));
    const warnings = [];
    const occupied = [];

    fixed.forEach(task => {
      const taskStart = toMinutes(task.time);
      const duration = Math.max(5, Math.min(480, Number(task.duration) || 30));
      if (taskStart === null) {
        warnings.push({ task, reason: "invalid-time" });
        return;
      }
      const taskEnd = taskStart + duration;
      if (taskEnd > 1440) {
        warnings.push({ task, reason: "outside-day" });
        return;
      }
      if (taskStart < start || taskEnd > end) warnings.push({ task, reason: "outside-window" });
      occupied.push({ task, start: taskStart, end: taskEnd, fixed: true });
    });

    occupied.sort((a, b) => a.start - b.start || a.end - b.end);
    const conflicts = [];
    for (let i = 0; i < occupied.length; i++) {
      for (let j = i + 1; j < occupied.length && occupied[j].start < occupied[i].end; j++) {
        conflicts.push({ first: occupied[i].task, second: occupied[j].task });
      }
    }

    const ordered = flexible.sort((a, b) =>
      (priorities[a.priority] ?? priorities.medium) - (priorities[b.priority] ?? priorities.medium) ||
      String(a.due || "9999-12-31").localeCompare(String(b.due || "9999-12-31")) ||
      String(a.created_at || "").localeCompare(String(b.created_at || "")) ||
      String(a.id).localeCompare(String(b.id))
    );
    const suggestions = [];
    const unscheduled = [];

    ordered.forEach(task => {
      let remaining = Math.max(5, Math.min(480, Number(task.duration) || 30));
      const allowSplit = Boolean(task.allowSplit);
      let placed = 0, taskCursor = start;
      while (remaining > 0) {
        let cursor = taskCursor;
        let slot = null;
        for (const block of occupied) {
          if (block.end <= cursor || block.start >= end) continue;
          const capacity = Math.min(end, block.start) - cursor;
          if (capacity > 0) {
            const chunk = allowSplit ? Math.min(remaining, maxBlock, capacity) : remaining;
            if (capacity >= chunk) {
              slot = { task, start: cursor, end: cursor + chunk, fixed: false };
              break;
            }
          }
          cursor = Math.max(cursor, block.end);
          if (cursor >= end) break;
        }
        if (!slot && cursor < end) {
          const capacity = end - cursor;
          const chunk = allowSplit ? Math.min(remaining, maxBlock, capacity) : remaining;
          if (capacity >= chunk) slot = { task, start: cursor, end: cursor + chunk, fixed: false };
        }
        if (!slot) break;
        occupied.push(slot);
        occupied.sort((a, b) => a.start - b.start || a.end - b.end);
        suggestions.push(slot);
        taskCursor = slot.end;
        remaining -= slot.end - slot.start;
        placed += slot.end - slot.start;
        if (!allowSplit) break;
      }
      if (remaining > 0) unscheduled.push({ task, remaining, placed, reason: placed ? "partial-capacity" : "no-free-slot" });
    });

    return {
      date,
      items: [...occupied.filter(block => block.start < end && block.end > start)]
        .sort((a, b) => a.start - b.start || a.end - b.end)
        .map(block => ({ ...block, startTime: fromMinutes(block.start), endTime: fromMinutes(block.end) })),
      suggestions: suggestions.map(block => ({ ...block, startTime: fromMinutes(block.start), endTime: fromMinutes(block.end) })),
      unscheduled,
      conflicts,
      warnings
    };
  }

  return { scheduleTasks, toMinutes, fromMinutes };
});
