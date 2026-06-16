# Chrona

An AI scheduling assistant. Chat in natural language — *"Schedule lunch tomorrow at 1pm"*,
*"move my standup to 4pm"*, *"what's on my week?"* — and Chrona detects intent, reads your
calendar for context, and creates / updates / deletes events through validated tools. Items you
want to do "sometime" go into a queue you can schedule later. Every AI decision is logged for an
auditable trail.

## Stack

- **Next.js 16** (App Router) + **React 19**
- **Supabase** (Postgres + Auth) — email/password and Google/GitHub OAuth
- **OpenAI** `gpt-4o` for the chat + tool-calling pipeline
- **Tailwind CSS 4** + shadcn/ui, **Framer Motion** for animation
- **FullCalendar** for the schedule view
- **Zod** for validation

## How it works

```
Browser ──(Bearer token)──▶ /api/chat
                              ├─ verify user from token (no client-supplied userId)
                              ├─ build calendar context (events incl. their ids + work hours)
                              ├─ single gpt-4o completion with tools (create/update/delete/queue)
                              ├─ validate each tool call (Zod) and run it
                              │    └─ on time conflict: don't book over — suggest next free slot
                              └─ log every action to ai_actions / ai_action_logs
```

Key safety properties:

- The server **derives the user from the verified Supabase access token** ([lib/auth/get-user-from-request.js](lib/auth/get-user-from-request.js)) — it never trusts a `userId` sent by the client.
- The AI can only act through **validated tools**; it cannot write to the database directly.
- A shared conflict engine ([lib/scheduling/conflict.js](lib/scheduling/conflict.js)) backs the chat, the calendar, and queue scheduling, and suggests the next free slot on overlap.
- `/api/chat` is **rate-limited** per user to protect the OpenAI key.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local` (see [.env.example](.env.example)):

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   SUPABASE_SERVICE_ROLE_KEY=...      # server-only; used for DB writes after auth
   OPENAI_API_KEY=...
   ```

3. Apply the database schema in your Supabase project (SQL editor):

   ```
   supabase/schema.sql
   ```

   This creates the tables, indexes, `updated_at` triggers, and Row-Level Security policies.

4. Run it:

   ```bash
   npm run dev      # http://localhost:3000
   ```

   Other scripts: `npm run build`, `npm run start`, `npm run lint`, `npm run typecheck`.

## Data model (`supabase/schema.sql`)

| Table | Purpose |
|-------|---------|
| `events` | Calendar events |
| `queue_items` | Unscheduled plans waiting for a time slot |
| `ai_sessions` / `ai_messages` | Conversation sessions and history |
| `ai_actions` / `ai_action_logs` | Audit log of every AI decision and step |
| `user_preferences` | Timezone, work hours, default duration, UI/AI flags |

RLS is enabled on all tables (owner-only access; child tables gated through their parent).

## Features

- **Chat** — natural-language scheduling; conversation history persists across reloads; rich result cards for each action. **Voice** (works on iPhone/Android/desktop): the mic records audio and transcribes it server-side via OpenAI (`/api/transcribe`), so it doesn't depend on the patchy Web Speech API. Tap the mic to dictate, or enable **hands-free conversation mode** — speak → silence auto-stops the recording → it transcribes and sends → Chrona replies aloud (speechSynthesis) → the mic reopens for your next turn. Requires a secure context (https or localhost) for mic access.
- **Schedule** (`/schedule`) — FullCalendar month/week/day; click to create, drag/resize to reschedule, click to edit/delete; conflicts suggest the next free slot.
- **Queue** (`/queue`) — add/edit/delete plans; schedule with a date+time picker and conflict check; "Schedule All" auto-avoids conflicts.
- **Profile** (`/profile`) — name, timezone, work hours, default duration, and AI/notification preferences (persisted); theme; password reset.
- **Auth** — email/password + Google/GitHub OAuth; forgot/reset-password flow; protected routes.

## Status / not yet built

This is a portfolio-grade build. Intentionally out of scope for now: automated tests/CI, seed/demo
data and a marketing landing page, recurring events, and actual notification *delivery*
(notification toggles are saved as preferences but nothing is sent yet). The in-memory rate limiter
is per-instance — use Upstash/Redis for a multi-instance deploy.
