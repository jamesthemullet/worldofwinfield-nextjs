import manifest from './static-images.json';

// File names in public/images/<dir>/, captured at build time by
// scripts/build-static-images-manifest.js so lookups never touch the filesystem.
const files = manifest as Record<string, string[]>;

export const listStaticImages = (dir: string): string[] => files[dir] ?? [];
