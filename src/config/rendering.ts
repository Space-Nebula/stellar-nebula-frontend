import {
  DEFAULT_PARTICLE_COUNT,
  MAX_PIXEL_RATIO,
  PARTICLE_COUNT_HIGH,
  PARTICLE_COUNT_LOW,
  PARTICLE_COUNT_MEDIUM,
} from '@/constants/rendering'
import type { PerformanceTier, QualitySetting } from '@/hooks/useDevicePerformance'

export interface RenderingConfig {
  defaultParticleCount: number
  minUserParticleCount: number
  maxUserParticleCount: number
  particleCountStep: number
  targetFps: number
  fpsDropThreshold: number
  maxPixelRatio: number
  tierBudgets: Record<QualitySetting, number>
}

export const RENDERING_CONFIG: RenderingConfig = {
  defaultParticleCount: DEFAULT_PARTICLE_COUNT,
  minUserParticleCount: 1_000,
  maxUserParticleCount: PARTICLE_COUNT_HIGH,
  particleCountStep: 500,
  targetFps: 60,
  fpsDropThreshold: 50,
  maxPixelRatio: MAX_PIXEL_RATIO,
  tierBudgets: {
    low: PARTICLE_COUNT_LOW,
    medium: PARTICLE_COUNT_MEDIUM,
    high: PARTICLE_COUNT_HIGH,
  },
}

/**
 * Resolve the effective particle count for a given hardware tier and optional
 * user override, clamping within safe rendering bounds.
 */
export function resolveParticleBudget(
  tier: PerformanceTier,
  userParticleCount?: number
): number {
  if (typeof userParticleCount === 'number' && Number.isFinite(userParticleCount)) {
    return Math.max(
      RENDERING_CONFIG.minUserParticleCount,
      Math.min(RENDERING_CONFIG.maxUserParticleCount, Math.round(userParticleCount))
    )
  }

  return RENDERING_CONFIG.tierBudgets[tier] ?? RENDERING_CONFIG.defaultParticleCount
}
