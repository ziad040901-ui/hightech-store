"use client";

import { useEffect, useState } from "react";
import {
  getAnalyticsConsentState,
  setAnalyticsConsentState,
} from "@/lib/analytics-client";

export default function ConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(getAnalyticsConsentState() === "unknown");
  }, []);

  if (!visible) {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-4 right-4 z-[70] mx-auto max-w-4xl rounded-[1.75rem] border border-slate-200 bg-white/95 p-5 shadow-2xl backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-blue-600 dark:text-blue-400">
            Confidentialite
          </p>
          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
            Nous pouvons activer GA4, GTM, Plausible, Matomo et notre pipeline analytics interne
            pour mesurer le parcours e-commerce et les tests A/B. Vous pouvez continuer sans ces
            scripts.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => {
              setAnalyticsConsentState("denied");
              setVisible(false);
            }}
            className="rounded-full border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-400 dark:border-slate-700 dark:text-slate-200"
          >
            Refuser l'analytics
          </button>
          <button
            type="button"
            onClick={() => {
              setAnalyticsConsentState("accepted");
              setVisible(false);
            }}
            className="rounded-full bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Accepter et continuer
          </button>
        </div>
      </div>
    </div>
  );
}
