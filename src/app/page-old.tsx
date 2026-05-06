import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { products } from "@/lib/products";

const featured = products.slice(0, 4);

export default function Home() {
  return (
    <main className="bg-slate-950 text-white">
      <section className="relative overflow-hidden bg-[radial-gradient(circle_at_top,_rgba(59,130,246,0.25),_transparent_35%),radial-gradient(circle_at_bottom_right,_rgba(248,113,113,0.22),_transparent_25%),linear-gradient(180deg,#020617_0%,#0f172a_100%)]">
        <div className="container mx-auto px-4 py-20 lg:py-28">
          <div className="grid gap-10 lg:grid-cols-[1.3fr_0.9fr] items-center">
            <div className="max-w-2xl">
              <span className="inline-flex rounded-full bg-slate-800/80 px-4 py-2 text-sm font-semibold uppercase tracking-[0.3em] text-sky-400">
                Nouvelle collection</span>
              <h1 className="mt-6 text-5xl font-semibold tracking-tight text-white sm:text-6xl lg:text-7xl">
                L&apos;expérience e-commerce tech inspirée des plus grandes marques.
              </h1>
              <p className="mt-6 max-w-xl text-lg text-slate-300 leading-8">
                Découvrez une boutique moderne, rapide et optimisée pour mobile. Produits premium, navigation fluide et paiement sécurisé avec Stripe.
              </p>

              <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center">
                <Link href="/products" className="inline-flex items-center justify-center rounded-full bg-sky-500 px-8 py-4 text-base font-semibold text-white transition hover:bg-sky-400">
                  Voir les produits
                </Link>
                <Link href="/cart" className="inline-flex items-center justify-center rounded-full border border-slate-700 bg-slate-950/90 px-8 py-4 text-base font-semibold text-slate-100 transition hover:border-slate-500 hover:bg-slate-900">
                  Mon panier
                </Link>
              </div>

              <div className="mt-12 grid gap-4 sm:grid-cols-3">
                <div className="rounded-3xl bg-white/5 p-5 border border-white/10">
                  <p className="text-sm uppercase tracking-[0.25em] text-sky-300">Livraison</p>
                  <p className="mt-3 text-lg font-semibold text-white">Gratuite dès 150€</p>
                </div>
                <div className="rounded-3xl bg-white/5 p-5 border border-white/10">
                  <p className="text-sm uppercase tracking-[0.25em] text-sky-300">Paiement</p>
                  <p className="mt-3 text-lg font-semibold text-white">Stripe sécurisé</p>
                </div>
                <div className="rounded-3xl bg-white/5 p-5 border border-white/10">
                  <p className="text-sm uppercase tracking-[0.25em] text-sky-300">Retour</p>
                  <p className="mt-3 text-lg font-semibold text-white">30 jours satisfait ou remboursé</p>
                </div>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-slate-900/80 p-6 shadow-2xl shadow-slate-950/50">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(56,189,248,0.18),_transparent_24%),radial-gradient(circle_at_bottom_right,_rgba(96,165,250,0.15),_transparent_30%)]" />
              <div className="relative grid gap-4">
                <div className="rounded-[1.75rem] overflow-hidden bg-slate-950 shadow-xl">
                  <img
                    src="https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=1200&h=900&fit=crop"
                    alt="MacBook Pro"
                    className="h-[420px] w-full object-cover"
                  />
                </div>
                <div className="flex flex-col gap-4 rounded-[1.75rem] bg-slate-900/90 p-6">
                  <span className="text-xs uppercase tracking-[0.4em] text-sky-400">Édition limitée</span>
                  <h2 className="text-3xl font-semibold text-white">MacBook Pro 16&quot;</h2>
                  <p className="text-slate-300">Performance extrême, écran Retina XDR et design premium pour les créateurs.</p>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-3xl font-bold text-white">2 499€</span>
                    <Link href="/products" className="inline-flex items-center justify-center rounded-full bg-sky-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-400">
                      Voir l&apos;offre
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 py-16 lg:py-24">
        <div className="grid gap-16 lg:grid-cols-[0.9fr_1.1fr] items-center">
          <div>
            <p className="text-sm uppercase tracking-[0.35em] text-sky-400">Notre sélection</p>
            <h2 className="mt-4 text-4xl font-semibold text-white sm:text-5xl">Produits en vedette</h2>
            <p className="mt-4 max-w-xl text-slate-300 leading-8">
              Une sélection d&apos;articles haut de gamme, pensée pour offrir une expérience d&apos;achat simple, rapide et premium sur mobile et desktop.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-6 shadow-xl shadow-slate-950/20">
              <p className="text-sm uppercase tracking-[0.3em] text-sky-400">Promo exclusive</p>
              <h3 className="mt-4 text-2xl font-semibold text-white">-15% sur l&apos;Apple Watch Series 9</h3>
              <p className="mt-3 text-slate-300">Profitez d&apos;une montre connectée haut de gamme avec suivi santé complet.</p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-6 shadow-xl shadow-slate-950/20">
              <p className="text-sm uppercase tracking-[0.3em] text-sky-400">Nouveauté</p>
              <h3 className="mt-4 text-2xl font-semibold text-white">iPhone 15 Pro en stock</h3>
              <p className="mt-3 text-slate-300">Puissance, caméra pro et design premium disponibles dès maintenant.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-slate-900/90 py-16">
        <div className="container mx-auto px-4">
          <div className="mb-10 text-center">
            <p className="text-sm uppercase tracking-[0.35em] text-sky-400">Collection premium</p>
            <h2 className="mt-4 text-4xl font-semibold text-white sm:text-5xl">Découvrez nos meilleurs produits</h2>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {featured.map((product) => (
              <ProductCard key={product.id} {...product} />
            ))}
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 py-16 text-slate-300">
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-8 shadow-xl shadow-slate-950/20">
            <h3 className="text-2xl font-semibold text-white">Navigation fluide</h3>
            <p className="mt-4 leading-7">Accédez rapidement à vos catégories, ajoutez au panier en un clic et payez en toute confiance avec une interface mobile-first.</p>
          </div>
          <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-8 shadow-xl shadow-slate-950/20">
            <h3 className="text-2xl font-semibold text-white">Design inspiré</h3>
            <p className="mt-4 leading-7">Un style épuré et premium inspiré des plateformes Apple et Fnac, avec de grands visuels, des contrastes nets et des blocs produits lisibles.</p>
          </div>
          <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-8 shadow-xl shadow-slate-950/20">
            <h3 className="text-2xl font-semibold text-white">Focus produit</h3>
            <p className="mt-4 leading-7">Mettez en avant des images de qualité, des descriptions claires et des prix attractifs pour rassurer vos visiteurs.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
