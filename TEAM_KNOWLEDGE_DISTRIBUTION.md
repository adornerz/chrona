# Chrona - Team Knowledge Distribution

**Project:** Chrona AI Scheduling Assistant  
**Last Updated:** May 12, 2026

---

## Team Structure

| Member | Role | Primary Responsibility |
|--------|------|----------------------|
| **Ador Sula** | Frontend Developer, Project Overseer | Frontend development, project coordination, product vision |
| **Arbio Qehaja** | Database Designer | Database architecture, data models, Supabase structure |
| **Bjorni** | Backend Developer | Backend development, business logic, core functionality |
| **Evelina Eminaj** | CRUD & API Developer, Backend Assistant | CRUD operations, API endpoints, backend-frontend integration |
| **Dezi Kulla** | UI/UX Designer | Interface design, user experience, visual consistency |

---

# 1. Ador Sula - Frontend Developer, Project Overseer

## Primary Responsibilities
- Frontend development (UI components, pages, client-side logic)
- Overall project coordination
- Product vision implementation
- Code quality and architecture decisions
- Team coordination and feature integration

## Must Know

### Core Concepts
- **Next.js App Router** architecture and file-based routing
- **React hooks** (useState, useEffect, useContext, custom hooks)
- **Client vs Server Components** in Next.js 14+
- **TailwindCSS** utility-first styling
- **shadcn/ui** component library usage and customization
- **Authentication flow** with Supabase Auth
- **Theme system** with next-themes
- **State management** (Context API, local state)
- **Real-time updates** via custom events

### Technical Knowledge
- Component architecture and reusability
- Protected routes and auth guards
- Form handling and validation
- Error boundaries and loading states
- Responsive design principles
- Accessibility best practices

### Product Vision
- **Chrona is an AI assistant, not a calendar app**
- Chat-first interaction model
- Minimal, calm interface (Linear/Notion/ChatGPT inspired)
- Mobile-first but desktop-optimized
- Queue management for unscheduled tasks
- Auto-refresh across pages

## Files to Study

### Critical Files (Must Know Deeply)
```
📁 app/
  ├── page.jsx                      # Main chat interface
  ├── schedule/page.jsx             # Calendar view
  ├── queue/page.jsx                # Queue management
  ├── login/page.jsx                # Authentication
  ├── signup/page.jsx               # User registration
  ├── profile/page.jsx              # User settings
  └── layout.jsx                    # Root layout with providers

📁 components/
  ├── auth/
  │   └── protected-route.jsx       # Route protection
  ├── chat/
  │   ├── message-bubble.jsx        # Chat messages
  │   └── chat-input.jsx            # User input
  ├── layout/
  │   └── nav-header.jsx            # Navigation
  ├── theme-toggle.jsx              # Theme switcher
  └── ui/                           # shadcn/ui components
      ├── button.jsx
      ├── input.jsx
      ├── card.jsx
      └── [all UI components]

📁 lib/
  ├── contexts/
  │   └── auth-context.jsx          # Auth state management
  ├── hooks/
  │   └── use-user.js               # User data hook
  └── utils.js                      # Utility functions
```

### Important Documentation
- `README.md` - Project overview
- `CURRENT_STATUS.md` - Current project state
- `INTEGRATION_GUIDE.md` - UI integration guide
- `THEME_FEATURE.md` - Theme system
- `AUTH_IMPLEMENTATION.md` - Authentication
- `ARCHITECTURE.md` - System design

### Supporting Files
- `components/theme-provider.jsx`
- `app/globals.css`
- `tailwind.config.js`
- `next.config.js`

## Key Questions to Prepare For

1. **Architecture:**
   - Why did you choose Next.js App Router over Pages Router?
   - How does the protected route system work?
   - Explain the component structure and reusability strategy

2. **State Management:**
   - How is authentication state managed globally?
   - How do pages sync data after chat actions?
   - Why use Context API vs other state management?

3. **UI/UX:**
   - What design principles guide Chrona's interface?
   - How is the theme system implemented?
   - How do you ensure mobile-first responsive design?

4. **Integration:**
   - How does frontend communicate with backend APIs?
   - How are errors handled and displayed?
   - How do loading states work across the app?

5. **Features:**
   - Walk through the complete chat interaction flow
   - How does the queue auto-removal feature work?
   - Explain the schedule view's calendar logic

---

