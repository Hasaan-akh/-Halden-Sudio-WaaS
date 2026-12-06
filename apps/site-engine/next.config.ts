import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: [
    '@halden-studio/shared-types',
    '@halden-studio/config-schema',
  ],
};

export default nextConfig;
