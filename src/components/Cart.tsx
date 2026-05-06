"use client";

import { useCartStore } from "@/lib/store";
import { ShoppingCart, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import Image from "next/image";

export default function Cart() {
  const items = useCartStore((state) => state.items);
  const removeItem = useCartStore((state) => state.removeItem);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const itemCount = useMemo(
    () => (mounted ? items.reduce((sum, item) => sum + item.quantity, 0) : 0),
    [items, mounted]
  );
  const total = useMemo(
    () => (mounted ? items.reduce((sum, item) => sum + item.price * item.quantity, 0) : 0),
    [items, mounted]
  );

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative inline-flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white transition hover:bg-white/10"
      >
        <ShoppingCart size={22} />
        {mounted && itemCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-white text-[11px] font-semibold text-slate-950">
            {itemCount}
          </span>
        )}
      </button>

      {mounted && isOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 top-full z-50 mt-3 flex max-h-[min(85vh,42rem)] w-[24rem] flex-col overflow-hidden rounded-[2rem] border border-white/10 bg-[#07111e]/96 shadow-[0_30px_90px_rgba(2,6,23,0.45)]">
            <div className="shrink-0 border-b border-white/10 p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Private basket</p>
                  <h3 className="mt-2 text-lg font-semibold text-white">Panier ({itemCount})</h3>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10"
                >
                  <X size={18} />
                </button>
              </div>

              {items.length > 0 ? (
                <div className="mt-4 space-y-3 rounded-[1.4rem] border border-white/10 bg-white/5 px-4 py-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Total panier</p>
                      <p className="mt-1 text-lg font-semibold text-white">
                        {Number(total).toLocaleString("fr-FR", {
                          style: "currency",
                          currency: "EUR",
                        })}
                      </p>
                    </div>
                    <span className="rounded-full border border-sky-400/20 bg-sky-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-sky-100">
                      Stripe
                    </span>
                  </div>
                  <Link
                    href="/checkout"
                    onClick={() => setIsOpen(false)}
                    suppressHydrationWarning
                    className="lux-payment-button inline-flex w-full items-center justify-center rounded-full border px-4 py-3 text-sm font-semibold transition"
                  >
                    Payer maintenant
                  </Link>
                </div>
              ) : null}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto">
              {items.length === 0 ? (
                <div className="p-6 text-center text-slate-400">Votre panier est vide</div>
              ) : (
                <div className="space-y-4 p-4">
                  {items.map((item) => (
                    <div key={item.id} className="rounded-[1.5rem] border border-white/10 bg-white/5 p-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-16 w-16 overflow-hidden rounded-[1.1rem] border border-white/10 bg-white">
                          <Image
                            src={item.imageUrl || "/iphone.jpg"}
                            alt={item.name}
                            fill
                            className="object-cover"
                            sizes="64px"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="truncate text-sm font-semibold text-white">{item.name}</h4>
                          <p className="mt-1 text-sm font-medium text-sky-200">
                            {Number(item.price).toLocaleString("fr-FR", {
                              style: "currency",
                              currency: "EUR",
                            })}
                          </p>
                        </div>
                        <button
                          onClick={() => removeItem(item.id)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-red-400/20 bg-red-500/10 text-red-100 transition hover:bg-red-500/15"
                        >
                          <X size={15} />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-end gap-2">
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/15"
                        >
                          -
                        </button>
                        <span className="w-8 text-center text-sm font-semibold text-white">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/15"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {items.length > 0 && (
              <div className="shrink-0 border-t border-white/10 bg-[#07111e] p-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm uppercase tracking-[0.24em] text-slate-400">Total</span>
                  <span className="text-xl font-bold text-white">
                    {Number(total).toLocaleString("fr-FR", {
                      style: "currency",
                      currency: "EUR",
                    })}
                  </span>
                </div>
                <div className="mt-4 grid gap-3">
                  <Link
                    href="/checkout"
                    onClick={() => setIsOpen(false)}
                    suppressHydrationWarning
                    className="lux-payment-button inline-flex w-full items-center justify-center rounded-full border px-4 py-3 text-sm font-semibold transition"
                  >
                    Payer maintenant
                  </Link>
                  <Link
                    href="/cart"
                    onClick={() => setIsOpen(false)}
                    className="inline-flex w-full items-center justify-center rounded-full border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                  >
                    Voir le panier
                  </Link>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
