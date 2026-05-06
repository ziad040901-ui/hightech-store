/**
 * 📋 API pour tester SECTION 6.7 - Cache Status
 * 
 * Endpoints de démo pour vérifier l'état du cache
 * Utilise les fonctions de cache-redis.ts
 */

import { getCacheManager } from "@/lib/cache-redis";
import { runtimeCacheMode } from "@/lib/runtime-cache";
import { NextResponse } from "next/server";

export async function GET() {
  const cacheManager = getCacheManager();
  const status = cacheManager.getStatus();

  return NextResponse.json(
    {
      section: "6.7 - HTTP Caching / Redis / SWR",
      runtimeCacheMode,
      cacheStatus: {
        redisActive: status.redisActive,
        memorySize: status.memorySize,
        timestamp: new Date().toISOString(),
      },
      details: {
        description:
          "Cache hybride avec fallback mémoire. Vérifiez les logs du serveur pour les hits/miss.",
        redisUrl: process.env.UPSTASH_REDIS_REST_URL
          ? "✅ Configuré"
          : "❌ Non configuré",
        cacheMethod: runtimeCacheMode === "redis-upstash" ? "Redis" : "Mémoire",
      },
    },
    {
      headers: {
        "Cache-Control": "public, max-age=10",
      },
    }
  );
}
