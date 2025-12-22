/**
 * 이벤트 구독자 초기화 API
 * (서비스 시작 시 자동 호출)
 */
import { NextResponse } from "next/server";
import { startGeofencingWorker } from "@/lib/events/subscriber";

let workerStarted = false;

/**
 * GET /api/init - 이벤트 구독자 초기화
 */
export async function GET() {
  try {
    if (!workerStarted) {
      await startGeofencingWorker();
      workerStarted = true;
    }
    
    return NextResponse.json({
      success: true,
      message: "Geo-fencing worker started",
    });
  } catch (error) {
    console.error("[Init API] Failed to start worker:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

