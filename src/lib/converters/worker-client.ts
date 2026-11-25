import type { ConversionProgress, ConversionResult } from "./types";
import { normalizeExt } from "./types";

export interface WorkerResponseBase {
  id: string;
  type: string;
  error?: string;
}

export interface FinishedWorkerResponse extends WorkerResponseBase {
  type: "finished";
  output: Uint8Array;
  zip?: boolean;
}

const wasmCache = new Map<string, Promise<ArrayBuffer>>();

export function fetchCachedWasm(url: string, label: string): Promise<ArrayBuffer> {
  let pending = wasmCache.get(url);
  if (!pending) {
    pending = fetch(url).then((res) => {
      if (!res.ok) {
        wasmCache.delete(url);
        throw new Error(`Failed to fetch ${label} WASM: ${res.statusText}`);
      }
      return res.arrayBuffer();
    });
    wasmCache.set(url, pending);
  }
  return pending;
}

export function waitForWorkerMessage<TRes extends WorkerResponseBase>(
  worker: Worker,
  id: string,
  expectedType?: TRes["type"],
): Promise<TRes> {
  return new Promise((resolve) => {
    worker.addEventListener("message", (e: MessageEvent<TRes>) => {
      const data = e.data;
      if (data.id !== id) return;
      if (!expectedType || data.type === expectedType) {
        resolve(data);
      }
    });
  });
}

export interface WasmWorkerConfig {
  label: string;
  createWorker: () => Worker;
  wasmUrl?: string;
}

export async function runWasmWorker(
  config: WasmWorkerConfig,
  file: File,
  targetFormat: string,
  onProgress?: (p: ConversionProgress) => void,
): Promise<ConversionResult> {
  const from = normalizeExt(file.name);
  const to = normalizeExt(targetFormat);
  const id = crypto.randomUUID();
  const worker = config.createWorker();

  if (config.wasmUrl) {
    onProgress?.({
      phase: "loading",
      progress: 15,
      message: `Loading ${config.label} WASM...`,
    });
    const wasm = await fetchCachedWasm(config.wasmUrl, config.label);
    worker.postMessage({ id, type: "load", wasm });
    await waitForWorkerMessage(worker, id, "loaded");
  }

  onProgress?.({
    phase: "converting",
    progress: 50,
    message: `Converting ${from.toUpperCase()} to ${to.toUpperCase()}...`,
  });

  worker.postMessage({ id, type: "convert", file, from, to });
  const res = await waitForWorkerMessage<FinishedWorkerResponse>(
    worker,
    id,
    "finished",
  );

  return {
    data: res.output,
    extension: res.zip ? "zip" : to,
    isZip: res.zip,
  };
}
