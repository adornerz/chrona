# Dezi Kulla — Section C: Reflection & Technical Understanding

*Role: Backend Developer & UI Designer. Answers cover the design system and the
manual screens, plus my contribution to the scheduling logic.*

---

## a) SDLC Application [5 marks]

**1. How did your team apply each SDLC phase, with examples?**
- **Planning / Requirements:** We decided Chrona needs manual screens beside the
  chat — a calendar, a queue, and a profile — and a consistent, themeable visual
  identity with dark mode.
- **Analysis / Design:** I designed the **design system** (colour tokens in OKLCH,
  light/dark palettes, the shadcn component styling) and the layouts for the
  Schedule, Queue, and Profile pages, plus the dialog flows for create/edit/schedule.
- **Implementation:** I built `globals.css`, the theme components, the FullCalendar
  Schedule page, the Queue page, the Profile page, and the event/queue dialogs, and
  contributed to the scheduling endpoints/logic.
- **Testing:** Manual testing across light/dark, desktop/mobile, and the conflict
  flows (drag a clashing event, "Schedule All").
- **Deployment:** Verified the theming and responsive layouts on the deployed build.
- **Maintenance:** Accessibility passes (reduced-motion, focus states) and the
  mobile calendar toolbar.

**2. Most demanding phase?**
**Implementation**, especially making the UI consistent across two themes and
multiple screen sizes while wiring it to backend behaviour. The demanding part was
the conflict UX — turning a server 409 into a clear "Use it / Book anyway" choice in
several places (event dialog, schedule dialog, calendar drag). Strategy: I reused one
pattern everywhere (store the conflict, render an amber suggestion box, offer the
suggested slot or `force`), so the experience is identical and predictable.

**3. A moment you had to pivot.**
The calendar's drag-to-reschedule first **saved blindly**, which let users
double-book. We pivoted so a conflicting drag **reverts** (`info.revert()`) and shows
the suggested free slot. Cause: silently overwriting the schedule was confusing and
unsafe. I revised `handleEventChange` to inspect the 409 response, snap the event
back, and surface the suggestion — making the UI honour the backend's conflict
engine.

**4. Phase with the greatest influence?**
**Design.** The token-based design system is why the whole app — chat, calendar,
queue, profile, even the third-party FullCalendar — looks like one product in both
light and dark mode. Defining colours as variables once (`:root` / `.dark`) meant
every screen and component inherited a consistent, switchable theme without rework.

**5. One phase to revisit and improve?**
**Design (research).** I'd do more accessibility and usability work up front — colour
contrast audits across both themes, keyboard-only flows through the dialogs, and
testing the calendar on real mobile devices earlier — rather than retrofitting some
of it during implementation.

---

## b) UML / Class Diagram [10 marks]

**1. Structure of the class diagram.**
My slice is the **presentation layer**:
- `ThemeProvider` / `ThemeToggle` / `ThemeSelector` — theme state and switching.
- `SchedulePage` — wraps `FullCalendar`, owns event fetching and drag handlers.
- `QueuePage` — owns the queue list and "Schedule All".
- `ProfilePage` — settings + theme picker.
- Dialog components: `EventDialog`, `ScheduleDialog`, `QueueEditDialog`.
- Reusable UI primitives in `components/ui/` (`Button`, `Card`, `Dialog`, `Input`,
  `Textarea`, `Avatar`).
These components hold local state (form fields, conflict info) and call the REST API
through `apiFetch`. The relationship is composition: pages compose dialogs, which
compose UI primitives.

**2. One class explained — `EventDialog`.**
It's a controlled form for create/edit/delete of an event. It interacts with the
events API (`POST`/`PATCH`/`DELETE` via `apiFetch`), converts between UTC and the
local `datetime-local` input (`toLocalInput`/`fromLocalInput`), and handles the 409
conflict by storing the response and rendering a suggestion the user can accept
("Use it") or override ("Book anyway", which re-sends with `force`). `SchedulePage`
opens it for both new slots and existing events. It's a self-contained unit that
encapsulates the whole event-editing interaction.

**3. Did the class diagram change?**
Yes. `EventDialog` and `ScheduleDialog` gained their **conflict-handling state**
(`conflict`, `useSuggested()`, the `force` re-submit) once we connected the UI to the
backend's conflict engine — originally they just saved. `QueuePage` gained the
`handleScheduleAll` method that loops items and auto-adopts suggested slots. These
made the UI a true client of the scheduling intelligence rather than a dumb form.

**4. One key design decision.**
**Token-based theming** — every colour is a named CSS variable defined for light
(`:root`) and dark (`.dark`), and components reference only the names. Necessary to
support dark mode cleanly; it improved maintainability hugely because a theme change
is one class toggle on `<html>`, and even FullCalendar was themed by mapping its
variables to ours instead of overriding hundreds of styles.

**5. Improvements to the architecture.**
Extract a reusable `ConflictNotice` component (the amber suggestion box is duplicated
across the event and schedule dialogs), add a shared `useConflictSubmit` hook to
standardize the 409/`force` flow, and move the per-event colour logic into a small
util. Long-term, a documented component library (Storybook) would make the design
system reusable and testable.

---

## c) Technologies & Project Details [10 marks]

**1. Core technologies and why.**
- **Tailwind CSS 4 + shadcn/ui** — fast, consistent styling and accessible prebuilt
  components we could customize to the Chrona look.
- **CSS variables in OKLCH** — perceptually-uniform colours that make matching
  light/dark palettes and contrast straightforward.
- **next-themes** — robust light/dark/system switching with persistence.
- **FullCalendar** — a mature, interactive calendar (month/week/day, drag/resize) so
  we didn't build one from scratch.
- **Framer Motion** — smooth list/dialog animations.
- **Radix UI** (under shadcn) — accessible dialog primitives.

**2. A technical challenge and how we resolved it.**
**Theming a third-party widget (FullCalendar) to match the app in both modes.**
FullCalendar ships its own styles and didn't respect our dark theme. I resolved it by
mapping FullCalendar's CSS variables (`--fc-border-color`, `--fc-page-bg-color`,
`--fc-today-bg-color`, …) to our design tokens inside a `.chrona-calendar` scope, plus
a compact mobile toolbar via a media query. That made the calendar inherit our
light/dark palette automatically instead of fighting its defaults.

**3. A feature/module I was responsible for.**
The **Schedule page and its conflict-aware interactions**. Design process: render
events with stable per-id colours, support click-to-create and drag/resize, and make
every move respect the backend conflict engine. I ensured it worked in the broader
system by listening for the `chrona-refresh` event (so AI-created events appear
instantly), reusing the events API, and reverting drags that the server reports as
conflicts — connecting my UI directly to Bjorni's scheduling logic and Evelina's API.

**4. A tool that was harder than expected.**
**Dark mode without flicker / hydration mismatch.** Because the server can't know the
user's theme, the toggle would render the wrong icon for a moment. I overcame it with
a `mounted` flag that renders a neutral placeholder until the component mounts in the
browser, and by letting `next-themes` apply the class before paint. FullCalendar's
re-theming and the mobile re-mount (`key={isMobile ? …}`) were similar "make it
behave across environments" challenges.

**5. With more time/resources, what would you explore?**
A Storybook component library and visual regression tests, full WCAG accessibility
auditing, more polished mobile gestures on the calendar, user-customizable accent
colours (the token system already supports it), and actually wiring up the
notification toggles to a real delivery channel.
