import { readFile } from "node:fs/promises";
import path from "node:path";

const dir = path.join(process.cwd(), "src/lib/og/fonts");

let cache:
  | Promise<{
      sans: Buffer;
      medium: Buffer;
      serif: Buffer;
      telugu: Buffer;
    } | null>
  | undefined;

export async function loadOgFonts() {
  cache ??= (async () => {
    try {
      const [sans, medium, serif, telugu] = await Promise.all([
        readFile(path.join(dir, "Geist-Regular.ttf")),
        readFile(path.join(dir, "Geist-Medium.ttf")),
        readFile(path.join(dir, "InstrumentSerif-Italic.ttf")),
        readFile(path.join(dir, "NotoSansTelugu-Regular.ttf")),
      ]);
      return { sans, medium, serif, telugu };
    } catch {
      return null;
    }
  })();
  return cache;
}

export const OG_SIZE = { width: 1200, height: 630 } as const;
