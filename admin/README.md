# Pasture admin page

Run from the repository root:

```sh
npm --prefix web run admin
```

Open <http://127.0.0.1:4174>. Events, Prompts, Waitlist, and Send emails are separate pages at `/events`, `/prompts`, `/waitlist`, and `/emails`; each page keeps its URL on refresh. The header toggle switches between local data and production.

Wrangler runs a local-only admin Worker at `127.0.0.1:8790`. Local mode shares `server/landing/.wrangler/state` with the landing Worker. Challenge data uses the same preview namespace ID selected by `--preview`; waitlist data uses the local namespace for `PASTURE_LANDING_WAITLIST`. This lets the admin see data seeded or submitted by local Wrangler runs.

Production mode reads and writes the production challenge namespace, and reads the production waitlist namespace. It uses your Wrangler login. If authentication has expired, run `npx wrangler login` from `server/landing`.

The admin Worker is only started with `wrangler dev`; there is no deploy script or public admin route. The React app reaches it through Vite's localhost proxy. Events are read from the shared events table. Prompts can use the Icebreaker, Question, or Poll format. Creating a prompt writes to the selected namespace, and existing IDs are not overwritten.

The **Send emails** tab lets you select an HTML template, edit its placeholders directly in the live preview, and send to selected waitlist signups. Choose an entry from the **Prefill from** dropdown to fill the subject, RSVP link, and template fields; add or edit presets in `src/components/recurringEmails.ts`. Templates are registered in `src/api/email.ts` and stored in `templates/`. Sending uses the Brevo transactional email API with inline HTML. The sender is `Christianah @ Pasture <notifications@pasture.place>`; verify that sender or authenticate the domain in Brevo. For local sends, add the API key to `admin/.dev.vars` beside `wrangler.jsonc`:

```dotenv
BREVO_API_KEY="your-brevo-api-key"
```

This local-only file is gitignored. Wrangler loads the key into the local Worker runtime; no KV namespace is needed.
