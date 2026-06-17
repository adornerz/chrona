# Arbio Qehaja — Database Designer

> Your job at the presentation: explain **how Chrona stores its data** — every
> table, every column, why the relationships are shaped the way they are, how we
> keep one user from reading another user's data, and how timestamps and integrity
> are enforced *by the database itself*. You own [supabase/schema.sql](../../supabase/schema.sql).

---

## 1. How the system works (from scratch — know this cold)

### 1.1 What Chrona is
Chrona is an AI scheduling assistant. A user chats in natural language; the AI
creates/updates/deletes calendar events, or parks "someday" plans in a queue. Every
AI decision is logged for an auditable trail. **All of that information has to live
somewhere — that "somewhere" is your database.**

### 1.2 The pieces around the database (terms explained)
- **Database** — the permanent store of all app data. Ours is **PostgreSQL**
  ("Postgres"), a powerful open-source relational database.
- **Relational database** — data is organized into **tables** (like spreadsheets).
  Each table has **columns** (fields) and **rows** (records). Tables can reference
  each other.
- **Supabase** — a hosted platform that gives us a Postgres database **plus**
  authentication (login/signup) **plus** auto-generated APIs. We use its Postgres
  and its Auth.
- **Schema** — the *design* of the database: what tables exist, their columns,
  types, constraints, and relationships. Your file `schema.sql` **is** the schema,
  written as SQL so anyone can recreate the database exactly.
- **SQL** — Structured Query Language, the language for defining and querying
  relational data (`CREATE TABLE`, `SELECT`, `INSERT`, …).
- **Primary key** — a column that uniquely identifies each row (ours are `id`
  UUIDs).
- **Foreign key** — a column that points to a row in another table, enforcing a
  relationship (e.g. `ai_messages.session_id` points to `ai_sessions.id`).
- **UUID** — a Universally Unique Identifier, a random 128-bit id like
  `9f1c…`. We use these instead of 1,2,3… so ids are unguessable and globally
  unique.
- **Index** — a lookup structure that makes queries on a column fast (like a book's
  index). Without one, the database must scan every row.
