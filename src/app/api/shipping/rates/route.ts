import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getAllRates,
  getBillableWeight,
  getVolumetricWeight,
  type ShipmentQuoteRequest,
} from "@/lib/logistics";

export const runtime = "nodejs";

const addressSchema = z.object({
  postalCode: z.string().trim().min(2).max(16),
  countryCode: z.string().trim().length(2).transform((value) => value.toUpperCase()),
});

const parcelSchema = z.object({
  weightKg: z.number().positive().max(70),
  lengthCm: z.number().positive(),
  widthCm: z.number().positive(),
  heightCm: z.number().positive(),
});

const shippingRatesSchema = z.object({
  sender: addressSchema,
  recipient: addressSchema,
  parcel: parcelSchema,
});

export async function POST(request: Request) {
  try {
    const parsed = shippingRatesSchema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Payload shipping invalide.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { sender, recipient, parcel } = parsed.data;
    const quote: ShipmentQuoteRequest = {
      sender: {
        ...sender,
        city: sender.countryCode === "MA" ? "Casablanca" : "Paris",
      },
      recipient: {
        ...recipient,
        city: recipient.countryCode === "MA" ? "Casablanca" : "Paris",
      },
      parcel,
      options: {
        insurance: false,
        signature: false,
      },
      items: [],
      subtotal: 0,
    };

    const carrierRates = await getAllRates(quote);
    const rates = carrierRates.map((rate) => ({
      carrier: rate.carrier,
      service: rate.service,
      priceTTC: rate.priceTTC,
      estimatedDays: rate.estimatedDays,
      deliveryDate: rate.deliveryDate,
      currency: rate.currency,
    }));
    const cheapest = rates.reduce<(typeof rates)[number] | null>(
      (current, rate) => (!current || rate.priceTTC < current.priceTTC ? rate : current),
      null
    );
    const fastest = rates.reduce<(typeof rates)[number] | null>(
      (current, rate) => (!current || rate.estimatedDays < current.estimatedDays ? rate : current),
      null
    );

    return NextResponse.json({
      rates,
      meta: {
        realWeightKg: parcel.weightKg,
        volumetricWeightKg: getVolumetricWeight(parcel),
        billableWeightKg: getBillableWeight(parcel),
        cheapest,
        fastest,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Impossible de calculer les tarifs de livraison." },
      { status: 500 }
    );
  }
}
