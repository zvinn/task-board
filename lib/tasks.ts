export type Priority = "low" | "medium" | "high";
export type Status = "todo" | "doing" | "done";

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  status: Status;
  /** Optional due date as a local calendar date, "YYYY-MM-DD", or null. */
  dueDate: string | null;
  createdAt: number;
}

export const STORAGE_KEY = "task-board.tasks.v1";

export const COLUMNS: { id: Status; title: string }[] = [
  { id: "todo", title: "Todo" },
  { id: "doing", title: "Doing" },
  { id: "done", title: "Done" },
];

export const PRIORITIES: Priority[] = ["low", "medium", "high"];

export const PRIORITY_LABELS: Record<Priority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

export function isPriority(value: unknown): value is Priority {
  return value === "low" || value === "medium" || value === "high";
}

export function isStatus(value: unknown): value is Status {
  return value === "todo" || value === "doing" || value === "done";
}

/** Local "YYYY-MM-DD" for a Date (no UTC shift, so the date the user picked is the date compared). */
export function todayISO(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Local "YYYY-MM-DD" `days` from `from` (negative = in the past). */
export function dateISOOffset(days: number, from: Date = new Date()): string {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  return todayISO(d);
}

/** Strict calendar-date check: rejects "2026-02-30" as well as bad formats. */
export function isValidDueDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return (
    d.getFullYear() === Number(match[1]) &&
    d.getMonth() === Number(match[2]) - 1 &&
    d.getDate() === Number(match[3])
  );
}

/** Normalise an untrusted due-date value: a valid "YYYY-MM-DD", otherwise null. */
export function normalizeDueDate(value: unknown): string | null {
  if (value === undefined || value === null || value === "") return null;
  return isValidDueDate(value) ? value : null;
}

/**
 * A task is overdue when it has a due date before today and is not Done.
 * Due today is not overdue; completed tasks are never overdue.
 */
export function isOverdue(task: Task, now: Date = new Date()): boolean {
  if (!task.dueDate || task.status === "done") return false;
  return task.dueDate < todayISO(now);
}

/** "2026-12-25" -> "Dec 25, 2026" (parsed as a local date, never UTC-shifted). */
export function formatDueDate(dueDate: string): string {
  const [y, m, d] = dueDate.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** Type-guard + normaliser for one untrusted stored record. */
export function parseTask(value: unknown): Task | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  if (typeof v.id !== "string" || v.id.trim() === "") return null;
  if (typeof v.title !== "string" || v.title.trim() === "") return null;
  if (!isPriority(v.priority)) return null;
  if (!isStatus(v.status)) return null;
  return {
    id: v.id,
    title: v.title.trim(),
    description: typeof v.description === "string" ? v.description : "",
    priority: v.priority,
    status: v.status,
    // A bad due date never kills the whole task: it is normalised to null.
    dueDate: normalizeDueDate(v.dueDate),
    createdAt:
      typeof v.createdAt === "number" && Number.isFinite(v.createdAt)
        ? v.createdAt
        : 0,
  };
}

export interface ParsedStorage {
  tasks: Task[];
  /** True when the stored value was not clean JSON / not an array / lost entries. */
  corrupted: boolean;
}

/**
 * Parse a raw localStorage value without ever throwing.
 * - null (nothing stored yet) -> empty list, not corrupted.
 * - Invalid JSON, a non-array, or entries that fail validation ->
 *   the valid entries are kept, the rest are dropped, corrupted = true.
 */
export function parseStoredTasks(raw: string | null): ParsedStorage {
  if (raw === null) return { tasks: [], corrupted: false };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { tasks: [], corrupted: true };
  }
  if (!Array.isArray(parsed)) return { tasks: [], corrupted: true };
  const tasks: Task[] = [];
  let corrupted = false;
  for (const entry of parsed) {
    const task = parseTask(entry);
    if (task) tasks.push(task);
    else corrupted = true;
  }
  return { tasks, corrupted };
}

export function serializeTasks(tasks: Task[]): string {
  return JSON.stringify(tasks);
}

