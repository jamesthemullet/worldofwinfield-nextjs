import {
  filterPostsByTag,
  getAdjacentPosts,
  getAllPostsForHome,
  getAllTags,
  getArchivePost,
  getFirstPost,
  getJamesImages,
  getPostDisplayInfo,
  getPostsByDate,
  getPostsByTag,
  getPostsByYear,
  getPreviewPost,
  getRandomImage,
  getRelatedPosts,
  getTotalPostCount,
  searchBlogPosts,
} from './api';

const mockFetch = jest.fn();
global.fetch = mockFetch as typeof fetch;

function gqlSuccess(data: Record<string, unknown>) {
  return {
    ok: true,
    status: 200,
    statusText: 'OK',
    headers: { get: () => 'application/json' },
    json: () => Promise.resolve({ data }),
  };
}

beforeAll(() => {
  process.env.WORDPRESS_API_URL = 'https://test.example.com/graphql';
});

afterAll(() => {
  delete process.env.WORDPRESS_API_URL;
});

beforeEach(() => {
  mockFetch.mockReset();
  delete process.env.WORDPRESS_AUTH_REFRESH_TOKEN;
});

describe('fetchAPI (via exported functions)', () => {
  it('throws "Failed to fetch API" when the response contains GraphQL errors', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
      statusText: 'OK',
      headers: { get: () => 'application/json' },
      json: () => Promise.resolve({ errors: [{ message: 'Not found' }] }),
    });
    await expect(searchBlogPosts('x')).rejects.toThrow('Failed to fetch API');
    expect(mockFetch).toHaveBeenCalledTimes(1);
    jest.restoreAllMocks();
  });

  it('retries when the API returns a non-JSON (e.g. HTML error) response, then succeeds', async () => {
    const nodes = [{ slug: 'a', title: 'A', date: '2024-01-01', excerpt: '' }];
    mockFetch
      .mockResolvedValueOnce({
        ok: false,
        status: 502,
        statusText: 'Bad Gateway',
        headers: { get: () => 'text/html' },
        json: () => Promise.reject(new Error('should not be called')),
      })
      .mockResolvedValueOnce(gqlSuccess({ posts: { nodes } }));

    const result = await searchBlogPosts('query');

    expect(result).toEqual(nodes);
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it('throws after exhausting retries when the API keeps returning non-JSON responses', async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 502,
      statusText: 'Bad Gateway',
      headers: { get: () => 'text/html' },
      json: () => Promise.reject(new Error('should not be called')),
    });

    await expect(searchBlogPosts('x')).rejects.toThrow(/502/);
    expect(mockFetch).toHaveBeenCalledTimes(3);
  });

  it('waits longer between retries during next build', async () => {
    jest.useFakeTimers();
    process.env.NEXT_PHASE = 'phase-production-build';
    try {
      const blocked = {
        ok: true,
        status: 200,
        statusText: 'OK',
        headers: { get: () => 'text/html' },
        text: () => Promise.resolve('<title>One moment, please...</title>'),
      };
      mockFetch
        .mockResolvedValueOnce(blocked)
        .mockResolvedValueOnce(blocked)
        .mockResolvedValueOnce(blocked)
        .mockResolvedValueOnce(gqlSuccess({ posts: { nodes: [] } }));

      const result = searchBlogPosts('x');

      await jest.advanceTimersByTimeAsync(1999);
      expect(mockFetch).toHaveBeenCalledTimes(1);
      await jest.advanceTimersByTimeAsync(1);
      expect(mockFetch).toHaveBeenCalledTimes(2);
      await jest.advanceTimersByTimeAsync(5000);
      expect(mockFetch).toHaveBeenCalledTimes(3);
      await jest.advanceTimersByTimeAsync(10000);
      expect(mockFetch).toHaveBeenCalledTimes(4);
      await expect(result).resolves.toEqual([]);
    } finally {
      delete process.env.NEXT_PHASE;
      jest.useRealTimers();
    }
  });

  it('includes the page title and a text snippet of an HTML response in the error', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
      statusText: 'OK',
      headers: { get: () => 'text/html' },
      text: () =>
        Promise.resolve(
          '<html><head><title>Bot Check</title><style>body{color:red}</style></head><body><h1>Please verify</h1><p>you are human</p></body></html>',
        ),
      json: () => Promise.reject(new Error('should not be called')),
    });

    await expect(searchBlogPosts('x')).rejects.toThrow(
      'body: title="Bot Check" "Bot Check Please verify you are human"',
    );
  });

  it('includes Authorization header when WORDPRESS_AUTH_REFRESH_TOKEN is set', async () => {
    process.env.WORDPRESS_AUTH_REFRESH_TOKEN = 'secret-token';
    mockFetch.mockResolvedValue(gqlSuccess({ posts: { nodes: [] } }));

    await searchBlogPosts('hello');

    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>)['Authorization']).toBe('Bearer secret-token');
  });
});

