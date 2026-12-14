import { readFile, readdir, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import sharp from 'sharp';

const { values } = parseArgs({
  options: { quality: { type: 'string', default: '72' } },
});
const quality = Number(values.quality);
if (!/^\d+$/.test(values.quality) || quality < 1 || quality > 100) {
  throw new Error('--quality must be an integer from 1 to 100');
}

const formatBytes = (bytes) => bytes.toLocaleString('en-US') + ' B';
let totalBefore = 0;
let totalAfter = 0;

for (const directory of ['zodiac-art', 'ziwei-art', 'bazi-art']) {
  const folder = new URL(`../${directory}/`, import.meta.url);
  const files = await readdir(folder);
  for (const filename of files.filter((name) => name.endsWith('.webp')).sort()) {
    const file = new URL(encodeURIComponent(filename), folder);
    const original = await readFile(file);
    const optimized = await sharp(original, { animated: true })
      .webp({ quality, effort: 6 })
      .toBuffer();

    if (optimized.length < original.length) {
      await writeFile(file, optimized);
    }
    const finalSize = Math.min(original.length, optimized.length);
    totalBefore += original.length;
    totalAfter += finalSize;
    console.log(`${directory}/${filename}: ${formatBytes(original.length)} → ${formatBytes(finalSize)}`);
  }
}

console.log(`Total (quality ${quality}): ${formatBytes(totalBefore)} → ${formatBytes(totalAfter)}`);
