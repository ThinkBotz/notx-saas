# 03 — Screen-by-Screen Redesign Plan

## Implementation Priority & Dependency Sequence
1. **Foundation:** `src/index.css` (CultVibe/Hyperactive-inspired tokens, circular `↗` button `.mx-circle-cta`, obsidian dock tokens, card & pill primitives).
2. **Shell & Navigation:** `FloatingDockNav.tsx` + `.css`, `TenantLayout.tsx`, `NotificationInboxDrawer.tsx`, `PWAInstallButton.tsx`.
3. **Auth & Onboarding:** `LoginView.tsx`, `FirstTimeSetupView.tsx`.
4. **Core Dashboards:** `DashboardView.tsx` (role-aware hero, upcoming highlight card with `↗`, 2×2 KPI bento, Wall of Champions, Bulletins).
5. **Events, Tickets & Scanner:** `EventsView.tsx`, `EventTicketModal.tsx`, `QRCameraScanner.tsx`.
6. **Community & Media:** `MembersView.tsx`, `MembersPage.tsx`, `AssociatesPage.tsx`, `GalleryView.tsx`, `AnnouncementsView.tsx`.
7. **Profile, Support & Admin:** `ProfileView.tsx`, `ContactView.tsx`, `AdminPanelView.tsx`, `SuperAdminDashboard.tsx`.

---

## Screen Mapping

| Route / Screen | Component(s) | Roles | Reference Principles Applied | Mobile (`320–430px`) | Desktop (`768–1920px`) | Preserved Logic |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **App Shell & Dock** | `TenantLayout.tsx`, `FloatingDockNav.tsx` | All Auth | Hyperactive dark `#0B0B0D` floating pill dock with `#DAFB71` circular active icon badge; CultVibe compact top header | Compact `44px` header controls, bottom obsidian capsule dock, safe-area padding | Centered `max-w-6xl` content + floating dock | `Outlet`, `subscribeToUserNotifications`, `isOverseeingTenant` bar |
| **Login & Setup** | `LoginView.tsx`, `FirstTimeSetupView.tsx` | Public / First Login | CultVibe curved lime/tenant hero + pill tags; Hyperactive high-contrast form card | Compact curved hero + quick-jump Sign In + `48px` inputs & Student/Admin pill switch | Sticky navbar, `CrowdCanvas` hero, event/winner showcase, modal login | `handleLogin`, `handleAdminLogin`, `handleGoogleLogin`, `pendingGoogleAdmin`, `showForgotModal` |
| **Dashboard** | `DashboardView.tsx` | All Auth | Hyperactive greeting + floating "Next Upcoming Event" card with `#DAFB71` `↗` button; CultVibe colourful KPI blocks | Curved tenant hero, Next Event highlight card, 2×2 KPI bento, Wall of Champions, Bulletins | 12-col bento hero + KPIs, 3-col events & champions, 2-col bulletins | `subscribeToEventWinners`, `AddEventWinnerModal`, `WinnerDetailsModal`, `HoldButton` |
| **Events Arena** | `EventsView.tsx`, `FlipCard.tsx` | All Auth | CultVibe image-led cards + scrollable category pills; Hyperactive `↗` action buttons | 1-col flip cards, `44px` calendar nav, bottom-friendly detail modal | 2–3 col flip card grid, full calendar grid | Deep links `events/:eventId`, team registration, withdrawal, CSV export, batch certs |
| **Digital Pass** | `EventTicketModal.tsx` | Student / Auth | Hyperactive cobalt/tenant top header + white perforated ticket + 2×2 metadata grid + barcode + dark bottom bar | Centered `350px` pass with `44px` close button | Centered modal pass | Live `onSnapshot` attendance status, `fireConfetti`, Google Cal, Print |
| **QR Scanner** | `QRCameraScanner.tsx` | Admin / Coord | Hyperactive high-contrast dark optical HUD with `#DAFB71` corner reticle & laser sweep | Full-width square viewfinder + `44px` camera/photo controls | Centered `max-w-sm` HUD | `html5-qrcode` camera & file scan, 2.5s cooldown |
| **Gallery & Bulletins** | `GalleryView.tsx`, `AnnouncementsView.tsx` | All Auth | CultVibe image-led gallery grid & editorial circular cards with colour-coded category pills | 2-col photo grid, `44px` lightbox controls, full-width circular cards | 3–5 col gallery, 2-col bulletin feed | Album CRUD, Cloudinary upload, Markdown rendering, `HoldButton` |
| **Members & Associates** | `MembersView.tsx`, `MembersPage.tsx`, `AssociatesPage.tsx` | All / Public | CultVibe profile-card grid + category pills + clean role badges | Bottom-sheet directory (`MembersPage`) + 1-col ID cards | Multi-col executive & builder grids | `subscribeToAssociates`, legacy migration, `EditAssociateModal` |
| **Profile & Contact** | `ProfileView.tsx`, `ContactView.tsx` | All Auth | CultVibe clean centered avatar header + grouped chevron-style action rows | `44px` action rows, stacked ticket/cert cards, mobile-friendly edit form | 2-col quick links & structured settings | `updateUserProfile`, Google link, Cloudinary photo, tickets & certs |
| **Admin & SuperAdmin** | `AdminPanelView.tsx`, `SuperAdminDashboard.tsx` | Elevated / SuperAdmin | Hyperactive high-contrast structured command headers, dark/lime active tabs, tabular telemetry | Scrollable pill tabs (`44px`), stacked telemetry cards, responsive lists | Full multi-col command console & fleet tables | All `AssociatePowers`, `assignedEvents`, bulk import, audit/vault/crashes |
