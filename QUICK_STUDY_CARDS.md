# Quick Study Cards - One-Page Per Role

---

# Ador Sula - Frontend Developer Cheat Sheet

## 🎯 Your Core Responsibility
Build and maintain the UI. Coordinate the team. Ensure product vision.

## 📂 Your 5 Most Important Files
1. `app/page.jsx` - Main chat interface
2. `app/schedule/page.jsx` - Calendar view  
3. `app/queue/page.jsx` - Queue management
4. `components/layout/nav-header.jsx` - Navigation
5. `lib/contexts/auth-context.jsx` - Auth state

## 💡 Key Concepts You Own
- **Protected Routes:** `<ProtectedRoute>` wrapper checks auth
- **Real-time Sync:** `window.dispatchEvent(new Event('chrona-refresh'))`
- **Theme System:** `useTheme()` hook from next-themes
- **Auth State:** `useAuth()` provides global user data
- **User Data:** `useUser()` gives simplified userId access

## 🔥 Questions You'll Get
**Q: How does the chat interface work?**  
A: User types → `handleSend()` → POST `/api/chat` → AI responds → Update messages state → Dispatch refresh event → Other pages update

**Q: How do protected routes work?**  
A: `ProtectedRoute` component checks `useAuth()`. If no user, redirect to `/login`. If loading, show spinner. If authenticated, render children.

**Q: How does theme switching work?**  
A: `ThemeToggle` calls `setTheme()` from next-themes → Updates `<html class="dark">` → CSS variables change → All components update instantly → Saved to localStorage

## 🚀 Your Go-To Commands
```bash
npm run dev              # Start dev server
npm run build           # Production build
npm run lint            # Check code quality
```

## 📊 Architecture You Should Draw
```
User → Protected Route → Page Component → API Call → Backend
                ↓
          Auth Context (global state)
                ↓
          Theme Provider (appearance)
```

---

# Arbio Qehaja - Database Designer Cheat Sheet

## 🎯 Your Core Responsibility
Design, structure, and optimize the database. Ensure data integrity and performance.

## 📂 Your 1 Most Important File
1. `supabase/schema.sql` - THE ENTIRE DATABASE ⭐⭐⭐

## 💡 Key Tables You Own

### Core Data
- **`events`** - Calendar events (user_id, title, start_time, end_time)
- **`queue_items`** - Unscheduled tasks (user_id, title, duration, status, scheduled_event_id)
- **`user_preferences`** - User settings (user_id, timezone, preferences JSONB)

### AI System
- **`ai_sessions`** - Chat sessions (user_id, created_at)
- **`ai_messages`** - Message history (session_id, role, content)
- **`ai_actions`** - AI decisions (session_id, tool_name, status)
- **`ai_action_logs`** - Audit trail (action_id, step, details)

## 🔥 Questions You'll Get
**Q: How is user data isolated?**  
A: Every table has `user_id UUID REFERENCES auth.users(id)`. Row Level Security (RLS) policies ensure users only see their own data. All queries include `WHERE user_id = $1`.

**Q: How do queue items relate to events?**  
A: `queue_items.scheduled_event_id` is a foreign key to `events.id`. When scheduled, status changes from 'pending' to 'scheduled', and the event_id is stored.

**Q: Why separate ai_actions and ai_action_logs?**  
A: `ai_actions` stores the high-level decision. `ai_action_logs` stores step-by-step execution details. One action can have multiple logs (validation, execution, completion).

## 🚀 Key SQL Patterns
```sql
-- Get upcoming events (most common query)
SELECT * FROM events
WHERE user_id = $1 AND start_time >= NOW()
ORDER BY start_time ASC;

-- Get pending queue items
SELECT * FROM queue_items
WHERE user_id = $1 AND status = 'pending'
ORDER BY priority DESC, created_at ASC;

-- Mark queue item as scheduled
UPDATE queue_items
SET status = 'scheduled', scheduled_event_id = $1
WHERE id = $2 AND user_id = $3;
```

## 📊 Database Diagram to Draw
```
auth.users (Supabase managed)
    ↓ (user_id)
    ├── events
    ├── queue_items → scheduled_event_id → events.id
    ├── user_preferences
    └── ai_sessions
            ↓ (session_id)
            ├── ai_messages
            └── ai_actions
                    ↓ (action_id)
                    └── ai_action_logs
```

## 🔧 Indexes You Must Know
- `events(user_id, start_time)` - Fast event queries
- `queue_items(user_id, status)` - Fast queue filtering
- `ai_actions(session_id)` - Fast action lookups

---

