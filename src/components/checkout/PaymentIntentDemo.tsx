"use client";

import { useEffect, useMemo, useState } from "react";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { useCartStore } from "@/lib/store";

const stripePromise = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
  ? loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)
  : null;

function PaymentIntentForm({ amountLabel }: { amountLabel: string }) {
  const elements = useElements();
  const stripe = useStripe();
  const [status, setStatus] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsSubmitting(true);
    setStatus(null);

    const result = await stripe.confirmPayment({
      elements,
      redirect: "if_required",
      confirmParams: {
        return_url: window.location.href,
      },
    });

    if (result.error) {
      setStatus(result.error.message || "Paiement refuse par Stripe.");
    } else {
      setStatus("Paiement confirme en mode Payment Intent.");
    }

    setIsSubmitting(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <PaymentElement />
      {status && (
        <div className="rounded-[1.3rem] border border-white/10 bg-white/5 p-4 text-sm text-slate-100">
          {status}
        </div>
      )}
      <button
        type="submit"
        disabled={!stripe || isSubmitting}
        className="w-full rounded-full bg-white px-6 py-4 font-semibold text-slate-950 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isSubmitting ? "Validation..." : `Payer ${amountLabel}`}
      </button>
    </form>
  );
}

export default function PaymentIntentDemo() {
  const items = useCartStore((state) => state.items);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const amount = useMemo(() => {
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const total = subtotal > 0 ? subtotal * 1.2 : 19.99;
    return Math.round(total * 100);
  }, [items]);

  const amountLabel = (amount / 100).toLocaleString("fr-FR", {
    style: "currency",
    currency: "EUR",
  });

  useEffect(() => {
    async function createPaymentIntent() {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/create-payment-intent", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            amount,
            currency: "eur",
            cartItems: items.map((item) => ({ id: item.id, quantity: item.quantity })),
          }),
        });
        const data = await response.json();

        if (!response.ok || !data.clientSecret) {
          setError(data.error || "Client secret indisponible.");
          setClientSecret(null);
          return;
        }

        setClientSecret(data.clientSecret);
      } catch {
        setError("Erreur reseau pendant la creation du PaymentIntent.");
      } finally {
        setIsLoading(false);
      }
    }

    createPaymentIntent();
  }, [amount, items]);

  if (!stripePromise) {
    return (
      <div className="rounded-[1.6rem] border border-amber-400/20 bg-amber-500/10 p-5 text-sm text-amber-100">
        NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY est requis pour tester Stripe Elements.
      </div>
    );
  }

  if (isLoading) {
    return <p className="text-sm text-slate-300">Creation du PaymentIntent...</p>;
  }

  if (error || !clientSecret) {
    return (
      <div className="rounded-[1.6rem] border border-red-400/20 bg-red-500/10 p-5 text-sm text-red-100">
        {error || "PaymentIntent indisponible."}
      </div>
    );
  }

  return (
    <Elements stripe={stripePromise} options={{ clientSecret }}>
      <PaymentIntentForm amountLabel={amountLabel} />
    </Elements>
  );
}
