"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { trackPurchase } from "@/lib/analytics-client";
import { useCartStore } from "@/lib/store";
import { CheckCircle, Package, Receipt, Truck } from "lucide-react";

type OrderResponse = {
  order: {
    id: string;
    totalAmount: number;
    taxAmount: number;
    shippingPrice: number;
    items: Array<{
      productId: number;
      name: string;
      quantity: number;
      unitPrice: number;
    }>;
    carrier: string;
    shippingLabel: string;
    deliveryDate: string | null;
    trackingNumber: string | null;
    labelUrl: string | null;
    wmsStatus: string | null;
    erpInvoiceId: string | null;
    status: string;
  } | null;
  tracking: {
    statusLabel: string;
    status: string;
  } | null;
};

function CheckoutSuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const clearCart = useCartStore((state) => state.clearCart);
  const [data, setData] = useState<OrderResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadOrder() {
      if (!sessionId) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`/api/orders/session/${sessionId}`);
        if (!response.ok) {
          setLoading(false);
          return;
        }

        const payload = (await response.json()) as OrderResponse;
        setData(payload);
      } finally {
        setLoading(false);
      }
    }

    void loadOrder();
  }, [sessionId]);

  useEffect(() => {
    const order = data?.order;
    if (!order) {
      return;
    }

    trackPurchase({
      orderId: order.id,
      totalAmount: order.totalAmount,
      taxAmount: order.taxAmount,
      shippingAmount: order.shippingPrice,
      carrier: order.carrier,
      shippingLabel: order.shippingLabel,
      itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
      items: order.items.map((item) => ({
        productId: item.productId,
        name: item.name,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      })),
    });
    clearCart();
  }, [clearCart, data]);

  const order = data?.order ?? null;
  const itemCount = order?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;

  return (
    <div className="flex min-h-screen items-center justify-center bg-transparent px-4 py-12">
      <div className="w-full max-w-3xl">
        <div className="lux-panel rounded-[2.5rem] p-8 text-center lg:p-10">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-emerald-400/20 bg-emerald-500/10">
            <CheckCircle className="h-9 w-9 text-emerald-300" />
          </div>

          <p className="lux-kicker">Order confirmed</p>
          <h1 className="mt-4 text-4xl font-semibold text-white">Paiement reussi</h1>

          <p className="mx-auto mt-4 max-w-2xl text-slate-300">
            Votre commande a bien ete prise en compte. La chaine logistique est maintenant synchronisee avec le transporteur, le WMS et l&apos;ERP.
          </p>

          {loading ? (
            <div className="mx-auto mt-8 max-w-xl rounded-[1.6rem] border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
              Recuperation des details de commande...
            </div>
          ) : null}

          {order ? (
            <div className="mx-auto mt-8 rounded-[2rem] border border-white/10 bg-white/5 p-6 text-left">
              <div className="grid gap-3 text-sm text-slate-300 sm:grid-cols-2">
                <p><strong className="text-white">Commande :</strong> {order.id.slice(0, 8)}</p>
                <p>
                  <strong className="text-white">Total :</strong>{" "}
                  {order.totalAmount.toLocaleString("fr-FR", {
                    style: "currency",
                    currency: "EUR",
                  })}
                </p>
                <p><strong className="text-white">Articles :</strong> {itemCount}</p>
                <p><strong className="text-white">Transporteur :</strong> {order.carrier}</p>
                <p><strong className="text-white">Service :</strong> {order.shippingLabel}</p>
                <p><strong className="text-white">Statut WMS :</strong> {order.wmsStatus || "en attente"}</p>
                <p><strong className="text-white">Facture ERP :</strong> {order.erpInvoiceId || "en cours de creation"}</p>
                <p><strong className="text-white">Tracking :</strong> {order.trackingNumber || "genere apres expedition"}</p>
                <p><strong className="text-white">Statut livraison :</strong> {data?.tracking?.statusLabel || order.status}</p>
                <p><strong className="text-white">Livraison estimee :</strong> {order.deliveryDate || "a confirmer"}</p>
              </div>
            </div>
          ) : null}

          <div className="mx-auto mt-8 grid max-w-2xl gap-4 text-left md:grid-cols-3">
            <div className="rounded-[1.6rem] border border-white/10 bg-white/5 p-5">
              <Package className="h-5 w-5 text-sky-200" />
              <p className="mt-3 text-sm leading-7 text-slate-300">Preparation et synchronisation WMS</p>
            </div>
            <div className="rounded-[1.6rem] border border-white/10 bg-white/5 p-5">
              <Truck className="h-5 w-5 text-sky-200" />
              <p className="mt-3 text-sm leading-7 text-slate-300">Tracking temps reel et webhook transporteur</p>
            </div>
            <div className="rounded-[1.6rem] border border-white/10 bg-white/5 p-5">
              <Receipt className="h-5 w-5 text-sky-200" />
              <p className="mt-3 text-sm leading-7 text-slate-300">Creation de facture ERP et stock reserve</p>
            </div>
          </div>

          <div className="mx-auto mt-8 grid max-w-xl gap-3">
            <Link
              href="/products"
              className="inline-flex w-full items-center justify-center rounded-full bg-white px-4 py-4 font-semibold text-slate-950 transition hover:bg-slate-100"
            >
              Continuer mes achats
            </Link>
            <Link
              href="/"
              className="inline-flex w-full items-center justify-center rounded-full border border-white/10 bg-white/5 px-4 py-4 font-semibold text-white transition hover:border-sky-400/40 hover:bg-white/10"
            >
              Retour a l&apos;accueil
            </Link>
            {order?.trackingNumber ? (
              <>
                <Link
                  href={`/orders/${order.id}/tracking`}
                  className="inline-flex w-full items-center justify-center rounded-full bg-white px-4 py-4 font-semibold text-slate-950 transition hover:bg-slate-100"
                >
                  Voir le suivi de livraison
                </Link>
                <Link
                  href={`/api/logistics/track/${order.carrier}/${order.trackingNumber}`}
                  className="inline-flex w-full items-center justify-center rounded-full border border-sky-400/20 bg-sky-400/10 px-4 py-4 font-semibold text-sky-100 transition hover:bg-sky-400/15"
                >
                  Voir le tracking brut
                </Link>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutSuccess() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-300">Loading...</div>}>
      <CheckoutSuccessContent />
    </Suspense>
  );
}
