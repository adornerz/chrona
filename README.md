# Chrona - AI Scheduling Assistant

**A safe, deterministic, and fully auditable AI scheduling engine.**

---

## 🎯 What is Chrona?

Chrona is an AI-powered scheduling assistant that helps users manage their calendar through natural conversation. The backend system uses OpenAI's GPT-4 to understand scheduling requests and safely execute calendar operations.

### Key Features

- 🤖 **Natural Language Understanding** - Talk to Chrona like a human assistant
- 🔐 **Full Authentication** - Email/password + OAuth (Google, GitHub)
- 🔒 **Safety-First Design** - AI never writes directly to database
- 📊 **Complete Auditability** - Every AI decision is logged
- ✅ **Validation Layer** - Zod schemas prevent invalid operations
- 🎯 **Intent Detection** - Understands what users want
- ⚡ **Context-Aware** - Considers existing schedule and conflicts
- 📋 **Smart Queue Management** - Auto-removes scheduled items
- 📈 **Analytics Built-in** - Monitor AI performance

---

## 🚀 Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Setup environment
cp .env.example .env.local
# Add your Supabase + OpenAI keys
# See QUICK_FIX.md if you need help getting keys

# 3. Setup database
# Run supabase/schema.sql in Supabase SQL Editor

# 4. Start development server
npm run dev

# 5. Open the app
# Navigate to http://localhost:3000
# You'll be redirected to /login
# Sign up for an account and start chatting!

# 6. Test the API (optional)
curl http://localhost:3000/api/health
```

**⚠️ Getting "supabaseKey is required" error?**  
👉 See [QUICK_FIX.md](./QUICK_FIX.md) for a 3-step solution!

**🚨 Environment setup issue?** [QUICK_FIX.md](./QUICK_FIX.md)  
**📖 Full setup instructions:** [SETUP_GUIDE.md](./SETUP_GUIDE.md)  
**🔧 Environment variables guide:** [ENVIRONMENT_SETUP.md](./ENVIRONMENT_SETUP.md)  
**🔐 Authentication guide:** [AUTH_IMPLEMENTATION.md](./AUTH_IMPLEMENTATION.md)  
**📋 Queue actions guide:** [QUEUE_ACTIONS_IMPLEMENTATION.md](./QUEUE_ACTIONS_IMPLEMENTATION.md)  
**✅ Current status:** [CURRENT_STATUS.md](./CURRENT_STATUS.md)  
**👥 Team knowledge distribution:** [TEAM_KNOWLEDGE_DISTRIBUTION.md](./TEAM_KNOWLEDGE_DISTRIBUTION.md)  
**📇 Quick study cards:** [QUICK_STUDY_CARDS.md](./QUICK_STUDY_CARDS.md)

---

## 📚 Documentation

### Getting Started
- **[SETUP_GUIDE.md](./SETUP_GUIDE.md)** - Complete setup instructions
- **[INTEGRATION_GUIDE.md](./INTEGRATION_GUIDE.md)** - UI integration details ⭐
- **[QUICK_REFERENCE.md](./QUICK_REFERENCE.md)** - Cheat sheet for developers

### Understanding the System
- **[BACKEND_README.md](./BACKEND_README.md)** - Architecture deep dive
- **[ARCHITECTURE.md](./ARCHITECTURE.md)** - Visual diagrams
- **[BACKEND_SUMMARY.md](./BACKEND_SUMMARY.md)** - What was built

### API & Troubleshooting
- **[API_DOCUMENTATION.md](./API_DOCUMENTATION.md)** - Complete API reference
- **[TROUBLESHOOTING.md](./TROUBLESHOOTING.md)** - Common issues & fixes
- **[CHANGELOG.md](./CHANGELOG.md)** - Version history

---

## 🏗️ Architecture

```
User Message → Intent Detection → Context Building → AI Processing
                                                           ↓
                                                    Tool Calls
                                                           ↓
