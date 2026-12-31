# Progress Log — PetFinder.my AI Fur Good

Last updated: 2026-12-31

## Status

- **Current phase:** Phase 11 complete — **Warm Modern Pet-Care Clinic** visual refresh (*Botanical Pine Teal `#134E4A` + Warm Sunset Coral `#C8461B`*, bespoke pet vectors `VetSlipLogoMark`, `PetCareHeroArt`, `ThankYouPetBadge`, sleeping-cat `EmptyReviewIllustration`, bouncy stamp & real ONNX `scan-beam`) live on Cloudflare Workers + D1 APAC (`https://vetslip-ai-fur-good.vetslip.workers.dev`, Version `d5becb94-6319-47e3-973e-a1e98a658cbc`), **22/22 Vitest tests passed**, initial donor transfer **`59.65 KB`** (`<= 60 KB`, `0 bytes` ML on donor view), pushed to GitHub.
- **Gate status:** Only user-owned final submission actions remain: real phone pass, optional 3–5 friend usability sessions, record ≤2:45 YouTube walkthrough (`docs/video_script.md`), and submit Kaggle Writeup before **25 Feb 2027**.

## Verified Official Rules and Competition Facts

Source: `https://www.kaggle.com/competitions/petfinder-ai-fur-good` (`/overview`, `/rules`, `/data`, `/discussion/772118`, `/discussion/773367`, checked 2026-12-31).

### Timeline
- Start date: 2026-12-15
- Final submission deadline: 2027-02-28 23:59 UTC (internal target: 2027-02-25)
- Anticipated winners announcement: 2027-04-30 (live demo must remain online through judging)

### Judging and Prizes
- Two-stage judging: video screening shortlists the **Top 100** entries for technical review; shortlisted entries are scored 0-4 on each category (`grade / 4 * weight`):
  - Data Science & Modeling: 30%
  - Impact & Viability: 30%
  - Functionality & UX: 20%
  - Operating Cost & Margin: 10%
  - Writeup & Demo Video: 10%
- Prizes ($50,000 USD total; teams are eligible for both Main Track and a Category Award):
  - Main Track: $20,000 / $10,000 / $5,000
  - Category Awards ($5,000 each): Budget Deployment, Community Engagement, Premium Feature
- Judges:
  - Andy Koh (`Mongrel Jedi`) — Founder & CEO, PetFinder.my
  - Martyna Plomecka — Research Scientist, Google DeepMind
  - Kelvin Cheah — General Manager, SPCA Selangor
  - TP Lim — Founder & President, Jane Goodall's Roots & Shoots Malaysia
  - Benjamin Minixhofer — PetFinder.my AI Task Force (University of Cambridge)
- Participation snapshot at check: 4,532 entrants, 406 participants, 395 teams, 395 submissions.

### Starter Data
- Total: 173,794 files (3.52 GB; `json`, `jpg`, `csv`; 99 columns), license subject to Competition Rules.
- `petfinder-adoption-prediction`: 14,993 labeled pet profiles (tabular attributes, descriptions, sentiment metadata, photos, image metadata, `AdoptionSpeed`).
- `petfinder-pawpularity-score`: 9,912 photo records (photos, 12 binary composition flags, normalized Pawpularity score).

### Key Rules and Conflicts vs. Initial Plan
1. **Do not contact Malaysian shelters or rescuers (Host FAQ, `/discussion/772118`):** Andy Koh advises against contacting actual Malaysian shelters/rescuers for testing due to limited manpower and because their feedback may not reflect judging criteria. Usability testing should use friends and local community instead.
2. **Commercial-clean external data and pretrained models (Rules B.5/B.7 + Host FAQ):** Winning DS/ML and app code must use an OSI-approved license that does not limit commercial or nonprofit use (e.g., MIT or Apache 2.0 for code; CC BY 4.0 for docs), including trained model weights and retraining documentation. External datasets or pretrained models under `CC BY-NC` or academic/research-only terms are **not allowed**.
3. **Starter dataset photos in public demo/repo (Host FAQ):** Small credited subsets of starter photos are permitted in demos, videos, and static repos (no raw dataset downloads). If users can download or share images from the public demo, those public assets must use public-domain/CC0, own, or synthetic photos.
4. **PetFinder.my name and logo (Host reply, `/discussion/773367`):** Allowed in the demo if clearly labelled as a contest entry and not an official PetFinder.my service.
5. **Other verified clarifications:**
   - Light manual review is permitted when automated processes carry the main role; human staffing cost does not need to be added to hosting/inference cost estimates.
   - No scraping, crawling, or automated requests to live `petfinder.my`.
   - PetFinder.my scale stated by host in welcome post: 28,000+ rescuers/shelters, 230,000+ animals listed, 89,000 adoptions (since 2008).
   - Generative AI coding assistants are allowed; team must be able to explain all code and logic.
   - Max team size 5; 1 submission per team; Writeup max 1,500 words; video max 3 minutes.

## Competitor Landscape Scan

Checked `/code` (top 38 by hotness + targeted searches for `dhash`, `duplicate`, `receipt`, `scam`) and `/discussion` (pages 1-2, 34 topics) on 2026-12-31.

