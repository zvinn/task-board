import TaskBoard from "../components/TaskBoard";

export default function Home() {
  return (
    <div className="min-h-screen bg-zinc-50 font-sans text-zinc-900 dark:bg-black dark:text-zinc-100">
      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
        <header className="mb-4">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Task Board</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Three columns, drag and drop, search — saved in your browser.
          </p>
        </header>
        <TaskBoard />
      </main>
    </div>
  );
}
