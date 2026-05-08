import { EventEmitter } from "events";
import { getProductSku } from "@/lib/catalog";
import { products } from "@/lib/products";
import {
  getInventoryStockKey,
  redisGetNumber,
  redisIncrementBy,
  redisReserveStockLua,
  redisSetNumber,
} from "@/lib/redis";

export type InventoryRecord = {
  sku: string;
  productId: number;
  productName: string;
  availableQty: number;
  reservedQty: number;
  lowStockThreshold: number;
  reorderPoint: number;
  reorderQuantity: number;
  supplierId: string;
  isInStock: boolean;
  lastUpdatedAt: string;
};

export type PurchaseOrderRecord = {
  id: string;
  sku: string;
  quantity: number;
  supplierId: string;
  status: "pending" | "ordered" | "received";
  createdAt: string;
};

const inventoryEvents = new EventEmitter();
const inventoryStore = new Map<string, InventoryRecord>();
const purchaseOrders: PurchaseOrderRecord[] = [];
const lowStockAlertCooldown = new Map<string, number>();
const skuLocks = new Map<string, Promise<void>>();

function nowIso() {
  return new Date().toISOString();
}

function nowMs() {
  return Date.now();
}

for (const product of products) {
  const sku = getProductSku(product.id);
  const availableQty = Math.max(4, 18 - product.id);

  inventoryStore.set(sku, {
    sku,
    productId: product.id,
    productName: product.name,
    availableQty,
    reservedQty: 0,
    lowStockThreshold: 4,
    reorderPoint: 6,
    reorderQuantity: 20,
    supplierId: `supplier-${String(product.id).padStart(2, "0")}`,
    isInStock: availableQty > 0,
    lastUpdatedAt: nowIso(),
  });
}

async function withSkuLock<T>(sku: string, operation: () => Promise<T>) {
  const previousLock = skuLocks.get(sku) ?? Promise.resolve();
  let releaseLock!: () => void;
  const nextLock = new Promise<void>((resolve) => {
    releaseLock = resolve;
  });
  const queuedLock = previousLock.then(() => nextLock);

  skuLocks.set(sku, queuedLock);
  await previousLock;

  try {
    return await operation();
  } finally {
    releaseLock();
    if (skuLocks.get(sku) === queuedLock) {
      skuLocks.delete(sku);
    }
  }
}

function emitInventoryEvent(type: string, payload: Record<string, unknown>) {
  inventoryEvents.emit(type, {
    ...payload,
    timestamp: nowIso(),
  });
}

function logLowStockAlert(record: InventoryRecord) {
  console.warn(`[Inventory] Low stock alert: ${record.sku} (${record.availableQty} remaining)`);
}

function markUpdated(record: InventoryRecord) {
  record.isInStock = record.availableQty > 0;
  record.lastUpdatedAt = nowIso();
  inventoryStore.set(record.sku, record);
  return record;
}

async function maybeTriggerLowStockFlow(record: InventoryRecord) {
  if (record.availableQty <= 0) {
    emitInventoryEvent("stock:out", { sku: record.sku, qty: 0, productName: record.productName });
    return;
  }

  if (record.availableQty <= record.lowStockThreshold) {
    const cooldownUntil = lowStockAlertCooldown.get(record.sku) ?? 0;
    if (cooldownUntil <= nowMs()) {
      lowStockAlertCooldown.set(record.sku, nowMs() + 24 * 60 * 60 * 1000);
      logLowStockAlert(record);
      emitInventoryEvent("stock:low", {
        sku: record.sku,
        qty: record.availableQty,
        productName: record.productName,
      });
    }
  }

  if (record.availableQty <= record.reorderPoint) {
    const existingPurchaseOrder = purchaseOrders.find(
      (purchaseOrder) => purchaseOrder.sku === record.sku && purchaseOrder.status === "pending"
    );

    if (!existingPurchaseOrder) {
      const purchaseOrder: PurchaseOrderRecord = {
        id: `po-${nowMs()}-${record.productId}`,
        sku: record.sku,
        quantity: record.reorderQuantity,
        supplierId: record.supplierId,
        status: "pending",
        createdAt: nowIso(),
      };

      purchaseOrders.unshift(purchaseOrder);
      emitInventoryEvent("stock:reorder", purchaseOrder);
    }
  }
}

export function getInventoryEmitter() {
  return inventoryEvents;
}

export function getInventorySnapshot() {
  return Array.from(inventoryStore.values()).sort((a, b) => a.sku.localeCompare(b.sku));
}

