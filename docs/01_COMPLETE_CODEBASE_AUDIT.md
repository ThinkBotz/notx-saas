# 01 — Complete NOTX Codebase Audit

**Repository:** `https://github.com/ThinkBotz/notx-saas.git`  
**Branch:** `ui-maximalist`  
**Scope:** Complete inspection of the existing NOTX Connect application prior to reference-driven redesign.

---

## 1. Architecture Overview

NOTX Connect is a **multi-tenant, route-based React 19 Single-Page Application (SPA)** backed by **Firebase Authentication** and **Cloud Firestore**, bundled with **Vite 6** and **Tailwind CSS v4**, and distributed as an auto-updating **PWA** (`vite-plugin-pwa` + Workbox).

- **Entry (`src/main.tsx`):** Clears legacy `notx_theme` / `dark` keys, registers global `error` and `unhandledrejection` telemetry listeners (`services/logger.ts`), initializes `initPWAAutoUpdate()`, and mounts `<GlobalErrorBoundary><BrowserRouter><App /></BrowserRouter></GlobalErrorBoundary>`.
- **Root Orchestrator (`src/App.tsx`):**
  - Tracks online/offline status (`useOnlineStatus()`).
  - Rehydrates `currentUser` from `localStorage('notx_user')` if `isSessionExpired()` (24h inactivity) is false, and listens to `onAuthStateChanged(auth)` for Google SSO sessions.
  - Resolves `activeTenantId` from URL query (`?tenant=` / `?t=`), URL path prefix (`/:tenantId/*`), `localStorage('notx_active_tenant')`, or `user.tenantId`.
  - Subscribes in real time to `tenants/{tenantId}`, `appSettings/config_{tenantId}`, `users` (self-only for students; tenant-scoped for elevated roles), and `registrations` (student-only vs tenant-wide).
  - Resolves `currentBranding` and calls `resolveTenantTheme(currentBranding)` + `applyTenantTheme(tenantTheme)` to inject `--tenant-*` CSS variables on `:root`.
  - Provides `TenantContext` to all authenticated routes.

---

## 2. Complete Route Inventory

| Route | Auth | Component / Page | Purpose |
| :--- | :--- | :--- | :--- |
| `/verify`, `/verify/:id`, `/verify?id=...` | Public | `CertificateVerificationModal` | Publicly verify certificate authenticity by ID |
| `/associates`, `/associate`, `/:tenantId/associates` | Public | `AssociatesPage` | Public showcase of association executive ID cards |
| `/superadmin` | SuperAdmin | `SuperAdminDashboard` | Multi-tenant fleet, audit, vault, crashes, tickets, branding |
| `/` & `/:tenantId` (`index`, `home`) | Auth | `TenantLayout` → `DashboardPage` | Role-aware home dashboard + Wall of Champions |
| `/events`, `/:tenantId/events`, `/:tenantId/events/:eventId` | Auth | `TenantLayout` → `EventsPage` | Event discovery, calendar, registration, deep-link modal |
| `/gallery`, `/:tenantId/gallery` | Auth | `TenantLayout` → `GalleryPage` | Photo albums, upload, lightbox |
| `/announcements`, `/:tenantId/announcements` | Auth | `TenantLayout` → `AnnouncementsPage` | Markdown circular & notice board |
| `/profile`, `/:tenantId/profile` | Auth | `TenantLayout` → `ProfilePage` | Profile editing, Google link, passes, certificates, PWA |
| `/members`, `/:tenantId/members` | Auth | `TenantLayout` → `MembersPage` | Bottom-sheet directory of staff, leads, builders, students |
| `/contact`, `/:tenantId/contact` | Auth | `TenantLayout` → `ContactPage` | Official support channels & support ticket system |
| `/admin`, `/:tenantId/admin` | Elevated | `TenantLayout` → `AdminPage` | `admin`, `president`, `associate`, `coordinator`, `superadmin` |
| `*` | Auth | `<Navigate>` | Redirects to `/:activeTenantId` or `/` |

---

## 3. Component & Page Inventory

