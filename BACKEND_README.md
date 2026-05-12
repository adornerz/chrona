# Chrona Backend - AI Scheduling Engine

This document describes the backend architecture and AI orchestration system for Chrona.

## 🏗️ Architecture Overview

Chrona follows a **safe, deterministic, and debuggable** AI architecture:

```
User Message → Intent Detection → Context Building → OpenAI → Validation → Execution → Logging
```

### Core Principle: AI NEVER writes directly to the database

The AI generates **structured tool calls** that are:
1. **Validated** with Zod schemas
2. **Executed** by service layer functions
3. **Logged** for complete auditability

---

## 📁 Project Structure

```
/lib
  /ai
    - intent-detector.js       # Classifies user intent using LLM
    - context-builder.js       # Builds AI-friendly context from DB
    - openai-client.js         # OpenAI API wrapper
    - tool-definitions.js      # OpenAI function definitions

  /services
    - events-service.js        # Event CRUD operations
    - queue-service.js         # Queue management
    - ai-service.js           # Session and action logging

  /validators
    - event-validator.js       # Zod validation schemas

  /supabase
    - client.js               # Supabase client setup

/app/api
  /chat
    - route.js                # Main chat orchestration endpoint

/supabase
  - schema.sql                # Database schema
```

---

## 🔄 Request Flow

### 1. **User sends message**
```javascript
POST /api/chat
{
  "message": "Schedule lunch with Sarah tomorrow at 1pm",
  "userId": "uuid"
}
```

### 2. **Intent Detection**
```javascript
detectIntent(message)
→ {
    intent: "CREATE_EVENT",
    confidence: 0.95,
    entities: { time_mentioned: true, ... }
  }
```

### 3. **Context Building**
Fetches from Supabase:
- Next 7 days of events
- User timezone and preferences
- Existing conflicts

Transforms into compact format:
```javascript
{
  current_time: "2026-05-12T10:00:00Z",
  timezone: "America/Los_Angeles",
  schedule_summary: "- Team Meeting on Mon, May 12, 9:00 AM for 60min\n...",
  upcoming_events: [...],
  conflicts: []
}
```

### 4. **OpenAI Call**
Sends:
- System prompt with context
- Conversation history
- Tool definitions
- User message

Receives:
- Assistant message (natural language)
- Tool calls (structured JSON)

### 5. **Validation Layer**
```javascript
validateToolCall("create_event", {
  title: "Lunch with Sarah",
  start_time: "2026-05-13T13:00:00Z",
  end_time: "2026-05-13T14:00:00Z"
})
```

Zod checks:
- ✅ Valid ISO dates
- ✅ End time after start time
- ✅ Required fields present
- ✅ No SQL injection possible

### 6. **Execution**
Only if validation passes:
```javascript
await createEvent(userId, validatedArgs)
```

Service layer handles:
- Supabase interaction
- Error handling
- Data consistency

### 7. **Logging**
Every action is logged:
```javascript
ai_actions: {
  user_message: "...",
  detected_intent: "CREATE_EVENT",
  tool_arguments: {...},
  validation_result: {...},
  execution_result: {...},
  status: "success" | "validation_failed" | "execution_failed"
}
```

### 8. **Response**
```json
{
  "message": "I've scheduled lunch with Sarah for tomorrow at 1pm.",
  "actions_executed": [
    {
      "tool": "create_event",
      "result": { "id": "uuid", "title": "Lunch with Sarah", ... }
    }
  ],
  "debug": {
    "intent": "CREATE_EVENT",
    "confidence": 0.95
  }
}
```

---

## 🛠️ Available Tools

### 1. `create_event`
Creates a new calendar event.

**Parameters:**
- `title` (string, required)
- `start_time` (ISO 8601, required)
- `end_time` (ISO 8601, required)
- `description` (string, optional)
- `location` (string, optional)

**Validation:**
- End time must be after start time
- Valid ISO 8601 format
- Title max 200 chars

### 2. `update_event`
Updates an existing event.

**Parameters:**
- `event_id` (UUID, required)
- `title` (string, optional)
- `start_time` (ISO 8601, optional)
- `end_time` (ISO 8601, optional)
- `description` (string, optional)
- `location` (string, optional)

### 3. `delete_event`
Deletes a calendar event.

**Parameters:**
- `event_id` (UUID, required)
- `reason` (string, optional)

### 4. `add_to_queue`
Adds unscheduled plan to queue.

**Parameters:**
- `title` (string, required)
- `duration_minutes` (number, required)
- `priority` ("low" | "medium" | "high", required)
- `notes` (string, optional)
- `suggested_time` (ISO 8601, optional)

---

## 🔒 Safety Mechanisms

### 1. **No Direct DB Access**
AI cannot write SQL. All DB operations go through service layer.

