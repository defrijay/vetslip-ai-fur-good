# VetSlip

Itemised veterinary bills donors can check and cover line by line. Built for the **PetFinder.my - AI Fur Good** hackathon.

**Prototype notice:** All payments, clinic receipts, and sample appeals in this demo are simulated. This is a contest entry and not an official PetFinder.my service.

- Live demo: `https://vetslip-ai-fur-good.vetslip.workers.dev`
- Kaggle Notebook: `https://www.kaggle.com/code/defrizal/vetslip-visual-trust-ml-pipeline`
- Source repository: `https://github.com/defrijay/vetslip-ai-fur-good`

## What It Solves

In January 2024, scammers cloned genuine animal welfare appeals in Malaysia and caused legitimate shelter bank accounts to be frozen. Rescuers need a fast mobile flow to ask for treatment funds, and cautious donors arriving from WhatsApp need to see exactly what they are paying for and whether an uploaded photo already appeared in an earlier appeal.

VetSlip gives a pet page:
1. An itemised bill (deworming, vaccine, neutering, boarding) in integer RM `sen`.
2. On-device image reuse screening (EXIF GPS stripped locally before checks run).
3. One-tap line coverage with atomic double-funding protection (`HTTP 409 Conflict` if two donors race on the same line).
4. A downloadable stamped PNG receipt card ready for WhatsApp.
5. Proof updates linking a clinic receipt and an after-care photo back to the same bill.

Passing the index check only means no close copy was found in the current VetSlip index. It does not prove an appeal is genuine, so passing items are never labelled "Verified".

## Quickstart (Fresh Clone)

Requirements: Node 22+ and npm. Python 3.10+ is only needed for ML scripts.

```bash
npm install
npm run typecheck
npm test
npm run build
npm run api
```

Open `http://127.0.0.1:8787` and try the 90-second **Judge tour** panel (4 steps + Reset demo).

## Repository Layout

- `src/shared/` — currency (`sen`), lifecycle state machine, canonical Stage 1 perceptual hashes (`SHA-256`, `dHash`, center `dHash`, `pHash`), and visual index matcher.
- `src/server/` — local Node 22 `node:sqlite` ledger, CC0 demo seed, and HTTP API server (`npm run api`).
- `src/worker/` — Cloudflare Workers + D1 production API sharing `src/shared/` directly.
- `src/web/` — Preact + Vite mobile-first UI (EN/BM toggle, lazy-loaded `imagePipeline` chunk, Canvas PNG receipt card). Initial donor load is **23.01 KB gzipped** (`0 bytes` of hashing/ML code loaded on donor view).
- `ml/` — shared Python hashing/ONNX module, demo CC0 fetcher, synthetic Malaysian clinic receipt generator, metadata inspector, and reproducible Kaggle GPU notebook (`ml/kaggle_notebook/vetslip-visual-trust-ml.ipynb`).
- `assets/demo/` — verified CC0 1.0 Wikimedia Commons pet photos (`ATTRIBUTION.md`) and fictional demo receipts. No competition images are stored here.
- `docs/` — design plan, architecture/safety spec, Cloudflare deployment guide, usability kit, Writeup draft, and video script.
- `migrations/0001_init.sql` — Cloudflare D1 SQLite schema.
- `tests/` — Vitest suites covering money arithmetic, lifecycle guards, atomic ledger race protection, HTTP API integration, and exact 0-bit Python-to-TypeScript hash parity.

## Machine Learning Reproducibility

- Public Kaggle Notebook: `https://www.kaggle.com/code/defrizal/vetslip-visual-trust-ml-pipeline`
- Local generator: `ml/build_kaggle_notebook.py`
- Backbone: `torchvision.models.mobilenet_v3_small` (`IMAGENET1K_V1`, BSD-3-Clause; commercial use permitted).
- Evaluation splits strictly by `RescuerID` (zero `PetID` and zero `RescuerID` overlap).

## Deployment

See [docs/deployment.md](docs/deployment.md) for free-tier Cloudflare Workers + Static Assets + D1 deployment.

## License

MIT for source code and trained weights; CC BY 4.0 for written documentation. See [LICENSE](LICENSE).
