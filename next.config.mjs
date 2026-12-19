/** @type {import('next').NextConfig} */
const longCache = [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }];
const nextConfig = {
  distDir: process.env.NEXT_DIST || '.next',
  images: { unoptimized: true },
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      { source: '/img/:path*', headers: longCache },
      { source: '/tex/:path*', headers: longCache },
    ];
  },
};
export default nextConfig;
