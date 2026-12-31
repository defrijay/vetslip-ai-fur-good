"""Smoke-test Stage 1 hashes + Stage 2 MobileNetV3-Small ONNX on public CC0 demo assets.

Produces:
- ml/cache/baseline_mobilenetv3_fp32.onnx (gitignored)
- ml/cache/baseline_mobilenetv3_int8.onnx (gitignored)
- ml/demo_parity_vectors.json (tracked tiny RGB arrays + exact Python hashes for TS parity tests)
"""

from __future__ import annotations

import json
import time
from pathlib import Path

import numpy as np
import onnxruntime as ort
import torch
from PIL import Image, ImageOps

from visual_trust import (
    VetSlipEmbedder,
    box_downsample_rgb,
    dhash_64_from_rgb,
    dhash_center_64_from_rgb,
    export_onnx_pair,
    hamming_hex,
    phash_64_from_rgb,
    preprocess_for_mobilenet,
    sha256_bytes,
)

ROOT = Path(__file__).resolve().parent.parent
DEMO_DIR = ROOT / "assets" / "demo"
CACHE_DIR = ROOT / "ml" / "cache"
PARITY_OUT = ROOT / "ml" / "demo_parity_vectors.json"


def load_rgb(path: Path) -> np.ndarray:
    im = ImageOps.exif_transpose(Image.open(path)).convert("RGB")
    return np.asarray(im, dtype=np.uint8)


def cosine(a: np.ndarray, b: np.ndarray) -> float:
    denom = float(np.linalg.norm(a) * np.linalg.norm(b))
    return float(np.dot(a, b) / denom) if denom > 0 else 0.0


