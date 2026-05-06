"use client";

import { FormEvent, useState } from "react";
import { trackNewsletterSignup } from "@/lib/analytics-client";

export default function NewsletterSignup() {
  const [email, setEmail] = useState("");
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setError("");

    const normalizedEmail = email.trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail)) {
      setError("Entrez une adresse email valide.");
      return;
    }

    trackNewsletterSignup("footer", normalizedEmail);
    setSuccess(true);
    setEmail("");
  };

  return (
    <section className="content-auto border-t border-white/10 bg-[#040c17]/70 py-16">
      <div className="container mx-auto px-4">
        <div className="lux-panel mx-auto grid max-w-5xl gap-8 rounded-[2.25rem] p-8 md:grid-cols-[0.9fr_1.1fr] md:p-10">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.32em] text-sky-300">
              Private list
            </p>
            <h2 className="mt-4 text-3xl font-semibold text-white sm:text-4xl">
              Join the newsletter reserved for new arrivals and private offers.
            </h2>
            <p className="mt-4 leading-7 text-slate-300">
              This form keeps the existing analytics wiring for `newsletter_signup` while matching the rest of the premium storefront.
            </p>
          </div>

          <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6">
            <p className="text-sm font-semibold uppercase tracking-[0.32em] text-slate-400">
              Newsletter
            </p>
            <h3 className="mt-4 text-2xl font-semibold text-white">
              Receive launches, curated edits and exclusive pricing.
            </h3>
            <p className="mt-3 text-sm leading-7 text-slate-300">
              Keep your audience close with a simple premium capture flow tied to the current analytics pipeline.
            </p>

            <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="vous@exemple.com"
                className="w-full rounded-full border border-white/10 bg-[#07111f] px-5 py-4 text-white placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-full bg-white px-6 py-4 text-sm font-semibold text-slate-950 transition hover:bg-slate-100"
              >
                S&apos;inscrire
              </button>
            </form>

            {error ? <p className="mt-4 text-sm text-red-300">{error}</p> : null}
            {success ? (
              <p className="mt-4 text-sm text-emerald-300">
                Merci. Votre inscription newsletter a bien ete prise en compte.
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
