import { apiBaseUrl } from './constant'

export type EventRecord = {
  id: string
  title: string
  description: string
  start_time: string
  location: string
  short_location: string
  region_code: string
  status: 'pending' | 'open' | 'closed'
  url: string | null
  url_label: string | null
}

export const getLandingEvents = async (): Promise<EventRecord[]> => {
  const response = await fetch(`${apiBaseUrl}/api/v1/events`)
  const body = (await response.json().catch(() => ({}))) as {
    events?: EventRecord[]
    error?: string
  }

  if (!response.ok) throw new Error(body.error ?? 'Could not load events.')
  return Array.isArray(body.events) ? body.events : []
}

export const getLandingEvent = async (eventId: string): Promise<EventRecord | null> => {
  const response = await fetch(`${apiBaseUrl}/api/v1/events/${encodeURIComponent(eventId)}`)
  const body = (await response.json().catch(() => ({}))) as {
    event?: EventRecord
    error?: string
  }

  if (response.status === 404) return null
  if (!response.ok) throw new Error(body.error ?? 'Could not load event.')
  return body.event ?? null
}
