# Visual Design Plan — VetSlip ("Buku Resit Klinik yang Hidup")

Date: 2026-12-31 (v2 Redesign — 3-Ply Carbon-Copy Receipt Book)
Owner: UX and visual designer

## Concept

The screen represents a Malaysian veterinary clinic counter desk (`#17463F`) holding a 3-ply carbon-copy receipt book. Each role and status uses its own paper color:
- **White paper (`#FBFCF8`)** — public itemised vet bills & active listings.
- **Pink carbon (`#F6C9CF`)** — donor copy receipt (web screen + 720×940 downloadable PNG).
- **Yellow carbon (`#F7E08A`)** — rescuer forms (Create Appeal & Post Clinic Proof).
- **Amber notice (`#F2B33D`)** — non-accusatory similar-image review notice (text `#14201D`).
- **Teal (`#0B6E63`)** — clinic proof submitted & clean index check.

## Locked Color Palette (8 Colors, Zero Gradients, All WCAG AA/AAA)

| CSS Variable | Hex / Value | Role | Contrast |
|---|---|---|---|
| `--desk-green` | `#17463F` | Main desk background (`#FBFCF8` text on top) | 10.4 : 1 (AAA) |
| `--paper-white` | `#FBFCF8` | Public slip surface | Surface |
| `--ink` | `#14201D` | Primary text (muted `rgba(20,32,29,0.68)`, rules `rgba(20,32,29,0.22)`) | 16.7 : 1 on white (AAA) |
| `--cobalt` | `#1D43B8` | Primary buttons, rubber stamp `-4 deg`, `VS` mark | 8.5 : 1 w/ white (AAA) |
| `--carbon-pink` | `#F6C9CF` | Donor receipt copy (web + PNG) | 11.3 : 1 w/ ink (AAA) |
| `--carbon-yellow` | `#F7E08A` | Rescuer forms & rescuer proof block | 12.6 : 1 w/ ink (AAA) |
| `--amber` | `#F2B33D` | Similar-photo review banner & confirmation | 9.2 : 1 w/ ink (AAA) |
| `--teal` | `#0B6E63` | Proof posted & clean check status | 5.9 : 1 w/ white (AA+) |

## Typography (Self-Hosted, SIL OFL 1.1, Total Initial Payload 58.06 KB)

- `Bricolage Grotesque` (`700`, Latin `.woff2`, `22.38 KB`) — headings and pet names (`32-38 px`).
- `IBM Plex Mono` (`600`, digits/RM/ASCII subset `.woff2`, `8.78 KB`) — RM amounts and slip IDs only (`tabular-nums`).
- Initial donor payload: `26.90 KB` gzipped HTML+CSS+JS + `31.16 KB` woff2 fonts = **`58.06 KB`** (`0 bytes` ML code on donor view; `imagePipeline` lazy chunk is `2.07 KB` gzip).

## Signature Elements & Motion

1. **Proportional Segmented Progress Bar:** Each bill line renders a segment sized proportionally to its RM amount; open segments are tappable to open the Cover Sheet.
2. **Dotted Leader Rows:** Connect procedure names cleanly to right-aligned RM amounts (`FVRCP` casing preserved).
3. **Rubber Stamp (`-4 deg`):** Subtle uneven ink texture via static SVG `<filter id="ink-stamp-grain">`. Stamps with a 220 ms `transform`/`opacity` press alongside segment fill.
4. **Stapled Photo:** Pet photo clipped onto the slip with a minimal SVG staple pin (`-0.8 deg` tilt).
5. **Pink Carbon Receipt Print-Out:** Slides in from top (`260 ms`), perforated tear header, larger amber simulation warning bar for WhatsApp compression, Web Share API button with copy/download fallback.
6. Respects `@media (prefers-reduced-motion: reduce)` completely. Zero fake scanner beams, zero scroll fade-ins, zero glassmorphism, zero paw/emoji icons.

## Responsive Layouts

- **Mobile (`390×844`):** Single-line disclaimer, collapsible Judge Tour bar (`Tour: Step 1 of 4`, closed by default so the first slip shows above the fold), custom camera/upload dropzone, side-by-side + interactive slider `PhotoCompare`, `>= 44 px` touch targets, `0` horizontal overflow.
- **Desktop (`>= 1024 px`):** Two-column appeal desk grid on home; two-column sticky stapled photo (left) + white clinic slip (right) on bill detail.
