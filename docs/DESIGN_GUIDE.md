# Pukaar 24/7 · Mehfooz — UI/UX Design Guide

## 1. Design Philosophy
Emergency software fails when it feels cluttered, dark, or ambiguous under panic. **Pukaar 24/7 · Mehfooz** uses a **high-contrast, daylight-readable Light Theme** built on Bootstrap 5's universal semantic color grammar so any citizen—regardless of age or technical literacy—can act in under 2 seconds.

---

## 2. Semantic Color Palette

| Token | Hex | Bootstrap Role | Usage |
|---|---|---|---|
| `--pkr-bg` | `#f8f9fa` | Light Canvas | Main viewport background |
| `--pkr-surface` | `#ffffff` | Surface Card | Elevated panels, tables, drawers (`1px solid #dee2e6`) |
| `--pkr-text` | `#212529` | Body Ink | Primary readable text (WCAG AAA on `#ffffff`) |
| `--pkr-red` | `#dc3545` | **Danger / SOS** | 1-Tap SOS triggers, Critical triage rows, Live Alert Banner, Pulsing SOS pins |
| `--pkr-yellow` | `#ffc107` | **Warning / Caution** | Hazard markers & radius circles, Offline Sim badge, Pending status (**always paired with `#212529` dark text**) |
| `--pkr-blue` | `#0d6efd` | **Primary / Safe Havens** | Verified Safe Havens, Dispatched/En Route badges, Navigation & Safe Walk actions |
| `--pkr-green` | `#198754` | **Success / Safe** | "I'm Safe" check-ins, Resolved incidents, Live GPS Lock, Online status |

---

## 3. Typography & Tap Targets
- **Font Stack:** System UI (`system-ui, -apple-system, 'Segoe UI', Roboto`) for instant zero-network rendering and native legibility.
- **Emergency Cards:** Minimum height `126px`, `6px` left Red accent border, clear Bootstrap Icons (`bi-*`), and concise 1-line subtitles.
- **Stealth & Fake Call Typography:** Neutral, calm phone-native layout with zero red accents or sirens visible to onlookers.

---

## 4. Motion & Purposeful Animation Tokens (`client/src/styles/theme.css`)
- **`pkr-radar-ring`:** `2s` infinite pulsing red ring on the primary `"1-Tap Send SOS"` trigger and live SOS map pins.
- **`pkr-alert-pulse`:** `1.3s` subtle border pulse on incoming Responder Red alert banners until acknowledged.
- **`pkr-slide-in`:** `0.22s ease-out` fade + `8px` upward entrance on pages, drawers, modals, and toasts.
- **Micro-interaction:** `translateY(-2px)` lift on `.sos-card-btn:hover` with soft red highlight.

---

## 5. Responsive Breakpoints & Component Hierarchy
- **Mobile (`390px`):** Off-canvas collapsible drawer sidebar (`transform: translateX(-100%)`), full-width stacked emergency cards, sticky `60px` TopBar.
- **Tablet (`768px`):** 2×2 SOS card grid, responsive horizontal-scroll Triage Table.
- **Desktop (`1440px`):** Fixed collapsible `252px` sidebar (`68px` collapsed), split 8/4 Responder Triage + Incident Detail Drawer.
