"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  trackAddPaymentInfo,
  trackAddShippingInfo,
  trackBeginCheckout,
} from "@/lib/analytics-client";
import { useCartStore } from "@/lib/store";
import { ShippingEstimate } from "@/lib/logistics";
import ProtectedRoute from "@/components/auth/ProtectedRoute";

export default function CheckoutPage() {
  return (
    <ProtectedRoute>
      <CheckoutContent />
    </ProtectedRoute>
  );
}

function CheckoutContent() {
  const items = useCartStore((state) => state.items);
  const total = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shippingOptions, setShippingOptions] = useState<ShippingEstimate[]>([]);
  const [selectedShippingId, setSelectedShippingId] = useState<string | null>(null);
  const [shippingCountry, setShippingCountry] = useState("MA");
  const [postalCode, setPostalCode] = useState("20000");
  const [shippingLoading, setShippingLoading] = useState(false);
  const [shippingError, setShippingError] = useState<string | null>(null);
  const trackedCheckoutKey = useRef<string | null>(null);
  const trackedShippingKey = useRef<string | null>(null);

  const selectedShipping =
    shippingOptions.find((option) => option.id === selectedShippingId) ??
    shippingOptions[0] ??
    null;
  const shippingPrice = selectedShipping?.price ?? 0;
  const tax = total * 0.2;
  const finalTotal = total + tax + shippingPrice;

  useEffect(() => {
    async function loadShipping() {
      if (items.length === 0) {
        setShippingOptions([]);
        setSelectedShippingId(null);
        return;
      }

      setShippingLoading(true);
      setShippingError(null);

      try {
        const response = await fetch("/api/shipping/calculate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            items,
            destinationCountry: shippingCountry,
            postalCode,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          setShippingOptions([]);
          setSelectedShippingId(null);
          setShippingError(data.error || "Impossible de calculer la livraison.");
          return;
        }

        setShippingOptions(data.estimates || []);
        setSelectedShippingId((currentId) =>
          data.estimates?.find((option: ShippingEstimate) => option.id === currentId)
            ? currentId
            : data.estimates?.[0]?.id ?? null
        );
      } catch {
        setShippingOptions([]);
        setSelectedShippingId(null);
        setShippingError("Erreur lors du calcul des frais de livraison.");
      } finally {
        setShippingLoading(false);
      }
    }

    loadShipping();
  }, [items, shippingCountry, postalCode]);

  useEffect(() => {
    if (items.length === 0) {
      return;
    }

    const checkoutKey = items
      .map((item) => `${item.id}:${item.quantity}`)
      .sort()
      .join("|");

    if (trackedCheckoutKey.current === checkoutKey) {
      return;
    }

    trackedCheckoutKey.current = checkoutKey;
    trackBeginCheckout(items, finalTotal, {
      destination_country: shippingCountry,
      postal_code: postalCode,
    });
  }, [finalTotal, items, postalCode, shippingCountry]);

  useEffect(() => {
    if (!selectedShipping || items.length === 0 || shippingLoading) {
      return;
    }

    const shippingKey = [
      selectedShipping.id,
      shippingCountry,
      postalCode,
      items.map((item) => `${item.id}:${item.quantity}`).sort().join("|"),
    ].join(":");

    if (trackedShippingKey.current === shippingKey) {
      return;
    }

    trackedShippingKey.current = shippingKey;
    trackAddShippingInfo(items, finalTotal, selectedShipping.label, {
      carrier: selectedShipping.carrier,
      shipping_method: selectedShipping.id,
      destination_country: shippingCountry,
    });
  }, [finalTotal, items, postalCode, selectedShipping, shippingCountry, shippingLoading]);

  const handleCheckout = async () => {
    if (items.length === 0) {
      setError("Votre panier est vide. Ajoutez au moins un produit.");
      return;
    }

    if (!selectedShipping) {
      setError("Veuillez selectionner un mode de livraison.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      trackAddPaymentInfo(items, finalTotal, "card", {
        shipping_method: selectedShipping.id,
        shipping_tier: selectedShipping.label,
        carrier: selectedShipping.carrier,
        payment_provider: "stripe",
      });

      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items,
          shippingMethodId: selectedShipping.id,
          shippingLabel: selectedShipping.label,
          shippingPrice,
          destinationCountry: shippingCountry,
          postalCode,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Impossible de creer la session de paiement.");
        setIsLoading(false);
        return;
      }

      if (data.url) {
        window.location.assign(data.url);
      } else {
        setError("Reponse invalide du serveur de paiement.");
        setIsLoading(false);
      }
    } catch {
      setError("Une erreur reseau est survenue. Reessayez.");
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent px-4 py-10 lg:py-14">
      <div className="container mx-auto">
        <div className="mx-auto max-w-7xl">
          <section className="lux-panel overflow-hidden rounded-[2.5rem] p-6 lg:p-8">
            <div className="grid gap-8 lg:grid-cols-[1.08fr_0.92fr]">
              <section>
                <div className="mb-8">
                  <p className="lux-kicker">Stripe checkout</p>
                  <h1 className="mt-4 text-4xl font-semibold text-white md:text-5xl">
                    Finalisez votre commande
                  </h1>
                  <p className="mt-4 max-w-2xl text-base leading-8 text-slate-300">
                    Nous utilisons Stripe Checkout pour traiter les paiements de maniere securisee. Vos informations de carte ne sont jamais stockees sur notre serveur.
                  </p>
                </div>

                <div className="space-y-4">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-[1.8rem] border border-white/10 bg-white/5 p-5"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="font-semibold text-white">{item.name}</p>
                          <p className="mt-1 text-sm text-slate-400">Quantite: {item.quantity}</p>
                        </div>
                        <span className="text-lg font-semibold text-white">
                          {(item.price * item.quantity).toLocaleString("fr-FR", {
                            style: "currency",
                            currency: "EUR",
                          })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {items.length === 0 && (
                  <div className="rounded-[2rem] border border-dashed border-white/10 p-8 text-center">
                    <p className="mb-4 text-slate-300">Aucun article dans le panier.</p>
                    <Link
                      href="/products"
                      className="inline-flex items-center justify-center rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-slate-100"
                    >
                      Explorer les produits
                    </Link>
                  </div>
                )}
              </section>

              <aside className="space-y-6 rounded-[2rem] border border-white/10 bg-[#06101d] p-6">
                <div>
                  <h2 className="text-2xl font-semibold text-white">Recapitulatif</h2>
                  <p className="mt-2 text-sm text-slate-300">
                    Total dynamique, livraison connectee et paiement securise.
                  </p>
                </div>

                <div className="space-y-3 rounded-[1.6rem] border border-white/10 bg-white/5 p-5">
                  <div className="flex items-center justify-between text-slate-300">
                    <span>Sous-total</span>
                    <span>{total.toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-300">
                    <span>TVA (20%)</span>
                    <span>{tax.toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-300">
                    <span>Frais de livraison</span>
                    <span>{shippingPrice.toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}</span>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4 text-lg font-semibold text-white">
                    <span>Total</span>
                    <span>{finalTotal.toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}</span>
                  </div>
                </div>

                <div className="rounded-[1.6rem] border border-white/10 bg-white/5 p-5">
                  <div>
                    <h3 className="font-semibold text-white">Adresse de livraison</h3>
                    <p className="mt-2 text-sm text-slate-400">
                      Le calcul des frais est mis a jour automatiquement.
                    </p>
                  </div>
                  <div className="mt-4 grid gap-4">
                    <label className="space-y-2 text-sm text-slate-300">
                      <span>Pays</span>
                      <select
                        value={shippingCountry}
                        onChange={(event) => setShippingCountry(event.target.value)}
                        className="w-full rounded-[1.1rem] border border-white/10 bg-[#030915] px-4 py-3 text-white focus:border-sky-400/60 focus:outline-none"
                      >
                        <option value="MA">Maroc</option>
                        <option value="FR">France</option>
                        <option value="DE">Allemagne</option>
                        <option value="BE">Belgique</option>
                        <option value="CH">Suisse</option>
                      </select>
                    </label>
                    <label className="space-y-2 text-sm text-slate-300">
                      <span>Code postal</span>
                      <input
                        type="text"
                        value={postalCode}
                        onChange={(event) => setPostalCode(event.target.value)}
                        className="w-full rounded-[1.1rem] border border-white/10 bg-[#030915] px-4 py-3 text-white focus:border-sky-400/60 focus:outline-none"
                      />
                    </label>
                  </div>
                </div>

                <div className="rounded-[1.6rem] border border-white/10 bg-white/5 p-5">
                  <h3 className="mb-4 font-semibold text-white">Mode de livraison</h3>
                  {shippingLoading ? (
                    <p className="text-sm text-slate-400">Calcul des frais de livraison...</p>
                  ) : shippingError ? (
                    <div className="rounded-[1.3rem] border border-red-400/20 bg-red-500/10 p-4 text-sm text-red-100">
                      {shippingError}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {shippingOptions.map((option) => (
                        <label
                          key={option.id}
                          className={`block cursor-pointer rounded-[1.5rem] border p-4 transition ${
                            selectedShipping?.id === option.id
                              ? "border-sky-400/40 bg-sky-400/10"
                              : "border-white/10 bg-[#030915] hover:bg-white/5"
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <input
                              type="radio"
                              name="shipping"
                              value={option.id}
                              checked={selectedShipping?.id === option.id}
                              onChange={() => setSelectedShippingId(option.id)}
                              className="mt-1 h-4 w-4 text-blue-600"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-4">
                                <p className="font-semibold text-white">{option.label}</p>
                                <span className="text-sm font-semibold text-sky-200">
                                  {option.price.toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}
                                </span>
                              </div>
                              <p className="mt-2 text-sm text-slate-300">{option.description}</p>
                              <p className="mt-2 text-xs text-slate-400">
                                {option.provider} - poids facture {option.billableWeightKg.toFixed(2)} kg
                              </p>
                              <p className="mt-1 text-xs uppercase tracking-[0.2em] text-slate-500">
                                {option.deliveryEstimate}
                                {option.deliveryDate ? ` - livraison estimee ${option.deliveryDate}` : ""}
                              </p>
                            </div>
                          </div>
                        </label>
                      ))}
                    </div>
                  )}
                </div>

                {error && (
                  <div className="rounded-[1.6rem] border border-red-400/20 bg-red-500/10 p-4 text-sm text-red-100">
                    {error}
                  </div>
                )}

                <button
                  disabled={isLoading || items.length === 0 || shippingLoading}
                  onClick={handleCheckout}
                  suppressHydrationWarning
                  className="lux-payment-button w-full rounded-full border px-6 py-4 font-semibold transition disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isLoading ? "Redirection vers Stripe..." : "Payer avec Stripe"}
                </button>

                <Link
                  href="/cart"
                  className="block text-center text-sm text-slate-400 transition hover:text-sky-200"
                >
                  Retourner au panier
                </Link>
              </aside>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
