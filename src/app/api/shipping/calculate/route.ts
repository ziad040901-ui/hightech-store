import { NextResponse } from "next/server";
import { resolveTrustedCartItems } from "@/lib/catalog";
import {
  calculateShippingOptions,
  type ShippingEstimateRequest,
} from "@/lib/logistics";
import { assertTrustedOrigin, validateShippingPayload } from "@/lib/security";

export async function POST(request: Request) {
  try {
    assertTrustedOrigin(request);

    const body = await request.json();
    const { items, destinationCountry, postalCode } = validateShippingPayload(body);
    const trustedItems = resolveTrustedCartItems(items);

    const estimateRequest: ShippingEstimateRequest = {
      items: trustedItems,
      destinationCountry,
      postalCode,
    };

    // Report screenshot point: this service calls the carrier factory
    // (`createTransporter`) and aggregates Colissimo, Chronopost, UPS and DHL.
    const estimates = await calculateShippingOptions(estimateRequest);

    if (estimates.length === 0) {
      return NextResponse.json(
        { error: "Aucun mode de livraison disponible pour cette destination." },
        { status: 400 }
      );
    }

    return NextResponse.json({ estimates });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Impossible de calculer les frais de livraison." },
      { status: 500 }
    );
  }
}
