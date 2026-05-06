/**
 * 📋 SECTION 6.4 - Loading UI pour la page des produits
 * Affiché pendant le chargement de ProductsPage avec Suspense/Streaming SSR
 * Optimisé pour UX avec skeleton state animé
 */
export default function ProductsLoading() {
  return (
    <main className="min-h-screen bg-gray-50 py-10 dark:bg-gray-900">
      <div className="container mx-auto px-4">
        <div className="mx-auto max-w-7xl">
          {/* Header skeleton */}
          <div className="mb-12 space-y-4">
            <div className="h-10 w-64 animate-pulse rounded-lg bg-gray-200 dark:bg-gray-800" />
            <div className="h-6 w-96 animate-pulse rounded-lg bg-gray-200 dark:bg-gray-800" />
          </div>

          {/* Filters skeleton */}
          <div className="mb-8 flex gap-4">
            <div className="h-12 w-32 animate-pulse rounded-full bg-gray-200 dark:bg-gray-800" />
            <div className="h-12 w-32 animate-pulse rounded-full bg-gray-200 dark:bg-gray-800" />
            <div className="h-12 w-32 animate-pulse rounded-full bg-gray-200 dark:bg-gray-800" />
          </div>

          {/* Products grid skeleton */}
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="overflow-hidden rounded-[1.5rem] border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950"
              >
                {/* Image skeleton */}
                <div className="aspect-square animate-pulse bg-gray-200 dark:bg-gray-800" />
                
                {/* Content skeleton */}
                <div className="space-y-3 p-4">
                  <div className="h-4 w-24 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
                  <div className="h-6 w-full animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
                  <div className="h-5 w-32 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
                  <div className="h-10 w-full animate-pulse rounded-full bg-gray-200 dark:bg-gray-800" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
