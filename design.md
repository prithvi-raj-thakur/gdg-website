# GDG on Campus NSEC — Design System

The single source of truth for how every page (student dashboard, admin panel, and any new page) should look, feel and move. Works in **light** and **dark** themes. If a page follows this file, it will match the rest of the UI.

> Reference implementations: `gdg-dashboard-v5.html` (student) and `gdg-admin.html` (admin). When in doubt, copy from them.

---

## 1. Principles

1. **Premium, calm, editorial.** Hairline borders, soft depth, lots of breathing room. Nothing neon, nothing glossy for its own sake.
2. **Blue-led, Google-accented.** Royal blue is the brand colour. Google blue / red / yellow / green appear only as small accents (logo, status tiles, thin bars, gradient edges).
3. **Light mode is light + blue.** Never use dark gradients on a light page. Dark glossy surfaces belong to dark mode only.
4. **Motion is purposeful.** Every element enters with GSAP, every control responds to hover/press, but nothing floats or loops idly (only tiny status pulses).
5. **Real data shapes only.** Don't invent decorative charts. Use a chart only where the content calls for one.
6. **Everything is responsive.** Sidebar becomes a drawer, grids collapse, tables scroll horizontally, nothing is ever hidden or clipped.

---

## 2. Colour tokens

Define these on `:root` (light) and `[data-theme="dark"]`. Always use tokens, never raw hex, except for the gradient recipes in §6.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#f1f1ee` | `#07070b` | Page background |
| `--surface` | `#ffffff` | `#0e0f15` | Cards, sidebar, inputs |
| `--surface-2` | `#f6f6f3` | `#14161d` | Nested panels, hover fill, table header |
| `--line` | `rgba(12,13,16,.08)` | `rgba(255,255,255,.07)` | Hairline borders, dividers |
| `--line-2` | `rgba(12,13,16,.16)` | `rgba(255,255,255,.15)` | Stronger borders, hover borders |
| `--text` | `#0c0d10` | `#eceef3` | Primary text |
| `--text-2` | `#484b54` | `#b0b4bf` | Secondary text |
| `--muted` | `#8a8d97` | `#7a7f8d` | Labels, captions, axis text |
| `--accent` | `#2a62f0` | `#7ea4ff` | Links, selected state, chart line |
| `--accent-2` | `#5b8cff` | `#a3bdff` | Gradient partner |
| `--accent-soft` | `rgba(42,98,240,.09)` | `rgba(126,164,255,.11)` | Tinted fills, hover |
| `--accent-line` | `rgba(42,98,240,.30)` | `rgba(126,164,255,.32)` | Tinted borders, focus ring |

**Semantic accents** (each has a `-bg` tint at ~9–12 % alpha, used for tiles and status pills):

| Name | Light | Dark | Meaning |
|---|---|---|---|
| `--blue` | `#1a73e8` | `#8ab4f8` | Info, code, default tile |
| `--green` | `#188038` | `#81c995` | Success, active, attended |
| `--yellow` | `#b06000` | `#fdd663` | Warning, pending, XP/stars |
| `--red` | `#d93025` | `#f28b82` | Danger, live, no-show |
| `--purple` | `#6d4ae0` | `#c4a5ff` | Secondary category |

Brand-only colours (logo, bars, gradient edges): `#4285f4` `#ea4335` `#fbbc04` `#34a853`.

```css
:root {
  --bg:#f1f1ee; --surface:#fff; --surface-2:#f6f6f3;
  --line:rgba(12,13,16,.08); --line-2:rgba(12,13,16,.16);
  --text:#0c0d10; --text-2:#484b54; --muted:#8a8d97;
  --accent:#2a62f0; --accent-2:#5b8cff;
  --accent-soft:rgba(42,98,240,.09); --accent-line:rgba(42,98,240,.3);
  --card-shadow:0 1px 0 #fff inset, 0 1px 2px rgba(12,13,16,.04), 0 14px 34px -20px rgba(12,13,16,.16);
  --pop-shadow:0 24px 60px -18px rgba(12,13,16,.28);
  color-scheme: light;
}
[data-theme="dark"] {
  --bg:#07070b; --surface:#0e0f15; --surface-2:#14161d;
  --line:rgba(255,255,255,.07); --line-2:rgba(255,255,255,.15);
  --text:#eceef3; --text-2:#b0b4bf; --muted:#7a7f8d;
  --accent:#7ea4ff; --accent-2:#a3bdff;
  --accent-soft:rgba(126,164,255,.11); --accent-line:rgba(126,164,255,.32);
  --card-shadow:0 1px 0 rgba(255,255,255,.055) inset, 0 24px 48px -28px rgba(0,0,0,.9);
  --pop-shadow:0 30px 70px -18px rgba(0,0,0,.75);
  color-scheme: dark;
}
```

