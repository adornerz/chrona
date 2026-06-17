# Dezi Kulla — Backend Developer & UI Designer

> Your job at the presentation: you have **two hats**. As **UI Designer** you own the
> look and feel — the design system (colours, theming, dark mode), the manual
> screens (Schedule calendar, Queue, Profile), and the dialogs. As **Backend
> Developer** you contributed to Chrona's **intelligent scheduling** — the conflict /
> next-free-slot logic that those screens surface, and the scheduling endpoints they
> call. Be ready to connect "the pretty calendar" to "the smart scheduling underneath."

---

## 1. How the system works (from scratch — know this cold)

### 1.1 What Chrona is
An AI scheduling assistant. Besides the chat, Chrona has full **manual** screens: a
drag-and-drop **calendar** (`/schedule`), a **queue** of unscheduled plans
(`/queue`), and a **profile/settings** page (`/profile`). These let users manage
their schedule by hand, and they all rely on the same smart scheduling rules the AI
uses. Designing those screens and helping build the scheduling logic behind them is
your area.

### 1.2 Core terms explained
- **Design system** — the shared visual language: colours, spacing, fonts, corner
  radius, component styles. Ours is built on **design tokens** (named CSS variables
  like `--primary`, `--background`) so the whole app stays consistent and themable.
- **CSS variable / token** — a named value (`--primary: ...`) you reuse everywhere.
  Change it once and the whole app updates. We define a light set in `:root` and a
  dark set in `.dark`.
- **OKLCH** — a modern way to write colours (`oklch(lightness chroma hue)`) that
  keeps perceived brightness consistent. All our colours use it.
- **Tailwind CSS** — utility-class styling (`className="flex gap-2"`). Our tokens are
  wired into Tailwind so classes like `bg-primary` and `text-muted-foreground` map
  to the variables.
- **shadcn/ui** — prebuilt React components (Button, Card, Dialog, Input, Textarea,
  Avatar) styled with Tailwind + our tokens. They live in `components/ui/`.
- **next-themes** — the library that switches between light/dark/system by toggling
  the `.dark` class on `<html>` and remembering the choice.
- **FullCalendar** — the third-party calendar widget that renders month/week/day
  views and supports click-to-create and drag-to-move.
- **Dialog / modal** — a pop-up window layered over the page (create/edit event,
  schedule a plan). We use Radix UI's accessible Dialog under shadcn.
- **Framer Motion** — animation library (`motion.div`, `AnimatePresence`) for fades,
  springs, and enter/exit transitions.
- **Conflict / next-free-slot** — the scheduling intelligence: detect when a new
  time overlaps an existing event and propose the next open slot in work hours.
- **Controlled component** — a form input whose value lives in React state; typing
  updates state, state re-renders the input.

