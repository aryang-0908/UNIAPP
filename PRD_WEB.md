# PULSE — University Super-App (Web Application PRD)

**Product Name:** PULSE (Campus OS)  
**Platform:** Responsive Web Application (Desktop-first with Mobile Web Support)  
**Access Policy:** Private, `.edu` / `.ac.in`-verified university students, clubs, facility staff, and moderators  
**Figma Design & Motion Prototype:** https://www.figma.com/design/O1mt0DoPCLwmjmUeFrvUuM  

---

## 0. Executive Summary & Design Alignment

**PULSE** unifies campus life into a single, verified web platform: `.edu` authentication, FFCS timetable matching, club event registrations with QR tickets, hackathons & team formation, verified Lost & Found, real-time group/1:1 chat, campus gym passes, live club polls & event announcements, accountable anonymous confessions, and safety moderation.

### Visual Design Language & Motion System
- **Canvas & Surfaces:** Soft light canvas (`#F6F7FB`), crisp white surface cards (`#FFFFFF`) with subtle borders (`#E5E7F0`), and a deep navy hero card (`#0F172A`) for high-priority live status.
- **Typography:** `Plus Jakarta Sans` (display, headings, body) paired with `JetBrains Mono` (live countdowns, FFCS slot codes, QR tokens, OTP boxes).
- **Color-Coded Module Accents:**
  - **Violet (`#6C5CE7` / `#EDE9FE`):** Active navigation, Events & Hackathons, CTAs
  - **Mint (`#10B981` / `#D1FAE5`):** FFCS Free Slots, attendance & verification badges
  - **Peach (`#F97316` / `#FFEDD5`):** Lost & Found & anti-fraud prompts
  - **Blue (`#3B82F6` / `#DBEAFE`):** Real-time Messages & 1:1 DMs
  - **Rose (`#F43F5E` / `#FFE4E6`):** Anonymous Confessions, Live Alerts, Safety Reports
- **Motion & 3D Interactions (`motion/react`):**
  - Word-by-word `TextStagger` reveals (`cubic-bezier(0, 0, 0.58, 1)`).
  - 3D perspective (`perspective: 900px–950px`) hovering verification card on Login, spring-settled Next Class hero card on Home, interactive 2-sided `FlipCard3D` Campus/Gym QR Pass, and tilted 3D Module Depth Deck.
  - Full `@media (prefers-reduced-motion: reduce)` accessibility support.

---

## 1. Web Technical Architecture

| Layer | Technology | Purpose |
|---|---|---|
| **Web Frontend** | Vite + React 19 + TypeScript + Tailwind CSS v4 | Responsive desktop sidebar (`SidebarNav`), mobile bottom bar, Bento grids, split-pane chat |
| **Animations & 3D** | `motion/react` (Motion.dev) + CSS 3D Transforms | Keyframed entrances, spring physics, `TextStagger`, 3D card flips |
| **Backend API** | Node.js + Express (`server/src/index.js`) | REST endpoints, JWT session auth, `.edu` domain guard, FFCS parser, moderation & guardrails |
| **Real-Time Layer** | WebSockets (`ws` at `/ws`) | Live chat messages, emoji reactions, live poll updates, and live event announcements |
| **Database** | SQLite (`node:sqlite`, `server/campus.db`) | Persistent relational storage with AES-256-GCM encrypted confession author tracking |
| **Deployment Ready** | Vite static build (`dist/`) + Node/WS host | Frontend deployable to Netlify; API & WebSocket server deployable to a Node cloud host |

---

## 2. User Roles & Permissions (RBAC)

| Role | Capabilities |
|---|---|
| **Student (`student`)** | View/register for events & hackathons, post Looking-for-Team (`LFT`) tags, post/claim Lost & Found, edit/import FFCS timetable & compare free slots, manage & edit profile, join chats, apply for gym pass, vote in polls, post anonymous confessions, report content, submit & upvote feedback. |
| **Club Admin (`club_admin`)** | All student capabilities + create club events/hackathons with custom dynamic registration form fields, export attendee CSVs, verify event QR check-ins, launch live club polls, publish Live Event Mode announcements. |
| **Facility / Gym Admin (`gym_admin`)** | View all campus gym applications, approve or reject membership requests, issue active Digital Gym QR Passes. |
| **Moderator (`moderator`)** | All admin capabilities + verify pending clubs, triage open safety reports (`Dismiss`, `Hide Content`, `Warn`, `Mute 24h`, `Ban .edu account`), inspect accountable-anonymity violations. |

---

## 3. Feature-by-Feature Web Specification

### 1. `.edu` / `.ac.in` Authentication & Split-Pane Login (`LoginPage`)
- **Domain Enforcement:** Rejects public webmail (`gmail.com`, `yahoo.com`, `outlook.com`, `hotmail.com`, `icloud.com`, `proton.me`) with HTTP `400`.
- **OTP Flow:** 6-digit verification code (`POST /api/auth/request-otp`, `POST /api/auth/verify-otp`) with new-student onboarding fields and persistent JWT (`localStorage` + `/api/auth/me`).
- **Role Preview Switcher:** 1-click demo login cards for Student, Club Admin, Gym Admin, and Moderator.

