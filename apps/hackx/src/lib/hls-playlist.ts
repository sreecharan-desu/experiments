export function isSafeHlsFile(file: string) {
  return /^[A-Za-z0-9][A-Za-z0-9._-]{0,200}$/.test(file);
}

function basename(value: string) {
  return decodeURIComponent(value.split("?")[0]?.split("/").pop() ?? value);
}

export function rewriteMasterPlaylist(text: string, variantUrl: (file: string) => string) {
  const lines = text.replace(/\r/g, "").split("\n");
  const out: string[] = [];
  for (const line of lines) {
    if (line && !line.startsWith("#")) {
      const file = basename(line);
      if (!isSafeHlsFile(file)) throw new Error("Invalid HLS master playlist");
      out.push(variantUrl(file));
    } else {
      out.push(line);
    }
  }
  return out.join("\n");
}

export async function rewriteMediaPlaylist(text: string, sign: (file: string) => Promise<string>) {
  const lines = text.replace(/\r/g, "").split("\n");
  const jobs: { index: number; file: string; kind: "uri" | "line" }[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? "";
    if (
      line.startsWith("#EXT-X-MAP:") ||
      line.startsWith("#EXT-X-KEY:") ||
      line.startsWith("#EXT-X-MEDIA:")
    ) {
      const match = line.match(/URI="([^"]+)"/);
      if (!match) continue;
      const file = basename(match[1]);
      if (!isSafeHlsFile(file)) throw new Error("Invalid HLS playlist URI");
      jobs.push({ index, file, kind: "uri" });
    } else if (line && !line.startsWith("#")) {
      const file = basename(line);
      if (!isSafeHlsFile(file)) throw new Error("Invalid HLS segment");
      jobs.push({ index, file, kind: "line" });
    }
  }

  const signed = await Promise.all(jobs.map((job) => sign(job.file)));
  const out = [...lines];
  jobs.forEach((job, i) => {
    const url = signed[i] ?? "";
    const line = out[job.index] ?? "";
    out[job.index] = job.kind === "uri" ? line.replace(/URI="[^"]+"/, `URI="${url}"`) : url;
  });
  return out.join("\n");
}
