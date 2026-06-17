# Bjorni Zemani — Section C: Reflection & Technical Understanding

*Role: Backend Developer (AI pipeline & core logic). Answers center on the chat
orchestrator, the AI layer, and the scheduling engine.*

---

## a) SDLC Application [5 marks]

**1. How did your team apply each SDLC phase, with examples?**
- **Planning / Requirements:** We specified the AI behaviour — understand a request,
  consider the existing schedule, act through safe tools, never double-book, log
  everything.
- **Analysis / Design:** I designed the AI pipeline: one GPT-4o call with four
  tools, a context builder that summarizes the calendar, a Zod validation step, a
  shared conflict engine, and audit logging. I also designed the prompt contract
  ("times are LOCAL, never append Z").
- **Implementation:** I built `app/api/chat/route.js` (the orchestrator),
  `tool-definitions.js`, `openai-client.js`, `context-builder.js`,
  `scheduling/conflict.js`, `datetime.js`, and `rate-limit.js`.
- **Testing:** Scenario scripts (`scripts/test-chat.js`, `test-queue-flow.js`) and
  manual chats covering create/move/delete/queue, conflicts, and timezones.
- **Deployment:** Configured the OpenAI key server-side and confirmed via
  `/api/health`.
- **Maintenance:** Tuned the prompt, added the whisper transcription fallback, and
  hardened error handling so failures never crash a request.

**2. Most demanding phase?**
**Implementation**, specifically making the AI's output *trustworthy*. The model is
non-deterministic, so the demanding part was defensive coding: parsing tool
arguments safely, converting timezones ourselves, validating before executing, and
logging every branch. Strategy: I treated the AI as an untrusted input source and
wrapped every step in the `{ success, error }` result shape so one bad response could
never take down the endpoint.

**3. A moment you had to pivot.**
I started with a **two-step flow**: call `classifyIntent` (gpt-4o-mini, JSON mode) to
get the intent, then a second call to act. I pivoted to a **single tool-calling
completion**. Cause: the extra call added latency and cost and could contradict the
action call. I kept the intent taxonomy in `intent-detector.js` and now derive the
logged intent from the chosen tool via the `TOOL_INTENT` map — same audit value,
half the AI calls.

**4. Phase with the greatest influence?**
**Design.** The decision to use **tool-calling with server-side validation** is the
backbone of the product. It's why the AI is both capable and safe: it can act, but
only through four validated, conflict-checked, logged functions. That single design
choice shaped the orchestrator, the validators, the services, and even the UI's 409
conflict flow.

**5. One phase to revisit and improve?**
**Testing.** I'd add unit tests for the deterministic core — `checkForTimeConflict`,
`findNextAvailableSlot`, and especially `zonedTimeToUtc` across DST boundaries — plus
mocked-OpenAI integration tests for the orchestrator. These are pure functions that
are easy to test and high-risk if wrong.

---

## b) UML / Class Diagram [10 marks]

**1. Structure of the class diagram.**
My slice is the **logic layer**:
- `ChatOrchestrator` (the `/api/chat` handler) — coordinates everything.
- `OpenAIClient` — `createChatCompletion()`, `transcribeAudio()`, `classifyIntent()`.
- `ContextBuilder` — `buildAIContext()`, `formatContextForPrompt()`,
  `checkForTimeConflict()`, `findNextAvailableSlot()`.
- `ConflictEngine` (`scheduling/conflict.js`) — `resolveConflict()`.
- `ToolValidator` (`event-validator.js`) — `validateToolCall()`.
- `ToolDefinitions` — the four tool schemas + system prompt.
`ChatOrchestrator` *uses* all of these plus the service classes. The methods reflect
a one-directional pipeline: validate → convert → check → execute → log.

**2. One class explained — `ChatOrchestrator`.**
It's the conductor. It authenticates, rate-limits, builds context (via
`ContextBuilder` and the services), calls `OpenAIClient` once with `ToolDefinitions`,
then for each tool call uses `ToolValidator`, `ContextBuilder`'s conflict check, the
service classes to execute, and `AiService` to log. It interacts with nearly every
other class but contains little logic itself — it *orchestrates*. That keeps each
collaborator single-purpose and testable.

**3. Did the class diagram change?**
Yes — the biggest change was removing the mandatory `IntentClassifier` step from the
main path after the single-call pivot. The class still exists as a utility, but
`ChatOrchestrator` no longer depends on it at runtime. I also factored the conflict
logic into a shared `ConflictEngine` so the calendar and queue APIs reuse the exact
same rules as chat.

**4. One key design decision.**
**Separating "the model proposes" from "the server disposes."** The AI only returns
tool-call *requests*; `ToolValidator` and `ChatOrchestrator` decide whether to run
them. Necessary because LLM output is untrusted; it improved maintainability because
all four tools share one validate→execute→log path, so adding a tool or a rule
happens in one place.

**5. Improvements to the architecture.**
Extract a dedicated `SchedulingService` that owns *all* conflict/free-slot logic
(currently split across `context-builder.js` and `scheduling/conflict.js`), introduce
an interface so `OpenAIClient` could be swapped for another provider, and add a
retry/back-off wrapper around the model call. TypeScript across these boundaries
would make the contracts explicit.

---

## c) Technologies & Project Details [10 marks]

**1. Core technologies and why.**
- **OpenAI gpt-4o** with **function/tool calling** — gives structured, executable
  output instead of free text; the foundation of safe AI actions.
- **Next.js route handlers** — run the orchestrator server-side, close to the DB and
  with the secret API key never exposed to the browser.
- **Zod** — runtime validation of untrusted AI arguments.
- **`Intl.DateTimeFormat`** (built-in) — DST-aware timezone math, no extra
  dependency.
- **Supabase service client** — to read context and write the audit log.

**2. A technical challenge and how we resolved it.**
**Timezone correctness.** Events were saved an hour off, worse around DST. We
diagnosed it by testing "schedule X at 9pm" and watching the stored instant drift.
The fix was a contract change plus a function: the AI emits **local wall-clock time
with no suffix**, the browser sends its IANA zone, and `zonedTimeToUtc()` converts
deterministically — it even refines once across DST edges using `Intl`. We stopped
relying on the model for math it isn't reliable at.

**3. A feature/module I was responsible for.**
The **chat orchestrator + conflict protection**. Design process: a strict linear
pipeline where each step can fail safely; conflict detection *before* any create or
move, returning a suggested free slot instead of double-booking. I ensured it worked
in the broader system by reusing the same `validateToolCall` as the REST API and the
same conflict engine as the calendar/queue, and by logging every action so the
analytics endpoint and audit trail stay populated.

**4. A tool that was harder than expected.**
**LLM tool-calling reliability.** The model sometimes invented event ids or appended
`Z` to times. I overcame it through **prompt engineering** (id-prefixed schedule
context, explicit "use the exact id or ask to clarify", "times are LOCAL") *and*
code-level guards (timezone conversion and Zod validation on our side), so even an
imperfect model output is corrected or safely rejected.

**5. With more time/resources, what would you explore?**
Streaming responses for snappier replies; a multi-turn tool loop (let the model
read tool results and continue); embedding-based retrieval over a longer history;
a provider-agnostic client; and a Redis-backed rate limiter for horizontal scaling.
