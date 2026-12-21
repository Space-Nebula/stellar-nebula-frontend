import { lazy, Suspense } from 'react'
import { SkeletonMarketplace } from '../components/Loading'

const DEXInterface = lazy(() =>
  import('../components/Marketplace/DEXInterface').then((m) => ({ default: m.DEXInterface }))
)

function Marketplace() {
  return (
    <div className="marketplace-view">
      <section className="page-panel">
        <p className="eyebrow">Marketplace</p>
        <h1>Trade modules and mission supplies.</h1>
        <p className="page-copy">
          Browse ship upgrades, exploration contracts, and rare inventory from allied stations. Swap
          harvested resources directly on the Stellar network below.
        </p>
      </section>

      <section className="page-panel" aria-label="Stellar exchange">
        <Suspense fallback={<SkeletonMarketplace />}>
          <DEXInterface />
        </Suspense>
      </section>
    </div>
  )
}

export default Marketplace
