import { getInventoryEmitter, getInventorySnapshot, getOpenPurchaseOrders } from "@/lib/inventory";

export async function GET(request: Request) {
  const encoder = new TextEncoder();
  const emitter = getInventoryEmitter();

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const pushEvent = (event: string, data: unknown) => {
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
        );
      };

      const heartbeat = setInterval(() => {
        pushEvent("ping", { ok: true, timestamp: new Date().toISOString() });
      }, 30000);

      const onUpdated = (payload: unknown) => pushEvent("stock_update", payload);
      const onLow = (payload: unknown) => pushEvent("stock_low", payload);
      const onOut = (payload: unknown) => pushEvent("stock_out", payload);
      const onReorder = (payload: unknown) => pushEvent("stock_reorder", payload);

      pushEvent("snapshot", {
        inventory: getInventorySnapshot(),
        purchaseOrders: getOpenPurchaseOrders(),
      });

      emitter.on("stock:updated", onUpdated);
      emitter.on("stock:low", onLow);
      emitter.on("stock:out", onOut);
      emitter.on("stock:reorder", onReorder);

      const abortSignal = request.signal;
      abortSignal.addEventListener("abort", () => {
        clearInterval(heartbeat);
        emitter.off("stock:updated", onUpdated);
        emitter.off("stock:low", onLow);
        emitter.off("stock:out", onOut);
        emitter.off("stock:reorder", onReorder);
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
