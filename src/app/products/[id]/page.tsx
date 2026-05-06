import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import TrackEventOnMount from "@/components/analytics/TrackEventOnMount";
import {
  ProductRealtimePanel,
  ProductRecommendationsPanel,
} from "@/components/products/ProductDynamicPanels";
import ProductActionsMount from "@/components/products/ProductActionsMount";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  getCachedCatalogProductById,
  getCachedCatalogProducts,
  getProductRuntimeCacheMode,
} from "@/lib/product-cache";
import {
  buildBreadcrumbJsonLd,
  buildProductJsonLd,
  buildProductMetadata,
  siteConfig,
} from "@/lib/seo";

/**
 * 📋 SECTION 6.4 - Partial Prerendering & Streaming SSR
 * revalidate = 60: ISR (Incremental Static Regeneration) + Streaming SSR
 * dynamicParams = false: Pré-générer tous les produits (generateStaticParams)
 */
export const revalidate = 60;
export const dynamicParams = false;

type ProductPageProps = {
  params: Promise<{
    id: string;
  }>;
};

/**
 * 📋 SECTION 6.4 - Skeleton pour les panneaux dynamiques
 * Affiché pendant le streaming SSR des sections lentes
 */
function ProductPanelSkeleton({
  title,
}: {
  title: string;
}) {
  return (
    <section className="lux-panel rounded-[2rem] p-6">
      <p className="lux-kicker">Chargement</p>
      <h2 className="mt-3 text-2xl font-semibold text-white">{title}</h2>
      <div className="mt-6 animate-pulse space-y-4">
        <div className="h-24 rounded-[1.5rem] bg-white/[0.08]" />
        <div className="h-24 rounded-[1.5rem] bg-white/[0.08]" />
      </div>
    </section>
  );
}

/**
 * 📋 SECTION 6.4 - Action buttons skeleton
 * Pour l'ajout au panier et autres actions
 */
function ActionButtonsSkeleton() {
  return (
    <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="h-12 flex-1 animate-pulse rounded-full bg-white/10" />
      <div className="h-12 w-64 animate-pulse rounded-full border border-white/10" />
    </div>
  );
}

export async function generateStaticParams() {
  const products = await getCachedCatalogProducts();

  return products.map((product) => ({
    id: String(product.id),
  }));
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const product = await getCachedCatalogProductById(Number(resolvedParams.id));

  if (!product) {
    return {
      title: "Produit introuvable",
    };
  }

  return buildProductMetadata(product);
}

