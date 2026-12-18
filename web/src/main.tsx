import { lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { initializeAnalytics } from './components/metrics/analytics'
import './styles/styles.css'

const LandingPage = lazy(() =>
  import('./pages/LandingPage').then(({ LandingPage }) => ({
    default: LandingPage,
  })),
)
const PrivacyPage = lazy(() =>
  import('./pages/PrivacyPage').then(({ PrivacyPage }) => ({
    default: PrivacyPage,
  })),
)
const TermsPage = lazy(() => import('./pages/TermsPage').then(({ TermsPage }) => ({ default: TermsPage })))
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then(({ NotFoundPage }) => ({
    default: NotFoundPage,
  })),
)
const ChallengePage = lazy(() =>
  import('./pages/ChallengePage').then(({ ChallengePage }) => ({
    default: ChallengePage,
  })),
)
const EventPage = lazy(() =>
  import('./pages/EventPage').then(({ EventPage }) => ({
    default: EventPage,
  })),
)
const PlayPage = lazy(() => import('./features/play/PlayPage').then(({ PlayPage }) => ({ default: PlayPage })))

const RouteLoading = () => null

const App = () => (
  <Suspense fallback={<RouteLoading />}>
    <Routes>
      <Route path="/" element={<LandingPage />} />
      {/* <Route path="/e/:eventId" element={<EventPage />} /> */}
      <Route path="/404" element={<NotFoundPage />} />
      <Route path="/c/:promptId" element={<ChallengePage />} />
      <Route path="/play" element={<PlayPage />} />
      <Route path="/play/:roomId" element={<PlayPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/privacy.html" element={<Navigate to="/privacy" replace />} />
      <Route path="/terms.html" element={<Navigate to="/terms" replace />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  </Suspense>
)

initializeAnalytics()

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
)
