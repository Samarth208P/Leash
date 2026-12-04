import type { NextConfig } from 'next';
const config: NextConfig = {
  transpilePackages: ['@leash/shared'],
  agentRules: false,
  experimental: { agentUpgrade: false },
};
export default config;
