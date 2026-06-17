# Ador Sula — Summary (Frontend Developer & Project Overseer)

**One line:** I build everything the user sees and touches, and I keep the whole
project integrated as one product. Full guide: [../ador-sula.md](../ador-sula.md).

### The system in 30 seconds
User types plain English → browser POSTs to `/api/chat` with the auth token →
server verifies the user, reads their calendar, asks GPT-4o (with safe tools) →
server validates + conflict-checks + executes + logs → browser shows the reply and
action cards, and refreshes the calendar/queue. Stack: **Next.js 16 + React 19**,
**Supabase** (DB + auth), **OpenAI gpt-4o**, **Tailwind + shadcn/ui**, **Framer
Motion**.

### My role
- **Frontend:** the chat page, navigation, message bubbles, chat input + voice,
  auth state, route protection.
- **Overseer:** integration and the shared conventions (`{success,data,error}`
  result shape, `apiFetch` auth wrapper, the `chrona-refresh` cross-page event), and
  keeping the README/vision accurate.

### My main files
- [app/page.jsx](../../../app/page.jsx) — the chat UI: optimistic messages, history
  load, voice (record → `/api/transcribe` → send), TTS hands-free loop,
  `chrona-refresh` dispatch.
- [lib/api/fetch.js](../../../lib/api/fetch.js) — attaches the Supabase token as
  `Authorization: Bearer …`; skips JSON content-type for FormData (audio).
- [lib/contexts/auth-context.jsx](../../../lib/contexts/auth-context.jsx) +
  [use-user.js](../../../lib/hooks/use-user.js) — global login state, redirects on
  sign-in/out.
- [components/auth/protected-route.jsx](../../../components/auth/protected-route.jsx)
  — loading → spinner, no user → redirect, else render.
- [components/chat/](../../../components/chat/) — bubble, input, action/warning cards.
- [components/layout/nav-header.jsx](../../../components/layout/nav-header.jsx) —
  responsive nav with animated active tab.
- [app/layout.jsx](../../../app/layout.jsx) — wraps app in Theme + Auth providers.

### Likely questions
- **Client vs server components?** `"use client"` = runs in browser (hooks, DOM);
  `app/api/*` = server.
- **Why optimistic updates?** Instant feel; append an error bubble on failure.
- **How do pages refresh after a chat action?** A `window` `chrona-refresh` event;
  pages listen and re-fetch.
- **Why `useRef` mirrors of state?** So async callbacks read the latest value without
  being re-created.
- **How does auth reach the server?** `apiFetch` sends the token; server derives the
  user from it — the browser never sends a userId.
- **What's out of scope?** Tests/CI, recurring events, real notification delivery,
  landing page; rate limiter is in-memory.