# 2. Arbio Qehaja - Database Designer

## Primary Responsibilities
- Database schema design and structure
- Data model relationships
- Query optimization and indexing
- Row Level Security (RLS) policies
- Database migrations and versioning

## Must Know

### Core Concepts
- **PostgreSQL** fundamentals and advanced features
- **Supabase** architecture and features
- **Database normalization** (3NF)
- **Foreign key relationships** and cascading
- **Indexes** for performance optimization
- **Row Level Security (RLS)** for data isolation
- **Triggers and functions** for automation
- **JSONB** data types for flexible storage
- **Timestamp management** (created_at, updated_at)

### Technical Knowledge
- SQL query writing and optimization
- Database constraints (NOT NULL, CHECK, UNIQUE)
- Transaction management (ACID properties)
- Index types (B-tree, GiST, GIN)
- Partitioning strategies
- Backup and recovery procedures

### Chrona-Specific
- **User data isolation** (all tables scoped to user_id)
- **AI action logging** for debugging and audit
- **Queue management** (pending → scheduled flow)
- **Event relationships** with queue items
- **Session and message history** storage

## Files to Study

### Critical Files (Must Know Deeply)
```
📁 supabase/
  └── schema.sql                    # COMPLETE DATABASE SCHEMA ⭐

📁 lib/services/
  ├── events-service.js             # Event CRUD patterns
  ├── queue-service.js              # Queue CRUD patterns
  └── ai-service.js                 # AI logging patterns
```

### Important Documentation
- `BACKEND_README.md` - Backend architecture
- `API_DOCUMENTATION.md` - API endpoint data requirements
- `ARCHITECTURE.md` - Data flow diagrams
- `SETUP_GUIDE.md` - Database setup instructions

## Database Tables Overview

### Core Tables
| Table | Purpose | Key Relationships |
|-------|---------|------------------|
| `events` | Calendar events | → user_id, queue items reference event_id |
| `queue_items` | Unscheduled tasks | → user_id, scheduled_event_id references events |
| `user_preferences` | User settings | → user_id (one-to-one) |

### AI System Tables
| Table | Purpose | Key Relationships |
|-------|---------|------------------|
| `ai_sessions` | Chat sessions | → user_id |
| `ai_messages` | Message history | → session_id |
| `ai_actions` | AI decisions | → session_id |
| `ai_action_logs` | Action audit trail | → action_id |

### Authentication
| Table | Purpose | Key Relationships |
|-------|---------|------------------|
| `auth.users` | Supabase Auth (managed) | Referenced by all user_id fields |

## Key Questions to Prepare For

1. **Schema Design:**
   - Explain the reasoning behind each table
   - Why separate ai_actions and ai_action_logs?
   - How do queue_items relate to events?

2. **Data Integrity:**
   - What constraints ensure data consistency?
   - How do foreign keys cascade on delete?
   - How are duplicates prevented?

3. **Performance:**
   - What indexes exist and why?
   - How would you optimize slow queries?
   - Explain the query patterns for events

4. **Security:**
   - How does Row Level Security work?
   - What RLS policies are in place?
   - How is user data isolated?

5. **AI Logging:**
   - Why store AI sessions and messages separately?
   - How does the action logging system work?
   - What data is tracked for debugging?

6. **Relationships:**
   - Draw the ER diagram from memory
   - Explain the user → events → queue flow
   - How do sessions relate to actions?

## SQL to Know by Heart

```sql
-- Event creation with user isolation
INSERT INTO events (user_id, title, start_time, end_time)
VALUES ($1, $2, $3, $4)
RETURNING *;

-- Queue item with scheduled event reference
UPDATE queue_items
SET status = 'scheduled', scheduled_event_id = $1
WHERE id = $2 AND user_id = $3;

-- Upcoming events query
SELECT * FROM events
WHERE user_id = $1
  AND start_time >= NOW()
  AND start_time <= NOW() + INTERVAL '7 days'
ORDER BY start_time ASC;
```

---

# 3. Bjorni - Backend Developer

## Primary Responsibilities
- Backend API development
- Business logic implementation
- AI integration with OpenAI
- System-side functionality
- Service layer architecture

## Must Know

### Core Concepts
- **Next.js API Routes** (App Router convention)
- **OpenAI API** (GPT-4, function calling, tool definitions)
- **Intent detection** and classification
- **Context building** for AI
- **Tool calling** and validation
- **Service layer pattern** (separation of concerns)
- **Error handling** and safety
- **Async/await** patterns
- **Promise handling** and error propagation

