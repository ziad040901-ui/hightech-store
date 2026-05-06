"use client";

import Image from "next/image";
import { useEffect } from "react";
import { trackViewCart } from "@/lib/analytics-client";
import { useCartStore } from "@/lib/store";
import { Minus, Plus, X, ShoppingBag } from "lucide-react";
import Link from "next/link";

export default function Cart() {
  const { items, removeItem, updateQuantity, getTotal, clearCart } = useCartStore();
  const total = getTotal();

  useEffect(() => {
    if (items.length > 0) {
      trackViewCart(items);
    }
  }, [items]);

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-transparent px-4 py-12">
        <div className="lux-panel mx-auto flex max-w-3xl flex-col items-center rounded-[2.5rem] px-8 py-16 text-center">
          <div className="flex h-24 w-24 items-center justify-center rounded-full border border-white/10 bg-white/5">
            <ShoppingBag className="h-10 w-10 text-slate-300" />
          </div>
          <h1 className="mt-8 text-4xl font-semibold text-white">Votre panier est vide</h1>
          <p className="mt-4 max-w-xl text-lg leading-8 text-slate-300">
            Parcourez la collection et ajoutez vos references favorites pour demarrer une commande premium.
          </p>
          <Link
            href="/products"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-7 py-4 text-sm font-semibold text-slate-950 transition hover:bg-slate-100"
          >
            Explorer les produits
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-transparent px-4 py-10">
      <div className="container mx-auto">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="lux-kicker">Private basket</p>
              <h1 className="mt-3 text-4xl font-semibold text-white md:text-5xl">
                Votre panier
              </h1>
              <p className="mt-3 max-w-2xl text-slate-300">
                Une revue claire de votre selection avant passage au paiement Stripe.
              </p>
            </div>
            <button
              onClick={clearCart}
              className="inline-flex items-center justify-center rounded-full border border-red-400/20 bg-red-500/10 px-5 py-3 text-sm font-semibold text-red-100 transition hover:bg-red-500/15"
            >
              Vider le panier
            </button>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.35fr_0.65fr]">
            <div className="space-y-4">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="lux-panel flex flex-col gap-5 rounded-[2rem] p-5 md:flex-row md:items-center"
                >
                  <div className="relative h-36 overflow-hidden rounded-[1.5rem] border border-white/10 bg-white md:w-40 md:flex-none">
                    <Image
                      src={item.imageUrl || "/iphone.jpg"}
                      alt={item.name}
                      fill
                      className="object-cover"
                      sizes="(max-width: 768px) 100vw, 160px"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Selection</p>
                    <h2 className="mt-2 text-2xl font-semibold text-white">{item.name}</h2>
                    <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300">
                      {item.description}
                    </p>
                    <p className="mt-4 text-2xl font-bold text-white">
                      {Number(item.price).toLocaleString("fr-FR", {
                        style: "currency",
                        currency: "EUR",
                      })}
                    </p>
                  </div>

                  <div className="flex flex-col items-start gap-4 md:items-end">
                    <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-2 py-2">
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.08] text-white transition hover:bg-white/[0.14]"
                      >
                        <Minus size={16} />
                      </button>
                      <span className="w-10 text-center font-semibold text-white">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.08] text-white transition hover:bg-white/[0.14]"
                      >
                        <Plus size={16} />
                      </button>
                    </div>

                    <p className="text-sm text-slate-300">
                      Total ligne{" "}
                      <span className="font-semibold text-white">
                        {(item.price * item.quantity).toLocaleString("fr-FR", {
                          style: "currency",
                          currency: "EUR",
                        })}
                      </span>
                    </p>

                    <button
                      onClick={() => removeItem(item.id)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-red-400/20 bg-red-500/10 text-red-100 transition hover:bg-red-500/15"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <aside className="lux-panel h-fit rounded-[2rem] p-6 lg:sticky lg:top-28">
              <h2 className="text-2xl font-semibold text-white">Recapitulatif</h2>
              <p className="mt-2 text-sm text-slate-300">
                Resume premium de votre commande avant checkout.
              </p>

              <div className="mt-6 space-y-4 rounded-[1.6rem] border border-white/10 bg-white/5 p-5">
                <div className="flex justify-between text-slate-300">
                  <span>Sous-total</span>
                  <span className="font-semibold text-white">
                    {Number(total).toLocaleString("fr-FR", {
                      style: "currency",
                      currency: "EUR",
                    })}
                  </span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Livraison</span>
                  <span className="font-semibold text-emerald-300">Calculee au checkout</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>TVA estimee</span>
                  <span className="font-semibold text-white">
                    {(Number(total) * 0.2).toLocaleString("fr-FR", {
                      style: "currency",
                      currency: "EUR",
                    })}
                  </span>
                </div>
                <div className="h-px bg-white/10" />
                <div className="flex justify-between text-xl font-bold text-white">
                  <span>Total estime</span>
                  <span>
                    {(Number(total) * 1.2).toLocaleString("fr-FR", {
                      style: "currency",
                      currency: "EUR",
                    })}
                  </span>
                </div>
              </div>

              <div className="mt-6 grid gap-3">
                <Link
                  href="/checkout"
                  suppressHydrationWarning
                  className="lux-payment-button inline-flex items-center justify-center rounded-full border px-6 py-4 text-sm font-semibold transition"
                >
                  Proceder au paiement
                </Link>

                <Link
                  href="/products"
                  className="inline-flex items-center justify-center rounded-full border border-white/10 bg-white/5 px-6 py-4 text-sm font-semibold text-white transition hover:border-sky-400/40 hover:bg-white/10"
                >
                  Continuer mes achats
                </Link>
              </div>

              <div className="mt-6 rounded-[1.6rem] border border-white/10 bg-[#06101d] p-5">
                <p className="text-sm font-semibold text-white">Paiement securise</p>
                <p className="mt-2 text-sm leading-7 text-slate-300">
                  Checkout Stripe, tracking analytics et logique panier existante conserves.
                </p>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}
