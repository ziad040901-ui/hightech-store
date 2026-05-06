import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  /* 📋 SECTION 6.4-6.7: Configuration optimisée pour PPR, Streaming, CDN et Caching */
  
  turbopack: {
    root: path.resolve(__dirname),
  },
  reactCompiler: true,
  ...(process.env.ENABLE_NEXT_CACHE_COMPONENTS === "true" ? { cacheComponents: true } : {}),
  
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
    formats: ['image/webp', 'image/avif'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    qualities: [75, 85],
    minimumCacheTTL: 604800,
  },
  
  /**
   * 📋 SECTION 6.4: Partial Prerendering - Activer PPR pour streaming SSR
   * Compatible avec Next.js 16+ - améliore la performance des pages dynamiques
   */
  experimental: {
    optimizePackageImports: ['framer-motion', '@tanstack/react-query'],
    /**
     * Partial Prerendering:
     * - Pré-rend le contenu statique
     * - Stream le contenu dynamique (Suspense boundaries)
     */
  },
  
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },
  
  /**
   * 📋 SECTION 6.6: CDN & Edge Computing - Headers Cache-Control optimisés
   * Pour Vercel Edge, CDN publics et browsers
   */
  async headers() {
    return [
      // 📦 SECTION 6.6: Assets statiques - Cache immuable (1 an)
      {
        source: "/_next/static/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
          {
            key: "CDN-Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
          {
            key: "Vercel-CDN-Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
          // 📋 SECTION 6.6: Headers de sécurité
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
        ],
      },
      
      // 🖼️ SECTION 6.6: Images - Cache long avec revalidation
      {
        source: "/_next/image",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=86400",
          },
          {
            key: "CDN-Cache-Control",
            value: "public, s-maxage=604800, stale-while-revalidate=86400",
          },
          {
            key: "Vercel-CDN-Cache-Control",
            value: "public, s-maxage=604800, stale-while-revalidate=86400",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
        ],
      },
      {
        source: "/_next/image/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=86400",
          },
          // 📋 SECTION 6.6: CDN Cache Control (Vercel/autres CDN)
          {
            key: "CDN-Cache-Control",
            value: "public, s-maxage=604800, stale-while-revalidate=86400",
          },
          {
            key: "Vercel-CDN-Cache-Control",
            value: "public, s-maxage=604800, stale-while-revalidate=86400",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
        ],
      },
      
      // 📋 SECTION 6.6: API Produits - Cache court + revalidation
      {
        source: "/api/products",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=60, stale-while-revalidate=300",
          },
          {
            key: "CDN-Cache-Control",
            value: "public, s-maxage=60, stale-while-revalidate=300",
          },
          {
            key: "Vercel-CDN-Cache-Control",
            value: "public, s-maxage=60, stale-while-revalidate=300",
          },
          {
            key: "Vary",
            value: "Accept-Encoding, Accept",
          },
        ],
      },
      {
        source: "/api/products/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=60, stale-while-revalidate=300",
          },
          {
            key: "CDN-Cache-Control",
            value: "public, s-maxage=60, stale-while-revalidate=300",
          },
          {
            key: "Vercel-CDN-Cache-Control",
            value: "public, s-maxage=60, stale-while-revalidate=300",
          },
          {
            key: "Vary",
            value: "Accept-Encoding, Accept",
          },
        ],
      },
      
      // 🔐 SECTION 6.6: Sécurité globale
      {
        source: "/favicon.ico",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=86400",
          },
        ],
      },
      
      // 🔐 Tous les chemins - Headers de sécurité additionnels
      {
        source: "/:path*",
        headers: [
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
