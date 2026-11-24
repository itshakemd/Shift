import {
  AlphaAction,
  initializeImageMagick,
  MagickColor,
  MagickFormat,
  MagickImage,
  MagickImageCollection,
  MagickReadSettings,
  type IMagickImage,
} from "@imagemagick/magick-wasm";
import { makeZip } from "client-zip";

export type MagickWorkerRequest =
  | { id: string; type: "load"; wasm: ArrayBuffer }
  | {
      id: string;
      type: "convert";
      file: File;
      from: string;
      to: string;
    };

export type MagickWorkerResponse =
  | { id: string; type: "loaded" }
  | { id: string; type: "finished"; output: Uint8Array; zip?: boolean }
  | { id: string; type: "error"; error: string };

let magickInitialized = false;

function formatError(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}

function toMagickFormat(ext: string): MagickFormat {
  const clean = ext.replace(/^\./, "").toUpperCase();
  if (clean === "JPG" || clean === "JFIF" || clean === "PJPEG") {
    return MagickFormat.Jpeg;
  }
  if (clean === "TIF") return MagickFormat.Tiff;
  if (clean === "FIT") return MagickFormat.Fits;
  if (clean === "ICON") return MagickFormat.Ico;
  return clean as unknown as MagickFormat;
}

async function convertSingleImage(
  img: IMagickImage,
  to: string,
): Promise<Uint8Array> {
  const targetFmt = toMagickFormat(to);
  const cleanTo = to.replace(/^\./, "").toLowerCase();

  if (cleanTo === "jpg" || cleanTo === "jpeg" || cleanTo === "bmp") {
    img.backgroundColor = new MagickColor(255, 255, 255, 255);
    img.alpha(AlphaAction.Remove);
  }

  return await new Promise<Uint8Array>((resolve, reject) => {
    try {
      img.write(targetFmt, (output: Uint8Array) => {
        resolve(structuredClone(output));
      });
    } catch (err) {
      reject(err);
    }
  });
}

async function handleMessage(
  message: MagickWorkerRequest,
): Promise<MagickWorkerResponse> {
  switch (message.type) {
    case "load": {
      if (!magickInitialized) {
        await initializeImageMagick(new Uint8Array(message.wasm));
        magickInitialized = true;
      }
      return { id: message.id, type: "loaded" };
    }

    case "convert": {
      if (!magickInitialized) {
        return {
          id: message.id,
          type: "error",
          error: "ImageMagick WASM is not initialized.",
        };
      }

      const from = message.from.replace(/^\./, "").toLowerCase();
      const to = message.to.replace(/^\./, "").toLowerCase();
      const buffer = new Uint8Array(await message.file.arrayBuffer());

      if (from === "gif" || from === "webp") {
        const collection = MagickImageCollection.create();
        try {
          collection.read(
            buffer,
            new MagickReadSettings({ format: toMagickFormat(from) }),
          );

          if (collection.length === 1) {
            const output = await convertSingleImage(collection[0], to);
            return { id: message.id, type: "finished", output };
          }

          if (to === "gif" || to === "webp") {
            const targetFmt = toMagickFormat(to);
            const output = await new Promise<Uint8Array>((resolve) => {
              collection.write(targetFmt, (out) => {
                resolve(structuredClone(out));
              });
            });
            return { id: message.id, type: "finished", output };
          }

          collection.coalesce();
          const files: { input: Uint8Array; name: string }[] = [];
          for (let i = 0; i < collection.length; i++) {
            const frameData = await convertSingleImage(collection[i], to);
            files.push({ input: frameData, name: `frame_${i}.${to}` });
          }
          const zipBytes = new Uint8Array(
            await new Response(makeZip(files)).arrayBuffer(),
          );
          return { id: message.id, type: "finished", output: zipBytes, zip: true };
        } finally {
          collection.dispose();
        }
      }

      const img = MagickImage.create(
        buffer,
        new MagickReadSettings({ format: toMagickFormat(from) }),
      );
      try {
        const output = await convertSingleImage(img, to);
        return { id: message.id, type: "finished", output };
      } finally {
        img.dispose();
      }
    }
  }
}

self.onmessage = async (e: MessageEvent<MagickWorkerRequest>) => {
  const msg = e.data;
  try {
    const res = await handleMessage(msg);
    self.postMessage(res);
  } catch (err) {
    self.postMessage({
      id: msg.id,
      type: "error",
      error: formatError(err),
    } satisfies MagickWorkerResponse);
  }
};
