import { NextResponse } from "next/server";
import { getPaymentHealthSummary, getRecentPaymentLogs } from "@/lib/monitoring";

export async function GET() {
  const health = getPaymentHealthSummary();
  const recentErrors = getRecentPaymentLogs()
    .filter((entry) => entry.level === "error")
    .slice(0, 10);

  return NextResponse.json({
    ...health,
    recentErrors,
  });
}
