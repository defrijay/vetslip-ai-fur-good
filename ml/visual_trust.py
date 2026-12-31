"""Shared visual-trust hashing, embedding, and ONNX export module for VetSlip.

Design goal: bit-identical Stage 1 perceptual hashes between Python and
TypeScript (`src/shared/imageHash.ts`). Every step uses integer/float64
canonical math with no library-specific interpolation ambiguity:
- Box-area downsampling over RGB uint8 arrays.
- Luma: floor(0.299 * R + 0.587 * G + 0.114 * B + 0.5).
- dHash (64-bit): 9x8 luma, bit = 1 iff gray[y, x+1] > gray[y, x].
- Center dHash (64-bit): central 70% crop (floor margins) -> dHash.
- pHash (64-bit): 32x32 luma -> separable orthonormal 2D DCT-II ->
  top-left 8x8 -> bit = 1 iff coef > median(63 AC coefs excluding DC[0,0]).

Stage 2 vision backbone: torchvision `mobilenet_v3_small` with IMAGENET1K_V1
weights (BSD-3-Clause, commercial use permitted).
"""

from __future__ import annotations

import hashlib
import math
from pathlib import Path
from typing import Tuple

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from torchvision.models import MobileNet_V3_Small_Weights, mobilenet_v3_small

IMAGENET_MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
IMAGENET_STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)


def sha256_bytes(raw: bytes) -> str:
    return hashlib.sha256(raw).hexdigest()


def _box_weights_1d(src_len: int, dst_len: int) -> list[list[Tuple[int, float]]]:
    """Precompute exact box-area overlap weights mapping src_len -> dst_len."""
    scale = src_len / dst_len
    mapping: list[list[Tuple[int, float]]] = []
    for d in range(dst_len):
        start = d * scale
        end = (d + 1) * scale
        i0 = int(math.floor(start))
        i1 = int(math.ceil(end))
        items: list[Tuple[int, float]] = []
        total = 0.0
        for i in range(i0, min(i1, src_len)):
            overlap = min(end, i + 1) - max(start, i)
            if overlap > 0.0:
                items.append((i, overlap))
                total += overlap
        mapping.append([(i, w / total) for i, w in items])
    return mapping


def box_downsample_rgb(rgb: np.ndarray, out_w: int, out_h: int) -> np.ndarray:
    """Canonical box-area RGB downsampler returning uint8 array (out_h, out_w, 3)."""
    if rgb.ndim != 3 or rgb.shape[2] != 3:
        raise ValueError(f"Expected HxWx3 RGB array, got shape {rgb.shape}")
    h, w, _ = rgb.shape
    src = rgb.astype(np.float64)

    wx = _box_weights_1d(w, out_w)
    tmp = np.zeros((h, out_w, 3), dtype=np.float64)
    for dx, weights in enumerate(wx):
        for sx, wt in weights:
            tmp[:, dx, :] += src[:, sx, :] * wt

    wy = _box_weights_1d(h, out_h)
    out = np.zeros((out_h, out_w, 3), dtype=np.float64)
    for dy, weights in enumerate(wy):
        for sy, wt in weights:
            out[dy, :, :] += tmp[sy, :, :] * wt

    return np.clip(np.floor(out + 0.5), 0, 255).astype(np.uint8)


def rgb_to_luma(rgb: np.ndarray) -> np.ndarray:
    r = rgb[:, :, 0].astype(np.float64)
    g = rgb[:, :, 1].astype(np.float64)
    b = rgb[:, :, 2].astype(np.float64)
    return np.floor(0.299 * r + 0.587 * g + 0.114 * b + 0.5)


def bits_to_hex64(bits: list[int]) -> str:
    if len(bits) != 64:
        raise ValueError(f"Expected 64 bits, got {len(bits)}")
    val = 0
    for b in bits:
        val = (val << 1) | (1 if b else 0)
    return f"{val:016x}"


def dhash_64_from_rgb(rgb: np.ndarray) -> str:
    small = box_downsample_rgb(rgb, 9, 8)
    gray = rgb_to_luma(small)
    bits: list[int] = []
    for y in range(8):
        for x in range(8):
            bits.append(1 if gray[y, x + 1] > gray[y, x] else 0)
    return bits_to_hex64(bits)


