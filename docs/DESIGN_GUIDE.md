# Pukaar 24/7 · Mehfooz — UI/UX Design Guide

**Live Demo:** https://pukaar-24-7.vercel.app/citizen · **Admin:** https://pukaar-24-7.vercel.app/admin

---

## 1. Design Philosophy & Dual Theme (Light + Dark)
Emergency software must feel unmistakable under panic in both bright daylight and low-light night conditions. **Pukaar 24/7 · Mehfooz** implements Bootstrap 5.3's `data-bs-theme="light" | "dark"` with custom semantic tokens in `client/src/styles/theme.css` and a custom SVG shield-pulse brand logo & favicon (`/logo.svg`, `/favicon.svg`).

---

## 2. Color Palette (Light & Dark Modes)

| Token | Light Mode | Dark Mode | Role |
|---|---|---|---|
| `--pkr-bg` | `#f3f6fb` | `#0b1120` | Viewport canvas |
| `--pkr-surface` | `#ffffff` | `#131c31` | Cards, tables, sidebar, drawers, map popups |
| `--pkr-surface-alt` | `#f8fafc` | `#1b263f` | Inset callouts, SMS boxes, badges |
| `--pkr-border` | `#dce3ec` | `#283552` | Crisp structural borders |
| `--pkr-text` | `#1e293b` | `#f1f5f9` | High-contrast body ink |
| `--pkr-muted` | `#5b6778` | `#cbd5e1` | Secondary labels & metadata |
| `--pkr-red` | `#dc3545` | `#dc3545` | **Danger / SOS** triggers, critical alerts, pulsing pins |
| `--pkr-yellow` | `#ffc107` | `#ffc107` | **Warning / Hazards** (paired with `#1e293b` dark ink on solid pills/buttons) |
| `--pkr-blue` | `#0d6efd` | `#0d6efd` | **Primary / Safe Havens**, Dispatched/En Route actions |
| `--pkr-green` | `#198754` | `#198754` | **Success / Safe** check-ins, Resolved status, GPS lock |

---

## 3. Tactile 3D Button System (`.btn-3d`)
- **Bottom Bevel Depth:** Primary Red, Blue, Green, and Yellow buttons use subtle vertical gradients plus a `4px` bottom bevel shadow (`box-shadow: 0 4px 0 <darker-shade>`).
- **Hover & Press Physics:** Hover lifts `-2px`; active click depresses `+2px` while compressing the bevel to `1px`.
- **Emergency Cards (`.sos-card-btn`):** Minimum `128px` height, `6px` left crimson bar, and `5px` tactile shadow.

---

## 4. Form Accessibility & Password Eye Toggle
- Every password input (`Sign In` and `Register` on both `/citizen` and `/admin`) uses a Bootstrap `input-group` with a dedicated `bi-eye-fill` / `bi-eye-slash-fill` toggle button and `aria-label`.

---

## 5. Motion Tokens & Responsive Breakpoints
- `pkr-radar-ring` (`2s` infinite) on primary SOS trigger & map markers.
- `pkr-alert-pulse` (`1.3s` infinite) on incoming Responder Red SOS banners.
- `pkr-slide-in` (`0.22s ease-out`) on views, drawers, modals, and toasts.
- Responsive across Mobile (`390px`), Tablet (`768px`), and Desktop (`1440px`).
