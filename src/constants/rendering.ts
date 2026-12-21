/**
 * Three.js / rendering constants: particle budgets, quality levels, camera defaults.
 */

/** Particle budget per graphics quality level */
export const PARTICLE_COUNT_LOW = 3_000
export const PARTICLE_COUNT_MEDIUM = 5_000
export const PARTICLE_COUNT_HIGH = 10_000
export const DEFAULT_PARTICLE_COUNT = PARTICLE_COUNT_MEDIUM

/** Lower bound for the procedural nebula particle count */
export const MIN_PARTICLE_COUNT = 5_000

/** Upper bound for the procedural nebula particle count */
export const MAX_PARTICLE_COUNT = 50_000

/** Default perspective camera field of view (degrees) */
export const CAMERA_DEFAULT_FOV = 60

/** Default camera near / far clip planes */
export const CAMERA_NEAR = 0.1
export const CAMERA_FAR = 1_000

/** Cap for `devicePixelRatio` so high-DPI screens do not blow the fill-rate budget */
export const MAX_PIXEL_RATIO = 2
