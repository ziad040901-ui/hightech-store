"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ANALYTICS_CONSENT_EVENT,
  type CustomTrackedItem,
  getAnalyticsConsentState,
  trackCustomEcommerceEvent,
  trackNewsletterSignup,
  trackQuoteRequest,
} from "@/lib/analytics-client";

const artisanItems: CustomTrackedItem[] = [
  {
    id: "SKU-7712",
    name: "Tapis Berbere Azilal",
    category: "Artisanat marocain",
    brand: "Maison Artisanale",
    price: 3500,
    quantity: 1,
  },
  {
    id: "SKU-3301",
    name: "Coussin Kilim",
    category: "Artisanat marocain",
    brand: "Maison Artisanale",
    price: 450,
    quantity: 1,
  },
];

function readDataLayerPreview() {
  if (typeof window === "undefined") {
    return "[]";
  }

  return JSON.stringify((window.dataLayer || []).slice(-8), null, 2);
}

export default function AnalyticsLab() {
  const [newsletterMethod, setNewsletterMethod] = useState<"popup" | "footer">("popup");
  const [newsletterEmail, setNewsletterEmail] = useState("atelier@artisanat-maroc.com");
  const [quoteCategory, setQuoteCategory] = useState("Textile");
  const [estimatedValue, setEstimatedValue] = useState("15000");
  const [preview, setPreview] = useState("[]");
  const [lastAction, setLastAction] = useState("Aucune interaction testee pour l'instant.");
  const [analyticsGranted, setAnalyticsGranted] = useState(false);

  useEffect(() => {
    setPreview(readDataLayerPreview());
    const syncConsent = () => {
      setAnalyticsGranted(getAnalyticsConsentState() === "granted");
    };

    syncConsent();
    window.addEventListener(ANALYTICS_CONSENT_EVENT, syncConsent);
    window.addEventListener("storage", syncConsent);

    return () => {
      window.removeEventListener(ANALYTICS_CONSENT_EVENT, syncConsent);
      window.removeEventListener("storage", syncConsent);
    };
  }, []);

  const refreshPreview = (message: string) => {
    setPreview(readDataLayerPreview());
    setLastAction(message);
  };

  const triggerNewsletterSignup = () => {
    trackNewsletterSignup(newsletterMethod, newsletterEmail.trim() || "atelier@artisanat-maroc.com");
    refreshPreview(`newsletter_signup envoye via ${newsletterMethod}.`);
  };

  const triggerQuoteRequest = () => {
    trackQuoteRequest({
      formType: "devis",
      productCategory: quoteCategory,
      estimatedValue: Number(estimatedValue || 0),
    });
    refreshPreview("quote_request et generate_lead pousses dans le dataLayer.");
  };

  const triggerAddToCart = () => {
    trackCustomEcommerceEvent("add_to_cart", {
      currency: "MAD",
      value: 3500,
      items: [artisanItems[0]],
      extraParams: {
        source: "analytics_lab",
      },
    });
    refreshPreview("Exemple add_to_cart artisanat marocain envoye.");
  };

  const triggerBeginCheckout = () => {
    trackCustomEcommerceEvent("begin_checkout", {
      currency: "MAD",
      value: 3950,
      items: artisanItems.map((item) => ({ ...item })),
      extraParams: {
        source: "analytics_lab",
      },
    });
    refreshPreview("Exemple begin_checkout avec 2 articles envoye.");
  };

  const triggerPurchase = () => {
    trackCustomEcommerceEvent(
      "purchase",
      {
        currency: "MAD",
        value: 4150,
        shipping: 200,
        tax: 830,
        coupon: "ARTISAN20",
        transactionId: "TXN-20260413-042",
        items: artisanItems.map((item) => ({ ...item })),
        extraParams: {
          source: "analytics_lab",
        },
      },
      {
        onceKey: "analytics-lab-purchase",
      }
    );
    refreshPreview("Exemple purchase GA4 / GTM envoye.");
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
      <section className="space-y-6">
        <div className="rounded-[2rem] border border-gray-200 bg-white p-8 shadow-xl dark:border-gray-800 dark:bg-gray-950">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-blue-600 dark:text-blue-400">
            Analytics Lab
          </p>
          <h1 className="mt-4 text-4xl font-bold text-slate-950 dark:text-white">
            Atelier pratique GA4, GTM et e-commerce
          </h1>
          <p className="mt-4 max-w-3xl text-slate-600 dark:text-slate-300">
            Cette page permet de declencher les exemples du cours directement dans
            l'application, avec un vrai push vers `dataLayer`, `gtag`, le pipeline
            first-party et le dashboard analytics interne.
          </p>

          <div className="mt-6 rounded-3xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-100">
            {analyticsGranted
              ? "Le consentement analytics est actif. Les evenements seront vraiment envoyes."
              : "Le consentement analytics n'est pas encore actif. Acceptez la banniere cookies pour tester les envois reels."}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-[2rem] border border-gray-200 bg-white p-8 shadow-xl dark:border-gray-800 dark:bg-gray-950">
            <h2 className="text-2xl font-semibold text-slate-950 dark:text-white">
              Exercice 1: newsletter_signup
            </h2>
            <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
              Simule l'evenement GA4 personnalise demande dans le cours avec `method`
              et `page_url`.
            </p>

            <div className="mt-6 grid gap-4">
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Methode
              </label>
              <select
                value={newsletterMethod}
                onChange={(event) =>
                  setNewsletterMethod(event.target.value === "footer" ? "footer" : "popup")
                }
                className="rounded-2xl border border-gray-300 bg-white px-4 py-3 text-slate-900 dark:border-gray-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="popup">popup</option>
                <option value="footer">footer</option>
              </select>

              <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Email
              </label>
              <input
                type="email"
                value={newsletterEmail}
                onChange={(event) => setNewsletterEmail(event.target.value)}
                className="rounded-2xl border border-gray-300 bg-white px-4 py-3 text-slate-900 dark:border-gray-700 dark:bg-slate-900 dark:text-white"
              />

              <button
                type="button"
                onClick={triggerNewsletterSignup}
                className="inline-flex items-center justify-center rounded-full bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Envoyer newsletter_signup
              </button>
            </div>
          </section>

          <section className="rounded-[2rem] border border-gray-200 bg-white p-8 shadow-xl dark:border-gray-800 dark:bg-gray-950">
            <h2 className="text-2xl font-semibold text-slate-950 dark:text-white">
              Exercice 2: GTM quote_request
            </h2>
            <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
              Reproduit le `dataLayer.push()` du formulaire devis avec `form_type`,
              `product_category` et `estimated_value`.
            </p>

            <div className="mt-6 grid gap-4">
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Categorie produit
              </label>
              <input
                type="text"
                value={quoteCategory}
                onChange={(event) => setQuoteCategory(event.target.value)}
                className="rounded-2xl border border-gray-300 bg-white px-4 py-3 text-slate-900 dark:border-gray-700 dark:bg-slate-900 dark:text-white"
              />

              <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Valeur estimee
              </label>
              <input
                type="number"
                min="0"
                value={estimatedValue}
                onChange={(event) => setEstimatedValue(event.target.value)}
                className="rounded-2xl border border-gray-300 bg-white px-4 py-3 text-slate-900 dark:border-gray-700 dark:bg-slate-900 dark:text-white"
              />

              <button
                type="button"
                onClick={triggerQuoteRequest}
                className="inline-flex items-center justify-center rounded-full bg-emerald-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700"
              >
                Envoyer quote_request
              </button>
            </div>
          </section>
        </div>

        <section className="rounded-[2rem] border border-gray-200 bg-white p-8 shadow-xl dark:border-gray-800 dark:bg-gray-950">
          <h2 className="text-2xl font-semibold text-slate-950 dark:text-white">
            Exercice 3: funnel e-commerce GA4 / GTM
          </h2>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
            Les boutons ci-dessous declenchent les trois exemples du cours en devise
            `MAD`. Le helper utilise la sequence compatible GTM:
            `dataLayer.push({'{'} ecommerce: null {'}'})` puis `dataLayer.push({'{'} event, ecommerce {'}'})`.
          </p>

          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            <button
              type="button"
              onClick={triggerAddToCart}
              className="rounded-[1.5rem] border border-gray-200 px-5 py-5 text-left transition hover:border-blue-500 dark:border-gray-800"
            >
              <p className="text-sm uppercase tracking-[0.25em] text-blue-600 dark:text-blue-400">
                add_to_cart
              </p>
              <p className="mt-3 font-semibold text-slate-950 dark:text-white">
                Tapis Berbere Azilal
              </p>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">SKU-7712 - 3500 MAD</p>
            </button>

            <button
              type="button"
              onClick={triggerBeginCheckout}
              className="rounded-[1.5rem] border border-gray-200 px-5 py-5 text-left transition hover:border-blue-500 dark:border-gray-800"
            >
              <p className="text-sm uppercase tracking-[0.25em] text-blue-600 dark:text-blue-400">
                begin_checkout
              </p>
              <p className="mt-3 font-semibold text-slate-950 dark:text-white">
                Tapis + Coussin Kilim
              </p>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Total 3950 MAD</p>
            </button>

            <button
              type="button"
              onClick={triggerPurchase}
              className="rounded-[1.5rem] border border-gray-200 px-5 py-5 text-left transition hover:border-blue-500 dark:border-gray-800"
            >
              <p className="text-sm uppercase tracking-[0.25em] text-blue-600 dark:text-blue-400">
                purchase
              </p>
              <p className="mt-3 font-semibold text-slate-950 dark:text-white">
                TXN-20260413-042
              </p>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                4150 MAD + shipping 200 + tax 830
              </p>
            </button>
          </div>
        </section>
      </section>

      <aside className="space-y-6">
        <section className="rounded-[2rem] border border-gray-200 bg-white p-8 shadow-xl dark:border-gray-800 dark:bg-gray-950">
          <h2 className="text-2xl font-semibold text-slate-950 dark:text-white">
            Preview dataLayer
          </h2>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
            Apercu des derniers pushes pour valider rapidement GTM Preview, DebugView
            et le format `Enhanced Ecommerce`.
          </p>

          <div className="mt-6 rounded-3xl border border-gray-200 bg-slate-950 p-4 dark:border-gray-800">
            <pre className="overflow-x-auto text-xs leading-6 text-slate-200">{preview}</pre>
          </div>

          <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">{lastAction}</p>

          <button
            type="button"
            onClick={() => refreshPreview("Preview rafraichie manuellement.")}
            className="mt-5 inline-flex items-center justify-center rounded-full border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-800 transition hover:border-blue-500 hover:text-blue-600 dark:border-slate-700 dark:text-slate-100"
          >
            Rafraichir le preview
          </button>
        </section>

        <section className="rounded-[2rem] border border-gray-200 bg-white p-8 shadow-xl dark:border-gray-800 dark:bg-gray-950">
          <h2 className="text-2xl font-semibold text-slate-950 dark:text-white">
            Liens de validation
          </h2>
          <div className="mt-6 grid gap-3">
            <Link
              href="/analytics"
              className="rounded-3xl border border-gray-200 px-5 py-4 text-sm font-semibold text-slate-950 transition hover:border-blue-500 hover:text-blue-600 dark:border-gray-800 dark:text-white"
            >
              Ouvrir le dashboard analytics
            </Link>
            <Link
              href="/contact"
              className="rounded-3xl border border-gray-200 px-5 py-4 text-sm font-semibold text-slate-950 transition hover:border-blue-500 hover:text-blue-600 dark:border-gray-800 dark:text-white"
            >
              Tester le formulaire devis reel
            </Link>
            <Link
              href="/products-experiment/1"
              className="rounded-3xl border border-gray-200 px-5 py-4 text-sm font-semibold text-slate-950 transition hover:border-blue-500 hover:text-blue-600 dark:border-gray-800 dark:text-white"
            >
              Ouvrir l'experience produit 70/30
            </Link>
          </div>
        </section>
      </aside>
    </div>
  );
}
