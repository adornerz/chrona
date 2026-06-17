# Bjorni Zemani — Backend Developer (AI pipeline & core logic)

> Your job at the presentation: explain **the brain of Chrona** — how a sentence
> becomes a validated, conflict-checked, logged calendar action. You own the chat
> orchestrator and the whole AI layer: prompts, tools, context building, the OpenAI
> client, the conflict engine, timezone conversion, and rate limiting.

---

## 1. How the system works (from scratch — know this cold)

### 1.1 What Chrona is
An AI scheduling assistant. The user types plain English; the system understands
the intent, reads their calendar for context, and performs the right calendar
action through **safe, validated tools** — never by letting the AI write to the
database directly. Your part is everything between "message received" and "action
executed and logged."

### 1.2 Core terms explained
- **LLM (Large Language Model)** — an AI model (we use OpenAI's **GPT-4o**) that
  predicts text. Given a conversation, it produces a reply. It can also be told
  about **tools** it may call.
- **Tool calling / function calling** — we hand GPT-4o a list of functions it's
  allowed to request (`create_event`, `update_event`, `delete_event`,
  `add_to_queue`), each with a described set of parameters. The model doesn't run
  them; it **returns a structured request** ("call `create_event` with these
  args"). Our server decides whether to actually run it.
- **System prompt** — a hidden instruction message that sets the AI's role and
  rules ("You are Chrona… always use tools… times are local…").
- **Context** — a compact, generated summary of the user's current schedule,
  timezone, work hours, and any existing conflicts, injected into the prompt so the
  AI makes good decisions.
- **Intent** — what the user wants (CREATE_EVENT, MOVE_EVENT, DELETE_EVENT,
  QUERY_SCHEDULE, ADD_TO_QUEUE). We log it for the audit trail; it's *derived from
  which tool the model picked*.
- **Validation** — checking the AI's tool arguments against strict rules (with
  **Zod**) before touching the database.
- **Conflict detection** — checking whether a new event overlaps an existing one,
  and if so, suggesting the next free slot instead of double-booking.
- **Rate limiting** — capping how many requests a user can make per minute so the
  paid OpenAI key can't be drained.
- **Timezone conversion** — the AI emits *local wall-clock* times; we convert them
  to absolute **UTC** instants before storing.

### 1.3 The pipeline you built (the money slide)
For a single chat message, `app/api/chat/route.js` runs this pipeline:
1. **Authenticate** — verify the token, get the real `userId`.
2. **Rate-limit** — `chat:<userId>`, 20 requests/60s. Over the limit → HTTP 429.
3. **Validate input** — must have a non-empty `message` string.
4. **Session** — find or create the user's active `ai_session`; store their message.
5. **Gather context** — load upcoming events + preferences (in parallel), build the
   AI context, and pull the last 10 messages for conversational memory.
6. **One GPT-4o completion** — system prompt + context + history + new message +
   the four tools. The single call does *both* "understand" and "decide to act."
7. **For each tool call the model returned:**
   a. Parse its JSON arguments.
   b. Convert local times → UTC.
   c. Validate with Zod.
   d. For `create_event`: check conflicts; if it overlaps, **don't book** — suggest
      the next free slot.
   e. Execute against the database via the service layer.
   f. **Log** the action (and a step log) to `ai_actions` / `ai_action_logs`.
8. **Respond** — the assistant message, the executed actions, and any warnings.

---

## 2. Your role: Backend Developer (AI pipeline & business logic)

You implement the **server-side intelligence**: how Chrona talks to OpenAI, what
the AI is allowed to do, how its output is made safe, and the scheduling rules
(conflicts, free-slot search, timezones). You don't write database tables (that's
Arbio) or the React UI (that's Ador/Dezi) — you write the logic that connects a
human sentence to a correct, safe action.

### What you must generally know about this role
- How an LLM tool-calling round-trip works (request → tool calls → execute →
  respond).
- Why we **never** trust the model for security or correctness: we validate, we
  convert timezones ourselves, we check conflicts ourselves, we log everything.
- How asynchronous JavaScript works (`async/await`, `Promise.all`) — the pipeline is
  full of awaited calls.
- The `{ success, data, error }` result convention used across the backend.

---

## 3. Your specific tasks (step by step)

1. **Design the tool schema** ([tool-definitions.js](../../lib/ai/tool-definitions.js)):
   describe the four tools and write the system prompt, especially the strict
   "times are LOCAL, never append Z" instruction.
2. **Wrap the OpenAI SDK** ([openai-client.js](../../lib/ai/openai-client.js)):
   one helper for chat completions, one for audio transcription, and a JSON intent
   classifier — each returning the standard result shape and never throwing.
3. **Build the context** ([context-builder.js](../../lib/ai/context-builder.js)):
   turn raw events + preferences into a prompt-ready summary; implement
   `checkForTimeConflict` and `findNextAvailableSlot`.
4. **Write the orchestrator** ([app/api/chat/route.js](../../app/api/chat/route.js)):
   the full pipeline above.
5. **Solve timezones** ([datetime.js](../../lib/utils/datetime.js)
   `zonedTimeToUtc`): DST-safe conversion of wall-clock → UTC.
6. **Protect the key** ([rate-limit.js](../../lib/utils/rate-limit.js)):
   in-memory sliding-window limiter.
7. **Provide the AI config** ([ai-config.js](../../lib/config/ai-config.js)) and
   intent constants ([intent-detector.js](../../lib/ai/intent-detector.js)).
8. **Share the conflict engine** ([scheduling/conflict.js](../../lib/scheduling/conflict.js))
   so chat, calendar, and queue all reuse the same logic.

---

## 4. The files you wrote — explained in detail

### 4.1 [lib/ai/tool-definitions.js](../../lib/ai/tool-definitions.js) — what the AI may do

`toolDefinitions` is an array of four tool specs in OpenAI's function-calling
format. Each has a `name`, a `description` (the AI reads this to decide *when* to use
it), and a JSON-Schema `parameters` block listing properties, types, and which are
`required`.

```js
{
  type: "function",
  function: {
    name: "create_event",
    description: "Create a new calendar event ...",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string", description: "The title/name of the event" },
        start_time: { type: "string", description: "Local wall-clock start time ... WITHOUT any timezone suffix. Format: YYYY-MM-DDTHH:mm:ss ... Do NOT append 'Z' or convert to UTC ..." },
        end_time: { type: "string", description: "Local wall-clock end time ... Must be after start_time." },
        description: { type: "string", ... },
        location: { type: "string", ... }
      },
      required: ["title", "start_time", "end_time"]
    }
  }
}
```
- The **descriptions are engineering, not decoration** — they're how you steer the
  model. The repeated "Local wall-clock… do NOT append 'Z'" is the single most
  important instruction in the whole app, because it lets *us* own the timezone math
  instead of hoping the AI gets it right.
- `update_event` requires only `event_id` (everything else optional → partial
  updates). `delete_event` needs `event_id`. `add_to_queue` requires `title`,
  `duration_minutes`, and `priority` (an `enum` of low/medium/high).

The **system prompt** sets the persona and rules. The crucial lines:
```
6. Use tools to execute calendar actions - NEVER just describe what should happen
...
IMPORTANT — times are LOCAL: All datetime values ... must be the user's local
wall-clock time with NO timezone suffix (e.g. 9PM today -> 2026-06-17T21:00:00).
Never append 'Z' and never convert to UTC — the system applies the user's timezone
for you.
```
"NEVER just describe" forces it to actually call tools rather than reply "sure, I'll
add that." The timezone rule is the contract your `zonedTimeToUtc` relies on.

### 4.2 [lib/ai/openai-client.js](../../lib/ai/openai-client.js) — the OpenAI wrapper

```js
export const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

export async function createChatCompletion(messages, tools = null, options = {}) {
  const params = {
    model: options.model || 'gpt-4o',
    messages,
    temperature: options.temperature || 0.7,
    max_tokens: options.max_tokens || 1000,
    ...options
  }
  if (tools && tools.length > 0) {
    params.tools = tools
    params.tool_choice = options.tool_choice || 'auto'
  }
  try {
    const response = await openai.chat.completions.create(params)
    return { success: true, data: response }
  } catch (error) {
    console.error('OpenAI API error:', error)
    return { success: false, error: error.message }
  }
}
```
- At import time we throw if `OPENAI_API_KEY` is missing — fail fast.
- `temperature` controls randomness/creativity (0 = deterministic, 1 = creative);
  0.7 is a friendly-but-focused middle.
- `tool_choice: 'auto'` lets the model decide whether to call a tool or just talk.
- The `try/catch` returns `{ success, error }` instead of throwing, so the
  orchestrator can handle failures gracefully (it returns HTTP 502 if this fails).

`transcribeAudio(buffer, filename, mimeType)` powers voice: it uploads the audio to
OpenAI's transcription model (`gpt-4o-mini-transcribe`) and **falls back to
`whisper-1`** if the newer model is unavailable — a nice resilience touch.

`classifyIntent(userMessage)` is a separate JSON-mode classifier (using
`gpt-4o-mini`, cheaper) that returns a strict `{ intent, confidence, entities }`
object. *Note for honesty in the presentation:* the live chat path no longer makes a
separate classification call — it derives the intent from whichever tool the model
chose (see `TOOL_INTENT` in the route). This classifier remains as a standalone
utility and documents the intent taxonomy.

### 4.3 [lib/ai/context-builder.js](../../lib/ai/context-builder.js) — situational awareness + conflict math

**`buildAIContext({ events, userTimezone, userPreferences })`** produces the object
that becomes the AI's "what's going on" briefing:
- Filters to **upcoming** events (`start_time >= now`), sorts them, keeps the first
  20, and maps each to `{ id, title, start, end, location }`.
- Builds `eventsSummary`: a human-readable list where **each line is prefixed with
  the event's `[id:]`** — so the AI can pass the correct id to `update_event` /
  `delete_event`.
- Runs `detectConflicts` to flag overlaps already in the schedule.

**`formatContextForPrompt(context)`** renders that into the text block injected into
the system message — current time, timezone, work hours, the id-prefixed schedule,
and a reminder: *"To modify or remove an event you MUST reference its exact id …; if
the event is not in the list, ask the user to clarify rather than guessing an id."*
That instruction prevents the AI from inventing ids.

**`checkForTimeConflict(newStart, newEnd, existingEvents)`** — the overlap test:
```js
const hasConflict = newStartTime < existingEnd && newEndTime > existingStart
```
Two intervals overlap iff each starts before the other ends. It accepts both
context-shaped (`start`/`end`) and DB-shaped (`start_time`/`end_time`) events via
`event.start ?? event.start_time`, so it works everywhere.

**`findNextAvailableSlot(durationMinutes, existingEvents, fromTime, options)`** —
the suggestion engine:
```js
let cursor = new Date(Math.ceil(new Date(fromTime).getTime() / stepMs) * stepMs)
const deadline = new Date(cursor.getTime() + horizonMs)
while (cursor < deadline) {
  const hour = cursor.getHours()
  const slotEnd = new Date(cursor.getTime() + durationMs)
  const withinWorkHours = hour >= workHoursStart && slotEnd.getHours() <= workHoursEnd && slotEnd.getDate() === cursor.getDate()
  if (withinWorkHours) {
    const { has_conflict } = checkForTimeConflict(cursor.toISOString(), slotEnd.toISOString(), existingEvents)
    if (!has_conflict) return { start_time: cursor.toISOString(), end_time: slotEnd.toISOString() }
  }
  cursor = new Date(cursor.getTime() + stepMs)
}
return null
```
- Rounds the start up to the next 15-minute boundary, then scans forward in
  15-minute steps up to 14 days.
- Only accepts slots **inside work hours** and **not spilling into the next day**.
- Returns the first conflict-free slot, or `null` if none found in the horizon.
- `parseHour('09:00', 9)` turns the stored `HH:MM` work-hours string into an integer.

### 4.4 [app/api/chat/route.js](../../app/api/chat/route.js) — the orchestrator (centerpiece)

Walk the examiner through these blocks:

**Auth + rate limit + input**
```js
const auth = await getUserFromRequest(request)
if (!auth.success) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
const userId = auth.userId

const limit = rateLimit(`chat:${userId}`, { limit: 20, windowMs: 60_000 })
if (!limit.allowed) return NextResponse.json({ error: '...' }, { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } })

const { message } = await request.json()
if (!message || typeof message !== 'string') return NextResponse.json({ error: 'Missing required field: message' }, { status: 400 })
```

**Session + context (note `Promise.all` for parallelism)**
```js
const session = (await createOrGetSession(userId)).data
await storeMessage(session.id, 'user', message)

const [eventsResult, preferencesResult] = await Promise.all([
  getEventsAround(userId, 0, 30),
  getUserPreferences(userId)
])
const userTimezone = requestTimezone || preferences.timezone || 'UTC'
const context = buildAIContext({ events, userTimezone, userPreferences: preferences })

const conversationHistory = (recentMessages).map((msg) => ({ role: msg.role, content: msg.content }))
const messages = [
  { role: 'system', content: `${systemPrompt}\n\n${formatContextForPrompt(context)}` },
  ...conversationHistory,
  { role: 'user', content: message }
]
```
- `Promise.all` fetches events and preferences **at the same time** instead of one
  after the other — faster.
- Timezone preference order: **request** (browser's live zone) → stored preference →
  UTC.
- The final `messages` array is exactly what OpenAI expects: system, then history,
  then the new user turn.

**The single completion + deriving intent**
```js
const completionResult = await createChatCompletion(messages, toolDefinitions, { model: 'gpt-4o', temperature: 0.7 })
if (!completionResult.success) return NextResponse.json({ error: '...' }, { status: 502 })

const aiResponse = completionResult.data.choices[0].message
const toolCalls = aiResponse.tool_calls || []
const intent = toolCalls.length ? (TOOL_INTENT[toolCalls[0].function.name] || 'UNKNOWN') : 'QUERY_SCHEDULE'
const confidence = toolCalls.length ? 1 : 0.6
```
- `TOOL_INTENT` maps the chosen tool to a logged intent name. If there are no tool
  calls, the user was just asking a question → `QUERY_SCHEDULE`.

**Per tool-call loop (the safety core)**
```js
for (const toolCall of toolCalls) {
  const toolName = toolCall.function.name
  let toolArgs
  try { toolArgs = JSON.parse(toolCall.function.arguments) }
  catch { warnings.push(`Action "${toolName}" had malformed arguments and was skipped.`); continue }

  for (const field of ['start_time', 'end_time', 'suggested_time']) {
    if (typeof toolArgs[field] === 'string' && toolArgs[field]) {
      const utc = zonedTimeToUtc(toolArgs[field], userTimezone)
      if (utc) toolArgs[field] = utc
    }
  }

  const validationResult = validateToolCall(toolName, toolArgs)
  if (!validationResult.success) { /* log validation_failed + warn */ continue }
  const validatedArgs = validationResult.data
  ...
}
```
- The model's arguments arrive as a **JSON string**; we parse it (guarding against
  malformed JSON).
- We convert every datetime field from the user's local time to **UTC** using
  `zonedTimeToUtc` — this is where the "times are LOCAL" contract is honoured.
- We **validate** with Zod before doing anything; failures are logged and turned
  into a friendly warning, and we `continue` to the next tool call.

**Executing `create_event` with conflict protection**
```js
case 'create_event': {
  const conflict = checkForTimeConflict(validatedArgs.start_time, validatedArgs.end_time, context.upcoming_events)
  if (conflict.has_conflict) {
    const suggested = findNextAvailableSlot(durationMinutes, context.upcoming_events, new Date(validatedArgs.start_time), { workHoursStart, workHoursEnd })
    executionResult = { success: false, error: 'conflict', conflict: conflict.conflicting_event, suggested_slot: suggested }
    warnings.push(`"${validatedArgs.title}" overlaps "${conflict.conflicting_event.title}", so I didn't book it.${suggestText}`)
    break
  }
  executionResult = await createEvent(userId, validatedArgs)
  if (executionResult.success && executionResult.data) {
    await findAndMarkMatchingQueueItem(userId, validatedArgs.title, executionResult.data.id)
  }
  break
}
```
- **Don't double-book**: on conflict we refuse and attach a suggested free slot;
  the user gets a warning instead of an overlapping event.
- After a successful create we call `findAndMarkMatchingQueueItem` — if this event
  fulfils a queued plan ("dentist appointment"), that queue item is auto-marked
  scheduled. Smart cross-feature integration.
- `update_event` strips `event_id` from the update payload; `delete_event` first
  fetches the event so the UI can show what was removed.

**Logging every action**
```js
const actionLog = await logAIAction({ session_id, user_message, detected_intent, intent_confidence, tool_name, tool_arguments, validation_result, execution_result, status: executionResult.success ? 'success' : 'execution_failed', ... })
if (actionLog.success) {
  await createActionLog(actionLog.data.id, { step: 'execution', status: ..., details: executionResult })
}
```
Every attempt — success or failure — is written to the audit tables. This is the
"every AI decision is logged" promise made real.

### 4.5 [lib/utils/datetime.js](../../lib/utils/datetime.js) — `zonedTimeToUtc` (DST-safe)
The model gives us `"2026-06-17T21:00:00"` meaning *9 PM on the user's clock*. We
must store the correct UTC instant.
```js
export function zonedTimeToUtc(value, timeZone = 'UTC') {
  const naive = String(value).replace(/(Z|[+-]\d{2}:?\d{2})$/, "")   // drop any suffix
  const provisional = new Date(naive + "Z")                          // pretend it's UTC
  let offset = zoneOffsetMs(provisional, timeZone)                   // how far the zone is from UTC then
  let utc = new Date(provisional.getTime() - offset)
  const refined = zoneOffsetMs(utc, timeZone)                        // re-check across DST edges
  if (refined !== offset) utc = new Date(provisional.getTime() - refined)
  return utc.toISOString()
}
```
- `zoneOffsetMs` uses `Intl.DateTimeFormat` to find the zone's offset at a given
  instant, so it's **DST-aware**.
- The double-check ("refine once") handles the rare case where the offset itself
  shifts around the conversion (daylight-saving boundaries).

### 4.6 [lib/utils/rate-limit.js](../../lib/utils/rate-limit.js) — protecting the key
```js
const buckets = new Map()
export function rateLimit(key, { limit = 20, windowMs = 60_000 } = {}) {
  const now = Date.now()
  const windowStart = now - windowMs
  const timestamps = (buckets.get(key) || []).filter((t) => t > windowStart)
  if (timestamps.length >= limit) {
    const retryAfterMs = timestamps[0] + windowMs - now
    return { allowed: false, retryAfterSeconds: Math.ceil(retryAfterMs / 1000) }
  }
  timestamps.push(now)
  buckets.set(key, timestamps)
  return { allowed: true, remaining: limit - timestamps.length }
}
```
A **sliding-window** limiter: per key (`chat:<userId>`), keep the timestamps of
recent requests, drop those older than the window, and reject if there are already
`limit` of them. It returns how long to wait (`Retry-After`). Honest caveat: it's
**in-memory per process**, so a multi-instance deploy would need Redis/Upstash — the
call site wouldn't change.

### 4.7 [lib/scheduling/conflict.js](../../lib/scheduling/conflict.js) — shared engine
`resolveConflict(userId, startTime, endTime, { excludeEventId })` is the reusable
version used by the **events**, **queue/schedule**, and **event-edit** APIs (Evelina's
routes). It loads the user's events, optionally excludes the event being edited (so
it doesn't conflict with itself), checks overlap, and if there's a conflict returns
the conflicting event plus a suggested slot. One engine → consistent behaviour
everywhere.

---

## 5. Anything else you should be ready to answer

**Q: Why one GPT-4o call instead of "classify intent, then act"?**
Tool calling already does both: the model picks a tool (the action) and fills the
arguments in a single round-trip. It's faster and cheaper, and we derive the logged
intent from the chosen tool (`TOOL_INTENT`). The separate classifier still exists as
a utility.

**Q: Why not let the AI write to the database?**
Safety and correctness. The AI can hallucinate. By restricting it to four
described tools, validating every argument with Zod, doing timezone conversion and
conflict checks ourselves, and logging everything, we keep full control. The AI
*proposes*; the server *disposes*.

**Q: How do you stop double-booking?**
`checkForTimeConflict` runs before any create/move. On overlap we refuse and call
`findNextAvailableSlot` to propose the next free time in work hours.

**Q: How are timezones handled end-to-end?**
The browser sends its IANA zone; the AI emits local wall-clock times with no suffix;
`zonedTimeToUtc` converts them to UTC (DST-safe) before storage; the DB stores
`TIMESTAMPTZ` (UTC); the UI converts back to local for display.

**Q: What if OpenAI is down or returns malformed args?**
A failed completion → HTTP 502 with a friendly message. Malformed tool JSON → that
call is skipped with a warning. Validation failure → logged as `validation_failed`
and turned into a warning. The request never crashes the server (everything returns
the result shape).

**Q: What's `temperature`?**
Randomness of the model's output. 0.7 keeps replies natural but still focused; the
old intent classifier used 0.3 for more deterministic JSON.

**Q: Where's the audit trail?**
`logAIAction` writes to `ai_actions` and `createActionLog` writes step detail to
`ai_action_logs` — every attempt, success or failure, with arguments and results.

**Files most associated with you:** [app/api/chat/route.js](../../app/api/chat/route.js),
[lib/ai/tool-definitions.js](../../lib/ai/tool-definitions.js),
[lib/ai/openai-client.js](../../lib/ai/openai-client.js),
[lib/ai/context-builder.js](../../lib/ai/context-builder.js),
[lib/ai/intent-detector.js](../../lib/ai/intent-detector.js),
[lib/config/ai-config.js](../../lib/config/ai-config.js),
[lib/scheduling/conflict.js](../../lib/scheduling/conflict.js),
[lib/utils/datetime.js](../../lib/utils/datetime.js),
[lib/utils/rate-limit.js](../../lib/utils/rate-limit.js).
