# Dezi Kulla — Summary (Backend Developer & UI Designer)

**One line:** I own the look and feel (design system, dark mode, the calendar/queue/
profile screens and dialogs) and I helped build the scheduling intelligence those
screens surface. Full guide: [../dezi-kulla.md](../dezi-kulla.md).

### The system in 30 seconds
Beyond the chat, Chrona has manual screens: a drag-and-drop calendar, a queue, and a
profile. They call the REST API (via the auth'd `apiFetch`), and when a write
conflicts the API returns **409 + a suggested slot** — my UI turns that into the
"Conflicts with X — Use it / Book anyway" experience. So my screens are where backend
intelligence becomes visible.

### My main files
- [app/globals.css](../../../app/globals.css) — design tokens in **OKLCH**, light
  (`:root`) + dark (`.dark`) palettes wired to Tailwind, FullCalendar theming,
  reduced-motion support.
- [components/theme-provider.jsx](../../../components/theme-provider.jsx) /
  [theme-toggle.jsx](../../../components/theme-toggle.jsx) /
  [theme-selector.jsx](../../../components/theme-selector.jsx) — light/dark/system,
  `D` hotkey, hydration-safe `mounted` guard.
- [app/schedule/page.jsx](../../../app/schedule/page.jsx) — FullCalendar, per-event
  colour by id hash, click-create, drag/resize with conflict-revert, responsive.
- [components/calendar/event-dialog.jsx](../../../components/calendar/event-dialog.jsx)
  — create/edit/delete + conflict→suggestion; UTC↔local input conversion.
- [app/queue/page.jsx](../../../app/queue/page.jsx) — priority-styled animated cards;
  **Schedule All** auto-avoids conflicts.
- [components/queue/](../../../components/queue/) — schedule + edit dialogs.
- [app/profile/page.jsx](../../../app/profile/page.jsx) — settings, theme picker,
  animated toggles.
- [components/ui/](../../../components/ui/) — shadcn primitives (Button cva variants, …).
- Scheduling support: [lib/scheduling/conflict.js](../../../lib/scheduling/conflict.js),
  [app/api/queue/schedule/route.js](../../../app/api/queue/schedule/route.js).

### Likely questions
- **How does dark mode work?** `next-themes` toggles `.dark` on `<html>`; every
  colour is a CSS variable redefined under `.dark`, so the app re-skins instantly.
- **Why OKLCH?** Perceptually uniform — easy matching light/dark palettes + contrast.
- **Why the `mounted` check?** Avoids hydration mismatch (server doesn't know the
  theme).
- **Calendar ↔ chat sync?** Listens for the `chrona-refresh` event and re-fetches.
- **Drag without double-booking?** PATCH new times; 409 → revert the drag + show
  suggestion.
- **Why convert dialog times?** DB stores UTC; `datetime-local` is local —
  `toLocalInput`/`fromLocalInput` convert both ways.
- **"Schedule All"?** Try each plan's time; on 409 adopt the suggested free slot and
  re-submit with `force`.
- **Unfinished in my area?** Notification *delivery* (toggles saved only); 2FA /
  connected accounts are placeholders.
