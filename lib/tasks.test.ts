import { describe, expect, it } from "vitest";
import {
  addTask,
  createTask,
  deleteTask,
  filterTasks,
  formatDueDate,
  isOverdue,
  moveTask,
  moveTaskByStep,
  parseStoredTasks,
  serializeTasks,
  updateTask,
  type Task,
} from "./tasks";

function sampleTasks(): Task[] {
  return [
    createTask(
      { title: "Buy milk", description: "Oat milk", priority: "low", status: "todo" },
      { id: "a", createdAt: 1 },
    ),
    createTask(
      { title: "Write report", description: "Q4 summary", priority: "high", status: "doing" },
      { id: "b", createdAt: 2 },
    ),
    createTask(
      { title: "Ship it", priority: "medium", status: "done" },
      { id: "c", createdAt: 3 },
    ),
  ];
}

describe("createTask / addTask", () => {
  it("trims the title and defaults to medium priority in Todo", () => {
    const task = createTask({ title: "  Hello  " });
    expect(task.title).toBe("Hello");
    expect(task.priority).toBe("medium");
    expect(task.status).toBe("todo");
    expect(task.id).toBeTruthy();
  });

  it("rejects an empty title", () => {
    expect(() => createTask({ title: "   " })).toThrow("Task title is required.");
  });

  it("addTask appends without mutating the original list", () => {
    const tasks = sampleTasks();
    const next = addTask(tasks, { title: "New", priority: "high" });
    expect(next).toHaveLength(4);
    expect(next[3].title).toBe("New");
    expect(tasks).toHaveLength(3);
  });
});

describe("moveTask", () => {
  it("moves a task to another column, landing at the end of that column", () => {
    const next = moveTask(sampleTasks(), "a", "doing");
    expect(next.find((t) => t.id === "a")?.status).toBe("doing");
    // 'b' was already in Doing, so 'a' goes after it.
    expect(next.map((t) => t.id)).toEqual(["b", "a", "c"]);
  });

  it("returns the list unchanged for an unknown id", () => {
    const tasks = sampleTasks();
    expect(moveTask(tasks, "nope", "done")).toBe(tasks);
  });

  it("moveTaskByStep moves one column right and stops at the last column", () => {
    const moved = moveTaskByStep(sampleTasks(), "a", 1);
    expect(moved.find((t) => t.id === "a")?.status).toBe("doing");
    const tasks = sampleTasks();
    expect(moveTaskByStep(tasks, "c", 1)).toBe(tasks); // already Done
    expect(moveTaskByStep(tasks, "a", -1)).toBe(tasks); // already Todo
  });
});

describe("updateTask / deleteTask", () => {
  it("updates only the given fields and rejects an empty title", () => {
    const next = updateTask(sampleTasks(), "b", { title: "Write final report", priority: "low" });
    const updated = next.find((t) => t.id === "b");
    expect(updated?.title).toBe("Write final report");
    expect(updated?.priority).toBe("low");
    expect(updated?.description).toBe("Q4 summary"); // untouched
    expect(() => updateTask(sampleTasks(), "b", { title: "  " })).toThrow();
  });

  it("deleteTask removes the task and leaves the others", () => {
    const next = deleteTask(sampleTasks(), "b");
    expect(next.map((t) => t.id)).toEqual(["a", "c"]);
  });
});

describe("filterTasks", () => {
  it("matches title or description, case-insensitively, and returns all on an empty query", () => {
    const tasks = sampleTasks();
    expect(filterTasks(tasks, "")).toHaveLength(3);
    expect(filterTasks(tasks, "MILK").map((t) => t.id)).toEqual(["a"]);
    expect(filterTasks(tasks, "q4").map((t) => t.id)).toEqual(["b"]);
    expect(filterTasks(tasks, "zzz")).toHaveLength(0);
  });
});

