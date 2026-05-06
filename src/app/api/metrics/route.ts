import { NextResponse } from "next/server";
import { getMetricsSnapshot, getPrometheusMetrics } from "@/lib/monitoring";

export async function GET(request: Request) {
  const acceptHeader = request.headers.get("accept") || "";

  if (acceptHeader.includes("text/plain")) {
    return new NextResponse(getPrometheusMetrics(), {
      headers: {
        "Content-Type": "text/plain; version=0.0.4; charset=utf-8",
      },
    });
  }

  return NextResponse.json(getMetricsSnapshot());
}
