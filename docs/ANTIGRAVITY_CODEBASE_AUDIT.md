# NOTX Connect — Antigravity Codebase Audit

**Repository:** `https://github.com/ThinkBotz/notx-saas.git`  
**Branch:** `ui-maximalist`  
**Audit Date:** 2026-12-11  

---

## 1. Existing Technology Stack

| Layer | Package / Tool | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **UI Framework** | `react`, `react-dom` | `^19.0.1` | Concurrent React 19 SPA rendering |
| **Routing** | `react-router-dom` | `^7.18.4` | Client-side route tree (`BrowserRouter`, lazy routes, tenant prefixing) |
| **Language** | `typescript` | `~5.8.2` | Strict type checking (`npm run lint` -> `tsc --noEmit`) |
| **Build Tool** | `vite`, `@vitejs/plugin-react` | `^6.2.3`, `^5.0.4` | Dev server (port 3000), manual chunk splitting (`esbuild`) |
| **Styling** | `tailwindcss`, `@tailwindcss/vite`, `@tailwindcss/typography`, `tw-animate-css`, `shadcn` | `^4.1.14`, `^4.21.1` | Tailwind CSS v4 with `@theme` tokens and custom `.nb-*` CSS primitives |
| **Typography** | `@fontsource-variable/geist` + Google Fonts (`Anton`, `Plus Jakarta Sans`, `JetBrains Mono`) | `^5.3.0` | Editorial display, body, and monospace fonts |
| **Icons** | `lucide-react` | `^0.546.0` | Vector icon library |
| **Motion** | `motion`, `gsap` | `^12.23.24`, `^3.15.0` | Animations and `CrowdCanvas` sprite animation |
| **Backend / BaaS** | `firebase` | `^12.15.0` | Cloud Firestore real-time DB & Firebase Auth (Google SSO + Email/Pass) |
| **QR Scanning** | `html5-qrcode` | `^2.3.8` | Optical camera + image file QR decoding |
| **Hashing** | `js-sha256` | `^1.0.0` | Salted SHA-256 password hashing and 8-char ticket signature verification |
| **Markdown** | `react-markdown`, `remark-gfm` | `^10.1.0`, `^4.0.1` | Bulletin/Announcement rich text rendering |
| **PWA** | `vite-plugin-pwa` | `^1.3.0` | Workbox service worker, `autoUpdate`, Cloudinary image caching |
| **Test / Scripts** | `tsx` | `^4.21.0` | `scripts/test-saas-lifecycle.ts`, `scripts/test-concurrency-scale.ts` |

---

## 2. Complete Source File Inventory

### Root & Config
- `index.html` — PWA meta tags, `#root` inline neo-brutalist splash screen
- `package.json`, `tsconfig.json`, `vite.config.ts`, `components.json`, `firebase.json`, `firestore.rules`, `vercel.json`
- `lib/utils.ts` — `cn` class merge utility

### Core App & Context (`src/`)
- `src/main.tsx` — Entry point, clears legacy `notx_theme` / `dark` class, attaches global error listeners, initializes `initPWAAutoUpdate()`, mounts `<GlobalErrorBoundary><BrowserRouter><App /></BrowserRouter></GlobalErrorBoundary>`.
- `src/App.tsx` — Root orchestrator: online/offline hook, auth state (`notx_user` + `onAuthStateChanged`), 24h inactivity auto-logout, multi-tenant URL/localStorage resolution, real-time Firestore listeners (`tenants`, `appSettings`, `users`, `registrations`), `TenantContext.Provider`, `<Routes>`.
- `src/index.css` — 1,108-line global stylesheet containing `@theme`, `:root` / `:root.dark` tokens, `.nb-*` primitives, animations, and legacy `.ref-*` / `.glass-*` aliases.
- `src/types.ts` — All TypeScript interfaces (`Tenant`, `UserProfile`, `DepartmentEvent`, `EventRegistration`, `Album`, `Announcement`, `AppNotification`, `SupportInfo`, `SupportTicket`, `CertificateTemplate`, `IssuedCertificate`, `EventWinner`, `AuditLogEntry`, `DeletedBackup`, `SystemLogEntry`, `AppBranding`, `TenantThemeConfig`).
- `src/firebase.ts` — Firestore CRUD, real-time subscriptions, batch certificate generation, cascade delete & backup vault, audit logging.
- `src/cloudinary.ts` — Unsigned Cloudinary image upload helper.
- `src/pwaUpdateManager.ts` & `src/usePWAInstall.ts` — PWA update state machine and install prompt hook (iOS + Android WebAPK).
- `src/context/TenantContext.tsx` — React context providing `currentUser`, `activeTenantId`, `activeTenant`, `currentBranding`, `appConfig`, `events`, `registrations`, `albums`, `announcements`, `allUsers`, `refreshAllData`, `isDataLoading`, `onLogout`, `selectedEvent`, `setSelectedEvent`.
- `src/layouts/TenantLayout.tsx` — Shared authenticated shell: SuperAdmin oversight bar, sticky top header (`BrandLogo`, `PWAInstallButton`, notification bell, refresh button, profile chip), `<Outlet />` with `ViewLoadingFallback`, `FloatingDockNav`, and `NotificationInboxDrawer`.

