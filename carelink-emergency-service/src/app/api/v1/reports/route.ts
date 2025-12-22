/**
 * 긴급 신고 API
 */
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  createEmergencyReport,
  findEmergencyReports,
} from "@/lib/emergency/db";
import { submitToControlCenter } from "@/lib/emergency/control-center";
import type { CreateReportRequest } from "@/lib/types/emergency";

const CreateReportSchema = z.object({
  patientId: z.string().uuid(),
  userId: z.string().uuid(),
  triggerType: z.enum(["manual", "geofence_exit", "ai_high_risk"]),
  location: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    accuracy: z.number().min(0).optional(),
  }),
  riskScore: z.number().min(0).max(1).optional(),
  description: z.string().max(1000).optional(),
});

/**
 * GET /api/v1/reports - 긴급 신고 목록 조회
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const patientId = searchParams.get("patientId");
    const userId = searchParams.get("userId");
    const status = searchParams.get("status");
    const limit = parseInt(searchParams.get("limit") || "100", 10);
    
    const reports = await findEmergencyReports(
      patientId || undefined,
      userId || undefined,
      status || undefined,
      limit
    );
    
    return NextResponse.json({
      success: true,
      reports,
    });
  } catch (error) {
    console.error("[Reports API] Error fetching reports:", error);
    return NextResponse.json(
      { error: "Failed to fetch reports" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/v1/reports - 긴급 신고 생성
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = CreateReportSchema.parse(body);
    
    const report = await createEmergencyReport(validatedData);
    
    // 수동 신고인 경우 관제센터에 즉시 제출
    if (validatedData.triggerType === "manual") {
      try {
        const controlCenterReportId = await submitToControlCenter(report);
        // 상태 업데이트는 별도 API로 처리
        console.log("[Reports API] Report submitted to control center", {
          reportId: report.id,
          controlCenterReportId,
        });
      } catch (error) {
        console.error("[Reports API] Failed to submit to control center:", error);
      }
    }
    
    return NextResponse.json({
      success: true,
      report,
    }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request data", details: error.errors },
        { status: 400 }
      );
    }
    
    console.error("[Reports API] Error creating report:", error);
    return NextResponse.json(
      { error: "Failed to create report" },
      { status: 500 }
    );
  }
}