Set `color-scheme` so native date pickers, scrollbars and `<select>` menus follow the theme, and give `option` a `background: var(--surface); color: var(--text)`.

---

## 3. Typography

- **Font:** [Geist](https://fonts.google.com/specimen/Geist) (300–700) for everything; **Geist Mono** (400–600) for numbers-as-data, labels, tooltips, badges.
- Numbers always use `font-variant-numeric: tabular-nums`.
- Tight tracking on large text, slightly open on small caps.

| Role | Size / weight | Tracking |
|---|---|---|
| Hero greeting (dashboard) | 44 px / 300, name in 600 | `-.045em` |
| Page title | 36–38 px / 600 | `-.04em` |
| Card title | 15 px / 600 | `-.015em` |
| Body | 14 px / 400 | normal |
| Secondary body | 13–13.5 px | normal |
| Big stat value | 30–38 px / 400–500 | `-.05em` |
| Mono label (`.mono`) | 11 px / 500 uppercase | `.07em` |
| Mono value (XP, dates, tooltips) | 12–13 px / 500 | `-.01em` |

Mobile: page title 30 px (26 px under 420 px), hero greeting 32 px.

---

## 4. Shape, depth, spacing

- **Radius:** cards `20px` (18 on mobile) · panels `14–16` · inputs & buttons `10–11` · small buttons `9` · pills/chips `7–8` · avatars `50%`.
- **Borders:** always `1px solid var(--line)`; hover raises to `var(--line-2)`.
- **Card:** `background: var(--surface)`, border, `box-shadow: var(--card-shadow)`, padding `22px` (18 mobile). Dark mode adds `linear-gradient(180deg, rgba(255,255,255,.035), transparent 45%)`.
- **Spacing scale:** 4 · 6 · 8 · 10 · 12 · 14 · 16 · 18 · 22 · 28. Grid gap `16px` (12 mobile).
- **Cursor spotlight:** each card has a 520 px radial-gradient layer (`--spot`) that follows the pointer on hover (transform only, no repaint).

---

## 5. Layout

- **App shell:** `grid-template-columns: var(--sbw) 1fr`. `--sbw` = `252px` expanded, `78px` collapsed (icons only), `0` on mobile (sidebar becomes a fixed drawer, 276–280 px wide, with a scrim).
- **Main:** padding `18px 36px 56px`, max-width ~1520 px, centred.
- **Top bar (48 px):** menu button (mobile only) · search (max 460–480 px, `⌘K` / `Ctrl K`) · right group: **theme switch → notification bell → avatar**. The theme switch always sits beside the bell.
- **Page header:** title + subtitle on the left, actions (buttons / tabs) on the right, wraps on small screens.
- **12-column grid** with span helpers (`c3 c4 c5 c6 c7 c8 c12`). Typical rows: 4 stat cards (`c3`), `c8 + c4`, `c4 + c4 + c4`, `c12` banner.

**Breakpoints**

| Width | Behaviour |
|---|---|
| ≤ 1400 | Hero card stacks profile above level |
| ≤ 1360 | Overview charts become 2-up; quick actions full width |
| ≤ 1180 | Most `c3–c8` spans become full width; `r6` cards stay 2-up |
| ≤ 860 | Sidebar → drawer; top-bar hint keys hidden; tables scroll horizontally |
| ≤ 640 | Everything single column; modals full-width; toasts span the screen |
| ≤ 420 | Avatar button hidden; smaller titles |

---

## 6. Gradients (the signature)

### 6.1 Inner-shadow glow (dark theme surfaces)
Used on primary buttons, the active tab, the theme-switch thumb, the "on" toggle, the active sidebar pill and the sidebar tag card. A near-black base with a blue glow rising from the bottom edge. `--k` scales the glow to the element's size (≈ `.42` for a 40 px button, `.3` for a 32 px thumb, `.26` for a toggle).

```css
.glow {
  --k: .42;
  --glow:
    inset 0 calc(var(--k) * -80px) calc(var(--k) * 60px) calc(var(--k) * -30px) #144ccd,
    inset 0 calc(var(--k) * -40px) calc(var(--k) * 30px) calc(var(--k) * -8px)  rgba(102,148,255,.5),
    inset 0 calc(var(--k) * -20px) calc(var(--k) * 20px) calc(var(--k) * -6px)  rgba(255,255,255,.4),
    inset 0 calc(var(--k) * 6px)   calc(var(--k) * 6px)  calc(var(--k) * -2px)  rgba(35,101,255,.15);
  background: linear-gradient(180deg, #0b1020, #05070d);
  border: 1px solid rgba(255,255,255,.1);
  color: #fff;
  box-shadow: var(--glow);
}
.glow:hover { --k: .58; }   /* glow deepens on hover */
```

### 6.2 Light + blue (light theme surfaces)
In light mode the same elements become **bright blue glass** — never dark.

```css
/* primary button */
[data-theme="light"] .btn {
  background: linear-gradient(180deg, #6aa3ff 0%, #2f6bf2 100%);
  color: #fff; border-color: rgba(255,255,255,.45);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.55),
              inset 0 -12px 14px -8px rgba(30,80,220,.55),
              inset 0 0 0 1px rgba(42,98,240,.28),
              0 10px 22px -10px rgba(42,98,240,.65);
}
/* active tab / theme thumb: pale glass with a blue underglow */
[data-theme="light"] .tabs .tind {
  background: linear-gradient(180deg, #fff, #e2ecff);
  border: 1px solid rgba(42,98,240,.28);
  box-shadow: inset 0 -12px 12px -8px rgba(42,98,240,.4), inset 0 1px 0 #fff, 0 6px 14px -8px rgba(42,98,240,.5);
}
/* sidebar active pill */
[data-theme="light"] .nav .ind {
  background: linear-gradient(180deg, #f7faff, #dce9ff);
  border: 1px solid rgba(42,98,240,.28);
  box-shadow: inset 0 -18px 16px -12px rgba(42,98,240,.45), inset 0 1px 0 #fff, 0 10px 22px -14px rgba(42,98,240,.6);
}
```
Text on the pale glass (active tab, active nav item, active thumb icon) uses `var(--accent)`; text on the solid blue button is white.

### 6.3 Feature banner ("Stronger Together" / tag card)
Blue-led bloom rising from the bottom with Google-colour edges.

- **Dark:** `#04050b → #070a16` base; centre bloom `#eef4ff → #a9c7ff → #4a86ff → #1f55e0 → transparent`; red bloom bottom-left (`rgba(234,67,53,.6)`), yellow bottom-right (`rgba(251,188,4,.55)`), green low-right (`rgba(52,168,83,.5)`); dotted grid fading from the top; inner shadow `inset 0 -90px 70px -40px rgba(42,98,240,.5)`.
- **Light:** white → `#edf3ff` base; the same blooms at lower strength (`#1f55e0 → #8db4ff → #cfe0ff`, red .36, yellow .4, green .32); navy title with a `#0c1a4d → #2a62f0` text gradient; blue button; full-colour logo tile.
- A small pill with a 4-colour bar (`#4285f4 #ea4335 #fbbc04 #34a853`) precedes the eyebrow text.

**Never** use orange/pink/purple blooms as the dominant colour. Keep the page palette blue.

---

## 7. Components

### Buttons
- Primary = glow/blue-glass gradient (§6), 40 px tall, radius 11, 13 px / 550. Small = 34 px.
- `ghost` = `var(--surface)` fill, `var(--line-2)` border, no gradient.
- `ok` / `bad` = green / red tint fill with matching text. `dim` = muted, used for "locked / not enough XP".
- Hover: glow deepens (dark) or brightens (light); arrow icons nudge 3 px right. Press: scale `.95–.96`.
- Header action buttons must be visible at every width — they wrap under the title on mobile, never disappear.

### Tabs (segmented)
White/`--surface` pill container, one sliding indicator (`.tind`, glow in dark / pale glass in light). The indicator only appears once measured (`.ready`), so the active label is never invisible. Active label: white (dark) or accent (light).

### Toggle / switch
46×28 track, 22 px white knob (GSAP `back.out` slide). Off = `var(--line-2)`; On = glow gradient (dark) or blue gradient (light).

### Theme switch (top bar, beside the bell)
Two icon buttons (sun / moon) with a sliding thumb. Theme change uses a **circular reveal** from the clicked icon (View Transitions API, 750 ms, `cubic-bezier(.65,0,.35,1)`), with a colour-fade fallback. Persist as `gdg-theme`; default to the OS preference.

### Sidebar (premium)
- Order: brand row (+ collapse button) → "Welcome Back, {name}" block → grouped nav with mono section labels → footer (log out, tag card, user row).
- Active item: glossy pill that **slides** between items (GSAP, `power3.out`), carries a thin vertical tick on the right and plays a one-time light sweep (`.sheen`) on route change.
- Items 42 px high, radius 12; count badges (`.nb`) on Registrations, Events, Rewards.
- Collapsed: icons only, section labels become hairlines. Mobile: slide-in drawer + scrim, closes on route change or `Esc`.

### Cards & tiles
Cards as §4. Icon tiles are 38–48 px rounded squares with a tinted `-bg` fill, a matching icon colour and a hairline border. Stat cards: tile · value + label · delta pill.

### Pills & status
Mono delta pills (`↑ 12%`, green tint). Status chips: **Active/Attended** green · **Upcoming/Registered/Admin** accent · **Pending/Moderator** yellow · **Live/Suspended/No Show** red · **Past/Member** neutral with border.

### Tables & lists
Grid-based rows (`--cols` per table), 56–58 px high, radius 12, hover = `--surface-2` fill + hairline border. Wrap in a horizontally-scrolling container (`min-width ≈ 620px`). Header is mono, uppercase, with a bottom hairline. Rows always animate in with a stagger.

### Menus, modals, toasts, tooltips
- **Menu:** fixed popover, radius 14, `--pop-shadow`, items 38 px, fades/scales in (`.18–.22s`).
- **Modal:** centred, max 480 px, radius 22, scrim `rgba(6,7,12,.55)`, fields stagger in; invalid submit shakes and outlines the field in red.
- **Toast:** bottom-right (full width on mobile), 2.8 s. Dark theme: `--surface-2` with border. Light: white with a blue border.
- **Tooltip:** compact pill (`Jun • 6.1K`), `--surface`, `--line-2` border, mono value.

### Forms
Inputs 42 px, radius 10, `--surface-2` fill, `--line-2` border, focus = accent border + `0 0 0 3px var(--accent-soft)`.

---

## 8. Charts (only where content needs them)

Keep them minimal and editorial — **no neon glow, no rainbow gradients, no decorative sparklines.**

- **Line / area (growth):** monotone-cubic curve (never overshoots the data), 2.2 px accent stroke, very faint area fill (`accent` at ~17 % → 0), hairline solid grid (`--line`), mono axis labels, small hollow dots on data points, one highlighted point with a soft halo and a thin vertical guide, **compact pill tooltip** above it. Secondary series = thin dashed `#a7a4ff`.
- **Fan gauge (rates):** 30 rounded segments over 210°, filled segments graded `#1a4fd6 → #3d7bff → #9dc2ff`, remainder in `--line-2`; big percentage in the centre. Segments fill in sequence on load.
- **Hatched bars (comparisons):** bars use `repeating-linear-gradient(135deg, var(--line-2) 0 2px, transparent 2px 6px)` with a hairline border; the active/hover bar fills with a blue gradient (`#8fb8ff → #2a62f0 → #1a4fd6`) and shows a small value pill above it.
- **Level dial / XP bar:** 60-tick dial and 50-segment bar, filled portion graded with the same blue ramp.
- Charts re-render on resize, re-draw on data/range change, and respect both themes through tokens.

---

## 9. Motion (GSAP 3.12 + ScrollTrigger)

**Defaults:** `ease: "expo.out"`, durations `.7–1.4 s`, stagger `.05–.09 s`, entrances are **one-shot** (no idle bobbing or looping).

**Page load order:** sidebar → logo chevrons draw → nav items → top bar → headline (word-mask reveal) → subtitle → cards (stagger, `y: 30 → 0`) → inner content (rows, tiles, bars, counters).

**Pattern per card:** a paused timeline built per card (`from` card → header → rows → icons "pop" with `back.out(2)` → bars scale from the origin → counters count up) and played when it scrolls into view (ScrollTrigger batch, `top 94%`).

**Interactions:**
- Hover: rows nudge `x: 3–5px`; tiles `scale 1.1 / rotate ±6°`; cards show the cursor spotlight; arrows slide.
- Buttons are magnetic (≈ `.16 / .22` of pointer offset) and press to `.95`.
- Nav indicator slides; tab indicator slides; switch knob springs.
- Route change: old view fades up/out (`.28 s`), new view re-enters.
- Counters: `power3.out`, 1.1–1.8 s, formatted (`12.5K`, `2,850`).

**Allowed idle motion:** tiny status pulses only (online dot, unread dot).

**Reduced motion:** honour `prefers-reduced-motion` (speed timelines to instant, disable pulses).

**Reliability rules (learned the hard way):**
1. For anything that must end visible (page-header buttons, subtitles, tab rows) use `gsap.fromTo` with **explicit end values** and `clearProps: 'opacity,transform'` — never a bare `from({opacity:0})`, which can capture a hidden end state.
2. Add a safety net: a timer that plays any un-played card and forces `opacity: 1` on header items if scroll triggers never fire (embedded previews).
3. Animate only `transform` and `opacity` (plus SVG stroke offsets). No large blurs, backdrop-filters or full-screen noise overlays.
4. Kill/finish a view's timelines (`progress(1)`) before leaving it so the next visit starts from a clean state.

---

## 10. Content & naming

- Brand: **GDG on Campus NSEC** · tagline **Build. Learn. Grow.** · promo line **Stronger Together**.
- Greeting is time-aware ("Good Morning/Afternoon/Evening, Admin! 👋" / "Welcome back, Prithvi!").
- Dates: `Nov 29, 2026 • 4:00 PM`. Numbers: `1,250 XP`, `12.5K`, `78%`.
- Roles: Admin, Moderator, Member. Statuses as in §7.
- Icons: 1.5 px stroke, rounded caps/joins, 18 px (14–16 px inside small controls), always `currentColor`.

---

## 11. Accessibility

- Contrast: body text ≥ 4.5:1 in both themes; muted text only for non-essential labels.
- Every icon-only button has an `aria-label`; switches use `role="switch"` + `aria-checked`; the theme group uses `aria-pressed`.
- Visible focus: accent border + 3 px soft ring.
- `Esc` closes menus, modals and the mobile drawer; `Ctrl/⌘ + K` focuses search.
- Touch targets ≥ 34 px (40–42 px for primary controls).

---

## 12. Build checklist for a new page

1. Use the shell: sidebar + top bar (search · theme switch · bell · avatar).
2. Page header: title (split into words for the reveal), subtitle, actions on the right.
3. Lay out with the 12-column grid; wrap content in cards (§4).
4. Use only token colours; check the page in **both** themes and at 360 px, 768 px and 1440 px.
5. Buttons/tabs/toggles use the shared gradient recipes (§6) — light = blue glass, dark = inner-shadow glow.
6. Tables scroll horizontally on mobile; no control may be hidden at any width.
7. Add the entrance timeline + hover states (§9) with `fromTo` for header items.
8. Charts only if the content needs one, in the §8 style.
9. Test with reduced motion on, and with scroll triggers disabled (everything must still appear).