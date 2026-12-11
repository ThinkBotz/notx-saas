# NOTX Connect — Maximalist Mobile-First UI Redesign Plan

**Branch:** `ui-maximalist`  
**Target:** Presentation-layer transformation of all screens while preserving 100% of Firebase, auth, tenant isolation, QR security, and PWA logic.

---

## 1. Global Maximalist Design System (`src/index.css`)

### 1.1 Colour & Tenant-Adaptive Tokens
- **Canvas & Surfaces:**
  - `--nb-bg`: `#F7F3EC` (warm editorial paper)
  - `--nb-surface`: `#FFFDF9` (crisp ivory card surface)
  - `--nb-surface-accent`: `#EFE8DD` (warm sand secondary surface)
  - `--nb-ink`: `#111111` (deep obsidian ink)
- **Maximalist Signal Palette:**
  - Signal Orange (`--mx-orange`: `#FF5A1F`), Fresh Green (`--nb-green`: `#059669`), Electric Gold (`--nb-yellow`: `#FFE600`), Cobalt (`--nb-blue`: `#2563EB`), Crimson (`--nb-coral` / `#E11D48`), Royal Violet (`--nb-purple`: `#7C3AED`).
- **Tenant Branding Preservation:**
  - `--tenant-hero-bg`, `--tenant-hero-fg`, `--tenant-accent`, `--tenant-accent-fg`, `--tenant-subtle`, `--tenant-border` remain the authoritative source for tenant-themed heroes, active navigation pills, and primary buttons.

### 1.2 Typography & Editorial Hierarchy
- **Display (`.nb-headline`, `.mx-display`):** `Anton`, uppercase, `line-height: 0.95`, `letter-spacing: -0.015em`.
- **Metrics (`.mx-metric`):** `Anton` with `font-variant-numeric: tabular-nums`, `clamp(2rem, 7vw, 3.5rem)`.
- **Labels (`.nb-label`, `.mx-eyebrow`):** `JetBrains Mono`, `11px–12px`, `font-weight: 700`, `letter-spacing: 0.08em`, uppercase.
- **Body (`.nb-body`):** `Plus Jakarta Sans`, `14px–15px`, `line-height: 1.55`.

### 1.3 Surfaces, Borders, Shadows & Touch Targets
- **Layered Editorial Cards (`.mx-panel`, `.nb-card`, `.nb-card-hero`):** `2px solid var(--nb-ink)`, controlled hard offset shadows (`--shadow-hard-sm: 2px 2px 0 #111`, `--shadow-hard: 4px 4px 0 #111`, `--shadow-hard-lg: 6px 6px 0 #111`), subtle dot-grid / stripe accents.
- **Touch Targets:** Minimum `44px × 44px` (`min-h-[44px] min-w-[44px]`) on all icon buttons, close buttons, dock items, and form inputs on mobile (`320px–430px`).
- **Reduced Motion:** `@media (prefers-reduced-motion: reduce)` disables non-essential transitions and keyframe animations.

---

## 2. Screen-by-Screen Redesign Mapping

### 2.1 Application Shell & Navigation (`TenantLayout.tsx`, `FloatingDockNav.tsx`, `FloatingDockNav.css`)
- **Current Layout & Problems:** Compact header with 32px icon buttons; flat floating dock without animated active-state indicator; tight spacing at `320px`.
- **Proposed Layout:**
  - **Mobile & Desktop Header:** Crisp `2px` bottom-ink header with tenant badge, compact `BrandLogo`, `44px` touch-target Notification Bell (with animated unread pill), Refresh button, and Profile avatar chip. SuperAdmin oversight bar styled as a high-contrast editorial ticker strip.
  - **Floating Dock (`FloatingDockNav`):** Elevated maximalist capsule with `motion` spring `layoutId="dock-active-pill"` indicator that morphs smoothly between tabs using `--tenant-hero-bg` / `--tenant-hero-fg`, bold iconography, and `48px` tap targets.
- **Preserved:** `Outlet`, `ViewLoadingFallback`, `NotificationInboxDrawer`, `PWAInstallButton`, `activeTenant` real-time sync.

### 2.2 Authentication (`LoginView.tsx`, `FirstTimeSetupView.tsx`)
- **Current Layout & Problems:** Long mobile scroll before reaching the login form; dense inline styles.
- **Proposed Layout:**
  - **Mobile (`320px–430px`):** Bold editorial masthead + tenant switcher pill + live stats strip + `CrowdCanvas` peeking above a layered, high-contrast sign-in card with large `48px` inputs, clear Student/Admin segmented switch, and Google SSO button.
  - **Desktop (`768px–1920px`):** Editorial split hero with oversized tenant typography, `CrowdCanvas`, 3-column bento stat cards, event & Wall of Fame showcase grids, and modal sign-in.
  - **FirstTimeSetupView:** Clean editorial onboarding card with clear step/password strength feedback and `48px` controls.
- **Preserved:** `handleLogin`, `handleAdminLogin`, `handleGoogleLogin`, `pendingGoogleAdmin` verification modal, `showForgotModal` self-service reset, `CrowdCanvas`.

