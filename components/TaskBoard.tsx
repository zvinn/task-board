"use client";

import { useEffect, useMemo, useState } from "react";
import type { NewTaskInput, Status, Task } from "../lib/tasks";
import {
  COLUMNS,
  STORAGE_KEY,
  addTask,
  deleteTask,
  filterTasks,
  isOverdue,
  moveTask,
  moveTaskByStep,
  parseStoredTasks,
  seedTasks,
  serializeTasks,
  tasksByStatus,
  updateTask,
} from "../lib/tasks";
import TaskCard from "./TaskCard";
import TaskForm from "./TaskForm";

export default function TaskBoard() {
  const [tasks, setTasks] = useState<Task[] | null>(null); // null = not loaded yet
  const [corrupted, setCorrupted] = useState(false);
  const [query, setQuery] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<Status | null>(null);
  // Card to re-focus after a keyboard/button move: moving a card between
  // columns unmounts it from one column and mounts it in another, which
  // would otherwise drop keyboard focus to <body>.
  const [focusTaskId, setFocusTaskId] = useState<string | null>(null);

  // Load once from localStorage. Corrupted data never crashes the app:
  // valid entries are kept, the rest are dropped, and a banner explains it.
  // Loading in an effect (not in the state initializer) is deliberate:
  // localStorage does not exist during server rendering, and reading it
  // during render would cause a hydration mismatch.
  /* eslint-disable react-hooks/set-state-in-effect -- localStorage is only
     available after mount (reading it during render would mismatch SSR),
     and the focus-restore effect below clears its own one-shot flag. */
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw === null) {
        setTasks(seedTasks());
        return;
      }
      const { tasks: parsed, corrupted: wasCorrupted } = parseStoredTasks(raw);
      setCorrupted(wasCorrupted);
      setTasks(parsed);
    } catch {
      setCorrupted(true);
      setTasks([]);
    }
  }, []);

  // Persist on every change, but only after the initial load.
  useEffect(() => {
    if (tasks === null) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, serializeTasks(tasks));
    } catch {
      // Storage full / unavailable (e.g. private mode): the board still works in memory.
    }
  }, [tasks]);

  const visibleTasks = useMemo(
    () => (tasks === null ? [] : filterTasks(tasks, query)),
    [tasks, query],
  );

  function handleAdd(input: NewTaskInput) {
    setTasks((prev) => (prev === null ? prev : addTask(prev, input)));
    setShowAddForm(false);
  }

  function handleEdit(input: NewTaskInput) {
    if (!editingTask) return;
    setTasks((prev) => (prev === null ? prev : updateTask(prev, editingTask.id, input)));
    setEditingTask(null);
  }

  // After a keyboard/button move, put focus back on the moved card.
  useEffect(() => {
    if (focusTaskId === null) return;
    const el = document.querySelector<HTMLElement>(
      `[data-task-id="${CSS.escape(focusTaskId)}"]`,
    );
    el?.focus();
    setFocusTaskId(null);
  }, [tasks, focusTaskId]);
  /* eslint-enable react-hooks/set-state-in-effect */

  function handleMove(id: string, direction: -1 | 1) {
    setTasks((prev) => (prev === null ? prev : moveTaskByStep(prev, id, direction)));
    setFocusTaskId(id);
  }

  if (tasks === null) {
    return <p className="py-12 text-center text-sm text-zinc-500">Loading your tasks…</p>;
  }

  const total = tasks.length;
  const shown = visibleTasks.length;
  const overdueCount = tasks.filter((t) => isOverdue(t)).length;

  return (
    <div className="flex flex-col gap-4">
      {corrupted && (
        <div role="alert" className="flex items-start justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-900/30 dark:text-amber-100">
          <p>
            Your saved tasks were corrupted, so the board started fresh (any
            valid tasks were kept). Your changes will overwrite the bad data.
          </p>
          <button
            type="button"
            onClick={() => setCorrupted(false)}
            aria-label="Dismiss corruption notice"
            className="shrink-0 rounded px-2 py-1 font-medium hover:bg-amber-100 focus:outline-none focus:ring-2 focus:ring-amber-600 dark:hover:bg-amber-900/60"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label htmlFor="task-search" className="sr-only">
          Search tasks
        </label>
        <input
          id="task-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search tasks…"
          className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/20 sm:max-w-sm dark:border-zinc-700 dark:bg-zinc-900"
        />
        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          aria-expanded={showAddForm}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:ring-offset-2 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
        >
          {showAddForm ? "Close form" : "+ Add task"}
        </button>
        <p className="text-sm text-zinc-500 sm:ml-auto" aria-live="polite">
          {query ? `Showing ${shown} of ${total} tasks` : `${total} task${total === 1 ? "" : "s"}`}
          {overdueCount > 0 && (
            <span className="ml-2 font-medium text-red-600 dark:text-red-400">
              {overdueCount} overdue
            </span>
          )}
        </p>
      </div>

      {showAddForm && (
        <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
          <TaskForm submitLabel="Add task" onSubmit={handleAdd} onCancel={() => setShowAddForm(false)} />
        </div>
      )}

      {editingTask && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Edit ${editingTask.title}`}
        >
          <div className="mt-16 w-full max-w-md rounded-lg bg-white p-4 shadow-xl dark:bg-zinc-900">
            <h2 className="mb-3 text-lg font-semibold">Edit task</h2>
            <TaskForm
              initial={editingTask}
              submitLabel="Save changes"
              onSubmit={handleEdit}
              onCancel={() => setEditingTask(null)}
            />
          </div>
        </div>
      )}

      {shown === 0 && total > 0 ? (
        <p className="rounded-lg border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-zinc-500 dark:border-zinc-700">
          No tasks match “{query}”.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {COLUMNS.map((column) => {
            const columnTasks = tasksByStatus(visibleTasks, column.id);
            const isDropTarget = dropTarget === column.id;
            return (
              <section
                key={column.id}
                aria-label={`${column.title} column, ${columnTasks.length} tasks`}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  setDropTarget(column.id);
                }}
                onDragLeave={() => setDropTarget((t) => (t === column.id ? null : t))}
                onDrop={(e) => {
                  e.preventDefault();
                  const id = e.dataTransfer.getData("text/plain") || draggingId;
                  if (id) {
                    setTasks((prev) => (prev === null ? prev : moveTask(prev, id, column.id)));
                  }
                  setDraggingId(null);
                  setDropTarget(null);
                }}
                className={`flex min-h-64 flex-col gap-3 rounded-xl border p-3 transition-colors ${
                  isDropTarget
                    ? "border-zinc-900 bg-zinc-100 dark:border-zinc-100 dark:bg-zinc-800"
                    : "border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950"
                }`}
              >
                <h2 className="flex items-center justify-between px-1 text-sm font-semibold">
                  {column.title}
                  <span className="rounded-full bg-zinc-200 px-2 py-0.5 text-xs font-medium dark:bg-zinc-800">
                    {columnTasks.length}
                  </span>
                </h2>

                {columnTasks.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-zinc-300 px-3 py-6 text-center text-xs text-zinc-500 dark:border-zinc-700">
                    {query ? "No matching tasks" : "Drop tasks here"}
                  </p>
                ) : (
                  columnTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onEdit={setEditingTask}
                      onDelete={(id) => setTasks((prev) => (prev === null ? prev : deleteTask(prev, id)))}
                      onMove={handleMove}
                      onDragStart={setDraggingId}
                      onDragEnd={() => {
                        setDraggingId(null);
                        setDropTarget(null);
                      }}
                    />
                  ))
                )}
              </section>
            );
          })}
        </div>
      )}

      <p className="text-xs text-zinc-500">
        Keyboard: focus a card and press ← / → to move it between columns. Drag
        and drop works with a mouse or touch. Tasks are saved in your browser
        (localStorage).
      </p>
    </div>
  );
}