### Technical Knowledge
- RESTful API design
- HTTP status codes and responses
- Request/response validation
- Middleware concepts
- Environment variable management
- API security best practices
- Rate limiting considerations
- Logging and debugging

### Chrona-Specific
- **Safety-first AI** (never trust raw AI output)
- **Validation layer** (Zod schemas)
- **Tool definitions** for OpenAI
- **Context-aware scheduling** (conflict detection)
- **AI action logging** for debugging
- **Queue auto-removal** logic

## Files to Study

### Critical Files (Must Know Deeply)
```
📁 app/api/
  ├── chat/route.js                 # MAIN AI ORCHESTRATION ⭐
  ├── events/route.js               # Event endpoints
  ├── queue/
  │   ├── route.js                  # Queue list endpoint
  │   ├── [id]/route.js             # Queue item actions
  │   └── schedule/route.js         # Schedule queue item
  ├── health/route.js               # System health check
  └── analytics/route.js            # AI metrics

📁 lib/ai/
  ├── intent-detector.js            # Intent classification ⭐
  ├── context-builder.js            # AI context preparation ⭐
  ├── openai-client.js              # OpenAI wrapper
  └── tool-definitions.js           # OpenAI tools schema ⭐

📁 lib/services/
  ├── events-service.js             # Event CRUD
  ├── queue-service.js              # Queue CRUD + matching ⭐
  └── ai-service.js                 # AI logging

📁 lib/validators/
  └── event-validator.js            # Zod schemas ⭐

📁 lib/utils/
  ├── errors.js                     # Error classes
  └── date-utils.js                 # Date helpers
```

### Important Documentation
- `BACKEND_README.md` - Backend architecture ⭐
- `API_DOCUMENTATION.md` - API endpoints
- `ARCHITECTURE.md` - System flow
- `TROUBLESHOOTING.md` - Common issues
- `QUICK_REFERENCE.md` - Cheat sheet

### Supporting Files
- `lib/config/ai-config.js`
- `lib/supabase/client.js`
- `scripts/test-chat.js`

## Key Workflows to Know

### 1. Chat API Flow
```
User message
  ↓
Create/get session
  ↓
Detect intent (LLM)
  ↓
Build context (events, preferences)
  ↓
Call OpenAI with tools
  ↓
Validate tool calls (Zod)
  ↓
Execute actions (service layer)
  ↓
Log AI action
  ↓
Return response + actions
```

### 2. Auto-Removal Flow
```
AI creates event
  ↓
Check queue for matching title
  ↓
If match found:
  ↓
Mark queue item as scheduled
  ↓
Link event_id to queue_item
```

## Key Questions to Prepare For

1. **Architecture:**
   - Walk through the complete chat API flow
   - Why use a service layer pattern?
   - How does the validation layer work?

2. **AI Safety:**
   - How do you ensure AI outputs are safe?
   - What happens if validation fails?
   - Why never trust raw AI output?

3. **Intent Detection:**
   - How does intent classification work?
   - What intents are supported?
   - When are tools used vs simple responses?

4. **Context Building:**
   - What context is sent to the AI?
   - How do you keep context compact?
   - How are conflicts detected?

5. **Tool Calling:**
   - Explain the create_event tool schema
   - How does OpenAI function calling work?
   - What tools are available?

6. **Error Handling:**
   - How are errors caught and logged?
   - What happens on OpenAI API failure?
   - How do you handle validation errors?

7. **Queue Management:**
   - How does auto-removal matching work?
   - What happens when scheduling a queue item?
   - Explain the status flow (pending → scheduled)

## Code Patterns to Master

### API Route Structure
```javascript
export async function POST(request) {
  try {
    const body = await request.json()
    // Validate input
    // Call service layer
    // Return response
  } catch (error) {
    // Handle error
    return NextResponse.json({ error }, { status: 500 })
  }
}
```

### Service Layer Pattern
```javascript
export async function createEvent(userId, eventData) {
  try {
    const { data, error } = await supabaseAdmin
      .from('events')
      .insert({ user_id: userId, ...eventData })
      .select()
      .single()
    
    if (error) return { success: false, error: error.message }
    return { success: true, data }
  } catch (error) {
    return { success: false, error: error.message }
  }
}
```

