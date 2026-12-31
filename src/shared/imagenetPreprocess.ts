/**
 * Canonical 224x224 ImageNet NCHW preprocessing and L2 normalization.
 * Matches ml/build_kaggle_notebook.py `pil_to_tensor` exactly:
 *   arr = (rgb / 255.0 - IMAGENET_MEAN) / IMAGENET_STD, transposed to [1, 3, 224, 224].
 */

export const IMAGENET_MEAN = [0.485, 0.456, 0.406] as const;
export const IMAGENET_STD = [0.229, 0.224, 0.225] as const;

export function rgbToImageNetNchw(rgb: Uint8Array, size = 224): Float32Array {
  const hw = size * size;
  if (rgb.length !== hw * 3) {
    throw new Error(`Expected ${hw * 3} RGB bytes, got ${rgb.length}`);
  }
  const out = new Float32Array(3 * hw);
  const m0 = IMAGENET_MEAN[0];
  const m1 = IMAGENET_MEAN[1];
  const m2 = IMAGENET_MEAN[2];
  const s0 = IMAGENET_STD[0];
  const s1 = IMAGENET_STD[1];
  const s2 = IMAGENET_STD[2];

  for (let i = 0; i < hw; i++) {
    const p = i * 3;
    out[i] = (rgb[p] / 255 - m0) / s0;
    out[hw + i] = (rgb[p + 1] / 255 - m1) / s1;
    out[2 * hw + i] = (rgb[p + 2] / 255 - m2) / s2;
  }
  return out;
}

export function l2Normalize(vec: ArrayLike<number>): number[] {
  let sumSq = 0;
  for (let i = 0; i < vec.length; i++) {
    sumSq += vec[i] * vec[i];
  }
  const norm = Math.sqrt(sumSq);
  const out = new Array<number>(vec.length);
  if (norm > 0) {
    for (let i = 0; i < vec.length; i++) {
      out[i] = Number((vec[i] / norm).toFixed(6));
    }
  } else {
    out.fill(0);
  }
  return out;
}
