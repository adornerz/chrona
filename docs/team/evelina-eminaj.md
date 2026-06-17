# Evelina Eminaj — CRUD & API Developer, Backend Assistant

> Your job at the presentation: explain **the REST API and the data-access layer** —
> the endpoints the frontend calls (`/api/events`, `/api/queue`, `/api/preferences`,
> `/api/chat/history`, `/api/transcribe`, `/api/analytics`, `/api/health`), the
> service functions that run the actual database queries, how every request is
> authenticated, and how inputs are validated. You are the bridge between the
> frontend, the backend logic, and the database.

---

## 1. How the system works (from scratch — know this cold)

### 1.1 What Chrona is
An AI scheduling assistant. Users chat to create/move/delete calendar events or
queue plans for later. But the app is more than chat — there are full **manual**
screens too (a calendar, a queue list, a profile). Those screens don't go through
the AI; they call your **CRUD APIs** directly. So you power both the manual UI and
the supporting endpoints the chat relies on.

### 1.2 Core terms explained
- **CRUD** — Create, Read, Update, Delete: the four basic operations on data. Your
  endpoints implement these for events, queue items, and preferences.
- **API (Application Programming Interface)** — the set of URLs the frontend can
  call to get or change data. Each is a function on the server.
- **REST / HTTP methods** — a convention for APIs:
  - `GET` = read, `POST` = create, `PATCH`/`PUT` = update, `DELETE` = remove.
  - The server replies with a **status code**: `200` OK, `201` Created, `400` bad
    input, `401` unauthorized, `409` conflict, `429` too many requests, `500`
    server error.
- **Route handler** — in Next.js, a file like `app/api/events/route.js` that
  exports functions named after HTTP methods (`GET`, `POST`). Next.js calls the
  matching one. Dynamic segments use folders like `app/api/events/[id]/route.js`,
  where `[id]` is read from the URL.
- **Service layer** — plain functions (in `lib/services/`) that actually run the
  database queries. Route handlers stay thin; services do the data work. This
  separation means the chat backend and your REST APIs can reuse the same service
  functions.
- **Supabase client** — the object we call to query Postgres. The **admin** client
  (service-role key) is used server-side after the user is verified.
- **Zod** — a validation library. You define a **schema** describing valid input;
  `schema.parse(data)` either returns clean data or throws with a clear error.
- **Bearer token** — the access token the browser sends in the `Authorization`
  header to prove who the user is.

### 1.3 The standard shape of one of your endpoints
Almost every route you wrote follows the same five steps — know this template:
1. **Authenticate**: `const auth = await getUserFromRequest(request)` → if it fails,
   return `401`.
2. **Read input**: `const body = await request.json()` (or query params / form data).
3. **Validate**: run it through a Zod schema; on failure return `400`.
4. **Act**: call a service function (which queries the DB), always scoped to
   `auth.userId`.
5. **Respond**: return JSON with the right status code; on a DB failure return
   `500`.

---

## 2. Your role: CRUD & API Developer, Backend Assistant

You built the **REST endpoints** and the **service functions** behind them. Where
Bjorni owns the AI brain, you own the "plumbing" that everything flows through: the
data-access functions (`events-service.js`, `queue-service.js`, `auth-service.js`),
the validation schemas (`event-validator.js`), the auth gate
(`get-user-from-request.js`), and all the API routes that aren't the chat itself.

As **Backend Assistant** you also support the AI pipeline: the chat orchestrator and
the conflict engine **call your service functions** (`createEvent`, `updateEvent`,
`deleteEvent`, `addToQueue`, `findAndMarkMatchingQueueItem`, …). So your code runs in
both the manual and the AI paths.

### What you must generally know about this role
- The HTTP methods and status codes above.
- Why we authenticate on **every** endpoint and always filter queries by `user_id`.
- How validation (Zod) protects the database from bad input.
- The `{ success, data, error }` convention every service returns.
- How conflict-checking is reused from Bjorni's `resolveConflict` in your write
  endpoints.

---

## 3. Your specific tasks (step by step)

1. **Auth gate** ([get-user-from-request.js](../../lib/auth/get-user-from-request.js)):
   verify the Bearer token and return the real `userId`.
2. **Events service** ([events-service.js](../../lib/services/events-service.js)):
   functions to list, range-query, create, update, delete, and fetch-by-id events.
3. **Queue service** ([queue-service.js](../../lib/services/queue-service.js)):
   add, list, update, delete, mark-scheduled, and the fuzzy auto-match used by chat.
4. **Auth service** ([auth-service.js](../../lib/services/auth-service.js)):
   sign up/in/out, OAuth, password reset/update, profile update (used by the UI).