Response ← Database ← Service Layer ← Validation ← Tool Arguments
```

### Core Principles

1. **AI Never Writes Directly to Database**
   - All operations go through validation
   - Service layer enforces security
   - Complete audit trail

2. **Validation at Every Step**
   - Zod schemas for type safety
   - Business rule validation
   - SQL injection prevention

3. **Complete Observability**
   - Every action logged to `ai_actions`
   - Detailed step logs in `ai_action_logs`
   - Built-in analytics endpoint

**📖 Full architecture: [ARCHITECTURE.md](./ARCHITECTURE.md)**

---

## 🛠️ Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: JavaScript (ES6+)
- **Database**: Supabase (Postgres)
- **AI**: OpenAI (GPT-4, GPT-4o-mini)
- **Validation**: Zod
- **Deployment**: Vercel (recommended)

---

## 📡 API Endpoints

### POST /api/chat
Main conversational interface

```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Schedule a meeting tomorrow at 3pm",
    "userId": "user-uuid"
  }'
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

**📖 Full API docs: [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)**

---

## 🎯 AI Capabilities

### Intent Classification
Understands these intents:
- `CREATE_EVENT` - Schedule new events
- `MOVE_EVENT` - Reschedule existing events
- `DELETE_EVENT` - Cancel events
- `QUERY_SCHEDULE` - Ask about schedule
- `ADD_TO_QUEUE` - Add unscheduled tasks

### Available Tools
- **create_event** - Creates calendar events
- **update_event** - Updates existing events
- **delete_event** - Deletes events
- **add_to_queue** - Adds unscheduled plans

### Context Awareness
- Fetches next 7 days of events
- Detects scheduling conflicts
- Considers user preferences
- Maintains conversation history

---

## 🗄️ Database Schema

### Core Tables
- `events` - Calendar events
- `ai_sessions` - Conversation sessions
- `ai_messages` - Chat history
- `ai_actions` - AI decision logs (critical for debugging)
- `ai_action_logs` - Detailed execution logs
- `queue_items` - Unscheduled plans
- `user_preferences` - User settings

**📖 Full schema: [supabase/schema.sql](./supabase/schema.sql)**

---

## 🔒 Security

### Input Validation
✅ Zod schemas for all inputs  
✅ Type checking  
✅ Format validation (ISO dates, UUIDs)  
✅ Business rule enforcement  

### Database Security
✅ User-scoped queries  
✅ Service role key for backend  
✅ Row Level Security policies  
✅ No SQL injection possible  

### Error Handling
✅ Graceful degradation  
✅ Safe error messages to client  
✅ Detailed logging for debugging  
✅ No sensitive data leakage  

---

## 📊 Monitoring & Analytics

### Built-in Analytics
- Intent classification accuracy
- Tool execution success rates
- Validation failure tracking
- Common error patterns
- User behavior insights

### Health Monitoring
- Service connectivity (Supabase, OpenAI)
- Response time tracking
- Error rate monitoring

### Audit Trail
Every AI decision includes:
- User message
- Detected intent
- Tool arguments
- Validation result
- Execution result
- Success/failure status

