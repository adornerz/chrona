# Ador Sula — Frontend Developer & Project Overseer

> Your job at the presentation: explain **what the user sees and touches**, how
> the screen talks to the server, and how the whole project fits together as one
> product. You are the person who should be able to answer *"show me the flow from
> a user typing a sentence to an event appearing on the calendar."*

---

## 1. How the system works (from scratch — know this cold)

### 1.1 What Chrona is

Chrona is a **web application** that acts as an AI scheduling assistant. A user
opens it in their browser, signs in, and chats with it in natural language. They
can say *"Schedule lunch tomorrow at 1pm"* and Chrona will create a calendar
event. They can say *"what's on my week?"* and it will read their schedule back.
Things they want to do "someday" go into a **queue** to be scheduled later.

### 1.2 The big pieces (every term explained)

- **Frontend** — the part that runs *in the user's browser*: the pages, buttons,
  chat window, calendar. Built with **React** and **Next.js**. This is mostly
  your area.
- **Backend** — code that runs *on the server*, not in the browser. It receives
  requests, talks to the database and to OpenAI, and sends answers back. In
  Next.js these live under `app/api/...` as "route handlers."
- **React** — a JavaScript library for building user interfaces out of
  **components** (reusable pieces of UI). A component is a function that returns
  HTML-like markup called **JSX**.
- **Next.js (App Router)** — the framework on top of React. It gives us file-based
  routing (a folder `app/login/page.jsx` automatically becomes the `/login` URL),
  and it lets us write backend API endpoints in the same project (`app/api/...`).
- **State** — data that can change over time inside a component (e.g. the list of
  chat messages). When state changes, React re-draws the screen. We manage it with
  the `useState` hook.
- **Hook** — a special React function whose name starts with `use` (`useState`,
  `useEffect`, `useRef`, plus our own custom hooks). Hooks let a component
  remember things and run side effects.
- **Supabase** — a hosted backend service that gives us a **PostgreSQL database**
  plus a ready-made **authentication** system (sign up, log in, OAuth, password
  reset). Think of it as "database + login as a service."
- **OpenAI / GPT-4o** — the large language model (the "AI brain"). We send it the
  conversation and a list of **tools** it is allowed to call; it replies either
  with text or with a request to run one of those tools.
- **Tool calling (a.k.a. function calling)** — instead of letting the AI write to
  our database directly (dangerous), we give it a menu of safe functions
  (`create_event`, `update_event`, `delete_event`, `add_to_queue`). The AI can
  only *ask* to run one with specific arguments; our server validates and executes
  it.
- **Tailwind CSS** — a styling system where you put utility classes directly on
  elements (`className="flex items-center gap-2"`) instead of writing separate CSS
  files.
- **shadcn/ui** — a set of pre-built, copy-into-your-project React UI components
  (Button, Card, Dialog, Input…) styled with Tailwind. They live in
  `components/ui/`.
