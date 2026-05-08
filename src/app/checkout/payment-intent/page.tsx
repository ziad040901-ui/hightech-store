import Link from "next/link";
import PaymentIntentDemo from "@/components/checkout/PaymentIntentDemo";

export default function PaymentIntentCheckoutPage() {
  return (
    <main className="min-h-screen bg-transparent px-4 py-10 lg:py-14">
      <div className="container mx-auto">
        <section className="lux-panel mx-auto max-w-4xl rounded-[2.5rem] p-6 lg:p-8">
          <p className="lux-kicker">Stripe Payment Intent</p>
          <h1 className="mt-4 text-4xl font-semibold text-white md:text-5xl">
            Paiement embarque avec Stripe Elements
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-8 text-slate-300">
            Cette page de demonstration conserve Stripe Checkout existant et ajoute le flux PaymentIntent demande par la consigne ESITH.
          </p>

          <div className="mt-8 rounded-[2rem] border border-white/10 bg-[#06101d] p-6">
            <PaymentIntentDemo />
          </div>

          <Link
            href="/checkout"
            className="mt-8 inline-flex rounded-full border border-white/10 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            Retour au checkout classique
          </Link>
        </section>
      </div>
    </main>
  );
}
