import { timingSafeEqual } from 'node:crypto';
import type { NextApiRequest, NextApiResponse } from 'next';

// WordPress calls this when a post is published or edited, so the change shows straight away
// instead of waiting for the ISR timer. It can also be opened by hand to refresh one post:
// /api/revalidate?secret=…&slug=my-post

const SLUG_PATTERN = /^[a-zA-Z0-9-]+$/;
const MAX_TAGS = 20;

// Pages that list posts, so a new or edited post shows up in them too.
const LISTING_PATHS = ['/', '/blog', '/tags'];

function first(value: unknown): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  return typeof v === 'string' ? v : undefined;
}

function list(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((v): v is string => typeof v === 'string');
  if (typeof value === 'string') return value.split(',');
  return [];
}

function secretMatches(given: string | undefined, expected: string): boolean {
  if (!given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export default async function revalidate(req: NextApiRequest, res: NextApiResponse): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const expected = process.env.REVALIDATE_SECRET;
  const given = first(req.headers['x-revalidate-secret']) ?? first(req.query.secret);
  if (!expected || !secretMatches(given, expected)) {
    return res.status(401).json({ message: 'Invalid token' });
  }

  const body = req.method === 'POST' && req.body && typeof req.body === 'object' ? req.body : {};
  const slug = first(body.slug) ?? first(req.query.slug);
  if (!slug || !SLUG_PATTERN.test(slug)) {
    return res.status(400).json({ message: 'A valid slug is required' });
  }

  const tags = list(body.tags ?? req.query.tags)
    .map((t) => t.trim())
    .filter((t) => SLUG_PATTERN.test(t))
    .slice(0, MAX_TAGS);

  const paths = [`/${slug}`, ...LISTING_PATHS, ...tags.map((t) => `/tags/${t}`)];

  try {
    await Promise.all(paths.map((path) => res.revalidate(path)));
  } catch (error) {
    console.error('revalidate: failed', error);
    return res.status(500).json({ message: 'Revalidation failed' });
  }

  return res.status(200).json({ revalidated: paths });
}
