# Evelina Eminaj — Summary (CRUD & API Developer, Backend Assistant)

**One line:** I built the REST API and the data-access layer — the endpoints the UI
calls, the service functions that query the database, and the validation + auth that
guard them. Full guide: [../evelina-eminaj.md](../evelina-eminaj.md).

### The system in 30 seconds
The manual screens (calendar, queue, profile) and the chat both go through my
endpoints. Each route: **authenticate → read input → validate (Zod) → call a service
function (scoped to the user) → respond with the right status code**. The AI
orchestrator also calls my service functions, so my code runs in both paths.

### My main files
- [lib/auth/get-user-from-request.js](../../../lib/auth/get-user-from-request.js) —
  verifies the Bearer token, returns the real `userId` (never trusts the client).
- [lib/validators/event-validator.js](../../../lib/validators/event-validator.js) —
  Zod schemas + `validateToolCall` (shared with the AI path).
- [lib/services/events-service.js](../../../lib/services/events-service.js) /
  [queue-service.js](../../../lib/services/queue-service.js) /
  [auth-service.js](../../../lib/services/auth-service.js) — DB queries, all returning
  `{success,data,error}`, all filtered by `user_id`.
- Endpoints: [events](../../../app/api/events/) (GET/POST/PATCH/DELETE, 409 on
  conflict), [queue](../../../app/api/queue/) (list/edit/delete/mark-scheduled),
  [queue/schedule](../../../app/api/queue/schedule/route.js),
  [preferences](../../../app/api/preferences/route.js),
  [chat/history](../../../app/api/chat/history/route.js) (archive, not delete),
  [transcribe](../../../app/api/transcribe/route.js),
  [analytics](../../../app/api/analytics/route.js),
  [health](../../../app/api/health/route.js).

### Concepts to mention
- **CRUD + HTTP**: GET/POST/PATCH/DELETE; 200/201/400/401/409/429/500.
- **Service layer**: data logic written once, reused by routes *and* the AI.
- **Two-filter security**: `.eq('id', …).eq('user_id', …)` — wrong owner → 0 rows.
- **Fuzzy match**: `findAndMarkMatchingQueueItem` auto-resolves a queued plan on a
  confident title match (exact, or contains with ≥4 chars).
- **`force` flow**: conflict → 409 + suggested slot → UI "Book anyway" re-sends with
  `force: true`.

### Likely questions
- **Why a separate service layer?** Reuse by both REST and AI; routes do HTTP,
  services do data.
- **Stop cross-user access?** Auth on every route + `user_id` filter + DB RLS.
- **Why Zod if the DB has constraints?** Defense in depth + clear early errors; same
  validator used by the AI path.
- **PATCH vs PUT?** PATCH = partial (events/queue); PUT = save whole preferences.
- **Why archive chat, not delete?** Keep the audit trail.