### Zod Validation
```javascript
const createEventSchema = z.object({
  title: z.string().min(1),
  start_time: isoDateString,
  end_time: isoDateString,
})

const validation = validateToolCall('create_event', args)
if (!validation.success) {
  // Reject and log
}
```

---

# 4. Evelina Eminaj - CRUD & API Developer, Backend Assistant

## Primary Responsibilities
- CRUD operations implementation
- API endpoint development
- Backend-frontend integration
- Data validation and error handling
- Assisting backend development

## Must Know

### Core Concepts
- **CRUD operations** (Create, Read, Update, Delete)
- **RESTful API** conventions and HTTP methods
- **Next.js API Routes** structure
- **Request/Response** handling
- **Data validation** with Zod
- **Error handling** patterns
- **Service layer** pattern
- **Database queries** via Supabase client
- **Authentication** and user context

### Technical Knowledge
- HTTP methods (GET, POST, PATCH, DELETE)
- Status codes (200, 201, 400, 401, 404, 500)
- Request body parsing and validation
- Query parameters and URL params
- Error responses and messaging
- Async/await patterns
- JSON serialization
- CORS and security headers

### Chrona-Specific
- **User-scoped queries** (all data filtered by user_id)
- **Service layer** abstraction
- **Validation layer** (Zod schemas)
- **Response format** consistency
- **Error handling** strategy

## Files to Study

### Critical Files (Must Know Deeply)
```
📁 app/api/
  ├── events/route.js               # GET events ⭐
  ├── queue/
  │   ├── route.js                  # GET queue items ⭐
  │   ├── [id]/route.js             # DELETE/PATCH queue item ⭐
  │   └── schedule/route.js         # POST schedule queue item ⭐
  ├── health/route.js               # GET health check
  └── analytics/route.js            # GET analytics

📁 lib/services/
  ├── events-service.js             # Event CRUD ⭐
  ├── queue-service.js              # Queue CRUD ⭐
  └── ai-service.js                 # AI data access

📁 lib/validators/
  └── event-validator.js            # Zod validation ⭐

📁 lib/utils/
  └── errors.js                     # Error handling
```

### Important Documentation
- `API_DOCUMENTATION.md` - API reference ⭐
- `BACKEND_README.md` - Backend overview
- `QUEUE_ACTIONS_IMPLEMENTATION.md` - Queue API
- `TROUBLESHOOTING.md` - Common errors

## API Endpoints to Know

### Events API
```javascript
// GET /api/events?userId=xxx
// Returns upcoming events for user

// POST /api/events (via chat API)
// Creates new event
```

### Queue API
```javascript
// GET /api/queue?userId=xxx
// Returns pending queue items

// DELETE /api/queue/[id]?userId=xxx
// Removes queue item

// PATCH /api/queue/[id]
// Updates queue item status

// POST /api/queue/schedule
// Creates event from queue item
```

## Key Questions to Prepare For

1. **CRUD Operations:**
   - Explain each CRUD operation for events
   - How do you handle user isolation in queries?
   - What validations are performed?

2. **API Design:**
   - Why use different HTTP methods?
   - How do you structure API responses?
   - What error codes do you return?

3. **Service Layer:**
   - Why abstract database calls into services?
   - How do services return success/failure?
   - What's the benefit of this pattern?

4. **Validation:**
   - Where does validation happen?
   - What library is used for validation?
   - How do you handle validation errors?

5. **Integration:**
   - How does frontend call these APIs?
   - How do you pass user context?
   - How are errors communicated to frontend?

6. **Queue Management:**
   - Explain the schedule queue endpoint
   - How does DELETE differ from marking scheduled?
   - What happens when scheduling a queue item?

## Code Patterns to Master

### GET Endpoint
```javascript
export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const userId = searchParams.get('userId')
  
  if (!userId) {
    return NextResponse.json(
      { error: 'userId is required' },
      { status: 400 }
    )
  }
  
  const result = await getQueueItems(userId)
  
  if (!result.success) {
    return NextResponse.json(
      { error: result.error },
      { status: 500 }
    )
  }
  
  return NextResponse.json({ queue: result.data })
}
```

