# Chrona Backend Architecture

## System Overview

```
┌─────────────┐
│   Frontend  │
│   (Next.js) │
└──────┬──────┘
       │ POST /api/chat
       │ { message, userId }
       ▼
┌─────────────────────────────────────────────────────────────┐
│                     API Layer                                │
│                  /app/api/chat/route.js                      │
└─────────────────────────────────────────────────────────────┘
       │
       ├─────────────────┬────────────────┬──────────────────┐
       ▼                 ▼                ▼                  ▼
┌──────────┐      ┌──────────┐    ┌──────────┐      ┌──────────┐
│ Intent   │      │ Context  │    │  OpenAI  │      │   AI     │
│ Detector │      │ Builder  │    │  Client  │      │ Service  │
└──────────┘      └──────────┘    └──────────┘      └──────────┘
       │                 │                │                  │
       └─────────────────┴────────────────┴──────────────────┘
                                  │
                                  ▼
                    ┌──────────────────────────┐
                    │    Tool Call Response    │
                    │  { name, arguments }     │
                    └──────────────────────────┘
                                  │
                                  ▼
                    ┌──────────────────────────┐
                    │   Validation Layer       │
                    │   (Zod Schemas)          │
                    └──────────────────────────┘
                                  │
                    ┌─────────────┴─────────────┐
                    │ Valid?                    │
                    └──┬─────────────────────┬──┘
                  YES  │                     │ NO
                       ▼                     ▼
              ┌────────────────┐    ┌───────────────┐
              │ Service Layer  │    │  Reject &     │
              │ (DB Operations)│    │  Log Failure  │
              └────────────────┘    └───────────────┘
                       │
                       ▼
              ┌────────────────┐
              │   Supabase     │
              │   (Postgres)   │
              └────────────────┘
                       │
                       ▼
              ┌────────────────┐
              │  Log Action    │
              │  (ai_actions)  │
              └────────────────┘
                       │
                       ▼
              ┌────────────────┐
              │  Return Result │
              │  to Frontend   │
              └────────────────┘
```

---

## Data Flow Diagram

```
User Message: "Schedule lunch tomorrow at 1pm"
    │
    ▼
┌─────────────────────────────────────────────────────┐
│ Step 1: Intent Detection                             │
│ ─────────────────────────────────────────────────── │
│ Input:  "Schedule lunch tomorrow at 1pm"            │
│ Output: {                                            │
│   intent: "CREATE_EVENT",                            │
│   confidence: 0.95,                                  │
│   entities: { time_mentioned: true, ... }            │
│ }                                                    │
└─────────────────────────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────────────────────────┐
│ Step 2: Context Building                             │
│ ─────────────────────────────────────────────────── │
│ Fetch:                                               │
│ - Next 7 days of events from DB                      │
│ - User timezone                                      │
│ - User preferences                                   │
│                                                      │
│ Build:                                               │
│ - Compact schedule summary                           │
│ - Conflict detection                                 │
│ - Available time slots                               │
└─────────────────────────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────────────────────────┐
│ Step 3: OpenAI Call                                  │
│ ─────────────────────────────────────────────────── │
│ Send:                                                │
│ - System prompt + context                            │
│ - Conversation history                               │
│ - Tool definitions                                   │
│ - User message                                       │
│                                                      │
│ Receive:                                             │
│ - Natural language response                          │
│ - Structured tool call:                              │
│   {                                                  │
│     name: "create_event",                            │
│     arguments: {                                     │
│       title: "Lunch",                                │
│       start_time: "2026-05-13T13:00:00Z",            │
│       end_time: "2026-05-13T14:00:00Z"               │
│     }                                                │
│   }                                                  │
└─────────────────────────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────────────────────────┐
│ Step 4: Validation (Zod)                             │
│ ─────────────────────────────────────────────────── │
│ Check:                                               │
│ ✓ title is string, 1-200 chars                       │
│ ✓ start_time is valid ISO 8601                       │
│ ✓ end_time is valid ISO 8601                         │
│ ✓ end_time > start_time                              │
│ ✓ All required fields present                        │
│                                                      │
│ Result: VALID ✓                                      │
└─────────────────────────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────────────────────────┐
│ Step 5: Execution (Service Layer)                    │
│ ─────────────────────────────────────────────────── │
│ Call: createEvent(userId, validatedArgs)             │
│                                                      │
│ Operations:                                          │
│ 1. Insert into events table                          │
│ 2. Set user_id, timestamps                           │
│ 3. Return created event                              │
│                                                      │
│ Result: { success: true, data: {...} }               │
└─────────────────────────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────────────────────────┐
│ Step 6: Logging                                      │
│ ─────────────────────────────────────────────────── │
│ Store in ai_actions:                                 │
│ - User message                                       │
│ - Detected intent                                    │
│ - Tool arguments                                     │
│ - Validation result                                  │
│ - Execution result                                   │
│ - Status: "success"                                  │
└─────────────────────────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────────────────────────┐
│ Step 7: Response                                     │
│ ─────────────────────────────────────────────────── │
│ {                                                    │
│   message: "I've scheduled lunch tomorrow at 1pm.",  │
│   actions_executed: [                                │
│     {                                                │
│       tool: "create_event",                          │
│       result: { id: "...", title: "Lunch", ... }     │
│     }                                                │
│   ],                                                 │
│   debug: {                                           │
│     intent: "CREATE_EVENT",                          │
│     confidence: 0.95                                 │
│   }                                                  │
│ }                                                    │
└─────────────────────────────────────────────────────┘
```