### Route Pages (`src/pages/`)
- `DashboardPage.tsx`, `EventsPage.tsx`, `GalleryPage.tsx`, `AnnouncementsPage.tsx`, `ProfilePage.tsx`, `MembersPage.tsx`, `AssociatesPage.tsx`, `ContactPage.tsx`, `AdminPage.tsx`.

### Components (`src/components/`)
- **Primary Views:** `LoginView.tsx`, `FirstTimeSetupView.tsx`, `DashboardView.tsx`, `EventsView.tsx`, `GalleryView.tsx`, `AnnouncementsView.tsx`, `ProfileView.tsx`, `MembersView.tsx`, `ContactView.tsx`, `AdminPanelView.tsx`, `SuperAdminDashboard.tsx`.
- **Navigation & Shell:** `FloatingDockNav.tsx` (+ `.css`), `BrandLogo.tsx`, `PWAInstallButton.tsx`, `PWAUpdateToast.tsx`, `GlobalErrorBoundary.tsx`, `NotificationInboxDrawer.tsx`.
- **Interactive Primitives:** `FlipCard.tsx` (+ `.css`), `HoldButton.tsx` (+ `.css`), `ImageUploader.tsx`, `ui/skiper-ui/skiper39.tsx` (`CrowdCanvas`).
- **Tickets, Certificates & Scanner:** `EventTicketModal.tsx`, `QRCameraScanner.tsx`, `CertificateCard.tsx`, `CertificateTemplateModal.tsx`, `CertificateRecipientsModal.tsx`, `CertificateVerificationModal.tsx`.
- **Modals & Cards:** `AddEventWinnerModal.tsx`, `WinnerDetailsModal.tsx`, `AssociateIdCard.tsx`, `EditAssociateModal.tsx`, `EditBrandingModal.tsx`, `EditSupportBoxModal.tsx`, `AvatarGalleryModal.tsx`, `DeleteTenantModal.tsx`, `ResetAssociationModal.tsx`, `ManagePlatformDevelopersModal.tsx`.

### Services & Utils (`src/services/`, `src/utils/`, `src/lib/`)
- `src/services/logger.ts` — Crash & telemetry logger.
- `src/utils/auth.ts` — `hashPassword`, `verifyPassword`, 24h session helpers, `generateTicketSignature`, `verifyTicketSignature`.
- `src/utils/themePresets.ts` — 7 `THEME_PRESETS` (`cobalt-tech`, `cyber-gold`, `emerald-forge`, `royal-violet`, `crimson-riot`, `aqua-nexus`, `mono-slate`), `resolveTenantTheme`, `applyTenantTheme`.
- `src/utils/confetti.ts`, `src/utils/testTenantSecurity.ts`, `src/lib/craftworkAvatar.ts`.

---

## 3. All Application Routes

| Route Pattern | Auth Required | Component | Notes |
| :--- | :--- | :--- | :--- |
| `/verify`, `/verify/:id`, `/verify?id=...` | No | `CertificateVerificationModal` | Public credential verification |
| `/associates`, `/associate`, `/:tenantId/associates` | No | `AssociatesPage` | Public associate ID card showcase |
| `/superadmin` | Yes (SuperAdmin) | `SuperAdminDashboard` | Redirects non-superadmins to tenant root |
| `/:tenantId` & `/` (index, `home`) | Yes | `TenantLayout` -> `DashboardPage` | Tenant-scoped or fallback dashboard |
| `/:tenantId/events`, `/:tenantId/events/:eventId` | Yes | `TenantLayout` -> `EventsPage` | Event discovery & deep-linked event modal |
| `/:tenantId/gallery` | Yes | `TenantLayout` -> `GalleryPage` | Photo albums & lightbox |
| `/:tenantId/announcements` | Yes | `TenantLayout` -> `AnnouncementsPage` | Markdown bulletin board |
| `/:tenantId/profile` | Yes | `TenantLayout` -> `ProfilePage` | Profile, tickets, certificates, settings |
| `/:tenantId/members` | Yes | `TenantLayout` -> `MembersPage` | Bottom-sheet/modal wrapper around `MembersView` |
| `/:tenantId/contact` | Yes | `TenantLayout` -> `ContactPage` | Support channels & ticket system |
| `/:tenantId/admin` | Yes (Elevated) | `TenantLayout` -> `AdminPage` | `admin`, `president`, `associate`, `coordinator`, `superadmin` |
| `*` | Yes | `<Navigate>` | Catch-all to `/:activeTenantId` or `/` |

