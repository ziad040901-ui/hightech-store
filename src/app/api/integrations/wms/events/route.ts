import { NextResponse } from "next/server";
import { handleWMSEvent } from "@/lib/integrations";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const eventType = String(body?.eventType || "");
    const wmsReference = String(body?.wmsReference || "");

    if (!eventType || !wmsReference) {
      return NextResponse.json(
        { error: "eventType et wmsReference sont requis." },
        { status: 400 }
      );
    }

    const order = await handleWMSEvent({
      eventType,
      wmsReference,
      data: body?.data || {},
    });

    return NextResponse.json({ received: true, order });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Impossible de traiter le webhook WMS." },
      { status: 500 }
    );
  }
}
