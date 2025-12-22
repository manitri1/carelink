/**
 * Geo-fence 개별 관리 API
 */
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  findGeofenceById,
  updateGeofence,
  deleteGeofence,
} from "@/lib/geofencing/db";

const GeofenceUpdateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  type: z.enum(["circle", "polygon"]).optional(),
  geometry: z.any().optional(),
  isActive: z.boolean().optional(),
  bufferDistance: z.number().min(0).max(1000).optional(),
});

/**
 * GET /api/v1/geofences/:id - Geo-fence 조회
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const geoFence = await findGeofenceById(id);
    
    if (!geoFence) {
      return NextResponse.json(
        { error: "Geo-fence not found" },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      geoFence,
    });
  } catch (error) {
    console.error("[Geo-fence API] Error fetching geofence:", error);
    return NextResponse.json(
      { error: "Failed to fetch geofence" },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/v1/geofences/:id - Geo-fence 수정
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const body = await request.json();
    const validated = GeofenceUpdateSchema.parse(body);
    
    const geoFence = await updateGeofence(id, validated);
    
    if (!geoFence) {
      return NextResponse.json(
        { error: "Geo-fence not found" },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      geoFence,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request data", details: error.errors },
        { status: 400 }
      );
    }
    
    console.error("[Geo-fence API] Error updating geofence:", error);
    return NextResponse.json(
      { error: "Failed to update geofence" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/v1/geofences/:id - Geo-fence 삭제
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const success = await deleteGeofence(id);
    
    if (!success) {
      return NextResponse.json(
        { error: "Geo-fence not found" },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    console.error("[Geo-fence API] Error deleting geofence:", error);
    return NextResponse.json(
      { error: "Failed to delete geofence" },
      { status: 500 }
    );
  }
}

