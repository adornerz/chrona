# Ador Sula — Section C: Reflection & Technical Understanding

*Role: Frontend Developer & Project Overseer. Answers are written from my role, but
as Overseer I also speak to the project as a whole.*

---

## a) SDLC Application [5 marks]

**1. How did your team apply each SDLC phase, with examples?**
- **Planning / Requirements:** We defined the vision — "manage your calendar through
  conversation" — and the core feature set (natural-language chat, a calendar, a
  queue of unscheduled plans, auth, an audit trail). I, as Overseer, wrote that
  vision into the README and we agreed on scope (and what was explicitly *out* of
  scope: tests/CI, recurring events, real notification delivery).
- **Analysis / Design:** We split responsibilities by layer (database, AI backend,
  CRUD/API, frontend/UI), designed the data model (`supabase/schema.sql`), and
  agreed shared conventions: the `{ success, data, error }` return shape, the
  `apiFetch` auth wrapper, and the `chrona-refresh` cross-page event.
- **Implementation:** Each member built their layer in parallel against those
  contracts. I built the chat UI, navigation, auth context, and route protection.
- **Testing / Verification:** We tested manually through the UI and wrote scenario
  scripts (`scripts/test-chat.js`, `scripts/test-queue-flow.js`), plus a
  `/api/health` endpoint to check Supabase/OpenAI connectivity.
- **Deployment:** Configured environment variables, applied the schema in Supabase,
  and did a first deployment (see the "First deployment" commit).
- **Maintenance:** Ongoing fixes (e.g. timezone handling, the in-memory rate limiter)
  and this documentation set.

**2. Most demanding phase for collaboration/decisions/time?**
**Design**, because four people's work had to combine into one app. The hard part
wasn't writing code — it was agreeing the *interfaces between* our code before
writing it. Strategy: I defined the shared contracts up front (the result shape, the
`apiFetch` wrapper, the auth-from-token rule), so the database, backend, and API
people could work independently and still integrate cleanly. That reduced merge
friction dramatically.

**3. A moment you had to pivot.**
Originally the chat made **two** AI calls: one to classify intent, then one to act.
We pivoted to a **single GPT-4o call with tool-calling** that does both at once.
Cause: the two-call approach was slower, costlier, and could disagree with itself.
We managed it by keeping the intent taxonomy (`intent-detector.js`) but deriving the
logged intent from whichever tool the model chose (`TOOL_INTENT` in
`app/api/chat/route.js`). A second pivot: voice initially relied on the browser's Web
Speech API, which is unreliable on iOS — we switched to recording audio and
transcribing it server-side via `/api/transcribe`.

**4. Phase with the greatest influence on the outcome?**
**Design.** The decision to make the AI act only through *validated tools* (never
raw DB writes), to derive the user from a verified token, and to share one conflict
engine — these design choices are what make the final product safe and consistent.
Implementation just realized them. Good design is why four independent layers feel
like one product.

**5. One phase to revisit and improve?**
**Testing.** We relied on manual testing and a couple of scripts. With hindsight I'd
add automated tests (unit tests for the conflict engine and timezone conversion,
integration tests for the API routes) and a CI pipeline so regressions are caught
before deploy. It's the phase where we knowingly traded rigor for time.

---

## b) UML / Class Diagram [10 marks]

**1. Structure of the class diagram.**
Our system maps to four clusters of classes:
- **Domain/entity classes** (from the database): `Event`, `QueueItem`, `AiSession`,
  `AiMessage`, `AiAction`, `AiActionLog`, `UserPreferences`. Attributes match table
  columns; relationships are the foreign keys (e.g. `AiSession` 1—* `AiMessage`).
- **Service classes** (data behaviour): `EventsService`, `QueueService`,
  `AiService`, `AuthService` — methods like `createEvent()`, `addToQueue()`.
- **AI/logic classes:** `ChatOrchestrator`, `ContextBuilder`, `ConflictEngine`,
  `ToolValidator`, `OpenAIClient`.
- **Frontend classes/components:** `AuthContext`, `ProtectedRoute`, `ChatPage`,
  `NavHeader`, plus a real inheritance hierarchy in `lib/utils/errors.js`:
  `ChronaError` ← `ValidationError`, `DatabaseError`, `AIError`,
  `AuthenticationError`.
