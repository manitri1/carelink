/**
 * 위치 이탈 체크 API
 */
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { findActiveGeofencesByPatientId } from "@/lib/geofencing/db";
import { findExitedGeofences } from "@/lib/geofencing/engine";

const CheckRequestSchema = z.object({
  patientId: z.string().uuid(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  accuracy: z.number().min(0).max(1000).optional(),
});

/**
 * POST /api/v1/check - 위치 이탈 체크
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = CheckRequestSchema.parse(body);
    
    // 환자의 활성화된 Geo-fence 조회
    const geoFences = await findActiveGeofencesByPatientId(validated.patientId);
    
    if (geoFences.length === 0) {
      return NextResponse.json({
        success: true,
        exited: false,
        message: "No active geofences found",
      });
    }
    
    // 이탈한 Geo-fence 찾기
    const exited = await findExitedGeofences(
      geoFences,
      validated.latitude,
      validated.longitude,
      validated.accuracy
    );
    
    return NextResponse.json({
      success: true,
      exited: exited.length > 0,
      exitedGeofences: exited.map(({ geoFence, distance }) => ({
        geoFenceId: geoFence.id,
        name: geoFence.name,
        distance,
      })),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request data", details: error.errors },
        { status: 400 }
      );
    }
    
    console.error("[Check API] Error checking geofence exit:", error);
    return NextResponse.json(
      { error: "Failed to check geofence exit" },
      { status: 500 }
    );
  }
}

