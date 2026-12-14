// Bundle each verify script for Node and run it. Fails on the first assertion error.
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const suites = [
  "verify-location.mjs",
  "ziwei-reading/verify.mjs",
  "bazi-reading/verify.mjs",
  "western-reading/verify.mjs",
  "timeline/verify.mjs",
  "extra/verify.mjs",
];
const dir = mkdtempSync(join(tmpdir(), "fortune-verify-"));
let failed = 0;
try {
  for (const suite of suites) {
    const outfile = join(dir, suite.replaceAll("/", "_") + ".cjs");
    await build({ entryPoints: [join(root, suite)], bundle: true, platform: "node", outfile, logLevel: "warning" });
    try {
      execFileSync(process.execPath, [outfile], { stdio: "inherit" });
      console.log(`✓ ${suite}`);
    } catch {
      failed++;
      console.error(`✗ ${suite}`);
    }
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
if (failed) process.exit(1);
