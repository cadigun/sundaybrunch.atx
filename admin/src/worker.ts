import type { Env } from './api/shared'
import { handleEmailApi } from './api/email'
import { handleEventsApi } from './api/events'
import { handlePromptsApi } from './api/prompts'
import { handleWaitlistApi } from './api/waitlist'
import { handleScoringApi } from './api/scoring'

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const response =
      (await handleEventsApi(request, env, url)) ??
      (await handlePromptsApi(request, env, url)) ??
      (await handleScoringApi(request, env, url)) ??
      (await handleWaitlistApi(request, env, url)) ??
      (await handleEmailApi(request, env, url))
    return (
      response ??
      Response.json(
        { error: 'Not found' },
        {
          status: 404,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store',
          },
        },
      )
    )
  },
}
