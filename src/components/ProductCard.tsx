"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ShoppingCart } from "lucide-react";
import { startTransition, useState } from "react";
import { trackSelectItem } from "@/lib/analytics-client";
import type { Product } from "@/lib/store";
import { useOptimisticCart } from "@/hooks/useOptimisticCart";

interface ProductCardProps extends Product {
  priority?: boolean;
}

export default function ProductCard({
  id,
  name,
  price,
  imageUrl,
  description,
  category,
  priority = false,
}: ProductCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const { addToCart, isAdding } = useOptimisticCart();
  const shouldReduceMotion = useReducedMotion();
  const isPremium = price >= 900;
  const product = { id, name, price, imageUrl, description, category };

  const handleAddToCart = () => {
    startTransition(() => {
      addToCart(product, { source: "product_card" });
    });
  };

  return (
    <motion.article
      className="group overflow-hidden rounded-[2rem] border border-white/10 bg-[#07111e]/92 shadow-[0_28px_80px_rgba(2,6,23,0.34)] transition-transform duration-300"
      initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
      animate={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      whileHover={shouldReduceMotion ? undefined : { y: -6 }}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
    >
      <div className="relative h-72 overflow-hidden bg-white">
        <Link
          href={`/products/${id}`}
          aria-label={`Voir ${name}`}
          onClick={() => trackSelectItem(product, "catalog_grid")}
          className="block h-full w-full"
        >
          <Image
            src={imageUrl}
            alt={name}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            priority={priority}
            quality={priority ? 85 : 78}
            placeholder="blur"
            blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R+IRjWjBqO6O2mhP//Z"
          />
        </Link>
        <div className="absolute inset-0 bg-gradient-to-t from-[#06101d] via-transparent to-transparent" />

        <div className="absolute left-5 top-5 flex items-center gap-2">
          <span className="rounded-full border border-white/10 bg-[#0a1628]/85 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.28em] text-sky-200">
            {category}
          </span>
          {isPremium ? (
            <span className="rounded-full border border-white/10 bg-white/90 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-950">
              Premium
            </span>
          ) : null}
        </div>

        <motion.button
          className="absolute right-5 top-5 inline-flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-white/92 text-slate-950 shadow-lg"
          whileHover={shouldReduceMotion ? undefined : { scale: 1.08 }}
          whileTap={shouldReduceMotion ? undefined : { scale: 0.95 }}
          onClick={handleAddToCart}
          disabled={isAdding}
          aria-label={`Ajouter ${name} au panier`}
        >
          <motion.div
            animate={isAdding && !shouldReduceMotion ? { rotate: 360 } : undefined}
            transition={{ duration: 0.45 }}
          >
            <ShoppingCart size={18} />
          </motion.div>
        </motion.button>

        <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-slate-200/80">Collection</p>
            <h3 className="mt-2 line-clamp-2 text-2xl font-semibold text-white">{name}</h3>
          </div>
          <div className="rounded-[1.4rem] border border-white/10 bg-[#08111f]/88 px-4 py-3 text-right shadow-[0_14px_35px_rgba(2,6,23,0.35)]">
            <p className="text-[10px] uppercase tracking-[0.28em] text-slate-400">Prix</p>
            <p className="mt-1 text-xl font-bold text-white">
              {price.toLocaleString("fr-FR", {
                style: "currency",
                currency: "EUR",
              })}
            </p>
          </div>
        </div>
      </div>

      <div className="p-6">
        <p className="line-clamp-3 text-sm leading-7 text-slate-300">{description}</p>

        <div className="mt-6 flex items-center justify-between gap-4">
          <Link
            href={`/products/${id}`}
            onClick={() => trackSelectItem(product, "catalog_grid")}
            className="inline-flex items-center justify-center rounded-full border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-slate-100 transition duration-300 hover:border-sky-400/40 hover:bg-white/10"
          >
            Voir le detail
          </Link>

          <motion.button
            onClick={handleAddToCart}
            disabled={isAdding}
            className="rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-slate-100 disabled:opacity-50"
            whileHover={shouldReduceMotion ? undefined : { scale: 1.04 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.95 }}
          >
            {isAdding ? "Ajout..." : "Ajouter"}
          </motion.button>
        </div>

        <motion.div
          className="mt-5 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent"
          animate={shouldReduceMotion ? undefined : { opacity: isHovered ? 1 : 0.4 }}
        />
      </div>
    </motion.article>
  );
}
