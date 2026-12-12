import { PHASE_DEVELOPMENT_SERVER } from 'next/constants.js';

const basePath = '/portfolio';

/** @type {import('next').NextConfig} */
const shared = {
  images: { unoptimized: true },
  trailingSlash: true,
  basePath,
  assetPrefix: `${basePath}/`,
};

export default function nextConfig(phase) {
  if (phase !== PHASE_DEVELOPMENT_SERVER) return { ...shared, output: 'export' };

  return {
    ...shared,
    // Webpack and Turbopack generate incompatible server runtimes.
    distDir: process.env.TURBOPACK ? '.next-dev-turbo' : '.next-dev',
    async redirects() {
      return [{ source: '/', destination: `${basePath}/`, basePath: false, permanent: false }];
    },
  };
}
