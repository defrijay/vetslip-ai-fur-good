# Visual Design Plan — VetSlip

Date: 2026-12-31
Owner: UX and visual designer

## Product Identity and Host Frame

- **Name:** `VetSlip` — Itemised vet bills donors can check and cover line by line.
- **Host integration frame:** Embeddable component rendered inside a PetFinder.my-style pet listing mockup. A persistent, plain top strip states:
  `"Competition prototype for PetFinder.my AI Fur Good — simulated payments, not an official PetFinder.my service."`
- **Target contexts:** Rescuer on a mid-range Android phone (one-handed, often tired or outdoors), donor arriving from a WhatsApp link (suspicious, 30 seconds of attention), and admin reviewing flagged image matches.

## Visual Direction

Drawn from Malaysian veterinary clinic slips, vaccination booklets, kennel cards, and rubber ink stamps. Hairline rules organize money and dates clearly; visual weight concentrates on the bill itself and the rubber stamp applied when a line is covered.

### Anti-Slop Gate Checks
- Banned palettes excluded: no purple-blue gradients, no cream + serif + terracotta, no dark background with neon accents.
- Banned surfaces/patterns excluded: no glassmorphism, no identical rounded shadow cards, no emoji icons (all icons are crisp 1.5 px stroke SVGs), no small all-caps eyebrow labels above headings, no fade-in on scroll, no giant-number hero.
- Copy rules: buttons name the exact outcome (`"Cover deworming, RM 25"`, `"Upload after-care photo"`, `"Submit with note for review"`). No `"AI-powered"`, `"seamless"`, `"empower"`, `"unlock"`, `"leverage"`, or generic `"Submit"`/`"Get started"` labels.

## Color Palette (6 Named Hex Colors)

| Token | Name | Hex | Role | Contrast Check |
|---|---|---|---|---|
| `--bg-paper` | Ledger Paper | `#F7F8F5` | Primary page and slip background | Surface |
| `--ink-primary` | Clinic Ink | `#182226` | Primary text, bill totals, table headers | 15.4:1 on `#F7F8F5` (AAA) |
| `--ink-muted` | Slate Carbon | `#4E5D64` | Secondary labels, dates, hairline borders | 6.3:1 on `#F7F8F5` (AA) |
| `--stamp-cobalt` | Stamp Cobalt | `#1B4D89` | Primary CTA buttons, covered-line rubber stamp | 8.1:1 with `#FFFFFF` (AAA) |
| `--clinic-teal` | Clinic Teal | `#0F766E` | Proof-submitted state, receipt-verified continuity badge | 5.3:1 with `#FFFFFF` (AA) |
| `--audit-amber` | Audit Amber | `#B45309` | Border/icon for similar-image notice (surface `#FEF3C7`, text `#78350F`) | 7.3:1 `#78350F` on `#FEF3C7` (AAA) |

## Typography

- **UI typeface:** `IBM Plex Sans` — clear x-height and crisp diacritics/legibility for English, Bahasa Melayu, and fallback alignment with system CJK fonts (`Noto Sans SC` / device sans) on Android.
- **Data / money typeface:** `IBM Plex Mono` (`font-variant-numeric: tabular-nums`) — used for RM amounts, invoice/appeal IDs, timestamps, and ink-stamp labels so columns align vertically like a printed clinic slip.
- **Weight budget:** Load only `400`, `600`, `700` subsets or rely on local font stacks first (`system-ui` / `monospace` fallback) so initial page payload stays under 200 KB excluding the lazy-loaded ONNX model.

## Signature Element and Motion Rule

- **Signature element:** The itemised `VetSlip` table — white/paper slip with thin horizontal hairlines, monospace RM column aligned right, total footer, and a subtle SVG serrated bottom edge reminiscent of a torn thermal clinic receipt.
- **Single motion moment:** Covering a bill line triggers one 180 ms ink-stamp impression (`scale(1.15) -> scale(1.0)`, `rotate(-2.5deg)`, opacity settle) applying the donor's name (or `"Anonymous"`) and timestamp onto that line. Motion is disabled automatically under `prefers-reduced-motion: reduce`. No other entrance or scroll animations.

## Accessibility and Mobile Targets

- Minimum touch target: `44 x 44 px` on all buttons, bill-line selectors, file pickers, and tour controls.
- Full keyboard operability with visible focus ring (`2 px solid #1B4D89`, `2 px` offset).
- Donor public appeal renders immediately with **zero ML model bytes loaded**; ONNX Runtime Web loads only on Screen 1/2 (photo check) or Screen 6 (proof upload).
- Language selector: English, Bahasa Melayu, and Chinese (Chinese marked as stretch if solo schedule tightens; layout tested for longer BM strings and non-clipped CJK wrapping).

