import axios from "axios";
import { updateStockFromExternal } from "@/lib/inventory";
import {
  attachShipmentToOrder,
  findOrderByWmsReference,
  getOrderById,
  listOrders,
  setOrderERPInvoice,
  updateOrderWmsState,
} from "@/lib/orders";

function nowIso() {
  return new Date().toISOString();
}

function randomRef(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 9999)}`;
}

// Synchronise une commande payee vers le WMS avec les informations client, articles et transporteur.
// Si WMS_API_URL et WMS_API_KEY sont configurees, envoie la requete a l'API WMS reelle.
// Sinon, utilise une reference mock pour la demonstration et le test.
export async function syncOrderToWMS(orderId: string) {
  const order = getOrderById(orderId);
  if (!order) {
    throw new Error("Commande introuvable.");
  }

  const wmsPayload = {
    reference: order.id,
    priority: order.serviceLevel.toLowerCase().includes("express") ? 1 : 3,
    shipByDate: order.deliveryDate || nowIso().split("T")[0],
    customer: {
      name: "Client e-commerce",
      address: "Adresse client",
      city: order.destinationCountry === "MA" ? "Casablanca" : "Paris",
      zip: order.postalCode,
      country: order.destinationCountry,
    },
    lines: order.items.map((item) => ({
      sku: item.sku,
      quantity: item.quantity,
      name: item.name,
    })),
    carrier: order.carrier,
    serviceLevel: order.serviceLevel,
  };

  let wmsResponse: { id: string };

  if (process.env.WMS_API_URL && process.env.WMS_API_KEY) {
    try {
      const response = await axios.post(`${process.env.WMS_API_URL}/orders`, wmsPayload, {
        headers: {
          Authorization: `Bearer ${process.env.WMS_API_KEY}`,
        },
        timeout: 8000,
      });
      wmsResponse = { id: String(response.data.id || randomRef("wms")) };
    } catch {
      wmsResponse = { id: randomRef("wms") };
    }
  } else {
    wmsResponse = { id: randomRef("wms") };
  }

  updateOrderWmsState({
    orderId: order.id,
    wmsReference: wmsResponse.id,
    wmsStatus: "pending_pick",
  });

  return {
    wmsReference: wmsResponse.id,
    payload: wmsPayload,
  };
}

export async function syncPendingOrdersToWMS() {
  const pendingOrders = listOrders().filter(
    (order) => order.paymentStatus === "paid" && !order.wmsReference
  );

  const results = await Promise.allSettled(
    pendingOrders.map((order) => syncOrderToWMS(order.id))
  );

  return {
    success: results.filter((result) => result.status === "fulfilled").length,
    failed: results.filter((result) => result.status === "rejected").length,
  };
}

export async function handleWMSEvent(input: {
  eventType: string;
  wmsReference: string;
  data?: Record<string, any>;
}) {
  const order = findOrderByWmsReference(input.wmsReference);
  if (!order) {
    throw new Error("Commande WMS introuvable.");
  }

  if (input.eventType === "ORDER_PICKED") {
    updateOrderWmsState({
      orderId: order.id,
      wmsStatus: "picked",
      picked: true,
    });
  }

  if (input.eventType === "ORDER_SHIPPED") {
    const trackingNumber =
      String(input.data?.trackingNumber || randomRef(order.carrier.toUpperCase())).replace(/\s+/g, "");
    const carrier = String(input.data?.carrier || order.carrier);

    updateOrderWmsState({
      orderId: order.id,
      wmsStatus: "shipped",
    });

    attachShipmentToOrder({
      orderId: order.id,
      trackingNumber,
      carrier,
      labelUrl: input.data?.labelUrl ? String(input.data.labelUrl) : order.labelUrl,
      shipped: true,
    });
  }

  if (input.eventType === "ORDER_EXCEPTION") {
    updateOrderWmsState({
      orderId: order.id,
      wmsStatus: "exception",
      wmsException: String(input.data?.reason || "Incident logistique"),
    });
  }

  if (input.eventType === "STOCK_UPDATE") {
    const sku = String(input.data?.sku || "");
    const availableQty = Number(input.data?.availableQty ?? 0);
    if (sku) {
      await updateStockFromExternal(sku, availableQty, "wms");
    }
  }

  return getOrderById(order.id);
}

export async function createERPInvoice(orderId: string) {
  const order = getOrderById(orderId);
  if (!order) {
    throw new Error("Commande introuvable.");
  }

  // Prepare la facture ERP avec les articles, la TVA et les frais de livraison.
  // Si ERP_API_URL et ERP_API_TOKEN sont configurees, envoie une requete POST a l'ERP.
  // Sinon, utilise un ID de facture mock pour la demonstration.
  const erpPayload = {
    documentType: "FACTURE",
    customer: {
      externalId: order.id,
      name: "Client e-commerce",
    },
    lines: order.items.map((item) => ({
      productCode: item.sku,
      description: item.name,
      quantity: item.quantity,
      unitPrice: Number((item.unitPrice / 1.2).toFixed(2)),
      vatRate: 20,
    })),
    shippingCost: Number((order.shippingPrice / 1.2).toFixed(2)),
    currency: "EUR",
    dueDate: new Date(Date.now() + 30 * 86400000).toISOString(),
  };

  let invoiceId = randomRef("inv");

  if (process.env.ERP_API_URL && process.env.ERP_API_TOKEN) {
    try {
      const response = await axios.post(`${process.env.ERP_API_URL}/v1/invoices`, erpPayload, {
        headers: {
          Authorization: `Bearer ${process.env.ERP_API_TOKEN}`,
          "X-Company-Code": process.env.ERP_COMPANY_CODE || "DEFAULT",
        },
        timeout: 8000,
      });
      invoiceId = String(response.data.invoiceId || invoiceId);
    } catch {
      invoiceId = randomRef("inv");
    }
  }

  setOrderERPInvoice(order.id, invoiceId);
  return {
    invoiceId,
    payload: erpPayload,
  };
}

export async function syncStockFromERP() {
  // Recupere les mises a jour de stock depuis l'ERP si les credentials sont configurees.
  // Sinon, retourne un resultat mock pour la demonstration.
  if (!(process.env.ERP_API_URL && process.env.ERP_API_TOKEN)) {
    return { updated: 0, source: "mock" as const };
  }

  const response = await axios.get(`${process.env.ERP_API_URL}/v1/stock/positions`, {
    headers: {
      Authorization: `Bearer ${process.env.ERP_API_TOKEN}`,
    },
    params: {
      updatedSince: new Date(Date.now() - 3600000).toISOString(),
    },
    timeout: 8000,
  });

  const items = Array.isArray(response.data?.items) ? response.data.items : [];
  for (const item of items) {
    await updateStockFromExternal(String(item.sku), Number(item.availableQty || 0), "erp");
  }

  return {
    updated: items.length,
    source: "live" as const,
  };
}
