/**
 * 경보 로그 API
 */
import { NextRequest, NextResponse } from "next/server";
import { findGeofenceAlerts } from "@/lib/geofencing/db";

/**
 * GET /api/v1/alerts - 경보 로그 조회
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const patientId = searchParams.get("patientId");
    const geoFenceId = searchParams.get("geoFenceId");
    const limit = parseInt(searchParams.get("limit") || "100", 10);
    
    const alerts = await findGeofenceAlerts(
      patientId || undefined,
      geoFenceId || undefined,
      limit
    );
    
    return NextResponse.json({
      success: true,
      alerts,
    });
  } catch (error) {
    console.error("[Alerts API] Error fetching alerts:", error);
    return NextResponse.json(
      { error: "Failed to fetch alerts" },
      { status: 500 }
    );
  }
}

