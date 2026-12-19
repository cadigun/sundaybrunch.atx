import { createBrowserRouter, replace, RouterProvider } from 'react-router-dom'
import { initializeAnalytics } from './components/metrics/analytics'
import './styles/styles.css'

const play = async () => ({ Component: (await import('./features/play/PlayPage')).PlayPage })
const notFound = async () => ({ Component: (await import('./pages/NotFoundPage')).NotFoundPage })

const cream = { paper: '#f3f1ea' }
const lavender = { paper: '#ddd7f4' }

const router = createBrowserRouter([
  { path: '/', lazy: async () => ({ Component: (await import('./pages/LandingPage')).LandingPage }) },
  { path: '/404', lazy: notFound },
  {
    path: '/c/:promptId',
    handle: lavender,
    lazy: async () => ({ Component: (await import('./pages/ChallengePage')).ChallengePage }),
  },
  { path: '/play', handle: cream, lazy: play },
  { path: '/play/:roomId', handle: cream, lazy: play },
  {
    path: '/privacy',
    handle: cream,
    lazy: async () => ({ Component: (await import('./pages/PrivacyPage')).PrivacyPage }),
  },
  { path: '/terms', handle: cream, lazy: async () => ({ Component: (await import('./pages/TermsPage')).TermsPage }) },
  { path: '*', lazy: notFound },
])

const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!
const defaultPaper = themeColor.content

function syncPaper({ matches }: typeof router.state) {
  const paper = matches[matches.length - 1]?.route.handle?.paper ?? defaultPaper
  document.documentElement.style.setProperty('--paper', paper)
  themeColor.content = paper
}

syncPaper(router.state)
router.subscribe(syncPaper)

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