describe("parseStoredTasks — corrupted localStorage handling", () => {
  it("returns an empty, non-corrupted list when nothing was stored", () => {
    expect(parseStoredTasks(null)).toEqual({ tasks: [], corrupted: false });
  });

  it("treats invalid JSON as corrupted and returns no tasks, without throwing", () => {
    expect(parseStoredTasks("{not json")).toEqual({ tasks: [], corrupted: true });
    expect(parseStoredTasks('"just a string"')).toEqual({ tasks: [], corrupted: true });
  });

  it("keeps valid entries, drops invalid ones, and flags corruption", () => {
    const raw = JSON.stringify([
      { id: "a", title: "Good", description: "", priority: "low", status: "todo", createdAt: 1 },
      { id: "bad", title: "", priority: "low", status: "todo" }, // empty title
      { id: "bad2", title: "Nope", priority: "urgent", status: "todo" }, // bad priority
      "not an object",
    ]);
    const { tasks, corrupted } = parseStoredTasks(raw);
    expect(corrupted).toBe(true);
    expect(tasks.map((t) => t.id)).toEqual(["a"]);
  });

  it("round-trips valid tasks through serializeTasks / parseStoredTasks", () => {
    const tasks = sampleTasks();
    const { tasks: parsed, corrupted } = parseStoredTasks(serializeTasks(tasks));
    expect(corrupted).toBe(false);
    expect(parsed).toEqual(tasks);
  });
});

describe("due dates", () => {
  // Fixed "today" (local 9 Dec 2026) so the overdue tests never go stale.
  const now = new Date(2026, 11, 9);

  it("createTask stores a valid due date and normalises empty/invalid ones to null", () => {
    expect(createTask({ title: "A", dueDate: "2026-12-25" }).dueDate).toBe("2026-12-25");
    expect(createTask({ title: "A" }).dueDate).toBeNull();
    expect(createTask({ title: "A", dueDate: "" }).dueDate).toBeNull();
    expect(createTask({ title: "A", dueDate: "2026-02-30" }).dueDate).toBeNull();
    expect(createTask({ title: "A", dueDate: "tomorrow" }).dueDate).toBeNull();
  });

  it("isOverdue is true only for unfinished tasks due before today", () => {
    const base = createTask({ title: "A" }, { id: "x", createdAt: 1 });
    expect(isOverdue({ ...base, dueDate: "2026-12-08" }, now)).toBe(true);
    expect(isOverdue({ ...base, dueDate: "2026-12-09" }, now)).toBe(false); // due today
    expect(isOverdue({ ...base, dueDate: "2026-12-10" }, now)).toBe(false);
    expect(isOverdue({ ...base, dueDate: null }, now)).toBe(false);
    expect(isOverdue({ ...base, dueDate: "2026-12-08", status: "done" }, now)).toBe(false);
  });

  it("updateTask can set and clear a due date", () => {
    const tasks = sampleTasks();
    const set = updateTask(tasks, "a", { dueDate: "2026-12-31" });
    expect(set.find((t) => t.id === "a")?.dueDate).toBe("2026-12-31");
    const cleared = updateTask(set, "a", { dueDate: null });
    expect(cleared.find((t) => t.id === "a")?.dueDate).toBeNull();
  });

  it("parseStoredTasks keeps a valid due date and normalises a bad one without dropping the task", () => {
    const raw = JSON.stringify([
      { id: "a", title: "Good", description: "", priority: "low", status: "todo", dueDate: "2026-12-25", createdAt: 1 },
      { id: "b", title: "Bad date", description: "", priority: "low", status: "todo", dueDate: "2026-13-40", createdAt: 2 },
      { id: "c", title: "No date", description: "", priority: "low", status: "todo", createdAt: 3 },
    ]);
    const { tasks, corrupted } = parseStoredTasks(raw);
    expect(corrupted).toBe(false);
    expect(tasks.map((t) => [t.id, t.dueDate])).toEqual([
      ["a", "2026-12-25"],
      ["b", null],
      ["c", null],
    ]);
  });

  it("formatDueDate renders a readable local date", () => {
    expect(formatDueDate("2026-12-25")).toBe("Dec 25, 2026");
  });
});
