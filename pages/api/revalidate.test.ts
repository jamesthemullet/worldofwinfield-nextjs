import type { NextApiRequest, NextApiResponse } from 'next';
import handler from './revalidate';

const SECRET = 'test-revalidate-secret';

function createMockReq(opts: Partial<NextApiRequest> = {}): NextApiRequest {
  return { method: 'GET', query: {}, headers: {}, body: undefined, ...opts } as NextApiRequest;
}

function createMockRes() {
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    setHeader: jest.fn(),
    revalidate: jest.fn().mockResolvedValue(undefined),
  };
  return res as unknown as NextApiResponse & typeof res;
}

describe('/api/revalidate', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv, REVALIDATE_SECRET: SECRET };
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    process.env = originalEnv;
    jest.restoreAllMocks();
  });

  it('rejects methods other than GET and POST', async () => {
    const res = createMockRes();
    await handler(createMockReq({ method: 'DELETE' }), res);
    expect(res.status).toHaveBeenCalledWith(405);
    expect(res.revalidate).not.toHaveBeenCalled();
  });

  it('returns 401 when REVALIDATE_SECRET is not set', async () => {
    delete process.env.REVALIDATE_SECRET;
    const res = createMockRes();
    await handler(createMockReq({ query: { secret: SECRET, slug: 'my-post' } }), res);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.revalidate).not.toHaveBeenCalled();
  });

  it('returns 401 for a wrong secret', async () => {
    const res = createMockRes();
    await handler(createMockReq({ query: { secret: 'nope', slug: 'my-post' } }), res);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.revalidate).not.toHaveBeenCalled();
  });

  it('returns 400 for a missing or invalid slug', async () => {
    for (const slug of [undefined, '../etc', 'a/b']) {
      const res = createMockRes();
      const query = slug ? { secret: SECRET, slug } : { secret: SECRET };
      await handler(createMockReq({ query }), res);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.revalidate).not.toHaveBeenCalled();
    }
  });

  it('revalidates the post and listing pages from a GET with the secret in the query', async () => {
    const res = createMockRes();
    await handler(createMockReq({ query: { secret: SECRET, slug: 'my-post' } }), res);
    expect(res.revalidate.mock.calls.map(([p]) => p)).toEqual(['/my-post', '/', '/blog', '/tags']);
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it('revalidates tag pages from a POST with the secret in a header', async () => {
    const res = createMockRes();
    await handler(
      createMockReq({
        method: 'POST',
        headers: { 'x-revalidate-secret': SECRET },
        body: { slug: 'my-post', tags: ['travel', 'bad/tag', 'beer'] },
      }),
      res,
    );
    expect(res.revalidate.mock.calls.map(([p]) => p)).toEqual([
      '/my-post',
      '/',
      '/blog',
      '/tags',
      '/tags/travel',
      '/tags/beer',
    ]);
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it('returns 500 when a revalidation fails', async () => {
    const res = createMockRes();
    res.revalidate.mockRejectedValueOnce(new Error('boom'));
    await handler(createMockReq({ query: { secret: SECRET, slug: 'my-post' } }), res);
    expect(res.status).toHaveBeenCalledWith(500);
  });
});
