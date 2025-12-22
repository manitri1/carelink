/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: 'standalone', // Docker 최적화
  experimental: {
    instrumentationHook: true, // instrumentation.ts 활성화
  },
};

module.exports = nextConfig;

