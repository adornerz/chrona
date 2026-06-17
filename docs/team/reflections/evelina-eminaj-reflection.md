# Evelina Eminaj — Section C: Reflection & Technical Understanding

*Role: CRUD & API Developer, Backend Assistant. Answers center on the REST
endpoints, the service layer, validation, and auth.*

---

## a) SDLC Application [5 marks]

**1. How did your team apply each SDLC phase, with examples?**
- **Planning / Requirements:** We listed the operations the UI needs: list/create/
  update/delete events, manage the queue, schedule a plan, read/save preferences,
  load/clear chat history, transcribe audio, and report analytics.
- **Analysis / Design:** I designed a consistent endpoint template (authenticate →
  validate → call a service → respond with a status code) and a `{ success, data,
  error }` service contract, so every route looks the same.
- **Implementation:** I built the route handlers under `app/api/*` and the service
  functions in `lib/services/*`, plus the Zod validators and the
  `getUserFromRequest` auth gate.
- **Testing:** Manual testing through the UI and the scenario scripts, checking
  status codes (201 on create, 409 on conflict, 400 on bad input, 401 unauthorized).
- **Deployment:** Verified endpoints against the deployed Supabase project.
- **Maintenance:** Added the `force` conflict-override path and the queue
  `mark_scheduled` action as features matured.

**2. Most demanding phase?**
**Implementation**, because my endpoints sit between three other layers (frontend,
AI backend, database) and had to satisfy all of them. The demand was consistency —
every route needed identical auth and error behaviour. Strategy: I factored the
repeated parts into reusable pieces (`getUserFromRequest`, `validateToolCall`, the
service functions) so each route became short and predictable, which also made them
easy to review.

**3. A moment you had to pivot.**
Conflict handling started as a simple "reject if busy." We pivoted to a **409 +
suggested free slot + a `force` override**. Cause: users needed a way to either
accept the suggestion or deliberately double-book. I revised the create/update/
schedule endpoints to call the shared `resolveConflict`, return the conflicting event
and suggestion on 409, and skip the check when the client re-sends with `force: true`
— which the dialogs use for "Book anyway."

**4. Phase with the greatest influence?**
**Design.** Agreeing the endpoint template and the shared service/validation
contracts up front meant the frontend could be built against predictable APIs and the
AI backend could reuse my service functions. That consistency is why the manual and
AI paths behave identically (same validation, same conflict logic).

**5. One phase to revisit and improve?**
**Testing.** I'd add automated API tests — asserting status codes and the 409/`force`
flow, and that an update with the wrong owner affects zero rows — so security and
behaviour are guaranteed, not just manually spot-checked.

---

## b) UML / Class Diagram [10 marks]

**1. Structure of the class diagram.**
My slice is the **API + service layer**:
- `EventsService` — `getEventsAround()`, `getAllEventsInRange()`, `createEvent()`,
  `updateEvent()`, `deleteEvent()`, `getEventById()`.
- `QueueService` — `addToQueue()`, `getQueueItems()`, `updateQueueItem()`,
  `deleteQueueItem()`, `markQueueItemScheduled()`, `findAndMarkMatchingQueueItem()`.
- `AuthService` — `signIn()`, `signUp()`, OAuth, password reset/update.
- `ToolValidator` — `validateToolCall()` over the Zod schemas.
- `RequestAuth` — `getUserFromRequest()`.
The **route handlers** (EventsApi, QueueApi, PreferencesApi…) depend on these
services; they never query the database themselves. Methods return the uniform
`{ success, data, error }` shape.

**2. One class explained — `EventsService`.**
It encapsulates all event database access. Every method takes a `userId` and filters
queries by it, so it enforces ownership at the data layer. It's used by *both* my
REST routes (the calendar) and the `ChatOrchestrator` (the AI). Because the logic
lives in one class, a change (say, a new column) updates every caller at once. It
interacts with the Supabase admin client below it and the route/orchestrator above
it.

**3. Did the class diagram change?**
Yes. `QueueService` gained `markQueueItemScheduled()` and
`findAndMarkMatchingQueueItem()` when we built the scheduling and chat auto-match
features. The route layer also grew a `queue/schedule` endpoint that composes
`EventsService.createEvent()` + `QueueService.markQueueItemScheduled()` in one call.
These additions kept new behaviour inside the existing service classes rather than
scattering DB calls into routes.

**4. One key design decision.**
**The thin-route / fat-service split** — routes only do HTTP (auth, status codes),
services do all data work. Necessary so the AI backend and the REST API could reuse
the exact same data logic; it improved maintainability because there's exactly one
place that knows how to write an event, and one validator (`validateToolCall`) shared
by both paths.

**5. Improvements to the architecture.**
Add a `PreferencesService` (preference access currently lives in `AiService`),
introduce TypeScript interfaces for the service return types, and add a small
`ApiResponse` helper so every route formats success/error identically. I'd also
centralize the 409-conflict response shape so it can't drift between endpoints.

---

## c) Technologies & Project Details [10 marks]

**1. Core technologies and why.**
- **Next.js route handlers** — co-located backend endpoints with file-based routing
  (`app/api/events/[id]/route.js`), so dynamic URLs are trivial.
- **Supabase JS client (service role)** — concise, type-friendly queries with
  `.from().select().eq()`; the service key lets the verified server bypass RLS.
- **Zod** — declarative validation with cross-field rules (e.g. end after start),
  shared with the AI path.
- **Supabase Auth** — token verification (`getUser(token)`) so identity comes from a
  signed token, not the client.

**2. A technical challenge and how we resolved it.**
**Preventing users from acting on other users' data.** The risk: someone could send
another user's event id. We resolved it by (a) deriving the user only from the
verified token in `getUserFromRequest`, and (b) filtering *every* write by both id
**and** `user_id` (`.eq('id', …).eq('user_id', …)`), so a mismatched owner updates
zero rows. RLS in the database is the final backstop. We confirmed it by testing with
a foreign id.

**3. A feature/module I was responsible for.**
The **events CRUD API + service**. Design process: a clean REST surface (GET list,
POST create, PATCH update, DELETE) where create/update run the shared conflict check
and return 409 + a suggestion, and every query is owner-scoped. I ensured it worked
across the system by reusing `validateToolCall` (same validation as chat) and
`resolveConflict` (same engine as the calendar drag and queue scheduling).

**4. A tool that was harder than expected.**
**Next.js dynamic route params and request parsing.** In current Next.js, `params`
is async (`const { id } = await params`) and `FormData` vs JSON bodies are handled
differently (the transcribe endpoint reads `request.formData()`, others read
`request.json()`). The non-obvious `await params` and content-type handling caused
early bugs; I overcame them by standardizing how each route reads its input and
documenting the pattern for the team.

**5. With more time/resources, what would you explore?**
Pagination and filtering on the events/queue lists, automated API tests + CI,
OpenAPI documentation for the endpoints, idempotency keys on writes, and a shared
response-builder utility so every endpoint returns a perfectly consistent shape.