describe('searchBlogPosts', () => {
  it('returns the nodes array from the API response', async () => {
    const nodes = [{ slug: 'a', title: 'A', date: '2024-01-01', excerpt: '' }];
    mockFetch.mockResolvedValue(gqlSuccess({ posts: { nodes } }));

    const result = await searchBlogPosts('query');
    expect(result).toEqual(nodes);
  });
});

describe('getRelatedPosts', () => {
  it('excludes the current post slug and limits results to 3', async () => {
    const nodes = [
      { title: 'A', slug: 'current-post', date: '2024-01-01', excerpt: '' },
      { title: 'B', slug: 'related-1', date: '2024-01-02', excerpt: '' },
      { title: 'C', slug: 'related-2', date: '2024-01-03', excerpt: '' },
      { title: 'D', slug: 'related-3', date: '2024-01-04', excerpt: '' },
      { title: 'E', slug: 'related-4', date: '2024-01-05', excerpt: '' },
    ];
    mockFetch.mockResolvedValue(gqlSuccess({ posts: { nodes } }));

    const result = await getRelatedPosts('some-tag', 'current-post');

    expect(result).toHaveLength(3);
    expect(result.every((p) => p.slug !== 'current-post')).toBe(true);
  });
});

describe('getAdjacentPosts', () => {
  it('parses the date string and sends correct year/month/day variables', async () => {
    const dateStr = '2023-07-14T12:00:00.000Z';
    const parsed = new Date(dateStr);
    mockFetch.mockResolvedValue(
      gqlSuccess({ previousPost: { nodes: [] }, nextPost: { nodes: [] } }),
    );

    await getAdjacentPosts(dateStr);

    const body = JSON.parse((mockFetch.mock.calls[0][1] as RequestInit).body as string);
    expect(body.variables).toEqual({
      year: parsed.getFullYear(),
      month: parsed.getMonth() + 1,
      day: parsed.getDate(),
    });
  });

  it('returns null for both posts when the API returns empty node arrays', async () => {
    mockFetch.mockResolvedValue(
      gqlSuccess({ previousPost: { nodes: [] }, nextPost: { nodes: [] } }),
    );

    const result = await getAdjacentPosts('2023-07-14T12:00:00.000Z');
    expect(result).toEqual({ previousPost: null, nextPost: null });
  });
});

describe('getPostsByDate', () => {
  it('returns the queried month and year alongside the posts', async () => {
    const nodes = [{ title: 'Old post', slug: 'old', date: '2021-05-01' }];
    mockFetch.mockResolvedValue(gqlSuccess({ posts: { nodes } }));

    const result = await getPostsByDate(5, 2021);
    expect(result).toEqual({ posts: nodes, month: 5, year: 2021 });
  });
});

describe('getArchivePost', () => {
  it('falls back to the next year offset when the first query returns no posts', async () => {
    const nodes = [{ title: 'Old Post', slug: 'old', date: '2022-01-01' }];
    // offset 3 → empty; offset 2 → has posts
    mockFetch
      .mockResolvedValueOnce(gqlSuccess({ posts: { nodes: [] } }))
      .mockResolvedValueOnce(gqlSuccess({ posts: { nodes } }));

    const result = await getArchivePost();

    expect(result).not.toBeNull();
    expect(result!.yearsAgo).toBe(2);
    expect(result!.post.slug).toBe('old');
  });

  it('returns null when all year offsets return no posts', async () => {
    mockFetch.mockResolvedValue(gqlSuccess({ posts: { nodes: [] } }));

    const result = await getArchivePost();
    expect(result).toBeNull();
  });
});

