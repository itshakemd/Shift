import { makeZip } from "client-zip";
import type { PandocInstance } from "pandoc-wasm/core";
import { createPandocInstance } from "pandoc-wasm/core";

export type PandocWorkerRequest =
  | { id: string; type: "load"; wasm: ArrayBuffer }
  | {
      id: string;
      type: "convert";
      file: File;
      from: string;
      to: string;
    };

export type PandocWorkerResponse =
  | { id: string; type: "loaded" }
  | { id: string; type: "finished"; output: Uint8Array; zip?: boolean }
  | { id: string; type: "error"; error: string };

let wasm: ArrayBuffer | null = null;
let pandocPromise: Promise<PandocInstance> | null = null;

function ensurePandoc(): Promise<PandocInstance> {
  if (!wasm) {
    return Promise.reject(new Error("Pandoc WASM is not loaded."));
  }
  return (pandocPromise ??= createPandocInstance(wasm).catch((err) => {
    pandocPromise = null;
    throw err;
  }));
}

function formatToPandocName(ext: string, direction: "reader" | "writer"): string {
  const clean = ext.replace(/^\./, "").toLowerCase();
  switch (clean) {
    case "md":
    case "markdown":
      return "markdown";
    case "txt":
      return direction === "writer" ? "plain" : "markdown";
    case "docx":
      return "docx";
    case "rtf":
      return "rtf";
    case "odt":
      return "odt";
    case "html":
      return "html";
    case "epub":
      return "epub";
    case "rst":
      return "rst";
    case "tex":
      return "latex";
    case "csv":
      return "csv";
    case "tsv":
      return "tsv";
    case "json":
      return "json";
    case "typ":
      return "typst";
    case "adoc":
      return "asciidoc";
    case "docbook":
      return "docbook";
    case "ipynb":
      return "ipynb";
    case "opml":
      return "opml";
    case "org":
      return "org";
    case "fb2":
      return "fb2";
    case "man":
      return "man";
    case "jats":
      return "jats";
    case "pdf":
      throw new Error(
        "PDF conversion is not supported in offline WASM mode (Pandoc WASM requires LaTeX/native PDF engines).",
      );
    default:
      throw new Error(`Unsupported document format: .${clean}`);
  }
}

async function readToEnd(
  reader: ReadableStreamDefaultReader<Uint8Array>,
): Promise<Uint8Array> {
  const chunks: Uint8Array[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) chunks.push(value);
  }
  const total = chunks.reduce((acc, c) => acc + c.length, 0);
  const result = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    result.set(c, offset);
    offset += c.length;
  }
  return result;
}

async function handleMessage(
  message: PandocWorkerRequest,
): Promise<PandocWorkerResponse> {
  switch (message.type) {
    case "load": {
      wasm = message.wasm;
      await ensurePandoc();
      return { id: message.id, type: "loaded" };
    }

    case "convert": {
      const instance = await ensurePandoc();
      const from = message.from.replace(/^\./, "").toLowerCase();
      const to = message.to.replace(/^\./, "").toLowerCase();
      const baseName = message.file.name.replace(/\.[^.]+$/, "");
      const outName = `${baseName}.${to}`;

      const options = {
        from: formatToPandocName(from, "reader"),
        to: formatToPandocName(to, "writer"),
        "input-files": [message.file.name],
        "output-file": outName,
        "extract-media": ".",
      };

      const result = await instance.convert(options, null, {
        [message.file.name]: message.file,
      });

      if (result.stderr.trim()) {
        return {
          id: message.id,
          type: "error",
          error: result.stderr.trim(),
        };
      }

      const outputFile = result.files[outName];
      if (!outputFile) {
        return {
          id: message.id,
          type: "error",
          error: `No output produced for .${from} to .${to}`,
        };
      }

      const mediaEntries = Object.entries(result.mediaFiles);
      if (mediaEntries.length > 0) {
        const files: File[] = [new File([outputFile], outName)];
        for (const [name, blob] of mediaEntries) {
          files.push(new File([blob], name));
        }
        const zip = makeZip(files);
        return {
          id: message.id,
          type: "finished",
          output: await readToEnd(zip.getReader()),
          zip: true,
        };
      }

      return {
        id: message.id,
        type: "finished",
        output: new Uint8Array(await outputFile.arrayBuffer()),
      };
    }
  }
}

self.onmessage = async (e: MessageEvent<PandocWorkerRequest>) => {
  const msg = e.data;
  try {
    const res = await handleMessage(msg);
    self.postMessage(res);
  } catch (err) {
    self.postMessage({
      id: msg.id,
      type: "error",
      error: err instanceof Error ? err.message : String(err),
    } satisfies PandocWorkerResponse);
  }
};