### DELETE Endpoint
```javascript
export async function DELETE(request, { params }) {
  const { id } = params
  const { searchParams } = new URL(request.url)
  const userId = searchParams.get('userId')
  
  const result = await deleteQueueItem(userId, id)
  
  if (!result.success) {
    return NextResponse.json(
      { error: result.error },
      { status: 500 }
    )
  }
  
  return NextResponse.json({ success: true })
}
```

### Service Function
```javascript
export async function getQueueItems(userId) {
  try {
    const { data, error } = await supabaseAdmin
      .from('queue_items')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'pending')
      .order('priority', { ascending: false })
    
    if (error) {
      return { success: false, error: error.message }
    }
    
    return { success: true, data: data || [] }
  } catch (error) {
    return { success: false, error: error.message }
  }
}
```

---

# 5. Dezi Kulla - UI/UX Designer

## Primary Responsibilities
- User interface design
- User experience design
- Visual consistency
- Design system maintenance
- Usability testing and iteration

## Must Know

### Core Concepts
- **Design principles** (hierarchy, contrast, alignment, proximity)
- **User-centered design** methodology
- **Information architecture**
- **Interaction design** patterns
- **Visual design** fundamentals (color, typography, spacing)
- **Accessibility** (WCAG guidelines)
- **Responsive design** (mobile-first approach)
- **Design systems** and component libraries
- **Usability testing** methods

### Technical Knowledge (Nice to Have)
- **TailwindCSS** classes and utilities
- **shadcn/ui** component structure
- **Figma/Design tools** for prototyping
- **CSS fundamentals** (flexbox, grid)
- **Animation principles** (transitions, timing)
- HTML structure understanding

### Chrona-Specific
- **Chat-first** interaction model
- **Minimal, calm** aesthetic
- **Linear/Notion/ChatGPT** design inspiration
- **Conversation over calendar** hierarchy
- **Mobile-first** but desktop-optimized
- **Theme system** (light/dark/system)

## Files to Study

### Critical Files (Visual Reference)
```
📁 app/
  ├── page.jsx                      # Main chat interface
  ├── schedule/page.jsx             # Calendar view
  ├── queue/page.jsx                # Queue management
  ├── login/page.jsx                # Login screen
  ├── signup/page.jsx               # Signup screen
  └── profile/page.jsx              # Profile settings

📁 components/
  ├── chat/
  │   ├── message-bubble.jsx        # Chat message design
  │   └── chat-input.jsx            # Input field design
  ├── layout/
  │   └── nav-header.jsx            # Navigation bar
  ├── theme-toggle.jsx              # Theme switcher
  └── ui/                           # Design system components
      ├── button.jsx                # Button variants
      ├── input.jsx                 # Input fields
      ├── card.jsx                  # Card containers
      ├── avatar.jsx                # User avatars
      └── [all UI components]

📁 Design Files
  └── app/globals.css               # CSS variables, theme colors
```

### Important Documentation
- `README.md` - Product vision
- `THEME_FEATURE.md` - Theme system details
- `CURRENT_STATUS.md` - Feature overview

### Key Design Files
- `app/globals.css` - Theme variables, base styles
- `tailwind.config.js` - Design tokens, theme config
- `components/ui/*` - Component library

## Design System Overview

### Color Palette
```css
/* Light Mode */
--background: 0 0% 100%;        /* White */
--foreground: 0 0% 3.9%;        /* Near-black */
--primary: 0 0% 9%;             /* Primary actions */
--muted: 0 0% 96.1%;            /* Subtle backgrounds */
--border: 0 0% 89.8%;           /* Borders */

/* Dark Mode */
--background: 0 0% 3.9%;        /* Dark background */
--foreground: 0 0% 98%;         /* Near-white */
--primary: 0 0% 98%;            /* Primary actions */
--muted: 0 0% 14.9%;            /* Subtle backgrounds */
--border: 0 0% 14.9%;           /* Borders */
```

### Typography Scale
- **Display:** 2xl (1.5rem / 24px) - Page titles
- **Heading:** xl-lg (1.125-1.25rem) - Section headers
- **Body:** sm-base (0.875-1rem) - Main content
- **Caption:** xs (0.75rem) - Secondary info

### Spacing System
- **Tight:** 0.5-1rem (2-4) - Dense layouts
- **Normal:** 1-1.5rem (4-6) - Standard spacing
- **Loose:** 2-4rem (8-16) - Section spacing

