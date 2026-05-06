/**
 * 📋 SECTION 6.4 - Error UI pour la page des produits
 * Affiché en cas d'erreur lors du chargement/rendu de ProductsPage
 * Permet de réessayer avec reset() ou revenir à l'accueil
 */
"use client";

import Link from "next/link";

export default function ProductsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 dark:bg-gray-900">
      <div className="w-full max-w-lg rounded-[2rem] border border-red-200 bg-white p-8 text-center shadow-xl dark:border-red-900 dark:bg-gray-950">
        <div className="mb-6 flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
            <span className="text-3xl">⚠️</span>
          </div>
        </div>

        <h1 className="text-3xl font-bold text-red-600 dark:text-red-400">
          Erreur de chargement
        </h1>

        <p className="mt-4 text-sm leading-7 text-slate-600 dark:text-slate-300">
          {error.message || "Une erreur inattendue s'est produite lors du chargement des produits."}
        </p>

        {error.digest && (
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Diagnostic: {error.digest}
          </p>
        )}

        <div className="mt-8 flex gap-4">
          <button
            type="button"
            onClick={() => reset()}
            className="flex-1 rounded-full bg-red-600 px-6 py-3 font-semibold text-white transition hover:bg-red-700"
          >
            Réessayer
          </button>
          <Link
            href="/"
            className="flex-1 rounded-full border border-red-200 bg-white px-6 py-3 font-semibold text-red-600 transition hover:bg-red-50 dark:border-red-900 dark:bg-gray-950 dark:text-red-400 dark:hover:bg-red-900/20"
          >
            Accueil
          </Link>
        </div>
      </div>
    </main>
  );
}
