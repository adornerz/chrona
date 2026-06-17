# Arbio Qehaja — Summary (Database Designer)

**One line:** I designed how Chrona stores all its data — the tables, relationships,
constraints, indexes, and the security that keeps each user's data private. Full
guide: [../arbio-qehaja.md](../arbio-qehaja.md). My file:
[supabase/schema.sql](../../../supabase/schema.sql).

### The system in 30 seconds
Postgres (via **Supabase**) is the permanent store. The browser never touches the DB
directly — API routes verify the user, then service functions query my tables using
the **service-role** client. Everything the app does ends up as rows in my schema.

### The data model (7 tables)
| Table | Holds | Notes |
|-------|-------|-------|
| `events` | calendar events | `CHECK end_time > start_time`; UTC `TIMESTAMPTZ` |
| `ai_sessions` | one conversation | `status` active/archived |
| `ai_messages` | chat history | FK → session, `ON DELETE CASCADE`, `JSONB` metadata |
| `ai_actions` | audit of each AI decision | intent, args, validation+execution results |
| `ai_action_logs` | step detail | FK → action (3-level hierarchy) |
| `queue_items` | unscheduled plans | `scheduled_event_id` FK → events `ON DELETE SET NULL` |
| `user_preferences` | settings | `user_id UNIQUE` (one row/user, enables upsert) |

### Key design decisions
- **UUID** primary keys (`uuid_generate_v4()`) — unguessable, globally unique.
- **Foreign keys**: CASCADE for true children (messages die with their session);
  **SET NULL** for the queue→event link (deleting an event just unlinks the plan).
- **Indexes** on the hot paths: `(user_id, start_time)`, `(session_id, created_at)`,
  `(user_id, status)`, priority.
- **Row-Level Security** on every table: owner-only via `auth.uid() = user_id`; child
  tables gated through the parent with `EXISTS`/`JOIN` policies.
- **Trigger** `update_updated_at_column()` keeps `updated_at` fresh automatically.

### Likely questions
- **CASCADE vs SET NULL?** CASCADE deletes children; SET NULL keeps the child and
  clears the link. Chosen per relationship's meaning.
- **Why UUIDs not 1,2,3?** Unguessable + globally unique.
- **`TIMESTAMPTZ`?** Stores an absolute UTC instant — unambiguous across timezones.
- **How is a user blocked from others' data?** App filters by `user_id` *and* RLS
  enforces owner-only at the DB level (defense in depth).
- **Why `JSONB`?** Flexible/evolving shapes (tool args, results, metadata, flags)
  without schema churn.
- **Rebuild the DB?** Run `schema.sql` in the Supabase SQL editor — tables,
  constraints, indexes, RLS, triggers in one file.
