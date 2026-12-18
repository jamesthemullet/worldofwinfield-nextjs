import { defineCloudflareConfig } from '@opennextjs/cloudflare';
import r2IncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache';
import doQueue from '@opennextjs/cloudflare/overrides/queue/do-queue';

// Pages Router only, so no tag cache is needed (https://opennext.js.org/cloudflare/caching).
const config = defineCloudflareConfig({
  incrementalCache: r2IncrementalCache,
  queue: doQueue,
});

// Webpack, not Turbopack, for the Workers build: Turbopack's file traces leave out
// Next.js server files the OpenNext bundler still needs to resolve.
// Next.js redirects `react-server-dom-webpack` to its own copy at runtime, which the
// bundler doesn't see, so that package is a devDependency (see knip.json).
config.buildCommand = 'npx next build --webpack';

export default config;
