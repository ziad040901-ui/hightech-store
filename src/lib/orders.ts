import { randomUUID } from "crypto";

export type OrderItemRecord = {
  productId: number;
  sku: string;
  name: string;
  quantity: number;
  unitPrice: number;
};

export type DeliveryHistoryEvent = {
  eventId: string;
  carrier: string;
  status: string;
  statusLabel: string;
  location: string | null;
  timestamp: string;
};

export type OrderRecord = {
  id: string;
  sessionId: string;
  paymentStatus: "pending" | "paid";
  status:
    | "checkout_created"
    | "paid"
    | "pending_pick"
    | "picked"
    | "shipped"
    | "delivered"
    | "exception";
  carrier: string;
  serviceLevel: string;
  shippingMethodId: string;
  shippingLabel: string;
  shippingPrice: number;
  estimatedDays: number | null;
  deliveryDate: string | null;
  destinationCountry: string;
  postalCode: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  items: OrderItemRecord[];
  trackingNumber: string | null;
  labelUrl: string | null;
  wmsReference: string | null;
  wmsStatus: string | null;
  wmsException: string | null;
  erpInvoiceId: string | null;
  createdAt: string;
  updatedAt: string;
  deliveredAt: string | null;
  shippedAt: string | null;
  pickedAt: string | null;
  deliveryStatus: string | null;
  deliveryHistory: DeliveryHistoryEvent[];
};

const ordersById = new Map<string, OrderRecord>();
const orderIdsBySession = new Map<string, string>();
const orderIdsByTracking = new Map<string, string>();

function nowIso() {
  return new Date().toISOString();
}

function saveOrder(order: OrderRecord) {
  order.updatedAt = nowIso();

  const existing = ordersById.get(order.id);
  if (existing && existing.trackingNumber && (existing.trackingNumber !== order.trackingNumber || existing.carrier !== order.carrier)) {
    orderIdsByTracking.delete(`${existing.carrier}:${existing.trackingNumber}`);
  }

  ordersById.set(order.id, order);
  orderIdsBySession.set(order.sessionId, order.id);

  if (order.trackingNumber) {
    orderIdsByTracking.set(`${order.carrier}:${order.trackingNumber}`, order.id);
  }

  return order;
}

export function createCheckoutOrder(input: {
  sessionId: string;
  carrier: string;
  serviceLevel: string;
  shippingMethodId: string;
  shippingLabel: string;
  shippingPrice: number;
  estimatedDays: number | null;
  deliveryDate: string | null;
  destinationCountry: string;
  postalCode: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  items: OrderItemRecord[];
}) {
  const existing = getOrderBySessionId(input.sessionId);
  if (existing) {
    return existing;
  }

  const timestamp = nowIso();
  const order: OrderRecord = {
    id: randomUUID(),
    sessionId: input.sessionId,
    paymentStatus: "pending",
    status: "checkout_created",
    carrier: input.carrier,
    serviceLevel: input.serviceLevel,
    shippingMethodId: input.shippingMethodId,
    shippingLabel: input.shippingLabel,
    shippingPrice: input.shippingPrice,
    estimatedDays: input.estimatedDays,
    deliveryDate: input.deliveryDate,
    destinationCountry: input.destinationCountry,
    postalCode: input.postalCode,
    subtotal: input.subtotal,
    taxAmount: input.taxAmount,
    totalAmount: input.totalAmount,
    items: input.items,
    trackingNumber: null,
    labelUrl: null,
    wmsReference: null,
    wmsStatus: null,
    wmsException: null,
    erpInvoiceId: null,
    createdAt: timestamp,
    updatedAt: timestamp,
    deliveredAt: null,
    shippedAt: null,
    pickedAt: null,
    deliveryStatus: null,
    deliveryHistory: [],
  };

  return saveOrder(order);
}

