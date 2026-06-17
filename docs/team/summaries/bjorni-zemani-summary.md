# Bjorni Zemani — Summary (Backend Developer: AI pipeline & core logic)

**One line:** I built Chrona's brain — how a sentence becomes a validated,
conflict-checked, logged calendar action. Full guide:
[../bjorni-zemani.md](../bjorni-zemani.md).

### The system in 30 seconds
The user's message goes to `/api/chat`. I authenticate, rate-limit, load the user's
calendar as context, and make **one GPT-4o call** with four safe **tools**. The AI
returns tool calls; I parse them, convert local times → UTC, validate with Zod,
conflict-check, execute via the service layer, and log every step. The AI never
writes to the DB directly.

### The pipeline (memorize)
auth → rate-limit (20/min) → validate input → session + store message → load
events+prefs (`Promise.all`) → build context + history → **1 gpt-4o completion with
tools** → per tool call: parse args → wall-clock→UTC → Zod validate → (create:
conflict-check, suggest free slot) → execute → log to `ai_actions`/`ai_action_logs`
→ respond.

### My main files
- [app/api/chat/route.js](../../../app/api/chat/route.js) — the orchestrator.
- [lib/ai/tool-definitions.js](../../../lib/ai/tool-definitions.js) — the 4 tools +
  system prompt ("use tools, never just describe"; "times are LOCAL, no Z").
- [lib/ai/openai-client.js](../../../lib/ai/openai-client.js) — chat completion,
  audio transcription (+whisper fallback), JSON intent classifier.
- [lib/ai/context-builder.js](../../../lib/ai/context-builder.js) — schedule context;
  `checkForTimeConflict` (`newStart < existingEnd && newEnd > existingStart`),
  `findNextAvailableSlot` (15-min forward scan in work hours).
- [lib/utils/datetime.js](../../../lib/utils/datetime.js) — `zonedTimeToUtc`,
  DST-safe wall-clock → UTC.
- [lib/utils/rate-limit.js](../../../lib/utils/rate-limit.js) — in-memory sliding
  window.
- [lib/scheduling/conflict.js](../../../lib/scheduling/conflict.js) — shared engine
  reused by the REST APIs.

### Likely questions
- **One call vs classify-then-act?** Tool calling does both in one round-trip;
  logged intent is derived from the chosen tool. Cheaper/faster.
- **Why not let the AI hit the DB?** It can hallucinate. We restrict it to validated
  tools, do timezone/conflict logic ourselves, and log everything.
- **Stop double-booking?** Conflict check before create/move; suggest next free slot.
- **Timezones?** Browser sends IANA zone → AI emits local time → `zonedTimeToUtc`
  → DB stores UTC → UI converts back.
- **OpenAI down / bad args?** 502 on failed completion; malformed args skipped with a
  warning; validation failures logged + warned — never crashes.
- **`temperature`?** Output randomness; 0.7 for chat.