---

## 4. Major Components & 5. Dependency Relationships

- `App.tsx` owns global state (`currentUser`, `activeTenantId`, `activeTenant`, `events`, `registrations`, `albums`, `announcements`, `allUsers`, `appConfig`) and provides `TenantContext`.
- `TenantLayout.tsx` consumes `TenantContext`, subscribes to `subscribeToUserNotifications`, renders the top header, `<Outlet />`, `FloatingDockNav`, and `NotificationInboxDrawer`.
- `DashboardView.tsx` depends on `AddEventWinnerModal`, `WinnerDetailsModal`, `HoldButton`, and subscribes to `subscribeToEventWinners`.
- `EventsView.tsx` depends on `FlipCard`, `HoldButton`, `ImageUploader`, `EventTicketModal`, `fireConfetti`, and subscribes to `subscribeToCertificates`.
- `ProfileView.tsx` depends on `CertificateCard`, `AvatarGalleryModal`, `EditSupportBoxModal`, `CertificateRecipientsModal`, `CertificateVerificationModal`, `EventTicketModal`, and `uploadToCloudinary`.
- `AdminPanelView.tsx` is the largest module (5,089 lines) and orchestrates `QRCameraScanner`, `EditSupportBoxModal`, `CertificateTemplateModal`, `CertificateCard`, `CertificateRecipientsModal`, `CertificateVerificationModal`, `ResetAssociationModal`, `EditBrandingModal`, `BrandLogo`, and `HoldButton`.
- `SuperAdminDashboard.tsx` (4,738 lines) orchestrates `BrandLogo`, `ImageUploader`, `ManagePlatformDevelopersModal`, `DeleteTenantModal`, and `runSecurityAndTenantValidation`.

---

## 6. Authentication Flow

1. **Session Rehydration:** `App.tsx` checks `isSessionExpired()` (24-hour inactivity window via `notx_last_activity`). If valid, loads `notx_user` from `localStorage`. Also listens to `onAuthStateChanged(auth)` for Google SSO rehydration.
2. **Student / General Login (`LoginView.tsx`):** Looks up user in Firestore (`findUserForLogin`) by Roll Number, Username, or Email. Verifies salted SHA-256 hash (`verifyPassword`) or initial default credentials (`rollNumber`, `notx@123`, `Welcome@123`) when `isFirstLogin` is true.
3. **Admin Login:** Checks `admin_auth` record, `SUPER_ADMIN_EMAILS`, or tenant `adminEmail` / `adminPasswordHash`.
4. **Google SSO:** Uses `signInWithPopup(auth, GoogleAuthProvider)`. For Tenant Admins, triggers a secondary `pendingGoogleAdmin` password verification modal before granting access.
5. **First-Time Setup (`FirstTimeSetupView.tsx`):** Forced when `currentUser.isFirstLogin === true` to collect phone/year/section and set a new salted SHA-256 password.

---

## 7. Tenant Architecture & 8. User Roles and Permissions

- **Tenant Resolution:** Resolved from URL `?tenant=` / `?t=`, path prefix `/:tenantId/*`, `localStorage('notx_active_tenant')`, or `user.tenantId`.
- **Roles:** `admin`, `president`, `associate` (with granular `AssociatePowers`: `canManageEvents`, `canManageAnnouncements`, `canViewRegistrations`, `canManageGallery`), `coordinator` (with `assignedEvents: string[]`), `student`, `faculty`, plus platform-wide `isSuperAdmin`.
- **Data Scoping:** Students only subscribe to their own user doc and their own registrations (`subscribeToStudentRegistrations`); elevated roles subscribe to tenant-wide users and registrations.

---

## 9. Existing Navigation Behaviour

- **Primary Navigation:** Fixed bottom `FloatingDockNav` with 5 tabs (`home`, `events`, `gallery`, `announcements`, `profile`). Active tab is derived from `location.pathname` in `TenantLayout.tsx`.
- **Secondary Navigation:**
  - Header notification bell opens `NotificationInboxDrawer`.
  - Header profile pill navigates to `/profile`.
  - `ProfileView` provides cards/buttons to `/members`, `/contact`, and `/admin` (for `user.role !== 'student'`).
  - `SuperAdminDashboard` has an "Enter Tenant" flow that sets `isOverseeingTenant = true` and shows a sticky yellow oversight bar in `TenantLayout`.

---

## 10. Existing Visual Design System & 11. Theme Architecture