- **Layouts & Shell:** `TenantLayout.tsx` (SuperAdmin oversight bar, header, `<Outlet />`, `FloatingDockNav`, `NotificationInboxDrawer`), `FloatingDockNav.tsx` (+ `.css`), `BrandLogo.tsx`, `PWAInstallButton.tsx`, `PWAUpdateToast.tsx`, `GlobalErrorBoundary.tsx`.
- **Auth & Onboarding:** `LoginView.tsx` (2,050 lines — mobile scroll + desktop showcase + Student/Admin toggle + Google SSO + Forgot Password + Admin Password Verification Gate), `FirstTimeSetupView.tsx` (236 lines).
- **Core Feature Views:** `DashboardView.tsx` (867 lines), `EventsView.tsx` (3,141 lines), `GalleryView.tsx` (1,152 lines), `AnnouncementsView.tsx` (484 lines), `ProfileView.tsx` (1,433 lines), `MembersView.tsx` (947 lines), `ContactView.tsx` (679 lines), `AdminPanelView.tsx` (5,089 lines), `SuperAdminDashboard.tsx` (4,738 lines).
- **Interactive & Shared Primitives:** `FlipCard.tsx` (+ `.css`), `HoldButton.tsx` (+ `.css`), `ImageUploader.tsx`, `ui/skiper-ui/skiper39.tsx` (`CrowdCanvas`).
- **Tickets, Scanner & Certificates:** `EventTicketModal.tsx`, `QRCameraScanner.tsx`, `CertificateCard.tsx`, `CertificateTemplateModal.tsx`, `CertificateRecipientsModal.tsx`, `CertificateVerificationModal.tsx`.
- **Modals & Cards:** `AddEventWinnerModal.tsx`, `WinnerDetailsModal.tsx`, `AssociateIdCard.tsx`, `EditAssociateModal.tsx`, `EditBrandingModal.tsx`, `EditSupportBoxModal.tsx`, `AvatarGalleryModal.tsx`, `DeleteTenantModal.tsx`, `ResetAssociationModal.tsx`, `ManagePlatformDevelopersModal.tsx`.

---

## 4. User Roles & Permissions

| Role | Access & Capabilities |
| :--- | :--- |
| **`superadmin`** | Platform-wide control (`/superadmin`), tenant provisioning/deletion, global branding, developer config, audit logs, deleted backup vault, fleet support tickets, crash telemetry, and tenant oversight bar. |
| **`admin`** | Full tenant sovereignty: `/admin` console, associate/coordinator/student management, bulk student import, event/announcement/gallery management, certificate template & batch issuance, branding, support box, data export/reset. |
| **`president`** | Executive role with admin-level event/winner/associate/attendance management. |
| **`associate`** | Granular `AssociatePowers`: `canManageEvents`, `canManageAnnouncements`, `canViewRegistrations`, `canManageGallery`. |
| **`coordinator`** | Event-scoped `assignedEvents: string[]` for attendance & QR check-in. |
| **`student` / `faculty`** | Event registration, solo/team passes, QR ticket wallet, certificate downloads, bulletin/gallery viewing, support tickets, self-profile editing. |

---

## 5. Existing Design System, Theme Architecture & Data Dependencies

- **CSS Tokens (`src/index.css`):** Uses `--nb-bg`, `--nb-surface`, `--nb-surface-accent`, `--nb-ink`, `--nb-content`, `--nb-secondary`, `--nb-tertiary`, `--nb-accent`, `--nb-accent-fg`, plus `--tenant-hero-bg`, `--tenant-hero-fg`, `--tenant-accent`, `--tenant-accent-fg`, `--tenant-subtle`, `--tenant-border`.
- **Theme Presets (`src/utils/themePresets.ts`):** 7 presets (`cobalt-tech`, `cyber-gold`, `emerald-forge`, `royal-violet`, `crimson-riot`, `aqua-nexus`, `mono-slate`) + `custom`. `applyTenantTheme()` writes `--tenant-*` and `--nb-accent` directly to `document.documentElement.style`.
- **Fonts:** `Anton` (display), `Plus Jakarta Sans` (sans), `JetBrains Mono` (mono), `@fontsource-variable/geist`.
- **Data Flow:** `TenantContext` supplies `currentUser`, `activeTenantId`, `activeTenant`, `currentBranding`, `appConfig`, `events`, `registrations`, `albums`, `announcements`, `allUsers`, `refreshAllData`, `isDataLoading`, `onLogout`, `selectedEvent`, `setSelectedEvent`. Views also subscribe directly to Firestore for `eventWinners`, `certificates`, `supportTickets`, `notifications`, and `associates`.

---

## 6. UI Problems, Limitations & Regression Risks

1. **Visual Sameness:** Current UI relies on uniform rectangular boxes with `1.5px–2px` borders and flat yellow/blue/coral fills, lacking the expressive editorial contrast, lime/cobalt/black interplay, and circular action affordances seen in CultVibe and Hyperactive.
2. **Mobile Density & Hierarchy:** Long vertical scrolls on `LoginView` mobile, dense filter bars, and ungrouped card stacks on `DashboardView` / `EventsView` / `ProfileView`.
3. **Regression Risks:**
   - Breaking `flex-1 min-h-0 overflow-hidden` in `TenantLayout` breaks mobile scrolling or clips content under `FloatingDockNav`.
   - Breaking `[data-no-flip="true"]` in `FlipCard` breaks action buttons on event cards.
   - Overwriting `--tenant-*` CSS variables with hardcoded colours breaks per-tenant branding.
   - Modifying logic inside `AdminPanelView.tsx` (5,089 lines) or `SuperAdminDashboard.tsx` (4,738 lines) risks breaking RBAC or Firestore writes.