- **Framer Motion** — an animation library (the `motion.div` you'll see) that makes
  things fade/slide in smoothly.
- **JWT / access token** — when a user logs in, Supabase gives the browser a signed
  **token** that proves who they are. The browser sends this token with every API
  request; the server verifies it.

### 1.3 The end-to-end flow (memorize this story)

1. The user types *"Schedule lunch tomorrow at 1pm"* in the chat box
   ([app/page.jsx](../../app/page.jsx)).
2. The browser sends a `POST` request to `/api/chat`, **attaching the user's
   access token** as a `Bearer` token (done by [lib/api/fetch.js](../../lib/api/fetch.js)).
3. The server ([app/api/chat/route.js](../../app/api/chat/route.js)) verifies the
   token to learn *who* the user is — it never trusts a user id sent from the
   browser.
4. The server loads the user's upcoming events + preferences from Supabase, builds
   a **context** describing their schedule, and sends everything to GPT-4o along
   with the four tools.
5. GPT-4o replies with a friendly message and, usually, one or more **tool calls**
   (e.g. `create_event` with a title and times).
6. The server **validates** each tool call (Zod), checks for **time conflicts**,
   and runs it against the database. Every step is logged.
7. The server returns JSON: the assistant's message, the list of actions it
   executed, and any warnings.
8. The browser renders the reply as a chat bubble and an **action card**, and fires
   a `chrona-refresh` event so the Schedule/Queue pages reload if they're open.

### 1.4 Key safety ideas (good to mention — shows maturity)

- The server **derives the user from the verified token**, so one user can never
  act as another.
- The AI can only act through **validated tools**, never raw database writes.
- `/api/chat` is **rate-limited** per user so nobody can drain the paid OpenAI key.
- All datetimes the AI produces are **local wall-clock times**; the server converts
  them to UTC deterministically instead of trusting the AI to do timezone math.

---

## 2. Your role: Frontend Developer & Project Overseer

### As Frontend Developer
You own everything the user actually sees and interacts with in the browser: the
**chat page**, the navigation, the message bubbles, the chat input (including the
microphone / voice features), the authentication context that keeps track of who is
logged in, and the small helper that attaches the auth token to every request. You
make sure the UI feels responsive (loading states, animations, error banners) and
that the data shown on screen stays in sync with the server.

### As Project Overseer
You are responsible for **the product as a whole** — that the pieces written by the
database, backend, API, and UI people actually combine into one coherent app that
matches the original vision. Practically that means: you understand every other
person's part well enough to integrate it, you defined the conventions everyone
follows (the `{ success, data, error }` result shape, the `apiFetch` wrapper, the
`chrona-refresh` event), and you can speak to the README, the stack choices, and
what is intentionally out of scope.

### What you must generally know about this role
- How React renders and re-renders based on **state**.
- The difference between **client components** (`"use client"`, run in the browser,
  can use hooks and the DOM) and server code (the API routes).
- How a browser request carries authentication and how the server checks it.
- The overall architecture diagram in §1.3 — you are the person expected to narrate
  it.

---

## 3. Your specific tasks (step by step)

### Task A — Build the chat experience ([app/page.jsx](../../app/page.jsx))
1. Keep a list of messages in state, seeded with a greeting.
2. When the user sends text: optimistically add their message to the list, show a
   "typing" animation, call `/api/chat`, then append the assistant's reply (with
   any action cards / warnings).
3. On the first load, fetch persisted history from `/api/chat/history` so the
   conversation survives a page reload.
4. Wire up **voice**: record audio, send it to `/api/transcribe`, then either drop
   the text into the input (one-shot mic) or send it immediately (hands-free
   conversation mode), and speak the reply aloud.
5. Add a "Clear chat" control that wipes the UI and archives the session on the
   server.

### Task B — Global app shell ([app/layout.jsx](../../app/layout.jsx))
Wrap every page in the **ThemeProvider** (dark/light) and **AuthProvider** (login
state), and load the fonts and metadata (title, favicon).

### Task C — Authentication state ([lib/contexts/auth-context.jsx](../../lib/contexts/auth-context.jsx) + [lib/hooks/use-user.js](../../lib/hooks/use-user.js))
Provide one source of truth for "who is logged in," subscribe to Supabase auth
changes, and redirect on sign-in/sign-out.

### Task D — Route protection ([components/auth/protected-route.jsx](../../components/auth/protected-route.jsx))
Bounce users who aren't logged in to `/login`, and show a spinner while we don't yet
know.

### Task E — Navigation ([components/layout/nav-header.jsx](../../components/layout/nav-header.jsx))
The top bar with links, the animated active-tab highlight, a responsive mobile
menu, theme toggle, and sign-out.

### Task F — Chat presentation components
Message bubbles ([message-bubble.jsx](../../components/chat/message-bubble.jsx)),
the input bar ([chat-input.jsx](../../components/chat/chat-input.jsx)), and the
result/warning cards ([action-card.jsx](../../components/chat/action-card.jsx)).

### Task G — Authenticated fetch wrapper ([lib/api/fetch.js](../../lib/api/fetch.js))
A single helper every component uses so the access token is always attached.

### Task H (Overseer) — Integration & conventions
Define the shared result shape, the `chrona-refresh` cross-page refresh event, and
keep the README accurate.

---

## 4. The files you wrote — explained in detail

### 4.1 [lib/api/fetch.js](../../lib/api/fetch.js) — the authenticated fetch wrapper

This is small but it is the glue between *every* frontend component and the backend.
Understand it fully.

```js
"use client"

import { supabase } from '@/lib/supabase/client'

export async function apiFetch(url, options = {}) {
  const { data } = await supabase.auth.getSession()
  const token = data?.session?.access_token

  const headers = new Headers(options.headers || {})
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }
  if (typeof options.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  return fetch(url, { ...options, headers })
}
```

- `"use client"` — marks this as browser code (it reads the logged-in session).
- `supabase.auth.getSession()` — asks the Supabase client for the **current login
  session**, which contains the `access_token` (the JWT proving identity).
