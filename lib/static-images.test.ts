import { buildManifest } from '../scripts/build-static-images-manifest';
import { listStaticImages } from './static-images';
import manifest from './static-images.json';

describe('static-images.json', () => {
  it('matches the files in public/images (run node scripts/build-static-images-manifest.js)', () => {
    expect(manifest).toEqual(buildManifest());
  });
});

describe('listStaticImages', () => {
  it('lists the files in a folder', () => {
    expect(listStaticImages('cities')).toContain('ibiza-town.jpg');
  });

  it('returns an empty list for a folder that does not exist', () => {
    expect(listStaticImages('no-such-folder')).toEqual([]);
  });
});
