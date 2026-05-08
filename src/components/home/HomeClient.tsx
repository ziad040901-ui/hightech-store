"use client";

import Link from "next/link";
import Image from "next/image";
import ProductCard from "@/components/ProductCard";
import TrackEventOnMount from "@/components/analytics/TrackEventOnMount";
import NewsletterSignup from "@/components/home/NewsletterSignup";
import PersonalizedSection from "@/components/home/PersonalizedSection";
import { trackCtaClick } from "@/lib/analytics-client";
import {
  HOME_EXPERIMENT_NAME,
  type HomeVariant,
} from "@/lib/experiments";
import {
  DEFAULT_PERSONALIZATION_CONTEXT,
  getRecommendedProducts,
  type PersonalizationContext,
} from "@/lib/personalization";
import { products } from "@/lib/products";
import { motion } from "framer-motion";

const featured = products.slice(0, 4);
const heroProduct = products[0];
const editorialProducts = products.slice(4, 7);

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.2,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

const variantContent: Record<
  HomeVariant,
  {
    badge: string;
    title: string;
    description: string;
    primaryCta: string;
    secondaryCta: string;
    deliveryLabel: string;
  }
> = {
  a: {
    badge: "Maison de collection",
    title: "A premium boutique crafted for collectors of modern tech and horology.",
    description:
      "Explore a curated catalogue of watches, luxury audio and connected accessories presented with the polish of a production-ready premium ecommerce brand.",
    primaryCta: "Explorer la collection",
    secondaryCta: "Voir le panier",
    deliveryLabel: "Concierge delivery worldwide",
  },
  b: {
    badge: "Private client access",
    title: "A faster premium buying journey designed to convert on mobile and desktop.",
    description:
      "Discover a refined storefront with elegant visuals, trusted Stripe checkout and high-end product presentation tuned for serious buyers.",
    primaryCta: "Decouvrir les offres",
    secondaryCta: "Commencer ma commande",
    deliveryLabel: "Express on selected icons",
  },
};

type HomeClientProps = {
  variant?: HomeVariant;
  trackExperiment?: boolean;
  personalization?: PersonalizationContext;
};

