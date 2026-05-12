# Chrona API Documentation

## Base URL

```
http://localhost:3000/api
```

---

## Endpoints

### 1. Chat Endpoint

**POST** `/api/chat`

Main conversational interface for interacting with Chrona AI.

#### Request Body

```json
{
  "message": "string (required)",
  "userId": "uuid (required)"
}
```

#### Example Request

```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Schedule a team meeting tomorrow at 3pm for 1 hour",
    "userId": "550e8400-e29b-41d4-a716-446655440000"
  }'
```

#### Success Response (200 OK)

```json
{
  "message": "I've scheduled a team meeting for tomorrow at 3pm for 1 hour.",
  "actions_executed": [
    {
      "tool": "create_event",
      "result": {
        "id": "123e4567-e89b-12d3-a456-426614174000",
        "title": "Team meeting",
        "start_time": "2026-05-13T15:00:00.000Z",
        "end_time": "2026-05-13T16:00:00.000Z",
        "created_at": "2026-05-12T10:30:00.000Z"
      }
    }
  ],
  "warnings": [],
  "debug": {
    "intent": "CREATE_EVENT",
    "confidence": 0.95,
    "session_id": "abc123..."
  }
}
```

#### Error Responses

**400 Bad Request** - Missing required fields

```json
{
  "error": "Missing required fields: message and userId"
}
```

**500 Internal Server Error** - Server error

```json
{
  "error": "Internal server error",
  "message": "An unexpected error occurred. Please try again.",
  "details": "Error details here..."
}
```

#### Supported Intents

1. **CREATE_EVENT** - Create new calendar event

   ```
   "Schedule lunch tomorrow at 1pm"
   "Add a meeting with John on Friday at 3pm for 2 hours"
   ```

2. **MOVE_EVENT** - Reschedule existing event

   ```
   "Move my meeting to 4pm"
   "Reschedule the team standup to tomorrow"
   ```

3. **DELETE_EVENT** - Cancel/delete event

   ```
   "Cancel my lunch meeting"
   "Delete tomorrow's standup"
   ```

4. **QUERY_SCHEDULE** - Ask about schedule

   ```
   "What's on my calendar tomorrow?"
   "Do I have any meetings this week?"
   "Am I free on Friday afternoon?"
   ```

5. **ADD_TO_QUEUE** - Add unscheduled task
   ```
   "I need to review the design docs sometime, about 45 minutes"
   "Add 'call dentist' to my queue, low priority"
   ```

---

### 2. Health Check

**GET** `/api/health`

Check system health and service connectivity.

#### Example Request

```bash
curl http://localhost:3000/api/health
```

#### Success Response (200 OK)

```json
{
  "timestamp": "2026-05-12T10:30:00.000Z",
  "status": "healthy",
  "services": {
    "supabase": {
      "status": "connected"
    },
    "openai": {
      "status": "connected"
    }
  }
}
```

#### Degraded Response (503 Service Unavailable)

```json
{
  "timestamp": "2026-05-12T10:30:00.000Z",
  "status": "degraded",
  "services": {
    "supabase": {
      "status": "connected"
    },
    "openai": {
      "status": "error",
      "error": "Connection timeout"
    }
  }
}
```

---

### 3. Analytics

**GET** `/api/analytics?userId={uuid}&days={number}`

Get AI performance analytics for a user.

#### Query Parameters

- `userId` (required) - User UUID
- `days` (optional) - Number of days to analyze (default: 7)

#### Example Request

```bash
curl "http://localhost:3000/api/analytics?userId=550e8400-e29b-41d4-a716-446655440000&days=7"
```

#### Success Response (200 OK)

```json
{
  "period_days": 7,
  "total_actions": 45,
  "successful_actions": 42,
  "success_rate": 93.33,
  "intent_breakdown": {
    "CREATE_EVENT": {
      "count": 20,
      "avg_confidence": 0.912,
      "total_confidence": 18.24
    },
    "QUERY_SCHEDULE": {
      "count": 15,
      "avg_confidence": 0.885,
      "total_confidence": 13.275
    },
    "DELETE_EVENT": {
      "count": 10,
      "avg_confidence": 0.95,
      "total_confidence": 9.5
    }
  },
  "tool_usage": {
    "create_event": {
      "total": 20,
      "success": 19,
      "validation_failed": 1,
      "execution_failed": 0
    },
    "delete_event": {
      "total": 10,
      "success": 10,
      "validation_failed": 0,
      "execution_failed": 0
    }
  },
  "validation_failures": 2,
  "execution_failures": 1,
  "recent_errors": [
    {
      "timestamp": "2026-05-12T09:15:00.000Z",
      "intent": "CREATE_EVENT",
      "tool": "create_event",
      "error": "End time must be after start time"
    }
  ]
}
```

---

## AI Tools

The AI uses these tools to perform actions:

### 1. create_event

Creates a new calendar event.

**Parameters:**

```json
{
  "title": "string (required, max 200 chars)",
  "start_time": "ISO 8601 datetime (required)",
  "end_time": "ISO 8601 datetime (required)",
  "description": "string (optional, max 1000 chars)",
  "location": "string (optional, max 200 chars)"
}
```

