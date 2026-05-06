import { NextResponse } from "next/server";
import { trackParcel, type CarrierId } from "@/lib/logistics";

function isCarrierId(value: string): value is CarrierId {
  return ["colissimo", "chronopost", "ups", "dhl"].includes(value);
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ carrier: string; trackingNumber: string }> }
) {
  const { carrier, trackingNumber } = await context.params;

  if (!isCarrierId(carrier)) {
    return NextResponse.json({ error: "Transporteur inconnu." }, { status: 400 });
  }

  const tracking = await trackParcel(carrier, trackingNumber);
  return NextResponse.json({ tracking });
}
