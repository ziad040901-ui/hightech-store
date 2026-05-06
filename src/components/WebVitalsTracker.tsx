"use client";

import { useEffect } from "react";
import { onLCP, onCLS, onINP } from "web-vitals";

export default function WebVitalsTracker() {
  useEffect(() => {
    function sendToAnalytics(metric: any) {
      console.log("Web Vital:", metric.name, metric.value);

      fetch("/api/monitoring/web-vitals", {
        method: "POST",
        body: JSON.stringify(metric),
      });
    }

    onLCP(sendToAnalytics);
    onCLS(sendToAnalytics);
    onINP(sendToAnalytics);
  }, []);

  return null;
}