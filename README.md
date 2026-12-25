# Pukaar 24/7 · Mehfooz
**Public Safety & Emergency Response Platform (Karachi, Pakistan)**

**Live Production App:**
- **Citizen Portal:** https://pukaar-24-7.vercel.app/citizen
- **Responder / Admin Command Center:** https://pukaar-24-7.vercel.app/admin
- **Live API Health:** https://pukaar-24-7.vercel.app/api/health
- **GitHub Repository:** https://github.com/haseeb-ahmed29/Pukaar-24-7

An accessible, high-contrast Light & Dark mode, Bootstrap 5 semantic emergency response platform built with **React (Vite)**, **Node.js / Express**, **Socket.io + Serverless REST Sync**, **JWT + bcryptjs Auth**, **MongoDB Atlas** (with automatic in-memory fallback), **Cloudinary**, and **Leaflet / OpenStreetMap**.

---

## Portals & Seeded Credentials
- **Citizen Portal (`/citizen`):**
  - Demo Citizen: `ayesha@pukaar247.pk` / `Citizen@123` (or register a new account)
- **Responder / Admin Command Center (`/admin`):**
  - Default Admin: `admin@pukaar247.pk` / `PukaarAdmin@2026` (Call Sign `CMD-01`, also saved in `ADMIN_CREDENTIALS.txt`)

Both portals store sessions independently in `sessionStorage`, allowing side-by-side live demonstrations in two browser tabs.

---

## Key Features
1. **Automatic Live GPS Tracking:** Requests & watches high-accuracy GPS (`watchPosition`) immediately on Citizen open/login and streams live coordinates while an SOS is active (Socket.io locally + `PATCH /api/incidents/:id/location` on Vercel).
2. **"Main Is Mushkil Mein Hoon" Smart SOS:** 10-category emergency dropdown + English/Roman Urdu custom input + 4 instant 1-tap 3D panic cards + Pakistan Quick Helplines (`15`, `1122`, `115`, `16`).
3. **Pukaar Live Shield (Unique Twist):** 5-step animated stepper (`Alert Received → Unit Dispatched → En Route → Arrived → Safe`), live Auto-ETA countdown, pulsing radar beacon, and 1-tap **Escape Fake Call** (*"Dad (Abu) Calling..."*) + **Stealth Calculator** disguise.
4. **Responder Live Audio Siren:** Offline Web Audio API dual-tone alarm repeats on new Red SOS alerts until acknowledged/silenced.
5. **Smart Safe Walk Dead-Man's Switch:** 15s Judge Demo Mode + 5/10/15/30 min timers; server watchdog auto-triggers Red SOS on expiry.
6. **Offline Resilience & ICE Card:** Local SOS/Hazard queue with idempotent sync (`clientRequestId`), `<160`-char compact SMS payload, and Cloudinary photo uploads.
7. **Karachi Hazard & Safe Haven Map:** Verified Blue Safe Havens (AKUH, JPMC, Civil Hospital, Clifton/Gulshan Police, Edhi, Fire Brigade) & Yellow community hazards.
8. **Light / Dark Theme, Custom SVG Logo/Favicon, 3D Tactile UI & Password Eye Toggle:** Instant theme switcher with accessible contrast in both modes, custom shield-pulse SVG branding, tactile 3D buttons, and show/hide password icons on all auth forms.

---

## Project Documentation (`docs/`)
- [`ADMIN_CREDENTIALS.txt`](ADMIN_CREDENTIALS.txt) — Live & local URLs + Default Admin & Citizen login details
- [`docs/PROJECT_GUIDE_ROMAN_URDU.txt`](docs/PROJECT_GUIDE_ROMAN_URDU.txt) — Complete Roman Urdu walkthrough
- [`docs/USER_GUIDE.html`](docs/USER_GUIDE.html) & [`docs/USER_GUIDE.pdf`](docs/USER_GUIDE.pdf) — Printable visual user & responder guide
- [`docs/DESIGN_GUIDE.md`](docs/DESIGN_GUIDE.md) — Semantic color system (Light & Dark), typography & 3D animation tokens
- [`docs/PRESENTATION.md`](docs/PRESENTATION.md) — 10-slide hackathon pitch deck

---

## Quick Start (Local Development)
```bash
npm run dev
```
- Local Citizen: `http://localhost:5173/citizen`
- Local Admin: `http://localhost:5173/admin`
- Health Check: `http://localhost:5000/api/health`
- Production Build: `npm run build`
