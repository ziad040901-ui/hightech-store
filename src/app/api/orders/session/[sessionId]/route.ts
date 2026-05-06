import { NextResponse } from "next/server";
import { trackParcel, type CarrierId } from "@/lib/logistics";
import { getOrderBySessionId } from "@/lib/orders";

function isCarrierId(value: string): value is CarrierId {
  return ["colissimo", "chronopost", "ups", "dhl"].includes(value);
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await context.params;
  const order = getOrderBySessionId(sessionId);

  if (!order) {
    return NextResponse.json({ error: "Commande introuvable." }, { status: 404 });
  }

  const tracking =
    order.trackingNumber && isCarrierId(order.carrier)
      ? await trackParcel(order.carrier, order.trackingNumber)
      : null;

  return NextResponse.json({
    order,
    tracking,
  });
}
