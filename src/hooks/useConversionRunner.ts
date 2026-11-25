import { useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { convertFile, normalizeExt } from "../lib/converters";

interface LaunchConversionRequest {
  filePath: string;
  targetFormat: string;
}

function getFileName(path: string): string {
  const parts = path.split(/[/\\]/);
  return parts[parts.length - 1] || path;
}

export function useConversionRunner(enabled: boolean): void {
  const startedRef = useRef(false);

  useEffect(() => {
    if (!enabled || startedRef.current) return;
    startedRef.current = true;

    const run = async () => {
      const req = await invoke<LaunchConversionRequest | null>(
        "get_launch_request",
      );
      if (!req) return;

      const fileName = getFileName(req.filePath);
      const target = normalizeExt(req.targetFormat);

      try {
        const buffer = await invoke<ArrayBuffer>("read_file_bytes", {
          path: req.filePath,
        });
        const file = new File([buffer], fileName);
        const result = await convertFile(file, target);

        await invoke<string>("save_converted_file", {
          sourcePath: req.filePath,
          targetExt: result.extension,
          data: Array.from(result.data),
        });
      } catch (err) {
        console.error("Shift conversion failed:", err);
      } finally {
        await invoke("exit_app");
      }
    };

    void run();
  }, [enabled]);
}