**📖 Analytics guide: [BACKEND_README.md](./BACKEND_README.md#monitoring)**

---

## 🧪 Testing

### Run Tests

```bash
# Health check
curl http://localhost:3000/api/health

# Single message test
node scripts/test-chat.js "Your message here"

# Run all test scenarios
node scripts/test-chat.js

# View analytics
curl "http://localhost:3000/api/analytics?userId=YOUR_UUID&days=7"
```

### Database Queries

```sql
-- View recent AI actions
SELECT * FROM ai_actions ORDER BY created_at DESC LIMIT 10;

-- Check for failures
SELECT * FROM ai_actions WHERE status != 'success';

-- Intent accuracy
SELECT 
  detected_intent,
  AVG(intent_confidence) as avg_confidence,
  COUNT(*) as count
FROM ai_actions
GROUP BY detected_intent;
```

---

## 🚀 Deployment

### Vercel (Recommended)

```bash
npm install -g vercel
vercel
```

Add environment variables in Vercel dashboard:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `OPENAI_API_KEY`

**📖 Full deployment guide: [SETUP_GUIDE.md](./SETUP_GUIDE.md#deployment)**

---

## 🎨 Customization

### Change AI Behavior
Edit `lib/ai/tool-definitions.js`:
```javascript
export const systemPrompt = `Your custom prompt...`
```

### Adjust Model Settings
Edit `lib/config/ai-config.js`:
```javascript
models: {
  chat_completion: 'gpt-4o', // or 'gpt-4o-mini'
}
```

### Add New Tool
1. Define in `lib/ai/tool-definitions.js`
2. Add Zod validator in `lib/validators/event-validator.js`
3. Handle in `app/api/chat/route.js`
4. Create service function

**📖 Extension guide: [BACKEND_README.md](./BACKEND_README.md#extending-the-system)**

---

## 📁 Project Structure

```
chrona/
├── app/
│   ├── api/
│   │   ├── chat/route.js       # Main orchestration
│   │   ├── health/route.js     # Health check
│   │   └── analytics/route.js  # Performance metrics
│   ├── page.jsx                # Frontend (chat UI)
│   └── layout.jsx              # Root layout
├── lib/
│   ├── ai/                     # AI modules
│   ├── services/               # Database operations
│   ├── validators/             # Zod schemas
│   ├── utils/                  # Helpers
│   ├── config/                 # Configuration
│   └── supabase/               # Supabase client
├── components/                 # React components
├── supabase/
│   └── schema.sql              # Database schema
├── scripts/
│   └── test-chat.js            # Testing script
└── docs/                       # Documentation
```

---

## 🤝 Contributing

### Development Workflow

1. Make changes
2. Test locally
3. Check logs in `ai_actions` table
4. Run test script
5. Update documentation if needed

### Adding Features

Follow these guidelines:
- Always add Zod validation
- Log all AI decisions
- Handle errors gracefully
- Keep AI logic separate from DB logic
- Document new features

---

## 📝 Example Usage

### Create an Event
```
User: "Schedule a team meeting tomorrow at 3pm for 1 hour"

Chrona: "I've scheduled a team meeting for tomorrow at 3pm for 1 hour."

Actions: Created event with:
- Title: "Team meeting"
- Start: 2026-05-13T15:00:00Z
- End: 2026-05-13T16:00:00Z
```

### Query Schedule
```
User: "What's on my schedule tomorrow?"

Chrona: "Tomorrow you have:
- Team standup at 9:00 AM (30 min)
- Lunch with Sarah at 1:00 PM (1 hour)
- Design review at 3:00 PM (1.5 hours)"
```

### Add to Queue
```
User: "I need to review the Q2 report, high priority, should take about an hour"

Chrona: "I've added 'Review Q2 report' to your queue with high priority (60 minutes)."
```

---

## 🐛 Troubleshooting

### Common Issues

**"Missing Supabase environment variables"**  
→ Check `.env.local` exists and has all required keys

**"OpenAI API error: 401"**  
→ Verify OpenAI API key is valid and has credits

**"Failed to create session"**  
→ Verify database tables exist (run schema.sql)

**"Validation failed"**  
→ Check error message for specific validation issue

**📖 Full troubleshooting: [SETUP_GUIDE.md](./SETUP_GUIDE.md#troubleshooting)**

---

## 📈 Performance

### Optimizations Included
- Limited context window (20 events max)
- Efficient database queries with indexes
- Compact AI context format
- Caching-ready service layer

### Cost Management
- Use GPT-4o-mini for intent classification
- Limit conversation history (10 messages)
- Compact schedule summaries
- Monitor token usage via OpenAI dashboard

---

## 🔮 Future Enhancements

Potential additions:
- [ ] Recurring events
- [ ] Calendar integrations (Google, Outlook)
- [ ] Voice input support
- [ ] Smart time suggestions
- [ ] Team/shared calendars
- [ ] Advanced reminders
- [ ] Multi-timezone support
- [ ] Mobile app

---

## 📄 License

MIT License - See LICENSE file for details

---

## 🙏 Acknowledgments

Built with:
- [Next.js](https://nextjs.org/)
- [Supabase](https://supabase.com/)
- [OpenAI](https://openai.com/)
- [Zod](https://zod.dev/)
- [shadcn/ui](https://ui.shadcn.com/)

---

## 📞 Support

For issues or questions:
1. Check documentation files
2. Query `ai_actions` table for debugging
3. Review API response errors
4. Check health endpoint status

---

## 🌟 Key Highlights

✅ **Production-Ready** - Complete error handling, logging, monitoring  
✅ **Safe by Design** - AI cannot bypass validation  
✅ **Fully Auditable** - Every decision logged  
✅ **Well-Documented** - 1,200+ lines of documentation  
✅ **Easy to Extend** - Modular architecture  
✅ **Observable** - Built-in analytics  

---

**Built with safety and reliability in mind. Ready to power your scheduling AI.**

For detailed information, see the documentation files linked above.
