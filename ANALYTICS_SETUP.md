# Analytics, Tracking et A/B Testing

Cette couche ajoute un tracking e-commerce fonctionnel, un endpoint first-party et un A/B test edge-side au projet.

## Fichiers principaux

### Collecte et pipeline
- `src/lib/analytics.ts`
- `src/lib/analytics-client.ts`
- `src/app/api/analytics/route.ts`

### Consentement et scripts
- `src/components/analytics/AnalyticsProvider.tsx`
- `src/components/analytics/AnalyticsScripts.tsx`
- `src/components/analytics/ConsentBanner.tsx`

### Experimentation
- `src/lib/experiments.ts`
- `src/proxy.ts`
- `src/app/home/[variant]/page.tsx`
- `src/app/products-experiment/variant/[variant]/[id]/page.tsx`
- `src/components/home/HomeClient.tsx`

### Validation interne
- `src/app/analytics/page.tsx`
- `src/app/analytics/lab/page.tsx`
- `src/components/analytics/AnalyticsLab.tsx`

### Parcours e-commerce tracke
- `src/components/ProductCard.tsx`
- `src/components/products/ProductDetailActions.tsx`
- `src/hooks/useOptimisticCart.ts`
- `src/app/cart/page.tsx`
- `src/app/checkout/page.tsx`
- `src/app/checkout/success/page.tsx`
- `src/app/products/[id]/page.tsx`

## Evenements actuellement envoyes

### Parcours analytics
- `page_view`
- `cta_click`
- `ab_test_view`
- `view_item_list`
- `filter_applied`
- `select_item`
- `view_item`
- `add_to_cart`
- `view_cart`
- `begin_checkout`
- `add_shipping_info`
- `add_payment_info`
- `purchase`
- `newsletter_signup`
- `quote_request`
- `generate_lead`
- `login`
- `sign_up`

### Evenements serveur
- `checkout_session_created`
- `purchase_confirmed_server`

## Fournisseurs supportes

Si leurs variables d'environnement sont renseignees et si l'utilisateur accepte l'analytics, le projet peut charger :

- `GA4`
- `GTM`
- `Plausible`
- `Matomo`

## Variables d'environnement utiles

### GA4 / GTM
- `NEXT_PUBLIC_GA_MEASUREMENT_ID`
- `NEXT_PUBLIC_GTM_ID`

### Plausible
- `NEXT_PUBLIC_PLAUSIBLE_DOMAIN`
- `NEXT_PUBLIC_PLAUSIBLE_SRC`

### Matomo
- `NEXT_PUBLIC_MATOMO_URL`
- `NEXT_PUBLIC_MATOMO_SITE_ID`

### Pipeline ClickHouse optionnel
- `CLICKHOUSE_URL`
- `CLICKHOUSE_DATABASE`
- `CLICKHOUSE_TABLE`
- `CLICKHOUSE_USERNAME`
- `CLICKHOUSE_PASSWORD`

### Forwarding GA4 server-side optionnel
- `GA4_MEASUREMENT_ID`
- `GA4_API_SECRET`
- `GA4_SERVER_CONTAINER_URL`
- `NEXT_PUBLIC_GA_SERVER_CONTAINER_URL`

## Endpoints utiles

- `GET /api/analytics` : resume analytics recent + funnel + A/B test
- `POST /api/analytics` : ingestion first-party
- `GET /api/metrics` : metriques paiement/webhooks/web vitals
- `GET /api/monitoring/alerts` : sante globale

## GTM / Enhanced Ecommerce

Les evenements e-commerce client utilisent maintenant :

- `dataLayer.push({ ecommerce: null })`
- puis un `dataLayer.push({ event, ecommerce: { ... } })`

Cela rend les evenements compatibles avec GTM `Send Ecommerce data`.

## SQL ClickHouse

Un exemple de schema et une requete `top 10 pages vues hier` sont fournis dans :

- `CLICKHOUSE_ANALYTICS.sql`

## A/B testing homepage

Le test homepage est gere a l'edge dans `src/proxy.ts`.

- cookie : `ab-test-homepage`
- variantes : `a` et `b`
- rewrite edge : `/` vers `/home/a` ou `/home/b`
- evenement tracke : `ab_test_view`

## A/B testing produit 70/30

Le test fiche produit est aussi gere a l'edge dans `src/proxy.ts`.

- cookie : `ab-test-product-layout`
- variantes : `a` et `b`
- repartition : `70/30`
- rewrite edge : `/products-experiment/:id` vers `/products-experiment/variant/:variant/:id`
- evenement tracke : `ab_test_view`

## Atelier pratique

Deux pages internes servent a valider l'integration :

- `/analytics` : dashboard pipeline + funnel + conversions + A/B tests
- `/analytics/lab` : atelier pratique GA4 / GTM / e-commerce en conditions reelles

Une documentation de cours relie les exercices ESITH aux fichiers du projet :

- `ESITH_WEB_ANALYTICS_PRACTICAL.md`

## Rendu et UX ajoutes

- `proxy.ts` remplace l'ancien `middleware.ts`
- la fiche produit utilise maintenant `Suspense` avec panneaux asynchrones
- `loading.tsx` et `error.tsx` existent sur la fiche produit
- les scripts analytics sont conditionnels et pilotés par consentement
