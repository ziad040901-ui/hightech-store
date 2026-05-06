"use client";

import { Suspense, useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  ANALYTICS_CONSENT_EVENT,
  trackPageView,
} from "@/lib/analytics-client";
import AnalyticsScripts from "./AnalyticsScripts";
import ConsentBanner from "./ConsentBanner";

export default function AnalyticsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AnalyticsScripts />
      <ConsentBanner />
      <Suspense fallback={null}>
        <AnalyticsRouteTracker />
      </Suspense>
      {children}
    </>
  );
}

function AnalyticsRouteTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchQuery = searchParams.toString();

  useEffect(() => {
    trackPageView();
  }, [pathname, searchQuery]);

  useEffect(() => {
    const handleConsentGranted = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (detail === "granted") {
        trackPageView();
      }
    };

    window.addEventListener(ANALYTICS_CONSENT_EVENT, handleConsentGranted);
    return () => {
      window.removeEventListener(ANALYTICS_CONSENT_EVENT, handleConsentGranted);
    };
  }, []);

  return null;
}