### Component States
- **Default:** Base appearance
- **Hover:** Slight opacity/color change
- **Active/Focus:** Border highlight
- **Disabled:** Reduced opacity
- **Loading:** Spinner animation
- **Error:** Red accent

## Key Questions to Prepare For

1. **Design Philosophy:**
   - Why is Chrona "chat-first, not calendar-first"?
   - What makes the interface "calm and minimal"?
   - How does Chrona differ from traditional calendar apps?

2. **User Experience:**
   - Walk through the main user flow (new user to scheduling)
   - How do users discover features?
   - What feedback do users get after actions?

3. **Visual Design:**
   - Explain the color palette choices
   - Why use neutral colors with subtle accents?
   - How does the theme system work?

4. **Information Architecture:**
   - Why is chat the main screen, not calendar?
   - How is the navigation structured?
   - What's the hierarchy of information?

5. **Interaction Design:**
   - How do users interact with the queue?
   - What micro-interactions exist?
   - How are errors communicated visually?

6. **Responsive Design:**
   - How does the layout adapt to mobile?
   - What changes between mobile and desktop?
   - Which features are mobile-first?

7. **Accessibility:**
   - How is keyboard navigation supported?
   - What ARIA labels are used?
   - How do themes help accessibility?

8. **Design System:**
   - Explain the component library structure
   - How is consistency maintained?
   - What variants exist for buttons?

## Design Patterns in Chrona

### Empty States
- **Purpose:** Guide users when no data exists
- **Elements:** Icon, message, action button
- **Example:** "No events scheduled yet. Start by chatting with Chrona!"

### Loading States
- **Purpose:** Show progress during async operations
- **Elements:** Spinner icon, loading text
- **Placement:** In-place, not full-screen overlays

### Error States
- **Purpose:** Communicate failures clearly
- **Elements:** Error icon (AlertCircle), message, retry action
- **Color:** Red accent, not overwhelming

### Success Feedback
- **Purpose:** Confirm actions completed
- **Elements:** Check icon, success message
- **Timing:** Brief, non-blocking

### Action Buttons
- **Primary:** Solid background (main actions)
- **Secondary:** Outline (alternative actions)
- **Ghost:** Transparent (subtle actions)
- **Icon:** Icon-only (compact actions)

## User Flows to Know

### 1. New User Onboarding
```
Signup → Chat intro → First schedule → Success
```

### 2. Scheduling an Event
```
Chat input → AI response → Confirmation → Calendar updated
```

### 3. Managing Queue
```
Queue page → View items → Schedule/Remove → Refresh
```

### 4. Theme Switching
```
Click toggle → Instant switch → Preference saved
```

## Usability Considerations

### Mobile
- **Touch targets:** Minimum 44x44px
- **Bottom navigation:** Easy thumb reach
- **Swipe gestures:** Future consideration
- **Text size:** Readable without zoom

### Desktop
- **Keyboard shortcuts:** D for theme, Enter to send
- **Hover states:** Clear feedback
- **Multi-column:** Utilize screen space
- **Focus indicators:** Visible keyboard navigation

### Accessibility
- **Color contrast:** WCAG AA minimum
- **Screen readers:** Semantic HTML, ARIA labels
- **Keyboard navigation:** All interactive elements
- **Focus visible:** Clear focus indicators

---

# Common Knowledge (All Team Members)

## Everyone Should Know

### Product Vision
- **What is Chrona?** AI-powered scheduling assistant
- **Core value prop:** Natural language scheduling
- **Not a calendar app:** AI assistant that happens to manage schedules
- **User base:** Busy professionals who hate traditional calendars

### Tech Stack
- **Frontend:** Next.js 14+, React, TailwindCSS, shadcn/ui
- **Backend:** Next.js API Routes
- **Database:** Supabase (PostgreSQL)
- **AI:** OpenAI GPT-4
- **Auth:** Supabase Auth
- **Hosting:** (TBD - Vercel recommended)

### Key Features
1. **Natural Language Scheduling:** Chat to add/modify events
2. **Smart Queue:** Unscheduled tasks auto-removed when scheduled
3. **Conflict Detection:** AI warns about overlapping events
4. **Theme System:** Light/Dark/System modes
5. **Real-time Updates:** Pages sync after chat actions
6. **Authentication:** Email/password + OAuth (Google, GitHub)

