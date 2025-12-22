/**
 * 긴급 신고 상태 업데이트 API
 */
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { updateEmergencyReportStatus, findEmergencyReportById } from "@/lib/emergency/db";
import { submitToControlCenter } from "@/lib/emergency/control-center";

const UpdateStatusSchema = z.object({
  status: z.enum(["pending", "submitted", "in_progress", "completed", "cancelled"]),
  controlCenterReportId: z.string().optional(),
});

/**
 * PUT /api/v1/reports/:id/status - 긴급 신고 상태 업데이트
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validatedData = UpdateStatusSchema.parse(body);
    
    // 상태가 "submitted"이고 controlCenterReportId가 없으면 관제센터에 제출
    if (validatedData.status === "submitted" && !validatedData.controlCenterReportId) {
      const report = await findEmergencyReportById(id);
      if (report) {
        try {
          const controlCenterReportId = await submitToControlCenter(report);
          validatedData.controlCenterReportId = controlCenterReportId;
        } catch (error) {
          console.error("[Reports API] Failed to submit to control center:", error);
        }
      }
    }
    
    const updatedReport = await updateEmergencyReportStatus(id, validatedData);
    
    return NextResponse.json({
      success: true,
      report: updatedReport,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request data", details: error.errors },
        { status: 400 }
      );
    }
    
    console.error("[Reports API] Error updating report status:", error);
    return NextResponse.json(
      { error: "Failed to update report status" },
      { status: 500 }
    );
  }
}

