# PULSE — University Super-App (Web Application)

Full-stack `.edu`-verified university web application built from [UNIVERSITY APP.pdf](UNIVERSITY%20APP.pdf) and paired with a custom-designed, 3D-transformed, keyframe-animated Figma prototype.

## Figma Prototype & Motion Pipeline
- **Figma File**: https://www.figma.com/design/O1mt0DoPCLwmjmUeFrvUuM
- **Screens Designed & Animated**:
  - `LoginScreen` (`5:2`): `TextStagger` word entrance (`5:10`), 3D hovering `.edu` verification card (`5:14`, `perspective: 900`, `TRANSFORM_3D_ROTATION_X/Y`), slide-up Auth card (`5:21`), and pulsing CTA (`5:47`)
  - `HomeScreen` (`5:49`): `TextStagger` greeting (`5:54`), 3D tilted Next Class Hero card (`5:61`, `GENTLE` spring), pulsing countdown pill (`5:64`), and staggered Quick Access & Campus Pulse cards (`5:78`–`5:118`)
  - `CampusShowcase3D` (`5:150`): 2-sided 3D flipping Digital Campus Pass (`5:156` with `backfaceVisible: false` and `TRANSFORM_3D_ROTATION_Y`) and staggered parallax 3D Module Depth Deck (`5:172`, `5:176`, `5:180`)

## Architecture
- `server/` — **Node.js (v24) + Express + WebSocket (`ws`) + SQLite (`node:sqlite`)** on `http://localhost:4000`
- `web/` — **Vite + React + TypeScript + Tailwind CSS + Motion.dev (`motion/react`)** on `http://localhost:5173`

## Running Locally

### 1. Start the Backend API & WebSocket Server
```bash
cd server
npm install
npm start
```
Runs at `http://localhost:4000` with persistent SQLite database at `server/campus.db`.

### 2. Start the Web Application
```bash
cd web
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

## Implemented PRD Modules (Phases 1–3)
1. **`.edu` / `.ac.in` Email Auth + 6-Digit OTP + RBAC** (Student, Club Admin, Facility/Gym Admin, Moderator)
2. **Home Bento Dashboard** (`YOUR NEXT CLASS` 3D hero card + live countdown, customizable Quick Access grid, Campus Pulse, Live Event alerts)
3. **FFCS Timetable Match** (Interactive slot picker, FFCS text/HTML parser, common free-slot finder, classmate overlap)
4. **Club Events + Dynamic Registration Form Builder + QR Tickets + CSV Export**
5. **Hackathons Hub** (Deadlines, domain/prize/beginner filters, Looking-for-Team `LFT` tags + 1-tap DM)
6. **Lost & Found** (Lost/Found posts, anti-fraud hidden verification prompt, claim approval -> auto-created 1:1 handover chat)
7. **Split-Pane Group Chats & 1:1 Messaging** (Real-time WebSocket updates, reply quotes, emoji reactions, mute toggle, report)
8. **Gym Memberships & 3D Flip Digital QR Pass** (Slot capacities, medical declaration form, Facility Admin approval)
9. **Live Club Polls & Live Event Mode** (Live percentage bars, instant club announcements)
10. **Accountable Anonymous Confessions** (Zero public author ID, encrypted internal tracking, automated phone/room/profanity guardrails)
11. **Safety, Reporting & Decorum Moderation + Public Feedback Upvote Board** (1-tap reports, Auto-Shield at 3 reports, Moderator enforcement & club verification) + **Inline Student Profile Editing**
