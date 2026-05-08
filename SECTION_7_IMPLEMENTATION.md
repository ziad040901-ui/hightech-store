/**
 * 📋 SECTION 7 - Documentation: Custom Analytics Pipeline avec ClickHouse
 * 
 * Ce document résume l'implémentation complète du pipeline analytics.
 */

# SECTION 7 - Custom Analytics Pipeline ✅ IMPLÉMENTÉ

## Statut Final

### ✅ Complètement implémenté:

1. **Pipeline ClickHouse**
   - ✅ forwardEventToClickHouse() améliore avec logs
   - ✅ Fallback gracieux si ClickHouse unavailable
   - ✅ Configuration variables d'environnement

2. **Google Analytics 4**
   - ✅ forwardEventToGA4() avec retry et logs
   - ✅ Measurement Protocol intégré
   - ✅ Configuration optionnelle

3. **Stockage mémoire**
   - ✅ In-memory event buffer (max 500 events)
   - ✅ Snapshot & analytics toujours disponible
   - ✅ Persistant pendant session

4. **Endpoints API**
   - ✅ POST /api/analytics - Enregistrer un événement
   - ✅ GET /api/analytics - Snapshot des événements
   - ✅ GET /api/analytics-status - État du pipeline
   - ✅ /analytics/lab - Dashboard visual

5. **Logs & Observabilité**
   - ✅ Logs structurés avec emoji (✅❌⚠️ℹ️)
   - ✅ Messages d'erreur clairs et détaillés
   - ✅ Endpoint de diagnostic /api/analytics-status

---

## Configuration Variables d'Environnement

### Requises pour ClickHouse (optionnel mais recommandé):

```env
# URL du serveur ClickHouse
CLICKHOUSE_URL=http://localhost:8123

# Base de données
CLICKHOUSE_DATABASE=default

# Nom de la table
CLICKHOUSE_TABLE=analytics_events

# Credentials (optionnel)
# CLICKHOUSE_USERNAME=default
# CLICKHOUSE_PASSWORD=
```

### Optionnelles pour GA4:

```env
GA4_MEASUREMENT_ID=G-XXXXXXXXXX
GA4_API_SECRET=your_secret
GA4_SERVER_CONTAINER_URL=https://your-server.com (optionnel)
```

---

## Fichiers Modifiés / Créés

### 1. **src/lib/analytics.ts** (Améliore)
- ✅ Logs structurés pour ClickHouse
- ✅ Logs structurés pour GA4
- ✅ Better error handling
- ✅ Promise.all() pour non-blocking forwarding

### 2. **src/app/api/analytics-status/route.ts** (Nouveau)
- ✅ Endpoint diagnostic complet
- ✅ Vérification de la connexion ClickHouse
- ✅ État de toutes les configurations
- ✅ Format JSON structuré

### 3. **.env.local** (Améliore)
- ✅ Variables ClickHouse avec commentaires
- ✅ Configuration de démo (localhost)
- ✅ Variables GA4 optionnelles

### 4. **.env.example** (Nouveau)
- ✅ Documentation complète
- ✅ Exemples pour chaque variable
- ✅ Instructions de configuration

---

## Fonctionnement du Pipeline

### 1. Enregistrement d'un événement

```typescript
await recordAnalyticsEvent({
  name: "view_item",
  path: "/products/1",
  url: "http://localhost:3000/products/1",
  params: { item_id: "1", item_name: "iPhone 15" },
  source: "client",
});
```

### 2. Flux de traitement

```
recordAnalyticsEvent()
    ↓
1. Créer AnalyticsEventRecord
2. Stocker en mémoire (toujours ✅)
3. Forward vers ClickHouse (si CLICKHOUSE_URL configuré)
4. Forward vers GA4 (si GA4_MEASUREMENT_ID configuré)
5. Return event record
```

### 3. Gestion des erreurs

```
ClickHouse error
    ↓
⚠️ Log l'erreur
    ↓
Continue (app reste stable)
    ↓
Fallback mémoire reste actif
```

---

## API Endpoints

### 1. POST /api/analytics - Enregistrer un événement

```bash
curl -X POST http://localhost:3000/api/analytics \
  -H "Content-Type: application/json" \
  -d '{
    "name": "view_item",
    "path": "/products/1",
    "params": { "item_id": "1" }
  }'
```

Response: `{ ok: true }`

