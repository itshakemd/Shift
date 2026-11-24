import pandocWasmUrl from "pandoc-wasm/wasm?url";
import DocumentWorker from "../workers/document.worker?worker";
import type { ConversionProgress, ConversionResult } from "./types";
import { runWasmWorker } from "./worker-client";

export function convertDocument(
  file: File,
  targetFormat: string,
  onProgress?: (p: ConversionProgress) => void,
): Promise<ConversionResult> {
  return runWasmWorker(
    {
      label: "Pandoc",
      createWorker: () => new DocumentWorker(),
      wasmUrl: pandocWasmUrl,
    },
    file,
    targetFormat,
    onProgress,
  );
}
