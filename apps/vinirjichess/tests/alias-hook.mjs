/**
 * Lets the app's server modules be imported directly by Node for tests.
 *
 * Node strips TypeScript types but resolves modules by Node rules, so two
 * things the bundler does for us have to be replicated: the "@/*" path alias,
 * and extensionless imports such as "../repository/TeamRepository".
 */
import { statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "src");

const CANDIDATE_SUFFIXES = [".ts", ".tsx", ".mjs", ".js", "/index.ts", "/index.tsx"];

function firstFile(base) {
  for (const suffix of ["", ...CANDIDATE_SUFFIXES]) {
    const candidate = base + suffix;
    try {
      if (statSync(candidate).isFile()) return candidate;
    } catch {
      // Try the next extension.
    }
  }
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    const resolved = firstFile(path.join(SRC, specifier.slice(2)));
    if (resolved) return nextResolve(pathToFileURL(resolved).href, context);
  }

  if (specifier.startsWith(".") && context.parentURL?.startsWith("file:")) {
    const parentDir = path.dirname(fileURLToPath(context.parentURL));
    const resolved = firstFile(path.resolve(parentDir, specifier));
    if (resolved) return nextResolve(pathToFileURL(resolved).href, context);
  }

  try {
    return await nextResolve(specifier, context);
  } catch (err) {
    // Packages such as "next/server" are published without an exports entry
    // and rely on the bundler to add the extension.
    if (err?.code === "ERR_MODULE_NOT_FOUND" && !path.extname(specifier)) {
      return nextResolve(`${specifier}.js`, context);
    }
    throw err;
  }
}
