export default function ProductLoading() {
  return (
    <main className="min-h-screen bg-gray-50 py-10 dark:bg-gray-900">
      <div className="container mx-auto px-4">
        <p className="mx-auto mb-4 max-w-6xl text-xs font-semibold uppercase tracking-[0.24em] text-sky-500">
          Demo 6.4 - loading.tsx streaming shell
        </p>
        <div className="mx-auto max-w-6xl animate-pulse overflow-hidden rounded-[2rem] border border-gray-200 bg-white p-8 shadow-xl dark:border-gray-800 dark:bg-gray-950">
          <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="aspect-[4/3] rounded-[1.5rem] bg-gray-200 dark:bg-gray-800" />
            <div className="space-y-4">
              <div className="h-4 w-32 rounded bg-gray-200 dark:bg-gray-800" />
              <div className="h-12 w-4/5 rounded bg-gray-200 dark:bg-gray-800" />
              <div className="h-5 w-full rounded bg-gray-200 dark:bg-gray-800" />
              <div className="h-5 w-5/6 rounded bg-gray-200 dark:bg-gray-800" />
              <div className="h-32 rounded-[1.5rem] bg-gray-200 dark:bg-gray-800" />
              <div className="h-12 w-48 rounded-full bg-gray-200 dark:bg-gray-800" />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
