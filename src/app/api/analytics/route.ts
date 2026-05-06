import { NextResponse } from "next/server";
import { getAnalyticsSnapshot, recordAnalyticsEvent } from "@/lib/analytics";

export async function GET() {
  return NextResponse.json(getAnalyticsSnapshot(), {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = String(body?.name || "").trim();

    if (!name) {
      return NextResponse.json({ error: "Nom d'evenement manquant." }, { status: 400 });
    }

    await recordAnalyticsEvent({
      id: body?.id ? String(body.id) : undefined,
      name,
      path: body?.path ? String(body.path) : "/",
      url: body?.url ? String(body.url) : null,
      params: body?.params && typeof body.params === "object" ? body.params : {},
      sessionId: body?.sessionId ? String(body.sessionId) : null,
      variant: body?.variant ? String(body.variant) : null,
      consent:
        body?.consent === "granted" || body?.consent === "denied"
          ? body.consent
          : "granted",
      source: "client",
      userAgent: request.headers.get("user-agent"),
      referrer: request.headers.get("referer"),
      ip:
        request.headers.get("x-forwarded-for") ||
        request.headers.get("x-real-ip") ||
        null,
    });

    return NextResponse.json({ ok: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Impossible d'enregistrer l'evenement." },
      { status: 500 }
    );
  }
}
