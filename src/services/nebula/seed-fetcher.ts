import { SimpleCache, type CacheStats } from '@/utils/cache'

export interface NebulaSeedData {
  sectorId: string
  seed: string
  density: number
  anomalyCount: number
  generatedAt: number
}

/**
 * Deterministic in-memory cache for nebula seed data.
 *
 * Because nebula seeds are deterministically derived from Stellar ledger
 * hashes, entries are cached permanently in memory without expiration.
 */
const nebulaSeedCache = new SimpleCache<NebulaSeedData>({
  ttlMs: Number.POSITIVE_INFINITY,
  maxEntries: 500,
})

function deriveDeterministicSeed(sectorId: string): NebulaSeedData {
  let hash = 2166136261
  for (let i = 0; i < sectorId.length; i++) {
    hash ^= sectorId.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  const normalized = (hash >>> 0) / 0xffffffff
  return {
    sectorId,
    seed: `nebula-${(hash >>> 0).toString(16).padStart(8, '0')}`,
    density: Number((0.4 + normalized * 0.6).toFixed(3)),
    anomalyCount: 3 + ((hash >>> 0) % 6),
    generatedAt: Date.now(),
  }
}

/**
 * Fetch nebula seed data for a sector, returning the permanently cached
 * deterministic result on subsequent calls.
 */
export async function fetchNebulaSeed(
  sectorId: string,
  fetcher?: (sectorId: string) => Promise<NebulaSeedData>
): Promise<NebulaSeedData> {
  const cached = nebulaSeedCache.get(sectorId)
  if (cached !== null) {
    return cached
  }

  const data = fetcher ? await fetcher(sectorId) : deriveDeterministicSeed(sectorId)
  nebulaSeedCache.set(sectorId, data, Number.POSITIVE_INFINITY)
  return data
}

export function getNebulaSeedCacheMetrics(): CacheStats & { hitRate: number } {
  return nebulaSeedCache.getMetrics()
}

export function clearNebulaSeedCache(): void {
  nebulaSeedCache.clear()
}