### 1.3 How your screens fit the whole
The manual screens are thin clients over Evelina's REST API: they call
`/api/events`, `/api/queue`, `/api/queue/schedule`, `/api/preferences` (always via
Ador's `apiFetch` so the auth token is attached). When a write conflicts, the API
returns **409** with a suggested slot (Bjorni's engine), and **your UI** turns that
into the friendly "Conflicts with X — Use it / Book anyway" experience. So your work
is where backend intelligence becomes visible.

---

## 2. Your role: Backend Developer & UI Designer

### As UI Designer
You define the visual identity and build the interactive screens: the colour
system and dark mode (`globals.css`, theme components), the calendar view and its
custom theming, the queue list with priority colours and animations, the profile
settings, and the dialogs for creating/editing/scheduling. You make the app feel
polished and consistent, and accessible (keyboard, reduced-motion, focus states).

### As Backend Developer
You contributed to the **scheduling logic** — the conflict detection and
next-free-slot search that power the calendar's drag-to-reschedule and the queue's
"Schedule All", and the scheduling endpoints those features call. You work closely
with Bjorni's `lib/scheduling/conflict.js` and Evelina's `/api/queue/schedule`.

### What you must generally know about this role
- How design tokens + Tailwind + dark mode work together.
- How a controlled form/dialog manages state and submits to an API.
- How a 409 conflict response flows into a suggestion the user can accept in one
  click.
- The two-way conversion between UTC (stored) and the `datetime-local` input the
  user edits.

---

## 3. Your specific tasks (step by step)

1. **Design system & theming** ([globals.css](../../app/globals.css)): define light
   and dark tokens in OKLCH, wire them to Tailwind, and theme FullCalendar to match.
2. **Theme switching** ([theme-provider.jsx](../../components/theme-provider.jsx),
   [theme-toggle.jsx](../../components/theme-toggle.jsx),
   [theme-selector.jsx](../../components/theme-selector.jsx)): light/dark/system,
   a one-key (`D`) shortcut, and SSR-safe rendering.
3. **Schedule page** ([app/schedule/page.jsx](../../app/schedule/page.jsx)):
   FullCalendar with month/week/day, click-to-create, drag/resize-to-reschedule,
   per-event colours, responsive mobile layout, and conflict-aware moves.
4. **Event dialog** ([components/calendar/event-dialog.jsx](../../components/calendar/event-dialog.jsx)):
   create/edit/delete an event with the conflict → suggestion flow.
5. **Queue page** ([app/queue/page.jsx](../../app/queue/page.jsx)): priority-styled
   cards, remove, "Schedule All" (auto-avoiding conflicts), animated list.
6. **Queue dialogs** ([schedule-dialog.jsx](../../components/queue/schedule-dialog.jsx),
   [queue-edit-dialog.jsx](../../components/queue/queue-edit-dialog.jsx)).
7. **Profile page** ([app/profile/page.jsx](../../app/profile/page.jsx)): account
   info, theme picker, AI/notification toggles, security.
8. **Scheduling logic support**: contribute to conflict detection / next-free-slot
   and the schedule endpoints (with Bjorni & Evelina).

---

## 4. The files you wrote — explained in detail

### 4.1 [app/globals.css](../../app/globals.css) — the design system
This is the foundation of the whole look. Three parts to explain:

**Token mapping to Tailwind**
```css
@theme inline {
  --color-primary: var(--primary);
  --color-background: var(--background);
  --color-muted-foreground: var(--muted-foreground);
  --radius-lg: var(--radius);
  ...
}
```
This binds our semantic tokens to Tailwind's colour utilities, so `bg-primary`,
`text-muted-foreground`, `border-border`, etc. all resolve to our variables.

**Light and dark palettes (OKLCH)**
```css
:root {
  --background: oklch(1 0 0);              /* white */
  --foreground: oklch(0.145 0.008 326);    /* near-black text */
  --primary: oklch(0.518 0.253 323.949);   /* Chrona's purple/magenta */
  --muted-foreground: oklch(0.542 0.034 322.5);
  --radius: 0.625rem;
  ...
}
.dark {
  --background: oklch(0.145 0.008 326);     /* dark background */
  --foreground: oklch(0.985 0 0);           /* light text */
  --primary: oklch(0.452 0.211 324.591);
  ...
}
```
- `:root` is the **light** theme; `.dark` overrides the same variable names for
  **dark** mode. Because components only ever reference the *names* (`--primary`),
  flipping the `.dark` class on `<html>` re-skins everything instantly.
- OKLCH values are `lightness chroma hue` — e.g. dark mode just lowers the
  lightness while keeping the same hue family (~322–325, the brand purple).

**FullCalendar theming** — you mapped the calendar's own variables to our tokens so
it matches the app in both themes:
```css
.chrona-calendar {
  --fc-border-color: var(--border);
  --fc-page-bg-color: var(--card);
  --fc-today-bg-color: color-mix(in oklch, var(--primary) 8%, transparent);
  --fc-now-indicator-color: var(--destructive);
  --fc-event-text-color: #fff;
}
```
Plus button styling, a compact mobile toolbar (`@media (max-width: 767px)`), and a
`prefers-reduced-motion` block that nearly disables animations for users who ask for
less motion — an accessibility win worth mentioning.

### 4.2 Theme components
**[theme-provider.jsx](../../components/theme-provider.jsx)** wraps the app in
`next-themes` (`attribute="class"`, `defaultTheme="system"`, `enableSystem`) and adds
a **global hotkey**: pressing `D` (when not typing in a field) toggles light/dark.
```js
function isTypingTarget(target) {
  return target.isContentEditable || target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT"
}
```
The `isTypingTarget` guard means `D` won't toggle the theme while you're typing a "d"
into an input — a thoughtful detail.

**[theme-toggle.jsx](../../components/theme-toggle.jsx)** is the sun/moon button. It
uses a `mounted` flag:
```js
const [mounted, setMounted] = React.useState(false)
React.useEffect(() => setMounted(true), [])
if (!mounted) return (/* neutral placeholder */)
```
This avoids a **hydration mismatch**: on the server we don't know the user's theme,
so we render a neutral icon until the component mounts in the browser. Good thing to
be able to explain ("why the `mounted` check?").

**[theme-selector.jsx](../../components/theme-selector.jsx)** is the dropdown variant
(Light/Dark/System) with click-outside-to-close handling.

### 4.3 [app/schedule/page.jsx](../../app/schedule/page.jsx) — the calendar
**Per-event colour** from a hash of the id, so each event keeps a stable colour:
```js
function colorFor(id = "") {
  let hash = 0
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0
  return PALETTE[hash % PALETTE.length]
}
```
- Turns the id string into a number and picks a palette colour by remainder. Same id
  → same colour every render.

**Loading + cross-page refresh**
```js
useEffect(() => {
  if (!userId) return
  fetchEvents()
  const handleRefresh = () => fetchEvents()
  window.addEventListener("chrona-refresh", handleRefresh)
  return () => window.removeEventListener("chrona-refresh", handleRefresh)
}, [userId, fetchEvents])
```
Listens for the `chrona-refresh` event Ador's chat dispatches, so creating an event
by chat instantly updates the calendar.

**Mapping events for FullCalendar + interactions**
```js
const fcEvents = events.map((e) => ({ id: e.id, title: e.title, start: e.start_time, end: e.end_time, backgroundColor: colorFor(e.id), borderColor: colorFor(e.id), extendedProps: { raw: e } }))
```
- `select` (drag-select a time range) → open the create dialog prefilled.
- `eventClick` → open the edit dialog with the raw event (`extendedProps.raw`).
- `eventDrop` / `eventResize` → `handleEventChange`, which PATCHes the new times.

**Conflict-aware drag** — the standout backend-meets-UI moment:
```js
const res = await apiFetch(`/api/events/${event.id}`, { method: "PATCH", body: JSON.stringify({ start_time: startIso, end_time: endIso }) })
const data = await res.json()
if (res.status === 409) {
  info.revert()   // snap the event back
  setError(`That overlaps “${data.conflict?.title}”.` + (data.suggested_slot ? ` Next free slot: ${formatNice(data.suggested_slot.start_time)}.` : ""))
  return
}
```
If the move overlaps another event, the API returns 409, the calendar **reverts**
the drag (`info.revert()`), and we show the conflicting event + the suggested free
time. The responsive layout swaps to an agenda list view on mobile
(`key={isMobile ? "mobile" : "desktop"}` forces a clean re-mount).

### 4.4 [components/calendar/event-dialog.jsx](../../components/calendar/event-dialog.jsx) — create/edit/delete
A controlled form with the full conflict flow. Key ideas:

**Local-time editing** — the DB stores UTC, but `<input type="datetime-local">` works
in local time, so we convert both ways with Ador/Bjorni's helpers:
```js
start_time: toLocalInput(event.start_time),     // UTC ISO -> local input value (load)
...
start_time: fromLocalInput(form.start_time),    // local input value -> UTC ISO (save)
```

**Save with conflict handling**
```js
const res = await apiFetch(url, { method, body: JSON.stringify(payload) })
const data = await res.json()
if (res.status === 409) { setConflict(data); return }   // show suggestion UI
if (!res.ok) throw new Error(data.error || "Failed to save event")
onSaved?.(); onOpenChange(false)
```
- `save(false)` is a normal save; if it 409s we store the conflict and render the
  amber box.
- `useSuggested()` copies the suggested slot into the form fields; `save(true)`
  (Book anyway) re-submits with `force: true`.
- `mode` switches between "create" (POST `/api/events`) and "edit" (PATCH
  `/api/events/:id`); edit mode also shows a Delete button.

### 4.5 [app/queue/page.jsx](../../app/queue/page.jsx) — the queue
**Priority styling** via lookup maps (`priorityColors`, `priorityBgColors`,
`priorityDotColors`) so each card is tinted by importance. **Animated list** with
`AnimatePresence` so items spring in and slide out on removal.

**"Schedule All" auto-avoiding conflicts** — your scheduling-logic showcase:
```js
for (const item of [...queueItems]) {
  const base = item.suggested_time || addMinutesIso(new Date().toISOString(), 60)
  let res = await apiFetch("/api/queue/schedule", { method: "POST", body: JSON.stringify({ queueItemId: item.id, title: item.title, start_time: base, end_time: addMinutesIso(base, item.duration_minutes), description: item.notes || undefined }) })
  if (res.status === 409) {
    const data = await res.json()
    if (data.suggested_slot) {
      res = await apiFetch("/api/queue/schedule", { method: "POST", body: JSON.stringify({ ...data.suggested_slot fields..., force: true }) })
    }
  }
  if (res.ok) removeFromState(item.id)
}
```
For each pending plan, try its suggested/next-hour time; if it conflicts, take the
server's suggested free slot and re-submit with `force`. The result: every plan gets
scheduled into open gaps automatically.

### 4.6 Queue dialogs
**[schedule-dialog.jsx](../../components/queue/schedule-dialog.jsx)** — pick a start
time for one plan; end time is derived from its duration (`addMinutesIso`). Same 409
→ "Use it" suggestion flow as the event dialog. `defaultStart` seeds the picker with
the plan's suggested time or the next round hour.
**[queue-edit-dialog.jsx](../../components/queue/queue-edit-dialog.jsx)** — edit
title/duration/priority/notes; the priority picker is three toggle buttons.

### 4.7 [app/profile/page.jsx](../../app/profile/page.jsx) — settings
- A custom animated **`Toggle`** switch (Framer Motion `layout` springs the knob).
- Loads preferences from `/api/preferences`, edits name + timezone + work hours +
  default duration + AI/notification flags, and saves with `updateProfile` (name to
  Supabase auth metadata) + a `PUT /api/preferences` (everything else).
- The **theme picker** (Light/Dark/System cards) and the honest note that
  notification toggles are *saved but delivery isn't wired up yet*.

### 4.8 The shadcn UI components ([components/ui/](../../components/ui/))
Button, Card, Dialog, Input, Textarea, Avatar — the reusable primitives every screen
is built from. `button.jsx` uses **class-variance-authority (cva)** to define
variants (`default`, `outline`, `ghost`, `destructive`…) and sizes; you customized
these to the Chrona look. Worth showing one (`buttonVariants`) to explain how
variants keep buttons consistent.

### 4.9 Scheduling logic (backend hat)
You worked with the shared engine in
[lib/scheduling/conflict.js](../../lib/scheduling/conflict.js) and
[lib/ai/context-builder.js](../../lib/ai/context-builder.js) (`checkForTimeConflict`,
`findNextAvailableSlot`) and the
[queue/schedule](../../app/api/queue/schedule/route.js) endpoint — the same logic
your calendar and queue surfaces. Be ready to explain the overlap test
(`newStart < existingEnd && newEnd > existingStart`) and the forward 15-minute scan
within work hours.

---

## 5. Anything else you should be ready to answer

**Q: How does dark mode actually work?**
`next-themes` toggles a `.dark` class on `<html>`. Our CSS defines every colour as a
variable in `:root` (light) and re-defines the same variables under `.dark`. Components
only reference the variable names, so the whole app re-skins by flipping one class.
The choice persists in storage and can follow the system setting.

**Q: Why OKLCH instead of hex?**
OKLCH is perceptually uniform — equal lightness numbers look equally bright across
hues, which makes designing matching light/dark palettes and consistent contrast far
easier than juggling hex values.

**Q: Why the `mounted` check in the theme toggle?**
To prevent a hydration mismatch. The server can't know the user's theme, so we render
a neutral placeholder until the component mounts in the browser and the real theme is
known.

**Q: How does the calendar stay in sync with the chat?**
It listens for the `window` `chrona-refresh` event the chat dispatches after an AI
action, and re-fetches events. Same pattern on the queue page.

**Q: How does a drag-to-reschedule avoid double-booking?**
The drag PATCHes the new times; if they overlap another event the API returns 409, the
calendar reverts the drag and shows the conflict plus the suggested next free slot.

**Q: Why convert times for the dialog inputs?**
We store absolute UTC instants, but `datetime-local` inputs are in the user's local
time. `toLocalInput` converts UTC→local for editing and `fromLocalInput` converts
local→UTC for saving.

**Q: How does "Schedule All" decide times?**
It tries each plan's suggested time (or the next hour); on a 409 conflict it adopts the
server's suggested free slot and re-submits with `force`, packing plans into open gaps.

**Q: What's intentionally unfinished in your area?**
Notification *delivery* — the toggles are saved as preferences but nothing is sent yet;
2FA and connected-accounts in Security are placeholders.

**Files most associated with you:** [app/globals.css](../../app/globals.css),
[components/theme-provider.jsx](../../components/theme-provider.jsx),
[components/theme-toggle.jsx](../../components/theme-toggle.jsx),
[components/theme-selector.jsx](../../components/theme-selector.jsx),
[app/schedule/page.jsx](../../app/schedule/page.jsx),
[app/queue/page.jsx](../../app/queue/page.jsx),
[app/profile/page.jsx](../../app/profile/page.jsx),
[components/calendar/event-dialog.jsx](../../components/calendar/event-dialog.jsx),
[components/queue/](../../components/queue/),
[components/ui/](../../components/ui/), plus scheduling support in
[lib/scheduling/conflict.js](../../lib/scheduling/conflict.js) and
[app/api/queue/schedule/route.js](../../app/api/queue/schedule/route.js).