---

## Component Interaction Diagram

```
┌────────────────────────────────────────────────────────────┐
│                    Frontend (Chat UI)                       │
└────────────────────────┬───────────────────────────────────┘
                         │
                         │ HTTP POST
                         ▼
┌────────────────────────────────────────────────────────────┐
│                   API Route Handler                         │
│                  (app/api/chat/route.js)                    │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  1. Session Management                               │  │
│  │     - Create or retrieve session                     │  │
│  │     - Store user message                             │  │
│  └──────────────────────────────────────────────────────┘  │
│                         │                                   │
│  ┌──────────────────────▼──────────────────────────────┐  │
│  │  2. Intent Detection Module                          │  │
│  │     - Classify user intent                           │  │
│  │     - Extract entities                               │  │
│  │     - Return confidence score                        │  │
│  └──────────────────────┬──────────────────────────────┘  │
│                         │                                   │
│  ┌──────────────────────▼──────────────────────────────┐  │
│  │  3. Context Builder Module                           │  │
│  │     - Fetch user events                              │  │
│  │     - Get preferences                                │  │
│  │     - Detect conflicts                               │  │
│  │     - Format for AI                                  │  │
│  └──────────────────────┬──────────────────────────────┘  │
│                         │                                   │
│  ┌──────────────────────▼──────────────────────────────┐  │
│  │  4. OpenAI Client                                    │  │
│  │     - Build messages array                           │  │
│  │     - Include tool definitions                       │  │
│  │     - Make API call                                  │  │
│  │     - Parse response                                 │  │
│  └──────────────────────┬──────────────────────────────┘  │
│                         │                                   │
│  ┌──────────────────────▼──────────────────────────────┐  │
│  │  5. Validation Layer (Zod)                           │  │
│  │     - Validate tool arguments                        │  │
│  │     - Check types, formats, constraints              │  │
│  │     - Return validated data or errors                │  │
│  └──────────────────────┬──────────────────────────────┘  │
│                         │                                   │
│  ┌──────────────────────▼──────────────────────────────┐  │
│  │  6. Service Layer Router                             │  │
│  │     ┌────────────────────────────────────┐           │  │
│  │     │ create_event  → Events Service     │           │  │
│  │     │ update_event  → Events Service     │           │  │
│  │     │ delete_event  → Events Service     │           │  │
│  │     │ add_to_queue  → Queue Service      │           │  │
│  │     └────────────────────────────────────┘           │  │
│  └──────────────────────┬──────────────────────────────┘  │
│                         │                                   │
│  ┌──────────────────────▼──────────────────────────────┐  │
│  │  7. Action Logger                                    │  │
│  │     - Log to ai_actions table                        │  │
│  │     - Create action logs                             │  │
│  │     - Track success/failure                          │  │
│  └──────────────────────┬──────────────────────────────┘  │
│                         │                                   │
│  ┌──────────────────────▼──────────────────────────────┐  │
│  │  8. Response Builder                                 │  │
│  │     - Format user message                            │  │
│  │     - Include executed actions                       │  │
│  │     - Add warnings if any                            │  │
│  │     - Attach debug info                              │  │
│  └──────────────────────────────────────────────────────┘  │
└────────────────────────┬───────────────────────────────────┘
                         │
                         │ JSON Response
                         ▼
┌────────────────────────────────────────────────────────────┐
│                    Frontend (Chat UI)                       │
│                  - Display AI message                       │
│                  - Show confirmation                        │
│                  - Update local state                       │
└────────────────────────────────────────────────────────────┘
```

