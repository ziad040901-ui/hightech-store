import { NextResponse } from "next/server";
import { createERPInvoice } from "@/lib/integrations";

// Route de test pour creer une facture ERP pour une commande payee.
// Accepte un orderId dans le body et retourne l'ID facture et les details de la facture.
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const orderId = String(body?.orderId || "");

    if (!orderId) {
      return NextResponse.json({ error: "orderId requis." }, { status: 400 });
    }

    const invoice = await createERPInvoice(orderId);
    return NextResponse.json({ success: true, invoiceId: invoice.invoiceId, payload: invoice.payload });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Impossible de creer la facture ERP." },
      { status: 500 }
    );
  }
}
