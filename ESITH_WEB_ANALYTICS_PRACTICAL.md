# ESITH Web Analytics & Tracking Avance

Ce document relie les exercices du cours aux briques deja integrees dans le projet.

## Exercice 1 - GA4 et evenement personnalise

Snippet `gtag.js` complet avec `G-AB12CD34EF` :

```html
<script async src="https://www.googletagmanager.com/gtag/js?id=G-AB12CD34EF"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-AB12CD34EF', {
    debug_mode: true
  });
</script>
```

Evenement `newsletter_signup` :

```js
gtag('event', 'newsletter_signup', {
  method: 'popup',
  page_url: window.location.href
});
```

3 evenements recommandes pour ce site e-commerce :
- `view_item` pour mesurer l'interet reel sur les fiches produit.
- `add_to_cart` pour identifier les produits qui convertissent vers le panier.
- `purchase` pour mesurer le revenu, les coupons, le shipping et la performance finale.

DebugView :
- activer `debug_mode: true` dans `gtag('config', ...)`
- ouvrir `Admin > DebugView` dans GA4
- dans le projet, le debug GA4 est deja active en developpement via `src/components/analytics/AnalyticsScripts.tsx`

Implementation projet :
- `src/components/analytics/AnalyticsScripts.tsx`
- `src/components/home/NewsletterSignup.tsx`
- `src/lib/analytics-client.ts`

## Exercice 2 - GTM et formulaire quote_request

Le projet pousse deja l'evenement `quote_request` depuis la page contact.

Configuration GTM :
1. Creer un tag `GA4 Event`.
2. Choisir votre `Measurement ID`.
3. Mettre `Event Name = quote_request`.
4. Ajouter les variables DLV :
   - `form_type`
   - `product_category`
   - `estimated_value`
5. Creer un trigger `Custom Event` avec `Event name = quote_request`.
6. Associer le trigger au tag.

Verification avant publication :
- utiliser `Preview` dans GTM
- verifier aussi le `dataLayer` sur `/analytics/lab`

Conversion GA4 :
- `Admin > Events`
- marquer `quote_request` comme conversion

Implementation projet :
- `src/app/contact/page.tsx`
- `src/lib/analytics-client.ts`
- route de test: `/contact`

## Exercice 3 - Funnel e-commerce GA4 avec dataLayer

Exemple `add_to_cart` :

```js
dataLayer.push({ ecommerce: null });
dataLayer.push({
  event: 'add_to_cart',
  ecommerce: {
    currency: 'MAD',
    value: 3500,
    items: [{
      item_id: 'SKU-7712',
      item_name: 'Tapis Berbere Azilal',
      item_category: 'Artisanat marocain',
      item_brand: 'Maison Artisanale',
      price: 3500,
      quantity: 1
    }]
  }
});
```

Exemple `begin_checkout` :

```js
dataLayer.push({ ecommerce: null });
dataLayer.push({
  event: 'begin_checkout',
  ecommerce: {
    currency: 'MAD',
    value: 3950,
    items: [
      {
        item_id: 'SKU-7712',
        item_name: 'Tapis Berbere Azilal',
        item_category: 'Artisanat marocain',
        item_brand: 'Maison Artisanale',
        price: 3500,
        quantity: 1
      },
      {
        item_id: 'SKU-3301',
        item_name: 'Coussin Kilim',
        item_category: 'Artisanat marocain',
        item_brand: 'Maison Artisanale',
        price: 450,
        quantity: 1
      }
    ]
  }
});
```

Exemple `purchase` :

```js
dataLayer.push({ ecommerce: null });
dataLayer.push({
  event: 'purchase',
  ecommerce: {
    transaction_id: 'TXN-20260413-042',
    value: 4150,
    shipping: 200,
    tax: 830,
    currency: 'MAD',
    coupon: 'ARTISAN20',
    items: [
      { item_id: 'SKU-7712', item_name: 'Tapis Berbere Azilal', price: 3500, quantity: 1 },
      { item_id: 'SKU-3301', item_name: 'Coussin Kilim', price: 450, quantity: 1 }
    ]
  }
});
```

Pourquoi `ecommerce: null` est essentiel :
- pour vider les donnees e-commerce precedentes
- pour eviter qu'un `purchase` reutilise des champs restes en memoire depuis `add_to_cart`
- pour garder un payload GTM propre et predictible