- **Crowded space:** Long-stay prediction (`AdoptionSpeed == 4` with `RescuerID`-grouped LightGBM/GBDT) paired with sponsor matching pools or synthetic anti-bot velocity scorers (`FurShield`, `PawBridge`, `The Overlooked Fund`, `FurFund`, `PawPledge`, `Tandem`, `Matchlight`, `Care Days`).
- **Adjacent trust/verification entries:**
  - `FurPledge` (#8 hotness): primarily long-stay risk + Pawpularity photo scoring, with `dhash`/`bhash`/center-crop perceptual hashing as a secondary check-in filter.
  - `Proof Before Payout`: long-stay ranking + staged payout ledger (`40%/30%/30%`) using exact SHA-256 file hash and sponsor-code deduplication.
  - `Ad-to-Shelter Yield & Vet-Bill Engine` (#14 hotness): `IsolationForest` listing-fraud detector trained against synthetic fraud records.
  - `VetGap`: rescue bills and local OCR.
- **Observed gap:** No visible entry pairs an embeddable, line-item vet bill micro-fundraising flow with a rigorously validated, commercial-clean, browser-executed **cascaded visual reuse and pet-continuity ML pipeline** (Stage 1 exact/perceptual hashing + Stage 2 quantized embedding + metric-learning head) tested on real `PetID`/`RescuerID`-grouped PetFinder splits plus a separate receipt reuse benchmark.

## Concept Evaluation (Section 5)

Rubric weights: DS & Modeling (30%), Impact & Viability (30%), Functionality & UX (20%), Operating Cost & Margin (10%), Writeup & Video (10%). Score each 0-4, converted to `/100`.

| Concept | DS (30%) | Impact (30%) | UX (20%) | Cost (10%) | Writeup (10%) | Projected Range | Notes |
|---|---|---|---|---|---|---|---|
| **A. Itemized Vet Bill + 2-Stage On-Device Visual Reuse & Pet-Continuity Screening (Default, upgraded)** | 3.5-4 | 3.5-4 | 3.5-4 | 4 | 3.5-4 | **90-97 / 100** | Differentiated from crowded long-stay/sponsor-pool entries; directly targets Jan 2024 scam/frozen-account pain point; near-zero inference cost fits Budget Deployment Award. |
| **B. Digital Pet Health Passport (Premium Feature)** | 2.5 | 2.5-3 | 3 | 3.5 | 3 | **66-72 / 100** | Weak alignment with PetFinder starter datasets (adoption/photo data, not longitudinal health records). |
| **C. Community Check-In Sponsor Pool (Community Engagement)** | 3 | 2.5-3 | 3 | 3.5 | 3 | **70-75 / 100** | Crowded category; relies heavily on synthetic bot logs and hypothetical brand sponsors. |

## Decisions and Reasons

- **Product lead:** Provisionally keep **Concept A (upgraded)** targeting Main Track + **Budget Deployment Award** ($5,000). Fundraising value comes from low-friction itemized vet bill lines (RM 25-150) and WhatsApp-shareable stamped proof cards; fraud screening alone is not a fundraising engine.
- **ML engineer & Skeptical judge:** Upgrade ML beyond bare pretrained cosine similarity. Use a 2-stage cascade:
  - Stage 1: SHA-256 + multi-crop `dHash`/`pHash`.
  - Stage 2: Commercial-clean compact vision embedding (Apache 2.0/MIT, INT8 ONNX in browser) + fine-tuned metric-learning head trained/evaluated on real PetFinder `PetID` multi-photo and `RescuerID`-grouped splits to separate: (a) altered/reused copies (scam reuse), (b) new-angle photos of the same pet (after-care continuity signal), and (c) hard negatives (similar-looking different pets). Evaluate receipts separately on synthetic/own non-sensitive samples.
- **Trust and safety reviewer:** Use own/CC0/synthetic images for the public demo (even though credited starter photos are allowed) because donors download/share receipt cards. Never label an appeal "Verified" solely because it passed the reuse index check.
- **UX and visual designer:** Hold design work until user confirms whether the host mockup uses clearly disclaimed PetFinder.my branding or a fully fictional shelter/rescue listing page.
- **Product lead & Full-stack engineer:** Scope discipline for a solo builder before 2027-02-25: ship the core itemized-bill + reuse-check flow first; treat Mandarin translation and offline mode as stretch items depending on confirmed weekly hours.

## Phase 1 Artifacts Completed (2026-12-31)

- `.gitignore` — blocks `data/`, `*.zip`, `.env*`, `kaggle.json`, `node_modules/`, `dist/`, ML caches/checkpoints, and `*.onnx.data`.
- `docs/design_plan.md` — `VetSlip` visual design plan (6 named hex colors with verified WCAG AA/AAA contrast, `IBM Plex Sans`/`IBM Plex Mono`, signature itemised slip + 180 ms cobalt ink stamp, 390 px ASCII wireframes for all 8 screens, full state matrix, specificity & anti-slop audit).
- `docs/architecture_and_safety.md` — Cloudflare Pages + Workers + D1 SQLite + lazy-loaded client-side ONNX Runtime Web stack, full SQLite DDL, atomic race-condition guard (`UPDATE ... WHERE status='open'` + `UNIQUE(bill_line_id)`), verified Malaysian payment fee benchmarks (ToyyibPay Santai, Billplz, DuitNow QR, Stripe baseline), legal context (Act 200, ROS/SSM, LHDN s.44(6), Penal Code s.420 + unresolved items), threat model, and A/B pilot design.
- `ml/fetch_cc0_demo_assets.py` + `assets/demo/pets/` + `assets/demo/ATTRIBUTION.md` — 8 verified CC0 1.0 pet photos from Wikimedia Commons (EXIF stripped, `exif=0`, max side 960 px) + 1 synthetic altered-copy fixture (`ginger_cat_1_whatsapp_crop.jpg`).
- `ml/generate_receipt_samples.py` + `assets/demo/receipts/` — 5 fictional Malaysian vet clinic receipts watermarked `DEMO SAMPLE` + 1 cropped/recompressed copy (`receipt_01_edited_crop.jpg`).
- `ml/inspect_metadata.py` — read-only metadata EDA script ready for `data/meta/*.csv` once Kaggle rules are accepted on `rizaldef`.

## Environment Check (2026-12-31)

- Python `3.10.0`, Node `v22.20.0`, npm `11.16.0`, git `2.50.1`, Kaggle CLI `1.7.4.5`
- Installed ML packages: `numpy 2.2.6`, `pandas 2.3.3`, `PIL 12.2.0`, `sklearn 1.7.2`, `torch 2.9.0+cpu`, `torchvision 0.24.0+cpu`, `onnxruntime 1.23.2`, `cv2 4.13.0`, `scipy 1.15.3`
- Missing (install on Kaggle / when needed): `timm`, `onnx`, `imagehash`
- GPU: none local (`nvidia-smi` unavailable) -> run Stage 2 vision embedding training on Kaggle Notebooks GPU.
- Disk: `10.06 GB` free on `C:` -> do not download full 3.52 GB zip locally.
- Kaggle CLI account: `rizaldef` (`userHasEntered: False` for `petfinder-ai-fur-good`).

## Phase 2A Completed and Verified (2026-12-31)

- **Shared visual-trust module:** `ml/visual_trust.py` + `ml/verify_demo_visual_trust.py` + `ml/demo_parity_vectors.json`
  - Backbone: `torchvision.models.mobilenet_v3_small` (`IMAGENET1K_V1`, BSD-3-Clause — commercial use permitted).
  - Measured ONNX export & quantisation ablation on 15 demo images:
    - PyTorch vs ONNX Runtime FP32 (`3.55 MB`): `max |diff| = 1.21e-06` (exact parity).
    - Dynamic `QUInt8` (`1.04 MB`): **REJECTED** — `max (1 - cos) = 1.1123` (embedding collapse on depthwise conv + Hardswish) and `43.0 ms` median CPU latency.
    - Linear-only `QInt8` (`3.56 MB`): no size savings over FP32.
    - **FP16 (`1.80 MB`, `onnxruntime.transformers.float16`):** **SELECTED** — `max (1 - cos) = 1.055e-04`, **`6.8 ms` median CPU latency** (6.3× faster than dynamic INT8, 10,000× smaller drift).
  - Key baseline diagnostic on demo pairs (FP32 cosine / Hamming distances):
    - Altered copy (cat): `dHash=12`, `cHash=17`, `pHash=20`, `cos=0.8771`.
    - Same cat, new angle: `dHash=7`, `cHash=19`, `pHash=14`, `cos=0.8650`.
    - Same dog, night/day: `dHash=28`, `cHash=36`, `pHash=28`, `cos=0.7122`.
    - Different species (cat vs dog): `dHash=28`, `cHash=33`, `pHash=26`, `cos=0.4150`.
    - Altered receipt vs different clinic receipt: `cos=0.9570` vs `cos=0.9906` (`dHash=5`, `pHash=4`) — **honest failure finding:** global hashes and global ImageNet embeddings confuse different receipts that share the same template layout. Receipt checking must combine local crop/text features or explicit invoice-ID/OCR deduplication in Phase 2B.
- **Reproducible Kaggle GPU Notebook:** `ml/build_kaggle_notebook.py` generated `ml/kaggle_notebook/vetslip-visual-trust-ml.ipynb` (9 pure-Python code cells, 100% `ast.parse` clean) + `ml/kaggle_notebook/kernel-metadata.json` targeting `defrizal/vetslip-visual-trust-ml`. *(Note: update cell 9 export step to include FP16 ONNX alongside FP32/INT8 before pushing.)*
- **Core TypeScript app & SQLite ledger:** `package.json`, `tsconfig.json`, `vitest.config.ts`, `src/shared/money.ts`, `src/shared/lifecycle.ts`, `src/shared/imageHash.ts`, `src/server/ledger.ts` (Node 22 `node:sqlite`, atomic double-funding guard, idempotency replay, daily quotas).
- **Verified checks:**
  - `npm run typecheck` (`tsc --noEmit`): exit `0`, zero errors.
  - `npm test` (`vitest run`): **4/4 files, 15/15 tests passed** (`money`, `lifecycle`, `ledger`, and `hashParity` proving **0-bit Hamming mismatch** and exact `SHA-256` match between Python and TypeScript across all 6 demo fixtures).

## Phase 2B Completed and Verified (2026-12-31)

- **Kaggle CLI confirmed:** authenticated as `defrizal` (`userHasEntered: True` for `petfinder-ai-fur-good`).
- **Verified Metadata EDA (`ml/inspect_metadata.py`, CSVs strictly in gitignored `data/meta/`):**
  - `adopt/train.csv`: **14,993** rows, 24 columns, **14,993** unique `PetID`, **5,595** unique `RescuerID`.
  - Species: **8,132 dogs (54.2%)**, **6,861 cats (45.8%)**.
  - `PhotoAmt`: `0`: 341, `1`: 3,075, `2`: 2,518, `3-5`: 6,539, `6+`: 2,520 -> **11,577 multi-photo pets (77.2%)** for real same-pet continuity evaluation.
  - Top 10 rescuers own **1,907 / 14,993 (12.7%)** listings -> confirms `RescuerID`-grouped splitting is mandatory.
  - `AdoptionSpeed`: `{0: 410, 1: 3090, 2: 4037, 3: 3259, 4: 4197}`.
  - Top 5 lookalike `(Type, Breed1, Color1)` clusters cover **8,117 / 14,993 (54.1%)** of all listings:
    - Dog | Mixed Breed | Black: **2,983**
    - Dog | Mixed Breed | Brown: **2,043**
    - Cat | Domestic Short Hair | Black: **1,905**
    - Cat | Domestic Medium Hair | Black: **639**
    - Cat | Domestic Short Hair | Brown: **547**
  - `pawp/train.csv`: **9,912** rows, 14 columns, Pawpularity min/median/max: `1 / 33.0 / 100`.
- **Upgraded Kaggle GPU Notebook pushed:**
  - `ml/build_kaggle_notebook.py` updated (AMP `EPOCHS=4` over 6,000 train pets, real empirical distractor scaling 1k/10k/50k, 400 synthetic receipts across 12 clinics with same-clinic hard negatives comparing global vs multi-tile crops, full FP32 vs FP16 vs dynamic INT8 ONNX ablation, synthetic-only `parity_vectors.json`).
  - AST validated: 9/9 pure-Python code cells clean.
  - Pushed live: `https://www.kaggle.com/code/defrizal/vetslip-visual-trust-ml-pipeline` (version 1, status: `QUEUED` at check).
- **Backend API & Visual Matcher:**
  - `src/shared/indexMatcher.ts` — shared Stage 1 + Stage 2 matcher + non-accusatory disclaimer + continuity signal.
  - `src/server/seedDemo.ts` — deterministic demo seed using only CC0 assets (`Oyen`, `Kopi`, `Mochi`).
  - `src/server/httpServer.ts` — zero-framework Node HTTP API mirroring Cloudflare Workers + D1 endpoints (`/api/health`, `/api/appeals`, `/api/appeals/:id`, `/api/appeals/:id/cover` with 409 double-funding guard, `/api/appeals/:id/proof`, `/api/index/check`, `/api/flags`, `/api/flags/:id/resolve`, `/api/demo/reset`, safe `/demo-assets/*`).
  - `tests/api.test.ts` — live ephemeral-port HTTP integration suite.
- **Verified checks:**
  - `npm run typecheck` (`tsc --noEmit`): exit `0`, zero errors.
  - `npm test` (`vitest run`): **5/5 files, 18/18 tests passed** (`money`, `lifecycle`, `ledger`, `hashParity`, `api`).

## Phase 3 Completed and Verified (2026-12-31)

- **Backend enhancements:**
  - `src/server/ledger.ts` — enriched `getAppeal` (`pet_thumbnail_url`, `proofs`, `events`), `listAppeals`, `listReviewFlags` (side-by-side thumbnails), `listFingerprints`, and transactional `resetAll()`.
  - `src/server/httpServer.ts` — serves `/api/*`, safe `/demo-assets/*`, and built `dist/*`; `/api/index/check` now returns `matchedThumbnailUrl` & `matchedPetName` for side-by-side comparison.
  - `src/server/startLocal.ts` + `npm run api` script — local Node 22 server serving API + built UI on port `8787`.
- **Mobile-first 8-screen `VetSlip` UI (`src/web/`):**
  - `vite.config.ts`, `index.html`, `src/web/main.tsx`, `src/web/styles.css`, `src/web/icons.tsx`, `src/web/i18n.ts` (EN + BM, outcome-oriented copy, honest disclaimers).
  - `src/web/apiClient.ts` — typed API client preserving HTTP `409 Conflict` refreshed slip state.
  - `src/web/imagePipeline.ts` — lazy-loaded EXIF-stripping Canvas resizer + canonical SHA-256/`dHash`/`center dHash`/`pHash`.
  - `src/web/receiptCard.ts` — pure Canvas 720×960 downloadable PNG stamped receipt card.
  - `src/web/App.tsx` + `src/web/components/{CreateAppealView,AppealDetailView,ProofUpdateView,ReviewQueueView}.tsx` — all 8 screens including 90-second 4-step Guided Judge Tour with `Reset demo`.
- **Verified checks:**
  - `npm run typecheck` (`tsc --noEmit`): exit `0`, zero errors.
  - `npm test` (`vitest run`): **5/5 files, 18/18 tests passed**.
  - `npm run build` (`vite build`, 3.27s):
    - `dist/index.html`: `0.62 kB` (`0.38 kB` gzip)
    - `dist/assets/index-DAykux72.css`: `9.96 kB` (`2.57 kB` gzip)
    - `dist/assets/index-CjmOEdrQ.js`: `61.31 kB` (`19.90 kB` gzip)
    - **Initial donor payload: `22.85 kB` gzipped** (8.7× under the 200 KB budget).
    - **Lazy chunk `dist/assets/imagePipeline-Dcj7Bd-z.js`: `4.85 kB` (`2.07 kB` gzip)** — not loaded on donor view.
  - Kaggle GPU status: `defrizal/vetslip-visual-trust-ml-pipeline` -> **`RUNNING`**.

## Phase 4 Completed and Verified (2026-12-31)

- **Live 390×844 mobile browser walkthrough (`http://127.0.0.1:8787`, local daemon stopped cleanly afterward):**
  - Landing / 3 seeded CC0 appeals (`Mochi`, `Kopi`, `Oyen`) + EN/BM switch: **PASSED** (zero horizontal overflow, zero broken images).
  - Judge Tour Step 1 (Create `Toby (demo)` appeal, RM 85.00): **PASSED** (`No close match found in index` -> published).
  - Judge Tour Step 2 (Catch altered copy of Oyen + Admin Review Queue): **PASSED** (amber side-by-side match banner `dHash=11, center=14, pHash=22` -> note submitted -> 1 open flag -> cleared to `0`).
  - Judge Tour Step 3 (Cover Oyen FVRCP vaccine RM 45 + PNG Receipt Card): **PASSED** (rendered angled cobalt stamp PNG card `#PL-A95631DC`, stamped line 2 `By Rina`, updated total `RM 70.00 / RM 220.00`).
  - Judge Tour Step 4 (Upload demo clinic receipt + Oyen angle 2 after-care photo): **PASSED** (`Receipt check: no duplicate found`, status updated to `Proof posted` with both thumbnails + timeline).
  - Reset Demo: **PASSED** (restored clean 3-appeal state).
  - Console errors: **0** · Failed HTTP requests: **0 / 50**.
- **3 mobile UX fixes applied after visual critique:**
  1. `.tour-steps` switched to `2×2` grid below `520px` (avoids 3–4 line wrapping inside narrow 4-column pills).
  2. `.money-mono` set to `white-space: nowrap` + `.covered-summary` stacked layout on appeal cards (prevents `RM 0.00 / RM` breaking from `180.00`).
  3. `.two-col-mobile-stack` & `.bill-editor-row` wrapped cleanly below `480px` so `Area` and bill descriptions never clip at 390 px.
- **Cloudflare free-tier deployment bundle prepared:**
  - `migrations/0001_init.sql` (D1 SQLite schema + indexes)
  - `wrangler.toml` (static assets + D1 binding template, zero secrets)
  - `src/worker/index.ts` (reuses `src/shared/*` directly, atomic D1 `bill_lines` guard, daily quotas)
  - `docs/deployment.md` (setup + deploy + uptime check guide through Apr 30, 2027)
- **Kaggle GPU status:** `defrizal/vetslip-visual-trust-ml-pipeline` -> **`RUNNING`**.

## Phase 5A Completed and Verified (2026-12-31)

- **Cloudflare Worker full parity & staging:**
  - `src/worker/index.ts` — added `POST /api/appeals/:id/proof`, `POST /api/flags/:id/resolve`, `POST /api/demo/reset`, and automatic CC0 demo seeding on empty D1 using exact hashes from `ml/demo_parity_vectors.json`.
  - `scripts/stage-public-assets.mjs` + `npm run build:deploy` — stages `assets/demo/` (and optional `vetslip_embedder_fp16.onnx` once pulled) into gitignored `public/`.
  - `.gitignore` updated to exclude staged `public/demo-assets/`, `public/models/`, and large intermediate FP32/INT8 ONNX outputs.
- **Submission package docs (English, zero banned buzzwords):**
  - `LICENSE` — MIT for code/trained weights, CC BY 4.0 for docs/templates (commercial & nonprofit use permitted).
  - `README.md` — concise fresh-clone quickstart, layout, ML reproducibility, CC0 attribution pointer, deployment link.
  - `docs/usability_testing.md` — friend/community testing kit (EN & BM invites, 10-min interview, 3 timed tasks; strictly no contacting Malaysian shelters per FAQ).
  - `docs/writeup.md` — **1,346 words** (limit: 1,500), **0 banned-phrase hits**, explicit `[PENDING: metrics.json]` placeholders for Kaggle GPU test numbers.
  - `docs/video_script.md` — ≤2:45 spoken walkthrough matching Section 14 timestamps.
- **Verified checks:**
  - `npm run typecheck` (`tsc --noEmit`): exit `0`, zero errors.
  - `npm test` (`vitest run`): **5/5 files, 18/18 tests passed**.
  - `npm run build` (`vite build`): **1.39s**, initial donor payload **`23.01 kB` gzipped** (`imagePipeline` lazy chunk **`2.07 kB` gzip**).
  - Kaggle GPU status: `defrizal/vetslip-visual-trust-ml-pipeline` -> **`RUNNING`**.

## Phase 5B Completed and Verified (2026-12-31)

- **Kaggle GPU Notebook `COMPLETE`:** `https://www.kaggle.com/code/defrizal/vetslip-visual-trust-ml-pipeline`
  - Outputs pulled to `ml/kaggle_output/`: `metrics.json` (`8.4 KB`), `parity_vectors.json` (`956 KB`, synthetic-only), `vetslip_embedder_fp16.onnx` (`2.15 MB`). Intermediate FP32/INT8 ONNX exports stay gitignored.
- **Verified `metrics.json` Results (`RescuerID`-grouped 70/15/15, zero `PetID`/`RescuerID` overlap):**
  - Dataset on disk: `14,652` pets (`58,311` images, `5,385` rescuers, `7,938` dogs, `6,714` cats, `11,577` multi-photo). Splits: `10,249` train / `2,198` val / `2,205` test.
  - `M0_sha256`: `0.0%` recall, ROC-AUC `0.500`.
  - `M1_perceptual_hash`: `61.8%` R@0.1% val FPR (`[57.4, 66.0]`), precision `0.990`, ROC-AUC `0.903`, PR-AUC `0.856`.
  - `M2_mobilenetv3_pretrained`: `98.0%` R@0.1% val FPR (`[96.6, 99.1]`), ROC-AUC `0.9975`, PR-AUC `0.9959`.
  - `M3_mobilenetv3_finetuned` (128-d InfoNCE): `99.2%` R@0.1% val FPR (`[98.5, 99.8]`), obs FPR `0.00%`, precision `1.000`, ROC-AUC `0.9999`.
  - **`M4_cascade`:** **`99.4%`** R@0.1% val FPR (`[98.8, 100.0]`), obs FPR **`0.00%`**, precision **`1.000`**, ROC-AUC **`0.9999`** (dogs `99.6%`, cats `99.1%`; `100%` single edits, `96.4%` combined — 3 FN, 0 hard-neg FP).
  - Real same-pet different-photo continuity (`250` pairs): ROC-AUC **`0.866`** (`0.363` vs `0.009` median cosine).
  - Empirical distractor index scaling (`50,000` real PetFinder distractors, zero leakage):
    - `N = 1,000`: top-1 recall `99.2%`, any-FP `0.6%`, median max distractor `0.533`
    - `N = 10,000`: top-1 recall `98.6%`, any-FP `7.4%`, median max distractor `0.615`
    - `N = 50,000`: top-1 recall `96.8%`, any-FP `25.8%`, median max distractor `0.668`
  - Synthetic receipt reuse benchmark (`400` slips, `12` clinic templates, same-clinic hard negatives): global M3 ROC-AUC `0.765` / R@1% FPR `2.5%`; multi-tile M3 ROC-AUC `0.713` / R@1% FPR `3.3%`.
  - ONNX quantization ablation (real test subset):
    - FP32 (`4.24 MB`): `1.86 ms` median CPU, ROC-AUC `1.000`, R@1% FPR `1.000`, `max |PT-ORT| = 8.90e-07`
    - **FP16 (`2.15 MB`, selected):** **`1.85 ms`** median CPU, ROC-AUC **`1.000`**, R@1% FPR **`1.000`**, `max (1-cos) = 4.16e-04`
    - Dynamic QUInt8 (`1.22 MB`, rejected): `14.09 ms` median CPU (`7.6×` slower), ROC-AUC `0.957`, **R@1% FPR `50.7%`**, `max (1-cos) = 1.267`
- **Final Docs & Calibration:**
  - `src/shared/indexMatcher.ts` calibrated to `embeddingMinCosine: 0.71` (`M3` val threshold `0.7101`).
  - `docs/writeup.md` finalized: **`1,309` words** (limit `1,500`), **`0` PENDING markers**, **`0` banned phrases**.
  - `docs/video_script.md` updated with final `M4` / `FP16` / `INT8` / receipt metrics.
  - `tests/hashParity.test.ts` extended to verify all 6 synthetic Kaggle GPU parity items (**0-bit mismatch**).
- **Verified checks:**
  - `npm run typecheck`: exit `0`.
  - `npm test`: **5/5 files, 19/19 tests passed**.
  - `npm run build:deploy`: clean (`23.01 kB` gzipped initial donor payload; `demo-assets` + `vetslip_embedder_fp16.onnx` staged).

## Skeptical Judge Audit (Section 16, Pre-Deploy)

| Category | Weight | Current Score | Rationale & Path to 4/4 |
|---|---|---|---|
| Data Science & Modeling | 30% | **3.5–4 / 4** | Leak-free `RescuerID` split, progressive M0–M4, 95% CIs, real 50k distractor scaling, honest INT8 collapse & templated-receipt failures, 0-bit parity. |
| Impact & Viability | 30% | **3.5 / 4** | Directly addresses Jan 2024 Malaysian scams, real local fee benchmarks (ToyyibPay/Billplz/DuitNow), honest hypothesis + 8-week A/B pilot. Optional friend usability notes would raise confidence. |
| Functionality & UX | 20% | **3.5 / 4** | 390×844 walkthrough 6/6 passed, 0 console errors, 409 race guard, EN/BM, PNG receipt card, Judge Tour. Needs live Cloudflare URL check + real phone pass. |
| Operating Cost & Margin | 10% | **4 / 4** | `$0/mo` free tier Cloudflare Workers/D1 + client-side inference + `23 KB` gzip donor load. |
| Writeup & Video | 10% | **3 / 4** | Writeup complete (`1,309` words, every number matched to `metrics.json`) and script ready; waiting on user's YouTube recording + final cover/screenshots. |

## Phase 6 Completed and Verified (2026-12-31)

- **Cloudflare Workers + D1 Live Deployment:**
  - Live URL: `https://vetslip-ai-fur-good.vetslip.workers.dev`
  - D1 Database: `vetslip-db` (`38fd8480-66c6-40a6-b79d-c0430b6dd9a4`, region **APAC**); `migrations/0001_init.sql` applied remotely (`12` commands in `0.99 ms`).
  - Worker upload: `946.06 KiB` (`89.22 KiB` gzip), startup **`8 ms`**, `observability` + `traces` enabled, `run_worker_first = ["/api/*"]`, `21` static assets uploaded including `vetslip_embedder_fp16.onnx` and CC0 demo media.
- **Live 390×844 Mobile Verification (`https://vetslip-ai-fur-good.vetslip.workers.dev`):**
  - Initial load: HTTP `200 OK`, 3 auto-seeded CC0 appeals (`Mochi`, `Kopi`, `Oyen`) rendered cleanly.
  - Phase 4 mobile UX fixes confirmed: **2×2 Judge Tour grid** (`157.8×44.8 px` pills) and single-line `RM 0.00 / RM 180.00` amounts (`19.95 px` height, zero wrapping).
  - Tour Step 2 (`Catch altered copy`): amber side-by-side comparison caught Oyen (`dHash=11, center=14, pHash=22`).
  - Tour Step 3 (`Cover one bill line` + D1 write): stamped `FVRCP vaccine (dose 1), RM 45` as `LiveTest`, rendered PNG receipt card `#PL-1934D80F`, persisted `RM 70.00 / RM 220.00` in remote D1.
  - `Reset demo`: cleanly restored 3 seeded appeals (`Oyen` back to `RM 25.00 / RM 220.00`).
  - Console errors: **0** · HTTP 4xx/5xx responses: **0 / 25**.
- **GitHub & Docs:** Live URL recorded in `docs/writeup.md` (`1,309` words) and `README.md`; pushed to `https://github.com/defrijay/vetslip-ai-fur-good`.

## Phase 7 Completed and Verified (2026-12-31)

- **"Buku resit klinik yang hidup" Redesign (3-Ply Carbon-Copy Receipt Book):**
  - Strict 8-color CSS palette (`#17463F` desk, `#FBFCF8` public slip, `#14201D` ink, `#1D43B8` cobalt, `#F6C9CF` pink donor receipt, `#F7E08A` yellow rescuer forms, `#F2B33D` amber review, `#0B6E63` teal proof).
  - Self-hosted SIL OFL 1.1 fonts: `Bricolage Grotesque 700` (`22.38 KB`) + `IBM Plex Mono 600` subset (`8.78 KB`).
  - Exact initial donor transfer: `0.38 KB` HTML + `3.81 KB` CSS + `22.71 KB` JS + `31.16 KB` fonts = **`58.06 KB`** (under `60 KB` budget, `0` bytes ML on donor view; `imagePipeline` lazy chunk `2.07 KB` gzip).
  - Signature components: proportional clickable segmented progress bar, dotted leader rows (`FVRCP` casing preserved, short `Cover RM 45` CTA), `-4 deg` SVG-grain cobalt rubber stamp (`220 ms`), stapled pet photo (`-0.8 deg`), pink carbon receipt (web + Canvas PNG, larger amber warning bar, Web Share API), yellow carbon rescuer forms with custom upload dropzone + live slip preview, `PhotoCompare` (side-by-side + slider toggle), collapsible `Technical details`, `"Moderator view (demo)"` with 2-tap close confirmation, human-readable timeline sentences, separate rescuer section, collapsed-by-default Judge Tour bar, and desktop `>= 1024 px` 2-column sticky photo + slip layout.
- **Verified checks:**
  - `tsc --noEmit`: exit `0`.
  - `vitest run`: **5/5 files, 19/19 tests passed**.
  - Live Cloudflare verification (`https://vetslip-ai-fur-good.vetslip.workers.dev`):
    - **`390×844` mobile:** entire first slip visible above fold (`y=299..725`), 0 horizontal overflow (EN & BM), both `.woff2` fonts HTTP `200`, `0` console errors, `0` failed HTTP requests, slider + technical details + pink receipt PNG verified.
    - **`1280×800` desktop:** 2-column sticky photo left + white slip right confirmed with 2 cobalt stamps and human timeline.
  - Updated `docs/design_plan.md` synced to final palette/tokens.

## Phase 8 Completed and Verified (2026-12-31)

- **v3 "Modern Editorial Vet Clinic" UI Polish:**
  - Refined palette (`#F3F5F2` canvas, `#123731` deep forest header, `#FFFFFF` clinic slips, `#11221E` ink, `#526660` secondary, `#DCE3DE` hairlines, `#1A4FD6` cobalt, `#0D7A6D` emerald teal, `#FDF1F3` blush-rose donor receipt, `#FCF8E8` warm parchment rescuer forms, `#FFF6DE`/`#D97706`/`#78350F` amber review notices). Zero gradients, zero neon, zero glassmorphism, zero emojis, zero decorative paw icons.
  - Added bespoke `1.75 px` rounded-cap SVG icon suite in `src/web/icons.tsx` (`BillCategoryIcon`, `DuitNowQrIcon`, `FpxBankIcon`, `ShieldCheckIcon`, `CompassIcon`, `ReceiptDocIcon`, `CameraFrameIcon`, `HeaderClinicBadge`, `EmptyReviewIllustration`) and circular slider handle in `PhotoCompare`.
  - Lazy-loaded secondary views (`CreateAppealView`, `ProofUpdateView`, `ReviewQueueView`) and `receiptCard.ts` to cut initial donor transfer to **`55.22 KB`** (`0.39` HTML + `4.42` CSS + `19.25` JS + `31.16` fonts; `4.78 KB` under the `60 KB` target; `0 bytes` ML on donor view).
  - Synced `src/web/receiptCard.ts` 720×940 Canvas PNG card to the blush-rose + deep forest header + high-contrast amber warning bar palette.
  - Fixed 1 real CSS specificity bug found during live visual inspection: `.field label { display: block; }` had overridden `.upload-zone` and `.radio-row` flex layouts; tightened to `.field label.upload-zone` and `.field label.radio-row` and re-deployed (Version `e25a5cef-3e98-4943-b3a5-5245cd5fee4d`).
- **Verified checks:**
  - `npm run typecheck` (`tsc --noEmit`): exit `0`.
  - `npm test` (`vitest run`): **5/5 files, 19/19 tests passed**.
  - Live Cloudflare verification (`https://vetslip-ai-fur-good.vetslip.workers.dev`):
    - **`390×844` mobile:** `0` console errors, `0` failed requests (`50` checked), `0` horizontal overflow in EN & BM, first slip visible above fold with collapsed Tour bar, upload dropzone vertically centered, payment modal radio icons aligned horizontally, blush-rose PNG receipt, slider handle + technical details, empty review clipboard illustration, human-readable timeline sentences.
    - **`1280×800` desktop:** 2-column sticky photo card (left) + white clinic slip (right) confirmed.
    - **`Reset demo`:** verified cleanly restoring seeded 3-appeal state (`Mochi`, `Kopi`, `Oyen` at `RM 25 / RM 220`, `0` open review flags).
  - Updated `docs/design_plan.md` synced to v3 tokens, icons, and lazy-split donor transfer sizes.

## Phase 9 Completed and Verified (2026-12-31)

- **Tailwind CSS v4 Migration & Modern Elevation Upgrade:**
  - Installed `tailwindcss` and `@tailwindcss/vite` (MIT license) in `package.json` and registered `tailwindcss()` in `vite.config.ts`.
  - Refactored `src/web/styles.css` to `@import "tailwindcss";` + `@theme` tokens (`#F4F6F3` canvas, `#0F352E` sticky forest header, `#1D4ED8` cobalt, `#0D7A6D` emerald teal, `#FFF1F2` blush-rose receipt, `#FEFCE8` parchment rescuer surfaces, `#FFFBEB`/`#D97706` amber alerts) while keeping signature custom primitives (`.slip-shadow`, `-3 deg` SVG-grain stamp, `240 ms` receipt print-out, dotted leaders, `prefers-reduced-motion`).
  - Added navigation & action icons in `src/web/icons.tsx`: `BillsNavIcon`, `PlusBillNavIcon`, `ShieldQueueNavIcon`, `ResetIcon`, `MapPinIcon`, `DownloadIcon`, `CheckCircleIcon`, `ArrowRightIcon`.
  - Added layered paper shadows, elevated `Remaining RM` summary box, sticky header, subtle desktop hover lift, and responsive mobile nav sizing (`text-xs sm:text-sm` so `New appeal` never truncates at 390 px).
- **Verified checks:**
  - `npm run typecheck`: exit `0`; `npm test`: **5/5 files, 19/19 tests passed**.
  - Initial donor transfer: `0.38 KB` HTML + `6.80 KB` Tailwind CSS + `20.87 KB` entry JS + `31.16 KB` self-hosted fonts = **`59.21 KB`** (`<= 60 KB` target; `0 bytes` ML on donor view).
  - Live Cloudflare verification (`https://vetslip-ai-fur-good.vetslip.workers.dev`): `0` console errors, `0` failed requests (`39` checked), `0` horizontal overflow at `390×844` (EN & BM), desktop `1280×800` 2-column sticky layout verified, `Reset demo` verified cleanly.

## Phase 10 Completed and Verified (2027-01-01)

- **Live In-Browser Stage 2 ONNX Runtime Web (`onnxruntime-web/wasm`, MIT):**
  - Added canonical ImageNet NCHW preprocessing (`src/shared/imagenetPreprocess.ts`) and wired lazy `onnxruntime-web/wasm` inference on `/models/vetslip_embedder_fp16.onnx` (`2.15 MB`) inside `src/web/imagePipeline.ts` with single-threaded self-hosted `/ort/ort-wasm-simd-threaded.wasm` and graceful fallback to Stage 1 hashes.
  - Computed real 128-d FP16 embeddings for the 3 CC0 seeded demo pets (`ml/demo_seed_embeddings.json`, zero competition data) and seeded them into `image_fingerprints.embedding_int8_b64` in both `src/worker/index.ts` and `src/server/seedDemo.ts`.
  - Added `tests/modelParity.test.ts` verifying canonical ImageNet NCHW normalization, L2 normalization, and Stage 2 `embedding_cosine` fallback catch when Stage 1 hashes miss.
  - Synced `docs/writeup.md` donor transfer figure to `28.08 KB gzipped` HTML/CSS/JS (`59.24 KB` total with self-hosted fonts).
- **Verified checks:**
  - `npm run typecheck`: exit `0`; `npm test`: **6/6 files, 22/22 tests passed**.
  - Live Cloudflare verification (`https://vetslip-ai-fur-good.vetslip.workers.dev`, Version `aa0f6a33-c7b5-4339-9411-f0cb78cf0b13`):
    - Donor Home (`390×844`): **`0`** `.onnx`/`.wasm` network requests (`59.24 KB` initial transfer), `New appeal` nav button fits cleanly with zero truncation, `0` console errors.
    - Rescuer upload (`ginger_cat_1_flipped.jpg`): `GET /ort/ort-wasm-simd-threaded.wasm` (`200`) + `GET /models/vetslip_embedder_fp16.onnx` (`200`), computed live browser **`cosine=0.87`** against `VS-2026-0104`, `0` console errors, `0` failed requests.

## Phase 11 Completed and Verified (2027-01-01)

- **Warm Modern Pet-Care Clinic Refresh:**
  - Replaced stiff generic blue with **Botanical Pine Teal `#134E4A`** header + **Warm Sunset Coral `#C8461B`** primary actions/stamps + **Warm Sage Mist `#F7F8F4`** canvas + **Warm Peach `#FFF3EE`** donor copy (web + PNG) + **Soft Honey `#FEF9E7`** rescuer forms.
  - Added bespoke lightweight flat-vector pet art (`VetSlipLogoMark`, `PetCareHeroArt`, `ThankYouPetBadge`, sleeping-cat `EmptyReviewIllustration`) and split rescuer/moderator icons into lazy `src/web/rescuerIcons.tsx` (`0.69 KB` gzip) to keep initial donor transfer at **`59.65 KB`** (`<= 60 KB`, `0 bytes` ML on donor view).
  - Added purposeful CSS micro-animations (`ink-stamp` bouncy thump, `gentle-bob` hero float, and real `scan-beam` active only during live ONNX inference, all respecting `prefers-reduced-motion`).
  - Live Cloudflare verification (`Version d5becb94-6319-47e3-973e-a1e98a658cbc`): `0` console errors, `0` failed requests (`32` checked), `0` horizontal overflow at `390×844`, `1280×800` desktop 2-column verified, `Reset demo` verified cleanly.

## Remaining User-Owned Actions

1. Verify live link once on a real phone and in an incognito window.
2. Optional: run 3–5 friend usability sessions (`docs/usability_testing.md`) and note any real changes in `docs/writeup.md`.
3. Record ≤2:45 YouTube walkthrough (`docs/video_script.md`) in your own voice, take cover image + mobile screenshots.
4. Submit Kaggle Writeup (**Submitted** state, not Draft) attaching `https://www.kaggle.com/code/defrizal/vetslip-visual-trust-ml-pipeline`, GitHub repo, live demo URL, and YouTube URL before **25 Feb 2027**.