# Bjorni - Backend Developer Cheat Sheet

## 🎯 Your Core Responsibility
Build the AI backend. Implement business logic. Ensure safety and validation.

## 📂 Your 5 Most Important Files
1. `app/api/chat/route.js` - MAIN AI ORCHESTRATION ⭐⭐⭐
2. `lib/ai/intent-detector.js` - Classify user intent
3. `lib/ai/context-builder.js` - Prepare AI context
4. `lib/ai/tool-definitions.js` - OpenAI tools
5. `lib/validators/event-validator.js` - Zod validation

## 💡 Key Workflows You Own

### Chat API Flow (KNOW THIS BY HEART)
```
1. Receive user message + userId
2. Create/get AI session
3. Detect intent (LLM classification)
4. Build context (events, preferences, time)
5. Call OpenAI with tools
6. Validate tool calls (Zod)
7. Execute actions (service layer)
8. Log AI action
9. Return response + actions
```

### Safety Architecture (CRITICAL)
```
AI Output → Zod Validation → Service Layer → Database
         ↓ (if fails)
      Reject & Log Error
```

## 🔥 Questions You'll Get
**Q: How do you ensure AI safety?**  
A: Three-layer protection: (1) AI only returns structured JSON tools, never SQL. (2) Zod validates every tool output before execution. (3) Service layer enforces user_id isolation. AI never touches database directly.

**Q: Walk through creating an event.**  
A: User: "Lunch tomorrow 1pm" → Intent: CREATE_EVENT → Context: (current schedule, conflicts) → OpenAI returns create_event tool → Validate: {title, start_time, end_time} → Execute: `createEvent(userId, data)` → Log action → Return confirmation.

**Q: How does queue auto-removal work?**  
A: After creating an event, call `findAndMarkMatchingQueueItem(userId, eventTitle, eventId)`. It searches pending queue items with similar titles (ILIKE), marks first match as scheduled, stores event_id.

## 🚀 Key Code Patterns
```javascript
// Tool calling
const tools = shouldUseTools(intent) ? toolDefinitions : null
const result = await createChatCompletion(messages, tools)

// Validation
const validation = validateToolCall(toolName, args)
if (!validation.success) {
  warnings.push(`Validation failed: ${validation.error}`)
  continue
}

// Service layer
const result = await createEvent(userId, validatedArgs)
if (!result.success) {
  return error response
}
```

## 📊 Tools You Must Know
- **create_event:** title, start_time, end_time, description
- **update_event:** event_id, + any fields to update
- **delete_event:** event_id
- **add_to_queue:** title, duration_minutes, priority, notes

---

# Evelina Eminaj - CRUD & API Developer Cheat Sheet

## 🎯 Your Core Responsibility
Build CRUD endpoints. Connect frontend to backend. Validate data flow.

## 📂 Your 5 Most Important Files
1. `app/api/events/route.js` - GET events
2. `app/api/queue/route.js` - GET queue
3. `app/api/queue/[id]/route.js` - DELETE/PATCH queue item
4. `app/api/queue/schedule/route.js` - POST schedule
5. `lib/services/events-service.js` - Event CRUD

## 💡 Your API Endpoints

### Events
```javascript
GET /api/events?userId=xxx
→ Returns upcoming events for user
```

### Queue
```javascript
GET /api/queue?userId=xxx
→ Returns pending queue items

DELETE /api/queue/[id]?userId=xxx
→ Removes queue item

PATCH /api/queue/[id]
→ Updates queue item status

POST /api/queue/schedule
→ Creates event from queue item
```

## 🔥 Questions You'll Get
**Q: How do you ensure user data isolation?**  
A: Every endpoint requires `userId` parameter. Service layer includes `WHERE user_id = userId` in all queries. RLS policies enforce this at database level too.

**Q: What happens when scheduling a queue item?**  
A: POST `/api/queue/schedule` receives userId, queueItemId, event details → Validates with Zod → Calls `createEvent()` → Calls `markQueueItemScheduled()` → Returns both event and updated queue item.

**Q: How do you handle errors?**  
A: Try-catch blocks catch exceptions → Service layer returns `{success: false, error: message}` → API returns appropriate status code (400 for validation, 500 for server errors) → Frontend displays error message.

## 🚀 Standard API Structure
```javascript
export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const userId = searchParams.get('userId')
  
  if (!userId) {
    return NextResponse.json(
      { error: 'userId required' },
      { status: 400 }
    )
  }
  
  const result = await serviceFunction(userId)
  
  if (!result.success) {
    return NextResponse.json(
      { error: result.error },
      { status: 500 }
    )
  }
  
  return NextResponse.json({ data: result.data })
}
```

