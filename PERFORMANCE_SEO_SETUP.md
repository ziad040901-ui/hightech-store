# Performance, SEO et Rendu

Cette couche a ete ajoutee pour rendre le projet plus rapide, plus indexable et plus simple a monitorer en production.

## Ce qui a ete integre

### 1. Core Web Vitals reelles
- `src/components/monitoring/WebVitalsTracker.tsx`
- `src/app/api/monitoring/web-vitals/route.ts`
- `src/lib/monitoring.ts`

Le projet remonte maintenant `LCP`, `CLS` et `INP` cote client vers une route serveur, puis les expose dans les metriques et les alertes.

### 2. Metadata SEO et JSON-LD
- `src/lib/seo.ts`
- `src/components/seo/JsonLd.tsx`
- `src/app/layout.tsx`
- `src/app/page.tsx`
- `src/app/products/page.tsx`
- `src/app/products/[id]/page.tsx`
- `src/app/robots.ts`
- `src/app/sitemap.ts`

Le site a maintenant :
- une metadata racine coherente
- des metadata page d'accueil, listing produits et fiche produit
- du JSON-LD `Organization`, `WebSite`, `BreadcrumbList`, `ItemList` et `Product`
- `robots.txt` et `sitemap.xml`

### 3. Strategies de rendu utiles
- `src/app/page.tsx` : page d'accueil en `Server Component` avec `revalidate = 3600`
- `src/app/products/page.tsx` : listing produits hybride avec `revalidate = 60`
- `src/app/products/[id]/page.tsx` : fiche produit en ISR avec `generateStaticParams()`

### 4. Cache et revalidation
- `src/lib/product-cache.ts`
- `src/app/api/revalidate/route.ts`
- `src/app/api/products/route.ts`
- `src/app/api/products/[id]/route.ts`
- `next.config.ts`

Le projet utilise maintenant :
- un cache serveur pour le catalogue produits avec tag `products`
- une route de revalidation compatible `path` et `tag`
- des headers HTTP de cache pour les assets Next.js et les endpoints produits
- un TTL image plus long pour `next/image`

### 5. Code splitting et lazy loading
- `src/components/Navbar.tsx`
- `src/components/ProductCard.tsx`
- `src/components/home/HomeClient.tsx`

Optimisations ajoutees :
- chargement dynamique du composant `Cart`
- image hero et premieres images produit prioritaires seulement quand utile
- sections sous la ligne de flottaison avec `content-visibility`

## Points de controle utiles

### Web Vitals
- `GET /api/metrics`
- `GET /api/monitoring/alerts`

### Revalidation
Exemple `path` :

```json
{
  "secret": "votre-secret",
  "path": "/products"
}
```

Exemple `tag` :

```json
{
  "secret": "votre-secret",
  "tag": "products"
}
```

### Pages a verifier
- `/`
- `/products`
- `/products/1`
- `/sitemap.xml`
- `/robots.txt`
