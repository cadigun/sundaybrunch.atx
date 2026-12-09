import type { Context } from 'hono'
import { getChallenges } from '../data/getChallenges'
import { getSignups } from '../data/getSignups'
import type { AppEnv } from '../types'

type ChallengeEvent = {
  name?: string
  format?: 'challenge' | 'question' | 'poll'
  participantFields?: ('email' | 'instagram' | 'first_name')[]
  active?: boolean | null
  startTime?: string | null
  endTime?: string | null
  prompts?: ChallengePrompt[]
  question?: string
  options?: string[]
  correctOption?: string
  maxGuesses?: number
  revealResults?: boolean
}

type ChallengePrompt = string | {
  template: string
  options: Record<string, string[]>
}

type ChallengeClaim = {
  claim_id: string
  event_id: string
  instagram: string
  email: string
  first_name?: string
  interest_opt_in: boolean
  prompt_id?: string
  prompt: string
  answer?: string
  selected_option?: string
  guess_count?: number
  correct_at?: string | null
  vote_updated_at?: string
  status: 'claimed' | 'completed'
  claimed_at: string
  completed_at: string | null
  fun_fact?: string
}

type ClaimRequest = {
  instagram?: string
  email?: string
  first_name?: string
  interest_opt_in?: boolean
}

type CompleteRequest = {
  claim_id: string
  fun_fact: string
}

type SubmitEventRequest = ClaimRequest & {
  answer?: string
  selected_option?: string
}

type WaitlistSignup = {
  email: string
  city?: string
  submitted_at: string
  instagram?: string
  source?: string
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const instagramPattern = /^[a-zA-Z0-9._]{1,30}$/

function eventKey(eventId: string) {
  return `event:${eventId}`
}

function participantKey(eventId: string, identityHash: string) {
  return `event:${eventId}:participant:${identityHash}`
}

function claimKey(eventId: string, claimId: string) {
  return `event:${eventId}:claim:${claimId}`
}

function generateClaimId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz1234567890'
  let claimId = ''
  const bytes = crypto.getRandomValues(new Uint8Array(10))
  for (let i = 0; i < 10; i++) {
    claimId += chars[bytes[i] % chars.length]
  }
  return claimId
}

function normalizeInstagram(value: string) {
  return value.trim().replace(/^@/, '').toLowerCase()
}

function isOpen(event: ChallengeEvent) {
  if (event.active === true) return true
  if (event.active === false) return false

  const now = Date.now()
  const startTime = event.startTime ? Date.parse(event.startTime) : null
  const endTime = event.endTime ? Date.parse(event.endTime) : null

  if (startTime !== null && !Number.isNaN(startTime) && now < startTime) return false
  if (endTime !== null && !Number.isNaN(endTime) && now >= endTime) return false
  return true
}

function eventStatus(event: ChallengeEvent): 'upcoming' | 'open' | 'ended' | 'closed' {
  if (event.active === true) return 'open'
  if (event.active === false) return 'closed'

  const now = Date.now()
  const startTime = event.startTime ? Date.parse(event.startTime) : null
  const endTime = event.endTime ? Date.parse(event.endTime) : null

  if (startTime !== null && !Number.isNaN(startTime) && now < startTime) return 'upcoming'
  if (endTime !== null && !Number.isNaN(endTime) && now >= endTime) return 'ended'
  return 'open'
}

