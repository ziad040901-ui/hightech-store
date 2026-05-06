"use client";

export default function ProductError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 dark:bg-gray-900">
      <div className="max-w-lg rounded-[2rem] border border-red-200 bg-white p-8 text-center shadow-xl dark:border-red-900 dark:bg-gray-950">
        <h2 className="text-2xl font-bold text-red-600 dark:text-red-400">
          Erreur de chargement produit
        </h2>
        <p className="mt-2 text-xs font-semibold uppercase tracking-[0.24em] text-red-400">
          Demo 6.4 - error.tsx route boundary
        </p>
        <p className="mt-4 text-sm leading-7 text-slate-600 dark:text-slate-300">
          {error.message || "Une erreur inattendue s'est produite pendant le rendu de la fiche produit."}
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-6 rounded-full bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          Reessayer
        </button>
      </div>
    </div>
  );
}
