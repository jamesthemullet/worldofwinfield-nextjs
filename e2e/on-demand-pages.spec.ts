import { expect, test } from '@playwright/test';

// These pages render on request, not at build time, so a server module that fails to load only
// shows up when one is opened. playwright.config.ts starts the server without require(esm), as
// Vercel's runtime rejects it too.
const pages = [
  { name: 'post', path: '/james-went-to-kotor-montenegro', title: /Kotor/, status: 200 },
  { name: 'tag', path: '/tags/london', title: /tagged with london/i, status: 200 },
  { name: 'search', path: '/search?q=london', title: /search/i, status: 200 },
  { name: 'unknown URL', path: '/this-page-does-not-exist', title: /404|not found/i, status: 404 },
];

test.describe('Pages rendered on demand', () => {
  for (const { name, path, title, status } of pages) {
    test(`${name} page responds with ${status}`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(status);
      await expect(page).toHaveTitle(title);
    });
  }
});
