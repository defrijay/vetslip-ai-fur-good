/**
 * Copy public CC0 demo assets, FP16 ONNX model, and slim WASM runtime files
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

// Stage slim WASM-only ONNX Runtime files (loaded lazily only on Rescuer upload screens; 0 B on donor view)
const ortSrcDir = resolve(root, "node_modules/onnxruntime-web/dist");
const ortDstDir = resolve(root, "public/ort");
const ortFiles = ["ort-wasm-simd-threaded.wasm", "ort-wasm-simd-threaded.mjs"];
if (existsSync(ortSrcDir)) {
  rmSync(ortDstDir, { recursive: true, force: true });
  mkdirSync(ortDstDir, { recursive: true });
  let copied = 0;
  for (const name of ortFiles) {
    const src = resolve(ortSrcDir, name);
    if (existsSync(src)) {
      cpSync(src, resolve(ortDstDir, name));
      copied++;
    }
  }
  console.log(`Staged ${copied} ONNX Runtime WASM files -> ${ortDstDir}`);
}
