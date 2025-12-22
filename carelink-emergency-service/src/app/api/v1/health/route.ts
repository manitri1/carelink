/**
 * 헬스 체크 API
 */
import { NextResponse } from "next/server";
import { config } from "@/lib/config";

/**
 * GET /api/v1/health - 헬스 체크
 */
export async function GET() {
  return NextResponse.json({
    status: "healthy",
    service: config.app.name,
    version: config.app.version,
    timestamp: new Date().toISOString(),
  });
}

