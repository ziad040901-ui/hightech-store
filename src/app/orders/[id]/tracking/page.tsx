import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrderById } from "@/lib/orders";
import { trackParcel, type CarrierId } from "@/lib/logistics";

// Page de suivi commande, affiche l'historique de livraison et le statut en temps reel.

function isCarrierId(value: string): value is CarrierId {
  return ["colissimo", "chronopost", "ups", "dhl"].includes(value);
}

export default async function OrderTrackingPage({
  params,
}: {
  params: { id: string };
}) {
  const order = getOrderById(params.id);
  if (!order) {
    return notFound();
  }

  const tracking =
    order.trackingNumber && isCarrierId(order.carrier)
      ? await trackParcel(order.carrier, order.trackingNumber)
      : null;

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-12 text-white">
      <div className="mx-auto max-w-4xl rounded-3xl border border-white/10 bg-slate-900/90 p-8 shadow-2xl shadow-slate-900/20">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-sky-300">Suivi logistique</p>
            <h1 className="mt-2 text-3xl font-semibold">Commande #{order.id.slice(0, 8)}</h1>
          </div>
          <Link
            href="/"
            className="inline-flex items-center rounded-full border border-white/10 bg-white/5 px-4 py-3 text-sm text-white transition hover:bg-white/10"
          >
            Retour a l'accueil
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div className="space-y-6 rounded-3xl border border-white/10 bg-slate-950/80 p-6">
            <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6">
              <p className="text-sm text-slate-400">Transporteur</p>
              <p className="mt-2 text-xl font-semibold">{order.carrier}</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6">
                <p className="text-sm text-slate-400">Numero de suivi</p>
                <p className="mt-2 text-xl font-semibold">{order.trackingNumber || "Non attribue"}</p>
              </div>
              <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6">
                <p className="text-sm text-slate-400">Date estimee de livraison</p>
                <p className="mt-2 text-xl font-semibold">{order.deliveryDate || "A definir"}</p>
              </div>
            </div>
            <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6">
              <p className="text-sm text-slate-400">Statut actuel</p>
              <p className="mt-2 text-2xl font-semibold text-sky-200">{order.deliveryStatus || "En attente"}</p>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6">
            <p className="text-sm uppercase tracking-[0.32em] text-slate-400">Timeline de livraison</p>
            <div className="mt-5 space-y-4">
              {order.deliveryHistory.length > 0 ? (
                order.deliveryHistory.map((event) => (
                  <div key={event.eventId} className="rounded-3xl border border-slate-800 bg-slate-950 p-4">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-white">{event.statusLabel}</p>
                        <p className="text-xs text-slate-500">{event.location || "Localisation inconnue"}</p>
                      </div>
                      <span className="text-xs text-slate-500">{new Date(event.timestamp).toLocaleString("fr-FR")}</span>
                    </div>
                    <p className="mt-3 text-sm text-slate-400">Statut interne : {event.status}</p>
                  </div>
                ))
              ) : (
                <div className="rounded-3xl border border-dashed border-slate-700 bg-slate-950 p-6 text-center text-slate-500">
                  Aucun evenement de livraison n'a encore ete enregistre.
                </div>
              )}
            </div>
          </div>
        </div>

        {tracking ? (
          <div className="mt-8 rounded-3xl border border-white/10 bg-slate-950/80 p-6">
            <h2 className="text-lg font-semibold">Mise a jour carrier</h2>
            <p className="mt-2 text-sm text-slate-400">{tracking.statusLabel || tracking.status}</p>
          </div>
        ) : null}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href={`/api/orders/${order.id}/tracking`}
            className="inline-flex w-full items-center justify-center rounded-full bg-sky-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
          >
            Recharger les donnees de suivi
          </Link>
          {order.trackingNumber ? (
            <Link
              href={`/api/logistics/track/${order.carrier}/${order.trackingNumber}`}
              className="inline-flex w-full items-center justify-center rounded-full border border-white/10 bg-white/5 px-4 py-3 text-sm text-white transition hover:bg-white/10"
            >
              Voir suivi brut transporteur
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