export function listOrders() {
  return Array.from(ordersById.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getOrderById(orderId: string) {
  return ordersById.get(orderId) ?? null;
}

export function getOrderBySessionId(sessionId: string) {
  const orderId = orderIdsBySession.get(sessionId);
  if (!orderId) {
    return null;
  }

  return getOrderById(orderId);
}

export function getOrderByTrackingNumber(carrier: string, trackingNumber: string) {
  const orderId = orderIdsByTracking.get(`${carrier}:${trackingNumber}`);
  if (!orderId) {
    return null;
  }

  return getOrderById(orderId);
}

export function markOrderPaid(sessionId: string) {
  const order = getOrderBySessionId(sessionId);
  if (!order) {
    return null;
  }

  order.paymentStatus = "paid";
  order.status = order.status === "checkout_created" ? "paid" : order.status;
  return saveOrder(order);
}

export function attachShipmentToOrder(input: {
  orderId: string;
  trackingNumber: string;
  carrier: string;
  labelUrl?: string | null;
  shipped?: boolean;
}) {
  const order = getOrderById(input.orderId);
  if (!order) {
    return null;
  }

  order.trackingNumber = input.trackingNumber;
  order.carrier = input.carrier;
  order.labelUrl = input.labelUrl ?? order.labelUrl;
  order.deliveryStatus = order.deliveryStatus ?? "label_created";

  if (input.shipped) {
    order.status = "shipped";
    order.shippedAt = nowIso();
  }

  return saveOrder(order);
}

export function updateOrderWmsState(input: {
  orderId: string;
  wmsReference?: string | null;
  wmsStatus?: string | null;
  wmsException?: string | null;
  picked?: boolean;
}) {
  const order = getOrderById(input.orderId);
  if (!order) {
    return null;
  }

  if (input.wmsReference !== undefined) {
    order.wmsReference = input.wmsReference;
  }

  if (input.wmsStatus !== undefined) {
    order.wmsStatus = input.wmsStatus;
  }

  if (input.wmsException !== undefined) {
    order.wmsException = input.wmsException;
  }

  if (input.picked) {
    order.pickedAt = nowIso();
    order.status = "picked";
  }

  if (input.wmsStatus === "pending_pick" && order.status === "paid") {
    order.status = "pending_pick";
  }

  if (input.wmsStatus === "exception") {
    order.status = "exception";
  }

  return saveOrder(order);
}

export function setOrderERPInvoice(orderId: string, invoiceId: string) {
  const order = getOrderById(orderId);
  if (!order) {
    return null;
  }

  order.erpInvoiceId = invoiceId;
  return saveOrder(order);
}

export function addDeliveryEvent(orderId: string, event: DeliveryHistoryEvent) {
  const order = getOrderById(orderId);
  if (!order) {
    return null;
  }

  order.deliveryHistory.unshift(event);
  order.deliveryStatus = event.status;

  if (event.status === "delivered") {
    order.status = "delivered";
    order.deliveredAt = event.timestamp;
  } else if (event.status === "out_for_delivery" || event.status === "in_transit") {
    if (order.status !== "delivered") {
      order.status = "shipped";
    }
  } else if (event.status === "exception" || event.status === "failed_attempt") {
    order.status = "exception";
  }

  return saveOrder(order);
}

export function findOrderByWmsReference(wmsReference: string) {
  return listOrders().find((order) => order.wmsReference === wmsReference) ?? null;
}

export function createDemoOrder() {
  const timestamp = nowIso();
  const order: OrderRecord = {
    id: randomUUID(),
    sessionId: `demo-${randomUUID()}`,
    paymentStatus: "paid",
    status: "paid",
    carrier: "colissimo",
    serviceLevel: "standard",
    shippingMethodId: "colissimo-standard",
    shippingLabel: "Demo Label",
    shippingPrice: 5.99,
    estimatedDays: 3,
    deliveryDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    destinationCountry: "FR",
    postalCode: "75001",
    subtotal: 49.99,
    taxAmount: 9.99,
    totalAmount: 65.97,
    items: [
      {
        productId: 1,
        sku: "DEMO-001",
        name: "Produit de démonstration",
        quantity: 1,
        unitPrice: 49.99,
      },
    ],
    trackingNumber: `DEMO${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
    labelUrl: null,
    wmsReference: null,
    wmsStatus: null,
    wmsException: null,
    erpInvoiceId: null,
    createdAt: timestamp,
    updatedAt: timestamp,
    deliveredAt: null,
    shippedAt: null,
    pickedAt: null,
    deliveryStatus: null,
    deliveryHistory: [],
  };

  return saveOrder(order);
}