### 2. Responsive Bento Home Dashboard (`HomePage`)
- **Desktop Sidebar & Mobile Bottom Bar (`SidebarNav`):** Persistent left navigation on `md+` screens; sticky bottom navigation on narrow viewports.
- **3D Hero Card (`YOUR NEXT CLASS`):** Deep navy card with live ticking countdown (`01:24:36`), course name, venue (`SJT 308`), friend overlap count (`3 friends in class`), and direct link to FFCS Match.
- **Customizable Quick Access Grid:** 2×2 action tiles (`Events`, `Free slots`, `Lost & found`, `Messages`) with live database counts and show/hide customization.
- **Campus Pulse:** Live Event Mode alert banner, featured Hackathon card (`Buildathon 6.0`), and Common Free Slot alert (`You, Rahul & Priya • Tue 2:00–4:00 PM`).

### 3. FFCS Timetable Match (`CommunityPage` → `FFCS Match`)
- **Interactive Slot Picker:** Toggle FFCS theory & lab slots (`A1`–`G1`, `TA1`, `L11+L12`–`L51+L52`) mapped to Mon–Fri schedules.
- **Text / HTML Importer (`POST /api/timetables/parse`):** Extracts slot codes, course names, and campus venues from pasted FFCS HTML or text.
- **Friend Comparison:** Select mutual friends to compute intersecting **Common Free Slots** and **Classmate Slot Overlaps**.

### 4. Club Events & Dynamic Form Builder (`CommunityPage` → `Club Events`)
- **1-Tap Auto-Filled Registration:** Pre-populates student Name, Reg No, and Branch alongside club-defined dynamic fields (dropdowns, text inputs), generating a deterministic **SVG QR Ticket** and auto-joining the event group chat.
- **Club Admin Tools:** Create events/hackathons with custom dynamic form fields (`POST /api/events`) and export attendee rosters as CSV (`GET /api/events/:id/export`).

### 5. Hackathons Hub (`CommunityPage` → `Hackathons`)
- **Filters & Countdowns:** Filter by `All`, `Ongoing`, `Cash Prize`, `Beginner-Friendly`, `AI`, `Hardware` with live registration & team-formation countdowns.
- **Looking for Team (`LFT`):** Students publish skills & team pitches; teammates start a 1:1 DM in one click.

### 6. Lost & Found with Anti-Fraud Verification (`ServicesPage` → `Lost & Found`)
- **Lost / Found Feed:** Category, campus location, time, and description.
- **Hidden Verification Prompt:** Finders set a private verification question; claimants submit answers privately. Approving a claim marks the item `resolved` and automatically creates a **1:1 Handover Chat**.

### 7. Split-Pane Real-Time Chat (`ServicesPage` → `Messages`)
- **Desktop Split-Pane UI:** Thread list on the left, live conversation on the right powered by WebSockets (`/ws`).
- **Features:** 1:1 DMs, event/club group chats, reply quotes, emoji reactions (`❤️`), chat muting, and 1-tap message reporting.

### 8. Gym Memberships & 3D Flip Pass (`ServicesPage` → `Gym Pass`)
- **Slot Capacities & Application:** Live occupancy bars across Morning, Afternoon, Evening, and Late Evening slots; membership form with plan selection, UPI receipt reference, and medical declaration.
- **3D Flip Digital Pass & Admin Queue:** Approved members unlock an interactive 3D-flippable Gym QR Pass; Facility Admins approve/reject pending applications.

### 9. Live Club Polls & Live Event Mode (`ServicesPage` → `Live Polls`)
- **Real-Time Polls:** Single-vote-per-user polls with animated percentage bars updated via WebSockets.
- **Live Event Mode:** Urgent announcements pushed by Club Admins and surfaced on Home & Live Polls.

### 10. Accountable Anonymous Confessions (`ConfessionsPage`)
- **Zero Public Identity:** `author_encrypted` is encrypted at rest (`AES-256-GCM`) and never returned by `GET /api/confessions`.
- **Automated Guardrails:** Blocks 10-digit phone numbers, hostel/room numbers, and harassment/slurs before posting.
- **Engagement:** Tag filtering (`CRUSH`, `WHOLESOME`, `CAMPUS THOUGHT`), reactions, anonymous replies, and 1-tap reporting.

### 11. Safety Moderation, Profile Editing & Feedback (`ProfilePage` & `ReportModal`)
- **1-Tap Reporting & Auto-Shield:** Reports across confessions, Lost & Found, and chat messages auto-hide content once it hits `3` unique reports.
- **Moderator Console:** Club verification + report triage (`Dismiss`, `Hide Content`, `Warn`, `Mute 24h`, `Ban .edu`).
- **Student Profile & 3D Wallet:** Inline **Edit Student Profile** (`PATCH /api/profile`), 3D-flippable Student ID QR Pass, Live Module 3D Depth Deck, Privacy Controls, Achievements & Campus Life Feed, and Public Feedback Upvote Board.

---

## 4. Phased Web Rollout Plan

- **Phase 1 — Core Campus Utility (MVP):** `.edu` Auth + Profile Editing, Bento Home Dashboard, FFCS Timetable Match, Club Events + QR Tickets, Hackathons + LFT, Safety Reporting, Feedback Board.
- **Phase 2 — Real-Time Community:** Lost & Found with verification + auto-handover DMs, Split-Pane WebSocket Chat, Accountable Anonymous Confessions, Live Polls & Live Event Mode.
- **Phase 3 — Campus Services & Cloud Scale:** Gym Memberships + Turnstile QR Pass, Full Student Portfolio & Feed, Production Deployment (Netlify frontend + hosted Node/WebSocket/Postgres backend).
