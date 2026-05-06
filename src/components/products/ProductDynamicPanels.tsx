import Link from "next/link";
import { getProductSku } from "@/lib/catalog";
import { getStock } from "@/lib/inventory";
import { calculateShippingOptions } from "@/lib/logistics";
import { getCachedCatalogProducts } from "@/lib/product-cache";
import type { CatalogProduct } from "@/lib/product-catalog";

async function waitForStreamingDemo() {
  const delay = Number(process.env.PRODUCT_STREAMING_DEMO_DELAY_MS || "250");

  if (delay > 0) {
    await new Promise((resolve) => setTimeout(resolve, Math.min(delay, 1200)));
  }
}

export async function ProductRealtimePanel({
  product,
}: {
  product: CatalogProduct;
}) {
  // Screenshot hint for section 6.4: this async server component streams behind Suspense.
  await waitForStreamingDemo();

  const sku = getProductSku(product.id);
  const [inventory, shippingOptions] = await Promise.all([
    getStock(sku),
    calculateShippingOptions({
      items: [
        {
          id: product.id,
          sku,
          quantity: 1,
          price: product.price,
          name: product.name,
        },
      ],
      destinationCountry: "FR",
      postalCode: "75001",
    }),
  ]);

  const cheapestOption = shippingOptions[0] ?? null;
  const fastestOption =
    shippingOptions
      .slice()
      .sort((left, right) => left.estimatedDays - right.estimatedDays)[0] ?? null;

  return (
    <section className="lux-panel rounded-[2rem] p-6">
      <p className="lux-kicker">Real-time operations</p>
      <h2 className="mt-3 text-3xl font-semibold text-white">
        Stock et livraison en temps reel
      </h2>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-[1.6rem] border border-white/10 bg-white/5 p-5">
          <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Disponibilite</p>
          <p className="mt-3 text-3xl font-bold text-white">
            {inventory?.availableQty ?? 0} unite(s)
          </p>
          <p className="mt-2 text-sm leading-7 text-slate-300">
            {inventory?.isInStock
              ? "Stock exploitable immediatement pour la reservation checkout."
              : "Produit temporairement indisponible."}
          </p>
        </div>

        <div className="rounded-[1.6rem] border border-white/10 bg-white/5 p-5">
          <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Livraison estimee</p>
          <p className="mt-3 text-xl font-semibold text-white">
            {fastestOption?.deliveryEstimate || "Calcul en cours"}
          </p>
          <p className="mt-2 text-sm leading-7 text-slate-300">
            {fastestOption
              ? `${fastestOption.provider} - ${fastestOption.label}`
              : "Aucun transporteur disponible"}
          </p>
        </div>
      </div>

      <div className="mt-6 rounded-[1.6rem] border border-white/10 bg-[#07111d] p-5">
        <p className="text-sm font-semibold text-white">Option la plus economique</p>
        <p className="mt-2 text-sm text-slate-300">
          {cheapestOption
            ? `${cheapestOption.label} - ${cheapestOption.price.toLocaleString("fr-FR", {
                style: "currency",
                currency: "EUR",
              })}`
            : "Aucune estimation disponible"}
        </p>
      </div>
    </section>
  );
}

export async function ProductRecommendationsPanel({
  product,
}: {
  product: CatalogProduct;
}) {
  // Screenshot hint for section 6.4: fallback skeleton appears while this panel resolves.
  await waitForStreamingDemo();

  const relatedProducts = (await getCachedCatalogProducts())
    .filter((candidate) => candidate.category === product.category && candidate.id !== product.id)
    .slice(0, 3);

  return (
    <section className="lux-panel rounded-[2rem] p-6">
      <p className="lux-kicker">Recommendations</p>
      <h2 className="mt-3 text-3xl font-semibold text-white">Produits similaires</h2>

      <div className="mt-6 space-y-4">
        {relatedProducts.map((relatedProduct) => (
          <Link
            key={relatedProduct.id}
            href={`/products/${relatedProduct.id}`}
            className="block rounded-[1.6rem] border border-white/10 bg-white/5 p-5 transition duration-300 hover:-translate-y-0.5 hover:border-sky-400/40 hover:bg-white/[0.08]"
          >
            <p className="text-sm uppercase tracking-[0.24em] text-slate-400">
              {relatedProduct.category}
            </p>
            <p className="mt-2 text-xl font-semibold text-white">{relatedProduct.name}</p>
            <p className="mt-2 line-clamp-2 text-sm leading-7 text-slate-300">
              {relatedProduct.description}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}