Implementation projet :
- `src/lib/analytics-client.ts`
- `src/components/analytics/AnalyticsLab.tsx`
- route de test: `/analytics/lab`

## Exercice 4 - Server-side vs client-side tracking

Probleme Safari / ITP :
- Safari limite la duree de vie de nombreux cookies et coupe une partie du tracking client-side
- les ad blockers et restrictions navigateur filtrent aussi des appels vers des domaines tiers
- resultat: une partie du trafic et des conversions n'arrive jamais dans GA4

Pourquoi le server-side aide :
- le navigateur envoie les evenements vers votre domaine first-party
- votre serveur peut filtrer, enrichir puis forwarder vers GA4
- cela reduit l'impact de l'ITP et des bloqueurs bases sur les endpoints tiers

Schema simple :

```text
Utilisateur -> navigateur -> /api/analytics (first-party)
                        -> pipeline interne
                        -> ClickHouse (optionnel)
                        -> GA4 Measurement Protocol (optionnel)
```

3 cas ou le server-side est indispensable :
- tracking business critique avec perte Safari / ad blockers
- besoin de scrubber ou enrichir les donnees avant envoi a des tiers
- pipeline data warehouse / BI proprietaire

2 cas ou le client-side suffit :
- prototype ou petit site marketing
- instrumentation simple sans contraintes fortes de gouvernance data

Implementation projet :
- `src/app/api/analytics/route.ts`
- `src/lib/analytics.ts`

## Exercice 5 - Privacy-first analytics

Sans banniere de consentement pour France + Maroc, la recommandation la plus prudente est :
- `Plausible` pour des stats simples, sans cookies et avec un script tres leger

Snippet Plausible pour `artisanat-maroc.com` :

```html
<script
  defer
  data-domain="artisanat-maroc.com"
  src="https://plausible.io/js/script.js"></script>
```

Si l'entreprise a besoin de heatmaps, session recordings et d'un vrai e-commerce tracking :
- `Plausible` ne suffit pas
- proposer `Matomo` self-hosted pour garder plus de controle et plus de fonctionnalites

Implementation projet :
- `src/components/analytics/AnalyticsScripts.tsx`

## Exercice 6 - A/B testing produit 70/30

Le projet inclut maintenant un test edge-side 70/30 sur les fiches produit.

Logique :
- cookie de persistance: `ab-test-product-layout`
- 70% des utilisateurs vont vers la variante `a`
- 30% vont vers la variante `b`
- rewrite edge vers `/products-experiment/variant/[variant]/[id]`

Mesure :

```js
gtag('event', 'ab_test_view', {
  test_name: 'product_layout_7030',
  variant: 'a'
});
```

La meme variante est conservee via cookie, ce qui garantit la coherence d'experience.

Implementation projet :
- `src/proxy.ts`
- `src/lib/experiments.ts`
- `src/app/products-experiment/variant/[variant]/[id]/page.tsx`
- route de test: `/products-experiment/1`

## Exercice 7 - Pipeline analytics custom

Choix recommande dans ce projet :
- `ClickHouse` pour un pipeline temps reel, peu couteux et tres rapide pour les requetes analytiques

Architecture :

```text
Collecte client -> /api/analytics -> stockage memoire local
                                 -> ClickHouse (optionnel)
                                 -> GA4 MP (optionnel)
                                 -> dashboard interne /analytics
```

Schema SQL ClickHouse :
- fichier fourni: `CLICKHOUSE_ANALYTICS.sql`

Requete top 10 pages vues hier :

```sql
SELECT
  path,
  count() AS views
FROM analytics_events
WHERE event_name = 'page_view'
  AND toDate(timestamp) = yesterday()
GROUP BY path
ORDER BY views DESC
LIMIT 10;
```

Implementation projet :
- `CLICKHOUSE_ANALYTICS.sql`
- `src/lib/analytics.ts`
- `src/app/api/analytics/route.ts`
- route de visualisation: `/analytics`

## Routes utiles pour tester

- `/analytics`
- `/analytics/lab`
- `/contact`
- `/products-experiment/1`
- `/home/a`
- `/home/b`
