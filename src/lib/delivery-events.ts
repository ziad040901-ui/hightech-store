import { createHash, createHmac, timingSafeEqual } from "crypto";
import { markWebhookProcessed, hasProcessedWebhook } from "@/lib/idempotency";
import { commitInventoryForOrder } from "@/lib/inventory";
import {
  addDeliveryEvent,
  getOrderByTrackingNumber,
  type DeliveryHistoryEvent,
} from "@/lib/orders";
import type { CarrierId } from "@/lib/logistics";

type NormalizedDeliveryEvent = DeliveryHistoryEvent & {
  trackingNumber: string;
};

type QueueJob = {
  carrier: CarrierId;
  payloadText: string;
};

const STATUS_MAP: Record<string, string> = {
  LIVCFM: "delivered",
  ENCOURS: "in_transit",
  TRTPLT: "out_for_delivery",
  delivered: "delivered",
  in_transit: "in_transit",
  out_for_delivery: "out_for_delivery",
  failed_attempt: "failed_attempt",
  returned: "returned",
  exception: "exception",
  D: "delivered",
  I: "in_transit",
  O: "out_for_delivery",
};

const processingQueue: QueueJob[] = [];
let isProcessingQueue = false;

function safeEqualHex(expected: string, provided: string) {
  const expectedBuffer = Buffer.from(expected, "hex");
  const providedBuffer = Buffer.from(provided, "hex");

  if (expectedBuffer.length !== providedBuffer.length) {
    return false;
  }

  return timingSafeEqual(expectedBuffer, providedBuffer);
}

export function verifyCarrierWebhookSignature(
  carrier: CarrierId,
  payloadText: string,
  headers: Headers
) {
  if (carrier === "colissimo") {
    const secret = process.env.COLISSIMO_WEBHOOK_SECRET;
    if (!secret) {
      return true;
    }

    const providedSignature = headers.get("x-colissimo-signature");
    if (!providedSignature) {
      return false;
    }

    const expectedSignature = createHmac("sha256", secret).update(payloadText).digest("hex");
    return safeEqualHex(expectedSignature, providedSignature);
  }

  if (carrier === "ups") {
    const secret = process.env.UPS_WEBHOOK_SECRET;
    if (!secret) {
      return true;
    }

    const providedSignature = headers.get("x-ups-signature");
    if (!providedSignature) {
      return false;
    }

    const expectedSignature = createHash("md5").update(`${payloadText}${secret}`).digest("hex");
    return safeEqualHex(expectedSignature, providedSignature);
  }

  if (carrier === "dhl") {
    const secret = process.env.DHL_WEBHOOK_SECRET;
    if (!secret) {
      return true;
    }

    const providedToken =
      headers.get("x-dhl-signature") || headers.get("authorization")?.replace(/^Bearer\s+/i, "");

    if (!providedToken) {
      return false;
    }

    const expectedSignature = createHmac("sha256", secret).update(payloadText).digest("hex");
    return providedToken === secret || safeEqualHex(expectedSignature, providedToken);
  }

  const secret = process.env.CHRONOPOST_WEBHOOK_SECRET;
  if (!secret) {
    return true;
  }

  return headers.get("x-chronopost-token") === secret;
}

function normalizeStatus(rawStatus: string | undefined) {
  if (!rawStatus) {
    return "unknown";
  }

  return STATUS_MAP[rawStatus] || rawStatus.toLowerCase();
}

function normalizeCarrierPayload(carrier: CarrierId, payload: Record<string, any>) {
  if (carrier === "colissimo") {
    return {
      eventId: String(payload.eventId || payload.id || `${payload.parcelNumber}-${payload.event?.date || Date.now()}`),
      trackingNumber: String(payload.parcelNumber || payload.trackingNumber || ""),
      status: normalizeStatus(payload.event?.code),
      statusLabel: String(payload.event?.label || "Mise a jour de livraison"),
      location: payload.event?.city ? String(payload.event.city) : null,
      timestamp: String(payload.event?.date || new Date().toISOString()),
    };
  }

  if (carrier === "ups") {
    return {
      eventId: String(payload.eventId || payload.id || `${payload.trackingNumber}-${payload.timestamp || Date.now()}`),
      trackingNumber: String(payload.trackingNumber || payload.parcelNumber || ""),
      status: normalizeStatus(payload.status?.code || payload.statusCode),
      statusLabel: String(payload.status?.label || payload.description || "Mise a jour UPS"),
      location: payload.location ? String(payload.location) : null,
      timestamp: String(payload.timestamp || new Date().toISOString()),
    };
  }

  if (carrier === "dhl") {
    return {
      eventId: String(payload.eventId || payload.id || `${payload.shipmentTrackingNumber}-${payload.timestamp || Date.now()}`),
      trackingNumber: String(payload.shipmentTrackingNumber || payload.trackingNumber || ""),
      status: normalizeStatus(payload.statusCode || payload.status?.code),
      statusLabel: String(payload.description || payload.status?.label || "Mise a jour DHL"),
      location: payload.location ? String(payload.location) : null,
      timestamp: String(payload.timestamp || new Date().toISOString()),
    };
  }

  return {
    eventId: String(payload.eventId || payload.id || `${payload.trackingNumber}-${payload.timestamp || Date.now()}`),
    trackingNumber: String(payload.trackingNumber || payload.parcelNumber || ""),
    status: normalizeStatus(payload.statusCode || payload.status?.code),
    statusLabel: String(payload.description || payload.status?.label || "Mise a jour Chronopost"),
    location: payload.location ? String(payload.location) : null,
    timestamp: String(payload.timestamp || new Date().toISOString()),
  };
}

export async function processDeliveryEvent(event: NormalizedDeliveryEvent) {
  const order = getOrderByTrackingNumber(event.carrier, event.trackingNumber);
  if (!order) {
    return;
  }

  addDeliveryEvent(order.id, event);

  if (event.status === "delivered") {
    await commitInventoryForOrder(order);
  }
}

async function processWebhookQueue() {
  if (isProcessingQueue) {
    return;
  }

  isProcessingQueue = true;

  while (processingQueue.length > 0) {
    const job = processingQueue.shift();
    if (!job) {
      continue;
    }

    try {
      const payload = JSON.parse(job.payloadText);
      const normalized = normalizeCarrierPayload(job.carrier, payload);
      const idempotencyKey = `delivery:${job.carrier}:${normalized.eventId}`;

      if (hasProcessedWebhook(idempotencyKey)) {
        continue;
      }

      markWebhookProcessed(idempotencyKey);

      await processDeliveryEvent({
        carrier: job.carrier,
        eventId: normalized.eventId,
        trackingNumber: normalized.trackingNumber,
        status: normalized.status,
        statusLabel: normalized.statusLabel,
        location: normalized.location,
        timestamp: normalized.timestamp,
      });
    } catch (error) {
      console.error("Erreur de traitement webhook livraison", error);
    }
  }

  isProcessingQueue = false;
}

export function enqueueCarrierWebhook(carrier: CarrierId, payloadText: string) {
  processingQueue.push({ carrier, payloadText });
  queueMicrotask(() => {
    void processWebhookQueue();
  });
}
