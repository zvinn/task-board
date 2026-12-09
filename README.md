# Task Board

A small Kanban-style task board built with **Next.js (App Router, TypeScript)**,
React 19 and Tailwind CSS 4. No heavy UI libraries — drag and drop is plain
HTML5, state is plain React.

## Features

- **Three columns** — Todo, Doing, Done. Drag cards between columns with the
  mouse, or move them with the on-card ← / → buttons.
- **Add, edit, delete** — each task has a title (required), an optional
  description, and a priority (low / medium / high). Edit opens a dialog;
  delete asks for confirmation.
- **Due dates** — each task can have an optional due date (date picker in the
  add/edit form, clearable by emptying it). A task is **overdue** when its due
  date is before today and it is not in Done: the card turns red with an
  "Overdue" badge and the header shows how many tasks are overdue. Due today
  is not overdue, and completed tasks are never flagged. Dates are stored as
  local `YYYY-MM-DD` strings, so the date you pick is the date compared —
  no UTC shift. An invalid stored due date is normalised to "no due date"
  instead of dropping the task.
- **Persistence** — tasks are saved to `localStorage` (`task-board.tasks.v1`)
  on every change. On first visit the board is seeded with three example tasks.
- **Corrupted data handled** — if the stored value is invalid JSON, not an
  array, or contains invalid entries, the app never crashes: valid entries
  are kept, the rest are dropped, and an amber banner explains what happened.
  The next save overwrites the bad data.
- **Search** — the search box filters by title and description across all
  columns as you type (case-insensitive), with a live "Showing X of Y" count.
- **Responsive** — columns stack vertically on small screens, three across
  from the `md` breakpoint.
- **Keyboard accessibility** — every card is focusable (`Tab`); with a card
  focused, ← / → moves it to the previous / next column. All actions are
  real buttons with `aria-label`s, columns have `aria-label`s with counts,
  and the search result count is announced via `aria-live`.

## Setup

Requires Node.js 20+ and npm.

```bash
cd task-board
npm install
```

## Run

```bash
npm run dev      # development server at http://localhost:3000
npm run build    # production build
npm start        # serve the production build (after `npm run build`)
npm run lint     # ESLint
npx tsc --noEmit # type check
```

## Tests

```bash
npm test         # Vitest, run once
npm run test:watch
```

18 unit tests in `lib/tasks.test.ts` cover the core logic in `lib/tasks.ts`:
creating/validating tasks, moving between columns (including the end-of-column
step move), updating, deleting, searching, and parsing stored data — including
invalid JSON, non-array values, and entries with bad titles/priorities — plus
due dates: storing/normalising them, the overdue rule (past date, due today,
future, Done, no date), setting/clearing via update, and formatting.

## Project structure

```
app/
  layout.tsx          # metadata + fonts
  page.tsx            # page shell, renders <TaskBoard />
components/
  TaskBoard.tsx       # board state, localStorage load/save, search, columns, DnD
  TaskCard.tsx        # one card: drag source, keyboard move, edit/delete
  TaskForm.tsx        # shared add / edit form
lib/
  tasks.ts            # pure core logic: types, CRUD, move, filter, storage parsing
  tasks.test.ts       # Vitest unit tests for the above
```

## Notes

- Data lives only in the browser's `localStorage`; clearing site data resets
  the board to the three seed tasks.
- Vitest 3 is used (not the latest v5) because v5 requires `@types/node`
  ^22/24 while this scaffold ships `@types/node` ^20.
