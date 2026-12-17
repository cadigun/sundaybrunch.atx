import { Hono } from 'hono'
import { cors } from 'hono/cors'
import type { Context } from 'hono'
import { ClaimChallenge, CompleteChallenge, GetChallenge, SubmitEvent } from './endpoints/challenges'
import { PostSignup } from './endpoints/postSignup'
import { GetScoringSession, SaveScoringSession } from './endpoints/scoring'
import type { AppEnv } from './types'

const allowed = ['https://pasture.place', 'https://www.pasture.place', 'http://localhost:5173']

const app = new Hono<AppEnv>()

app.use(
  '*',
  cors({
    origin: allowed,
    allowMethods: ['GET', 'POST', 'PUT', 'OPTIONS'],
    allowHeaders: ['Content-Type'],
    credentials: false,
  }),
)

const health = (c: Context<AppEnv>) => c.json({ ok: true })

const GetLandingEvents = async (c: Context<AppEnv>) => {
  try {
    const result = await c.env.DB.prepare(
      `SELECT id, title, description, start_time, location, short_location, region_code, status, url, url_label
       FROM events
       WHERE status = ?
       ORDER BY start_time ASC, id ASC`,
    )
      .bind('open')
      .all()
    return c.json({ events: result.results ?? [] })
  } catch {
    return c.json({ ok: false, error: 'Could not load events' }, 500)
  }
}

const GetLandingEvent = async (c: Context<AppEnv>) => {
  try {
    const event = await c.env.DB.prepare(
      `SELECT id, title, description, start_time, location, short_location, region_code, status, url, url_label
       FROM events
       WHERE id = ? AND status = ?`,
    )
      .bind(c.req.param('eventId'), 'open')
      .first()
    if (!event) return c.json({ error: 'Event not found' }, 404)
    return c.json({ event })
  } catch {
    return c.json({ ok: false, error: 'Could not load event' }, 500)
  }
}

app.get('/health', health)
app.get('/api/health', health)
app.get('/v1/events', GetLandingEvents)
app.get('/api/v1/events', GetLandingEvents)
app.get('/v1/events/:eventId', GetLandingEvent)
app.get('/api/v1/events/:eventId', GetLandingEvent)
app.post('/v1/signup', PostSignup)
app.post('/api/v1/signup', PostSignup)
app.get('/v1/challenges/:eventId', GetChallenge)
app.get('/api/v1/challenges/:eventId', GetChallenge)
app.post('/v1/challenges/:eventId/claim', ClaimChallenge)
app.post('/api/v1/challenges/:eventId/claim', ClaimChallenge)
app.post('/v1/challenges/:eventId/complete', CompleteChallenge)
app.post('/api/v1/challenges/:eventId/complete', CompleteChallenge)
app.post('/v1/events/:eventId/submit', SubmitEvent)
app.post('/api/v1/events/:eventId/submit', SubmitEvent)
app.get('/v1/scoring/:sessionId', GetScoringSession)
app.get('/api/v1/scoring/:sessionId', GetScoringSession)
app.put('/v1/scoring/:sessionId', SaveScoringSession)
app.put('/api/v1/scoring/:sessionId', SaveScoringSession)

export default app
