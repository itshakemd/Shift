import magickWasmUrl from "@imagemagick/magick-wasm/magick.wasm?url";
import ImageWorker from "../workers/image.worker?worker";
import type { ConversionProgress, ConversionResult } from "./types";
import { runWasmWorker } from "./worker-client";

export function convertImage(
  file: File,
  targetFormat: string,
  onProgress?: (p: ConversionProgress) => void,
): Promise<ConversionResult> {
  return runWasmWorker(
    {
      label: "ImageMagick",
      createWorker: () => new ImageWorker(),
      wasmUrl: magickWasmUrl,
    },
    file,
    targetFormat,
    onProgress,
  );
}
