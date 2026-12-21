import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  BALANCE_CACHE_TTL_MS,
  HorizonCacheClient,
  TX_HISTORY_CACHE_TTL_MS,
} from '@/services/stellar/horizon-client'
import {
  clearNebulaSeedCache,
  fetchNebulaSeed,
  getNebulaSeedCacheMetrics,
} from '@/services/nebula/seed-fetcher'
import * as assetBalance from '@/services/stellar/asset-balance'
import * as txHistory from '@/services/history/transactions'

describe('Horizon & Nebula In-Memory Caching', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    clearNebulaSeedCache()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('caches account balances for 30 seconds and invalidates after TTL', async () => {
    const spy = vi
      .spyOn(assetBalance, 'fetchAccountBalances')
      .mockResolvedValue({ XLM: 100, DUST: 25 })

    const client = new HorizonCacheClient()

    const first = await client.fetchAccountBalances('GABC123')
    const second = await client.fetchAccountBalances('GABC123')
    expect(first).toEqual({ XLM: 100, DUST: 25 })
    expect(second).toEqual({ XLM: 100, DUST: 25 })
    expect(spy).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(BALANCE_CACHE_TTL_MS + 1)
    await client.fetchAccountBalances('GABC123')
    expect(spy).toHaveBeenCalledTimes(2)
  })

  it('caches transaction history for 60 seconds and supports forceRefresh', async () => {
    const mockPage = { transactions: [], nextCursor: null, hasMore: false }
    const spy = vi.spyOn(txHistory, 'getTransactionHistory').mockResolvedValue(mockPage)

    const client = new HorizonCacheClient()
    await client.fetchTransactionHistory('GABC123', { limit: 10 })
    await client.fetchTransactionHistory('GABC123', { limit: 10 })
    expect(spy).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(TX_HISTORY_CACHE_TTL_MS - 1000)
    await client.fetchTransactionHistory('GABC123', { limit: 10 })
    expect(spy).toHaveBeenCalledTimes(1)

    await client.fetchTransactionHistory('GABC123', { limit: 10 }, { forceRefresh: true })
    expect(spy).toHaveBeenCalledTimes(2)
  })

  it('invalidates account entries and tracks hit/miss metrics', async () => {
    const spy = vi.spyOn(assetBalance, 'fetchAccountBalances').mockResolvedValue({ XLM: 50 })
    const client = new HorizonCacheClient()

    await client.fetchAccountBalances('GXYZ')
    await client.fetchAccountBalances('GXYZ')
    expect(client.getCacheMetrics().hits).toBe(1)
    expect(client.getCacheMetrics().misses).toBe(1)

    client.invalidateAccount('GXYZ')
    await client.fetchAccountBalances('GXYZ')
    expect(spy).toHaveBeenCalledTimes(2)
  })

  it('caches deterministic nebula seed data permanently in memory', async () => {
    const fetcher = vi.fn(async (sectorId: string) => ({
      sectorId,
      seed: 'nebula-deadbeef',
      density: 0.75,
      anomalyCount: 5,
      generatedAt: Date.now(),
    }))

    const first = await fetchNebulaSeed('sector-01', fetcher)
    vi.advanceTimersByTime(1000 * 60 * 60 * 24)
    const second = await fetchNebulaSeed('sector-01', fetcher)

    expect(first).toEqual(second)
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(getNebulaSeedCacheMetrics().hits).toBe(1)
  })
})
