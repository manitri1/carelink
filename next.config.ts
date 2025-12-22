import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        hostname: '**',
      },
    ],
  },
  // 서버 사이드 전용 패키지 설정
  serverExternalPackages: ['redis'],
  // Turbopack을 사용 중이므로 webpack 설정은 적용되지 않음
  // Fast Refresh는 Turbopack이 자동으로 최적화함
};

export default nextConfig;