export default async function ProductPage({ params }: ProductPageProps) {
  const resolvedParams = await params;
  const product = await getCachedCatalogProductById(Number(resolvedParams.id));
  const cacheMode = getProductRuntimeCacheMode();

  if (!product) {
    notFound();
  }

  return (
    <>
      <TrackEventOnMount
        name="view_item"
        onceKey={`view_item:${product.id}`}
        params={{
          currency: "EUR",
          value: product.price,
          context: "product_detail",
          items: [
            {
              item_id: String(product.id),
              item_name: product.name,
              item_category: product.category,
              price: product.price,
              quantity: 1,
            },
          ],
        }}
      />
      <JsonLd data={buildProductJsonLd(product)} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Accueil", item: siteConfig.siteUrl },
          { name: "Produits", item: `${siteConfig.siteUrl}/products` },
          { name: product.name },
        ])}
      />

      <main className="min-h-screen bg-transparent py-10 lg:py-14">
        <div className="container mx-auto px-4">
          <section className="lux-panel mx-auto max-w-7xl overflow-hidden rounded-[2.5rem] p-6 lg:p-8">
            <div className="grid gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:items-center">
              <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-white shadow-[0_34px_90px_rgba(2,6,23,0.34)]">
                <div className="relative aspect-[4/3]">
                  <Image
                    src={product.imageUrl}
                    alt={product.name}
                    fill
                    priority
                    quality={85}
                    sizes="(max-width: 1024px) 100vw, 55vw"
                    className="object-cover"
                  />
                </div>
              </div>

              <section className="flex flex-col justify-center">
                <p className="lux-kicker">{product.category}</p>
                <h1 className="mt-4 text-4xl font-semibold text-white md:text-5xl lg:text-6xl">
                  {product.name}
                </h1>
                <p className="mt-5 max-w-2xl text-base leading-8 text-slate-300">
                  {product.description}
                </p>

                <div className="mt-8 grid gap-4 sm:grid-cols-[1fr_auto]">
                  <div className="rounded-[1.8rem] border border-white/10 bg-white/5 p-6">
                    <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Prix</p>
                    <span className="mt-3 block text-4xl font-bold text-white">
                      {product.price.toLocaleString("fr-FR", {
                        style: "currency",
                        currency: "EUR",
                      })}
                    </span>
                    <p className="mt-3 text-sm leading-7 text-slate-300">
                      Presentation produit premium rendue avec ISR, metadata dynamique et JSON-LD.
                    </p>
                  </div>

                  <div className="rounded-[1.8rem] border border-white/10 bg-[#06101d] p-6">
                    <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Client care</p>
                    <p className="mt-3 text-lg font-semibold text-white">Secure checkout</p>
                    <p className="mt-2 text-sm leading-7 text-slate-300">
                      Cart, Stripe, analytics and logistics remain fully connected.
                    </p>
                  </div>
                </div>

                {/* 📋 SECTION 6.5 - Lazy loading du composant ProductDetailActions */}
                <Suspense fallback={<ActionButtonsSkeleton />}>
                  <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
                    <ProductActionsMount {...product} />
                    <Link
                      href="/products"
                      className="inline-flex items-center justify-center rounded-full border border-white/10 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition hover:border-sky-400/40 hover:bg-white/10"
                    >
                      Retour au catalogue
                    </Link>
                  </div>
                </Suspense>

                <div className="mt-8 grid gap-4 md:grid-cols-3">
                  <div className="rounded-[1.4rem] border border-white/10 bg-white/5 p-4">
                    <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Rendu</p>
                    <p className="mt-2 font-semibold text-white">ISR 60s + streaming</p>
                  </div>
                  <div className="rounded-[1.4rem] border border-white/10 bg-white/5 p-4">
                    <p className="text-xs uppercase tracking-[0.25em] text-slate-400">SEO</p>
                    <p className="mt-2 font-semibold text-white">Metadata + JSON-LD</p>
                  </div>
                  <div className="rounded-[1.4rem] border border-white/10 bg-white/5 p-4">
                    <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Image</p>
                    <p className="mt-2 font-semibold text-white">LCP prioritaire</p>
                  </div>
                  <div className="rounded-[1.4rem] border border-white/10 bg-white/5 p-4 md:col-span-3">
                    <p className="text-xs uppercase tracking-[0.25em] text-slate-400">
                      Cache 6.7
                    </p>
                    <p className="mt-2 font-semibold text-white">
                      unstable_cache + {cacheMode === "redis-upstash" ? "Redis Upstash" : "fallback memoire"}
                    </p>
                  </div>
                </div>
              </section>
            </div>
          </section>

          {/* 📋 SECTION 6.4 - Streaming SSR avec Suspense boundaries */}
          <div className="mx-auto mt-8 grid max-w-7xl gap-6 lg:grid-cols-[1.05fr_0.95fr]">
            {/* Section réaltime (stock, livraison) - Streamed */}
            <Suspense fallback={<ProductPanelSkeleton title="Stock et livraison" />}>
              <ProductRealtimePanel product={product} />
            </Suspense>

            {/* Recommandations produits - Streamed */}
            <Suspense fallback={<ProductPanelSkeleton title="Produits similaires" />}>
              <ProductRecommendationsPanel product={product} />
            </Suspense>
          </div>
        </div>
      </main>
    </>
  );
}