export default function HomeClient({
  variant = "a",
  trackExperiment = false,
  personalization = DEFAULT_PERSONALIZATION_CONTEXT,
}: HomeClientProps) {
  const content = variantContent[variant];
  const personalizedHeroProduct = getRecommendedProducts(personalization, 1)[0] ?? heroProduct;
  const heroCopy = personalization.preferredCategory
    ? {
        badge: `${content.badge} - ${personalization.preferredCategory}`,
        title: `A curated ${personalization.preferredCategory.toLowerCase()} selection for your next visit.`,
        description:
          "This hero is personalized at the Edge from your category preference, viewed products, device type and visitor segment.",
      }
    : content;

  return (
    <main className="overflow-hidden bg-transparent text-white">
      {trackExperiment ? (
        <TrackEventOnMount
          name="ab_test_view"
          onceKey={`${HOME_EXPERIMENT_NAME}:${variant}`}
          params={{
            test_name: HOME_EXPERIMENT_NAME,
            variant,
          }}
        />
      ) : null}

      <section className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(80,151,255,0.22),_transparent_26%),radial-gradient(circle_at_bottom_right,_rgba(255,255,255,0.08),_transparent_18%),linear-gradient(180deg,rgba(3,9,21,0.96)_0%,rgba(4,11,22,0.92)_45%,rgba(6,15,28,0.98)_100%)]" />
        <div className="absolute left-1/2 top-0 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full bg-sky-400/10 blur-[120px]" />
        <div className="container relative mx-auto px-4 pb-20 pt-16 lg:pb-28 lg:pt-24">
          <motion.div
            className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            <motion.div variants={itemVariants} className="max-w-3xl">
              <motion.span
                className="inline-flex rounded-full border border-white/[0.12] bg-white/[0.08] px-4 py-2 text-sm font-semibold uppercase tracking-[0.34em] text-sky-200"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2 }}
              >
                {heroCopy.badge}
              </motion.span>
              <motion.h1
                className="mt-6 max-w-4xl text-5xl font-semibold tracking-tight text-white sm:text-6xl lg:text-7xl"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, duration: 0.8 }}
              >
                {heroCopy.title}
              </motion.h1>
              <motion.p
                className="mt-6 max-w-2xl text-lg leading-8 text-slate-300"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6, duration: 0.6 }}
              >
                {heroCopy.description}
              </motion.p>

              <motion.div
                className="mt-8 flex flex-wrap gap-3 text-sm text-slate-300"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.72, duration: 0.5 }}
              >
                <span className="rounded-full border border-white/10 bg-white/5 px-4 py-2">
                  Limited editions
                </span>
                <span className="rounded-full border border-white/10 bg-white/5 px-4 py-2">
                  Premium finishing
                </span>
                <span className="rounded-full border border-white/10 bg-white/5 px-4 py-2">
                  Secure Stripe checkout
                </span>
              </motion.div>

              <motion.div
                className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8, duration: 0.6 }}
              >
                <Link
                  href="/products"
                  onClick={() =>
                    trackCtaClick(content.primaryCta, "hero_primary", {
                      variant,
                      test_name: trackExperiment ? HOME_EXPERIMENT_NAME : null,
                    })
                  }
                  className="inline-flex items-center justify-center rounded-full border border-cyan-300/30 bg-cyan-500 px-8 py-4 text-base font-semibold text-white shadow-[0_18px_45px_rgba(6,182,212,0.24)] transition-all duration-300 hover:-translate-y-0.5 hover:border-cyan-200/50 hover:bg-cyan-400 hover:shadow-[0_22px_55px_rgba(34,211,238,0.28)]"
                >
                  {content.primaryCta}
                </Link>
                <Link
                  href="/cart"
                  onClick={() =>
                    trackCtaClick(content.secondaryCta, "hero_secondary", {
                      variant,
                      test_name: trackExperiment ? HOME_EXPERIMENT_NAME : null,
                    })
                  }
                  className="inline-flex items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.06] px-8 py-4 text-base font-semibold text-slate-100 transition duration-300 hover:border-sky-400/40 hover:bg-white/10"
                >
                  {content.secondaryCta}
                </Link>
              </motion.div>

              <motion.div
                className="mt-12 grid gap-4 sm:grid-cols-3"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
              >
                <motion.div variants={itemVariants} className="rounded-[1.75rem] border border-white/10 bg-white/5 p-5">
                  <p className="text-sm uppercase tracking-[0.25em] text-sky-300">Delivery</p>
                  <p className="mt-3 text-lg font-semibold text-white">{content.deliveryLabel}</p>
                </motion.div>
                <motion.div variants={itemVariants} className="rounded-[1.75rem] border border-white/10 bg-white/5 p-5">
                  <p className="text-sm uppercase tracking-[0.25em] text-sky-300">Payment</p>
                  <p className="mt-3 text-lg font-semibold text-white">Stripe secured</p>
                </motion.div>
                <motion.div variants={itemVariants} className="rounded-[1.75rem] border border-white/10 bg-white/5 p-5">
                  <p className="text-sm uppercase tracking-[0.25em] text-sky-300">Warranty</p>
                  <p className="mt-3 text-lg font-semibold text-white">30-day private client care</p>
                </motion.div>
              </motion.div>
            </motion.div>

            <motion.div
              className="lux-panel relative overflow-hidden rounded-[2.25rem] p-6"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.6, duration: 0.8 }}
            >
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(86,155,255,0.2),_transparent_24%),radial-gradient(circle_at_bottom_right,_rgba(255,255,255,0.08),_transparent_20%)]" />
              <div className="relative grid gap-4">
                <motion.div
                  className="overflow-hidden rounded-[1.9rem] border border-white/10 bg-white shadow-[0_35px_80px_rgba(2,6,23,0.34)]"
                  whileHover={{ scale: 1.02 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="relative h-[460px] w-full">
                    <Image
                      src={personalizedHeroProduct.imageUrl}
                      alt={personalizedHeroProduct.name}
                      fill
                      className="object-cover"
                      priority
                      quality={85}
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    />
                  </div>
                </motion.div>
                <motion.div
                  className="grid gap-4 lg:grid-cols-[1fr_auto]"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1, duration: 0.6 }}
                >
                  <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-6">
                    <span className="text-xs uppercase tracking-[0.4em] text-sky-300">Flagship drop</span>
                    <h2 className="mt-3 text-3xl font-semibold text-white">
                      {personalizedHeroProduct.name}
                    </h2>
                    <p className="mt-3 text-slate-300">{personalizedHeroProduct.description}</p>
                  </div>
                  <div className="flex flex-col justify-between rounded-[1.75rem] border border-white/10 bg-[#06101d] p-6">
                    <span className="text-sm uppercase tracking-[0.32em] text-slate-400">Now available</span>
                    <span className="mt-6 text-4xl font-bold text-white">
                      {personalizedHeroProduct.price.toLocaleString("fr-FR", {
                        style: "currency",
                        currency: "EUR",
                      })}
                    </span>
                    <Link
                      href={`/products/${personalizedHeroProduct.id}`}
                      className="mt-6 inline-flex items-center justify-center rounded-full bg-sky-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-400"
                    >
                      Voir l&apos;offre
                    </Link>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      <PersonalizedSection context={personalization} />

      <section className="content-auto container mx-auto px-4 py-16 lg:py-24">
        <motion.div
          className="grid items-center gap-16 lg:grid-cols-[0.92fr_1.08fr]"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
        >
          <div>
            <p className="lux-kicker">Brand signature</p>
            <h2 className="mt-4 text-4xl font-semibold text-white sm:text-5xl">
              The language of a real premium ecommerce brand.
            </h2>
            <p className="mt-4 max-w-xl leading-8 text-slate-300">
              Spacious layouts, crisp editorial typography and refined surfaces make the storefront feel closer to an established luxury boutique than a demo shop.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <div className="lux-soft-panel rounded-[1.75rem] p-5">
                <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Curated catalogue</p>
                <p className="mt-3 text-3xl font-semibold text-white">{products.length}</p>
                <p className="mt-2 text-sm text-slate-300">Premium references selected for visual consistency.</p>
              </div>
              <div className="lux-soft-panel rounded-[1.75rem] p-5">
                <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Client promise</p>
                <p className="mt-3 text-3xl font-semibold text-white">48h</p>
                <p className="mt-2 text-sm text-slate-300">Express preparation for signature products.</p>
              </div>
            </div>
          </div>

          <motion.div
            className="grid gap-4 sm:grid-cols-2"
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            {editorialProducts.map((product) => (
              <motion.div
                key={product.id}
                variants={itemVariants}
                className="lux-panel overflow-hidden rounded-[2rem] p-4"
              >
                <div className="relative h-60 overflow-hidden rounded-[1.5rem] bg-white">
                  <Image
                    src={product.imageUrl}
                    alt={product.name}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 50vw"
                  />
                </div>
                <div className="p-3 pb-2 pt-5">
                  <p className="text-xs uppercase tracking-[0.3em] text-sky-300">{product.category}</p>
                  <h3 className="mt-3 text-2xl font-semibold text-white">{product.name}</h3>
                  <p className="mt-3 line-clamp-2 text-sm leading-7 text-slate-300">{product.description}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>
      </section>

      <section className="content-auto border-y border-white/10 bg-[#061120]/80 py-16">
        <div className="container mx-auto px-4">
          <motion.div
            className="mb-10 text-center"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <p className="lux-kicker">Featured collection</p>
            <h2 className="mt-4 text-4xl font-semibold text-white sm:text-5xl">
              Discover our most wanted pieces
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-slate-300">
              Clean imagery, elevated cards and product-first storytelling make every reference feel ready for a real transaction.
            </p>
          </motion.div>

          <motion.div
            className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4"
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            {featured.map((product, index) => (
              <motion.div key={product.id} variants={itemVariants}>
                <ProductCard {...product} priority={index === 0} />
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      <section className="content-auto container mx-auto px-4 py-16 text-slate-300">
        <motion.div
          className="grid gap-6 lg:grid-cols-3"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          <motion.div variants={itemVariants} className="lux-panel rounded-[2rem] p-8">
            <h3 className="text-2xl font-semibold text-white">Editorial navigation</h3>
            <p className="mt-4 leading-7">
              Sharper hierarchy, better spacing and stronger CTA treatment guide the eye naturally from discovery to purchase.
            </p>
          </motion.div>
          <motion.div variants={itemVariants} className="lux-panel rounded-[2rem] p-8">
            <h3 className="text-2xl font-semibold text-white">Luxury finishes</h3>
            <p className="mt-4 leading-7">
              Dark navy surfaces, silver highlights and crisp product photography create a high-end digital storefront atmosphere.
            </p>
          </motion.div>
          <motion.div variants={itemVariants} className="lux-panel rounded-[2rem] p-8">
            <h3 className="text-2xl font-semibold text-white">Conversion ready</h3>
            <p className="mt-4 leading-7">
              The new presentation stays fully connected to cart, checkout, analytics, logistics and Stripe without sacrificing aesthetics.
            </p>
          </motion.div>
        </motion.div>
      </section>

      <NewsletterSignup />
    </main>
  );
}