- **Design Language:** Neo-Brutalist Industrial (`src/index.css`) using `Anton` (`.nb-headline`), `Plus Jakarta Sans` (`.nb-body`), and `JetBrains Mono` (`.nb-label`).
- **Primitives:** `.nb-card`, `.nb-card-hero`, `.nb-tenant-hero`, `.nb-btn`, `.nb-btn-ghost`, `.nb-btn-icon`, `.nb-input`, `.nb-tag`, `.nb-pill-{yellow,blue,green,coral,purple,pink,cyan}`, `.nb-modal`, `.nb-sheet`.
- **Dynamic Tenant Theme:** `resolveTenantTheme(currentBranding)` + `applyTenantTheme()` injects `--tenant-hero-bg`, `--tenant-hero-fg`, `--tenant-accent`, `--tenant-accent-fg`, `--tenant-subtle`, `--tenant-border`, and overrides `--nb-accent` / `--nb-accent-fg`.

---

## 12. Existing Responsive Behaviour & 13. PWA Behaviour

- **Layout Shell:** `#root` uses `h-full overflow-hidden flex flex-col`; `TenantLayout` reserves `paddingBottom: calc(80px + env(safe-area-inset-bottom, 0px))` for the floating dock.
- **LoginView:** Uses a split strategy (`lg:hidden` mobile continuous scroll with hero strip + inline form; `hidden lg:flex` desktop showcase with sticky navbar, 600px+ hero with `CrowdCanvas`, event/winner grids, and modal login).
- **PWA:** `vite-plugin-pwa` with `autoUpdate`, Workbox runtime caching for Cloudinary, `PWAInstallButton` (iOS Safari instructions + Android WebAPK prompt), and `PWAUpdateToast`.

---

## 14. Existing Functionality That Must Remain Unchanged

- All Firebase Auth, Firestore queries/subscriptions, security rules, and `TenantContext` contracts.
- Salted SHA-256 password hashing, 24h session timeout, and 8-char ticket signature verification.
- Event capacity/deadline checks, team registration, withdrawal + certificate revocation, CSV export, and batch certificate generation.
- `QRCameraScanner` (`html5-qrcode`) camera enumeration, file scan, and cooldown logic.
- `AssociatePowers` and `assignedEvents` permission gates.
- Dynamic tenant branding (`applyTenantTheme`) and `PWAUpdateToast` / `PWAInstallButton` hooks.

---

## 15. UI Problems and Inconsistencies

1. **Over-relied Inline Styles vs Design Tokens:** Many components mix inline `style={{ border: '2px solid var(--nb-ink)' }}` with Tailwind classes, creating inconsistent border weights (`1.5px`, `2px`, `2.5px`, `3px`) and shadow offsets.
2. **Encoding Artifacts in Copy:** Several files (e.g., `DashboardView.tsx` lines 300, 347, 365–368, 791) contain mojibake characters (`â”€`, `ðŸ †`, `Â·`) in JSX text.
3. **Mobile Header & Dock Density:** At `320px–360px` widths, the `TenantLayout` header can feel tight when `PWAInstallButton` + Bell + Refresh + Profile pill all sit together, and `FloatingDockNav` lacks a tactile active-pill spring/morph indicator.
4. **Monolithic Form & Card Density:** `AdminPanelView` and `EventsView` use dense, uniform rectangular boxes with minimal editorial hierarchy or progressive disclosure on mobile.
5. **Dark Mode Remnants vs Light-First Paper:** `main.tsx` clears `dark` on load, yet `index.css` and several components carry `dark:` classes and `#111111` overrides that aren't consistently surfaced.
6. **Touch Target & Spacing Gaps:** Some `.nb-btn-icon` / `.nb-btn-close` buttons are `32px × 32px` (`w-8 h-8`), below the `44px × 44px` mobile touch target standard.

---

## 16. Risks Associated with Modifying Shared Components

- **`TenantLayout.tsx` & `FloatingDockNav.tsx`:** Controls scrolling (`min-h-0 overflow-hidden` flex chain). Breaking `min-h-0` or `pb-*` will clip page bottoms behind the dock on mobile.
- **`EventsView.tsx` & `FlipCard.tsx`:** `FlipCard` relies on `[data-no-flip="true"]` and `closest('button, a, ...')` to prevent accidental flips when tapping action buttons.
- **`AdminPanelView.tsx` & `SuperAdminDashboard.tsx`:** Extremely large files (5,089 and 4,738 lines) with tightly coupled state and modals; edits must preserve all `useState` / `useEffect` / handler bindings and avoid breaking JSX nesting.
- **`themePresets.ts` & `index.css`:** Changing CSS variable names would break `applyTenantTheme()` and `EditBrandingModal`. All new maximalist tokens must layer cleanly on top of `--tenant-*` and `--nb-*`.