- **Constraint** — a rule the database enforces (e.g. "end_time must be after
  start_time", "priority must be one of low/medium/high").
- **RLS (Row-Level Security)** — Postgres rules that decide, *per row*, whether a
  given user is allowed to see or change it. This is how we stop user A from
  reading user B's events even if a query tried to.
- **Trigger** — code the database runs automatically on an event (e.g. update the
  `updated_at` timestamp whenever a row changes).
- **Service role key vs anon key** — Supabase gives two keys. The **anon key** is
  used by the browser and is *subject to RLS*. The **service role key** is
  server-only and *bypasses RLS* — our backend uses it after it has already
  verified the user.

### 1.3 How data flows in and out
The browser never talks to the database directly for app data. Instead:
1. The browser calls an API route (e.g. `/api/events`) with the user's token.
2. The server verifies the token, then uses **service-layer functions**
   (`events-service.js`, `queue-service.js`, `ai-service.js`) which run queries via
   the **admin (service-role) Supabase client**.
3. Those queries hit *your* tables and return rows.

So your schema sits at the very bottom of the stack and everything above depends on
it being correct.

---

## 2. Your role: Database Designer

You designed the **data model**: the set of tables, their columns and types, the
relationships between them, the integrity constraints, the indexes for performance,
and the security policies. You also wrote the **timestamp triggers** and enabled
**Row-Level Security** so the data is safe by default.

### What you must generally know about this role
- Why we split data into separate tables instead of one giant table
  (**normalization**): each table models one "thing" (an event, a message, an
  action), and relationships connect them.
- How **foreign keys** + `ON DELETE` rules keep the data consistent (no orphan
  messages pointing at a deleted session).
- The difference between **defense-in-depth** security (RLS) and the application's
  own auth checks — we have both.
- Why indexes exist and which columns we indexed and why.

---

## 3. Your specific tasks (step by step)

1. **Identify the entities** the app needs to store: calendar events, the AI
   conversation (sessions + messages), the AI audit trail (actions + step logs),
   the queue of unscheduled plans, and per-user preferences.
2. **Design each table**: choose columns, pick types (`UUID`, `TEXT`, `TIMESTAMPTZ`,
   `INTEGER`, `FLOAT`, `JSONB`, `TIME`), mark required fields `NOT NULL`, and set
   sensible defaults.
3. **Add integrity constraints**: `CHECK` rules (e.g. `end_time > start_time`,
   allowed `status`/`priority` values), `UNIQUE` (one preferences row per user),
   and **foreign keys** with `ON DELETE CASCADE` / `SET NULL`.
4. **Add indexes** on the columns the app filters/sorts by most (user_id,
   start_time, session_id, status, priority).
5. **Enable Row-Level Security** on every table and write **policies** so each user
   can only touch their own rows — including child tables that don't have a
   `user_id` of their own (gated through their parent).
6. **Automate `updated_at`**: write a trigger function and attach it to the tables
   that change over time.
7. **Document it all in `schema.sql`** so the database can be rebuilt from scratch
   in the Supabase SQL editor.

---

## 4. The file you wrote — [supabase/schema.sql](../../supabase/schema.sql) in detail

### 4.1 Extension
```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
```
Enables the `uuid_generate_v4()` function so the database can generate random UUID
primary keys. `IF NOT EXISTS` makes it safe to run repeatedly.

### 4.2 `events` — the calendar
```sql
CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  location TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT end_after_start CHECK (end_time > start_time)
);
```
- `id` — primary key, auto-filled with a random UUID.
- `user_id` — the owner. `NOT NULL` means every event must have an owner.
- `title` is required; `description` and `location` are optional (no `NOT NULL`).
- `TIMESTAMPTZ` = "timestamp with time zone" — stores an absolute instant in UTC.
  Critical: we store **instants**, and convert to the user's local time only for
  display. This is why the backend converts wall-clock → UTC before inserting.
- `created_at` / `updated_at` default to `NOW()` (insertion time).
- `CONSTRAINT end_after_start CHECK (end_time > start_time)` — the database itself
  refuses to store an event that ends before it starts. Even if every layer of app
  code had a bug, the database guarantees this. **Great point to highlight.**

```sql
CREATE INDEX idx_events_user_id ON events(user_id);
CREATE INDEX idx_events_start_time ON events(start_time);
CREATE INDEX idx_events_user_start ON events(user_id, start_time);
```
- We almost always query events **by user**, often **within a time range**, sorted
  by `start_time`. The **composite index** `(user_id, start_time)` makes
  "this user's events between date X and Y, ordered by time" fast — that's exactly
  what `getAllEventsInRange` does.

### 4.3 `ai_sessions` — one conversation
```sql
CREATE TABLE IF NOT EXISTS ai_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```
- A session groups the messages of one conversation. `status` is either `active`
  or `archived`; the `CHECK` enforces only those two values.
- "Clear chat" doesn't delete anything — it flips the active session to `archived`,
  so the audit history is preserved. The index `idx_ai_sessions_status
  (user_id, status)` makes "find this user's active session" fast.

### 4.4 `ai_messages` — chat history (child of session)
```sql
CREATE TABLE IF NOT EXISTS ai_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES ai_sessions(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```
- `session_id ... REFERENCES ai_sessions(id)` — a **foreign key**. A message must
  belong to a real session.
- `ON DELETE CASCADE` — if a session is deleted, its messages are automatically
  deleted too. No orphans.
- `role` is constrained to `user`/`assistant`/`system` (mirrors the OpenAI message
  format).
- `metadata JSONB` — a flexible JSON column. We stash extra info (detected intent,
  the raw tool calls) without needing a new column for each. `JSONB` is binary JSON
  that Postgres can index and query.
- Index `(session_id, created_at)` → fetch a session's messages in chronological
  order quickly.

### 4.5 `ai_actions` — the audit log of every AI decision
```sql
CREATE TABLE IF NOT EXISTS ai_actions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES ai_sessions(id) ON DELETE CASCADE,
  user_message TEXT NOT NULL,
  detected_intent TEXT NOT NULL,
  intent_confidence FLOAT,
  tool_name TEXT,
  tool_arguments JSONB DEFAULT '{}',
  validation_result JSONB DEFAULT '{}',
  execution_result JSONB DEFAULT '{}',
  status TEXT NOT NULL CHECK (status IN ('success', 'validation_failed', 'execution_failed')),
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```
This is the heart of Chrona's "auditable trail." For each thing the AI tried to do
we record: the user's message, the intent we inferred, a confidence score, which
tool was chosen, the **arguments**, the **validation outcome**, the **execution
outcome**, a final `status`, and any error. Because `tool_arguments`,
`validation_result`, and `execution_result` vary in shape, they're `JSONB`. The
`status` `CHECK` documents the only three outcomes possible.

### 4.6 `ai_action_logs` — step-by-step detail (child of action)
```sql
CREATE TABLE IF NOT EXISTS ai_action_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  action_id UUID NOT NULL REFERENCES ai_actions(id) ON DELETE CASCADE,
  step TEXT NOT NULL,
  status TEXT NOT NULL,
  details JSONB DEFAULT '{}',
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```
A finer-grained log: one action can have several steps (e.g. an `execution` step).
This is a **three-level hierarchy**: `ai_sessions` → `ai_actions` →
`ai_action_logs`, each child cascading on delete.

### 4.7 `queue_items` — unscheduled plans
```sql
CREATE TABLE IF NOT EXISTS queue_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  priority TEXT NOT NULL CHECK (priority IN ('low', 'medium', 'high')),
  notes TEXT,
  suggested_time TIMESTAMPTZ,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'scheduled', 'cancelled')),
  scheduled_event_id UUID REFERENCES events(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```
- `duration_minutes ... CHECK (> 0)` — can't have a zero/negative plan.
- `priority` constrained to three values; `status` to three.
- `scheduled_event_id REFERENCES events(id) ON DELETE SET NULL` — when a queue item
  gets scheduled, this links to the created event. **`ON DELETE SET NULL`** is a
  deliberate choice (different from CASCADE): if the *event* is later deleted, we
  don't delete the queue item — we just null out the link, so the plan can be
  rescheduled. Be ready to explain *why SET NULL here but CASCADE elsewhere.*
- Indexes on `(user_id, status)` and `priority` support the queue page, which lists
  a user's `pending` items ordered by priority.

### 4.8 `user_preferences` — per-user settings
```sql
CREATE TABLE IF NOT EXISTS user_preferences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL UNIQUE,
  timezone TEXT DEFAULT 'UTC',
  work_hours_start TIME DEFAULT '09:00',
  work_hours_end TIME DEFAULT '17:00',
  default_event_duration INTEGER DEFAULT 60,
  preferences JSONB DEFAULT '{}',
  ...
);
```
- `user_id UUID NOT NULL UNIQUE` — **one row per user**. The `UNIQUE` constraint is
  what makes the backend's `upsert(..., { onConflict: 'user_id' })` work: insert if
  absent, update if present.
- `TIME` columns store a wall-clock time of day (work hours).
- `preferences JSONB` holds the flexible toggle flags (auto-schedule, reminders…)
  so we can add new toggles without schema changes.

### 4.9 Row-Level Security (the security centerpiece)
```sql
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
-- ... enabled on every table ...

CREATE POLICY "Owner full access to events"
  ON events FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
```
- `auth.uid()` is the **logged-in user's id**, provided by Supabase Auth.
- `USING (...)` controls which rows can be **read/affected**; `WITH CHECK (...)`
  controls which rows can be **written**. Together: a user can only see and modify
  rows where they are the owner.
- Tables with their own `user_id` (events, queue_items, user_preferences,
  ai_sessions) use this simple owner policy.

**Child tables have no `user_id`,** so we gate them through the parent:
```sql
CREATE POLICY "Owner access to ai_messages via session"
  ON ai_messages FOR ALL
  USING (EXISTS (SELECT 1 FROM ai_sessions s WHERE s.id = ai_messages.session_id AND s.user_id = auth.uid()))
  WITH CHECK (...same...);
```
A message is accessible only if its session belongs to you. `ai_action_logs` goes
two levels up (log → action → session) with a `JOIN`. This is an elegant point to
present: **ownership is inherited down the hierarchy.**

> Defense-in-depth note (it's even commented in the file): the backend uses the
> service-role key which *bypasses* RLS, but it has already verified the user from
> their token. RLS is the second wall — it protects against any direct access via
> the public anon key (e.g. from the browser).

### 4.10 The `updated_at` trigger
```sql
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_events_updated_at
  BEFORE UPDATE ON events
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```
- A **trigger function** written in `plpgsql` (Postgres's procedural language).
- `NEW` is the row about to be saved; we set its `updated_at` to `NOW()` and return
  it.
- `BEFORE UPDATE ... FOR EACH ROW` — runs automatically before every row update on
  that table. Attached to `events`, `ai_sessions`, `queue_items`,
  `user_preferences`. So `updated_at` is always accurate without the app having to
  remember to set it. (The app *also* sets it for safety, but the DB guarantees it.)

### 4.11 Supporting files you can speak to
- [lib/supabase/client.js](../../lib/supabase/client.js) creates two clients: the
  **anon** client (browser, RLS-bound) and the **admin** client (server, service
  role, bypasses RLS). This is the practical embodiment of the two-key model you
  designed around.
- [lib/utils/supabase-admin-check.js](../../lib/utils/supabase-admin-check.js)
  throws a clear error if the service-role key is missing, so misconfiguration
  fails loudly.

---

## 5. Anything else you should be ready to answer

**Q: What's normalization and did you normalize?**
Normalization = splitting data so each fact lives in exactly one place, connected by
keys. Yes — conversations, actions, and logs are separate tables linked by foreign
keys rather than one giant table, which avoids duplication and keeps integrity.

**Q: Why UUIDs instead of auto-incrementing integers?**
They're globally unique and unguessable (you can't enumerate other users' events by
trying id=1,2,3), and they let different parts of the system generate ids without
coordinating.

**Q: Difference between `ON DELETE CASCADE` and `ON DELETE SET NULL`?**
CASCADE deletes the children when the parent goes (messages die with their session).
SET NULL keeps the child but clears the link (a queue item survives if its event is
deleted, just becomes schedulable again). We chose each per relationship's meaning.

**Q: What does `TIMESTAMPTZ` give us over `TIMESTAMP`?**
It anchors the value to UTC, so an instant is unambiguous regardless of the user's
timezone. We store UTC and convert for display — that's why there's a whole
timezone-conversion step in the backend.

**Q: How is one user prevented from reading another's data?**
Two layers: (1) the application derives the user from a verified token and always
filters by `user_id`; (2) Row-Level Security policies on every table enforce
owner-only access at the database level, including child tables gated through their
parent.

**Q: Why `JSONB` columns?**
For data whose shape varies or evolves — tool arguments, validation/execution
results, metadata, preference flags. It avoids constant schema migrations while
still being queryable/indexable.

**Q: What are the indexes for and could they hurt?**
They speed up our common filters/sorts (by user, time, session, status, priority).
Indexes slightly slow writes and use space, but our read patterns dominate, so it's
a clear win.

**Q: How would you recreate the database?**
Open the Supabase SQL editor and run `schema.sql`. It creates tables, constraints,
indexes, RLS policies, the trigger function, and the triggers — the full structure
in one file.

**File most associated with you:** [supabase/schema.sql](../../supabase/schema.sql)
(supporting: [lib/supabase/client.js](../../lib/supabase/client.js),
[lib/utils/supabase-admin-check.js](../../lib/utils/supabase-admin-check.js)).
