// Rebuild the single-file offline page: bundle entry.mjs, then inline it into page.html.
// Usage: npm run build [-- <output.html>]   (default: ../index.html)
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const output = resolve(process.argv[2] ?? join(root, "..", "index.html"));
const dir = mkdtempSync(join(tmpdir(), "fortune-build-"));
const bundle = join(dir, "bundle.js");
try {
  await build({
    entryPoints: [join(root, "entry.mjs")],
    bundle: true,
    format: "iife",
    platform: "browser",
    legalComments: "eof",
    minify: process.env.MINIFY !== "0",
    outfile: bundle,
    logLevel: "warning",
  });
  execFileSync(process.execPath, [
    join(root, "build.mjs"), bundle, output, join(root, "western-reading", "THIRD-PARTY-NOTICES.txt"),
  ], { stdio: "inherit" });
  console.log(`Built ${output} (${(statSync(output).size / 1048576).toFixed(2)} MB)`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
