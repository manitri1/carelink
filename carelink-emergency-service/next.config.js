/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: 'standalone', // Docker 최적화
  experimental: {
    instrumentationHook: true,
  },
};

module.exports = nextConfig;