5. **Validators** ([event-validator.js](../../lib/validators/event-validator.js)):
   Zod schemas + the `validateToolCall` dispatcher shared with the AI path.
6. **Event endpoints** ([events/route.js](../../app/api/events/route.js),
   [events/[id]/route.js](../../app/api/events/[id]/route.js)):
   GET list, POST create (with conflict check), PATCH update, DELETE.
7. **Queue endpoints** ([queue/route.js](../../app/api/queue/route.js),
   [queue/[id]/route.js](../../app/api/queue/[id]/route.js),
   [queue/schedule/route.js](../../app/api/queue/schedule/route.js)).
8. **Preferences** ([preferences/route.js](../../app/api/preferences/route.js)),
   **chat history** ([chat/history/route.js](../../app/api/chat/history/route.js)),
   **transcribe** ([transcribe/route.js](../../app/api/transcribe/route.js)),
   **analytics** ([analytics/route.js](../../app/api/analytics/route.js)),
   **health** ([health/route.js](../../app/api/health/route.js)).

---

## 4. The files you wrote — explained in detail

### 4.1 [lib/auth/get-user-from-request.js](../../lib/auth/get-user-from-request.js) — the auth gate
This runs at the top of nearly every endpoint. It is the security foundation of the
whole API.
```js
export async function getUserFromRequest(request) {
  const authHeader = request.headers.get('authorization') || request.headers.get('Authorization')
  if (!authHeader || !authHeader.startsWith('Bearer ')) return { success: false, error: 'Missing authorization token' }
  if (!supabaseAdmin) return { success: false, error: 'Server auth is not configured' }

  const token = authHeader.slice('Bearer '.length).trim()
  const { data, error } = await supabaseAdmin.auth.getUser(token)
  if (error || !data?.user) return { success: false, error: 'Invalid or expired token' }

  return { success: true, userId: data.user.id, user: data.user }
}
```
- Reads the `Authorization: Bearer <token>` header (case-insensitive).
- `supabaseAdmin.auth.getUser(token)` asks Supabase to **verify** the token and
  return the user it belongs to. If the token is fake or expired, this fails.
- The returned `userId` is **derived from the verified token**, never from anything
  the browser claims. This is the core rule: *the client cannot impersonate another
  user.* Always say this.

### 4.2 [lib/validators/event-validator.js](../../lib/validators/event-validator.js) — Zod schemas
Defines the rules for valid tool/endpoint input. A reusable custom type first:
```js
const isoDateString = z.string()
  .refine((val) => !isNaN(new Date(val).getTime()), { message: "Must be a valid datetime string" })
  .transform((val) => new Date(val).toISOString())
```
- `.refine(...)` rejects anything that isn't a parseable date.
- `.transform(...)` normalizes it to a canonical ISO string. Validation *and*
  cleaning in one.

```js
export const createEventSchema = z.object({
  title: z.string().min(1, "Title is required").max(200, "Title too long"),
  start_time: isoDateString,
  end_time: isoDateString,
  description: z.string().max(1000).optional(),
  location: z.string().max(200).optional()
}).refine((data) => new Date(data.end_time) > new Date(data.start_time), {
  message: "End time must be after start time", path: ["end_time"]
})
```
- Each field has rules (required, length limits, optional).
- The object-level `.refine` enforces a **cross-field** rule (end after start) — Zod
  can validate relationships, not just single fields.
- `updateEventSchema` makes fields optional and requires a UUID `event_id`.
  `deleteEventSchema` and `addToQueueSchema` (with `duration_minutes` 1–480 and a
  `priority` enum) round out the set.

```js
export function validateToolCall(toolName, args) {
  const schemas = { create_event: createEventSchema, update_event: updateEventSchema, delete_event: deleteEventSchema, add_to_queue: addToQueueSchema }
  const schema = schemas[toolName]
  if (!schema) return { success: false, error: `Unknown tool: ${toolName}` }
  try {
    return { success: true, data: schema.parse(args) }
  } catch (error) {
    return { success: false, error: error.errors?.map(e => `${e.path.join('.')}: ${e.message}`).join(', ') || error.message }
  }
}
```
- One dispatcher that both the **AI path** (`app/api/chat/route.js`) and your
  **REST endpoints** call. It picks the right schema, parses, and returns either
  clean `data` or a readable error string. This single function is why manual and AI
  writes are validated identically.

### 4.3 [lib/services/events-service.js](../../lib/services/events-service.js) — event data access
Every function returns `{ success, data }` or `{ success: false, error }` and is
scoped to `user_id`. Representative examples:

```js
export async function createEvent(userId, eventData) {
  const { data, error } = await supabaseAdmin
    .from('events')
    .insert({
      user_id: userId,
      title: eventData.title,
      start_time: eventData.start_time,
      end_time: eventData.end_time,
      description: eventData.description || null,
      location: eventData.location || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
    .select().single()
  if (error) return { success: false, error: error.message }
  return { success: true, data }
}
```
- `.from('events').insert({...})` builds the SQL insert; `.select().single()` returns
  the inserted row as one object.
- `user_id: userId` ties the row to the authenticated user.
- `|| null` turns missing optional fields into explicit nulls.

```js
export async function updateEvent(userId, eventId, updates) {
  const { data, error } = await supabaseAdmin
    .from('events').update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', eventId).eq('user_id', userId)   // <-- both filters
    .select().single()
  if (!data) return { success: false, error: 'Event not found or access denied' }
  return { success: true, data }
}
```
- **Two filters**: `.eq('id', eventId)` *and* `.eq('user_id', userId)`. The second is
  a security check — you can only update an event that is yours. Even if someone
  guessed another user's event id, the `user_id` filter makes the update affect zero
  rows.
- `getAllEventsInRange` / `getEventsAround` do range queries used by both the
  calendar and the AI context; `deleteEvent` and `getEventById` round it out.

### 4.4 [lib/services/queue-service.js](../../lib/services/queue-service.js) — queue data access
CRUD for queue items plus two smart functions:
- `getQueueItems` lists `pending` items ordered by priority then age.
- `markQueueItemScheduled(userId, queueId, eventId)` flips an item to `scheduled`
  and links the created event.
- **`findAndMarkMatchingQueueItem(userId, eventTitle, eventId)`** — the clever one,
  called from chat after an event is created:
```js
const normalize = (s) => (s || '').trim().toLowerCase()
const target = normalize(eventTitle)
const queueItem = queueItems.find((item) => {
  const t = normalize(item.title)
  if (!t || !target) return false
  if (t === target) return true
  const [shorter, longer] = t.length <= target.length ? [t, target] : [target, t]
  return shorter.length >= 4 && longer.includes(shorter)
})
```
It auto-resolves a queued plan when the user finally schedules it, but **only on a
confident match**: exact (normalized) equality, or one title containing the other
*and* the shorter one being at least 4 characters. The length guard avoids
mistakenly matching on tiny words. Explain this as "fuzzy but careful matching."

### 4.5 [app/api/events/route.js](../../app/api/events/route.js) — list & create
```js
export async function GET(request) {
  const auth = await getUserFromRequest(request)
  if (!auth.success) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const days = parseInt(new URL(request.url).searchParams.get('days') || '30')
  const result = await getEventsAround(auth.userId, 7, days)   // 7 days of past too
  return NextResponse.json({ events: result.data || [], count: result.data?.length || 0 })
}
```
- Reads `?days=` from the query string; includes 7 days of past events so the
  calendar's week view can render them.

```js
export async function POST(request) {
  const auth = await getUserFromRequest(request)
  if (!auth.success) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { force, ...eventData } = await request.json()
  const validation = validateToolCall('create_event', eventData)
  if (!validation.success) return NextResponse.json({ error: validation.error }, { status: 400 })

  if (!force) {
    const check = await resolveConflict(auth.userId, validation.data.start_time, validation.data.end_time)
    if (!check.ok) return NextResponse.json({ error: 'conflict', conflict: check.conflict, suggested_slot: check.suggested_slot }, { status: 409 })
  }

  const result = await createEvent(auth.userId, validation.data)
  return NextResponse.json({ success: true, event: result.data }, { status: 201 })
}
```
- Reuses `validateToolCall('create_event', ...)` — the *same* validation as the AI
  path.
- The `force` flag: normally we check conflicts and return **409** with a suggested
  slot; if the user clicked "Book anyway", the UI re-sends with `force: true` to
  skip the check. This is the contract behind the dialog's conflict UI.
- Returns **201 Created** on success — correct REST semantics.

### 4.6 [app/api/events/[id]/route.js](../../app/api/events/[id]/route.js) — update & delete one
- `PATCH` reads the `[id]` from `params`, validates `{ event_id: id, ...updates }`,
  and — for a **partial** time change — fetches the existing event to fill in
  whichever of start/end wasn't provided before conflict-checking (excluding the
  event itself via `excludeEventId`). On conflict → 409.
- `DELETE` simply removes the user's event by id.
- Note `const { id } = await params` — in current Next.js, `params` is awaited.

### 4.7 [app/api/queue/...](../../app/api/queue/) — queue endpoints
- `queue/route.js` `GET` lists pending items.
- `queue/[id]/route.js` `PATCH` does **two jobs**: if `body.action ===
  'mark_scheduled'` it marks the item scheduled; otherwise it validates fields with
  a local `queueUpdateSchema` (`safeParse`) and updates them. `DELETE` removes an
  item.
