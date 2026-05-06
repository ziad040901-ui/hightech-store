/**
 * 📋 SECTION 6.7 - Caching HTTP / Redis / SWR
 * 
 * Système de cache hybride pour les produits :
 * 1. Vérifier le cache mémoire (très rapide)
 * 2. Si manqué, vérifier Redis/Upstash (si disponible)
 * 3. Si manqué aussi, charger de la source + cacheur les deux
 * 
 * - Si UPSTASH_REDIS_REST_URL et UPSTASH_REDIS_REST_TOKEN sont définis -> Redis
 * - Sinon -> Fallback mémoire (next/cache gère aussi le reste)
 */

type CacheEnvelope<T> = {
  value: T;
  expiresAt: number;
};

// Cache mémoire en-process (rapide, mais perdu au redémarrage)
const memoryCache = new Map<string, CacheEnvelope<unknown>>();

// Configuration Redis (Upstash)
const upstashUrl = process.env.UPSTASH_REDIS_REST_URL;
const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;

/**
 * Mode de cache actif
 * Affiche : "redis-upstash" ou "memory-fallback"
 */
export const runtimeCacheMode = upstashUrl && upstashToken ? "redis-upstash" : "memory-fallback";

console.log(`[Cache] Mode: ${runtimeCacheMode}`);

/**
 * Vérifier si une entrée en cache est valide (pas expirée)
 */
function isCacheHit<T>(entry: CacheEnvelope<T> | undefined): entry is CacheEnvelope<T> {
  return Boolean(entry && entry.expiresAt > Date.now());
}

/**
 * Lire une clé du Redis Upstash
 * Utilisé comme fallback du cache mémoire
 */
async function readRedisJson<T>(key: string): Promise<T | null> {
  if (!upstashUrl || !upstashToken) {
    return null;
  }

  try {
    const response = await fetch(upstashUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${upstashToken}`,
        "Content-Type": "application/json",
      },
      // Utiliser la commande Redis GET
      body: JSON.stringify(["GET", key]),
      cache: "no-store",
    });

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as { result?: string | null };
    return payload.result ? (JSON.parse(payload.result) as T) : null;
  } catch (error) {
    console.warn(`[Cache] Redis read error for ${key}:`, error);
    return null;
  }
}

/**
 * Écrire une clé au Redis Upstash
 * Utilisé après avoir chargé de la source
 */
async function writeRedisJson<T>(key: string, value: T, ttlSeconds: number) {
  if (!upstashUrl || !upstashToken) {
    return;
  }

  try {
    await fetch(upstashUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${upstashToken}`,
        "Content-Type": "application/json",
      },
      // Utiliser la commande Redis SET avec expiration (EX)
      body: JSON.stringify(["SET", key, JSON.stringify(value), "EX", ttlSeconds]),
      cache: "no-store",
    });
  } catch (error) {
    console.warn(`[Cache] Redis write error for ${key}:`, error);
    // Silencieux: next/cache continue de fonctionner même si Redis n'est pas accessible
  }
}

/**
 * 📋 SECTION 6.7 - Cache Manager
 * 
 * Stratégie multi-couche :
 * 1. Mémoire (le plus rapide, ms)
 * 2. Redis (rapide si disponible, 10-100ms)
 * 3. Source de données (lent, 100-1000ms+)
 * 
 * @param key Clé de cache unique
 * @param ttlSeconds Durée de vie en secondes
 * @param loader Fonction async qui charge la donnée
 * @returns La donnée en cache ou fraîchement chargée
 */
export async function getOrSetRuntimeCache<T>(
  key: string,
  ttlSeconds: number,
  loader: () => T | Promise<T>
): Promise<T> {
  // 1️⃣ Vérifier le cache mémoire (très rapide)
  const memoryEntry = memoryCache.get(key) as CacheEnvelope<T> | undefined;
  if (isCacheHit(memoryEntry)) {
    console.log(`[Cache] Memory hit for ${key}`);
    return memoryEntry.value;
  }

  // 2️⃣ Vérifier Redis si disponible
  const redisValue = await readRedisJson<T>(key);
  if (redisValue) {
    console.log(`[Cache] Redis hit for ${key}`);
    // Remplir la mémoire avec la donnée de Redis
    memoryCache.set(key, {
      value: redisValue,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
    return redisValue;
  }

  // 3️⃣ Cache miss - charger de la source
  console.log(`[Cache] Cache miss for ${key} - loading from source`);
  const value = await loader();

  // Sauvegarder dans la mémoire
  memoryCache.set(key, {
    value,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });

  // Sauvegarder dans Redis (en arrière-plan)
  await writeRedisJson(key, value, ttlSeconds);

  return value;
}

/**
 * Effacer une clé du cache
 */
export async function invalidateRuntimeCacheKey(key: string): Promise<void> {
  memoryCache.delete(key);
  // Optionnellement: supprimer aussi de Redis
  // await deleteRedisJson(key);
}