- `new Headers(options.headers || {})` — start from whatever headers the caller
  passed (or none).
- `headers.set('Authorization', 'Bearer ' + token)` — attach the token. The server
  reads exactly this header in `getUserFromRequest`. This is *why* the backend never
  needs the browser to send a user id.
- The `Content-Type` block: if the body is a JSON **string**, we declare it as JSON.
  But if it's `FormData` (the audio upload), we deliberately **don't** set it, so
  the browser can add the special `multipart/form-data` boundary itself. This one
  detail is why voice uploads work.
- `fetch(url, { ...options, headers })` — call the real browser `fetch` with the
  merged options.

**Why it matters:** centralizing this means no component ever forgets to
authenticate. Every page (`schedule`, `queue`, `profile`, the chat) calls
`apiFetch`, not raw `fetch`.

### 4.2 [lib/contexts/auth-context.jsx](../../lib/contexts/auth-context.jsx) — global login state

A **React Context** is a way to share a value with the whole component tree without
passing it through every prop. Here it shares the logged-in user.

```jsx
const AuthContext = createContext({
  user: null, session: null, loading: true, signOut: async () => {}
})

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    async function loadUser() {
      const result = await getCurrentUser()
      if (result.success && result.data) setUser(result.data)
      setLoading(false)
    }
    loadUser()

    const subscription = onAuthStateChange(async (event, session) => {
      setSession(session)
      setUser(session?.user ?? null)
      setLoading(false)
      if (event === 'SIGNED_IN') router.push('/')
      else if (event === 'SIGNED_OUT') router.push('/login')
    })

    return () => { subscription?.unsubscribe() }
  }, [router])
  ...
}
```