## 390 px Mobile Wireframes

### 1. Create Appeal (Rescuer)
```text
+--------------------------------------+
| [PROTOTYPE: not official PetFinder]  |
+--------------------------------------+
| VetSlip              [EN|BM] [Tour]  |
|--------------------------------------|
| New rescue appeal       Draft saved  |
|                                      |
| +----------------------------------+ |
| |  [Camera icon]                   | |
| |  Add pet photo (max 5 MB)        | |
| |  GPS metadata stripped locally   | |
| +----------------------------------+ |
|                                      |
| Pet name                             |
| [ Oyen (ginger tabby)             ]  |
|                                      |
| Bill lines (RM)                      |
| + Deworming      [  25.00 ] [x]      |
| + FVRCP Vaccine  [  45.00 ] [x]      |
| + Neutering      [ 150.00 ] [x]      |
| [ + Add custom line               ]  |
| ------------------------------------ |
| Total requested              RM 220  |
|                                      |
| Payout target (simulated)            |
| (o) Clinic invoice   ( ) Shelter     |
|                                      |
| [ Check photo and continue       ]   |
+--------------------------------------+
```

### 2. Photo Check Result (Clear & Match Found)
```text
+--------------------------------------+
| Photo index check                    |
|--------------------------------------|
| [State A: No match in index]         |
| +----------------------------------+ |
| | No close match found             | |
| | Checked exact hash, crop hash,   | |
| | and visual embedding (12 items). | |
| | Passing does not prove an appeal | |
| | is genuine. Do not treat as      | |
| | official verification.           | |
| +----------------------------------+ |
| [ Publish appeal, RM 220         ]   |
|--------------------------------------|
| [State B: Similar image found]       |
| +----------------------------------+ |
| | Similar image found in index     | |
| | (Amber #FEF3C7 / #78350F)        | |
| | [ Your upload ] | [ Appeal #04 ] | |
| | [   photo     ] | [   photo    ] | |
| | Score: crop-hash 4/64, emb 0.94  | |
| | Explain why this photo matches   | |
| | [ Note for reviewer...         ] | |
| | [ Submit with note for review  ] | |
| | [ Replace photo                ] | |
| +----------------------------------+ |
+--------------------------------------+
```

### 3. Public Appeal (Donor, Zero ML Loaded)
```text
+--------------------------------------+
| [PROTOTYPE: not official PetFinder]  |
+--------------------------------------+
| <- Listings    Appeal #VS-2026-0104  |
|--------------------------------------|
| +----------------------------------+ |
| |        [ Pet photo 4:3 ]         | |
| |                                  | |
| +----------------------------------+ |
| Oyen · Domestic Short Hair · KL      |
| Index check: no prior copy found*    |
|--------------------------------------|
| ITEMISED VET BILL                    |
|                                      |
| Deworming                  RM  25.00 |
| [ STAMP: COVERED - Aina K. ]         |
| ------------------------------------ |
| FVRCP vaccine              RM  45.00 |
| [ Cover vaccine, RM 45           ]   |
| ------------------------------------ |
| Neutering (clinic est.)    RM 150.00 |
| [ Cover neutering, RM 150        ]   |
| ------------------------------------ |
| Covered: RM 25 / RM 220              |
| vvvvvvvvv serrated slip edge vvvvvvv |
|                                      |
| Evidence history                     |
| - Dec 30: Appeal published           |
| - Dec 31: Deworming covered (sim)    |
| *Reuse check covers index only.      |
+--------------------------------------+
```

### 4. Cover a Line (Donor, 3-Tap Sheet)
```text
+--------------------------------------+
| Cover line item                  [x] |
|--------------------------------------|
| Oyen — FVRCP vaccine                 |
| Amount due                 RM  45.00 |
|                                      |
| Your name (optional, shown on stamp) |
| [ Anonymous                      ]   |
|                                      |
| Payment method (SIMULATED)           |
| (o) DuitNow QR  — est. fee RM 0.00*  |
| ( ) FPX bank    — est. fee RM 1.00*  |
| No real money moves in this demo.    |
|                                      |
| [ Cover vaccine, RM 45           ]   |
+--------------------------------------+
```

