import { NextResponse } from "next/server";
import { generateShippingLabel, type CarrierId } from "@/lib/logistics";
import { attachShipmentToOrder, getOrderById } from "@/lib/orders";
import { sanitizeEmail } from "@/lib/security";

function isCarrierId(value: string): value is CarrierId {
  return ["colissimo", "chronopost", "ups", "dhl"].includes(value);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const orderId = String(body?.orderId || "");
    const order = getOrderById(orderId);

    if (!order) {
      return NextResponse.json({ error: "Commande introuvable." }, { status: 404 });
    }

    if (!isCarrierId(order.carrier)) {
      return NextResponse.json({ error: "Transporteur de commande invalide." }, { status: 400 });
    }

    const label = await generateShippingLabel({
      orderId: order.id,
      carrier: order.carrier,
      service: order.serviceLevel,
      sender: {
        company: process.env.LOGISTICS_SENDER_COMPANY || "HighTech Store",
        address: process.env.LOGISTICS_SENDER_ADDRESS || "10 Rue du Commerce",
        city: process.env.LOGISTICS_SENDER_CITY || "Paris",
        postalCode: process.env.LOGISTICS_SENDER_POSTAL_CODE || "75001",
        countryCode: process.env.LOGISTICS_SENDER_COUNTRY || "FR",
        email: sanitizeEmail(process.env.LOGISTICS_SENDER_EMAIL || "logistics@example.com"),
      },
      recipient: {
        firstName: "Client",
        lastName: order.id.slice(0, 8),
        address: body?.address ? String(body.address) : "Adresse de livraison",
        city: body?.city ? String(body.city) : order.destinationCountry === "MA" ? "Casablanca" : "Paris",
        postalCode: order.postalCode,
        countryCode: order.destinationCountry,
        email: body?.email ? sanitizeEmail(body.email) : "client@example.com",
        phone: body?.phone ? String(body.phone) : undefined,
      },
      parcel: {
        weightKg: Number((order.items.reduce((sum, item) => sum + item.quantity * 0.45, 0)).toFixed(2)),
      },
    });

    attachShipmentToOrder({
      orderId: order.id,
      trackingNumber: label.trackingNumber,
      carrier: label.carrier,
      labelUrl: label.labelUrl,
      shipped: false,
    });

    return NextResponse.json({ label });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Impossible de generer l'etiquette." },
      { status: 500 }
    );
  }
}
