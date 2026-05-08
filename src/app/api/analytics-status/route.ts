/**
 * 📋 SECTION 7 - Analytics Status Endpoint
 * Vérifie l'état du pipeline analytics et la connexion ClickHouse
 * Endpoint de debugging : GET /api/analytics-status
 */

import { NextResponse } from "next/server";

export async function GET() {
  const clickhouseUrl = process.env.CLICKHOUSE_URL;
  const clickhouseDatabase = process.env.CLICKHOUSE_DATABASE;
  const clickhouseTable = process.env.CLICKHOUSE_TABLE;
  const ga4MeasurementId = process.env.GA4_MEASUREMENT_ID || process.env.NEXT_PUBLIC_GA4_ID;
  const ga4ApiSecret = process.env.GA4_API_SECRET;

  let clickhouseStatus = "❌ Not configured";
  let clickhouseConnection = null;

  // Essayer de se connecter à ClickHouse
  if (clickhouseUrl) {
    try {
      const endpoint = new URL(clickhouseUrl);
      endpoint.pathname = "/ping";

      const response = await fetch(endpoint.toString(), {
        method: "GET",
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      });

      if (response.ok) {
        clickhouseStatus = "✅ Connected";
        clickhouseConnection = true;
      } else {
        clickhouseStatus = `⚠️ Responded with ${response.status}`;
        clickhouseConnection = false;
      }
    } catch (error) {
      clickhouseStatus = `❌ Connection error: ${error instanceof Error ? error.message : "Unknown error"}`;
      clickhouseConnection = false;
    }
  }

  const ga4Status = ga4MeasurementId && ga4ApiSecret ? "✅ Configured" : "⚠️ Not configured";

  return NextResponse.json(
    {
      section: "7 - Custom Analytics Pipeline",
      timestamp: new Date().toISOString(),
      analytics: {
        clickhouse: {
          status: clickhouseStatus,
          configured: !!clickhouseUrl,
          url: clickhouseUrl ? "✓ Set" : "✗ Missing",
          database: clickhouseDatabase || "default",
          table: clickhouseTable || "analytics_events",
          connection: clickhouseConnection,
        },
        ga4: {
          status: ga4Status,
          configured: !!ga4MeasurementId,
        },
        memory: {
          status: "✅ Always active",
          description: "In-memory event storage (max 500 events)",
        },
      },
      configuration: {
        clickhouse_url: clickhouseUrl ? "✓ Set" : "✗ Missing",
        clickhouse_database: clickhouseDatabase || "default",
        clickhouse_table: clickhouseTable || "analytics_events",
        clickhouse_username: process.env.CLICKHOUSE_USERNAME ? "✓ Set" : "✗ Missing",
        clickhouse_password: process.env.CLICKHOUSE_PASSWORD ? "✓ Set" : "✗ Missing",
        ga4_measurement_id: ga4MeasurementId ? "✓ Set" : "✗ Missing",
        ga4_api_secret: ga4ApiSecret ? "✓ Set" : "✗ Missing",
      },
      endpoints: {
        post_analytics: "POST /api/analytics - Record event",
        get_snapshot: "GET /api/analytics - Get in-memory snapshot",
        analytics_lab: "/analytics/lab - Visual analytics explorer",
      },
    },
    {
      headers: {
        "Cache-Control": "no-store",
        "Content-Type": "application/json",
      },
    }
  );
}
