import { NextRequest, NextResponse } from "next/server";
import { recordAnalyticsEvent } from "@/lib/analytics";
import { hasProcessedWebhook, markWebhookProcessed } from "@/lib/idempotency";
import { createERPInvoice, syncOrderToWMS } from "@/lib/integrations";
import { reserveInventoryForOrder } from "@/lib/inventory";
import { logPaymentEvent, recordWebhookMetric } from "@/lib/monitoring";
import { getOrderBySessionId, markOrderPaid } from "@/lib/orders";
import { createShipmentForOrder } from "@/lib/logistics";
import type Stripe from "stripe";
import { stripe, webhookSecret } from "@/lib/stripe";

export async function POST(request: NextRequest) {
  const signature = request.headers.get("stripe-signature");
  if (!signature || !webhookSecret) {
    if (!webhookSecret) {
      console.error("[Stripe] STRIPE_WEBHOOK_SECRET missing");
    }

    return NextResponse.json(
      { error: "Signature Stripe manquante ou secret webhook non configure." },
      { status: 400 }
    );
  }

  const payload = await request.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(payload, signature, webhookSecret);
  } catch (error: any) {
    recordWebhookMetric("failed");
    logPaymentEvent("error", "Webhook Stripe invalide", {
      provider: "stripe",
      error: error.message,
    });
    return NextResponse.json({ error: `Webhook Error: ${error.message}` }, { status: 400 });
  }

  if (hasProcessedWebhook(event.id)) {
    recordWebhookMetric("duplicate");
    logPaymentEvent("warn", "Webhook Stripe duplique ignore", {
      provider: "stripe",
      eventId: event.id,
      eventType: event.type,
    });
    return NextResponse.json({ received: true, duplicate: true });
  }

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const order = markOrderPaid(session.id);

      logPaymentEvent("info", "Paiement Stripe confirme", {
        provider: "stripe",
        eventId: event.id,
        eventType: event.type,
        stripeSessionId: session.id,
        orderId: order?.id || null,
      });

      if (order) {
        // Reserve le stock en WMS avant de generer l'expedition.
        await reserveInventoryForOrder(order);

        try {
          // Creation automatique d'une expedition et d'un numero de suivi.
          await createShipmentForOrder(order);
        } catch (error) {
          console.error("Echec creation expedition", error);
        }

        await recordAnalyticsEvent({
          name: "purchase_confirmed_server",
          source: "server",
          path: "/api/webhook",
          params: {
            order_id: order.id,
            stripe_session_id: session.id,
            carrier: order.carrier,
            shipping_label: order.shippingLabel,
            tracking_number: order.trackingNumber,
            total_amount: order.totalAmount,
            item_count: order.items.reduce((sum, item) => sum + item.quantity, 0),
          },
        });

        try {
          await syncOrderToWMS(order.id);
        } catch (error) {
          console.error("Echec sync WMS", error);
        }

        try {
          await createERPInvoice(order.id);
        } catch (error) {
          console.error("Echec creation facture ERP", error);
        }
      }
    }

    if (event.type === "checkout.session.async_payment_failed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const order = getOrderBySessionId(session.id);
      logPaymentEvent("warn", "Paiement Stripe echoue", {
        provider: "stripe",
        eventId: event.id,
        eventType: event.type,
        stripeSessionId: session.id,
        orderId: order?.id || null,
      });
    }

    markWebhookProcessed(event.id);
    recordWebhookMetric("processed");
  } catch (error: any) {
    recordWebhookMetric("failed");
    logPaymentEvent("error", "Erreur pendant le traitement du webhook", {
      provider: "stripe",
      eventId: event.id,
      eventType: event.type,
      error: error?.message || "unknown_error",
    });
    return NextResponse.json({ error: "Erreur interne webhook." }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
