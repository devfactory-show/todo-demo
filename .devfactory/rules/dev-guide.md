# todo-demo: development guide (UI and UX)

## Purpose

A to-do list that looks modern and inviting on a 1080p video, starts in seconds and runs in a Live Preview without configuration. Small on purpose: every change an Agent makes must be visible and easy to judge on screen.

## Stack

- **Vite + React + TypeScript.** Nothing else at runtime besides `lucide-react` (icons) and `@fontsource-variable/inter` (the one typeface).
- **Styling:** plain CSS with custom properties. One `src/styles/tokens.css` holds every colour, radius, shadow, spacing and type value; components use CSS Modules that read only those tokens. No UI kit, no Tailwind, no CSS-in-JS runtime.
- **API:** Node 22 `node:http`-style handlers mounted as Vite middleware in development (`configureServer`), and served by one small `server.mjs` with the built files in production. In-memory storage. **One process, one port:** `npm run dev` serves the page and `/api` on the same port, and `GET /` answers HTML. That is what DevFactory's Live Preview expects.
- **Tests:** Vitest and Testing Library for the UI, Vitest for the API. `npm test` runs both.
- **Start time:** `npm install && npm run dev` ready in under 10 seconds on a warm cache. Do not add a dependency that slows it down.

## Visual direction

- **Calm and bright.** Off-white page background, white surfaces, one accent colour (indigo/violet family), soft neutral greys. Dark mode follows `prefers-color-scheme` with the same tokens, inverted.
- **Rounded and light.** Radii 10–16 px, soft low shadows on raised surfaces only (the card, menus), thin 1 px borders in a neutral tone. At most one subtle gradient: the page background. No glows, no neon.
- **Spacious.** An 8 px spacing grid. One centred column, max width 640 px, generous padding (32 px or more around the card).
- **Readable on video.** Base text 17 px, line height 1.5, Inter. A short type scale: 14 (meta and counts), 17 (body and task titles), 20 (the progress line), 32 (page title). Contrast at least WCAG AA; the accent on white passes AA for text.
- **One icon family:** `lucide-react`, 18–20 px, stroke 1.75. No emoji in the interface.

## Layout and components

- **Header:** the app name ("Today"), and a progress line such as "3 of 5 done", with a thin progress bar in the accent colour.
- **Add field:** a single input with placeholder "Add a task", an optional native date control labelled "Due date" beside it, and an accent "Add" button; Enter adds, the field and the date clear and the field keeps focus. A date without a title adds nothing.
- **Filters:** a segmented control All / Active / Done, with counts.
- **Task row:** a round checkbox, the title, a due chip ("Due 14 Dec", the year only outside the current year) or, when open and past due, an "Overdue: 9 Dec" label in the danger colour, a date control that sets or clears the due date, and a delete button that appears on hover and focus (always visible on touch screens). Double-click or Enter on a focused title edits it inline; Enter saves, Esc cancels. Done tasks show a strikethrough in a muted tone and never show as overdue.
- **Footer:** "Clear done" when at least one task is done.

## States

- **Empty:** a small inline-SVG illustration, "Nothing to do yet" and a hint "Add your first task above".
- **Loading:** two or three skeleton rows, never a spinner alone.
- **Error:** an inline banner with the reason in plain words and a "Try again" button (`role="alert"`).
- **Updates are optimistic:** a change shows at once and rolls back with the error banner if the API refuses it.

## Motion

- Short and purposeful: 150–200 ms ease-out for check, add (fade and slide in) and delete (fade and collapse).
- Everything respects `prefers-reduced-motion`: no movement, only instant state changes.

## Accessibility and keyboard

- Every control is reachable by Tab in visual order and has a visible focus ring in the accent colour.
- Inputs and buttons have labels (visible or `aria-label`); the progress line is `aria-live="polite"`.
- The checkbox is a real checkbox (or `role="checkbox"` with `aria-checked`), the filters a radio group with arrow keys.

## Copy

- Sentence case, short, plain English. No exclamation marks, no emoji, no jokes in error messages.

## Code conventions

- Components in `src/components/`, one per file, each with its CSS Module beside it. The API in `api/`.
- Stable `data-testid` attributes on the controls a test or a video uses: `add-input`, `add-date`, `add-button`, `task-row`, `task-checkbox`, `task-title`, `task-due`, `task-overdue`, `task-date`, `task-delete`, `filter-all`, `filter-active`, `filter-done`, `progress`, `clear-done`.
- New colours, sizes or shadows go into `tokens.css` first; a literal value in a component module is a bug.
- Every change keeps `npm test` green and adds or updates a test for the behaviour it changes.
