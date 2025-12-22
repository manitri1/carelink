/**
 * 마이크로 서비스 통신 상태 검증 API
 */
import { NextResponse } from "next/server";
import { getRedisClient } from "@/lib/redis/client";

export async function GET() {
  try {
    const redisClient = await getRedisClient();
    
    // Redis 연결 확인
    await redisClient.ping();
    
    // AI 서비스 상태 확인
    const aiServiceUrl = process.env.NEXT_PUBLIC_AI_SERVICE_URL || "http://localhost:3001";
    let aiServiceStatus = "unknown";
    let aiServiceError: string | null = null;
    
    try {
      const response = await fetch(`${aiServiceUrl}/health`, {
        method: "GET",
        signal: AbortSignal.timeout(5000), // 5초 타임아웃
      });
      
      if (response.ok) {
        aiServiceStatus = "healthy";
      } else {
        aiServiceStatus = "unhealthy";
        aiServiceError = `HTTP ${response.status}`;
      }
    } catch (error) {
      aiServiceStatus = "unreachable";
      aiServiceError = error instanceof Error ? error.message : "Unknown error";
    }
    
    return NextResponse.json({
      status: "ok",
      services: {
        redis: {
          status: "connected",
          url: process.env.REDIS_URL || "redis://localhost:6379",
        },
        aiService: {
          status: aiServiceStatus,
          url: aiServiceUrl,
          error: aiServiceError,
        },
      },
      events: {
        locationReceived: {
          published: true, // 메인 플랫폼에서 발행
          subscribed: ["carelink-ai-service", "carelink-geofencing-service"],
        },
        aiPrediction: {
          published: "carelink-ai-service",
          subscribed: ["carelink-emergency-service", "carelink-main-platform"],
        },
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

