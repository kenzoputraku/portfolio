/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  images: { unoptimized: true },
  trailingSlash: true,
  // Uncomment and set if deploying to a project repo (not user page):
  // basePath: '/kenzo-portfolio',
  // assetPrefix: '/kenzo-portfolio/',
};

module.exports = nextConfig;
