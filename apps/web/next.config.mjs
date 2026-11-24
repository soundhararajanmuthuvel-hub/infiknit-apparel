/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  transpilePackages: ['@infiknit/shared', '@infiknit/database'],
  images: {
    formats: ['image/avif', 'image/webp']
  }
};

export default nextConfig;