- `createContext(...)` — defines the shared shape with sane defaults.
- The three `useState` calls hold the **user**, the **session**, and a **loading**
  flag (true until we've checked whether someone is logged in).
- `useEffect(() => {...}, [router])` — runs once after the component mounts (the
  `[router]` dependency basically means "on mount").
- `loadUser()` — asks Supabase who the current user is and stores them.
- `onAuthStateChange(...)` — subscribes to login/logout events. When the user signs
  in we redirect to `/` (home/chat); when they sign out we send them to `/login`.
  This is what makes the OAuth + email flows "just work."
- `return () => subscription?.unsubscribe()` — the **cleanup function**; React runs
  it when the provider unmounts so we don't leak the subscription.
- `useAuth()` (bottom of file) is the hook components call to read this state; it
  throws if used outside the provider, which catches setup mistakes early.

`useUser` is a tiny convenience wrapper:

```js
export function useUser() {
  const { user, loading } = useAuth()
  return { userId: user?.id || null, user, isLoading: loading }
}
```
It exposes just `userId`, the `user`, and `isLoading` — what most pages need.

### 4.3 [components/auth/protected-route.jsx](../../components/auth/protected-route.jsx)

```jsx
export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && !user) router.push('/login')
  }, [user, loading, router])

  if (loading) return (/* full-screen spinner */)
  if (!user) return null
  return <>{children}</>
}
```
Three states: **loading** → spinner; **not logged in** → redirect + render nothing;
**logged in** → render the page. Every authenticated page (`app/page.jsx`,
`/schedule`, `/queue`, `/profile`) is wrapped in this.

### 4.4 [app/page.jsx](../../app/page.jsx) — the chat page (your centerpiece)

This is the most important file to be able to explain. It is a client component
(`"use client"`). Key pieces:

**State and refs**
```jsx
const { userId } = useUser()
const [messages, setMessages] = useState([greeting])
const [inputValue, setInputValue] = useState("")
const [isLoading, setIsLoading] = useState(false)
const [isTranscribing, setIsTranscribing] = useState(false)
const [error, setError] = useState(null)
const [conversationMode, setConversationMode] = useState(false)
const messagesEndRef = useRef(null)

const conversationModeRef = useRef(false)
const sendingRef = useRef(false)
const userIdRef = useRef(userId)
```
- `messages` — the array of chat bubbles (starts with the greeting).
- `isLoading` — true while waiting for the AI; drives the typing dots.
- `isTranscribing` — true while audio is being turned into text.
- `conversationMode` — hands-free mode on/off.
- **Why the `...Ref` copies?** A `useRef` holds a value that survives re-renders and
  can be read inside callbacks/timers **without going stale**. The `sendMessage`
  callback is created once; if it read the `conversationMode` *state* it would
  capture an old value. Reading `conversationModeRef.current` always gives the
  latest. This is a deliberate, slightly advanced pattern — be ready to explain it.

**Sending a message**
```jsx
const sendMessage = useCallback(async (rawText) => {
  const text = (rawText ?? "").trim()
  if (!text || sendingRef.current || !userIdRef.current) return

  sendingRef.current = true
  setMessages((prev) => [...prev, { id: Date.now(), type: "user", content: text, timestamp: nowLabel() }])
  setInputValue("")
  setIsLoading(true)
  setError(null)

  try {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
    const response = await apiFetch("/api/chat", { method: "POST", body: JSON.stringify({ message: text, timezone }) })
    const data = await response.json()
    if (!response.ok) throw new Error(data.error || "Failed to get response")

    const replyText = data.message || "I processed your request."
    setMessages((prev) => [...prev, {
      id: Date.now() + 1, type: "assistant", content: replyText, timestamp: nowLabel(),
      metadata: { intent: data.debug?.intent, actions: data.actions_executed || [], warnings: data.warnings || [] }
    }])

    if ((data.actions_executed || []).length > 0) window.dispatchEvent(new Event("chrona-refresh"))

    if (conversationModeRef.current) {
      if (ttsSupported) speak(replyText)
      else startTurnRef.current()
    }
  } catch (err) {
    setError(err.message)
    setMessages((prev) => [...prev, { /* error bubble */ }])
    if (conversationModeRef.current) startTurnRef.current()
  } finally {
    setIsLoading(false)
    sendingRef.current = false
  }
}, [speak, ttsSupported])
```
Line by line of the important parts:
- `if (!text || sendingRef.current || !userIdRef.current) return` — ignore empty
  input, ignore if a send is already in flight (`sendingRef` is a re-entrancy
  guard), and ignore if we don't know the user yet.
- `setMessages((prev) => [...prev, {...}])` — **optimistic update**: we show the
  user's message instantly, before the server responds. `Date.now()` is a quick
  unique id.
- `Intl.DateTimeFormat().resolvedOptions().timeZone` — reads the **browser's real
  IANA timezone** (e.g. `Europe/Tirane`) and sends it so the server can convert the
  AI's local times to UTC correctly.
- `apiFetch(...)` — note we use the authenticated wrapper, not raw `fetch`.
- The assistant message stores `metadata` with the detected `intent`, the executed
  `actions` (rendered as cards) and `warnings`.
- `window.dispatchEvent(new Event("chrona-refresh"))` — **your integration trick**:
  if the AI changed the calendar, broadcast a custom event. The Schedule and Queue
  pages listen for it and reload. This keeps every open tab consistent without a
  global state library.
- `finally` always clears `isLoading` and the `sendingRef` guard so the UI never
  gets stuck.

**Loading history on mount**
```jsx
useEffect(() => {
  if (!userId) return
  let cancelled = false
  async function loadHistory() {
    const res = await apiFetch("/api/chat/history")
    if (!res.ok) return
    const data = await res.json()
    if (cancelled || !data.messages?.length) return
    const restored = data.messages.filter((m) => m.role !== "system").map((m) => ({ ... }))
    setMessages([greeting, ...restored])
  }
  loadHistory()
  return () => { cancelled = true }
}, [userId])
```
- Runs when `userId` becomes known.
- `let cancelled = false` + the cleanup `return () => { cancelled = true }` — guards
  against a **race condition**: if the component unmounts mid-request, we don't try
  to `setMessages` on a dead component.
- We filter out `system` messages (internal) and map DB rows into our bubble shape.

**Voice wiring** (high level — the heavy lifting is in the hooks):
- `useVoiceCapture({ onResult: handleAudio })` records the mic and hands back an
  audio file.
- `handleAudio` uploads it to `/api/transcribe`, gets text back, and either fills
  the input or sends it.
- `useSpeechSynthesis(...)` reads replies aloud; its `onEnd` callback re-opens the
  mic so hands-free mode loops: *speak → transcribe → reply aloud → listen again*.

### 4.5 [components/chat/message-bubble.jsx](../../components/chat/message-bubble.jsx)
Renders one bubble. Decides alignment from `message.type` (`user` right,
`assistant` left), shows the Chrona avatar for assistant messages, applies error
styling when `isError`, and renders any `ActionCard`/`WarningCard` underneath. The
`motion.div` with `initial/animate` gives each bubble a spring fade-in.

### 4.6 [components/chat/chat-input.jsx](../../components/chat/chat-input.jsx)
A **controlled input** (its `value` comes from the parent's state). It conditionally
shows a conversation-mode button, a mic button, and a send button, and changes the
placeholder based on whether we're recording/transcribing. It's "dumb" on purpose —
all logic lives in `app/page.jsx`; this component just reports clicks via callbacks.

### 4.7 [components/chat/action-card.jsx](../../components/chat/action-card.jsx)
Turns an executed action into a styled card. `ACTION_STYLES` maps each tool to an
icon, label, and colour (green=created, blue=updated, red=cancelled, amber=queued).
`formatRange(start, end)` produces a friendly "Mon, Jun 16 · 1:00 PM – 2:00 PM"
string. `WarningCard` renders the amber "couldn't book it" notices.

### 4.8 [components/layout/nav-header.jsx](../../components/layout/nav-header.jsx)
The top navigation. Notable details:
- `usePathname()` tells us the current URL so we can highlight the active tab.
- The active highlight uses Framer Motion's `layoutId="nav-active"` — a shared
  layout animation that makes the highlight *slide* between tabs.
- A `mobileOpen` state + `AnimatePresence` drives the collapsible mobile menu.

### 4.9 [app/layout.jsx](../../app/layout.jsx)
The root layout wraps the whole app: fonts, `<ThemeProvider>` then `<AuthProvider>`
around `{children}`. Order matters — theme outermost, then auth, then pages.

---

## 5. Anything else you should be ready to answer

**Q: Client vs server components?**
Anything with `"use client"` at the top runs in the browser and can use hooks,
state, and the DOM. Files under `app/api/` run on the server and never reach the
browser. Our pages are client components because they're interactive.

**Q: Why optimistic updates?**
So the chat feels instant — the user's message appears immediately while the
network request is still going. If it fails we append an error bubble.

**Q: How do the Schedule/Queue pages know to refresh after a chat action?**
The chat page dispatches a `window` `chrona-refresh` event; those pages add an
event listener in a `useEffect` and re-fetch. It's a lightweight pub/sub without
Redux/Zustand.

**Q: Why `useRef` for things like `conversationMode` when it's already state?**
Callbacks created with `useCallback` capture variables at creation time. Refs give
a stable container whose `.current` is always current, so timers and async
callbacks read fresh values without re-creating the callback on every render.

**Q: How does authentication actually reach the server?**
`apiFetch` reads the Supabase session token and sends it as `Authorization: Bearer
<token>`. The server verifies it with Supabase and derives the user id from it — the
browser never sends a user id directly. (See Evelina's
[get-user-from-request.js](../../lib/auth/get-user-from-request.js).)

**Q: What happens if the user isn't logged in?**
`ProtectedRoute` redirects to `/login`. The `AuthProvider` also redirects on
`SIGNED_OUT`.

**Q: What's intentionally not built? (Overseer answer)**
Automated tests/CI, recurring events, real notification *delivery* (toggles are
saved but nothing is sent), and a marketing landing page. The rate limiter is
in-memory per instance — for a multi-instance deploy you'd swap in Redis/Upstash.

**Q: Why Next.js?**
One project for both frontend and backend, file-based routing, great React 19
support, and easy deployment.

**Q (Overseer): How did you keep the team's code consistent?**
A shared `{ success, data, error }` return shape across services, the single
`apiFetch` wrapper for auth, the `chrona-refresh` event for cross-page sync, Zod
validation on every input, and the rule that the AI only acts through validated
tools. Those conventions are what let four people's code combine cleanly.

**Files most associated with you:** [app/page.jsx](../../app/page.jsx),
[app/layout.jsx](../../app/layout.jsx),
[lib/api/fetch.js](../../lib/api/fetch.js),
[lib/contexts/auth-context.jsx](../../lib/contexts/auth-context.jsx),
[lib/hooks/use-user.js](../../lib/hooks/use-user.js),
[lib/hooks/use-voice-capture.js](../../lib/hooks/use-voice-capture.js),
[lib/hooks/use-speech-synthesis.js](../../lib/hooks/use-speech-synthesis.js),
[components/chat/](../../components/chat/),
[components/layout/nav-header.jsx](../../components/layout/nav-header.jsx),
[components/auth/protected-route.jsx](../../components/auth/protected-route.jsx).
As Overseer you should also be comfortable with the README and everyone else's
guide.
