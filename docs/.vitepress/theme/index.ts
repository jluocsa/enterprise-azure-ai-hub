import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import { h } from 'vue'
import LicenseNote from './components/LicenseNote.vue'
import AgentEvalBuilder from './components/AgentEvalBuilder.vue'
import ApimPolicyBuilder from './components/ApimPolicyBuilder.vue'
import BcpResidencyAdvisor from './components/BcpResidencyAdvisor.vue'
import CatalogExplorer from './components/CatalogExplorer.vue'
import DataStrategyAdvisor from './components/DataStrategyAdvisor.vue'
import HubHome from './components/HubHome.vue'
import IndustrializationFactoryDiagram from './components/IndustrializationFactoryDiagram.vue'
import IntakeScorecard from './components/IntakeScorecard.vue'
import IntroVideoShowcase from './components/IntroVideoShowcase.vue'
import PageBrief from './components/PageBrief.vue'
import PlaybookMeta from './components/PlaybookMeta.vue'
import PtuCalculator from './components/PtuCalculator.vue'
import StudioSuite from './components/StudioSuite.vue'
import UnifiedTopologyDiagram from './components/UnifiedTopologyDiagram.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  Layout: () => h(DefaultTheme.Layout, null, { 'doc-after': () => h(LicenseNote) }),
  enhanceApp({ app, router }) {
    app.component('AgentEvalBuilder', AgentEvalBuilder)
    app.component('ApimPolicyBuilder', ApimPolicyBuilder)
    app.component('BcpResidencyAdvisor', BcpResidencyAdvisor)
    app.component('CatalogExplorer', CatalogExplorer)
    app.component('DataStrategyAdvisor', DataStrategyAdvisor)
    app.component('HubHome', HubHome)
    app.component('IndustrializationFactoryDiagram', IndustrializationFactoryDiagram)
    app.component('IntakeScorecard', IntakeScorecard)
    app.component('IntroVideoShowcase', IntroVideoShowcase)
    app.component('PageBrief', PageBrief)
    app.component('PlaybookMeta', PlaybookMeta)
    app.component('PtuCalculator', PtuCalculator)
    app.component('StudioSuite', StudioSuite)
    app.component('UnifiedTopologyDiagram', UnifiedTopologyDiagram)

    if (typeof window !== 'undefined') {
      let lastTrackedPath = window.location.pathname
      const prevAfterRouteChange = router.onAfterRouteChange
      router.onAfterRouteChange = (to: string) => {
        prevAfterRouteChange?.(to)
        const nextPath = new URL(to, window.location.origin).pathname
        if (nextPath !== lastTrackedPath) {
          lastTrackedPath = nextPath
          const gc = (window as Window & { goatcounter?: { count?: (vars?: Record<string, unknown>) => void } })
            .goatcounter
          gc?.count?.({ path: nextPath })
        }
      }
    }
  },
} satisfies Theme
