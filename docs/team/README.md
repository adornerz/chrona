# Chrona — Team Presentation Guides

This folder contains a dedicated study/presentation guide for every member of the
Chrona team, plus a short summary of each, plus a **Section C reflection** answering
the final reflection/technical-understanding questions. Use the **full guide** to
understand and defend your part in depth; the **summary** as a one-page recap to skim
right before presenting; and the **reflection** to prepare your written/spoken Section
C answers (SDLC, UML/class diagram, technologies).

## Team & responsibilities

| Member | Role | Full guide | Summary | Section C reflection |
|--------|------|-----------|---------|----------------------|
| **Ador Sula** | Frontend Developer, Project Overseer | [ador-sula.md](ador-sula.md) | [summary](summaries/ador-sula-summary.md) | [reflection](reflections/ador-sula-reflection.md) |
| **Arbio Qehaja** | Database Designer | [arbio-qehaja.md](arbio-qehaja.md) | [summary](summaries/arbio-qehaja-summary.md) | [reflection](reflections/arbio-qehaja-reflection.md) |
| **Bjorni Zemani** | Backend Developer (AI pipeline & core logic) | [bjorni-zemani.md](bjorni-zemani.md) | [summary](summaries/bjorni-zemani-summary.md) | [reflection](reflections/bjorni-zemani-reflection.md) |
| **Evelina Eminaj** | CRUD & API Developer, Backend Assistant | [evelina-eminaj.md](evelina-eminaj.md) | [summary](summaries/evelina-eminaj-summary.md) | [reflection](reflections/evelina-eminaj-reflection.md) |
| **Dezi Kulla** | Backend Developer, UI Designer | [dezi-kulla.md](dezi-kulla.md) | [summary](summaries/dezi-kulla-summary.md) | [reflection](reflections/dezi-kulla-reflection.md) |

> **Note on the class diagram (Section C, part b):** the codebase is built from
> JavaScript modules rather than formal OO classes, so each reflection describes the
> system's *conceptual* class diagram — domain entities (Event, QueueItem, AiSession…),
> service classes, AI/logic classes, and UI components — consistently across all five
> files. There is also one real inheritance hierarchy in the code worth pointing to:
> `ChronaError` → `ValidationError` / `DatabaseError` / `AIError` /
> `AuthenticationError` in [lib/utils/errors.js](../../lib/utils/errors.js).

## What is Chrona, in one paragraph

Chrona is an **AI scheduling assistant**. You talk to it in plain English
("Schedule lunch tomorrow at 1pm", "move my standup to 4pm", "what's on my
week?"). It figures out what you want, looks at your existing calendar, and then
creates, updates, or deletes events for you — or, if you said you want to do
something but didn't say *when*, it drops the plan into a **queue** you can
schedule later. Every decision the AI makes is written to an audit log so the
whole chain of reasoning is traceable.

## A note on these role assignments

This is a course project, so the file-level "who wrote what" split below is the
**presentation assignment** — in practice the team built the system together. Each
guide is written so the assigned member can confidently explain *their* slice of
the system and how it connects to everyone else's. Where two roles touch the same
file (e.g. the Frontend Developer and the UI Designer both work on the UI), the
guides cross-reference each other.
