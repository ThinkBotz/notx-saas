# 02 — NOTX Design Strategy (Reference-Driven)

**Direction:** Expressive Maximalism + Functional SaaS + Mobile-First Design  
**References Synthesized:** CultVibe (Editorial Lime/Pink, Image-Led Cards, Rounded Hero Blocks) + Hyperactive (Cobalt/Obsidian/Chartreuse, Dark Floating Pill Dock, Circular `↗` Action Buttons, Crisp Perforated Ticket Passes)

---

## 1. Visual Synthesis: CultVibe + Hyperactive → NOTX

| Principle | CultVibe Influence | Hyperactive Influence | NOTX Reinterpretation |
| :--- | :--- | :--- | :--- |
| **Hero & Greeting** | Curved vibrant hero header block with greeting + filter chips | Clean top avatar/location/bell bar + floating "Your upcoming event" card with `↗` CTA | Tenant-adaptive curved hero block (`--tenant-hero-bg`) + floating "Next Up / Priority" action card with circular `↗` button |
| **Bottom Navigation** | Clean, airy rounded tab bar | **Deep obsidian black (`#0B0B0D`) floating pill capsule** with **neon chartreuse (`#DAFB71`) circular active indicator** | Evolution of `FloatingDockNav`: sleek obsidian `#0B0B0D` floating capsule with spring-animated `#DAFB71` (or tenant-adapted) circular active badge |
| **Event & Content Cards** | Full-bleed imagery, floating category tags, editorial captioning | High-contrast dark/light overlay cards with top-left category pill & bottom-right circular `↗` button | `EventsView` & `DashboardView` cards with bold image framing, floating category pills, and circular `↗` / `↻` affordances |
| **Digital Passes** | Clean ticket stub with barcode | **Cobalt-framed ticket** + crisp white perforated body + 2×2 metadata grid + dark footer with neon `Show QR Code` pill | `EventTicketModal`: Tenant/Cobalt top header + crisp white perforated pass + 2×2 metadata grid + obsidian footer with chartreuse/accent action bar |
| **Profile & Admin** | Grouped list rows with chevron arrows & clean avatar header | Structured dark/light contrast & compact controls | `ProfileView`: Editorial avatar header + grouped chevron rows; `AdminPanelView` & `SuperAdminDashboard`: structured, high-contrast command tables/cards |

---

## 2. Colour System & Dynamic Tenant Preservation

### Base Editorial Palette
- **Canvas (`--nb-bg`):** `#F6F4EE` (warm editorial off-white)
- **Elevated Surface (`--nb-surface`):** `#FFFFFF`
- **Muted Surface (`--nb-surface-accent`):** `#ECEAE2`
- **Obsidian Ink (`--nb-ink` / `--mx-obsidian`):** `#0B0B0D`
- **Signal Chartreuse / Lime (`--mx-lime`):** `#DAFB71` (text on lime: `#0B0B0D`)
- **Hyper Cobalt (`--nb-blue`):** `#1D4ED8` / `#0047FF` (text: `#FFFFFF`)
- **Cult Pink / Orchid (`--nb-pink`):** `#F472B6` / `#EC4899`
- **NOTX Signal Orange (`--mx-orange`):** `#FF5A1F`
- **Emerald Positive (`--nb-green`):** `#059669`
- **Crimson Destructive (`--nb-coral`):** `#EE3D5A`

### Dynamic Tenant Adaptation
- `--tenant-hero-bg`, `--tenant-hero-fg`, `--tenant-accent`, `--tenant-accent-fg`, `--tenant-subtle`, and `--tenant-border` remain dynamically injected by `applyTenantTheme()` in `src/utils/themePresets.ts`.
- Hero cards, primary CTAs, and tenant badges consume `--tenant-*` tokens so every organization's custom preset (`cobalt-tech`, `cyber-gold`, `emerald-forge`, `royal-violet`, `crimson-riot`, `aqua-nexus`, `mono-slate`, `custom`) works seamlessly.

---

## 3. Typography & Surface Hierarchy

- **Display (`Anton`):** Used for oversized editorial headings (`clamp(1.75rem, 6vw, 3rem)`), KPI counters (`.mx-metric` with `tabular-nums`), and hero titles.
- **UI & Body (`Plus Jakarta Sans`):** Clean geometric readability for descriptions, forms, and tables (`14px–15px`).
- **Metadata & Eyebrows (`JetBrains Mono`):** `10px–12px` uppercase tracking for category pills, roll numbers, timestamps, and section eyebrows.
- **Controlled Borders & Shadows:** `2px solid var(--nb-ink)` with crisp `3px 3px 0` / `4px 4px 0` shadows on interactive cards and `rounded-2xl` / `rounded-3xl` editorial curves inspired by CultVibe & Hyperactive.

---

## 4. Mobile-First Interaction Rules (`320px–430px`)

- **44px–48px Minimum Touch Targets:** Every button, icon button, close button, dock item, and filter pill meets `>= 44px` tap height.
- **One-Handed Reach:** Primary navigation lives in the bottom obsidian floating dock; modal close/submit actions are thumb-accessible.
- **Zero Horizontal Overflow:** Responsive grids (`grid-cols-1`, `grid-cols-2` for compact KPIs), `min-w-0` + `truncate` on flex children, and horizontal-scroll pill strips (`overflow-x-auto scrollbar-none`).
- **Structured Admin on Mobile:** Complex tables/lists in `AdminPanelView` and `SuperAdminDashboard` remain readable via scrollable containers and card fallbacks without forcing horizontal page scroll.
