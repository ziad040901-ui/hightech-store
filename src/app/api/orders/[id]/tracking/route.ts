import { NextResponse } from "next/server";
import { getOrderById } from "@/lib/orders";
import { trackParcel, type CarrierId } from "@/lib/logistics";

function isCarrierId(value: string): value is CarrierId {
  return ["colissimo", "chronopost", "ups", "dhl"].includes(value);
}

// Retourne le suivi logistique d'une commande par son identifiant.
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const order = getOrderById(id);

  if (!order) {
    return NextResponse.json({ error: "Commande introuvable." }, { status: 404 });
  }

  const tracking =
    order.trackingNumber && isCarrierId(order.carrier)
      ? await trackParcel(order.carrier, order.trackingNumber)
      : null;

  return NextResponse.json({
    orderId: order.id,
    carrier: order.carrier,
    trackingNumber: order.trackingNumber,
    deliveryStatus: order.deliveryStatus,
    deliveryHistory: order.deliveryHistory,
    estimatedDeliveryDate: order.deliveryDate,
    tracking,
  });
}
