"use client";

import { useState } from "react";
import type { Task } from "../lib/tasks";
import { COLUMNS, PRIORITY_LABELS, formatDueDate, isOverdue } from "../lib/tasks";

const PRIORITY_STYLES: Record<Task["priority"], string> = {
  high: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200",
  medium: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200",
  low: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200",
};

interface TaskCardProps {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onMove: (id: string, direction: -1 | 1) => void;
  onDragStart: (id: string) => void;
  onDragEnd: () => void;
}

export default function TaskCard({ task, onEdit, onDelete, onMove, onDragStart, onDragEnd }: TaskCardProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const overdue = isOverdue(task);
  const columnIndex = COLUMNS.findIndex((c) => c.id === task.status);
  const prevColumn = columnIndex > 0 ? COLUMNS[columnIndex - 1] : null;
  const nextColumn = columnIndex < COLUMNS.length - 1 ? COLUMNS[columnIndex + 1] : null;

  function handleKeyDown(e: React.KeyboardEvent) {
    // Only handle keys pressed on the card itself, not on its buttons.
    if (e.target !== e.currentTarget) return;
    if (e.key === "ArrowLeft" && prevColumn) {
      e.preventDefault();
      onMove(task.id, -1);
    } else if (e.key === "ArrowRight" && nextColumn) {
      e.preventDefault();
      onMove(task.id, 1);
    }
  }

  return (
    <article
      data-task-id={task.id}
      tabIndex={0}
      aria-label={`${task.title}, ${PRIORITY_LABELS[task.priority]} priority, in ${COLUMNS[columnIndex].title}${task.dueDate ? `, due ${formatDueDate(task.dueDate)}` : ""}${overdue ? ", overdue" : ""}. Use left and right arrow keys to move it between columns.`}
      onKeyDown={handleKeyDown}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", task.id);
        e.dataTransfer.effectAllowed = "move";
        onDragStart(task.id);
      }}
      onDragEnd={onDragEnd}
      className={`cursor-grab rounded-lg border p-3 shadow-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 active:cursor-grabbing ${
        overdue
          ? "border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/40"
          : "border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-900"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-semibold break-words">{task.title}</h3>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${PRIORITY_STYLES[task.priority]}`}>
          {PRIORITY_LABELS[task.priority]}
        </span>
      </div>

      {task.description && <p className="mt-1 text-sm text-zinc-600 break-words dark:text-zinc-400">{task.description}</p>}

      {task.dueDate && (
        <p className={`mt-2 text-xs font-medium ${overdue ? "text-red-700 dark:text-red-300" : "text-zinc-500 dark:text-zinc-400"}`}>
          Due {formatDueDate(task.dueDate)}
          {overdue && (
            <span className="ml-2 rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white">
              Overdue
            </span>
          )}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-1">
        <button
          type="button"
          onClick={() => onMove(task.id, -1)}
          disabled={!prevColumn}
          aria-label={`Move ${task.title} to ${prevColumn?.title ?? "previous column"}`}
          className="rounded px-2 py-1 text-xs font-medium hover:bg-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-900 disabled:cursor-not-allowed disabled:opacity-30 dark:hover:bg-zinc-800"
        >
          ← {prevColumn?.title ?? "Prev"}
        </button>
        <button
          type="button"
          onClick={() => onMove(task.id, 1)}
          disabled={!nextColumn}
          aria-label={`Move ${task.title} to ${nextColumn?.title ?? "next column"}`}
          className="rounded px-2 py-1 text-xs font-medium hover:bg-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-900 disabled:cursor-not-allowed disabled:opacity-30 dark:hover:bg-zinc-800"
        >
          {nextColumn?.title ?? "Next"} →
        </button>
        <span className="flex-1" />
        <button
          type="button"
          onClick={() => onEdit(task)}
          aria-label={`Edit ${task.title}`}
          className="rounded px-2 py-1 text-xs font-medium hover:bg-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:hover:bg-zinc-800"
        >
          Edit
        </button>
        {confirmingDelete ? (
          <button
            type="button"
            onClick={() => onDelete(task.id)}
            aria-label={`Confirm delete ${task.title}`}
            className="rounded bg-red-600 px-2 py-1 text-xs font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-600"
          >
            Confirm delete?
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmingDelete(true)}
            aria-label={`Delete ${task.title}`}
            className="rounded px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-600 dark:text-red-400 dark:hover:bg-red-900/30"
          >
            Delete
          </button>
        )}
      </div>
    </article>
  );
}
