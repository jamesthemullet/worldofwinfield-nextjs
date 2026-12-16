# Product Roadmap — World of Winfield

The site already has real breadth — blog, favourites, goals, an interactive travel map — but
these sections don't reference each other, so a visitor reading a blog post has no path into the
rest of the site. Everything below is scored against four jobs:

- **Acquisition** — brings new visitors in
- **Engagement** — deepens a single visit
- **Retention** — earns a repeat visit
- **Fun** — no metric, just delight

Every feature is broken into a **PR sequence** — each step small enough for a human to review in
about 15 minutes. Genuinely atomic changes are left as one PR. Tick a step off once its PR merges.

## Now (ship in weeks — reuses existing infra)

### 1. Related posts — *Engagement, Retention*
"You might also like" links at the bottom of a blog post, so a visit doesn't dead-end after one
article.

- [x] Pure function matching posts by shared tags/topic (reads whatever metadata posts already
  carry) + tests.
- [x] Component rendering the related-posts list on the post page.

### 2. Travel map → blog cross-links — *Engagement, Fun*
Where the travel map shows a visited country/city that's also the subject of a blog post,
clicking it should surface that post — improving an existing page rather than building a new one.

- [x] A matching function keying map locations to blog posts by place name/tag — pure function +
  tests.
- [x] Wire matched posts into the map's existing click/hover interaction.

### 3. Article structured data — *Acquisition, SEO*
Article/Person structured data on blog posts and the homepage so search engines understand
authorship and content type, complementing the existing `next-sitemap` setup.

- [x] **One PR.** A single JSON-LD block added to the post template and homepage from fields that
  already exist.

## Next (this quarter — moderate new build)

### 4. Favourites → blog cross-links — *Engagement*
Where a favourite (a book, film, album) is discussed in a blog post, link between the favourite
entry and the post.

- [x] A matching function keying posts to favourite entries by title/tag — pure function + tests.
- [ ] "Mentioned in a post" callout on the favourite entry, and a "see this favourite" link on the
  post.

### 5. "Surprise me" random post — *Engagement, Fun*
A `/random` route that sends the visitor to a random published blog post, linked as "Surprise me"
from the nav and the blog footer, so there's a playful way into the back catalogue. The pick is
weighted towards recent posts so it feels current, while older posts can still come up.

- [ ] Weighted random picker: pure function taking posts with publish dates and returning one,
  with a recency weighting (e.g. exponential decay by age, with a floor so old posts keep a
  non-zero chance) + tests using an injected random source.
- [ ] `/random` page: `getServerSideProps` fetches published post slugs/dates, runs the picker
  and returns a non-cached redirect to `/[slug]`.
- [ ] "Surprise me" link in the nav and blog footer, plus an e2e check that `/random` lands on a
  post.

## Yarn 4 migration — *Tech debt*

Yarn 1 is frozen (security fixes only), and Cloudflare Workers Builds defaults to Yarn 4. Until this
is done, a Cloudflare build needs `"packageManager": "yarn@1.22.22"` to stay on Yarn 1. Migrate the repo.
**Wait until the trial run in croydon-chicken-mile has landed cleanly**, then follow the same steps.

- [ ] Switch to Yarn 4 in one PR: `corepack enable` + `yarn set version stable`; add `.yarnrc.yml` with
  `nodeLinker: node-modules` (not Plug'n'Play); set `packageManager` to the exact Yarn 4 version; replace
  glob `resolutions` keys (`**/pkg` → `pkg`); regenerate `yarn.lock`; in CI run `corepack enable`
  before install and change `--frozen-lockfile` to `--immutable`. The lockfile diff is big but mechanical,
  so keep everything else out of this PR. Check that install, build, lint and tests pass locally and on the
  hosting build.
- [ ] Update docs and scripts for Yarn 4 commands (`yarn upgrade` → `yarn up`, README setup steps).

---
*World of Winfield — product roadmap, 2 September 2026*
