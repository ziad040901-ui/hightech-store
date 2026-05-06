"use client";

import { useEffect } from "react";
import { trackAnalyticsEvent } from "@/lib/analytics-client";

export default function TrackEventOnMount({
  name,
  params = {},
  onceKey,
}: {
  name: string;
  params?: Record<string, unknown>;
  onceKey?: string;
}) {
  const serializedParams = JSON.stringify(params);

  useEffect(() => {
    trackAnalyticsEvent(name, JSON.parse(serializedParams) as Record<string, unknown>, {
      onceKey,
    });
  }, [name, onceKey, serializedParams]);

  return null;
}
