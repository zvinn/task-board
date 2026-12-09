"use client";

import { useState } from "react";
import type { NewTaskInput, Priority, Status, Task } from "../lib/tasks";
import { COLUMNS, PRIORITIES, PRIORITY_LABELS } from "../lib/tasks";

interface TaskFormProps {
  initial?: Task;
  submitLabel: string;
  onSubmit: (input: NewTaskInput) => void;
  onCancel: () => void;
}

export default function TaskForm({ initial, submitLabel, onSubmit, onCancel }: TaskFormProps) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [dueDate, setDueDate] = useState(initial?.dueDate ?? "");
  const [priority, setPriority] = useState<Priority>(initial?.priority ?? "medium");
  const [status, setStatus] = useState<Status>(initial?.status ?? "todo");
  const [error, setError] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (title.trim() === "") {
      setError("Title is required.");
      return;
    }
    onSubmit({ title, description, priority, status, dueDate: dueDate || null });
  }

  const inputClass =
    "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3" aria-label={initial ? "Edit task" : "Add task"}>
      <div>
        <label htmlFor={initial ? `edit-title-${initial.id}` : "new-title"} className="mb-1 block text-sm font-medium">
          Title <span aria-hidden="true">*</span>
        </label>
        <input
          id={initial ? `edit-title-${initial.id}` : "new-title"}
          className={inputClass}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What needs doing?"
          autoFocus
          required
        />
      </div>

      <div>
        <label htmlFor={initial ? `edit-desc-${initial.id}` : "new-desc"} className="mb-1 block text-sm font-medium">
          Description <span className="font-normal text-zinc-500">(optional)</span>
        </label>
        <textarea
          id={initial ? `edit-desc-${initial.id}` : "new-desc"}
          className={inputClass}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="A few details…"
          rows={3}
        />
      </div>

      <div>
        <label htmlFor={initial ? `edit-due-${initial.id}` : "new-due"} className="mb-1 block text-sm font-medium">
          Due date <span className="font-normal text-zinc-500">(optional)</span>
        </label>
        <input
          id={initial ? `edit-due-${initial.id}` : "new-due"}
          type="date"
          className={inputClass}
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={initial ? `edit-priority-${initial.id}` : "new-priority"} className="mb-1 block text-sm font-medium">
            Priority
          </label>
          <select
            id={initial ? `edit-priority-${initial.id}` : "new-priority"}
            className={inputClass}
            value={priority}
            onChange={(e) => setPriority(e.target.value as Priority)}
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {PRIORITY_LABELS[p]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={initial ? `edit-status-${initial.id}` : "new-status"} className="mb-1 block text-sm font-medium">
            Column
          </label>
          <select
            id={initial ? `edit-status-${initial.id}` : "new-status"}
            className={inputClass}
            value={status}
            onChange={(e) => setStatus(e.target.value as Status)}
          >
            {COLUMNS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <button
          type="submit"
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:ring-offset-2 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
        >
          {submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:ring-offset-2 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