describe('filterPostsByTag', () => {
  it('sends the tag as a GraphQL variable and returns the nodes array', async () => {
    const nodes = [
      {
        id: '1',
        title: 'Tagged Post',
        slug: 'tagged',
        date: '2024-01-01',
        excerpt: '',
      },
    ];
    mockFetch.mockResolvedValue(gqlSuccess({ posts: { nodes } }));

    const result = await filterPostsByTag('travel');

    expect(result).toEqual(nodes);
    const body = JSON.parse((mockFetch.mock.calls[0][1] as RequestInit).body as string);
    expect(body.variables).toEqual({ tag: 'travel' });
  });
});

describe('getPostsByTag', () => {
  it('sends the tag as a GraphQL variable and returns the nodes array', async () => {
    const nodes = [
      { id: '1', title: 'Tagged Post', slug: 'tagged', date: '2024-01-01', excerpt: '' },
    ];
    mockFetch.mockResolvedValue(gqlSuccess({ posts: { nodes } }));

    const result = await getPostsByTag('travel');

    expect(result).toEqual(nodes);
    const body = JSON.parse((mockFetch.mock.calls[0][1] as RequestInit).body as string);
    expect(body.variables).toEqual({ tag: 'travel' });
  });

  it('throws after exhausting retries when the WordPress API keeps failing', async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 502,
      statusText: 'Bad Gateway',
      headers: { get: () => 'text/html' },
      json: () => Promise.reject(new Error('should not be called')),
    });

    await expect(getPostsByTag('travel')).rejects.toThrow(/502/);
    expect(mockFetch).toHaveBeenCalledTimes(3);
  });
});

describe('getAllPostsForHome', () => {
  it('returns the posts edges and pageInfo from the API response', async () => {
    const edges = [{ node: { slug: 'a', title: 'A', excerpt: '', date: '2024-01-01' } }];
    const pageInfo = { hasNextPage: true, endCursor: 'cursor-1' };
    mockFetch.mockResolvedValue(gqlSuccess({ posts: { edges, pageInfo } }));

    const result = await getAllPostsForHome(false);

    expect(result).toEqual({ edges, pageInfo });
  });

  it('sends preview, onlyEnabled and after as GraphQL variables', async () => {
    mockFetch.mockResolvedValue(gqlSuccess({ posts: { edges: [], pageInfo: {} } }));

    await getAllPostsForHome(true, 'cursor-1');

    const body = JSON.parse((mockFetch.mock.calls[0][1] as RequestInit).body as string);
    expect(body.variables).toEqual({
      onlyEnabled: false,
      preview: true,
      after: 'cursor-1',
    });
  });

  it('propagates the error when the WordPress API request keeps failing', async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 500,
      statusText: 'Internal Server Error',
      headers: { get: () => 'text/html' },
      json: () => Promise.reject(new Error('should not be called')),
    });

    await expect(getAllPostsForHome(false)).rejects.toThrow(/500/);
    expect(mockFetch).toHaveBeenCalledTimes(3);
  });
});

describe('getAllTags', () => {
  it('filters out tags with no count and returns the rest sorted by count descending', async () => {
    const nodes = [
      { name: 'food', slug: 'food', count: 5 },
      { name: 'travel', slug: 'travel', count: 20 },
      { name: 'unused', slug: 'unused', count: null },
      { name: 'music', slug: 'music', count: 12 },
    ];
    mockFetch.mockResolvedValue(gqlSuccess({ tags: { nodes } }));

    const result = await getAllTags();

    expect(result).toEqual([
      { name: 'travel', slug: 'travel', count: 20 },
      { name: 'music', slug: 'music', count: 12 },
      { name: 'food', slug: 'food', count: 5 },
    ]);
    expect(result.find((t) => t.name === 'unused')).toBeUndefined();
  });
});

