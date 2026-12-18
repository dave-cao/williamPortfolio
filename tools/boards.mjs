// Cuts clean frames out of Toon Boom storyboard exports.
//
//   node boards.mjs jpg <folder of page images> <board name>
//   node boards.mjs pdf <file.pdf> <board name> [firstPage] [lastPage]
//
// Output: ../assets/img/boards/<board name>/{640,1280}/001.webp ...
// Crops are fractions of the page, so any export size works.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const CROP = {
  jpg: { x: 130 / 3296, y: 427 / 2552, w: 3033 / 3296, h: 1693 / 2552 },
  pdf: { x: 93 / 2376, y: 318 / 1836, w: 2186 / 2376, h: 1221 / 1836 },
};
const SIZES = [[640, 358], [1280, 716]];

const [kind, source, board, first, last] = process.argv.slice(2);
if (!CROP[kind] || !source || !board) {
  console.error('Usage: node boards.mjs <jpg|pdf> <source> <board name>');
  process.exit(1);
}
const out = path.join(import.meta.dirname, '../assets/img/boards', board);
for (const [w] of SIZES) fs.mkdirSync(path.join(out, String(w)), { recursive: true });

async function save(input, width, height, number) {
  const c = CROP[kind];
  const region = {
    left: Math.round(c.x * width), top: Math.round(c.y * height),
    width: Math.round(c.w * width), height: Math.round(c.h * height),
  };
  const name = String(number).padStart(3, '0') + '.webp';
  await Promise.all(SIZES.map(([w, h]) =>
    sharp(input).extract(region).resize(w, h, { fit: 'fill' })
      .webp({ quality: w > 700 ? 74 : 68, effort: 5 })
      .toFile(path.join(out, String(w), name))));
}

if (kind === 'jpg') {
  // Frame numbers match the page numbers in the source file names.
  const files = fs.readdirSync(source).filter((f) => /\d+\.jpe?g$/i.test(f)).sort();
  const queue = files.filter((f) => Number(f.match(/(\d+)\.jpe?g$/i)[1]) > 1); // page 1 is a title page
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let f; (f = queue.shift());) {
      const file = path.join(source, f);
      const { width, height } = await sharp(file).metadata();
      await save(file, width, height, Number(f.match(/(\d+)\.jpe?g$/i)[1]));
    }
  }));
} else {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const { createCanvas } = await import('@napi-rs/canvas');
  const pdf = await getDocument({ data: new Uint8Array(fs.readFileSync(source)), isEvalSupported: false, verbosity: 0 }).promise;
  for (let n = Number(first) || 2; n <= (Number(last) || pdf.numPages); n++) {
    const page = await pdf.getPage(n);
    const viewport = page.getViewport({ scale: 2376 / page.getViewport({ scale: 1 }).width });
    const canvas = createCanvas(Math.round(viewport.width), Math.round(viewport.height));
    await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
    await save(canvas.toBuffer('image/png'), canvas.width, canvas.height, n);
    page.cleanup();
  }
}
console.log(board, 'done');
process.exit(0);
