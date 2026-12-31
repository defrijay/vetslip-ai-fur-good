# Visual Design Plan — VetSlip ("Modern Editorial Vet Clinic")

Date: 2027-01-01 (v5 Warm Modern Pet-Care Clinic — Tailwind CSS v4 + Bespoke Pet Vectors)
Owner: UX and visual designer

## Concept

A calm, airy Malaysian veterinary clinic billing surface designed for fast donor trust on WhatsApp mobile links. Instead of heavy dark backgrounds or thick brutalist boxes, the app pairs a crisp off-white canvas (`#F3F5F2`) and deep forest header (`#123731`) with soft-elevated paper slips whose tint still signals role:
- **Crisp white (`#FFFFFF`)** — active listings and public itemised vet bills (`14 px` top radius above a subtle serrated bottom edge).
- **Blush rose (`#FDF1F3`)** — donor copy receipt (web screen + 720×940 downloadable PNG).
- **Warm parchment (`#FCF8E8`)** — rescuer forms (Create Appeal, Post Clinic Proof, and the Rescuer section inside a bill).
- **Soft amber (`#FFF6DE` + `4 px` `#D97706` left bar)** — non-accusatory similar-image review notice (`#78350F` text).
- **Emerald tint (`#EAF7F4` + `#0D7A6D`)** — clinic proof posted & honest index-check notice.

## Color System (CSS Variables, Zero Gradients, Zero Neon, Zero Glassmorphism)

| CSS Variable | Hex | Role |
|---|---|---|
| `--bg-canvas` | `#F3F5F2` | Main app canvas |
| `--brand-forest` | `#123731` | Top header & active comparison tab (`#0D2824` disclaimer bar) |
| `--paper-white` | `#FFFFFF` | Public clinic slips, cards, and modals |
| `--ink-primary` | `#11221E` | Primary body & heading text |
| `--ink-secondary` | `#526660` | Supporting captions, IDs, metadata |
| `--border-subtle` | `#DCE3DE` | Hairline borders (`--border-strong: #B9C7BF` for inputs/dotted leaders) |
| `--cobalt` | `#1A4FD6` | Primary CTAs, covered segments, `-3 deg` stamp, `VS` mark (`--cobalt-tint: #EEF3FF`) |
| `--emerald-teal` | `#0D7A6D` | Proof actions & index shield (`--emerald-tint: #EAF7F4`, `--emerald-ink: #095249`) |
| `--carbon-rose` | `#FDF1F3` | Donor receipt copy (`--carbon-rose-border: #E9B8C2`) |
| `--carbon-parchment` | `#FCF8E8` | Rescuer forms & proof box (`--carbon-parchment-border: #E6D7A3`) |
| `--amber-surface` | `#FFF6DE` | Review banners & close confirmation (`--amber-accent: #D97706`, `--amber-ink: #78350F`) |

## Typography & Donor Payload (Tailwind CSS v4 + Self-Hosted SIL OFL 1.1 — **`59.65 KB`** Initial Transfer)

- `Bricolage Grotesque` (`700`, Latin `.woff2`, `22.38 KB`) — headings and pet names.
- `IBM Plex Mono` (`600`, digits/RM/ASCII subset `.woff2`, `8.78 KB`) — RM amounts and slip IDs (`tabular-nums`).
- Palette: Botanical Pine Teal header (`#134E4A`), Warm Sage Mist canvas (`#F7F8F4`), Warm Sunset Coral primary CTA & stamp (`#C8461B`, tint `#FFF2EC`), Warm Peach donor receipt (`#FFF3EE`), Soft Honey rescuer forms (`#FEF9E7`), Clinic Emerald (`#0D7A6D`), Soft Amber (`#FFF7E0` / `#D97706`).
- Bespoke minimalist flat-vector pet art: `VetSlipLogoMark` (cat-heart squircle), `PetCareHeroArt` (sitting cat & puppy with gentle float), `ThankYouPetBadge` (happy cat on Donor Copy), and sleeping-cat `EmptyReviewIllustration` (lazy-loaded in `rescuerIcons.tsx`).
- Purposeful micro-animations (CSS-only, `prefers-reduced-motion` safe): bouncy coral ink stamp thump, printer receipt slide-in, segmented pill fill, subtle hero vector float, and real optical `scan-beam` active strictly while Stage 1 + Stage 2 ONNX inference runs.
- Initial donor transfer: `0.38 KB` HTML + `6.94 KB` Tailwind CSS + `21.17 KB` entry JS + `31.16 KB` woff2 fonts = **`59.65 KB`** (`<= 60 KB` target; `0 bytes` ML on donor view).

## Bespoke Iconography & Micro-Illustrations (`src/web/icons.tsx`)

All icons use uniform `1.75 px` stroke weight, rounded caps/joins, zero emojis, and zero decorative paw icons:
- `BillCategoryIcon`: matches bill item keywords (pill/deworming, syringe/vaccine, stethoscope/neutering, bandage/wound, house/boarding, receipt fallback).
- `DuitNowQrIcon` & `FpxBankIcon`: payment rail icons inside the cover modal.
- `ShieldCheckIcon`: optical index-check indicator (never labeled "Verified").
- `CompassIcon`: collapsed Judge Tour bar.
- `ReceiptDocIcon`: Rescuer section inside a bill.
- `CameraFrameIcon`: viewfinder dropzone icon (`CreateAppealView` & `ProofUpdateView`).
- `HeaderClinicBadge`: compact desktop editorial badge beside the home heading.
- `EmptyReviewIllustration`: 2-color clipboard line art for the empty moderator queue.

## Responsive Layouts & Motion

- **Signature pill segmented progress bar:** proportional RM segments (`12 px` tall, `999 px` radius), solid cobalt for covered items (`opacity: 1`), clickable tinted pills for open items.
- **Stamp & receipt motion:** `-3 deg` cobalt ink stamp (`220 ms`, static SVG grain filter) and blush-rose donor receipt slide-in (`240 ms`), fully respecting `@media (prefers-reduced-motion: reduce)`.
- **Mobile (`390×844`):** single-line disclaimer, collapsed Judge Tour bar (`Tour: Step 1 of 4`), first clinic slip fully visible above the fold, `>= 44 px` touch targets, `0` horizontal overflow (EN & BM).
- **Desktop (`>= 1024 px`):** 2-column appeal grid on home; 2-column sticky clean-rounded photo card (left) + white clinic slip (right) on bill detail.