The methods reflect our design goal of **separation of concerns** (UI never queries
the DB; the AI never writes to the DB directly), and the relationships reflect
**ownership** (everything hangs off a `user_id`).

**2. One class explained — `AuthContext` (my area).**
`AuthContext` holds the current `user`, `session`, and `loading` state and exposes
`signOut()`. It interacts with `AuthService` (to load the user and subscribe to
login events) and is consumed by `ProtectedRoute`, `NavHeader`, and `useUser()`. It's
the single source of truth for "who is logged in," so every other component reads
identity from it instead of re-checking auth themselves. This is the frontend
counterpart to the backend's "derive the user from the token" rule.

**3. Did the class diagram change?**
Yes. Early on the AI flow had a separate `IntentClassifier` class invoked before any
action. After the single-call pivot, that collapsed: `ChatOrchestrator` now calls
`OpenAIClient` once with the tools and derives intent from the result. We also added
an `errors.js` class hierarchy as error handling matured. The benefit: fewer moving
parts and a clearer single path from message → action.

**4. One key design decision.**
The decision that the AI **cannot write to the database directly** — it can only
request one of four `ToolValidator`-validated tools, which the `ChatOrchestrator`
then executes via the service classes. This was necessary because an LLM can
hallucinate; it improved safety and maintainability because all writes funnel through
one validated, logged path that both the chat and the manual UI share.

**5. Improvements to the architecture.**
I'd extract a `SchedulingService` that fully owns conflict + free-slot logic (today
it's split between `context-builder.js` and `scheduling/conflict.js`), and introduce
a typed interface (TypeScript) across the service boundaries so the contracts between
our layers are compiler-checked, not just convention.

---

## c) Technologies & Project Details [10 marks]

**1. Core technologies and why.**
- **Next.js 16 (App Router) + React 19** — one framework for both UI and backend API
  routes, file-based routing, strong React support. Chosen so we didn't run two
  separate projects.
- **Supabase (Postgres + Auth)** — a managed database *and* a ready-made auth system
  (email/password + Google/GitHub OAuth), saving us from building login ourselves.
- **OpenAI gpt-4o** — best-in-class natural-language + tool-calling, which is the
  heart of the product.
- **Tailwind CSS + shadcn/ui + Framer Motion** — fast, consistent, animated UI.
- **Zod** — runtime validation shared by the AI and REST paths.
- **FullCalendar** — a mature calendar widget so we didn't build one from scratch.

**2. A technical challenge and how we resolved it.**
**Timezones.** The AI would produce times, but converting them to a stored instant
was error-prone — events landed an hour off, worse around daylight saving. We
identified it by testing "schedule X at 9pm" and seeing the calendar show 8pm or
10pm. We resolved it by changing the *contract*: the AI now emits **local wall-clock
time with no timezone suffix**, the browser sends its real IANA timezone, and a
DST-safe helper (`zonedTimeToUtc`) does the conversion on the server. We stopped
trusting the AI to do timezone math.

**3. A feature I was responsible for.**
The **chat experience** (`app/page.jsx`). Design process: (a) optimistic UI — show
the user's message instantly; (b) persist history so conversations survive reloads;
(c) integrate voice (record → transcribe server-side → send) and hands-free mode
(speak → silence stops → reply aloud → mic re-opens). I ensured it worked in the
broader system by always calling through `apiFetch` (so auth is attached) and by
dispatching `chrona-refresh` after any action so the calendar/queue stay in sync.

**4. A tool that was harder than expected.**
The **Web Speech API** for voice. It's inconsistent across browsers and barely works
on iOS Safari. We overcame it by abandoning client-side speech recognition for input
and instead recording audio with `MediaRecorder` and transcribing it on the server
via OpenAI (`/api/transcribe`), which works reliably across devices. We kept
`speechSynthesis` only for *output* (reading replies aloud).

**5. With more time/resources, what would you explore?**
Recurring events; real notification delivery (email/push) instead of just saving
toggles; a Redis/Upstash rate limiter for multi-instance deploys; full TypeScript for
end-to-end type safety; automated tests + CI; and possibly streaming AI responses for
an even snappier chat.
