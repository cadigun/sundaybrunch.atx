const measurementId = 'G-WL3SRK6V5H'
const analyticsEnabled = import.meta.env.VITE_GA_ANALYTICS_ENABLED === 'true'

type AnalyticsWindow = Window & {
  dataLayer?: unknown[]
  gtag?: (...args: unknown[]) => void
}

export const initializeAnalytics = () => {
  if (!analyticsEnabled) return

  const analyticsWindow = window as AnalyticsWindow
  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`
  document.head.appendChild(script)

  analyticsWindow.dataLayer = analyticsWindow.dataLayer ?? []
  analyticsWindow.gtag = function () {
    analyticsWindow.dataLayer?.push(arguments)
  }

  analyticsWindow.gtag('js', new Date())
  analyticsWindow.gtag('config', measurementId)

  document.addEventListener('click', (event) => {
    const target = event.target
    if (!(target instanceof Element)) return
    const link = target.closest<HTMLAnchorElement>('a[href]')
    if (!link) return

    let linkId = link.id || link.dataset.analyticsId
    if (!linkId) {
      const destination = new URL(link.href, window.location.href)
      const targetPath = `${destination.origin === window.location.origin ? '' : destination.origin}${destination.pathname}${destination.hash}`
      linkId = `${window.location.pathname}:to:${targetPath}`
    }
    analyticsWindow.gtag?.('event', 'pasture_link_click', { link_id: linkId })
  })

  document.addEventListener(
    'submit',
    (event) => {
      const form = event.target
      if (!(form instanceof HTMLFormElement)) return
      const formId = form.id || form.dataset.analyticsId
      if (formId) analyticsWindow.gtag?.('event', 'pasture_form_submit', { form_id: formId })
    },
    true,
  )
}
