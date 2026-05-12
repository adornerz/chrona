# Chrona Troubleshooting Guide

## Common Issues and Solutions

---

### ✅ FIXED: Date Validation Error

**Issue:**
```
⚠️  Warnings:
  - Action "create_event" was rejected: Must be a valid ISO 8601 datetime string
```

**Root Cause:**
The Zod validator was too strict - it required the exact ISO format that `date.toISOString()` produces, but OpenAI sometimes returns valid dates in slightly different formats.

**Solution Applied:**
Updated `lib/validators/event-validator.js` to:
1. Accept any valid date string format
2. Transform it to strict ISO 8601 format
3. Still validate that the date is valid

**Code Change:**
```javascript
// Before (too strict)
const isoDateString = z.string().refine(
  (val) => {
    const date = new Date(val)
    return !isNaN(date.getTime()) && val === date.toISOString()
  }
)

// After (flexible but safe)
const isoDateString = z.string().refine(
  (val) => {
    const date = new Date(val)
    return !isNaN(date.getTime())
  }
).transform((val) => {
  return new Date(val).toISOString()
})
```

**Status:** ✅ Fixed

---

### Testing After Fix

Run the test again:
```bash
node scripts/test-chat.js "Schedule lunch tomorrow at 1pm"
```

Expected result: Event should be created successfully.

---

## Other Common Issues

### 1. Missing Environment Variables

**Error:**
```
Missing Supabase environment variables
```

**Solution:**
1. Check `.env.local` exists in project root
2. Verify all required variables are set:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   SUPABASE_SERVICE_ROLE_KEY=...
   OPENAI_API_KEY=...
   ```
3. Restart the dev server after changes

---

### 2. Database Connection Failed

**Error:**
```
Failed to create session
```

**Solutions:**
1. **Check Supabase URL and keys are correct**
2. **Verify tables exist:**
   ```bash
   # In Supabase SQL Editor, run:
   SELECT tablename FROM pg_tables 
   WHERE schemaname = 'public';
   ```
   Should show: events, ai_sessions, ai_messages, etc.
3. **Re-run schema if tables missing:**
   - Copy contents of `supabase/schema.sql`
   - Paste in Supabase SQL Editor
   - Execute

---

### 3. OpenAI API Errors

**Error:**
```
AI completion failed: 401 Unauthorized
```

**Solutions:**
1. **Verify API key:**
   - Key should start with `sk-`
   - Check at https://platform.openai.com/api-keys
2. **Check credits:**
   - Go to https://platform.openai.com/account/usage
   - Ensure you have available credits
3. **Test key directly:**
   ```bash
   curl https://api.openai.com/v1/models \
     -H "Authorization: Bearer $OPENAI_API_KEY"
   ```

---

### 4. Intent Detection Issues

**Symptom:**
AI returns generic response without taking action

**Possible Causes:**
1. **Low confidence:**
   - Check debug output for confidence score
   - If < 0.7, message might be ambiguous
2. **Unknown intent:**
   - Check if intent is in supported list
   - Intent should be one of: CREATE_EVENT, MOVE_EVENT, DELETE_EVENT, QUERY_SCHEDULE, ADD_TO_QUEUE

**Solutions:**
1. **Be more specific in message:**
   - Bad: "lunch"
   - Good: "Schedule lunch tomorrow at 1pm"
2. **Include key details:**
   - Who, what, when, how long
3. **Check ai_actions table:**
   ```sql
   SELECT 
     user_message,
     detected_intent,
     intent_confidence,
     status
   FROM ai_actions
   ORDER BY created_at DESC
   LIMIT 10;
   ```

---

### 5. Validation Failures

**Error:**
```
Validation failed: end_time: End time must be after start time
```

**Common Causes:**
1. **Time logic error:** End before start
2. **Date parsing error:** Invalid date format
3. **Missing required fields:** Title, start_time, end_time

**Solutions:**
1. **Check the raw tool call:**
   ```sql
   SELECT 
     tool_name,
     tool_arguments,
     validation_result
   FROM ai_actions
   WHERE status = 'validation_failed'
   ORDER BY created_at DESC
   LIMIT 5;
   ```
2. **Verify OpenAI is generating valid times**
3. **Check system prompt in `lib/ai/tool-definitions.js`**

---

### 6. Execution Failures

**Error:**
```
Failed to execute "create_event": Database error
```

**Common Causes:**
1. **RLS policies blocking access**
2. **Missing user_id**
3. **Invalid foreign key**
4. **Database connection lost**

**Solutions:**
1. **Check Supabase logs:**
   - Go to Supabase Dashboard → Logs
   - Look for errors around the timestamp
2. **Verify user exists:**
   ```sql
   SELECT id FROM auth.users WHERE id = 'your-user-uuid';
   ```
3. **Check RLS policies:**
   ```sql
   -- Temporarily disable RLS for testing
   ALTER TABLE events DISABLE ROW LEVEL SECURITY;
   ```
   ⚠️ Re-enable after testing!

---

### 7. Empty Response from AI

**Symptom:**
Response only contains "I processed your request" with no actions

**Possible Causes:**
1. **No tools provided to OpenAI**
2. **OpenAI chose not to call any tools**
3. **Query-only request (QUERY_SCHEDULE intent)**

**Solutions:**
1. **Check debug output:**
   - Look at intent type
   - QUERY_SCHEDULE doesn't use tools (expected)
2. **Review OpenAI response:**
   ```javascript
   // Add logging in app/api/chat/route.js
   console.log('AI Response:', JSON.stringify(aiResponse, null, 2))
   ```
3. **Check if tools are being sent:**
   ```javascript
   console.log('Tools sent:', tools)
   ```

---

### 8. Session Not Found

**Error:**
```
Session not found for user
```

**Solutions:**
1. **Session creation failed:**
   - Check ai_sessions table exists
   - Verify user_id is valid UUID
2. **Database permissions:**
   - Check service role key has write access
3. **Create session manually:**
   ```sql
   INSERT INTO ai_sessions (user_id, status)
   VALUES ('your-user-uuid', 'active')
   RETURNING *;
   ```

---

### 9. Conflict Detection Not Working

**Symptom:**
System allows overlapping events without warning

**Possible Causes:**
1. **Context not fetching all events**
2. **Conflict logic error**
3. **Events in different timezone**

**Solutions:**
1. **Check context builder:**
   ```javascript
   // In lib/ai/context-builder.js
   console.log('Events fetched:', events.length)
   ```
2. **Verify conflict detection:**
   ```javascript
   const conflict = checkForTimeConflict(start, end, existingEvents)
   console.log('Conflict check:', conflict)
   ```
3. **Check event times in DB:**
   ```sql
   SELECT 
     title,
     start_time,
     end_time
   FROM events
   WHERE user_id = 'your-uuid'
   ORDER BY start_time;
   ```

---

## Debugging Workflow

### Step 1: Check Health
```bash
curl http://localhost:3000/api/health
```

Should return:
```json
{
  "status": "healthy",
  "services": {
    "supabase": { "status": "connected" },
    "openai": { "status": "connected" }
  }
}
```

### Step 2: Check Database Logs
```sql
-- Recent AI actions
SELECT * FROM ai_actions ORDER BY created_at DESC LIMIT 5;

