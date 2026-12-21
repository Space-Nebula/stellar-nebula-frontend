import React from 'react'
import { Canvas } from '@react-three/fiber'
import { NebulaParticles } from './NebulaParticles'
import type { QualitySetting } from '@/hooks/useDevicePerformance'
import type { PerformanceMonitor } from '@/utils/performance-monitor'

export interface NebulaViewCanvasProps {
  qualityOverride: QualitySetting
  isMobile: boolean
  monitor: PerformanceMonitor
  onFpsUpdate: (fps: number) => void
}

const NebulaViewCanvas: React.FC<NebulaViewCanvasProps> = ({
  qualityOverride,
  isMobile,
  monitor,
  onFpsUpdate,
}) => {
  return (
    <Canvas
      camera={{ position: [0, 20, 50], fov: 60 }}
      dpr={qualityOverride === 'low' ? 1.0 : [1, 1.5]}
      gl={{ antialias: qualityOverride !== 'low', powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        // Track render loop to monitor FPS
        const originalRender = gl.render.bind(gl)
        gl.render = (s, camera) => {
          monitor.recordFrame()
          onFpsUpdate(monitor.getAverageFps())
          monitor.checkAutoAdjust(qualityOverride)
          originalRender(s, camera)
        }
      }}
    >
      <ambientLight intensity={0.4} />
      <pointLight position={[0, 0, 0]} intensity={1.5} color="#e879f9" />
      <NebulaParticles
        quality={qualityOverride}
        simplifiedShaders={qualityOverride === 'low' || isMobile}
      />
    </Canvas>
  )
}

export default NebulaViewCanvas
