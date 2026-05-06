"use client";

import { FormEvent, useState } from "react";
import { trackQuoteRequest } from "@/lib/analytics-client";

export default function Contact() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [productCategory, setProductCategory] = useState("Textile");
  const [estimatedValue, setEstimatedValue] = useState("15000");
  const [successMessage, setSuccessMessage] = useState("");

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();

    trackQuoteRequest({
      formType: "devis",
      productCategory,
      estimatedValue: Number(estimatedValue || 0),
    });

    setSuccessMessage("Votre demande a bien ete envoyee. Notre equipe vous recontactera.");
    setName("");
    setEmail("");
    setSubject("");
    setMessage("");
    setEstimatedValue("15000");
  };

  return (
    <div className="min-h-screen bg-transparent px-4 py-10 lg:py-14">
      <div className="container mx-auto">
        <div className="mx-auto max-w-7xl">
          <section className="lux-panel rounded-[2.5rem] p-8 lg:p-10">
            <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
              <div className="space-y-6">
                <div>
                  <p className="lux-kicker">Private client desk</p>
                  <h1 className="mt-4 text-4xl font-semibold text-white md:text-5xl">
                    Contactez HighTECH
                  </h1>
                  <p className="mt-4 max-w-xl text-base leading-8 text-slate-300">
                    Notre equipe accompagne les demandes de devis, les besoins logistiques et les achats premium avec un niveau de service plus professionnel.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="rounded-[1.8rem] border border-white/10 bg-white/5 p-5">
                    <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Email</p>
                    <p className="mt-3 text-xl font-semibold text-white">hightech@gmail.com</p>
                  </div>
                  <div className="rounded-[1.8rem] border border-white/10 bg-white/5 p-5">
                    <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Telephone</p>
                    <p className="mt-3 text-xl font-semibold text-white">+212 5 24 12 34 56</p>
                  </div>
                  <div className="rounded-[1.8rem] border border-white/10 bg-white/5 p-5">
                    <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Adresse</p>
                    <p className="mt-3 text-base leading-7 text-slate-300">
                      456 Boulevard Zerktouni
                      <br />
                      20000 Casablanca, Maroc
                    </p>
                  </div>
                </div>

                <div className="rounded-[2rem] border border-white/10 bg-[#06101d] p-6">
                  <h2 className="text-2xl font-semibold text-white">Horaires d&apos;ouverture</h2>
                  <div className="mt-6 grid gap-6 sm:grid-cols-2">
                    <div>
                      <h3 className="text-lg font-semibold text-sky-200">Support technique</h3>
                      <div className="mt-3 space-y-2 text-sm text-slate-300">
                        <p>Lundi - Vendredi: 9h00 - 18h00</p>
                        <p>Samedi: 10h00 - 16h00</p>
                        <p>Dimanche: Ferme</p>
                      </div>
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-sky-200">Service commercial</h3>
                      <div className="mt-3 space-y-2 text-sm text-slate-300">
                        <p>Lundi - Vendredi: 8h30 - 19h00</p>
                        <p>Samedi: 9h00 - 17h00</p>
                        <p>Dimanche: Ferme</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6 lg:p-8">
                <h2 className="text-2xl font-semibold text-white">Demande de devis</h2>
                <p className="mt-3 text-sm leading-7 text-slate-300">
                  Le formulaire conserve le tracking `quote_request` deja integre au projet.
                </p>

                <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-300">Nom complet</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      className="w-full rounded-[1.1rem] border border-white/10 bg-[#030915] px-4 py-3 text-white placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none"
                      placeholder="Votre nom"
                      required
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-300">Email</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className="w-full rounded-[1.1rem] border border-white/10 bg-[#030915] px-4 py-3 text-white placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none"
                      placeholder="votre@email.com"
                      required
                    />
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-300">
                        Categorie produit
                      </label>
                      <select
                        value={productCategory}
                        onChange={(event) => setProductCategory(event.target.value)}
                        className="w-full rounded-[1.1rem] border border-white/10 bg-[#030915] px-4 py-3 text-white focus:border-sky-400/60 focus:outline-none"
                      >
                        <option value="Textile">Textile</option>
                        <option value="Electronique">Electronique</option>
                        <option value="Accessoires">Accessoires</option>
                        <option value="Logistique">Logistique</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-300">
                        Valeur estimee
                      </label>
                      <input
                        type="number"
                        value={estimatedValue}
                        onChange={(event) => setEstimatedValue(event.target.value)}
                        className="w-full rounded-[1.1rem] border border-white/10 bg-[#030915] px-4 py-3 text-white placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none"
                        placeholder="15000"
                        min="0"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-300">Sujet</label>
                    <input
                      type="text"
                      value={subject}
                      onChange={(event) => setSubject(event.target.value)}
                      className="w-full rounded-[1.1rem] border border-white/10 bg-[#030915] px-4 py-3 text-white placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none"
                      placeholder="Objet de votre message"
                      required
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-300">Message</label>
                    <textarea
                      rows={5}
                      value={message}
                      onChange={(event) => setMessage(event.target.value)}
                      className="w-full resize-none rounded-[1.1rem] border border-white/10 bg-[#030915] px-4 py-3 text-white placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none"
                      placeholder="Votre message..."
                      required
                    />
                  </div>

                  {successMessage ? (
                    <div className="rounded-[1.3rem] border border-emerald-400/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
                      {successMessage}
                    </div>
                  ) : null}

                  <button
                    type="submit"
                    className="w-full rounded-full bg-white px-6 py-4 font-semibold text-slate-950 transition hover:bg-slate-100"
                  >
                    Envoyer le devis
                  </button>
                </form>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