def center_crop_rgb(rgb: np.ndarray, frac: float = 0.70) -> np.ndarray:
    h, w, _ = rgb.shape
    cw = max(1, int(math.floor(w * frac)))
    ch = max(1, int(math.floor(h * frac)))
    x0 = (w - cw) // 2
    y0 = (h - ch) // 2
    return rgb[y0 : y0 + ch, x0 : x0 + cw, :]


def dhash_center_64_from_rgb(rgb: np.ndarray, frac: float = 0.70) -> str:
    return dhash_64_from_rgb(center_crop_rgb(rgb, frac=frac))


def _dct_matrix(n: int = 32) -> np.ndarray:
    mat = np.zeros((n, n), dtype=np.float64)
    factor = math.pi / n
    for k in range(n):
        alpha = math.sqrt(1.0 / n) if k == 0 else math.sqrt(2.0 / n)
        for i in range(n):
            mat[k, i] = alpha * math.cos((i + 0.5) * k * factor)
    return mat


_DCT_32 = _dct_matrix(32)


def phash_64_from_rgb(rgb: np.ndarray) -> str:
    small = box_downsample_rgb(rgb, 32, 32)
    gray = rgb_to_luma(small)
    dct = _DCT_32 @ gray @ _DCT_32.T
    low = dct[:8, :8].reshape(-1)
    ac = low[1:]  # 63 AC coefficients excluding DC (0, 0)
    med = float(np.median(ac))
    bits = [1 if float(v) > med else 0 for v in low]
    return bits_to_hex64(bits)


def hamming_hex(a: str, b: str) -> int:
    if len(a) != len(b):
        raise ValueError("Hex hashes must have equal length")
    x = int(a, 16) ^ int(b, 16)
    return x.bit_count()


def preprocess_for_mobilenet(rgb: np.ndarray, size: int = 224) -> np.ndarray:
    """Return float32 NCHW tensor (1, 3, size, size) normalized for ImageNet."""
    small = box_downsample_rgb(rgb, size, size).astype(np.float32) / 255.0
    norm = (small - IMAGENET_MEAN) / IMAGENET_STD
    return np.transpose(norm, (2, 0, 1))[None, :, :, :].astype(np.float32)


class VetSlipEmbedder(nn.Module):
    """Commercial-clean MobileNetV3-Small embedder (BSD-3-Clause backbone).

    When `proj_dim` is None, outputs L2-normalized 576-d backbone features.
    When `proj_dim` is set (e.g. 128), appends a compact metric-learning head.
    """

    def __init__(self, pretrained: bool = True, proj_dim: int | None = None):
        super().__init__()
        weights = MobileNet_V3_Small_Weights.IMAGENET1K_V1 if pretrained else None
        backbone = mobilenet_v3_small(weights=weights)
        self.features = backbone.features
        self.avgpool = backbone.avgpool
        self.proj: nn.Module
        if proj_dim is not None:
            self.proj = nn.Sequential(
                nn.Linear(576, 256),
                nn.BatchNorm1d(256),
                nn.Hardswish(),
                nn.Dropout(p=0.1),
                nn.Linear(256, proj_dim),
            )
        else:
            self.proj = nn.Identity()

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        x = self.features(x)
        x = self.avgpool(x)
        x = torch.flatten(x, 1)
        x = self.proj(x)
        return F.normalize(x, p=2, dim=1)


def export_onnx_pair(
    model: nn.Module,
    fp32_path: Path,
    int8_path: Path,
    input_size: int = 224,
) -> tuple[int, int]:
    """Export FP32 ONNX and dynamic-quantized INT8 ONNX, returning byte sizes."""
    from onnxruntime.quantization import QuantType, quantize_dynamic

    model.eval()
    fp32_path.parent.mkdir(parents=True, exist_ok=True)
    dummy = torch.randn(1, 3, input_size, input_size, dtype=torch.float32)

    torch.onnx.export(
        model,
        dummy,
        str(fp32_path),
        input_names=["input"],
        output_names=["embedding"],
        dynamic_axes={"input": {0: "batch"}, "embedding": {0: "batch"}},
        opset_version=17,
        dynamo=False,
    )
    quantize_dynamic(
        model_input=str(fp32_path),
        model_output=str(int8_path),
        weight_type=QuantType.QUInt8,
    )
    return fp32_path.stat().st_size, int8_path.stat().st_size
