"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

type MetricName = "LCP" | "CLS" | "INP";

type MetricPayload = {
  id: string;
  name: MetricName;
  value: number;
  path: string;
  rating: "good" | "needs-improvement" | "poor";
  target?: string | null;
};

type LayoutShiftEntry = PerformanceEntry & {
  value: number;
  hadRecentInput: boolean;
};

type LargestContentfulPaintEntry = PerformanceEntry & {
  element?: Element | null;
  startTime: number;
};

type PerformanceEventEntry = PerformanceEntry & {
  duration: number;
  interactionId?: number;
  target?: Element | null;
};

function getRating(name: MetricName, value: number): MetricPayload["rating"] {
  if (name === "LCP") {
    if (value < 2500) return "good";
    if (value < 4000) return "needs-improvement";
    return "poor";
  }

  if (name === "CLS") {
    if (value < 0.1) return "good";
    if (value < 0.25) return "needs-improvement";
    return "poor";
  }

  if (value < 200) return "good";
  if (value < 500) return "needs-improvement";
  return "poor";
}

function sendMetric(payload: MetricPayload) {
  const body = JSON.stringify(payload);

  if (navigator.sendBeacon) {
    navigator.sendBeacon(
      "/api/monitoring/web-vitals",
      new Blob([body], { type: "application/json" })
    );
    return;
  }

  void fetch("/api/monitoring/web-vitals", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body,
    keepalive: true,
  });
}

export default function WebVitalsTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined" || typeof PerformanceObserver === "undefined") {
      return;
    }

    let clsValue = 0;
    let lcpValue = 0;
    let lcpTarget: string | null = null;
    let inpValue = 0;
    let inpTarget: string | null = null;

    const path = pathname || window.location.pathname || "/";
    const reported = new Set<MetricName>();

    const reportMetric = (name: MetricName, { allowZero = false } = {}) => {
      if (reported.has(name)) {
        return;
      }

      if (!allowZero && name === "LCP" && lcpValue === 0) {
        return;
      }

      if (!allowZero && name === "INP" && inpValue === 0) {
        return;
      }

      reported.add(name);

      const value = name === "CLS" ? clsValue : name === "LCP" ? lcpValue : inpValue;
      const target = name === "LCP" ? lcpTarget : inpTarget;

      sendMetric({
        id: `${name}-${path}-${Date.now()}`,
        name,
        path,
        value: Number(value.toFixed(name === "CLS" ? 4 : 0)),
        rating: getRating(name, value),
        target,
      });
    };

    const flushMetrics = () => {
      reportMetric("CLS", { allowZero: true });
      reportMetric("LCP");
      reportMetric("INP");
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        flushMetrics();
      }
    };

    let clsObserver: PerformanceObserver | null = null;
    let lcpObserver: PerformanceObserver | null = null;
    let inpObserver: PerformanceObserver | null = null;

    try {
      clsObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as LayoutShiftEntry[]) {
          if (!entry.hadRecentInput) {
            clsValue += entry.value;
          }
        }
      });
      clsObserver.observe({ type: "layout-shift", buffered: true });
    } catch {}

    try {
      lcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries() as LargestContentfulPaintEntry[];
        const lastEntry = entries[entries.length - 1];
        if (!lastEntry) {
          return;
        }

        lcpValue = lastEntry.startTime;
        lcpTarget = lastEntry.element?.tagName || null;
      });
      lcpObserver.observe({ type: "largest-contentful-paint", buffered: true });
    } catch {}

    try {
      inpObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as PerformanceEventEntry[]) {
          if (!entry.interactionId) {
            continue;
          }

          if (entry.duration >= inpValue) {
            inpValue = entry.duration;
            inpTarget = entry.target?.tagName || null;
          }
        }
      });
      inpObserver.observe({
        type: "event",
        buffered: true,
        durationThreshold: 40,
      } as PerformanceObserverInit);
    } catch {}

    document.addEventListener("visibilitychange", handleVisibilityChange, true);
    window.addEventListener("pagehide", flushMetrics, true);

    return () => {
      flushMetrics();
      document.removeEventListener("visibilitychange", handleVisibilityChange, true);
      window.removeEventListener("pagehide", flushMetrics, true);
      clsObserver?.disconnect();
      lcpObserver?.disconnect();
      inpObserver?.disconnect();
    };
  }, [pathname]);

  return null;
}
