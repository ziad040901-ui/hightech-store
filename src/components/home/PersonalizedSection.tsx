"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Clock3, Gem, Heart, Sparkles, UserRound } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import {
  getPersonalizedCategories,
  getRecentlyViewedProducts,
  getRecommendedProducts,
  type PersonalizationContext,
} from "@/lib/personalization";
import { trackAnalyticsEvent } from "@/lib/analytics-client";

type PersonalizedSectionProps = {
  context: PersonalizationContext;
};

function getCustomerLabel(context: PersonalizationContext) {
  return context.visitorType === "returning" ? "Returning customer" : "New visitor";
}

function getTasteLabel(category: string | null) {
  switch (category) {
    case "Audio":
      return "Audio enthusiast";
    case "Smartwatches":
      return "Smartwatch lover";
    case "Horlogerie":
      return "Watch collector";
    case "Accessoires":
      return "Accessory curator";
    default:
      return "Personalized selection";
  }
}

function getSelectionCopy(category: string | null) {
  if (!category) {
    return "A refined edit of signature pieces selected from the HighTECH catalogue.";
  }

  return `A refined ${category.toLowerCase()} edit shaped around your latest browsing signals.`;
}

export default function PersonalizedSection({ context }: PersonalizedSectionProps) {
  const recommendedProducts = getRecommendedProducts(context);
  const recentlyViewedProducts = getRecentlyViewedProducts(context.viewedProductIds);
  const personalizedCategories = getPersonalizedCategories(context);
  const customerLabel = getCustomerLabel(context);
  const tasteLabel = getTasteLabel(context.preferredCategory);

  useEffect(() => {
    trackAnalyticsEvent(
      "personalization_variant",
      {
        user_segment: context.userSegment,
        preferred_category: context.preferredCategory,
        device_type: context.deviceType,
        visitor_type: context.visitorType,
      },
      {
        onceKey: `personalization_variant:${context.userSegment}`,
      }
    );

    if (recommendedProducts.length > 0) {
      trackAnalyticsEvent(
        "personalized_recommendation_view",
        {
          user_segment: context.userSegment,
          preferred_category: context.preferredCategory,
          item_ids: recommendedProducts.map((product) => product.id).join(","),
          item_count: recommendedProducts.length,
        },
        {
          onceKey: `personalized_recommendation_view:${context.userSegment}:${recommendedProducts
            .map((product) => product.id)
            .join("-")}`,
        }
      );
    }
  }, [context, recommendedProducts]);

  return (
    <section className="content-auto border-y border-white/10 bg-[#071321]/90 py-16 lg:py-20">
      <div className="container mx-auto px-4">
        <div className="mb-10 grid gap-6 lg:grid-cols-[1fr_0.9fr] lg:items-end">
          <div className="max-w-3xl">
            <p className="lux-kicker">Private client edit</p>
            <h2 className="mt-4 text-4xl font-semibold text-white sm:text-5xl">
              Recommended for you
            </h2>
            <p className="mt-4 max-w-2xl leading-8 text-slate-300">
              {getSelectionCopy(context.preferredCategory)} Discover pieces that feel
              closer to your taste, with quick paths back into the collections you are
              most likely to explore next.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
            <div className="flex items-center gap-3 rounded-[1.5rem] border border-white/10 bg-white/[0.05] p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sky-400/15 text-sky-100">
                <UserRound size={18} aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Client profile</p>
                <p className="mt-1 font-semibold text-white">{customerLabel}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-[1.5rem] border border-white/10 bg-white/[0.05] p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cyan-400/15 text-cyan-100">
                <Heart size={18} aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Taste signal</p>
                <p className="mt-1 font-semibold text-white">{tasteLabel}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-[1.5rem] border border-white/10 bg-white/[0.05] p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white">
                <Sparkles size={18} aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Curation</p>
                <p className="mt-1 font-semibold text-white">Personalized selection</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mb-10 rounded-[1.8rem] border border-white/10 bg-white/[0.04] p-5">
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-400/15 text-sky-100">
              <Gem size={18} aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs uppercase tracking-[0.26em] text-slate-500">Personalized categories</p>
              <p className="text-sm text-slate-300">Jump into the collections selected for this visit.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
          {personalizedCategories.map((category) => (
            <Link
              key={category}
              href={`/products?category=${encodeURIComponent(category)}`}
              className="rounded-full border border-sky-300/20 bg-sky-400/10 px-4 py-2 text-sm font-semibold text-sky-100 transition hover:border-sky-200/40 hover:bg-sky-400/20"
            >
              {category}
            </Link>
          ))}
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {recommendedProducts.map((product, index) => (
            <ProductCard key={product.id} {...product} priority={index === 0} />
          ))}
        </div>

        {recentlyViewedProducts.length > 0 ? (
          <div className="mt-12 rounded-[2rem] border border-white/10 bg-white/[0.04] p-6">
            <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-slate-400">
                  Recently viewed
                </p>
                <h3 className="mt-2 text-2xl font-semibold text-white">
                  Continue your discovery
                </h3>
              </div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-4 py-2 text-sm text-slate-300">
                <Clock3 size={15} aria-hidden="true" />
                {recentlyViewedProducts.length} recently viewed
              </span>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {recentlyViewedProducts.map((product) => (
                <Link
                  key={product.id}
                  href={`/products/${product.id}`}
                  className="rounded-[1.5rem] border border-white/10 bg-[#06101d] p-4 transition hover:border-sky-300/30 hover:bg-white/[0.06]"
                >
                  <p className="text-xs uppercase tracking-[0.28em] text-sky-300">
                    {product.category}
                  </p>
                  <p className="mt-3 text-lg font-semibold text-white">{product.name}</p>
                  <p className="mt-2 text-sm text-slate-400">
                    {product.price.toLocaleString("fr-FR", {
                      style: "currency",
                      currency: "EUR",
                    })}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
