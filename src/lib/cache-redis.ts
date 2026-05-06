/**
 * 📋 SECTION 6.7 - Caching HTTP / Redis / SWR
 * 
 * Système de cache hybride :
 * - Redis (Upstash) si disponible pour caching distribué
 * - Fallback mémoire en-process pour dev/sans Redis
 * - Automatique, zéro configuration requise
 */

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

/**
 * In-Memory Cache Fallback
 * Utilisé si Redis n'est pas configuré
 */
class InMemoryCache {
  private cache = new Map<string, CacheEntry<unknown>>();
  private cleanupInterval: NodeJS.Timer | null = null;

  constructor() {
    // Nettoyer les entrées expirées toutes les minutes
    if (typeof window === 'undefined') {
      this.cleanupInterval = setInterval(() => {
        this.cleanup();
      }, 60 * 1000);
    }
  }

  private cleanup() {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (entry.expiresAt < now) {
        this.cache.delete(key);
      }
    }
  }

  set<T>(key: string, value: T, ttlSeconds: number): void {
    this.cache.set(key, {
      data: value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  get<T>(key: string): T | null {
    const entry = this.cache.get(key) as CacheEntry<T> | undefined;
    if (!entry) return null;

    if (entry.expiresAt < Date.now()) {
      this.cache.delete(key);
      return null;
    }

    return entry.data;
  }

  delete(key: string): void {
    this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }

  getSize(): number {
    return this.cache.size;
  }
}

/**
 * Redis Cache (Upstash)
 * Utilisé si UPSTASH_REDIS_REST_URL est configuré
 */
class RedisCache {
  private baseUrl: string;
  private token: string;

  constructor(baseUrl: string, token: string) {
    this.baseUrl = baseUrl;
    this.token = token;
  }

  private buildAuthHeader(): Record<string, string> {
    return {
      Authorization: `Bearer ${this.token}`,
      'Content-Type': 'application/json',
    };
  }

  async set<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
    try {
      const url = new URL(this.baseUrl);
      url.pathname = '/set/' + encodeURIComponent(key);

      const response = await fetch(url.toString(), {
        method: 'POST',
        headers: this.buildAuthHeader(),
        body: JSON.stringify(value),
      });

      if (!response.ok) {
        console.warn(`[Cache] Redis SET failed: ${response.status}`);
        return;
      }

      // Configurer l'expiration
      const expireUrl = new URL(this.baseUrl);
      expireUrl.pathname = '/expire/' + encodeURIComponent(key);
      
      await fetch(expireUrl.toString(), {
        method: 'POST',
        headers: this.buildAuthHeader(),
        body: JSON.stringify(ttlSeconds),
      });
    } catch (error) {
      console.warn('[Cache] Redis SET error:', error);
    }
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      const url = new URL(this.baseUrl);
      url.pathname = '/get/' + encodeURIComponent(key);

      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: this.buildAuthHeader(),
      });

      if (!response.ok) {
        if (response.status === 404) return null;
        console.warn(`[Cache] Redis GET failed: ${response.status}`);
        return null;
      }

      const data = await response.json();
      return data as T;
    } catch (error) {
      console.warn('[Cache] Redis GET error:', error);
      return null;
    }
  }

  async delete(key: string): Promise<void> {
    try {
      const url = new URL(this.baseUrl);
      url.pathname = '/del/' + encodeURIComponent(key);

      await fetch(url.toString(), {
        method: 'POST',
        headers: this.buildAuthHeader(),
      });
    } catch (error) {
      console.warn('[Cache] Redis DELETE error:', error);
    }
  }
}

/**
 * Cache Manager - Interface unifiée
 * Détecte automatiquement Redis ou utilise le fallback mémoire
 */
class CacheManager {
  private redis: RedisCache | null = null;
  private memory: InMemoryCache;
  private useRedis: boolean;

  constructor() {
    this.memory = new InMemoryCache();

    // Détection Redis
    const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
    const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

    if (redisUrl && redisToken) {
      this.redis = new RedisCache(redisUrl, redisToken);
      this.useRedis = true;
      console.log('[Cache] 🔴 Redis (Upstash) activé');
    } else {
      this.useRedis = false;
      console.log('[Cache] 💾 Fallback mémoire activé (Redis non configuré)');
    }
  }

  async set<T>(key: string, value: T, ttlSeconds: number = 3600): Promise<void> {
    // Toujours sauvegarder en mémoire pour accès rapide
    this.memory.set(key, value, ttlSeconds);

    // Si Redis disponible, sauvegarder aussi là
    if (this.useRedis && this.redis) {
      await this.redis.set(key, value, ttlSeconds);
    }
  }

  async get<T>(key: string): Promise<T | null> {
    // Essayer la mémoire d'abord (rapide)
    const memoryHit = this.memory.get<T>(key);
    if (memoryHit !== null) {
      return memoryHit;
    }

    // Si Redis disponible, essayer Redis
    if (this.useRedis && this.redis) {
      const redisHit = await this.redis.get<T>(key);
      if (redisHit !== null) {
        // Remplir la mémoire avec la donnée de Redis
        this.memory.set(key, redisHit, 3600);
        return redisHit;
      }
    }

    return null;
  }

  async delete(key: string): Promise<void> {
    this.memory.delete(key);
    if (this.useRedis && this.redis) {
      await this.redis.delete(key);
    }
  }

  clear(): void {
    this.memory.clear();
  }

  getStatus(): {
    redisActive: boolean;
    memorySize: number;
  } {
    return {
      redisActive: this.useRedis,
      memorySize: this.memory.getSize(),
    };
  }
}

// Instance globale unique
let cacheManagerInstance: CacheManager | null = null;

/**
 * Obtenir l'instance du CacheManager
 */
export function getCacheManager(): CacheManager {
  if (!cacheManagerInstance) {
    cacheManagerInstance = new CacheManager();
  }
  return cacheManagerInstance;
}

/**
 * Wrapper pour cacher les résultats de fonctions async
 * Usage:
 *   const result = await cacheAsync(
 *     'my-key',
 *     () => expensiveFetch(),
 *     3600
 *   );
 */
export async function cacheAsync<T>(
  key: string,
  fn: () => Promise<T>,
  ttlSeconds: number = 3600
): Promise<T> {
  const cache = getCacheManager();

  // Essayer le cache d'abord
  const cached = await cache.get<T>(key);
  if (cached !== null) {
    return cached;
  }

  // Calculer et cacher
  const result = await fn();
  await cache.set(key, result, ttlSeconds);

  return result;
}

/**
 * Helper pour invalidater le cache
 */
export async function invalidateCache(patterns: string[]): Promise<void> {
  const cache = getCacheManager();
  for (const pattern of patterns) {
    await cache.delete(pattern);
  }
}
