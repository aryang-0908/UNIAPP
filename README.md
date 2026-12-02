# Pulse — Mobile-First University Web App

Full-stack `.edu`-verified campus web application built for mobile and desktop browsers, backed by a Node.js + Express + WebSocket + SQLite API.

- **Repository**: https://github.com/aryang-0908/UNIAPP
- **Product Spec**: [PRD_WEB.md](PRD_WEB.md) · [UNIVERSITY APP.pdf](UNIVERSITY%20APP.pdf)

---

## UI & Design

- **Mobile-First Web Shell**: Centered `560px` single-thumb layout with a sticky top bar and 5-tab bottom navigation (`Home`, `Schedule`, `Confess`, `Services`, `Profile`).
- **Swiss Monochrome & Vermilion Theme**: Dark mode by default (`#0f0f10` canvas, `#161618` surfaces, `#ededf0` text, `#ff5549` Vermilion accent) with a 1-tap Light mode toggle (`#fafafa` canvas, `#ffffff` surfaces, `#c81e1e` accent).
- **Animated ASCII Elements**:
  - `AsciiBackgroundCanvas`: Performance-safe `8 fps` drifting glyph wave backdrop (`DPR <= 2`, pauses when offscreen or with `prefers-reduced-motion`).
  - `AsciiPulse` & `AsciiBar`: Live waveform indicator and tabular progress meters for FFCS slot overlaps and gym capacities.
  - ASCII section headers and entry pass frames (`+-- STUDENT ID --+`, `+-- GYM PASS --+`, `+-- ENTRY PASS --+`).
- **Inline Drawers (No Floating Modals)**: Notices, shortcut customization, event registration, QR passes, CSV exports, Lost & Found listings/claims, safety reporting (`InlineReportPanel`), and profile editing all expand inline in page flow.

---

## Architecture

- **`server/`** — Node.js + Express + WebSocket (`ws`) + SQLite (`node:sqlite`) running at `http://localhost:4000` (database persisted at `server/campus.db`).
- **`web/`** — Vite + React 19 + TypeScript + Tailwind CSS v4 + Motion (`motion/react`) + Lucide Icons running at `http://localhost:5173` (proxying `/api` and `/ws` to `localhost:4000`).

---

## Running Locally

### 1. Start the Backend API & WebSocket Server
```bash
cd server
npm install
npm start
```
Runs at `http://localhost:4000`.

### 2. Start the Web Frontend
```bash
cd web
npm install
npm run dev
```
Open **http://localhost:5173/** in your browser.

### 3. Production Build
```bash
cd web
npm run build
```

---

## Implemented Modules

1. **`.edu` / `.ac.in` Auth + 6-Digit OTP + Demo Roles**: Institutional domain validation with quick demo accounts for `Student`, `Club Lead`, `Gym Staff`, and `Moderator`.
2. **Home Overview**: Live Next Class countdown card, customizable 2×2 quick shortcuts, enrolled FFCS slots with overlap indicators, featured hackathon, shared free break, latest confession preview, and inline campus notices.
3. **FFCS Timetable & Events**:
   - **Timetable**: Mobile day-by-day schedule (`Mon`–`Fri`) + 12-slot picker, bulk FFCS text parser, friend comparison, and shared free break finder.
   - **Club Events**: Searchable events, inline registration forms, QR entry passes with 1-click token copy, and Club Lead CSV export/download.
   - **Hackathons**: Domain/prize/beginner filters, team registration, Looking-for-Team (`LFT`) posts, and 1-tap teammate DM.
4. **Accountable Anonymous Confessions**: Category filters (`Campus thought`, `Crush`, `Wholesome`), automated PII/doxxing guardrails, reactions, inline replies, and inline safety reporting (auto-hides at 3 unique reports).
5. **Campus Services**:
   - **Lost & Found**: Searchable listings, inline post composer, hidden ownership verification prompt, and claim approval that opens a 1:1 chat.
   - **Real-Time Chats**: Mobile-first thread list and full-width conversation view over WebSocket with replies, reactions, mute toggle, and inline message reporting.
   - **Gym Pass**: Live slot capacities with ASCII meters, membership application form, Facility Staff approval queue, and 2-sided QR pass (`FlipCard3D`).
   - **Polls & Notices**: Live club polls with percentage bars and real-time announcements.
6. **Profile, Portfolio & Moderation**: Inline profile editing, 2-sided Student ID QR pass, enrolled courses list, privacy toggles, achievements & campus feed, public feedback upvote board, and Moderator review queue.
