import { convertDocument } from "./document-converter";
import { convertImage } from "./image-converter";
import { convertMedia } from "./media-converter";
import { convertMidiOrSoundFont } from "./midi-converter";
import {
  detectCategory,
  FORMAT_CATEGORIES,
  normalizeExt,
  type ConversionProgress,
  type ConversionResult,
} from "./types";

export * from "./types";

export async function convertFile(
  file: File,
  targetFormat: string,
  onProgress?: (p: ConversionProgress) => void,
): Promise<ConversionResult> {
  const from = normalizeExt(file.name);
  const to = normalizeExt(targetFormat);

  const isPureVideoSource =
    FORMAT_CATEGORIES.video.inputs.includes(from) &&
    !FORMAT_CATEGORIES.image.inputs.includes(from);

  const category = isPureVideoSource
    ? "video"
    : (detectCategory(from) ?? detectCategory(to) ?? "image");

  switch (category) {
    case "image":
      return await convertImage(file, to, onProgress);
    case "video":
    case "audio":
      return await convertMedia(file, to, onProgress);
    case "document":
      return await convertDocument(file, to, onProgress);
    case "midi":
    case "soundfont":
      return await convertMidiOrSoundFont(file, to, onProgress);
  }
}
