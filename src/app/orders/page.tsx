"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ProtectedRoute from "@/components/auth/ProtectedRoute";

interface Order {
  id: string;
  status: string;
  carrier: string;
  trackingNumber: string | null;
  totalAmount: number;
  createdAt: string;
  items: Array<{
    name: string;
    quantity: number;
    unitPrice: number;
  }>;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchOrders() {
      try {
        const response = await fetch("/api/orders");
        if (!response.ok) {
          throw new Error("Erreur lors de la récupération des commandes");
        }
        const data = await response.json();
        setOrders(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erreur inconnue");
      } finally {
        setLoading(false);
      }
    }

    fetchOrders();
  }, []);

  if (loading) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen bg-transparent px-4 py-10 lg:py-14">
          <div className="container mx-auto">
            <section className="lux-panel mx-auto max-w-4xl rounded-[2.5rem] p-8 lg:p-10">
              <p className="lux-kicker">Commandes</p>
              <h1 className="mt-4 text-4xl font-semibold text-white">Mes commandes</h1>
              <p className="mt-4 text-slate-300">Chargement...</p>
            </section>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  if (error) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen bg-transparent px-4 py-10 lg:py-14">
          <div className="container mx-auto">
            <section className="lux-panel mx-auto max-w-4xl rounded-[2.5rem] p-8 lg:p-10">
              <p className="lux-kicker">Commandes</p>
              <h1 className="mt-4 text-4xl font-semibold text-white">Mes commandes</h1>
              <p className="mt-4 text-red-400">Erreur: {error}</p>
              <Link
                href="/products"
                className="mt-8 inline-flex items-center justify-center rounded-full border border-cyan-300/30 bg-cyan-500/16 px-6 py-4 text-sm font-semibold text-cyan-50 transition hover:bg-cyan-400/24"
              >
                Continuer mes achats
              </Link>
            </section>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-transparent px-4 py-10 lg:py-14">
        <div className="container mx-auto">
          <section className="lux-panel mx-auto max-w-4xl rounded-[2.5rem] p-8 lg:p-10">
            <p className="lux-kicker">Commandes</p>
            <h1 className="mt-4 text-4xl font-semibold text-white">Mes commandes</h1>

            {orders.length === 0 ? (
              <div className="mt-8">
                <p className="text-slate-300">Aucune commande trouvée.</p>
                <Link
                  href="/products"
                  className="mt-4 inline-flex items-center justify-center rounded-full border border-cyan-300/30 bg-cyan-500/16 px-6 py-4 text-sm font-semibold text-cyan-50 transition hover:bg-cyan-400/24"
                >
                  Commencer mes achats
                </Link>
              </div>
            ) : (
              <div className="mt-8 space-y-6">
                {orders.map((order) => (
                  <div key={order.id} className="rounded-lg border border-white/10 bg-white/5 p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-lg font-semibold text-white">
                          Commande #{order.id.slice(-8)}
                        </h3>
                        <p className="text-sm text-slate-400">
                          {new Date(order.createdAt).toLocaleDateString('fr-FR')}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-semibold text-white">
                          {order.totalAmount.toFixed(2)} €
                        </p>
                        <p className="text-sm text-slate-400 capitalize">
                          {order.status.replace('_', ' ')}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4">
                      <p className="text-sm text-slate-300">
                        {order.items.length} article{order.items.length > 1 ? 's' : ''} •
                        Transporteur: {order.carrier}
                        {order.trackingNumber && ` • N°: ${order.trackingNumber}`}
                      </p>
                    </div>

                    {order.trackingNumber && (
                      <div className="mt-4">
                        <Link
                          href={`/orders/${order.id}/tracking`}
                          className="inline-flex items-center justify-center rounded-full border border-cyan-300/30 bg-cyan-500/16 px-4 py-2 text-sm font-semibold text-cyan-50 transition hover:bg-cyan-400/24"
                        >
                          Suivre ma commande
                        </Link>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="mt-8 flex gap-4">
              <Link
                href="/products"
                className="inline-flex items-center justify-center rounded-full border border-cyan-300/30 bg-cyan-500/16 px-6 py-4 text-sm font-semibold text-cyan-50 transition hover:bg-cyan-400/24"
              >
                Continuer mes achats
              </Link>

              <button
                onClick={async () => {
                  try {
                    const response = await fetch("/api/orders/demo", { method: "POST" });
                    if (response.ok) {
                      window.location.reload();
                    }
                  } catch (err) {
                    console.error("Erreur lors de la création de la commande de démo:", err);
                  }
                }}
                className="inline-flex items-center justify-center rounded-full border border-orange-300/30 bg-orange-500/16 px-6 py-4 text-sm font-semibold text-orange-50 transition hover:bg-orange-400/24"
              >
                Créer une commande de démo
              </button>
            </div>
          </section>
        </div>
      </div>
    </ProtectedRoute>
  );
}