export function getOpenPurchaseOrders() {
  return purchaseOrders.filter((purchaseOrder) => purchaseOrder.status === "pending");
}

export async function getStock(sku: string) {
  const record = inventoryStore.get(sku);
  if (!record) {
    return null;
  }

  const redisQty = await redisGetNumber(getInventoryStockKey(sku));
  if (redisQty !== null && Number.isFinite(redisQty)) {
    record.availableQty = Math.max(0, Math.trunc(redisQty));
    markUpdated(record);
  }

  return record;
}

export async function reserveStock(sku: string, quantity: number, orderId?: string) {
  return withSkuLock(sku, async () => {
    const record = inventoryStore.get(sku);
    if (!record) {
      throw new Error(`SKU inconnu: ${sku}`);
    }

    const stockKey = getInventoryStockKey(sku);
    const redisQty = await redisGetNumber(stockKey);
    if (redisQty === null) {
      await redisSetNumber(stockKey, record.availableQty);
    }

    const redisReserved = await redisReserveStockLua(stockKey, quantity);
    if (redisReserved === false) {
      throw new Error(`Stock insuffisant pour ${sku}`);
    }

    if (redisReserved === true) {
      console.info(`[Inventory] Redis Lua reservation success: ${sku} x${quantity}`);
      const remainingQty = await redisGetNumber(stockKey);
      record.availableQty =
        remainingQty !== null && Number.isFinite(remainingQty)
          ? Math.max(0, Math.trunc(remainingQty))
          : Math.max(0, record.availableQty - quantity);
    } else {
      if (record.availableQty < quantity) {
        throw new Error(`Stock insuffisant pour ${sku}`);
      }

      record.availableQty -= quantity;
    }

    record.reservedQty += quantity;
    markUpdated(record);

    emitInventoryEvent("stock:updated", {
      sku,
      qty: record.availableQty,
      reservedQty: record.reservedQty,
      orderId: orderId ?? null,
      action: "reserve",
    });

    await maybeTriggerLowStockFlow(record);
    return record;
  });
}

export async function releaseStock(sku: string, quantity: number) {
  return withSkuLock(sku, async () => {
    const record = inventoryStore.get(sku);
    if (!record) {
      throw new Error(`SKU inconnu: ${sku}`);
    }

    const redisQty = await redisIncrementBy(getInventoryStockKey(sku), quantity);
    record.availableQty =
      redisQty !== null && Number.isFinite(redisQty)
        ? Math.max(0, Math.trunc(redisQty))
        : record.availableQty + quantity;
    record.reservedQty = Math.max(0, record.reservedQty - quantity);
    markUpdated(record);

    emitInventoryEvent("stock:updated", {
      sku,
      qty: record.availableQty,
      reservedQty: record.reservedQty,
      action: "release",
    });

    return record;
  });
}

export async function commitReservedStock(sku: string, quantity: number) {
  return withSkuLock(sku, async () => {
    const record = inventoryStore.get(sku);
    if (!record) {
      throw new Error(`SKU inconnu: ${sku}`);
    }

    record.reservedQty = Math.max(0, record.reservedQty - quantity);
    markUpdated(record);

    emitInventoryEvent("stock:updated", {
      sku,
      qty: record.availableQty,
      reservedQty: record.reservedQty,
      action: "commit",
    });

    return record;
  });
}

export async function updateStockFromExternal(sku: string, availableQty: number, source = "external") {
  return withSkuLock(sku, async () => {
    const record = inventoryStore.get(sku);
    if (!record) {
      throw new Error(`SKU inconnu: ${sku}`);
    }

    record.availableQty = Math.max(0, Math.trunc(availableQty));
    markUpdated(record);

    emitInventoryEvent("stock:updated", {
      sku,
      qty: record.availableQty,
      reservedQty: record.reservedQty,
      action: "sync",
      source,
    });

    await maybeTriggerLowStockFlow(record);
    return record;
  });
}

export async function reserveInventoryForOrder(order: {
  id: string;
  items: Array<{ sku: string; quantity: number }>;
}) {
  for (const item of order.items) {
    await reserveStock(item.sku, item.quantity, order.id);
  }
}

export async function commitInventoryForOrder(order: {
  items: Array<{ sku: string; quantity: number }>;
}) {
  for (const item of order.items) {
    await commitReservedStock(item.sku, item.quantity);
  }
}

export async function releaseInventoryForOrder(order: {
  items: Array<{ sku: string; quantity: number }>;
}) {
  for (const item of order.items) {
    await releaseStock(item.sku, item.quantity);
  }
}
