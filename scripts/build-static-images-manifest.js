// Writes lib/static-images.json: the file names in each public/images/<dir>/.
// The cover-image lookups (lib/static-covers.ts, lib/restaurant-covers.ts) read
// this list instead of the filesystem, because pages that refresh themselves
// (ISR) can run on hosts with no public/ folder on disk, e.g. Cloudflare Workers.
// Runs before every build (`prebuild`); lib/static-images.test.ts fails if the
// committed copy is out of date, so re-run it after adding or removing images.
const fs = require('node:fs');
const path = require('node:path');

const IMAGES_ROOT = path.join(__dirname, '..', 'public', 'images');
const OUTPUT = path.join(__dirname, '..', 'lib', 'static-images.json');

const buildManifest = () =>
  Object.fromEntries(
    fs
      .readdirSync(IMAGES_ROOT, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort()
      .map((dir) => [dir, fs.readdirSync(path.join(IMAGES_ROOT, dir)).sort()]),
  );

if (require.main === module) {
  fs.writeFileSync(OUTPUT, `${JSON.stringify(buildManifest(), null, 2)}\n`);
}

module.exports = { buildManifest };
