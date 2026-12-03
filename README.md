# Flowspace

A self-initiated SaaS product concept: a calm project and team workspace, presented as a complete marketing site with a fully interactive demo workspace. Plain HTML, CSS and JavaScript — no framework, no build step.

## What is included

**Marketing site**
- Announcement bar, sticky header with mobile menu, hero with product preview
- Design-principles band, problem/solution section, feature bento (8 capabilities)
- Tabbed product tour (Board, List, Timeline, Reports), 4-step "how it works"
- Solutions by team (5 tabs) and a template gallery (6 templates)
- Integrations, trust and security, illustrative persona voices
- Pricing with monthly/annual toggle, 4 currencies and a full feature comparison table
- FAQ, journal (3 readable notes), newsletter form, closing CTA, full footer
- Info dialogs: Privacy, Terms, Local storage, Accessibility, About, Careers, Contact, Help, Status, Changelog, Press
- All imagery is inline SVG (icons, illustrated avatars, scenes) — no image files to host

**Interactive workspace** (opens full-screen from any "Try the workspace" button)
- Overview: metrics, today's focus, projects in motion, 7-day completion chart, activity feed
- My tasks: filters, project/person/sort controls, search, quick add, edit and delete
- Board: drag and drop, plus arrow buttons for keyboard and touch
- Projects: create, edit, delete, derived progress, start from a template
- Calendar: month view, click a day to add a task, mobile agenda list
- Team: workload by person
- Keyboard: `N` new task, `/` search, `Esc` close

## Run locally
Open `index.html` in a modern browser. Google Fonts (Fraunces, DM Sans) load from the network; the site falls back to system fonts offline.

## Demo boundaries
Flowspace is a fictional concept. There are no accounts, servers, payments, real integrations or real customers. Plans, prices, security statements and persona quotes are illustrative. Workspace changes are saved only in your browser's `localStorage` (key `flowspace.demo.v2`) and can be cleared with "Reset demo".

## Accessibility
Semantic landmarks, skip link, keyboard operation throughout, visible focus, reduced-motion support, live-region announcements for board moves and toasts, and a minimum 12px text size. No formal audit has been run.

## Files
- `index.html` — marketing site, SVG sprite and dialog shells
- `styles.css` — design system, sections, mock UIs, workspace and responsive rules
- `app.js` — site interactions and the workspace demo (state, views, forms, drag and drop)

© 2026 Flowspace. Self-initiated concept.