describe('getJamesImages', () => {
  it('sends first/after as GraphQL variables and returns the edges', async () => {
    const edges = [
      {
        node: {
          title: 'A photo',
          featuredImage: {
            node: {
              mediaDetails: { height: 100, width: 200, sizes: [] },
              sourceUrl: 'https://example.com/a.jpg',
              srcSet: '',
            },
          },
        },
      },
    ];
    mockFetch.mockResolvedValue(
      gqlSuccess({ jamesImages: { edges, pageInfo: { hasNextPage: false, endCursor: null } } }),
    );

    const result = await getJamesImages({ first: 5, after: 'cursor-1' });

    expect(result).toEqual({ edges, pageInfo: { hasNextPage: false, endCursor: null } });
    const body = JSON.parse((mockFetch.mock.calls[0][1] as RequestInit).body as string);
    expect(body.variables).toEqual({ first: 5, after: 'cursor-1' });
  });

  it('defaults first to 10 and after to null when called with no arguments', async () => {
    mockFetch.mockResolvedValue(
      gqlSuccess({ jamesImages: { edges: [], pageInfo: { hasNextPage: false, endCursor: null } } }),
    );

    await getJamesImages();

    const body = JSON.parse((mockFetch.mock.calls[0][1] as RequestInit).body as string);
    expect(body.variables).toEqual({ first: 10, after: null });
  });

  it('throws after exhausting retries when the WordPress GraphQL fetch keeps failing', async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 502,
      statusText: 'Bad Gateway',
      headers: { get: () => 'text/html' },
      json: () => Promise.reject(new Error('should not be called')),
    });

    await expect(getJamesImages()).rejects.toThrow(/502/);
    expect(mockFetch).toHaveBeenCalledTimes(3);
  });
});

describe('getTotalPostCount', () => {
  it('returns the integer parsed from the X-WP-Total response header', async () => {
    mockFetch.mockResolvedValueOnce({
      headers: { get: (h: string) => (h === 'X-WP-Total' ? '42' : null) },
    });

    const count = await getTotalPostCount();
    expect(count).toBe(42);
  });

  it('returns 0 when the fetch request throws a network error', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Network error'));

    const count = await getTotalPostCount();
    expect(count).toBe(0);
  });
});

describe('getFirstPost', () => {
  it('returns the posts edges from the API response', async () => {
    const edges = [{ node: { slug: 'a', title: 'A', date: '2024-01-01' } }];
    mockFetch.mockResolvedValue(gqlSuccess({ posts: { edges } }));

    const result = await getFirstPost();

    expect(result).toEqual({ edges });
  });

  it('propagates the error after exhausting retries when the API is unreachable', async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 503,
      statusText: 'Service Unavailable',
      headers: { get: () => 'text/html' },
      json: () => Promise.reject(new Error('should not be called')),
    });

    await expect(getFirstPost()).rejects.toThrow(/503/);
    expect(mockFetch).toHaveBeenCalledTimes(3);
  });
});

describe('getPostsByYear', () => {
  it('sends the year as a GraphQL variable and returns the posts nodes array', async () => {
    const nodes = [
      { id: '1', title: 'Year Post', slug: 'year-post', date: '2021-01-01', excerpt: '' },
    ];
    mockFetch.mockResolvedValue(gqlSuccess({ posts: { nodes } }));

    const result = await getPostsByYear(2021);

    expect(result).toEqual(nodes);
    const body = JSON.parse((mockFetch.mock.calls[0][1] as RequestInit).body as string);
    expect(body.variables).toEqual({ year: 2021 });
  });

  it('propagates the error after exhausting retries when the API is unreachable', async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 503,
      statusText: 'Service Unavailable',
      headers: { get: () => 'text/html' },
      json: () => Promise.reject(new Error('should not be called')),
    });

    await expect(getPostsByYear(2021)).rejects.toThrow(/503/);
    expect(mockFetch).toHaveBeenCalledTimes(3);
  });
});

