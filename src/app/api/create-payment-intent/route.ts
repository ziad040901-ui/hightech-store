import { NextResponse } from "next/server";
import { resolveTrustedCartItems } from "@/lib/catalog";
import { assertTrustedOrigin } from "@/lib/security";
import { stripe } from "@/lib/stripe";

export const runtime = "nodejs";

type PaymentIntentPayload = {
  amount?: number;
  currency?: string;
  cartItems?: Array<{ id?: string | number; quantity?: number }>;
};

function normalizeCurrency(currency: unknown) {
  const value = String(currency || "eur").trim().toLowerCase();
  return /^[a-z]{3}$/.test(value) ? value : "eur";
}

function calculateAmountFromCart(cartItems: PaymentIntentPayload["cartItems"]) {
  if (!Array.isArray(cartItems) || cartItems.length === 0) {
    return null;
  }

  const trustedItems = resolveTrustedCartItems(cartItems);
  const subtotal = trustedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = subtotal * 0.2;
  return Math.round((subtotal + tax) * 100);
}

function normalizeAmount(body: PaymentIntentPayload) {
  const cartAmount = calculateAmountFromCart(body.cartItems);
  const amount = cartAmount ?? Math.trunc(Number(body.amount || 0));

  if (!Number.isInteger(amount) || amount < 50 || amount > 500000) {
    throw new Error("Montant invalide. Envoyez un montant en centimes entre 50 et 500000.");
  }

  return amount;
}

export async function POST(request: Request) {
  try {
    assertTrustedOrigin(request);

    const body = (await request.json()) as PaymentIntentPayload;
    const amount = normalizeAmount(body);
    const currency = normalizeCurrency(body.currency);

    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency,
      automatic_payment_methods: {
        enabled: true,
      },
      metadata: {
        integration_check: "stripe_payment_intent",
        source: "next_app_router",
      },
    });

    return NextResponse.json({
      clientSecret: paymentIntent.client_secret,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        error:
          error?.message ||
          "Impossible de creer le PaymentIntent. Verifiez la configuration Stripe.",
      },
      { status: 400 }
    );
  }
}