---

## Database Schema Diagram

```
┌─────────────────────────┐
│       auth.users        │  (Supabase Auth)
│─────────────────────────│
│ id (uuid) PK            │
│ email                   │
│ ...                     │
└────────────┬────────────┘
             │
             │ user_id
             │
   ┌─────────┴─────────┬────────────────────────────┬──────────────────┐
   │                   │                            │                  │
   ▼                   ▼                            ▼                  ▼
┌─────────────┐  ┌──────────────┐  ┌────────────────────┐  ┌─────────────────┐
│   events    │  │ ai_sessions  │  │   queue_items      │  │user_preferences │
│─────────────│  │──────────────│  │────────────────────│  │─────────────────│
│ id PK       │  │ id PK        │  │ id PK              │  │ id PK           │
│ user_id FK  │  │ user_id FK   │  │ user_id FK         │  │ user_id FK      │
│ title       │  │ status       │  │ title              │  │ timezone        │
│ start_time  │  │ created_at   │  │ duration_minutes   │  │ work_hours_start│
│ end_time    │  │ updated_at   │  │ priority           │  │ work_hours_end  │
│ description │  └──────┬───────┘  │ notes              │  │ default_duration│
│ location    │         │          │ suggested_time     │  │ preferences     │
│ created_at  │         │          │ status             │  │ created_at      │
│ updated_at  │         │          │ scheduled_event_id │  │ updated_at      │
└─────────────┘         │          │ created_at         │  └─────────────────┘
                        │          │ updated_at         │
                        │          └────────────────────┘
                        │
           ┌────────────┴────────────┐
           │                         │
           ▼                         ▼
  ┌────────────────┐      ┌──────────────────┐
  │  ai_messages   │      │   ai_actions     │
  │────────────────│      │──────────────────│
  │ id PK          │      │ id PK            │
  │ session_id FK  │      │ session_id FK    │
  │ role           │      │ user_message     │
  │ content        │      │ detected_intent  │
  │ metadata       │      │ intent_confidence│
  │ created_at     │      │ tool_name        │
  └────────────────┘      │ tool_arguments   │
                          │ validation_result│
                          │ execution_result │
                          │ status           │
                          │ error_message    │
                          │ created_at       │
                          └────────┬─────────┘
                                   │
                                   │
                                   ▼
                          ┌──────────────────┐
                          │ ai_action_logs   │
                          │──────────────────│
                          │ id PK            │
                          │ action_id FK     │
                          │ step             │
                          │ status           │
                          │ details          │
                          │ error_message    │
                          │ created_at       │
                          └──────────────────┘
```

---

## Security Layer Diagram

```
┌───────────────────────────────────────────────────────┐
│                    API Request                         │
└───────────────────┬───────────────────────────────────┘
                    │
                    ▼
        ┌──────────────────────┐
        │ Rate Limiting Check  │
        │ (Future: 20 req/min) │
        └──────────┬───────────┘
                   │ PASS
                   ▼
        ┌──────────────────────┐
        │  Request Validation  │
        │  - userId present?   │
        │  - message present?  │
        └──────────┬───────────┘
                   │ VALID
                   ▼
        ┌──────────────────────┐
        │   Session Check      │
        │   - Create or get    │
        │   - Verify ownership │
        └──────────┬───────────┘
                   │
                   ▼
    ┌──────────────────────────────────┐
    │      AI Processing Layer         │
    │  (Intent, Context, OpenAI)       │
    └──────────────┬───────────────────┘
                   │
                   ▼
    ┌──────────────────────────────────┐
    │     Zod Validation Layer         │
    │  ┌────────────────────────────┐  │
    │  │ ✓ Type checking            │  │
    │  │ ✓ Format validation        │  │
    │  │ ✓ Length limits            │  │
    │  │ ✓ Business rule validation │  │
    │  │ ✓ SQL injection prevention │  │
    │  └────────────────────────────┘  │
    └──────────────┬───────────────────┘
                   │ VALID
                   ▼
    ┌──────────────────────────────────┐
    │       Service Layer              │
    │  ┌────────────────────────────┐  │
    │  │ User ownership check       │  │
    │  │ (user_id = requesting user)│  │
    │  └────────────────────────────┘  │
    └──────────────┬───────────────────┘
                   │ AUTHORIZED
                   ▼
    ┌──────────────────────────────────┐
    │     Supabase Row Level Security  │
    │  ┌────────────────────────────┐  │
    │  │ Database-level security    │  │
    │  │ RLS policies enforce       │  │
    │  │ user can only see own data │  │
    │  └────────────────────────────┘  │
    └──────────────┬───────────────────┘
                   │
                   ▼
    ┌──────────────────────────────────┐
    │      Database Operation          │
    │      (Safe, validated, logged)   │
    └──────────────────────────────────┘
```