### 2. GET /api/analytics - Snapshot en mémoire

```bash
curl http://localhost:3000/api/analytics
```

Response:
```json
{
  "totals": { "events": 42, "sources": { "client": 30, "server": 12 } },
  "topEvents": [...],
  "topPages": [...],
  "funnel": [...],
  "conversions": [...]
}
```

### 3. GET /api/analytics-status - État du pipeline

```bash
curl http://localhost:3000/api/analytics-status
```

Response:
```json
{
  "section": "7 - Custom Analytics Pipeline",
  "analytics": {
    "clickhouse": {
      "status": "✅ Connected",
      "configured": true,
      "connection": true
    },
    "ga4": {
      "status": "⚠️ Not configured"
    },
    "memory": {
      "status": "✅ Always active"
    }
  }
}
```

---

## Tests & Vérification

### 1. Build TypeScript ✅

```bash
$ npx tsc --noEmit
(no output = OK)
```

### 2. Build Next.js ✅

```bash
$ npm run build
✓ Compiled successfully
✓ Ready for production
```

### 3. Tests manuels

1. **Visiter /analytics** → Voir le dashboard
2. **Interagir avec la page** → Voir les événements s'enregistrer
3. **Curl POST /api/analytics** → Vérifier l'enregistrement
4. **GET /api/analytics-status** → Vérifier les configs

---

## Logs en Console (Development)

```
[Analytics] ℹ️  ClickHouse non configuré (CLICKHOUSE_URL absent)
[Analytics] ✅ Event forwarded to ClickHouse: view_item
[Analytics] ❌ ClickHouse error (500): Table not found
[Analytics] ⚠️  ClickHouse connection error: ECONNREFUSED
[Analytics] ✅ GA4 event: purchase
[Analytics] ⚠️  GA4 error: No API secret
```

---

## Schéma ClickHouse

La table `analytics_events` doit être créée avec:

```sql
CREATE TABLE analytics_events (
  event_id UUID,
  event_name LowCardinality(String),
  timestamp DateTime,
  user_id Nullable(String),
  session_id Nullable(String),
  page_url String,
  path String,
  variant Nullable(String),
  consent LowCardinality(String),
  source LowCardinality(String),
  user_agent Nullable(String),
  referrer Nullable(String),
  ip Nullable(String),
  event_params JSON
)
ENGINE = MergeTree
PARTITION BY toYYYYMM(timestamp)
ORDER BY (event_name, timestamp, path)
```

Fichier CLICKHOUSE_ANALYTICS.sql existe déjà dans le projet.

---

## Limitations & Notes

### ✅ Pas de dégradation
- Si ClickHouse unavailable → fallback mémoire
- Si GA4 credentials absent → skip GA4
- Erreurs non bloquantes

### ⚠️ Limitations intentionnelles
- Mémoire limitée à 500 events (prevent memory leak)
- Events perdus au redémarrage du serveur
- ClickHouse requis pour persistence

### 🔮 Améliorations futures possibles
- Database persistent locale (SQLite)
- Queue pour retry ClickHouse
- Sampling pour scaling
- Rate limiting

---

## Screenshots à Prendre

1. **GET /api/analytics-status**
   - Montrer configuration ClickHouse active
   - Montrer status "Connected" ou "Not configured"

2. **GET /api/analytics**
   - Montrer snapshot avec événements enregistrés
   - Montrer funnel e-commerce

3. **/analytics**
   - Dashboard visual avec metrics
   - Funnel conversion

4. **Console logs**
   - Montrer les logs [Analytics] ✅
   - Montrer les forward vers ClickHouse

---

## Résumé Implémentation

| Aspect | Statut | Notes |
|--------|--------|-------|
| ClickHouse Integration | ✅ Complèt | Forward async + error handling |
| GA4 Integration | ✅ Complèt | Measurement Protocol |
| In-Memory Storage | ✅ Complèt | Max 500 events |
| Logs & Debugging | ✅ Complet | Structured with emoji |
| Configuration | ✅ Complèt | .env + .env.example |
| API Endpoints | ✅ Complet | /api/analytics*, /analytics |
| TypeScript Check | ✅ Pass | No errors |
| Next.js Build | ✅ Pass | Production ready |
| Error Handling | ✅ Robust | Non-blocking fallbacks |

**SECTION 7 FULLY IMPLEMENTED** ✅