### 2.3 Main Dashboard (`DashboardView.tsx`)
- **Current Layout & Problems:** Mojibake characters (`â”€`, `ðŸ †`), uniform 4-column stat grid, basic section headers.
- **Proposed Layout:**
  - **Mobile:** Asymmetric editorial welcome banner (`nb-tenant-hero`) with time-of-day greeting, role/roll/year pills, and quick-action chips; 2x2 maximalist colour-blocked KPI bento grid with oversized `tabular-nums` counters; horizontal/stacked Upcoming Events cards with category ribbons; Wall of Champions podium cards with rank-colour top bars; Latest Bulletins feed.
  - **Desktop:** 12-column bento composition (8-col hero + 4-col quick stats/actions, 3-col event & champion grids, 2-col bulletins).
- **Preserved:** `subscribeToEventWinners`, `AddEventWinnerModal`, `WinnerDetailsModal`, `HoldButton` delete confirmation, all real data bindings.

### 2.4 Events Arena, Tickets & QR Scanner (`EventsView.tsx`, `EventTicketModal.tsx`, `QRCameraScanner.tsx`, `FlipCard.tsx`)
- **Current Layout & Problems:** Dense header controls; `32px` calendar nav buttons; long form modals.
- **Proposed Layout:**
  - **EventsView:** Bold editorial Arena header with search + scrollable colour-coded category pills + Flip Cards / Calendar segmented toggle. Responsive 1/2/3-col `FlipCard` grid, upgraded Calendar view with `44px` month nav buttons, and full-featured Event Detail modal + Create/Edit modal.
  - **EventTicketModal:** Maximalist perforated festival pass with lanyard notch, live status strip, crisp QR frame, barcode accent, and `44px` action links.
  - **QRCameraScanner:** Industrial optical HUD with corner brackets, laser sweep, `44px` camera switcher & photo-scan button, and high-contrast scan confirmation card.
- **Preserved:** Deep links (`events/:eventId`), `FlipCard` `[data-no-flip="true"]`, team registration, withdrawal + cert revocation, CSV export, batch certificates, `html5-qrcode` logic.

### 2.5 Administration & Superadmin (`AdminPanelView.tsx`, `SuperAdminDashboard.tsx`)
- **Current Layout & Problems:** Very dense tab bars and tables on narrow screens; small action buttons.
- **Proposed Layout:**
  - **AdminPanelView:** Editorial Command Center header with invite-link copy & close button; horizontally scrollable pill tab bar (`Associates`, `Coordinators`, `Attendance`, `Students`, `Certificates`, `Tickets`, `Settings`) with `44px` tap targets; responsive card/table layouts for student/registration management, QR scanner integration, certificate batch tools, and support ticket replies.
  - **SuperAdminDashboard:** Platform-wide Master OS header, KPI bento strip, scrollable fleet tab bar (`Tenants`, `Developers`, `Branding`, `Audit`, `Vault`, `Tickets`, `Crashes`), and responsive tenant cards/table.
- **Preserved:** All `AssociatePowers`, `assignedEvents`, bulk student import, CSV export, `ResetAssociationModal`, `EditBrandingModal`, `DeleteTenantModal`, `ManagePlatformDevelopersModal`, audit/vault/crash logs.

### 2.6 Gallery, Announcements, Profile, Members, Associates, Contact & Drawers
- **GalleryView:** Editorial album grid with bold photo counts, sticky album header, `44px` lightbox controls, and bottom-sheet/modal uploaders.
- **AnnouncementsView:** Editorial Bulletin Board with colour-coded category pills, Markdown-rendered circular cards, attachment thumbnails, and `HoldButton` delete.
- **ProfileView:** Maximalist Identity Card header, 2-column quick links (`Members Directory`, `Support Box`), Executive Control Desk banner (for staff), editable specs card, Digital Event Passes, and Verified Certificates.
- **MembersView / MembersPage & AssociatesPage:** Bottom-sheet directory modal (`MembersPage`) with `44px` close button; public `AssociatesPage` showcase with `AssociateIdCard` grid.
- **ContactView:** Official Support Channels bento cards + Submit Ticket / My Tickets segmented tabs + threaded ticket replies.
- **NotificationInboxDrawer & Modals:** Consistent `2px` ink borders, `44px` close/action buttons, clean typography, and `motion`/CSS slide transitions.

---

## 3. Execution Order (Phases D–L)
1. **Phase D:** Global design tokens & utility classes in `src/index.css`.
2. **Phase E:** `TenantLayout.tsx` + `FloatingDockNav.tsx` + `FloatingDockNav.css`.
3. **Phase F:** `LoginView.tsx`, `FirstTimeSetupView.tsx`, `DashboardView.tsx`.
4. **Phase G:** `EventsView.tsx`, `EventTicketModal.tsx`, `QRCameraScanner.tsx`.
5. **Phase H:** `AdminPanelView.tsx`, `SuperAdminDashboard.tsx`.
6. **Phase I:** `GalleryView.tsx`, `AnnouncementsView.tsx`, `ProfileView.tsx`, `MembersView.tsx`, `MembersPage.tsx`, `AssociatesPage.tsx`, `ContactView.tsx`.
7. **Phase J:** `NotificationInboxDrawer.tsx`, `PWAInstallButton.tsx`, `PWAUpdateToast.tsx`, `GlobalErrorBoundary.tsx`, and remaining modals.
8. **Phase K–L:** Responsive verification (`320px`–`1920px`), `npm run lint`, `npm run build`, and `docs/NOTX_MAXIMALIST_REDESIGN_REPORT.md`.
