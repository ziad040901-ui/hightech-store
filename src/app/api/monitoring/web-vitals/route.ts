import { NextResponse } from "next/server";
import { recordWebVitalMetric } from "@/lib/monitoring";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = String(body?.name || "");
    const path = String(body?.path || "/");
    const value = Number(body?.value || 0);

    if (!["LCP", "CLS", "INP"].includes(name) || !Number.isFinite(value)) {
      return NextResponse.json({ error: "Payload web vitals invalide." }, { status: 400 });
    }

    recordWebVitalMetric({
      id: String(body?.id || `${name}-${Date.now()}`),
      name: name as "LCP" | "CLS" | "INP",
      path,
      value,
      rating: ["good", "needs-improvement", "poor"].includes(String(body?.rating))
        ? (body.rating as "good" | "needs-improvement" | "poor")
        : "needs-improvement",
      target: body?.target ? String(body.target) : null,
    });

    return NextResponse.json({ recorded: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Impossible d'enregistrer les web vitals." },
      { status: 500 }
    );
  }
}