async function identityHash(instagram: string) {
  const bytes = new TextEncoder().encode(instagram)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

function claimResponse(claim: ChallengeClaim) {
  return {
    claim_id: claim.claim_id,
    prompt: claim.prompt,
    status: claim.status,
  }
}

function resolvePrompt(prompt: ChallengePrompt) {
  if (typeof prompt === 'string') return prompt

  return prompt.template.replace(/\{([a-zA-Z0-9_]+)\}/g, (placeholder, optionName: string) => {
    const choices = prompt.options?.[optionName]
    if (!choices?.length) return placeholder
    return choices[Math.floor(Math.random() * choices.length)]
  })
}

async function addToWaitlist(c: Context<AppEnv>, email: string, instagram: string, submittedAt: string, source = 'challenge') {
  const waitlist = getSignups(c)
  const key = `signup:${encodeURIComponent(email)}`
  const existing = await waitlist.get<WaitlistSignup>(key, 'json')

  await waitlist.put(key, JSON.stringify({
    ...existing,
    email,
    submitted_at: existing?.submitted_at ?? submittedAt,
    instagram,
    source: existing?.source ?? source,
  }))
}

async function getEvent(c: Context<AppEnv>, eventId: string) {
  const event = await getChallenges(c).get<ChallengeEvent>(eventKey(eventId), 'json')
  return event
}

export async function GetChallenge(c: Context<AppEnv>) {
  const eventId = c.req.param('eventId') as string;
  if (!eventId) return c.json({ ok: false, error: 'Challenge event not found' }, 404)

  const event = await getEvent(c, eventId)

  if (!event) return c.json({ ok: false, error: 'Challenge event not found' }, 404)

  const endTime = event.endTime ? Date.parse(event.endTime) : NaN
  const pollEnded = event.format === 'poll' && !Number.isNaN(endTime) && endTime <= Date.now()
  const pollRevealed = pollEnded && event.revealResults === true
  let pollSubmissions: Array<{ participant: string; vote: string; submitted_at: string; winner: boolean }> = []
  if (pollEnded) {
    const kv = getChallenges(c)
    const claims: ChallengeClaim[] = []
    let cursor: string | undefined
    do {
      const page = await kv.list({ prefix: `event:${eventId}:claim:`, cursor })
      const values = await Promise.all(page.keys.map(({ name }) => kv.get<ChallengeClaim>(name, 'json')))
      claims.push(...values.filter((claim): claim is ChallengeClaim => Boolean(claim?.selected_option)))
      cursor = page.list_complete ? undefined : page.cursor
    } while (cursor)
    const correctClaims = event.correctOption
      ? claims.filter((claim) => claim.selected_option === event.correctOption)
      : []
    correctClaims.sort((a, b) => (a.correct_at ?? a.claimed_at).localeCompare(b.correct_at ?? b.claimed_at))
    const winnerId = correctClaims[0]?.claim_id
    claims.sort((a, b) => (b.claimed_at ?? '').localeCompare(a.claimed_at ?? ''))
    pollSubmissions = claims.map((claim) => ({
      participant: claim.first_name?.trim() || (claim.instagram ? `@${claim.instagram}` : claim.email),
      vote: claim.selected_option ?? '',
      submitted_at: claim.vote_updated_at ?? claim.claimed_at,
      winner: claim.claim_id === winnerId,
    }))
  }

  return c.json({
    ok: true,
    event: {
      id: eventId,
      name: event.name ?? 'Pasture challenge',
      format: event.format ?? 'challenge',
      participant_fields: event.participantFields ?? ['email', 'instagram'],
      question: event.question ?? null,
      options: event.format === 'poll' ? event.options ?? [] : [],
      correct_answer: pollRevealed ? event.correctOption ?? null : null,
      max_guesses: event.format === 'poll' ? Math.max(1, Math.floor(event.maxGuesses ?? 1)) : 1,
      poll_submissions: pollSubmissions,
      reveal_results: pollRevealed,
      open: isOpen(event),
      status: eventStatus(event),
      start_time: event.startTime ?? null,
      end_time: event.endTime ?? null,
    },
  })
}

export async function ClaimChallenge(c: Context<AppEnv>) {
  const eventId = c.req.param('eventId')
  if (!eventId) return c.json({ ok: false, error: 'Challenge event not found' }, 404)

  const event = await getEvent(c, eventId);
  const body = (await c.req.json().catch(() => null)) as ClaimRequest | null

  if (!event) return c.json({ ok: false, error: 'Challenge event not found' }, 404)
  if (!isOpen(event)) return c.json({ ok: false, error: 'This challenge is not currently open' }, 409)
  if (!body) return c.json({ ok: false, error: 'Invalid JSON body' }, 400)

  const instagram = normalizeInstagram(body.instagram ?? '')
  const email = body.email?.trim().toLowerCase() ?? ''
  const firstName = body.first_name?.trim() ?? ''
  const fields = event.participantFields ?? ['email', 'instagram']

  if (fields.includes('email') && !email) return c.json({ ok: false, error: 'email is required' }, 400)
  if (fields.includes('instagram') && !instagram) return c.json({ ok: false, error: 'instagram is required' }, 400)
  if (fields.includes('first_name') && !firstName) return c.json({ ok: false, error: 'first_name is required' }, 400)
  if (instagram && !instagramPattern.test(instagram)) return c.json({ ok: false, error: 'instagram is invalid' }, 400)
  if (email && !emailPattern.test(email)) return c.json({ ok: false, error: 'email is invalid' }, 400)

  const prompts = event.prompts ?? []
  if (!prompts.length) return c.json({ ok: false, error: 'This challenge has no prompts configured' }, 500)

  const kv = getChallenges(c)
  const identity = await identityHash(instagram || `email:${email || firstName}`)
  const existingClaimId = await kv.get(participantKey(eventId, identity))

  if (existingClaimId) {
    const existingClaim = await kv.get<ChallengeClaim>(claimKey(eventId, existingClaimId), 'json')
    if (existingClaim) {
      if (body.interest_opt_in !== false && email) await addToWaitlist(c, email, instagram, existingClaim.claimed_at)
      return c.json({ ok: true, existing: true, claim: claimResponse(existingClaim) })
    }
  }

  const claimId = generateClaimId()
  const promptId = String(Math.floor(Math.random() * prompts.length) + 1).padStart(2, '0')
  const now = new Date().toISOString()
  const claim: ChallengeClaim = {
    claim_id: claimId,
    event_id: eventId,
    instagram,
    email,
    first_name: firstName,
    interest_opt_in: body.interest_opt_in !== false && Boolean(email),
    prompt_id: promptId,
    prompt: resolvePrompt(prompts[Number(promptId) - 1]),
    status: 'claimed',
    claimed_at: now,
    completed_at: null,
  }

  await kv.put(claimKey(eventId, claimId), JSON.stringify(claim))
  await kv.put(participantKey(eventId, identity), claimId)
  if (claim.interest_opt_in && email) await addToWaitlist(c, email, instagram, now)

  return c.json({ ok: true, existing: false, claim: claimResponse(claim) }, 201)
}

export async function CompleteChallenge(c: Context<AppEnv>) {
  const eventId = c.req.param('eventId')
  if (!eventId) return c.json({ ok: false, error: 'Challenge event not found' }, 404)

  const body = (await c.req.json().catch(() => null)) as CompleteRequest | null

  if (!body?.claim_id) return c.json({ ok: false, error: 'claim_id is required' }, 400)
  const funFact = typeof body.fun_fact === 'string' ? body.fun_fact.trim() : ''
  if (!funFact) return c.json({ ok: false, error: 'fun_fact is required' }, 400)
  if (funFact.length > 500) return c.json({ ok: false, error: 'fun_fact must be 500 characters or fewer' }, 400)

  const kv = getChallenges(c)
  const claim = await kv.get<ChallengeClaim>(claimKey(eventId, body.claim_id), 'json')
  if (!claim) return c.json({ ok: false, error: 'Challenge claim not found' }, 404)

  if (claim.status === 'completed') {
    return c.json({ ok: true, status: claim.status, completed_at: claim.completed_at })
  }

  const completedAt = new Date().toISOString()
  const completedClaim: ChallengeClaim = {
    ...claim,
    status: 'completed',
    completed_at: completedAt,
    fun_fact: funFact,
  }

  await kv.put(claimKey(eventId, body.claim_id), JSON.stringify(completedClaim))

  return c.json({ ok: true, status: completedClaim.status, completed_at: completedAt })
}


export async function SubmitEvent(c: Context<AppEnv>) {
  const eventId = c.req.param('eventId')
  if (!eventId) return c.json({ ok: false, error: 'Event not found' }, 404)

  const event = await getEvent(c, eventId)
  const body = (await c.req.json().catch(() => null)) as SubmitEventRequest | null
  if (!event) return c.json({ ok: false, error: 'Event not found' }, 404)
  const format = event.format ?? 'challenge'
  if (format === 'challenge') return c.json({ ok: false, error: 'This event uses the challenge flow' }, 409)
  if (!isOpen(event)) return c.json({ ok: false, error: 'This event is not currently open' }, 409)
  if (!body) return c.json({ ok: false, error: 'Invalid JSON body' }, 400)

  const instagram = normalizeInstagram(body.instagram ?? '')
  const email = body.email?.trim().toLowerCase() ?? ''
  const firstName = body.first_name?.trim() ?? ''
  const fields = event.participantFields ?? ['email', 'instagram']
  if (fields.includes('email') && (!email || !emailPattern.test(email))) return c.json({ ok: false, error: 'A valid email is required' }, 400)
  if (fields.includes('instagram') && !instagram) return c.json({ ok: false, error: 'instagram is required' }, 400)
  if (fields.includes('first_name') && !firstName) return c.json({ ok: false, error: 'first_name is required' }, 400)
  if (instagram && !instagramPattern.test(instagram)) return c.json({ ok: false, error: 'instagram is invalid' }, 400)

  let answer: string | undefined
  let selectedOption: string | undefined
  if (format === 'question') {
    answer = body.answer?.trim() ?? ''
    if (!answer) return c.json({ ok: false, error: 'An answer is required' }, 400)
    if (answer.length > 1000) return c.json({ ok: false, error: 'Answer must be 1,000 characters or fewer' }, 400)
  } else if (format === 'poll') {
    selectedOption = body.selected_option?.trim()
    if (!selectedOption || !(event.options ?? []).includes(selectedOption)) return c.json({ ok: false, error: 'Choose one of the poll options' }, 400)
  } else {
    return c.json({ ok: false, error: 'Invalid event format' }, 400)
  }

  const kv = getChallenges(c)
  const identity = await identityHash(instagram || `email:${email || firstName}`)
  const existingEntryId = await kv.get(participantKey(eventId, identity))
  if (existingEntryId) {
    const existingEntry = await kv.get<ChallengeClaim>(claimKey(eventId, existingEntryId), 'json')
    if (existingEntry) {
      if (format !== 'poll') return c.json({ ok: true, existing: true, entry: { claim_id: existingEntry.claim_id } })
      const maxGuesses = Math.max(1, Math.floor(event.maxGuesses ?? 1))
      const guessCount = existingEntry.guess_count ?? 1
      if (guessCount >= maxGuesses) return c.json({ ok: false, error: 'You’ve used all your guesses. Your vote can’t be changed anymore.' }, 409)
      const updatedAt = new Date().toISOString()
      const updatedEntry: ChallengeClaim = {
        ...existingEntry,
        selected_option: selectedOption,
        guess_count: guessCount + 1,
        correct_at: selectedOption === event.correctOption
          ? existingEntry.selected_option === event.correctOption
            ? existingEntry.correct_at ?? existingEntry.claimed_at
            : updatedAt
          : null,
        vote_updated_at: updatedAt,
      }
      await kv.put(claimKey(eventId, existingEntry.claim_id), JSON.stringify(updatedEntry))
      return c.json({ ok: true, existing: true, entry: { claim_id: existingEntry.claim_id, selected_option: selectedOption, guess_count: updatedEntry.guess_count, max_guesses: maxGuesses } })
    }
  }

  const now = new Date().toISOString()
  const entry: ChallengeClaim = {
    claim_id: generateClaimId(),
    event_id: eventId,
    instagram,
    email,
    first_name: firstName,
    interest_opt_in: body.interest_opt_in !== false && Boolean(email),
    prompt: event.question ?? '',
    answer,
    selected_option: selectedOption,
    ...(format === 'poll' ? { guess_count: 1, correct_at: selectedOption === event.correctOption ? now : null } : {}),
    status: 'completed',
    claimed_at: now,
    completed_at: now,
  }
  await kv.put(claimKey(eventId, entry.claim_id), JSON.stringify(entry))
  await kv.put(participantKey(eventId, identity), entry.claim_id)
  if (entry.interest_opt_in && email) await addToWaitlist(c, email, instagram, now, 'event')
  return c.json({ ok: true, existing: false, entry: { claim_id: entry.claim_id, selected_option: selectedOption, guess_count: format === 'poll' ? 1 : undefined, max_guesses: format === 'poll' ? Math.max(1, Math.floor(event.maxGuesses ?? 1)) : undefined } }, 201)
}
