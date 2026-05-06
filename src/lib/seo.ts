import type { Metadata } from "next";

type BreadcrumbItem = {
  name: string;
  item?: string;
};

type ProductSeoInput = {
  id: number;
  name: string;
  description: string;
  imageUrl: string;
  price: number;
  category: string;
};

const defaultSiteUrl = "http://localhost:3000";

export function getSiteUrl() {
  return process.env.NEXT_PUBLIC_APP_URL || defaultSiteUrl;
}

export const siteConfig = {
  name: "HighTECH",
  title: "HighTECH | Boutique technologique premium",
  description:
    "Boutique e-commerce premium orientee performance, paiements securises, logistique connectee et catalogue high-tech optimise pour le SEO.",
  locale: "fr_FR",
  siteUrl: getSiteUrl(),
  twitterHandle: "@hightech_store",
};

export function buildRootMetadata(): Metadata {
  const metadataBase = new URL(siteConfig.siteUrl);

  return {
    metadataBase,
    title: {
      default: siteConfig.title,
      template: `%s | ${siteConfig.name}`,
    },
    description: siteConfig.description,
    applicationName: siteConfig.name,
    keywords: [
      "e-commerce high-tech",
      "boutique technologique",
      "paiement stripe",
      "logistique e-commerce",
      "produits Apple",
    ],
    alternates: {
      canonical: "/",
      languages: {
        "fr-FR": "/",
      },
    },
    openGraph: {
      type: "website",
      locale: siteConfig.locale,
      title: siteConfig.title,
      description: siteConfig.description,
      siteName: siteConfig.name,
      url: siteConfig.siteUrl,
      images: [
        {
          url: `${siteConfig.siteUrl}/iphone.jpg`,
          width: 1200,
          height: 630,
          alt: `${siteConfig.name} boutique technologique`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: siteConfig.title,
      description: siteConfig.description,
      creator: siteConfig.twitterHandle,
      images: [`${siteConfig.siteUrl}/iphone.jpg`],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-snippet": -1,
        "max-image-preview": "large",
        "max-video-preview": -1,
      },
    },
    category: "technology",
  };
}

export function buildOrganizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteConfig.name,
    url: siteConfig.siteUrl,
    logo: `${siteConfig.siteUrl}/next.svg`,
    sameAs: [],
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "customer support",
        availableLanguage: ["French"],
      },
    ],
  };
}

export function buildWebsiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    url: siteConfig.siteUrl,
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteConfig.siteUrl}/products?search={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      ...(item.item ? { item: item.item } : {}),
    })),
  };
}

export function buildProductJsonLd(product: ProductSeoInput) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: [product.imageUrl],
    category: product.category,
    brand: {
      "@type": "Brand",
      name: siteConfig.name,
    },
    offers: {
      "@type": "Offer",
      price: product.price,
      priceCurrency: "EUR",
      availability: "https://schema.org/InStock",
      url: `${siteConfig.siteUrl}/products/${product.id}`,
      seller: {
        "@type": "Organization",
        name: siteConfig.name,
      },
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: 4.8,
      reviewCount: 124,
    },
  };
}

export function buildProductListJsonLd(products: ProductSeoInput[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: products.map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: `${siteConfig.siteUrl}/products/${product.id}`,
      name: product.name,
    })),
  };
}

export function buildHomePageMetadata(): Metadata {
  return {
    title: "Accueil",
    description:
      "Decouvrez un catalogue high-tech premium avec livraison dynamique, paiement securise et experience e-commerce optimisee.",
    alternates: {
      canonical: "/",
    },
    openGraph: {
      title: "HighTECH - Boutique technologique premium",
      description:
        "Catalogue high-tech premium, paiement securise, logistique connectee et experience mobile-first.",
      url: siteConfig.siteUrl,
      images: [
        {
          url: `${siteConfig.siteUrl}/iphone.jpg`,
          width: 1200,
          height: 630,
          alt: "HighTECH homepage",
        },
      ],
    },
  };
}

export function buildProductsMetadata(): Metadata {
  return {
    title: "Produits",
    description:
      "Parcourez notre catalogue high-tech optimise SEO avec chargement progressif, filtres, tri et experience mobile performante.",
    alternates: {
      canonical: "/products",
    },
    openGraph: {
      title: "Catalogue produits HighTECH",
      description:
        "Catalogue produits avec ISR, images optimisees et rendu hybride pour une navigation rapide.",
      url: `${siteConfig.siteUrl}/products`,
    },
  };
}

export function buildProductMetadata(product: ProductSeoInput): Metadata {
  return {
    title: product.name,
    description: product.description,
    alternates: {
      canonical: `/products/${product.id}`,
    },
    openGraph: {
      title: product.name,
      description: product.description,
      type: "website",
      url: `${siteConfig.siteUrl}/products/${product.id}`,
      images: [
        {
          url: product.imageUrl,
          width: 1200,
          height: 900,
          alt: product.name,
        },
      ],
    },
  };
}
