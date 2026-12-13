import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'export',
  images: {
    unoptimized: true,
  },
  transpilePackages: [
    '@halden-studio/shared-types',
    '@halden-studio/config-schema',
    '@halden-studio/core',
    '@halden-studio/industries',
  ],
};

export default nextConfig;
