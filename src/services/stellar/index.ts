export { fetchGasPriceSnapshot, startGasPriceMonitor } from './gasMonitor'
export type { GasFeeStats, GasMonitorOptions, GasPriceSnapshot } from './gasMonitor'
export {
  estimateGas,
  estimateSorobanGas,
  getFeeWarningForDisplay,
  formatGasEstimate,
} from './gasEstimation'
export type {
  TransactionType,
  GasEstimateOptions,
  GasEstimateResult,
  SorobanResourceEstimate,
  FeeWarning,
} from './gasEstimation'
export {
  fetchHorizonFeeStats,
  getCurrentBaseFee,
  clearFeeCache,
  extractBaseFeeFromStats,
  FEE_CACHE_TTL_MS,
} from './fee-service'
export type { HorizonFeeStatsResponse, CachedFeeData } from './fee-service'
export {
  submitStellarTransaction,
  executeWithFriendlyError,
  StellarTransactionExecutionError,
  TransactionQueue,
  globalTransactionQueue,
  isTransactionLocked,
  acquireTransactionLock,
  releaseTransactionLock,
} from './transaction'
export type {
  SubmitTransactionOptions,
  TransactionSubmissionResult,
  QueuedTransaction,
} from './transaction'
export { fetchAccountBalances, fetchUserAssetBalance } from './asset-balance'
export {
  HorizonCacheClient,
  horizonClient,
  BALANCE_CACHE_TTL_MS,
  TX_HISTORY_CACHE_TTL_MS,
} from './horizon-client'
export type { HorizonFetchOptions, HorizonCacheMetrics } from './horizon-client'

/**
 * Dynamic loaders for code-splitting Stellar SDK and service modules so they
 * are only fetched when wallet or transaction features are actually invoked.
 */
export const loadStellarSdk = () => import('@stellar/stellar-sdk')
export const loadGasMonitorService = () => import('./gasMonitor')
export const loadGasEstimationService = () => import('./gasEstimation')
export const loadFeeService = () => import('./fee-service')
export const loadStellarTransactionService = () => import('./transaction')
export const loadAssetBalanceService = () => import('./asset-balance')
