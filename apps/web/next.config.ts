import type { NextConfig } from 'next';
const config: NextConfig = {
  transpilePackages: ['@leash/shared', '@leash/github'],
  agentRules: false,
  experimental: { agentUpgrade: false },
  // Setup links are capabilities: keep them out of caches, referrers and search indexes.
  async headers() {
    return [
      {
        source: '/:area(participant|dashboard)/:path*',
        headers: [
          { key: 'Cache-Control', value: 'no-store' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
        ],
      },
      {
        source: '/github/:path*',
        headers: [
          { key: 'Cache-Control', value: 'no-store' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      },
    ];
  },
};
export default config;
