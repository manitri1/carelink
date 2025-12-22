/**
 * 긴급 신고 취소 API
 */
import { NextRequest, NextResponse } from "next/server";
import { cancelEmergencyReport } from "@/lib/emergency/db";

/**
 * POST /api/v1/reports/:id/cancel - 긴급 신고 취소
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const cancelledReport = await cancelEmergencyReport(id);
    
    return NextResponse.json({
      success: true,
      report: cancelledReport,
    });
  } catch (error) {
    console.error("[Reports API] Error cancelling report:", error);
    return NextResponse.json(
      { error: "Failed to cancel report" },
      { status: 500 }
    );
  }
}

