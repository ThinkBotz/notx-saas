# NOTX Connect — Maximalist UI Redesign Report

**Branch:** `ui-maximalist`  
**Date:** 2026-12-11  

---

## 1. Executive Summary

Transformed the presentation layer of **NOTX Connect** into a **Maximalist Editorial Tech** visual system while preserving 100% of existing Firebase Auth, Firestore real-time listeners, multi-tenant isolation, RBAC permissions, QR HMAC-SHA256 verification, and PWA functionality.

---

## 2. Design System Changes (`src/index.css`)

- **Palette:** Warm editorial paper (`#F7F3EC`), ivory card surfaces (`#FFFDF9`), warm sand accents (`#EFE8DD`), deep obsidian ink (`#111111`), signal orange (`--mx-orange: #FF5A1F`), and preserved dynamic tenant variables (`--tenant-hero-bg`, `--tenant-hero-fg`, `--tenant-accent`, `--tenant-accent-fg`, `--tenant-subtle`, `--tenant-border`).
- **Editorial Primitives Added:** `.mx-display`, `.mx-metric` (`tabular-nums`), `.mx-eyebrow`, `.mx-panel`, `.mx-panel-layered`, `.mx-dot-grid`, `.mx-stripe-bar`, `.mx-chip`, `.mx-skeleton`.
- **Touch Target Hardening:** Upgraded `.nb-btn`, `.nb-btn-ghost`, `.nb-btn-icon`, and `.nb-btn-close` to `44px` (`2.75rem`) minimum dimensions.
- **Accessibility:** Added `@media (prefers-reduced-motion: reduce)` support.

---

## 3. Screens & Components Redesigned

| Area | Files Modified | Key Visual & UX Improvements |
| :--- | :--- | :--- |
| **App Shell & Dock** | `src/layouts/TenantLayout.tsx`, `src/components/FloatingDockNav.tsx`, `src/components/FloatingDockNav.css` | Compact `320px`-safe header with `44px` controls; `motion` spring `layoutId="mx-dock-active-pill"` morphing active indicator in the floating dock; upgraded `ViewLoadingFallback`. |
| **Authentication & Onboarding** | `src/components/LoginView.tsx`, `src/components/FirstTimeSetupView.tsx` | Mobile quick-jump "Sign In" pill in hero strip, `44px` Student/Admin segmented toggle, `.mx-panel-layered` form cards, `44px` password visibility toggles. |
| **Dashboard** | `src/components/DashboardView.tsx` | Asymmetric 12-col editorial hero + 2×2 colour-blocked KPI bento grid with `.mx-metric` counters, `.mx-skeleton` loading states, cleaned UTF-8 copy (fixed mojibake), upgraded section headers. |
| **Events, Tickets & QR Scanner** | `src/components/EventsView.tsx`, `src/components/EventTicketModal.tsx`, `src/components/QRCameraScanner.tsx` | Editorial Events Arena header, `44px` calendar month navigation buttons, framed perforated digital pass with `44px` close button, `44px` camera switcher & photo-scan controls. |
| **Admin & SuperAdmin** | `src/components/AdminPanelView.tsx`, `src/components/SuperAdminDashboard.tsx` | Framed editorial Command Center & Master OS headers, `44px` invite/branding/close/action buttons, responsive header wrapping. |
| **Secondary Views & Modals** | `src/components/GalleryView.tsx`, `src/components/AnnouncementsView.tsx`, `src/components/ProfileView.tsx`, `src/components/ContactView.tsx`, `src/components/NotificationInboxDrawer.tsx`, `src/components/PWAInstallButton.tsx`, `src/pages/MembersPage.tsx`, `src/pages/AssociatesPage.tsx` | Consistent `.mx-panel` / `.mx-panel-layered` headers, `.mx-display` titles, `44px` close/back/install buttons. |

---

## 4. Existing Features Preserved

- All `TenantContext` state, Firestore real-time subscriptions, and route definitions (`/` and `/:tenantId/*`, `/verify`, `/associates`, `/superadmin`).
- Multi-tenant dynamic branding (`resolveTenantTheme`, `applyTenantTheme`).
- Salted SHA-256 auth, Google SSO, secondary Tenant Admin verification, and 24-hour session timeout.
- Event capacity/deadline validation, team registration, withdrawal + certificate revocation, CSV export, batch certificates, and `html5-qrcode` scanning.
- `AssociatePowers`, `assignedEvents`, audit logging, deleted backup vault, and PWA auto-update/install flows.

---

## 5. Build & Lint Verification

- **`npm run lint` (`tsc --noEmit`):** Exited with code `0` (zero TypeScript errors).
- **`npm run build` (`vite build`):** Exited with code `0` in `28.61s`; transformed `2458` modules and generated `dist/sw.js` (49 precached entries).
- **Dev Server (`npm run dev`):** Running cleanly on `http://localhost:3000/` with HMR active across all edited files.

---

## 6. Remaining Notes

- End-to-end interactive browser flows (login, Firestore writes, live camera QR scan) depend on live Firebase/Firestore credentials and browser hardware permissions and were not executed in a headless browser session.
- `AdminPanelView.tsx` and `SuperAdminDashboard.tsx` preserve their full existing tab/table/modal workflows; only their outer shell headers and action controls were modified to avoid regression risk.