**Validation Rules:**

- `end_time` must be after `start_time`
- Times must be valid ISO 8601 format
- Duration cannot exceed 24 hours

**Example:**

```json
{
  "title": "Team Meeting",
  "start_time": "2026-05-13T15:00:00.000Z",
  "end_time": "2026-05-13T16:00:00.000Z",
  "description": "Quarterly planning discussion",
  "location": "Conference Room A"
}
```

### 2. update_event

Updates an existing event.

**Parameters:**

```json
{
  "event_id": "uuid (required)",
  "title": "string (optional)",
  "start_time": "ISO 8601 datetime (optional)",
  "end_time": "ISO 8601 datetime (optional)",
  "description": "string (optional)",
  "location": "string (optional)"
}
```

**Example:**

```json
{
  "event_id": "123e4567-e89b-12d3-a456-426614174000",
  "start_time": "2026-05-13T16:00:00.000Z",
  "end_time": "2026-05-13T17:00:00.000Z"
}
```

### 3. delete_event

Deletes a calendar event.

**Parameters:**

```json
{
  "event_id": "uuid (required)",
  "reason": "string (optional)"
}
```

**Example:**

```json
{
  "event_id": "123e4567-e89b-12d3-a456-426614174000",
  "reason": "Meeting cancelled by organizer"
}
```

### 4. add_to_queue

Adds an unscheduled item to the queue.

**Parameters:**

```json
{
  "title": "string (required, max 200 chars)",
  "duration_minutes": "number (required, 1-480)",
  "priority": "enum: 'low' | 'medium' | 'high' (required)",
  "notes": "string (optional, max 1000 chars)",
  "suggested_time": "ISO 8601 datetime (optional)"
}
```

**Example:**

```json
{
  "title": "Review design documents",
  "duration_minutes": 45,
  "priority": "high",
  "notes": "Focus on the new user flow",
  "suggested_time": "2026-05-14T14:00:00.000Z"
}
```

---

## Error Codes

| Code               | Description               |
| ------------------ | ------------------------- |
| `VALIDATION_ERROR` | Input validation failed   |
| `DATABASE_ERROR`   | Database operation failed |
| `AI_ERROR`         | AI service error          |
| `AUTH_ERROR`       | Authentication failed     |
| `INTERNAL_ERROR`   | Unexpected server error   |

---

## Rate Limits

- 20 requests per minute
- 100 requests per hour
- 1000 requests per day

Exceeding these limits will result in a `429 Too Many Requests` response.

---

## Best Practices

### 1. Natural Language Input

Be conversational. The AI understands various phrasings:

- ✅ "Schedule lunch with Sarah tomorrow at 1pm"
- ✅ "Add a meeting on Friday afternoon"
- ✅ "I need to meet John next Tuesday"

### 2. Provide Context

Include relevant details:

- Who (person/team)
- What (purpose)
- When (time/date)
- How long (duration)

### 3. Handle Warnings

Always check the `warnings` array for conflicts or issues:

```json
{
  "warnings": ["Note: This event conflicts with 'Team Standup'"]
}
```

### 4. Use Debug Info

In development, use the `debug` object to understand AI decisions:

```json
{
  "debug": {
    "intent": "CREATE_EVENT",
    "confidence": 0.95,
    "session_id": "abc123..."
  }
}
```

---

## Example Conversations

### Create an Event

```json
// Request
{
  "message": "I have dinner with Alex on Friday at 7pm for 2 hours",
  "userId": "user-uuid"
}

// Response
{
  "message": "I've scheduled dinner with Alex for Friday at 7pm for 2 hours.",
  "actions_executed": [{
    "tool": "create_event",
    "result": { ... }
  }]
}
```

### Query Schedule

```json
// Request
{
  "message": "What's on my schedule tomorrow?",
  "userId": "user-uuid"
}

// Response
{
  "message": "Tomorrow you have:\n- Team standup at 9:00 AM (30 min)\n- Lunch with Sarah at 1:00 PM (1 hour)\n- Design review at 3:00 PM (1.5 hours)",
  "actions_executed": []
}
```

### Add to Queue

```json
// Request
{
  "message": "I need to review the Q2 report sometime, high priority, should take about an hour",
  "userId": "user-uuid"
}

// Response
{
  "message": "I've added 'Review Q2 report' to your queue with high priority (60 minutes).",
  "actions_executed": [{
    "tool": "add_to_queue",
    "result": { ... }
  }]
}
```

---

## Troubleshooting

### Issue: "Failed to create session"

**Solution:** Check Supabase connection and ensure the `ai_sessions` table exists.

### Issue: "AI completion failed"

**Solution:** Verify OpenAI API key is valid and has sufficient credits.

### Issue: "Validation failed"

**Solution:** Check the error message for specific validation issues (e.g., invalid date format).

### Issue: "Event not found"

**Solution:** Ensure the event exists and belongs to the requesting user.

---

## Support

For issues or questions:

1. Check the logs in Supabase `ai_actions` table
2. Use the `/api/analytics` endpoint to identify patterns
3. Review the `BACKEND_README.md` for architecture details
