import ffmpegWasmURL from "@ffmpeg/core/wasm?url";
import ffmpegCoreURL from "@ffmpeg/core?url";
import { FFmpeg } from "@ffmpeg/ffmpeg";
import { downloadZip } from "client-zip";
import {
  audioToWav,
  BasicInstrument,
  BasicMIDI,
  BasicPreset,
  BasicSample,
  BasicSoundBank,
  SoundBankLoader,
  SpessaLog,
  SpessaSynthProcessor,
  SpessaSynthSequencer,
} from "spessasynth_core";

SpessaLog.setLogLevel(false, false, false);

export type SpessaSynthWorkerRequest = {
  id: string;
  type: "convert";
  file: File;
  from: string;
  to: string;
};

export type SpessaSynthWorkerResponse =
  | { id: string; type: "finished"; output: Uint8Array; zip?: boolean }
  | { id: string; type: "error"; error: string };

const coreURL = new URL(ffmpegCoreURL, import.meta.url).href;
const wasmURL = new URL(ffmpegWasmURL, import.meta.url).href;

const isMIDI = (ext: string) =>
  ["mid", "midi", "rmi", "kar", "xmf", "mxmf"].includes(ext);
const isBank = (ext: string) => ["sf2", "sf3", "sfogg", "dls"].includes(ext);
const AUDIO_TARGETS = new Set(["wav", "mp3", "flac", "ogg", "opus", "aac"]);

let ffmpegReady: Promise<FFmpeg> | null = null;

const initFFmpeg = (): Promise<FFmpeg> => {
  ffmpegReady ??= (async () => {
    const ffmpeg = new FFmpeg();
    await ffmpeg.load({ coreURL, wasmURL });
    return ffmpeg;
  })();
  return ffmpegReady;
};

const encodeVorbis = async (
  audioData: Float32Array,
  sampleRate: number,
): Promise<Uint8Array> => {
  const ffmpeg = await initFFmpeg();
  const inName = "sample.f32le";
  const outName = "sample.ogg";
  try {
    const pcm = new Uint8Array(
      audioData.buffer,
      audioData.byteOffset,
      audioData.byteLength,
    ).slice();
    await ffmpeg.writeFile(inName, pcm);
    await ffmpeg.exec([
      "-f",
      "f32le",
      "-ar",
      String(sampleRate),
      "-ac",
      "1",
      "-i",
      inName,
      "-c:a",
      "libvorbis",
      "-f",
      "ogg",
      outName,
    ]);
    const data = (await ffmpeg.readFile(outName)) as Uint8Array;
    return new Uint8Array(data);
  } finally {
    await ffmpeg.deleteFile(inName).catch(() => {});
    await ffmpeg.deleteFile(outName).catch(() => {});
  }
};

const AUDIO_CODECS: Record<string, string[]> = {
  mp3: ["-c:a", "libmp3lame", "-b:a", "192k"],
  flac: ["-c:a", "flac"],
  ogg: ["-c:a", "libvorbis"],
  opus: ["-c:a", "libopus"],
  aac: ["-c:a", "aac", "-b:a", "192k"],
};

async function transcodeWav(wavBytes: Uint8Array, to: string): Promise<Uint8Array> {
  const codecArgs = AUDIO_CODECS[to];
  if (!codecArgs) {
    throw new Error(`Unsupported audio target: .${to}`);
  }
  const ffmpeg = await initFFmpeg();
  const inName = "midi_render.wav";
  const outName = `midi_render.${to}`;
  try {
    await ffmpeg.writeFile(inName, wavBytes);
    const exitCode = await ffmpeg.exec(["-i", inName, ...codecArgs, "-y", outName]);
    if (exitCode !== 0) {
      throw new Error(`FFmpeg failed to encode .${to} (exit ${exitCode})`);
    }
    const data = (await ffmpeg.readFile(outName)) as Uint8Array;
    return new Uint8Array(data);
  } finally {
    await ffmpeg.deleteFile(inName).catch(() => {});
    await ffmpeg.deleteFile(outName).catch(() => {});
  }
}

function createFallbackSoundBank(): { bank: BasicSoundBank; preset: BasicPreset } {
  const bank = new BasicSoundBank("sf2", true);
  const sampleRate = 44100;
  const len = 100;
  const wave = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const phase = i / len;
    wave[i] = 0.6 * Math.sin(2 * Math.PI * phase) + 0.25 * Math.sin(4 * Math.PI * phase);
  }

  const sample = new BasicSample("FallbackTone", sampleRate, 69, 0, 1, 0, len);
  sample.setAudioData(wave, sampleRate);
  bank.addSamples(sample);

  const instrument = new BasicInstrument();
  instrument.name = "FallbackInst";
  instrument.createZone(sample);
  bank.addInstruments(instrument);

  const preset = new BasicPreset(bank);
  preset.name = "FallbackPreset";
  preset.program = 0;
  preset.bankMSB = 0;
  preset.bankLSB = 0;
  preset.createZone(instrument);
  bank.addPresets(preset);

  return { bank, preset };
}