### Architecture Overview
```
User Interface (Next.js)
    ↓
Protected Routes
    ↓
Authentication (Supabase Auth)
    ↓
API Routes
    ↓
Service Layer
    ↓
Validation (Zod)
    ↓
AI Engine (OpenAI) + Database (Supabase)
```

### Development Workflow
1. **Environment Setup:** Copy `.env.example`, add keys
2. **Database Setup:** Run `schema.sql` in Supabase
3. **Install Dependencies:** `npm install`
4. **Run Dev Server:** `npm run dev`
5. **Test Changes:** Manual testing + scripts

### File Structure Logic
```
app/               # Pages and API routes
components/        # Reusable UI components
lib/               # Business logic, services, utilities
supabase/          # Database schema
scripts/           # Test and utility scripts
```

---

# Quick Reference

## Documentation Index

| Document | Audience | Purpose |
|----------|----------|---------|
| `README.md` | Everyone | Project overview, quick start |
| `SETUP_GUIDE.md` | Everyone | Installation and setup |
| `CURRENT_STATUS.md` | Everyone | Feature checklist, current state |
| `ARCHITECTURE.md` | Backend team | System design, data flow |
| `BACKEND_README.md` | Backend team | Backend architecture details |
| `API_DOCUMENTATION.md` | Evelina, Bjorni | API endpoint reference |
| `AUTH_IMPLEMENTATION.md` | Ador, Bjorni | Authentication system |
| `THEME_FEATURE.md` | Ador, Dezi | Theme system details |
| `INTEGRATION_GUIDE.md` | Ador, Evelina | UI-backend integration |
| `QUEUE_ACTIONS_IMPLEMENTATION.md` | All backend | Queue feature details |
| `TROUBLESHOOTING.md` | Everyone | Common issues and solutions |
| `CHANGELOG.md` | Everyone | Version history |

## Key Contacts

| Area | Contact | Backup |
|------|---------|--------|
| **Project Direction** | Ador Sula | - |
| **Database Issues** | Arbio Qehaja | - |
| **Backend/AI Issues** | Bjorni | Evelina Eminaj |
| **API/CRUD Issues** | Evelina Eminaj | Bjorni |
| **Design/UX Issues** | Dezi Kulla | Ador Sula |

## Study Priority

### Week 1 Focus (Understanding)
- [ ] Read `README.md` and `CURRENT_STATUS.md`
- [ ] Review your role-specific critical files
- [ ] Understand the product vision
- [ ] Set up development environment

### Week 2 Focus (Deep Dive)
- [ ] Study your critical files in detail
- [ ] Trace key workflows in code
- [ ] Test features related to your role
- [ ] Document any unclear areas

### Week 3 Focus (Mastery)
- [ ] Prepare for key questions
- [ ] Practice explaining your area
- [ ] Review team integration points
- [ ] Contribute improvements

---

# Interview Preparation Tips

## General Advice

1. **Know Your Files:** Can you navigate to and explain your critical files?
2. **Understand Why:** Don't just know "what" but "why" decisions were made
3. **Trace Flows:** Can you trace a user action through the system?
4. **Own Your Area:** Be confident in your specific responsibilities
5. **Know Integrations:** Understand how your work connects with others
6. **Have Examples:** Prepare specific examples from the code
7. **Be Honest:** If you don't know, say so, but explain how you'd find out

## Role-Specific Prep

### Ador (Frontend Lead)
- **Demo:** Walk through the UI, explaining each decision
- **Code Review:** Be ready to explain any component file
- **Integration:** Show how frontend calls backend APIs

### Arbio (Database)
- **Schema Walk-through:** Explain each table and relationship
- **Query Examples:** Write queries on the spot
- **Performance:** Discuss index strategy

### Bjorni (Backend)
- **Flow Diagram:** Draw the chat API flow
- **Code Deep-Dive:** Explain any backend file
- **AI Safety:** Articulate the validation strategy

### Evelina (CRUD/API)
- **API Demos:** Test each endpoint live
- **Error Handling:** Show how errors are caught
- **Integration:** Explain frontend-backend connection

### Dezi (UI/UX)
- **Design Tour:** Walk through the interface
- **User Flows:** Explain key user journeys
- **Design Decisions:** Justify visual choices

---

**Remember:** You're part of a team. It's okay to say "Arbio designed that part of the database" or "Bjorni implemented that AI logic." Know your area deeply, and know enough about others to understand how it all connects.

**Good luck! 🚀**