describe('getPreviewPost', () => {
  it('sends the id and idType GraphQL variables and returns the post', async () => {
    const post = { databaseId: 42, slug: 'a-draft-post', status: 'draft' };
    mockFetch.mockResolvedValue(gqlSuccess({ post }));

    const result = await getPreviewPost('42');

    expect(result).toEqual(post);
    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(init.body as string);
    expect(body.variables).toEqual({ id: '42', idType: 'DATABASE_ID' });
  });

  it('defaults idType to DATABASE_ID but allows it to be overridden', async () => {
    mockFetch.mockResolvedValue(gqlSuccess({ post: null }));

    await getPreviewPost('a-slug', 'SLUG');

    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(init.body as string);
    expect(body.variables).toEqual({ id: 'a-slug', idType: 'SLUG' });
  });

  it('returns null when the API finds no matching post', async () => {
    mockFetch.mockResolvedValue(gqlSuccess({ post: null }));

    const result = await getPreviewPost('missing');

    expect(result).toBeNull();
  });

  it('propagates the error after exhausting retries when the API is unreachable', async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 503,
      statusText: 'Service Unavailable',
      headers: { get: () => 'text/html' },
      json: () => Promise.reject(new Error('should not be called')),
    });

    await expect(getPreviewPost('42')).rejects.toThrow(/503/);
    expect(mockFetch).toHaveBeenCalledTimes(3);
  });
});

describe('getPostDisplayInfo', () => {
  const buildPost = (slug: string, title: string) => ({
    slug,
    title,
    date: '2024-01-01',
    featuredImage: {
      node: {
        mediaDetails: { sizes: [], height: 100, width: 100 },
        srcSet: '',
        sourceUrl: `https://example.com/${slug}.jpg`,
      },
    },
  });

  it('fetches display info for each id and returns the results in order', async () => {
    const postA = buildPost('post-a', 'Post A');
    const postB = buildPost('post-b', 'Post B');
    mockFetch
      .mockResolvedValueOnce(gqlSuccess({ post: postA }))
      .mockResolvedValueOnce(gqlSuccess({ post: postB }));

    const result = await getPostDisplayInfo(['1', '2']);

    expect(result).toEqual([postA, postB]);
    expect(mockFetch).toHaveBeenCalledTimes(2);
    const firstBody = JSON.parse((mockFetch.mock.calls[0][1] as RequestInit).body as string);
    expect(firstBody.variables).toEqual({ id: '1', idType: 'DATABASE_ID' });
    const secondBody = JSON.parse((mockFetch.mock.calls[1][1] as RequestInit).body as string);
    expect(secondBody.variables).toEqual({ id: '2', idType: 'DATABASE_ID' });
  });

  it('propagates the error when the WordPress GraphQL fetch fails after exhausting retries', async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 502,
      statusText: 'Bad Gateway',
      headers: { get: () => 'text/html' },
      json: () => Promise.reject(new Error('should not be called')),
    });

    await expect(getPostDisplayInfo(['1'])).rejects.toThrow(/502/);
    expect(mockFetch).toHaveBeenCalledTimes(3);
  });
});

describe('getRandomImage', () => {
  it('sends the randomMonth and randomYear GraphQL variables and returns the image set', async () => {
    const edges = [{ node: { id: '1', title: 'A', srcSet: '', sourceUrl: 'a.jpg' } }];
    mockFetch.mockResolvedValue(gqlSuccess({ mediaItems: { edges } }));

    const result = await getRandomImage(6, 2024);

    expect(result).toEqual({ images: edges, randomMonth: 6, randomYear: 2024 });
    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(init.body as string);
    expect(body.variables).toEqual({ randomMonth: 6, randomYear: 2024 });
  });

  it('propagates the error after exhausting retries when the API is unreachable', async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 503,
      statusText: 'Service Unavailable',
      headers: { get: () => 'text/html' },
      json: () => Promise.reject(new Error('should not be called')),
    });

    await expect(getRandomImage(6, 2024)).rejects.toThrow(/503/);
    expect(mockFetch).toHaveBeenCalledTimes(3);
  });
});
