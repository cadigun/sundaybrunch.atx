import { createBrowserRouter, replace, RouterProvider } from 'react-router-dom'
import { initializeAnalytics } from './components/metrics/analytics'
import './styles/styles.css'

const play = async () => ({ Component: (await import('./features/play/PlayPage')).PlayPage })
const notFound = async () => ({ Component: (await import('./pages/NotFoundPage')).NotFoundPage })

const router = createBrowserRouter([
  { path: '/', lazy: async () => ({ Component: (await import('./pages/LandingPage')).LandingPage }) },
  { path: '/404', lazy: notFound },
  { path: '/c/:promptId', lazy: async () => ({ Component: (await import('./pages/ChallengePage')).ChallengePage }) },
  { path: '/play', lazy: play },
  { path: '/play/:roomId', lazy: play },
  { path: '/privacy', lazy: async () => ({ Component: (await import('./pages/PrivacyPage')).PrivacyPage }) },
  { path: '/terms', lazy: async () => ({ Component: (await import('./pages/TermsPage')).TermsPage }) },
  { path: '/privacy.html', loader: () => replace('/privacy') },
  { path: '/terms.html', loader: () => replace('/terms') },
  { path: '*', lazy: notFound },
])

// Download React DOM alongside the matched route and mount directly into that page.
const initialRoute = new Promise<void>((resolve) => {
  if (router.state.initialized) return resolve()

  const unsubscribe = router.subscribe((state) => {
    if (!state.initialized) return
    unsubscribe()
    resolve()
  })
})

Promise.all([import('react-dom/client'), initialRoute]).then(([{ createRoot }]) => {
  createRoot(document.getElementById('root')!).render(<RouterProvider router={router} />)
})

initializeAnalytics()