### 2. **Zod Validation**
Every tool call is validated before execution:
```javascript
const result = validateToolCall(toolName, args)
if (!result.success) {
  // Reject action, log failure, return safe message
}
```

### 3. **Conflict Detection**
System checks for scheduling conflicts:
```javascript
const conflict = checkForTimeConflict(start, end, existingEvents)
if (conflict.has_conflict) {
  warnings.push(`Conflicts with "${conflict.conflicting_event.title}"`)
}
```

### 4. **Complete Audit Trail**
Every AI decision is logged:
- User message
- Detected intent
- Tool arguments
- Validation result
- Execution result
- Success/failure status

### 5. **Error Isolation**
If one tool call fails, others still execute. Errors are collected as warnings.

---

## 🗄️ Database Schema

### Core Tables

**events**
- Calendar events with start/end times
- Belongs to user
- Indexed by user_id and start_time

**ai_sessions**
- Conversation sessions
- Tracks active vs archived

**ai_messages**
- All conversation messages
- Stores role (user/assistant/system)
- Includes metadata (tool calls, intent)

**ai_actions**
- Logs every AI decision
- Includes validation and execution results
- Critical for debugging AI behavior

**ai_action_logs**
- Detailed step-by-step logs
- Links to ai_actions

**queue_items**
- Unscheduled plans
- Priority and duration
- Can be linked to scheduled events

**user_preferences**
- Timezone
- Work hours
- Default durations
- Custom preferences (JSONB)

---

## 🧪 Testing the System

### 1. Setup Environment
```bash
# Copy example env
cp .env.example .env.local

# Add your keys
NEXT_PUBLIC_SUPABASE_URL=...
SUPABASE_SERVICE_ROLE_KEY=...
OPENAI_API_KEY=...
```

### 2. Setup Database
Run the SQL in `supabase/schema.sql` in your Supabase SQL editor.

### 3. Test API
```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Schedule a team meeting tomorrow at 3pm for 1 hour",
    "userId": "your-user-uuid"
  }'
```

### 4. Expected Response
```json
{
  "message": "I've scheduled a team meeting for tomorrow at 3pm for 1 hour.",
  "actions_executed": [
    {
      "tool": "create_event",
      "result": { "id": "...", "title": "Team meeting", ... }
    }
  ],
  "debug": {
    "intent": "CREATE_EVENT",
    "confidence": 0.92
  }
}
```

---

## 🐛 Debugging

### View AI Action Logs
```sql
SELECT 
  a.created_at,
  a.user_message,
  a.detected_intent,
  a.tool_name,
  a.status,
  a.error_message
FROM ai_actions a
WHERE a.session_id = 'your-session-id'
ORDER BY a.created_at DESC;
```

### Check Validation Failures
```sql
SELECT 
  user_message,
  tool_name,
  tool_arguments,
  error_message
FROM ai_actions
WHERE status = 'validation_failed'
ORDER BY created_at DESC;
```

### Analyze Intent Accuracy
```sql
SELECT 
  detected_intent,
  AVG(intent_confidence) as avg_confidence,
  COUNT(*) as count
FROM ai_actions
GROUP BY detected_intent;
```

---

## 🚀 Extending the System

### Add a New Tool

1. **Define in tool-definitions.js**
```javascript
{
  type: "function",
  function: {
    name: "my_new_tool",
    description: "...",
    parameters: { ... }
  }
}
```

2. **Create Zod validator**
```javascript
export const myNewToolSchema = z.object({
  // Define schema
})
```

3. **Add to validator switch**
```javascript
const schemas = {
  create_event: createEventSchema,
  my_new_tool: myNewToolSchema
}
```

4. **Handle in chat route**
```javascript
case 'my_new_tool':
  executionResult = await myService(userId, validatedArgs)
  break
```

5. **Create service function**
```javascript
export async function myService(userId, data) {
  // Interact with Supabase
  return { success: true, data: result }
}
```

---

## 📊 Monitoring

Key metrics to track:
- Intent classification accuracy
- Validation failure rate
- Tool execution success rate
- Average response time
- Conflict detection rate

All available through `ai_actions` table analytics.

---

## 🔐 Security Notes

1. **Always validate user ownership** in service functions
2. **Use service role key** for backend operations
3. **Never expose service key** to frontend
4. **Implement RLS policies** in Supabase
5. **Rate limit** the chat endpoint
6. **Sanitize user input** (handled by Zod)

---

## 📝 Next Steps

- [ ] Add recurring events support
- [ ] Implement smart time suggestions
- [ ] Add calendar integrations (Google, Outlook)
- [ ] Build analytics dashboard
- [ ] Add voice input support
- [ ] Implement team/shared calendars

---

## 🤝 Contributing

When adding features:
1. Always add Zod validation
2. Log all AI decisions
3. Handle errors gracefully
4. Keep AI logic separate from DB logic
5. Document new tools in this README
