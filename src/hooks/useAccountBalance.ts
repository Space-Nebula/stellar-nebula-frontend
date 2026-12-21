import { useCallback, useEffect, useState } from 'react'
import { horizonClient } from '@/services/stellar/horizon-client'
import { getErrorMessage } from '@/utils/error-messages'

export interface UseAccountBalanceResult {
  balances: Record<string, number>
  isLoading: boolean
  error: string | null
  lastUpdated: number | null
  refresh: () => Promise<void>
  invalidate: () => void
}

/**
 * Fetches and caches Stellar account balances in memory for 30 seconds via
 * `horizonClient`, with manual refresh and cache invalidation controls.
 */
export function useAccountBalance(accountId: string | null | undefined): UseAccountBalanceResult {
  const [balances, setBalances] = useState<Record<string, number>>({})
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<number | null>(null)

  const loadBalances = useCallback(
    async (forceRefresh = false) => {
      if (!accountId) {
        setBalances({})
        return
      }

      setIsLoading(true)
      setError(null)
      try {
        const result = await horizonClient.fetchAccountBalances(accountId, { forceRefresh })
        setBalances(result)
        setLastUpdated(Date.now())
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load account balances'))
      } finally {
        setIsLoading(false)
      }
    },
    [accountId]
  )

  useEffect(() => {
    void loadBalances(false)
  }, [loadBalances])

  const refresh = useCallback(async () => {
    await loadBalances(true)
  }, [loadBalances])

  const invalidate = useCallback(() => {
    if (accountId) {
      horizonClient.invalidateAccount(accountId)
    }
  }, [accountId])

  return {
    balances,
    isLoading,
    error,
    lastUpdated,
    refresh,
    invalidate,
  }
}
