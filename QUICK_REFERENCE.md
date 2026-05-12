# Chrona Backend - Quick Reference

## 🚀 Quick Start

```bash
# 1. Install
npm install

# 2. Configure
cp .env.example .env.local
# Add your Supabase + OpenAI keys

# 3. Setup Database
# Run supabase/schema.sql in Supabase SQL Editor

# 4. Start
npm run dev

# 5. Test
curl http://localhost:3000/api/health
node scripts/test-chat.js "Schedule lunch tomorrow at 1pm"
```

---

## 📡 API Endpoints

### POST /api/chat
Main conversational interface
```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Schedule meeting tomorrow 3pm", "userId": "uuid"}'
```

### GET /api/health
System health check
```bash
curl http://localhost:3000/api/health
```

### GET /api/analytics
AI performance metrics
```bash
curl "http://localhost:3000/api/analytics?userId=uuid&days=7"
```

---

## 🗂️ Project Structure

```
/lib
  /ai          - Intent detection, OpenAI, tools, context
  /services    - Database operations (events, queue, AI)
  /validators  - Zod validation schemas
  /utils       - Helpers (dates, errors)
  /config      - AI configuration
  /supabase    - Supabase client

/app/api
  /chat        - Main orchestration endpoint
  /health      - Health monitoring
  /analytics   - Performance metrics

/supabase
  schema.sql   - Database schema

/scripts
  test-chat.js - Testing script
```

---

## 🔧 Key Files

| File | Purpose |
|------|---------|
| `lib/ai/intent-detector.js` | Classify user intent |
| `lib/ai/context-builder.js` | Build AI context |
| `lib/ai/tool-definitions.js` | Define AI tools |
| `lib/validators/event-validator.js` | Validate all inputs |
| `lib/services/events-service.js` | Event CRUD |
| `app/api/chat/route.js` | Main orchestration |
| `supabase/schema.sql` | Database tables |

---

## 🎯 AI Tools

| Tool | Purpose | Required Fields |
|------|---------|----------------|
| `create_event` | Create calendar event | title, start_time, end_time |
| `update_event` | Update existing event | event_id |
| `delete_event` | Delete event | event_id |
| `add_to_queue` | Add unscheduled plan | title, duration_minutes, priority |

---

## 📊 Database Tables

| Table | Purpose |
|-------|---------|
| `events` | Calendar events |
| `ai_sessions` | Conversation sessions |
| `ai_messages` | Chat messages |
| `ai_actions` | AI decision logs |
| `ai_action_logs` | Detailed action logs |
| `queue_items` | Unscheduled plans |
| `user_preferences` | User settings |

---

## 🔍 Common Queries

### View Recent AI Actions
```sql
SELECT user_message, detected_intent, tool_name, status
FROM ai_actions 
ORDER BY created_at DESC 
LIMIT 10;
```

### Check Validation Failures
```sql
SELECT user_message, tool_name, error_message
FROM ai_actions 
WHERE status = 'validation_failed'
ORDER BY created_at DESC;
```

### Intent Success Rates
```sql
SELECT 
  detected_intent,
  COUNT(*) as total,
  SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) as successful,
  ROUND(AVG(intent_confidence), 3) as avg_confidence
FROM ai_actions
GROUP BY detected_intent;
```

---

## 🐛 Debugging Checklist

### 1. API Not Responding
- [ ] Server running? (`npm run dev`)
- [ ] Port 3000 available?
- [ ] Check terminal for errors

### 2. Database Errors
- [ ] Tables exist? (Run schema.sql)
- [ ] Supabase URL correct?
- [ ] Service role key valid?
- [ ] Check Supabase logs

### 3. OpenAI Errors
- [ ] API key valid?
- [ ] Credits available?
- [ ] Rate limits not exceeded?
- [ ] Check OpenAI dashboard

### 4. Validation Failures
- [ ] Check error message in response
- [ ] Verify date format (ISO 8601)
- [ ] Check required fields present
- [ ] Review Zod schemas

---

## 🔒 Security Checklist

