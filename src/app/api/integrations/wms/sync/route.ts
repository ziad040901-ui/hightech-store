import { NextResponse } from "next/server";
import { syncOrderToWMS, syncPendingOrdersToWMS } from "@/lib/integrations";

// Route de test pour synchroniser une ou plusieurs commandes vers le WMS.
// Si orderId est fourni, synchronise une commande specifique.
// Sinon, synchronise toutes les commandes en attente de synchronisation WMS.
export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const orderId = body?.orderId ? String(body.orderId) : null;

  if (orderId) {
    const result = await syncOrderToWMS(orderId);
    return NextResponse.json({ success: true, wmsReference: result.wmsReference, payload: result.payload });
  }

  const result = await syncPendingOrdersToWMS();
  return NextResponse.json({ success: true, result });
}