def main() -> None:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    files = sorted(DEMO_DIR.rglob("*.jpg"))
    print(f"Found {len(files)} demo JPEGs in {DEMO_DIR}")

    print("Loading MobileNetV3-Small (IMAGENET1K_V1, BSD-3-Clause)...")
    model = VetSlipEmbedder(pretrained=True, proj_dim=None).eval()

    fp32_path = CACHE_DIR / "baseline_mobilenetv3_fp32.onnx"
    int8_path = CACHE_DIR / "baseline_mobilenetv3_int8.onnx"
    fp32_bytes, int8_bytes = export_onnx_pair(model, fp32_path, int8_path)
    print(f"Exported ONNX: FP32={fp32_bytes/1024/1024:.2f} MB | INT8={int8_bytes/1024/1024:.2f} MB")

    sess_fp32 = ort.InferenceSession(str(fp32_path), providers=["CPUExecutionProvider"])
    sess_int8 = ort.InferenceSession(str(int8_path), providers=["CPUExecutionProvider"])

    records: dict[str, dict] = {}
    pt_vs_fp32_max = 0.0
    fp32_vs_int8_max = 0.0
    int8_latencies_ms: list[float] = []

    with torch.no_grad():
        for path in files:
            rel = path.relative_to(DEMO_DIR).as_posix()
            raw = path.read_bytes()
            rgb = load_rgb(path)
            inp = preprocess_for_mobilenet(rgb, 224)

            pt_emb = model(torch.from_numpy(inp)).numpy()[0]
            fp32_emb = sess_fp32.run(None, {"input": inp})[0][0]

            t0 = time.perf_counter()
            int8_emb = sess_int8.run(None, {"input": inp})[0][0]
            int8_latencies_ms.append((time.perf_counter() - t0) * 1000.0)

            pt_vs_fp32_max = max(pt_vs_fp32_max, float(np.max(np.abs(pt_emb - fp32_emb))))
            fp32_vs_int8_max = max(fp32_vs_int8_max, float(1.0 - cosine(fp32_emb, int8_emb)))

            records[rel] = {
                "sha256": sha256_bytes(raw),
                "dhash_full": dhash_64_from_rgb(rgb),
                "dhash_center": dhash_center_64_from_rgb(rgb),
                "phash": phash_64_from_rgb(rgb),
                "emb_int8": int8_emb,
                "emb_fp32": fp32_emb,
                "rgb": rgb,
            }

    print(
        f"Parity: max |PyTorch - ORT_FP32| = {pt_vs_fp32_max:.2e} | "
        f"max (1 - cos(FP32, INT8)) = {fp32_vs_int8_max:.4f}"
    )
    print(f"CPU INT8 latency: median={np.median(int8_latencies_ms):.1f} ms, p95={np.percentile(int8_latencies_ms, 95):.1f} ms")

    pairs = [
        ("Altered copy (cat)", "pets/ginger_cat_1.jpg", "pets/ginger_cat_1_whatsapp_crop.jpg"),
        ("Same cat, new angle", "pets/ginger_cat_1.jpg", "pets/ginger_cat_2.jpg"),
        ("Same dog, night/day", "pets/stray_dog_1.jpg", "pets/stray_dog_2.jpg"),
        ("Diff species (cat vs dog)", "pets/ginger_cat_1.jpg", "pets/stray_dog_1.jpg"),
        ("Altered receipt", "receipts/receipt_01_sentosa.jpg", "receipts/receipt_01_edited_crop.jpg"),
        ("Different clinic receipt", "receipts/receipt_01_sentosa.jpg", "receipts/receipt_02_jaya.jpg"),
    ]
    print("\nPairwise distances & similarities (baseline pretrained MobileNetV3-Small INT8):")
    print(f"{'Pair':28s} {'dHash':>6s} {'cHash':>6s} {'pHash':>6s} {'cosFP32':>8s} {'cosINT8':>8s}")
    for label, a, b in pairs:
        ra, rb = records[a], records[b]
        dh = hamming_hex(ra["dhash_full"], rb["dhash_full"])
        ch = hamming_hex(ra["dhash_center"], rb["dhash_center"])
        ph = hamming_hex(ra["phash"], rb["phash"])
        cf = cosine(ra["emb_fp32"], rb["emb_fp32"])
        ci = cosine(ra["emb_int8"], rb["emb_int8"])
        print(f"{label:28s} {dh:6d} {ch:6d} {ph:6d} {cf:8.4f} {ci:8.4f}")

    # Emit compact 64x64 RGB parity fixtures so TS tests run fast and prove 0-bit hash parity
    subset = [
        "pets/ginger_cat_1.jpg",
        "pets/ginger_cat_1_whatsapp_crop.jpg",
        "pets/ginger_cat_2.jpg",
        "pets/stray_dog_1.jpg",
        "receipts/receipt_01_sentosa.jpg",
        "receipts/receipt_01_edited_crop.jpg",
    ]
    parity_items = []
    for rel in subset:
        rec = records[rel]
        small64 = box_downsample_rgb(rec["rgb"], 64, 64)
        parity_items.append(
            {
                "id": rel,
                "width": 64,
                "height": 64,
                "rgb_flat": small64.reshape(-1).tolist(),
                "expected_dhash_full": dhash_64_from_rgb(small64),
                "expected_dhash_center": dhash_center_64_from_rgb(small64),
                "expected_phash": phash_64_from_rgb(small64),
                "expected_raw_sha256": rec["sha256"],
            }
        )
    PARITY_OUT.write_text(
        json.dumps(
            {
                "generator": "ml/verify_demo_visual_trust.py",
                "hash_spec": "canonical-box-rgb-luma-dct2-v1",
                "backbone": "torchvision.models.mobilenet_v3_small (IMAGENET1K_V1, BSD-3-Clause)",
                "onnx_fp32_bytes": fp32_bytes,
                "onnx_int8_bytes": int8_bytes,
                "pt_vs_ort_fp32_max_abs": float(pt_vs_fp32_max),
                "fp32_vs_int8_max_cos_drop": float(fp32_vs_int8_max),
                "items": parity_items,
            },
            indent=2,
        ),
        encoding="utf-8",
    )
    print(f"\nWrote parity fixtures ({len(parity_items)} items) to {PARITY_OUT}")


if __name__ == "__main__":
    main()
