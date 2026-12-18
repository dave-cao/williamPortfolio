// Makes web versions of single artworks: node artwork.mjs
// Originals are in ../legacy. Add a line to ART for each new piece.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const root = path.join(import.meta.dirname, '..');
const A = 'legacy/Assets/';
const ART = {
  'gloria': A + 'Illustrations/Gloria_4.0.jpg',
  'portrait': A + 'Illustrations/nakedLady.png',
  'demon-cleaver': A + 'Illustrations/demonCleaver.JPG',
  'arcane-stuff': A + 'Illustrations/arcane_stuff_1.2.jpg',
  'felix-and-maria': A + 'Illustrations/Felix_and_maria.jpg',
  'dynamic-sketch-week-8': A + 'Dynamic_sketch_week_8.jpg',
  'perspective-week-7': A + 'Perspective_D_week_7.2.jpg',
  'perspective-week-8': A + 'Persective_D_week_8.3.jpg',
  'unsettled-characters': A + 'Character exploration for Unsettled.jpg',
  'perspective-week-3': A + 'Illustrations/perspective_D_week_3.jpg',
  'train': A + 'Illustrations/train.JPG',
  'person-one': A + 'Illustrations/person_one.jpg',
  'person-two': A + 'Illustrations/person_two.jpg',
  'person-three': A + 'Illustrations/person_three.jpg',
  'person-four': A + 'Illustrations/person_four.jpg',
  'silver-strings': A + 'storyboard/silverstrings/Silver Strings title page 1.jpg',
  'silver-strings-characters': A + 'storyboard/silverstrings/Silver strings characters.jpg',
  'unsettled': A + 'unsettledSummary.jpg',
  'unsettled-cover': A + 'UnsettledCover.jpg',
};
const out = path.join(root, 'assets/img/art');
fs.mkdirSync(out, { recursive: true });

for (const [name, file] of Object.entries(ART)) {
  const sizes = [];
  for (const width of [640, 1200, 2200]) {
    const info = await sharp(path.join(root, file)).rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: width > 2000 ? 82 : 78, effort: 5 })
      .toFile(path.join(out, `${name}-${width}.webp`));
    sizes.push(`${info.width}x${info.height} ${Math.round(info.size / 1024)}KB`);
  }
  console.log(name, sizes.join('  '));
}
await sharp(path.join(root, ART['silver-strings'])).resize(1200, 630, { fit: 'cover', position: 'centre' })
  .jpeg({ quality: 82 }).toFile(path.join(root, 'assets/img/share.jpg'));
