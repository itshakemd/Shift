import MidiWorker from "../workers/midi.worker?worker";
import type { ConversionProgress, ConversionResult } from "./types";
import { runWasmWorker } from "./worker-client";

export function convertMidiOrSoundFont(
  file: File,
  targetFormat: string,
  onProgress?: (p: ConversionProgress) => void,
): Promise<ConversionResult> {
  return runWasmWorker(
    {
      label: "SpessaSynth",
      createWorker: () => new MidiWorker(),
    },
    file,
    targetFormat,
    onProgress,
  );
}