### 5. Shareable Receipt Card
```text
+--------------------------------------+
| [PROTOTYPE - SIMULATED PAYMENT]      |
|--------------------------------------|
| +----------------------------------+ |
| | VetSlip Receipt   #VS-0104-L2    | |
| | Pet: Oyen (Appeal #VS-2026-0104) | |
| | Item: FVRCP vaccine    RM 45.00  | |
| |                                  | |
| |    +------------------------+    | |
| |    |  COVERED (SIMULATED)   |    | |
| |    |  By: Anonymous         |    | |
| |    |  31 Dec 2026 18:45 MYT |    | |
| |    +------------------------+    | |
| |                                  | |
| | Next update: clinic receipt +    | |
| | after-care photo when posted.    | |
| | vvvv serrated receipt edge vvvv  | |
| +----------------------------------+ |
| [ Copy link to WhatsApp          ]   |
| [ Download receipt card (PNG)    ]   |
| [ Back to Oyen's bill            ]   |
+--------------------------------------+
```

### 6. Proof Update (Rescuer)
```text
+--------------------------------------+
| Post proof — Appeal #VS-2026-0104    |
|--------------------------------------|
| Covered lines awaiting proof:        |
| - Deworming (RM 25)                  |
| - FVRCP vaccine (RM 45)              |
|                                      |
| 1. Clinic receipt photo              |
| [ Upload receipt image           ]   |
| Receipt check: no duplicate found    |
|                                      |
| 2. After-care photo of Oyen          |
| [ Upload after-care photo        ]   |
| Reuse check: not an old exact copy   |
| Continuity check: looks like same    |
| pet (0.81, informational only)       |
|                                      |
| Clinic note (optional)               |
| [ Treated at Klinik Demo Jaya    ]   |
| [ Publish proof update           ]   |
+--------------------------------------+
```

### 7. Admin Review Queue
```text
+--------------------------------------+
| Review queue                2 open   |
|--------------------------------------|
| [Flag #RF-12] Similar photo appeal   |
| Appeal #0109 vs Appeal #0104         |
| [ New upload ]   |  [ Indexed copy ] |
| [  photo     ]   |  [   photo      ] |
| Stage 1: crop-hash distance 4/64     |
| Stage 2: cosine similarity 0.94      |
| Rescuer note: "Re-uploaded brighter  |
| copy after editing phone brightness" |
|                                      |
| [ Clear flag ] [ Hold ] [ Reject ]   |
|--------------------------------------|
| [Flag #RF-13] Reused receipt #0102   |
| ...                                  |
+--------------------------------------+
```

### 8. Guided Judge Tour (~90 Seconds)
```text
+--------------------------------------+
| Judge tour (2 of 4)   [Reset] [Hide] |
|--------------------------------------|
| (1) Create -> [2] Catch -> (3) Cover |
| -> (4) Proof                         |
|                                      |
| Try uploading an altered copy of an  |
| indexed photo (cropped, brightened,  |
| WhatsApp text overlay, JPEG Q55).    |
|                                      |
| [ Run altered-copy check         ]   |
| Fresh uploads work anytime below.    |
+--------------------------------------+
```

## Complete State Matrix

| State | User-Visible Behaviour |
|---|---|
| Empty | Clean prompt explaining how to add the first bill line or start with a sample appeal. No blank boxes. |
| Loading | Inline label stating current step (`"Reading image locally..."`, `"Loading visual model (~5 MB, cached)..."`, `"Checking index..."`). Never blocks the donor page. |
| Error | Concrete reason and retry button (`"Could not reach ledger API. Your draft is saved on this device."`). |
| Offline | Thin amber status strip; draft edits persist in `localStorage`; payment confirmation disabled until online. |
| Non-image file | Reject before model run with plain message (`"Choose a JPEG, PNG, or WebP photo."`). |
| Oversized file (>5 MB) | Offer automatic local resize/compression note or reject cleanly above 15 MB hard cap to protect phone RAM. |
| Similar image found | Side-by-side comparison + stage distances + contest note input. Never uses words like `"scam"`, `"fraud"`, or `"fake"` toward the rescuer. |
| Line already covered (409) | Atomic DB check blocks double payment; refreshes slip, stamps the line with the existing pledge, and highlights other open lines. |
| Appeal fully funded | All lines stamped; primary CTA switches to `"Follow proof updates"` / `"Share appeal"`. |
| Goal missed (partial) | Explains plainly which covered lines proceed to payout and which open lines expired without charge. |
| Proof overdue | Amber notice on the public slip after treatment deadline (e.g., 14 days post-payout) flagging `"Proof overdue — follow-up requested"`. |

## Specificity Audit

Could this exact design plan belong to a SaaS analytics dashboard, crypto wallet, or generic AI wrapper?
- No: the central surface is an itemised thermal vet clinic slip with right-aligned monospace RM columns, a serrated bottom tear edge, rubber-stamp ink impressions tied to individual medical procedures (deworming, vaccination, neutering), non-accusatory side-by-side photo/receipt index comparison, and a zero-ML-byte donor landing view shaped for Malaysian WhatsApp links.
