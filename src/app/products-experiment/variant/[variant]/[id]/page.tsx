import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import TrackEventOnMount from "@/components/analytics/TrackEventOnMount";
import ProductDetailActions from "@/components/products/ProductDetailActions";
import {
  getCachedCatalogProductById,
  getCachedCatalogProducts,
} from "@/lib/product-cache";
import {
  PRODUCT_LAYOUT_EXPERIMENT_NAME,
  type ProductLayoutVariant,
} from "@/lib/experiments";

type ProductExperimentPageProps = {
  params: Promise<{
    variant: string;
    id: string;
  }>;
};

function isVariant(value: string): value is ProductLayoutVariant {
  return value === "a" || value === "b";
}

export const revalidate = 60;
export const dynamicParams = false;

export async function generateStaticParams() {
  const products = await getCachedCatalogProducts();

  return products.flatMap((product) => [
    { id: String(product.id), variant: "a" },
    { id: String(product.id), variant: "b" },
  ]);
}

export async function generateMetadata({
  params,
}: ProductExperimentPageProps): Promise<Metadata> {
  const { id } = await params;
  const product = await getCachedCatalogProductById(Number(id));

  return {
    title: product ? `${product.name} - Test layout` : "Produit introuvable",
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function ProductExperimentPage({
  params,
}: ProductExperimentPageProps) {
  const { variant, id } = await params;

  if (!isVariant(variant)) {
    notFound();
  }

  const product = await getCachedCatalogProductById(Number(id));
  if (!product) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-gray-50 py-10 dark:bg-gray-900">
      <TrackEventOnMount
        name="ab_test_view"
        onceKey={`product-layout:${product.id}:${variant}`}
        params={{
          test_name: PRODUCT_LAYOUT_EXPERIMENT_NAME,
          variant,
          product_id: product.id,
          product_name: product.name,
        }}
      />

      <div className="container mx-auto px-4">
        <div className="mx-auto mb-6 max-w-6xl rounded-[1.75rem] border border-blue-200 bg-blue-50 px-6 py-4 text-sm text-blue-800 dark:border-blue-900/40 dark:bg-blue-950/30 dark:text-blue-200">
          Test A/B produit actif :
          {" "}
          <strong>variante {variant.toUpperCase()}</strong>
          {" "}
          pour l'experience
          {" "}
          <code>{PRODUCT_LAYOUT_EXPERIMENT_NAME}</code>.
        </div>

        {variant === "a" ? (
          <div className="mx-auto max-w-6xl overflow-hidden rounded-[2rem] border border-gray-200 bg-white shadow-xl dark:border-gray-800 dark:bg-gray-950">
            <div className="grid gap-8 p-8 lg:grid-cols-[1.15fr_0.85fr] lg:p-10">
              <section>
                <div className="relative aspect-[4/3] overflow-hidden rounded-[1.5rem] bg-slate-100 dark:bg-slate-900">
                  <Image
                    src={product.imageUrl}
                    alt={product.name}
                    fill
                    priority
                    quality={85}
                    sizes="(max-width: 1024px) 100vw, 60vw"
                    className="object-cover"
                  />
                </div>
              </section>

              <section className="flex flex-col justify-center">
                <p className="text-sm font-semibold uppercase tracking-[0.35em] text-blue-600 dark:text-blue-400">
                  Variante A
                </p>
                <h1 className="mt-4 text-4xl font-bold text-slate-950 dark:text-white">
                  {product.name}
                </h1>
                <div className="mt-6 rounded-[1.5rem] border border-gray-200 bg-gray-50 p-6 dark:border-gray-800 dark:bg-slate-900">
                  <p className="text-sm uppercase tracking-[0.25em] text-slate-500 dark:text-slate-400">
                    Prix
                  </p>
                  <p className="mt-2 text-4xl font-bold text-slate-950 dark:text-white">
                    {product.price.toLocaleString("fr-FR", {
                      style: "currency",
                      currency: "EUR",
                    })}
                  </p>
                </div>
                <p className="mt-6 text-base leading-8 text-slate-600 dark:text-slate-300">
                  {product.description}
                </p>
                <div className="mt-8 flex flex-col gap-4 sm:flex-row">
                  <ProductDetailActions {...product} />
                  <Link
                    href={`/products/${product.id}`}
                    className="inline-flex items-center justify-center rounded-full border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-800 transition hover:border-blue-500 hover:text-blue-600 dark:border-slate-700 dark:text-slate-100"
                  >
                    Voir la fiche standard
                  </Link>
                </div>
              </section>
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-6xl overflow-hidden rounded-[2rem] border border-gray-200 bg-white shadow-xl dark:border-gray-800 dark:bg-gray-950">
            <div className="grid gap-8 p-8 lg:grid-cols-[0.95fr_1.05fr] lg:p-10">
              <section className="space-y-4">
                <p className="text-sm font-semibold uppercase tracking-[0.35em] text-blue-600 dark:text-blue-400">
                  Variante B
                </p>
                <h1 className="text-4xl font-bold text-slate-950 dark:text-white">
                  {product.name}
                </h1>
                <p className="text-base leading-8 text-slate-600 dark:text-slate-300">
                  {product.description}
                </p>

                <div className="grid grid-cols-3 gap-3 pt-2">
                  {[0, 1, 2].map((index) => (
                    <div
                      key={index}
                      className="relative aspect-square overflow-hidden rounded-[1.25rem] bg-slate-100 dark:bg-slate-900"
                    >
                      <Image
                        src={product.imageUrl}
                        alt={`${product.name} vue ${index + 1}`}
                        fill
                        quality={78}
                        sizes="(max-width: 768px) 33vw, 20vw"
                        className={`object-cover ${index === 1 ? "scale-110" : ""}`}
                      />
                    </div>
                  ))}
                </div>
              </section>

              <section className="flex flex-col">
                <div className="relative aspect-[4/3] overflow-hidden rounded-[1.5rem] bg-slate-100 dark:bg-slate-900">
                  <Image
                    src={product.imageUrl}
                    alt={product.name}
                    fill
                    priority
                    quality={84}
                    sizes="(max-width: 1024px) 100vw, 55vw"
                    className="object-cover"
                  />
                </div>

                <div className="mt-8 rounded-[1.5rem] border border-gray-200 bg-gray-50 p-6 dark:border-gray-800 dark:bg-slate-900">
                  <p className="text-sm uppercase tracking-[0.25em] text-slate-500 dark:text-slate-400">
                    Prix
                  </p>
                  <p className="mt-2 text-4xl font-bold text-slate-950 dark:text-white">
                    {product.price.toLocaleString("fr-FR", {
                      style: "currency",
                      currency: "EUR",
                    })}
                  </p>
                  <div className="mt-6 flex flex-col gap-4 sm:flex-row">
                    <ProductDetailActions {...product} />
                    <Link
                      href={`/products/${product.id}`}
                      className="inline-flex items-center justify-center rounded-full border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-800 transition hover:border-blue-500 hover:text-blue-600 dark:border-slate-700 dark:text-slate-100"
                    >
                      Voir la fiche standard
                    </Link>
                  </div>
                </div>
              </section>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
