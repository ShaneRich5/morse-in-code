import type { NextConfig } from 'next';

const basePath = '/morse-in-code';

const nextConfig: NextConfig = {
  // GitHub Pages serves files, not a Node server, from a folder named after the repo.
  output: 'export',
  basePath,
  trailingSlash: true,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};

export default nextConfig;