export function generateId(): string {
  if (
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.randomUUID === "function"
  ) {
    return globalThis.crypto.randomUUID();
  }
  return `task-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export interface NewTaskInput {
  title: string;
  description?: string;
  priority?: Priority;
  status?: Status;
  dueDate?: string | null;
}

export function createTask(
  input: NewTaskInput,
  overrides: Partial<Pick<Task, "id" | "createdAt">> = {},
): Task {
  const title = input.title.trim();
  if (title === "") throw new Error("Task title is required.");
  return {
    id: overrides.id ?? generateId(),
    title,
    description: (input.description ?? "").trim(),
    priority: input.priority ?? "medium",
    status: input.status ?? "todo",
    dueDate: normalizeDueDate(input.dueDate),
    createdAt: overrides.createdAt ?? Date.now(),
  };
}

export function addTask(tasks: Task[], input: NewTaskInput): Task[] {
  return [...tasks, createTask(input)];
}

export function updateTask(
  tasks: Task[],
  id: string,
  patch: Partial<Omit<Task, "id" | "createdAt">>,
): Task[] {
  return tasks.map((task) => {
    if (task.id !== id) return task;
    const next: Task = { ...task };
    if (patch.title !== undefined) {
      const title = patch.title.trim();
      if (title === "") throw new Error("Task title is required.");
      next.title = title;
    }
    if (patch.description !== undefined) next.description = patch.description.trim();
    if (patch.priority !== undefined) next.priority = patch.priority;
    if (patch.status !== undefined) next.status = patch.status;
    if (patch.dueDate !== undefined) next.dueDate = normalizeDueDate(patch.dueDate);
    return next;
  });
}

export function deleteTask(tasks: Task[], id: string): Task[] {
  return tasks.filter((task) => task.id !== id);
}

/**
 * Move a task to another column (appended at the end of that column).
 * Moving within the same column moves it to the end of that column.
 * Unknown ids return the list unchanged.
 */
export function moveTask(tasks: Task[], id: string, to: Status): Task[] {
  const task = tasks.find((t) => t.id === id);
  if (!task) return tasks;
  if (task.status === to) {
    // Same column: move to the end of that column's group.
    const rest = tasks.filter((t) => t.id !== id);
    return [...rest, { ...task }];
  }
  const rest = tasks.filter((t) => t.id !== id);
  const moved = { ...task, status: to };
  // Insert after the last task already in the target column, so the
  // moved card lands at the bottom of that column, not the board.
  let insertAt = rest.length;
  for (let i = rest.length - 1; i >= 0; i--) {
    if (rest[i].status === to) {
      insertAt = i + 1;
      break;
    }
  }
  return [...rest.slice(0, insertAt), moved, ...rest.slice(insertAt)];
}

export function moveTaskByStep(
  tasks: Task[],
  id: string,
  direction: -1 | 1,
): Task[] {
  const task = tasks.find((t) => t.id === id);
  if (!task) return tasks;
  const index = COLUMNS.findIndex((c) => c.id === task.status);
  const nextIndex = index + direction;
  if (nextIndex < 0 || nextIndex >= COLUMNS.length) return tasks;
  return moveTask(tasks, id, COLUMNS[nextIndex].id);
}

export function filterTasks(tasks: Task[], query: string): Task[] {
  const q = query.trim().toLowerCase();
  if (q === "") return tasks;
  return tasks.filter(
    (task) =>
      task.title.toLowerCase().includes(q) ||
      task.description.toLowerCase().includes(q),
  );
}

export function tasksByStatus(tasks: Task[], status: Status): Task[] {
  return tasks.filter((task) => task.status === status);
}

export function seedTasks(): Task[] {
  const now = Date.now();
  return [
    createTask(
      {
        title: "Welcome to Task Board",
        description: "Drag this card to Doing, or use the arrow buttons / arrow keys on a focused card.",
        priority: "medium",
        status: "todo",
        dueDate: dateISOOffset(3),
      },
      { id: "seed-welcome", createdAt: now },
    ),
    createTask(
      {
        title: "Try the search box",
        description: "Type above to filter tasks across all columns.",
        priority: "low",
        status: "doing",
        // Due yesterday on purpose, so a first-time board shows an overdue card.
        dueDate: dateISOOffset(-1),
      },
      { id: "seed-search", createdAt: now + 1 },
    ),
    createTask(
      {
        title: "Ship the first version",
        description: "Add, edit, delete and move tasks — everything is saved in localStorage.",
        priority: "high",
        status: "done",
        // Past due date, but Done tasks are never flagged overdue.
        dueDate: dateISOOffset(-2),
      },
      { id: "seed-ship", createdAt: now + 2 },
    ),
  ];
}
