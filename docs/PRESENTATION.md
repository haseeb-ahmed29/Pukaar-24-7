# Pukaar 24/7 · Mehfooz — Hackathon Pitch Deck (10 Slides)

**Live Deployment:** https://pukaar-24-7.vercel.app/citizen · https://pukaar-24-7.vercel.app/admin  
**GitHub:** https://github.com/haseeb-ahmed29/Pukaar-24-7

---

## Slide 1 — Title
**Pukaar 24/7 · Mehfooz**  
*Panic-Proof Public Safety, Proactive Dead-Man's Protection & Real-Time Responder Triage*  
Track: Public Safety & Emergency Response · Live at `pukaar-24-7.vercel.app`

---

## Slide 2 — The Problem
1. **Panic Friction:** Traditional apps force victims to navigate menus or fill long forms during snatching, harassment, or medical emergencies.
2. **Coercion Risk:** Holding a bright SOS screen during harassment or domestic threats can escalate danger.
3. **Connectivity Dead Zones:** Weak mobile data blocks emergency submissions when help is needed most.
4. **Blind Dispatch:** Responders receive vague calls without blood group, allergies, live moving coordinates, or scene context.

---

## Slide 3 — Our Solution: Pukaar 24/7 · Mehfooz
A unified, two-portal emergency platform:
- **Citizen Portal (`/citizen`):** Automatic live GPS, *"Main Is Mushkil Mein Hoon"* 10-category dropdown + Roman Urdu/English input, 4 instant 3D panic cards, Safe Walk dead-man's switch, offline queue + SMS fallback, and Pakistan Quick Helplines (`15`, `1122`, `115`, `16`).
- **Admin / Responder Command Center (`/admin`):** Protected dispatch dashboard with Web Audio siren alarm, auto-prioritized triage queue, live moving GPS markers, and 5-stage unit dispatch.

---

## Slide 4 — Unique Twist: "Pukaar Live Shield"
- **Live Moving Beacon + Auto-ETA Countdown:** Both citizen and responder watch a live 5-step stepper (`Alert Received → Unit Dispatched → En Route → Arrived → Safe`) with a ticking ETA timer and live GPS accuracy radius.
- **Discreet "Escape Fake Call" + Stealth Calculator:** 1-tap *"Dad (Abu) Calling..."* screen or working Calculator disguise lets a victim walk away safely while live GPS streams silently to dispatch.

---

## Slide 5 — Offline Resilience & Proactive Safe Walk
- **Server-Enforced Safe Walk:** Includes a **15-second Judge Demo Mode**. If the citizen doesn't tap Green *"I'm Safe"* before `00:00`, the backend automatically escalates to a Red Critical SOS.
- **Offline Sync & Compact SMS:** Queues SOS/Hazard payloads locally with `clientRequestId` deduplication and builds a `<160`-character single-segment SMS string with GPS + Blood Group.

---

## Slide 6 — System Architecture
- **Frontend:** React 18 (Vite), Bootstrap 5.3 Light & Dark Modes, tactile 3D UI, custom SVG shield-pulse logo/favicon, Leaflet.js + OpenStreetMap, Web Audio API siren.
- **Backend:** Node.js, Express (`Vercel Services` serverless + local Socket.io server), JWT + `bcryptjs` role-protected auth.
- **Storage & Media:** MongoDB Atlas (`2dsphere` geospatial indexes + auto-seed + seamless in-memory fallback) & Cloudinary (`multer` memory buffer uploads).

---

## Slide 7 — Karachi Crowdsourced Hazard & Safe Haven Map
- **Blue Pins:** Verified 24/7 Safe Havens (AKUH, JPMC, Civil Hospital, Clifton & Gulshan Police, Edhi Central, Fire Brigade) with direct `tel:` and Directions links.
- **Yellow Circles:** Community-reported hazards (roadblocks, streetlight outages, flooding, unsafe zones) with Cloudinary photos and peer confirmation upvotes.

---

## Slide 8 — Live Demo Flow (2 Minutes)
1. Open `https://pukaar-24-7.vercel.app/citizen` and `https://pukaar-24-7.vercel.app/admin` side-by-side in two browser tabs.
2. Trigger *"Main Is Mushkil Mein Hoon"* (Roman Urdu + GPS) → Watch Responder siren alarm & Red pulsing banner fire.
3. Dispatch `AMB-12` (ETA 6m) → Watch **Pukaar Live Shield** ETA countdown & 5-step progress update live on Citizen.
4. Trigger **Escape Fake Call** & **15s Safe Walk Auto-SOS** → Demonstrate proactive protection.

---

## Slide 9 — Real-World Impact
- Cuts emergency dispatch latency from minutes of verbal address explanations to **<1 second** with exact GPS + ICE medical data.
- Protects vulnerable commuters, students, and women with proactive Safe Walk & discreet Fake Call / Stealth modes.
- Accessible Light & Dark theme with tactile 3D buttons usable by any age group.

---

## Slide 10 — Future Scope
- **Direct 15 / 1122 CAD Webhook Integration** & SMS gateway fallback (Twilio / local telco short-code).
- **Urdu / Sindhi / Punjabi Voice SOS** transcription & nearest-unit dispatch routing optimization.
- **Wearable / Hardware Panic Button** (BLE trigger) synced directly with Pukaar Live Shield.