## 🔧 Service Layer Pattern
```javascript
export async function getQueueItems(userId) {
  try {
    const { data, error } = await supabaseAdmin
      .from('queue_items')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'pending')
    
    if (error) {
      return { success: false, error: error.message }
    }
    
    return { success: true, data }
  } catch (error) {
    return { success: false, error: error.message }
  }
}
```

---

# Dezi Kulla - UI/UX Designer Cheat Sheet

## 🎯 Your Core Responsibility
Design the interface. Ensure visual consistency. Optimize user experience.

## 📂 Your 5 Most Important Files (Visual Reference)
1. `app/page.jsx` - Main chat UI
2. `app/queue/page.jsx` - Queue design
3. `components/ui/button.jsx` - Button variants
4. `app/globals.css` - Theme colors, base styles
5. `tailwind.config.js` - Design tokens

## 💡 Design Principles You Own

### Product Vision
**Chrona is NOT a calendar app.**  
It's an AI assistant that happens to manage schedules.

**Hierarchy:**
1. Chat (primary)
2. Queue (supporting)
3. Calendar (reference)

**Aesthetic:**
- Linear: Clean, structured
- Notion: Calm, minimal
- ChatGPT: Conversational

### Color System
```
Light Mode:
- Background: White (#FFFFFF)
- Text: Near-black (#0A0A0A)
- Primary: Dark gray (#171717)
- Muted: Light gray (#F5F5F5)

Dark Mode:
- Background: Dark gray (#0A0A0A)
- Text: Near-white (#FAFAFA)
- Primary: Near-white (#FAFAFA)
- Muted: Dark gray (#262626)
```

### Typography
- **Display:** 24px - Page titles
- **Heading:** 18-20px - Sections
- **Body:** 14-16px - Content
- **Caption:** 12px - Metadata

### Spacing
- **Tight:** 8-16px - Dense
- **Normal:** 16-24px - Standard
- **Loose:** 32-64px - Sections

## 🔥 Questions You'll Get
**Q: Why is chat the main screen?**  
A: Users interact with Chrona through conversation, not clicks. Calendar is a reference, not the primary interface. Queue bridges the gap between "I need to do this" and "when exactly".

**Q: How does the design support the AI-first model?**  
A: Large chat input (easy access), message bubbles (conversational feel), minimal navigation (don't distract from chat), calendar is secondary (supporting view).

**Q: Explain the information hierarchy.**  
A: Priority 1: Chat interface (full-screen, centered). Priority 2: Navigation (subtle header). Priority 3: Schedule/Queue (separate dedicated pages, not sidebars competing for attention).

## 🚀 Key Components
```
Button Variants:
- default: Solid primary
- outline: Border only
- ghost: Transparent
- icon: Icon-only

Card States:
- default: Neutral border
- hover: Slight highlight
- active: Primary border
- disabled: Reduced opacity

Input States:
- default: Border + focus ring
- filled: Has value
- error: Red border
- disabled: Gray background
```

## 🎨 User Flows to Draw
```
New User:
Signup → Chat intro → "Schedule lunch tomorrow" → Success feedback → Check calendar

Queue Management:
Add to queue via chat → Go to queue page → Click "Schedule" → Event created → Queue item removed
```

## 📱 Mobile-First Considerations
- Touch targets: 44x44px minimum
- Bottom input bar: Thumb reach
- Simplified navigation
- Swipe gestures: Future

---

# Universal Quick Reference (All Members)

## Product in 30 Seconds
**Chrona:** AI scheduling assistant. Chat to schedule. Natural language. Smart queue. Auto-conflict detection.

## Tech Stack
Frontend: Next.js + React + Tailwind  
Backend: Next.js API Routes  
Database: Supabase (PostgreSQL)  
AI: OpenAI GPT-4  
Auth: Supabase Auth

## File Structure
```
app/          → Pages & API routes
components/   → Reusable UI
lib/          → Business logic
supabase/     → Database schema
```

## Quick Commands
```bash
npm run dev         # Start development
npm run build       # Production build
npm run lint        # Check code
```

## Key Features
1. Natural language scheduling
2. Smart queue with auto-removal
3. Conflict detection
4. Theme system (light/dark/system)
5. Real-time page sync
6. Full authentication

## When in Doubt
- Read `CURRENT_STATUS.md` first
- Check your role's critical files
- Trace the flow in code
- Ask teammates (collaboration is key!)

---

**Remember:** Know your area deeply. Understand how others' work connects to yours. Be honest about what you don't know. You're a team! 💪