async function convertBank(
  buffer: ArrayBuffer,
  from: string,
  to: string,
): Promise<{ output: Uint8Array; zip?: boolean }> {
  const bank = SoundBankLoader.fromArrayBuffer(buffer);
  if (to === "wav") {
    const validSamples = bank.samples.filter((s) => s.sampleRate > 0);
    if (!validSamples.length) {
      throw new Error("SoundFont contains no audio samples");
    }
    if (validSamples.length === 1) {
      const s = validSamples[0];
      const wav = audioToWav([s.getAudioData()], s.sampleRate);
      return { output: new Uint8Array(wav) };
    }
    const usedNames = new Map<string, number>();
    const files = validSamples.map((s, idx) => {
      const base = (s.name || `sample_${idx}`).replace(/[<>:"/\\|?*\x00-\x1f]/g, "_").trim() || `sample_${idx}`;
      const count = usedNames.get(base) ?? 0;
      usedNames.set(base, count + 1);
      const fileName = count === 0 ? `${base}.wav` : `${base}_${count}.wav`;
      const wav = new Uint8Array(audioToWav([s.getAudioData()], s.sampleRate));
      return { name: fileName, input: wav };
    });
    const zipBlob = await downloadZip(files).blob();
    return { output: new Uint8Array(await zipBlob.arrayBuffer()), zip: true };
  }
  if (to === "dls") return { output: new Uint8Array(bank.writeDLS()) };
  if (to === "sf3" || to === "sfogg") {
    await bank.setSampleFormat({
      format: "compressed",
      compressionFunction: encodeVorbis,
    });
    return { output: new Uint8Array(bank.writeSF2()) };
  }
  if (from === "sf3" || from === "sfogg") {
    await bank.setSampleFormat({ format: "pcm" });
  }
  return { output: new Uint8Array(bank.writeSF2()) };
}

async function renderMidiToWav(midi: BasicMIDI): Promise<Uint8Array> {
  const sampleRate = 44100;
  const synth = new SpessaSynthProcessor(sampleRate);
  await synth.ready;

  const fallback = createFallbackSoundBank();
  if (midi.embeddedSoundBank) {
    const embedded = SoundBankLoader.fromArrayBuffer(midi.embeddedSoundBank);
    synth.soundBankManager.addSoundBank(embedded, "embedded");
  } else {
    synth.soundBankManager.addSoundBank(fallback.bank, "fallback");
  }
  synth.onMissingPreset = () => fallback.preset;

  const seq = new SpessaSynthSequencer(synth);
  seq.loopCount = 0;
  seq.loadNewSongList([midi]);
  seq.play();

  const durationSec = Math.max(0.5, seq.duration + 1.0);
  const totalSamples = Math.ceil(durationSec * sampleRate);
  const outLeft = new Float32Array(totalSamples);
  const outRight = new Float32Array(totalSamples);

  const BUFFER_SIZE = 128;
  let filled = 0;
  while (filled < totalSamples) {
    seq.processTick();
    const chunk = Math.min(BUFFER_SIZE, totalSamples - filled);
    synth.process(outLeft, outRight, filled, chunk);
    filled += chunk;
  }

  return new Uint8Array(
    audioToWav([outLeft, outRight], sampleRate, { normalizeAudio: true }),
  );
}

async function convertMIDI(
  buffer: ArrayBuffer,
  to: string,
  name: string,
): Promise<Uint8Array> {
  const midi = BasicMIDI.fromArrayBuffer(buffer, name);

  if (AUDIO_TARGETS.has(to)) {
    const wavBytes = await renderMidiToWav(midi);
    if (to === "wav") {
      return wavBytes;
    }
    return await transcodeWav(wavBytes, to);
  }

  if (to === "rmi") {
    if (!midi.embeddedSoundBank) {
      throw new Error(
        ".rmi files can only be created from MIDI files that contain an embedded sound bank.",
      );
    }
    const bank = SoundBankLoader.fromArrayBuffer(midi.embeddedSoundBank);
    return new Uint8Array(
      midi.writeRMIDI(midi.embeddedSoundBank, { soundBank: bank }),
    );
  }

  return new Uint8Array(midi.writeMIDI());
}

self.onmessage = async (e: MessageEvent<SpessaSynthWorkerRequest>) => {
  const msg = e.data;
  if (msg.type !== "convert") return;

  const from = msg.from.replace(/^\./, "").toLowerCase();
  const to = msg.to.replace(/^\./, "").toLowerCase();

  try {
    try {
      await BasicSoundBank.ready;
    } catch {
    }

    const buffer = await msg.file.arrayBuffer();
    let output: Uint8Array;
    let zip: boolean | undefined;

    if (isBank(from) && (isBank(to) || to === "wav")) {
      const res = await convertBank(buffer, from, to);
      output = res.output;
      zip = res.zip;
    } else if (isMIDI(from) && (isMIDI(to) || AUDIO_TARGETS.has(to))) {
      output = await convertMIDI(buffer, to, msg.file.name);
    } else {
      throw new Error(`Unsupported conversion: .${from} to .${to}`);
    }

    if (!output.length) {
      throw new Error("Conversion produced an empty file");
    }

    self.postMessage({
      id: msg.id,
      type: "finished",
      output,
      zip,
    } satisfies SpessaSynthWorkerResponse);
  } catch (err) {
    self.postMessage({
      id: msg.id,
      type: "error",
      error: err instanceof Error ? err.message : String(err),
    } satisfies SpessaSynthWorkerResponse);
  }
};
