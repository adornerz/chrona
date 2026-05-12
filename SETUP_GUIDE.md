# Chrona Setup Guide

Complete guide to setting up the Chrona backend system.

---

## Prerequisites

- Node.js 18+ installed
- Supabase account (https://supabase.com)
- OpenAI API key (https://platform.openai.com)

---

## Step 1: Clone and Install

```bash
cd /path/to/chrona
npm install
```

---

## Step 2: Setup Supabase

### 2.1 Create a Project

1. Go to https://supabase.com
2. Create a new project
3. Wait for the database to initialize

### 2.2 Run Database Migration

1. Go to your Supabase project dashboard
2. Click on "SQL Editor" in the left sidebar
3. Create a new query
4. Copy the contents of `supabase/schema.sql`
5. Paste and run the SQL

This will create all required tables:
- `events`
- `ai_sessions`
- `ai_messages`
- `ai_actions`
- `ai_action_logs`
- `queue_items`
- `user_preferences`

### 2.3 Get Your Keys

1. Go to Project Settings → API
2. Copy these values:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` ⚠️ Keep secret!

---

## Step 3: Setup OpenAI

1. Go to https://platform.openai.com/api-keys
2. Create a new API key
3. Copy the key → `OPENAI_API_KEY`

---

## Step 4: Configure Environment Variables

Create `.env.local` file in the project root:

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
OPENAI_API_KEY=sk-your-openai-key
```

⚠️ **NEVER commit `.env.local` to git!**

---

## Step 5: Create a Test User

You need a user UUID to test the system.

### Option A: Via Supabase Dashboard

1. Go to Authentication → Users
2. Create a new user (email + password)
3. Copy the user's UUID

### Option B: Via SQL

```sql
-- In Supabase SQL Editor
INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  created_at,
  updated_at
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'test@example.com',
  crypt('password123', gen_salt('bf')),
  now(),
  now(),
  now()
)
RETURNING id;
```

Copy the returned `id` - this is your test user UUID.

---

## Step 6: Start the Development Server

```bash
npm run dev
```

Server should start at `http://localhost:3000`

---

## Step 7: Test the System

### Test 1: Health Check

```bash
curl http://localhost:3000/api/health
```

Expected response:
```json
{
  "status": "healthy",
  "services": {
    "supabase": { "status": "connected" },
    "openai": { "status": "connected" }
  }
}
```

If any service shows "error", check your `.env.local` configuration.

### Test 2: Chat Endpoint

Update `scripts/test-chat.js` with your test user UUID:

```javascript
const TEST_USER_ID = 'your-user-uuid-here'
```

Run a single test:

```bash
node scripts/test-chat.js "Schedule a meeting tomorrow at 3pm"
```

Or run all tests:

```bash
node scripts/test-chat.js
```

Expected output:
```
==========================================================
USER: Schedule a meeting tomorrow at 3pm
==========================================================

🤖 CHRONA: I've scheduled a meeting for tomorrow at 3pm.

✅ Actions Executed:
  - create_event: {
      "id": "...",
      "title": "Meeting",
      ...
    }

🔍 Debug Info:
  Intent: CREATE_EVENT
  Confidence: 0.95
  Session: abc123...
```

### Test 3: Frontend Integration

1. Navigate to `http://localhost:3000`
2. You should see the Chrona chat interface
3. Try sending a message (note: you'll need to integrate auth first)

---

## Step 8: Verify Database

Check that data was created:

```sql
-- In Supabase SQL Editor

-- Check sessions
SELECT * FROM ai_sessions ORDER BY created_at DESC LIMIT 5;

-- Check messages
SELECT * FROM ai_messages ORDER BY created_at DESC LIMIT 10;

-- Check actions (AI decisions)
SELECT 
  detected_intent,
  tool_name,
  status,
  created_at
FROM ai_actions 
ORDER BY created_at DESC 
LIMIT 10;

-- Check events
SELECT * FROM events ORDER BY created_at DESC LIMIT 5;
```

---

## Troubleshooting

### Problem: "Missing Supabase environment variables"

**Solution:**
- Check `.env.local` exists
- Verify all variables are set
- Restart the dev server after changing `.env.local`

### Problem: "OpenAI API error: 401"

**Solution:**
- Check your OpenAI API key is valid
- Verify you have credits available
- Make sure the key starts with `sk-`

### Problem: "Failed to create session"

**Solution:**
- Verify Supabase connection works (test with health endpoint)
- Check that `ai_sessions` table exists
- Review Supabase logs for errors

### Problem: "Validation failed: Invalid event ID"

**Solution:**
- Event IDs must be valid UUIDs
- Check that the event exists in the database
- Verify the event belongs to the requesting user

### Problem: Tables don't exist

**Solution:**
```bash
# Re-run the database migration
# Copy supabase/schema.sql content
# Paste in Supabase SQL Editor
# Execute
```

---

## Next Steps

### 1. Setup Authentication

The current system uses a user UUID directly. In production, implement proper auth:

```javascript
// Example using Supabase Auth
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(url, anonKey)

// Sign in
const { data, error } = await supabase.auth.signInWithPassword({
  email: 'user@example.com',
  password: 'password'
})

// Get user ID
const userId = data.user.id
```

### 2. Integrate with Frontend

Update the chat UI to call the API:

```javascript
// app/page.jsx
async function sendMessage(message) {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message,
      userId: currentUser.id // From auth
    })
  })
  
  const data = await response.json()
  return data
}
```

### 3. Add Rate Limiting

Install rate limiting package:

```bash
npm install express-rate-limit
```

Create middleware:

```javascript
// lib/middleware/rate-limit.js
import rateLimit from 'express-rate-limit'

export const chatRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 20, // 20 requests per minute
  message: 'Too many requests, please try again later.'
})
```

### 4. Setup Monitoring

Consider adding:
- Sentry for error tracking
- PostHog for analytics
- LogRocket for session replay
- DataDog for performance monitoring

### 5. Deploy to Production

Deploy to Vercel:

```bash
npm install -g vercel
vercel
```

Add environment variables in Vercel dashboard.

---

## Development Workflow

### Making Changes

1. **Add a new tool:**
   - Update `lib/ai/tool-definitions.js`
   - Add validator in `lib/validators/event-validator.js`
   - Handle in `app/api/chat/route.js`
   - Create service function if needed

2. **Modify AI behavior:**
   - Edit system prompt in `lib/ai/tool-definitions.js`
   - Adjust temperature in `lib/config/ai-config.js`
   - Update context builder if needed

3. **Change database schema:**
   - Update `supabase/schema.sql`
   - Run migration in Supabase
   - Update service functions

### Testing Changes

```bash
# Test specific message
node scripts/test-chat.js "Your test message here"

# Check health
curl http://localhost:3000/api/health

# View analytics
curl "http://localhost:3000/api/analytics?userId=your-uuid&days=7"
```

### Debugging

1. **Check logs:**
   ```bash
   # Terminal shows console.log output
   # Check for errors
   ```

2. **Query database:**
   ```sql
   -- See recent AI actions
   SELECT * FROM ai_actions ORDER BY created_at DESC LIMIT 10;
   
   -- Check for failures
   SELECT * FROM ai_actions WHERE status != 'success';
   ```

3. **Review action logs:**
   ```sql
   SELECT 
     al.*,
     a.user_message,
     a.detected_intent
   FROM ai_action_logs al
   JOIN ai_actions a ON a.id = al.action_id
   ORDER BY al.created_at DESC;
   ```

---

## Production Checklist

Before deploying to production:

- [ ] Set strong Supabase RLS policies
- [ ] Enable rate limiting
- [ ] Setup error monitoring (Sentry)
- [ ] Configure CORS properly
- [ ] Add request logging
- [ ] Setup backup strategy
- [ ] Document API for team
- [ ] Create runbook for incidents
- [ ] Setup alerting for failures
- [ ] Load test the API
- [ ] Review OpenAI usage limits
- [ ] Setup cost alerts

---

## Support

If you encounter issues:

1. Check this guide first
2. Review `BACKEND_README.md` for architecture
3. Check `API_DOCUMENTATION.md` for API details
4. Query `ai_actions` table for debugging
5. Check Supabase logs
6. Review OpenAI usage dashboard

---

## Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Supabase Documentation](https://supabase.com/docs)
- [OpenAI API Reference](https://platform.openai.com/docs)
- [Zod Documentation](https://zod.dev)
