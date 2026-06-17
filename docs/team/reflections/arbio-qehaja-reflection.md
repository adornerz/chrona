# Arbio Qehaja — Section C: Reflection & Technical Understanding

*Role: Database Designer. Answers focus on the data model, but cover the whole
project where asked.*

---

## a) SDLC Application [5 marks]

**1. How did your team apply each SDLC phase, with examples?**
- **Planning / Requirements:** We listed what data the app must remember: events,
  the AI conversation, an audit trail of AI decisions, a queue of plans, and
  per-user settings. That list became my table list.
- **Analysis / Design:** I designed the schema — tables, columns, types,
  relationships, constraints, indexes, Row-Level Security, and `updated_at`
  triggers — in `supabase/schema.sql`. The team reviewed it so the backend knew
  exactly what it was querying.
- **Implementation:** I wrote the SQL and we applied it in the Supabase SQL editor;
  the backend built service functions on top of it.
- **Testing:** We verified constraints (e.g. trying to create an event that ends
  before it starts is rejected), that RLS blocks cross-user access, and that the
  `/api/health` check connects to the database.
- **Deployment:** The schema was applied to the production Supabase project and
  service-role keys configured server-side.
- **Maintenance:** Small refinements like choosing `ON DELETE SET NULL` for the
  queue→event link after we reasoned through the delete behaviour.

**2. Most demanding phase?**
**Design.** Getting the relationships and delete rules right *before* anyone built on
them was critical, because changing a schema after data exists is painful. The
hardest decisions were the foreign-key delete behaviours and the Row-Level Security
policies for child tables. Strategy: I documented every table and policy in
`schema.sql` with comments, and walked the team through the entity relationships so
everyone agreed before implementation.

**3. A moment you had to pivot.**
We initially planned to have the **browser query the database directly** using
Supabase's auto-generated API with RLS doing all the security. We pivoted to a
**server-side service layer using the service-role key**, with RLS kept as a second
line of defense. Cause: the AI/business logic needed to run on the server anyway, and
centralizing writes there gave us validation and audit logging in one place. I
adapted the schema's security model to "defense in depth" — documented right in the
RLS comment block.

**4. Phase with the greatest influence?**
**Design (the data model).** Everything else is built on the tables. The
three-level audit hierarchy (`ai_sessions → ai_actions → ai_action_logs`), the
`TIMESTAMPTZ` choice that forced clean UTC handling, and the per-user `UNIQUE`
constraint that enables preference upserts — these shaped how every other layer
behaves.

**5. One phase to revisit and improve?**
**Analysis.** I'd spend more time modelling future features (recurring events,
notification delivery) so the schema anticipated them — e.g. a `recurrence_rule`
column or a `notifications` table — instead of designing only for today's scope.

---

## b) UML / Class Diagram [10 marks]

**1. Structure of the class diagram.**
My part of the diagram is the **entity layer**. Each table is a class:
- `Event` (id, user_id, title, description, start_time, end_time, location,
  timestamps)
- `QueueItem` (id, user_id, title, duration_minutes, priority, notes,
  suggested_time, status, scheduled_event_id)
- `AiSession` (id, user_id, status) — 1—* `AiMessage` and 1—* `AiAction`
- `AiAction` (id, session_id, detected_intent, tool_name, tool_arguments,
  validation_result, execution_result, status) — 1—* `AiActionLog`
- `UserPreferences` (id, user_id, timezone, work_hours, default_event_duration,
  preferences)
Relationships are the foreign keys; multiplicities reflect ownership (one session has
many messages). `QueueItem` has a 0..1 link to `Event` via `scheduled_event_id`.

**2. One class explained — `AiAction`.**
`AiAction` is the audit record of a single AI decision. It belongs to one
`AiSession` and owns many `AiActionLog` rows (the step detail). It stores the user
message, detected intent, confidence, the chosen tool, the validation result, the
execution result, and a final status. It interacts with the backend's `AiService`,
which inserts a row for *every* tool the AI attempts — success or failure. This class
is what makes "every AI decision is logged" a real, queryable thing (the analytics
endpoint reads it).

**3. Did the class diagram change?**
Yes. `QueueItem` originally had no link to `Event`. Once we built the "schedule a
queued plan" feature, I added `scheduled_event_id` (0..1 → `Event`) with
`ON DELETE SET NULL`, so a plan that becomes an event is linked but survives if the
event is later deleted. We also firmed up the `status` enums (`pending`/`scheduled`/
`cancelled`) as the workflow became clear.

**4. One key design decision.**
Choosing **`ON DELETE SET NULL` for `queue_items.scheduled_event_id` but
`ON DELETE CASCADE` for `ai_messages`/`ai_actions`/`ai_action_logs`.** Necessary
because the two relationships mean different things: a message has no reason to exist
without its session (cascade), but a plan should survive if its event is deleted —
it just becomes schedulable again (set null). This improved correctness: no orphaned
audit rows, and no lost plans.

**5. Improvements to the architecture.**
I'd add an explicit `User` class (currently `user_id` is just a UUID from Supabase
Auth) so relationships are first-class, add a `notifications` table for real
delivery, model recurring events properly, and add database-level **partial
indexes** (e.g. only on `pending` queue items) to make the hot queries even leaner.

---

## c) Technologies & Project Details [10 marks]

**1. Core technologies and why.**
- **PostgreSQL via Supabase** — a powerful relational database with constraints,
  triggers, JSONB, and Row-Level Security, hosted and paired with auth so we didn't
  run our own DB server.
- **SQL** — to define the schema declaratively in one reproducible file.
- **JSONB columns** — for flexible/evolving data (tool arguments, results, metadata,
  preference flags) without constant migrations.
- We chose Supabase specifically because it gives Postgres *and* authentication, and
  because `auth.uid()` plugs straight into RLS policies.

**2. A technical challenge and how we resolved it.**
**Securing child tables that have no `user_id`** (`ai_messages`, `ai_actions`,
`ai_action_logs`). A simple `auth.uid() = user_id` policy was impossible because
those tables don't store a user id. I resolved it by writing **`EXISTS`-based
policies that walk up to the parent** — a message is accessible only if its session
belongs to the user, and an action log is gated by a `JOIN` from log → action →
session. So ownership is inherited down the hierarchy.

**3. A feature/module I was responsible for.**
The **audit-trail schema** (`ai_sessions`, `ai_actions`, `ai_action_logs`). Design
process: model it as a three-level hierarchy so we capture the conversation, each
decision, and each step, with cascading deletes and `JSONB` for variable-shape
results. I ensured it worked system-wide by aligning the columns exactly with what
the backend's `logAIAction`/`createActionLog` write and what the analytics endpoint
reads.

**4. A tool that was harder than expected.**
**Row-Level Security.** It's powerful but unforgiving — a slightly wrong policy
either leaks data or blocks everything. The child-table policies were the tricky
part. I overcame it by testing policies directly and by adopting "defense in depth":
the server already verifies the user, and RLS is the backstop, which let me reason
about each policy independently.

**5. With more time/resources, what would you explore?**
Database **migrations tooling** (so schema changes are versioned, not hand-applied),
**materialized views** for analytics, full-text search on events/notes, partial and
covering indexes for performance, and proper modelling for recurring events and
notifications.
