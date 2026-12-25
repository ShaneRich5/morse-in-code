import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // GitHub Pages serves files, not a Node server, from a folder named after the repo.
  output: 'export',
  basePath: '/morse-in-code',
  trailingSlash: true,
};

export default nextConfig;
