import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: [
    '@halden-studio/shared-types',
    '@halden-studio/config-schema',
    '@halden-studio/core',
  ],
};

export default nextConfig;
