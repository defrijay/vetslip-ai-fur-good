/**
 * Copy public CC0 demo assets (and optional FP16 ONNX model once exported from Kaggle)
 * into public/ prior to Cloudflare Workers static-assets production build.
 */

import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const demoSrc = resolve(root, "assets/demo");
const demoDst = resolve(root, "public/demo-assets");

rmSync(demoDst, { recursive: true, force: true });
mkdirSync(demoDst, { recursive: true });
cpSync(demoSrc, demoDst, { recursive: true });
console.log(`Staged CC0 demo assets -> ${demoDst}`);

const modelSrc = resolve(root, "ml/kaggle_output/vetslip_embedder_fp16.onnx");
const modelDstDir = resolve(root, "public/models");
if (existsSync(modelSrc)) {
  rmSync(modelDstDir, { recursive: true, force: true });
  mkdirSync(modelDstDir, { recursive: true });
  cpSync(modelSrc, resolve(modelDstDir, "vetslip_embedder_fp16.onnx"));
  console.log(`Staged FP16 ONNX embedder -> ${modelDstDir}/vetslip_embedder_fp16.onnx`);
} else {
  console.log("No Kaggle FP16 ONNX model found yet; Stage 1 browser hash pipeline remains active.");
}
