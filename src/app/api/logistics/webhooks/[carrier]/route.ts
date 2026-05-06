import { NextResponse } from "next/server";
import {
  enqueueCarrierWebhook,
  verifyCarrierWebhookSignature,
} from "@/lib/delivery-events";
import { recordWebhookMetric } from "@/lib/monitoring";
import type { CarrierId } from "@/lib/logistics";

function isCarrierId(value: string): value is CarrierId {
  return ["colissimo", "chronopost", "ups", "dhl"].includes(value);
}

export async function POST(
  request: Request,
  context: { params: Promise<{ carrier: string }> }
) {
  const { carrier } = await context.params;

  if (!isCarrierId(carrier)) {
    return NextResponse.json({ error: "Transporteur inconnu." }, { status: 400 });
  }

  const payloadText = await request.text();

  if (!verifyCarrierWebhookSignature(carrier, payloadText, request.headers)) {
    recordWebhookMetric("failed");
    return NextResponse.json({ error: "Signature webhook invalide." }, { status: 401 });
  }

  enqueueCarrierWebhook(carrier, payloadText);
  recordWebhookMetric("processed");

  return NextResponse.json({ received: true, queued: true });
}