---

## Error Handling Flow

```
                   Any Step Fails
                         │
          ┌──────────────┼──────────────┐
          │              │              │
    ┌─────▼─────┐  ┌────▼────┐  ┌─────▼──────┐
    │Validation │  │Database │  │   OpenAI   │
    │  Error    │  │  Error  │  │   Error    │
    └─────┬─────┘  └────┬────┘  └─────┬──────┘
          │             │              │
          └─────────────┼──────────────┘
                        │
                        ▼
            ┌──────────────────────┐
            │   Error Handler      │
            │  - Classify error    │
            │  - Log to database   │
            │  - Sanitize message  │
            └──────────┬───────────┘
                       │
                       ▼
            ┌──────────────────────┐
            │   Return to User     │
            │  {                   │
            │    error: "...",     │
            │    message: "safe",  │
            │    code: "..."       │
            │  }                   │
            └──────────────────────┘
```

---

## Scalability Considerations

```
┌─────────────────────────────────────────────────────┐
│              Load Balancer (Future)                  │
└────────────┬────────────────────────────────────────┘
             │
    ┌────────┴────────┐
    │                 │
    ▼                 ▼
┌─────────┐      ┌─────────┐
│ API     │      │ API     │
│ Instance│      │ Instance│
│    1    │      │    2    │
└────┬────┘      └────┬────┘
     │                │
     └────────┬───────┘
              │
    ┌─────────▼─────────┐
    │   Supabase        │
    │   (Managed PG)    │
    │   - Connection    │
    │     pooling       │
    │   - Read replicas │
    └───────────────────┘

┌─────────────────────────────────────────────────────┐
│              Caching Layer (Future)                  │
│  - User preferences                                  │
│  - Recent events                                     │
│  - Session data                                      │
│  (Redis/Upstash)                                     │
└─────────────────────────────────────────────────────┘
```

---

## Monitoring Architecture

```
┌──────────────────────────────────────────┐
│           Application Logs               │
│  - console.log/error                     │
│  - Structured logging                    │
└──────────────┬───────────────────────────┘
               │
               ▼
    ┌──────────────────────┐
    │   Error Tracking     │
    │   (Sentry - Future)  │
    └──────────────────────┘

┌──────────────────────────────────────────┐
│        Database Audit Trail              │
│  - ai_actions table                      │
│  - ai_action_logs table                  │
│  - Complete history of decisions         │
└──────────────┬───────────────────────────┘
               │
               ▼
    ┌──────────────────────┐
    │  Analytics API       │
    │  /api/analytics      │
    │  - Success rates     │
    │  - Intent accuracy   │
    │  - Tool usage        │
    └──────────────────────┘

┌──────────────────────────────────────────┐
│         Health Monitoring                │
│  - /api/health endpoint                  │
│  - Service connectivity                  │
│  - Response time tracking                │
└──────────────────────────────────────────┘
```

---

## Deployment Architecture

```
┌─────────────────────────────────────────────────────┐
│                  Vercel Edge Network                 │
│  - CDN                                               │
│  - Edge Functions                                    │
│  - Automatic HTTPS                                   │
└────────────┬────────────────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────────────────┐
│              Next.js Application                     │
│  - API Routes (Serverless Functions)                │
│  - React Frontend                                    │
│  - Environment Variables                             │
└────────────┬───────────┬────────────────────────────┘
             │           │
    ┌────────┘           └────────┐
    │                              │
    ▼                              ▼
┌──────────────┐          ┌─────────────────┐
│  Supabase    │          │   OpenAI API    │
│  - Postgres  │          │   - GPT-4o      │
│  - Auth      │          │   - GPT-4o-mini │
│  - Storage   │          └─────────────────┘
│  - Edge Fns  │
└──────────────┘
```

---

This architecture ensures:
- ✅ Safety (validation at every layer)
- ✅ Observability (complete logging)
- ✅ Scalability (stateless design)
- ✅ Maintainability (modular structure)
- ✅ Debuggability (audit trail)
