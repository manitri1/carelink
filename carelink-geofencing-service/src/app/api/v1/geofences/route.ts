/**
 * Geo-fence 관리 API
 */
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  findActiveGeofencesByPatientId,
  createGeofence,
  updateGeofence,
  deleteGeofence,
  findGeofenceById,
} from "@/lib/geofencing/db";
import type { GeoFence } from "@/lib/types/geofence";

const GeofenceCreateSchema = z.object({
  patientId: z.string().uuid(),
  userId: z.string().uuid(),
  name: z.string().min(1).max(100),
  type: z.enum(["circle", "polygon"]),
  geometry: z.any(), // GeoJSON.Geometry
  isActive: z.boolean().default(true),
  bufferDistance: z.number().min(0).max(1000).optional(),
});

const GeofenceUpdateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  type: z.enum(["circle", "polygon"]).optional(),
  geometry: z.any().optional(),
  isActive: z.boolean().optional(),
  bufferDistance: z.number().min(0).max(1000).optional(),
});

/**
 * GET /api/v1/geofences - Geo-fence 목록 조회
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const patientId = searchParams.get("patientId");
    
    if (!patientId) {
      return NextResponse.json(
        { error: "patientId is required" },
        { status: 400 }
      );
    }
    
    const geoFences = await findActiveGeofencesByPatientId(patientId);
    
    return NextResponse.json({
      success: true,
      geoFences,
    });
  } catch (error) {
    console.error("[Geo-fence API] Error fetching geofences:", error);
    return NextResponse.json(
      { error: "Failed to fetch geofences" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/v1/geofences - Geo-fence 생성
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = GeofenceCreateSchema.parse(body);
    
    const geoFence = await createGeofence({
      patientId: validated.patientId,
      userId: validated.userId,
      name: validated.name,
      type: validated.type,
      geometry: validated.geometry,
      isActive: validated.isActive,
      bufferDistance: validated.bufferDistance,
    } as Omit<GeoFence, "id" | "createdAt" | "updatedAt">);
    
    return NextResponse.json(
      {
        success: true,
        geoFence,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request data", details: error.errors },
        { status: 400 }
      );
    }
    
    console.error("[Geo-fence API] Error creating geofence:", error);
    return NextResponse.json(
      { error: "Failed to create geofence" },
      { status: 500 }
    );
  }
}

