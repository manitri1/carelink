/**
 * 긴급 신고 상세 API
 */
import { NextRequest, NextResponse } from "next/server";
import { findEmergencyReportById } from "@/lib/emergency/db";

/**
 * GET /api/v1/reports/:id - 긴급 신고 상세 조회
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const report = await findEmergencyReportById(id);
    
    if (!report) {
      return NextResponse.json(
        { error: "Report not found" },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      report,
    });
  } catch (error) {
    console.error("[Reports API] Error fetching report:", error);
    return NextResponse.json(
      { error: "Failed to fetch report" },
      { status: 500 }
    );
  }
}