- [ ] Never commit `.env.local`
- [ ] Use service role key only in backend
- [ ] Validate all user inputs
- [ ] Check user ownership in services
- [ ] Enable RLS policies in Supabase
- [ ] Add rate limiting before production
- [ ] Sanitize error messages to client

---

## 📈 Performance Tips

### Optimize Context Size
```javascript
// In context-builder.js
const upcomingEvents = events
  .slice(0, 20) // Limit events in context
```

### Cache User Preferences
```javascript
// Add caching layer
const cachedPreferences = cache.get(`prefs_${userId}`)
```

### Reduce Token Usage
```javascript
// Use compact format
schedule_summary: "Meeting 9am, Lunch 12pm, Review 3pm"
```

---

## 🎨 Customization Points

### Change AI Model
```javascript
// lib/config/ai-config.js
models: {
  chat_completion: 'gpt-4o', // Change here
}
```

### Adjust Temperature
```javascript
// lib/config/ai-config.js
parameters: {
  chat_temperature: 0.7, // Lower = more deterministic
}
```

### Modify System Prompt
```javascript
// lib/ai/tool-definitions.js
export const systemPrompt = `Your custom prompt here...`
```

### Add Validation Rule
```javascript
// lib/validators/event-validator.js
.refine(
  (data) => /* your rule */,
  { message: "Your error message" }
)
```

---

## 🧪 Testing Commands

```bash
# Health check
curl http://localhost:3000/api/health

# Single test message
node scripts/test-chat.js "Your message here"

# Run all tests
node scripts/test-chat.js

# Check analytics
curl "http://localhost:3000/api/analytics?userId=YOUR_UUID&days=7"

# Database query
# (In Supabase SQL Editor)
SELECT * FROM ai_actions ORDER BY created_at DESC LIMIT 10;
```

---

## 📦 Environment Variables

```env
# Required
NEXT_PUBLIC_SUPABASE_URL=          # Supabase project URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=     # Supabase anon key
SUPABASE_SERVICE_ROLE_KEY=         # Supabase service key (SECRET!)
OPENAI_API_KEY=                    # OpenAI API key (SECRET!)
```

---

## 🚨 Common Errors

### "Missing Supabase environment variables"
→ Check `.env.local` exists and has all keys

### "OpenAI API error: 401"
→ Verify OpenAI API key is correct

### "Failed to create session"
→ Check Supabase connection and tables exist

### "Validation failed: Invalid event ID"
→ Event ID must be valid UUID

### "End time must be after start time"
→ Check date/time logic in request

---

## 💡 Pro Tips

1. **Use the analytics endpoint** to monitor AI accuracy
2. **Query ai_actions table** for debugging
3. **Keep context compact** to reduce costs
4. **Log everything** for audit trail
5. **Test with real user scenarios** early
6. **Monitor OpenAI usage** to control costs
7. **Enable Supabase RLS** before production
8. **Rate limit the API** to prevent abuse

---

## 📚 Documentation Index

- `BACKEND_SUMMARY.md` - What was built (overview)
- `BACKEND_README.md` - Architecture deep dive
- `API_DOCUMENTATION.md` - API reference
- `SETUP_GUIDE.md` - Setup instructions
- `QUICK_REFERENCE.md` - This file (cheat sheet)

---

## 🎯 Request Flow (Short Version)

```
1. POST /api/chat { message, userId }
2. Create/get session
3. Detect intent (OpenAI)
4. Build context (fetch events, preferences)
5. Call OpenAI with tools + context
6. Parse tool calls
7. Validate with Zod
8. Execute via service layer
9. Log action to database
10. Return response
```

---

## 🔗 Quick Links

- Supabase Dashboard: https://app.supabase.com
- OpenAI Dashboard: https://platform.openai.com
- Zod Docs: https://zod.dev
- Next.js Docs: https://nextjs.org/docs

---

## 📞 Need Help?

1. Check error message
2. Review relevant doc file
3. Query `ai_actions` table
4. Check service logs
5. Verify environment variables
6. Test with simple case first

---

**Keep this file bookmarked for quick reference!**
