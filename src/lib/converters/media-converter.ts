import ffmpegCoreURL from "@ffmpeg/core?url";
import ffmpegWasmURL from "@ffmpeg/core/wasm?url";
import { FFmpeg } from "@ffmpeg/ffmpeg";
import type { ConversionProgress, ConversionResult } from "./types";
import { FORMAT_CATEGORIES, normalizeExt } from "./types";

const coreURL = new URL(ffmpegCoreURL, import.meta.url).href;
const wasmURL = new URL(ffmpegWasmURL, import.meta.url).href;

function getCodecs(ext: string): { video: string; audio: string } {
  switch (ext) {
    case "mp4":
    case "mkv":
    case "mov":
    case "mts":
    case "ts":
    case "m2ts":
    case "flv":
    case "f4v":
    case "m4v":
    case "3gp":
    case "3g2":
    case "nut":
      return { video: "libx264", audio: "aac" };
    case "wmv":
    case "asf":
      return { video: "wmv2", audio: "wmav2" };
    case "webm":
      return { video: "libvpx", audio: "libvorbis" };
    case "ogv":
    case "ogx":
      return { video: "libtheora", audio: "libvorbis" };
    case "avi":
    case "divx":
      return { video: "mpeg4", audio: "libmp3lame" };
    case "mpg":
    case "mpeg":
    case "vob":
      return { video: "mpeg2video", audio: "mp2" };
    case "mxf":
    case "gxf":
      return { video: "mpeg2video", audio: "pcm_s16le" };
    case "h264":
      return { video: "libx264", audio: "none" };
    case "swf":
      return { video: "flv1", audio: "mp3" };
    case "amv":
      return { video: "amv", audio: "adpcm_ima_amv" };
    case "ivf":
      return { video: "libvpx", audio: "none" };
    case "y4m":
      return { video: "libx264", audio: "none" };
    case "gif":
    case "webp":
    case "apng":
    case "avif":
    case "jxl":
      return { video: ext, audio: "none" };

    case "mp3":
      return { video: "none", audio: "libmp3lame" };
    case "flac":
      return { video: "none", audio: "flac" };
    case "wav":
      return { video: "none", audio: "pcm_s16le" };
    case "ogg":
    case "oga":
      return { video: "none", audio: "libvorbis" };
    case "opus":
      return { video: "none", audio: "libopus" };
    case "aac":
    case "m4a":
    case "m4b":
      return { video: "none", audio: "aac" };
    case "alac":
      return { video: "none", audio: "alac" };
    case "wma":
      return { video: "none", audio: "wmav2" };
    case "ac3":
      return { video: "none", audio: "ac3" };
    case "aiff":
    case "aifc":
    case "aif":
      return { video: "none", audio: "pcm_s16be" };
    case "au":
      return { video: "none", audio: "pcm_mulaw" };
    case "voc":
      return { video: "none", audio: "pcm_u8" };
    case "tta":
      return { video: "none", audio: "tta" };
    case "mp2":
      return { video: "none", audio: "mp2" };

    default:
      return { video: "copy", audio: "copy" };
  }
}

export async function convertMedia(
  file: File,
  targetFormat: string,
  onProgress?: (p: ConversionProgress) => void,
): Promise<ConversionResult> {
  const from = normalizeExt(file.name);
  const to = normalizeExt(targetFormat);
  const isAudioTarget = FORMAT_CATEGORIES.audio.targets.includes(to);
  const codecs = getCodecs(to);

  const ffmpeg = new FFmpeg();
  const logs: string[] = [];

  ffmpeg.on("log", ({ message }) => {
    logs.push(message);
  });

  ffmpeg.on("progress", ({ progress }) => {
    const pct = Math.max(15, Math.min(95, Math.round(15 + progress * 80)));
    onProgress?.({
      phase: "converting",
      progress: pct,
      message: `Converting ${from.toUpperCase()} to ${to.toUpperCase()}... ${Math.round(progress * 100)}%`,
    });
  });

  onProgress?.({
    phase: "loading",
    progress: 10,
    message: "Loading FFmpeg WASM...",
  });

  await ffmpeg.load({ coreURL, wasmURL });

  const inputName = `input.${from}`;
  const outputName = `output.${to}`;

  try {
    const inputData = new Uint8Array(await file.arrayBuffer());
    await ffmpeg.writeFile(inputName, inputData);

    onProgress?.({
      phase: "converting",
      progress: 15,
      message: `Converting ${from.toUpperCase()} to ${to.toUpperCase()}...`,
    });

    const args: string[] = ["-i", inputName];

    if (isAudioTarget) {
      args.push("-vn");
      if (codecs.audio !== "copy") {
        args.push("-c:a", codecs.audio);
      }
      if (to === "mp3") {
        args.push("-b:a", "192k");
      } else if (to === "aac" || to === "m4a") {
        args.push("-b:a", "192k");
      }
    } else {
      if (codecs.video !== "copy" && codecs.video !== "none") {
        args.push("-c:v", codecs.video);
        if (codecs.video === "libx264") {
          args.push("-preset", "veryfast", "-crf", "23", "-pix_fmt", "yuv420p");
        } else if (codecs.video === "libvpx") {
          args.push("-b:v", "1M");
        }
      }
      if (codecs.audio !== "copy" && codecs.audio !== "none") {
        args.push("-c:a", codecs.audio);
      }
      if (to === "mp4" || to === "mov") {
        args.push("-movflags", "+faststart");
      }
    }

    args.push("-y", outputName);

    const exitCode = await ffmpeg.exec(args);
    if (exitCode !== 0) {
      const tail = logs.slice(-8).join("\n");
      throw new Error(`FFmpeg failed (exit ${exitCode}):\n${tail}`);
    }

    const outData = await ffmpeg.readFile(outputName);
    if (!(outData instanceof Uint8Array)) {
      throw new Error("FFmpeg returned unexpected text output");
    }

    return {
      data: outData,
      extension: to,
    };
  } finally {
    try {
      await ffmpeg.deleteFile(inputName);
    } catch {
    }
    try {
      await ffmpeg.deleteFile(outputName);
    } catch {
    }
    ffmpeg.terminate();
  }
}