-- Failed actions
SELECT * FROM ai_actions WHERE status != 'success';

-- Recent messages
SELECT * FROM ai_messages ORDER BY created_at DESC LIMIT 10;
```

### Step 3: Check Application Logs
```bash
# Terminal running npm run dev
# Look for errors or warnings
```

### Step 4: Test with Simple Case
```bash
node scripts/test-chat.js "Schedule meeting tomorrow at 3pm for 1 hour"
```

### Step 5: Review Analytics
```bash
curl "http://localhost:3000/api/analytics?userId=YOUR_UUID&days=1"
```

---

## Getting Help

If you're still stuck:

1. **Check the documentation:**
   - BACKEND_README.md for architecture
   - API_DOCUMENTATION.md for API details
   - SETUP_GUIDE.md for configuration

2. **Query the database:**
   - Look at ai_actions for what AI decided
   - Check validation_result for why it failed
   - Review execution_result for DB errors

3. **Enable verbose logging:**
   ```javascript
   // Add to app/api/chat/route.js
   console.log('Step 1: Intent:', intentResult)
   console.log('Step 2: Context:', context)
   console.log('Step 3: AI Response:', aiResponse)
   console.log('Step 4: Validation:', validationResult)
   console.log('Step 5: Execution:', executionResult)
   ```

4. **Test components individually:**
   ```javascript
   // Test intent detection
   import { detectIntent } from './lib/ai/intent-detector.js'
   const result = await detectIntent("Schedule lunch tomorrow")
   console.log(result)
   ```

---

## Prevention

### Best Practices

1. **Always check health endpoint first**
2. **Review ai_actions table regularly**
3. **Monitor OpenAI usage/costs**
4. **Keep error logs**
5. **Test with simple cases before complex ones**
6. **Validate environment variables on startup**
7. **Use analytics to spot patterns**

---

## Quick Fixes Checklist

When something breaks, try these in order:

- [ ] Check `.env.local` has all variables
- [ ] Restart dev server
- [ ] Test health endpoint
- [ ] Check Supabase dashboard for errors
- [ ] Verify OpenAI dashboard shows requests
- [ ] Query ai_actions table
- [ ] Try a simple test message
- [ ] Check terminal logs
- [ ] Review recent code changes
- [ ] Clear node_modules and reinstall

---

## Known Limitations

1. **No recurring events** - Each event is one-time
2. **Limited context window** - Only 20 events in context
3. **No timezone auto-detection** - Uses UTC by default
4. **English only** - AI trained primarily on English
5. **Rate limits** - OpenAI has per-minute limits
6. **Cost** - OpenAI API calls cost money

---

## Status Dashboard

Use this SQL query to get system status:

```sql
SELECT 
  DATE(created_at) as date,
  COUNT(*) as total_actions,
  SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) as successful,
  ROUND(AVG(intent_confidence), 3) as avg_confidence
FROM ai_actions
WHERE created_at > NOW() - INTERVAL '7 days'
GROUP BY DATE(created_at)
ORDER BY date DESC;
```

---

Last Updated: May 12, 2026
