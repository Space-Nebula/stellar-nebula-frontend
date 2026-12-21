import { SimpleCache, type CacheStats } from '@/utils/cache'
import { fetchAccountBalances as fetchRawAccountBalances } from './asset-balance'
import {
  getTransactionHistory,
  type PaginatedTransactions,
  type TransactionHistoryOptions,
} from '@/services/history/transactions'
import type { StellarNetworkConfig } from '@/config/stellar'

/** Account balance responses are cached in memory for 30 seconds. */
export const BALANCE_CACHE_TTL_MS = 30_000

/** Transaction history responses are cached in memory for 60 seconds. */
export const TX_HISTORY_CACHE_TTL_MS = 60_000

export interface HorizonFetchOptions {
  forceRefresh?: boolean
}

export interface HorizonCacheMetrics extends CacheStats {
  hitRate: number
}

/**
 * In-memory caching layer for Stellar Horizon API requests.
 *
 * Stores account balances (30s TTL) and transaction history (60s TTL) in
 * memory, deduplicates concurrent requests, and supports targeted invalidation
 * after user actions (scans, ship upgrades, or manual refresh).
 */
export class HorizonCacheClient {
  private readonly cache = new SimpleCache<unknown>({ ttlMs: BALANCE_CACHE_TTL_MS })
  private readonly inflight = new Map<string, Promise<unknown>>()

  private balanceKey(accountId: string): string {
    return `horizon:balance:${accountId}`
  }

  private historyKey(accountId: string, options: TransactionHistoryOptions = {}): string {
    const { limit = 20, cursor = '', order = 'desc' } = options
    return `horizon:tx:${accountId}:${limit}:${cursor}:${order}`
  }

  async fetchAccountBalances(
    accountId: string,
    options: HorizonFetchOptions = {}
  ): Promise<Record<string, number>> {
    if (!accountId) return {}

    const key = this.balanceKey(accountId)
    if (options.forceRefresh) {
      this.cache.delete(key)
    } else {
      const cached = this.cache.get(key) as Record<string, number> | null
      if (cached !== null) return cached
    }

    const pending = this.inflight.get(key) as Promise<Record<string, number>> | undefined
    if (pending) return pending

    const request = fetchRawAccountBalances(accountId)
      .then((balances) => {
        this.cache.set(key, balances, BALANCE_CACHE_TTL_MS)
        return balances
      })
      .finally(() => {
        this.inflight.delete(key)
      })

    this.inflight.set(key, request)
    return request
  }

  async fetchTransactionHistory(
    accountId: string,
    historyOptions: TransactionHistoryOptions = {},
    fetchOptions: HorizonFetchOptions = {},
    config?: StellarNetworkConfig
  ): Promise<PaginatedTransactions> {
    const key = this.historyKey(accountId, historyOptions)
    if (fetchOptions.forceRefresh) {
      this.cache.delete(key)
    } else {
      const cached = this.cache.get(key) as PaginatedTransactions | null
      if (cached !== null) return cached
    }

    const pending = this.inflight.get(key) as Promise<PaginatedTransactions> | undefined
    if (pending) return pending

    const request = getTransactionHistory(accountId, historyOptions, config)
      .then((page) => {
        this.cache.set(key, page, TX_HISTORY_CACHE_TTL_MS)
        return page
      })
      .finally(() => {
        this.inflight.delete(key)
      })

    this.inflight.set(key, request)
    return request
  }

  /** Invalidate all cached Horizon entries for a specific Stellar account. */
  invalidateAccount(accountId: string): void {
    this.cache.delete(this.balanceKey(accountId))
    this.cache.invalidateByPrefix(`horizon:tx:${accountId}:`)
  }

  /** Clear the entire in-memory Horizon cache and reset hit/miss counters. */
  clearCache(): void {
    this.cache.clear()
    this.inflight.clear()
  }

  /** Return hit/miss/key metrics for monitoring cache effectiveness. */
  getCacheMetrics(): HorizonCacheMetrics {
    return this.cache.getMetrics()
  }
}

export const horizonClient = new HorizonCacheClient()
