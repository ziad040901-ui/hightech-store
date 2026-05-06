"use client";

/**
 * 📋 SECTION 6.7 - Caching HTTP / Redis / SWR (Stale-While-Revalidate)
 * Configuration React Query optimisée pour e-commerce
 */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { ReactNode, useEffect, useState } from "react";

let clientQueryClientInstance: QueryClient | undefined;

/**
 * Configuration optimisée pour SWR :
 * - staleTime: Combien de temps les données sont considérées fraîches (60s)
 * - gcTime (anciennement cacheTime): Combien de temps garder en cache (10min)
 * - refetchOnWindowFocus: Vérifier les données quand l'onglet revient en focus
 */
function getQueryClient() {
  if (typeof window === "undefined") {
    return new QueryClient({
      defaultOptions: {
        queries: {
          // Données considérées fraîches pendant 1 minute
          staleTime: 60 * 1000,
          
          // Garder les données en cache pendant 10 minutes
          // Après, elles sont supprimées de la mémoire
          gcTime: 10 * 60 * 1000,
          
          // Ne pas refetch automatiquement quand la fenêtre reprend le focus
          refetchOnWindowFocus: false,
          
          // Ne pas faire de retry automatique en cas d'erreur réseau
          retry: 1,
          
          // Timeout par défaut: 30 secondes
          networkMode: 'always',
        },
        mutations: {
          // Garder les mutations en cache 5 minutes
          gcTime: 5 * 60 * 1000,
          retry: 1,
          networkMode: 'always',
        },
      },
    });
  }

  if (!clientQueryClientInstance) {
    clientQueryClientInstance = new QueryClient({
      defaultOptions: {
        queries: {
          /**
           * 📋 SECTION 6.7 - SWR Configuration
           * Permet au navigateur de servir des données "périmées" en attendant une mise à jour
           */
          
          // Données considérées fraîches pendant 1 minute
          // Après, elles sont "stale" mais toujours servies du cache
          staleTime: 60 * 1000,
          
          // Garder les données en cache pendant 10 minutes
          // Permet le SWR pendant 10 minutes après ce laps
          gcTime: 10 * 60 * 1000,
          
          // Ne pas refetch quand la fenêtre reprend le focus
          // Les données sont servies du cache, optionnellement rafraîchies
          refetchOnWindowFocus: false,
          
          // Minimal retry sur erreur réseau
          retry: 1,
          
          // Toujours utiliser le cache en ligne
          networkMode: 'always',
        },
        mutations: {
          // Garder les mutations en cache 5 minutes
          gcTime: 5 * 60 * 1000,
          
          // Retry une fois sur erreur
          retry: 1,
          
          // Toujours utiliser le cache en ligne
          networkMode: 'always',
        },
      },
    });
  }

  return clientQueryClientInstance;
}

export default function ReactQueryProvider({
  children,
}: {
  children: ReactNode;
}) {
  const queryClient = getQueryClient();
  const isDevelopment = process.env.NODE_ENV === "development";
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);

    /**
     * 📋 SECTION 6.7 - Logging du cache
     * Affiche l'état du cache et la taille
     */
    if (isDevelopment) {
      const state = queryClient.getQueryCache();
      console.log(
        '[React Query] Cache initialized with',
        state.getAll().length,
        'queries'
      );
    }
  }, [isDevelopment, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {mounted && isDevelopment ? (
        <ReactQueryDevtools
          initialIsOpen={false}
          buttonPosition="bottom-right"
        />
      ) : null}
    </QueryClientProvider>
  );
}
