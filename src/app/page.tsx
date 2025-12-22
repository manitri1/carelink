'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { MainLayout } from '@/components/layout/main-layout';
import { useAuthStore } from '@/store/auth-store';
import { Brain, MapPin, Users, Shield, ArrowRight } from 'lucide-react';

const features = [
  {
    title: 'AI 기반 실시간 배회 패턴 예측',
    description: '환자 이동 로그를 시계열 분석하여 비정상 이동을 감지하고 실종을 사전에 예방합니다.',
    icon: Brain,
    color: 'text-primary',
  },
  {
    title: '저비용 장수명 위치 추적',
    description: 'BLE/LoRa 기반 초저전력 스마트 태그로 배터리 교체 없이 6개월 이상 지속 추적이 가능합니다.',
    icon: MapPin,
    color: 'text-secondary-500',
  },
  {
    title: '지역사회 협력 네트워크',
    description: '인근 사용자들에게 익명으로 실시간 제보를 요청하여 실종자를 조기 발견할 수 있습니다.',
    icon: Users,
    color: 'text-accent-500',
  },
];

export default function HomePage() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuthStore();

  // 미들웨어에서 로그인된 사용자를 /dashboard로 리다이렉트하므로
  // 클라이언트 측에서는 쿠키와 스토어 상태를 모두 확인
  useEffect(() => {
    if (isLoading) return; // 로딩 중이면 대기

    // 클라이언트에서만 실행
    if (typeof window === 'undefined') return;

    // 쿠키 확인 (미들웨어가 확인하는 것과 동일)
    const cookieToken = document.cookie
      .split('; ')
      .find(row => row.startsWith('auth-token='))
      ?.split('=')[1];

    // 쿠키에 토큰이 있고 클라이언트 스토어도 인증된 상태면 대시보드로 리다이렉트
    // 미들웨어가 리다이렉트하지 못한 경우를 대비 (쿠키 동기화 타이밍 문제)
    if (cookieToken && isAuthenticated) {
      // 약간의 지연 후 리다이렉트 (미들웨어 리다이렉트와 충돌 방지)
      const timer = setTimeout(() => {
        router.replace('/dashboard');
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isAuthenticated, isLoading, router]);

  // 로그인된 사용자는 대시보드로 리다이렉트되므로 여기서는 로그인 안 된 사용자만 표시
  const handleGetStarted = () => {
    if (isAuthenticated) {
      router.replace('/dashboard');
    } else {
      router.push('/auth/register');
    }
  };

  // 애니메이션 variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
        delayChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
        ease: [0.22, 1, 0.36, 1],
      },
    },
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 50 },
    visible: (index: number) => ({
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
        delay: index * 0.1,
        ease: [0.22, 1, 0.36, 1],
      },
    }),
    hover: {
      y: -8,
      transition: {
        duration: 0.3,
        ease: [0.22, 1, 0.36, 1],
      },
    },
  };

  return (
    <MainLayout showSidebar={false}>
      <div className="flex flex-col">
        {/* Hero Section */}
        <section className="relative w-full overflow-hidden">
          <motion.div
            className="relative h-[400px] md:h-[600px] lg:h-[800px]"
            initial={{ scale: 1.1 }}
            animate={{ scale: 1 }}
            transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <Image
              src="https://picsum.photos/1920/800"
              alt="CareLink Hero"
              fill
              className="object-cover"
              priority
            />
            <motion.div
              className="absolute inset-0 bg-gradient-to-r from-black/60 to-black/40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8 }}
            />
            <div className="container relative z-10 flex h-full items-center">
              <motion.div
                className="max-w-2xl space-y-6 text-white"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
              >
                <motion.h1
                  className="text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl"
                  variants={itemVariants}
                >
                  AI 기반 치매 실종 예방·구조 플랫폼
                </motion.h1>
                <motion.p
                  className="text-lg md:text-xl text-gray-200"
                  variants={itemVariants}
                >
                  실시간 위치 기반 보호 시스템으로 안전을 지킵니다.
                  AI 예측을 통한 조기 대응과 사회적 안전망을 통한 공동 대응을 제공합니다.
                </motion.p>
                <motion.div
                  className="flex flex-col gap-4 sm:flex-row"
                  variants={itemVariants}
                >
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Button 
                      size="lg" 
                      onClick={handleGetStarted}
                      className="bg-primary-500 hover:bg-primary-700"
                    >
                      {isAuthenticated ? '대시보드로 이동' : '시작하기'}
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </motion.div>
                  {!isAuthenticated && (
                    <motion.div
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <Button size="lg" variant="outline" asChild className="bg-white/10 text-white hover:bg-white/20">
                        <Link href="/auth/login">로그인</Link>
                      </Button>
                    </motion.div>
                  )}
                </motion.div>
              </motion.div>
            </div>
          </motion.div>
        </section>

        {/* Features Section */}
        <section className="container py-16 md:py-24">
          <motion.div
            className="mb-12 text-center"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-100px' }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
              주요 기능
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              치매 환자 실종 예방을 위한 핵심 기능을 제공합니다
            </p>
          </motion.div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={index}
                  custom={index}
                  variants={cardVariants}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, margin: '-50px' }}
                  whileHover="hover"
                >
                  <Card className="h-full transition-shadow hover:shadow-xl cursor-pointer">
                    <CardHeader>
                      <motion.div
                        className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10"
                        whileHover={{ rotate: 360, scale: 1.1 }}
                        transition={{ duration: 0.5 }}
                      >
                        <Icon className={`h-6 w-6 ${feature.color}`} />
                      </motion.div>
                      <CardTitle>{feature.title}</CardTitle>
                      <CardDescription>{feature.description}</CardDescription>
                    </CardHeader>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* CTA Section */}
        <section className="bg-primary/5 py-16 md:py-24">
          <div className="container">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, margin: '-100px' }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            >
              <Card className="border-primary/20 bg-primary/5">
                <CardHeader className="text-center">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.2 }}
                  >
                    <CardTitle className="text-3xl md:text-4xl">
                      지금 바로 시작하세요
                    </CardTitle>
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.3 }}
                  >
                    <CardDescription className="text-lg">
                      무료로 계정을 생성하고 치매 환자 보호 서비스를 시작할 수 있습니다.
                    </CardDescription>
                  </motion.div>
                </CardHeader>
                <CardContent className="flex justify-center">
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.4 }}
                  >
                    <Button 
                      size="lg" 
                      onClick={handleGetStarted}
                      className="bg-primary-500 hover:bg-primary-700"
                    >
                      {isAuthenticated ? '대시보드로 이동' : '무료로 시작하기'}
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </motion.div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </section>
      </div>
    </MainLayout>
  );
}
