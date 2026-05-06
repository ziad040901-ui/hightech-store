import { NextResponse } from "next/server";
import { simulateDeliveryForOrder } from "@/lib/logistics";

// API de demonstration pour pousser la commande vers le prochain statut de livraison.
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const orderId = String(body?.orderId || body?.id || "");

    if (!orderId) {
      return NextResponse.json({ error: "orderId requis pour la simulation." }, { status: 400 });
    }

    const result = await simulateDeliveryForOrder(orderId);

    return NextResponse.json({ success: true, order: result.order, event: result.event });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Impossible de simuler la livraison." },
      { status: 400 }
    );
  }
}