- `queue/schedule/route.js` `POST` is the "turn a plan into an event" endpoint:
  validate as a `create_event`, conflict-check (unless `force`), create the event,
  then `markQueueItemScheduled` to link them. Used by the Schedule dialog and
  "Schedule All".

### 4.8 [app/api/preferences/route.js](../../app/api/preferences/route.js)
`GET` returns the user's preferences (with defaults); `PUT` validates with a Zod
schema (timezone, `HH:MM` work hours via regex, duration 5–480, a free-form
`preferences` object) and upserts them. Powers the Profile page.

### 4.9 [app/api/chat/history/route.js](../../app/api/chat/history/route.js)
`GET` returns the active session's last 50 messages (so the chat survives reload);
`DELETE` calls `clearActiveSessions` to **archive** (not delete) the conversation —
preserving the audit trail.

### 4.10 [app/api/transcribe/route.js](../../app/api/transcribe/route.js)
Accepts an uploaded audio file (`multipart/form-data`), rate-limits per user
(40/min), rejects clips under 800 bytes as empty, and calls `transcribeAudio` to get
text back. This is what makes voice input work.

### 4.11 [app/api/analytics/route.js](../../app/api/analytics/route.js)
Aggregates the `ai_actions` audit log for the user over N days: total actions,
success rate, intent breakdown (with average confidence), per-tool usage, validation
vs execution failures, and recent errors. A read-only reporting endpoint over the
data the AI path writes.

### 4.12 [app/api/health/route.js](../../app/api/health/route.js)
A monitoring endpoint: pings Supabase and OpenAI and returns `healthy`/`degraded`
with per-service status (200 or 503). Useful for deployment checks.

### 4.13 [lib/services/auth-service.js](../../lib/services/auth-service.js)
Thin wrappers over Supabase Auth used by the UI: `signUp`, `signIn`, `signOut`,
`getCurrentUser`, `getSession`, `resetPassword`, `updatePassword`, `updateProfile`,
`signInWithProvider` (Google/GitHub OAuth), and `onAuthStateChange`. Each returns the
`{ success, ... }` shape so the pages can show errors cleanly.

---

## 5. Anything else you should be ready to answer

**Q: Why is there a service layer separate from the routes?**
So the database logic is written once and reused. The AI orchestrator and the REST
routes both call the same `createEvent`/`addToQueue` functions. Routes handle HTTP;
services handle data.

**Q: How do you make sure a user can't touch another user's data?**
Every endpoint authenticates via `getUserFromRequest` and every query filters by
`user_id`. An update/delete with the wrong owner simply matches zero rows. Plus the
database has Row-Level Security as a second wall (Arbio's work).

**Q: What does the 409 `force` flow do?**
On a conflicting create/update we return 409 with the conflicting event and a
suggested free slot. The UI shows "Use it" / "Book anyway"; "Book anyway" re-sends
with `force: true`, which skips the conflict check.

**Q: Why validate with Zod if the database also has constraints?**
Defense in depth and better errors. Zod rejects bad input early with a clear message
("Title too long") before a DB round-trip; the DB constraints are the last line of
defense. The same `validateToolCall` is reused by the AI path so both are consistent.

**Q: What's the difference between PATCH and PUT here?**
PATCH = partial update (events, queue items — only the provided fields change). PUT =
replace/save the whole preferences object. Both are guarded by validation.

**Q: How is `[id]` read from the URL?**
The folder `[id]` is a dynamic segment; the handler receives `{ params }` and does
`const { id } = await params`.

**Q: Why archive chat history instead of deleting it?**
To keep the auditable trail intact. "Clear chat" flips the session to `archived`;
the messages and action logs remain in the database.

**Files most associated with you:** [app/api/events/](../../app/api/events/),
[app/api/queue/](../../app/api/queue/),
[app/api/preferences/route.js](../../app/api/preferences/route.js),
[app/api/chat/history/route.js](../../app/api/chat/history/route.js),
[app/api/transcribe/route.js](../../app/api/transcribe/route.js),
[app/api/analytics/route.js](../../app/api/analytics/route.js),
[app/api/health/route.js](../../app/api/health/route.js),
[lib/services/events-service.js](../../lib/services/events-service.js),
[lib/services/queue-service.js](../../lib/services/queue-service.js),
[lib/services/auth-service.js](../../lib/services/auth-service.js),
[lib/validators/event-validator.js](../../lib/validators/event-validator.js),
[lib/auth/get-user-from-request.js](../../lib/auth/get-user-from-request.js).
