if (!process.env.WORDPRESS_API_URL) {
  throw new Error(`
    Please provide a valid WordPress instance URL.
    Add to your environment variables WORDPRESS_API_URL.
  `);
}

const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  transpilePackages: [
    'd3-array',
    'd3-color',
    'd3-dispatch',
    'd3-drag',
    'd3-ease',
    'd3-geo',
    'd3-interpolate',
    'd3-selection',
    'd3-timer',
    'd3-transition',
    'd3-zoom',
    'internmap',
    // sanitize-html 2.18+ require()s the ESM-only htmlparser2 12, which Vercel's runtime can't load,
    // and webpack (the Cloudflare build) refuses to leave ESM external. Bundle the whole chain.
    'sanitize-html',
    'htmlparser2',
    'domhandler',
    'domutils',
    'dom-serializer',
    'domelementtype',
    'entities',
  ],
  // Webpack (the Cloudflare build) throws on any require() of an ESM package before it checks
  // transpilePackages. 'loose' skips that throw, so the packages above get bundled instead.
  // Turbopack rejects 'loose', and Next sets TURBOPACK before loading this file when it's in use.
  ...(process.env.TURBOPACK ? {} : { experimental: { esmExternals: 'loose' } }),
  images: {
    loader: 'custom',
    loaderFile: './lib/imageLoader.ts',
    minimumCacheTTL: 2592000,
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com https://vercel.live https://embed-cdn.gettyimages.com",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: https:",
              "media-src 'self' https:",
              "font-src 'self'",
              "connect-src 'self' https://*.google-analytics.com https://vercel.live https://sheets.googleapis.com wss://worldofwinfield-nextjs-production.up.railway.app",
              'frame-src https:',
              "frame-ancestors 'none'",
            ].join('; '),
          },
        ],
      },
      {
        source: '/fonts/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/_next/static/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/icons/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, stale-while-revalidate=604800',
          },
        ],
      },
    ];
  },
};

module.exports = withBundleAnalyzer(nextConfig);
