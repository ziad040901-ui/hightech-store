import { NextResponse } from "next/server";
import { resolveTrustedCartItems } from "@/lib/catalog";
import { recordAnalyticsEvent } from "@/lib/analytics";
import {
  findShippingOptionById,
  type ShippingEstimateRequest,
} from "@/lib/logistics";
import { logPaymentEvent, recordPaymentMetric } from "@/lib/monitoring";
import { createCheckoutOrder } from "@/lib/orders";
import { assertTrustedOrigin, validateCheckoutPayload } from "@/lib/security";
import { stripe } from "@/lib/stripe";

export async function POST(request: Request) {
  const origin = new URL(request.url).origin;
  const startedAt = Date.now();

  try {
    assertTrustedOrigin(request);

    const body = await request.json();
    const {
      items,
      shippingMethodId,
      destinationCountry,
      postalCode,
    } = validateCheckoutPayload(body);

    const trustedItems = resolveTrustedCartItems(items);
    const shippingRequest: ShippingEstimateRequest = {
      items: trustedItems,
      destinationCountry,
      postalCode,
    };
    const selectedShipping = await findShippingOptionById(shippingRequest, shippingMethodId);

    if (!selectedShipping) {
      return NextResponse.json(
        { error: "Mode de livraison invalide." },
        { status: 400 }
      );
    }

    const subtotal = trustedItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
    const taxAmount = Number((subtotal * 0.2).toFixed(2));
    const shippingPrice = selectedShipping.price;
    const totalAmount = subtotal + taxAmount + shippingPrice;

    const lineItems = trustedItems.map((item) => ({
      price_data: {
        currency: "eur",
        product_data: {
          name: item.name,
          description: item.description,
          images: item.imageUrl ? [item.imageUrl] : undefined,
        },
        unit_amount: Math.max(Math.round(item.price * 100), 50),
      },
      quantity: item.quantity,
    }));

    const taxLineItem = {
      price_data: {
        currency: "eur",
        product_data: {
          name: "TVA",
          description: "Taxe appliquee a la commande",
        },
        unit_amount: Math.max(Math.round(taxAmount * 100), 50),
      },
      quantity: 1,
    };

    const shippingLineItem =
      shippingPrice > 0
        ? {
            price_data: {
              currency: "eur",
              product_data: {
                name: `Livraison - ${selectedShipping.label}`,
                description: `${selectedShipping.provider} - ${selectedShipping.deliveryEstimate}`,
              },
              unit_amount: Math.max(Math.round(shippingPrice * 100), 50),
            },
            quantity: 1,
          }
        : null;

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      line_items: shippingLineItem
        ? [...lineItems, taxLineItem, shippingLineItem]
        : [...lineItems, taxLineItem],
      success_url: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/checkout/cancel`,
      metadata: {
        integration_check: "stripe_checkout",
        shipping_method: selectedShipping.id,
        shipping_label: selectedShipping.label,
        carrier: selectedShipping.carrier,
        destination_country: destinationCountry,
        postal_code: postalCode,
      },
    });

    const order = createCheckoutOrder({
      sessionId: session.id,
      carrier: selectedShipping.carrier,
      serviceLevel: selectedShipping.service,
      shippingMethodId: selectedShipping.id,
      shippingLabel: selectedShipping.label,
      shippingPrice,
      estimatedDays: selectedShipping.estimatedDays,
      deliveryDate: selectedShipping.deliveryDate,
      destinationCountry,
      postalCode,
      subtotal,
      taxAmount,
      totalAmount,
      items: trustedItems.map((item) => ({
        productId: item.id,
        sku: item.sku,
        name: item.name,
        quantity: item.quantity,
        unitPrice: item.price,
      })),
    });

    recordPaymentMetric("success", "stripe", Date.now() - startedAt);
    logPaymentEvent("info", "Paiement initie", {
      provider: "stripe",
      itemCount: trustedItems.length,
      shippingMethod: selectedShipping.id,
      carrier: selectedShipping.carrier,
      destinationCountry,
      stripeSessionId: session.id,
      orderId: order.id,
    });
    await recordAnalyticsEvent({
      name: "checkout_session_created",
      source: "server",
      path: "/api/checkout",
      params: {
        order_id: order.id,
        stripe_session_id: session.id,
        carrier: selectedShipping.carrier,
        shipping_method: selectedShipping.id,
        destination_country: destinationCountry,
        total_amount: totalAmount,
        item_count: trustedItems.length,
      },
    });

    return NextResponse.json({ url: session.url, orderId: order.id });
  } catch (error: any) {
    recordPaymentMetric("failed", "stripe", Date.now() - startedAt);
    logPaymentEvent("error", "Echec de creation de session de paiement", {
      provider: "stripe",
      error: error?.message || "unknown_error",
    });

    return NextResponse.json(
      { error: "Impossible de creer la session de paiement. Verifiez la configuration Stripe." },
      { status: 500 }
    );
  }
}
