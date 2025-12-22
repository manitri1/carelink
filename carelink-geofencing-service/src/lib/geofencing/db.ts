/**
 * Geo-fence 데이터베이스 연동
 */
import { createClient } from "@supabase/supabase-js";
import { config } from "@/lib/config";
import type { GeoFence, GeofenceAlert } from "@/lib/types/geofence";

if (!config.database.supabaseUrl || !config.database.supabaseKey) {
  throw new Error("Supabase URL and Key must be set");
}

const supabase = createClient(config.database.supabaseUrl, config.database.supabaseKey);

/**
 * 환자별 활성화된 Geo-fence 조회
 */
export async function findActiveGeofencesByPatientId(
  patientId: string
): Promise<GeoFence[]> {
  try {
    const { data, error } = await supabase
      .from("geo_fences")
      .select("*")
      .eq("patient_id", patientId)
      .eq("is_active", true)
      .order("created_at", { ascending: false });
    
    if (error) {
      console.error("[Geo-fencing DB] Error fetching geofences:", error);
      throw error;
    }
    
    return (data || []).map(convertToGeoFence);
  } catch (error) {
    console.error("[Geo-fencing DB] Failed to fetch geofences:", error);
    return [];
  }
}

/**
 * Geo-fence 조회
 */
export async function findGeofenceById(id: string): Promise<GeoFence | null> {
  try {
    const { data, error } = await supabase
      .from("geo_fences")
      .select("*")
      .eq("id", id)
      .single();
    
    if (error) {
      if (error.code === "PGRST116") {
        return null; // Not found
      }
      console.error("[Geo-fencing DB] Error fetching geofence:", error);
      throw error;
    }
    
    return data ? convertToGeoFence(data) : null;
  } catch (error) {
    console.error("[Geo-fencing DB] Failed to fetch geofence:", error);
    return null;
  }
}

/**
 * Geo-fence 생성
 */
export async function createGeofence(geoFence: Omit<GeoFence, "id" | "createdAt" | "updatedAt">): Promise<GeoFence> {
  try {
    const { data, error } = await supabase
      .from("geo_fences")
      .insert({
        patient_id: geoFence.patientId,
        user_id: geoFence.userId,
        name: geoFence.name,
        type: geoFence.type,
        geometry: geoFence.geometry,
        is_active: geoFence.isActive,
        buffer_distance: geoFence.bufferDistance || 10,
      })
      .select()
      .single();
    
    if (error) {
      console.error("[Geo-fencing DB] Error creating geofence:", error);
      throw error;
    }
    
    return convertToGeoFence(data);
  } catch (error) {
    console.error("[Geo-fencing DB] Failed to create geofence:", error);
    throw error;
  }
}

/**
 * Geo-fence 수정
 */
export async function updateGeofence(
  id: string,
  updates: Partial<GeoFence>
): Promise<GeoFence | null> {
  try {
    const updateData: any = {};
    
    if (updates.name !== undefined) updateData.name = updates.name;
    if (updates.type !== undefined) updateData.type = updates.type;
    if (updates.geometry !== undefined) updateData.geometry = updates.geometry;
    if (updates.isActive !== undefined) updateData.is_active = updates.isActive;
    if (updates.bufferDistance !== undefined) updateData.buffer_distance = updates.bufferDistance;
    
    const { data, error } = await supabase
      .from("geo_fences")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();
    
    if (error) {
      console.error("[Geo-fencing DB] Error updating geofence:", error);
      throw error;
    }
    
    return data ? convertToGeoFence(data) : null;
  } catch (error) {
    console.error("[Geo-fencing DB] Failed to update geofence:", error);
    return null;
  }
}

/**
 * Geo-fence 삭제
 */
export async function deleteGeofence(id: string): Promise<boolean> {
  try {
    const { error } = await supabase
      .from("geo_fences")
      .delete()
      .eq("id", id);
    
    if (error) {
      console.error("[Geo-fencing DB] Error deleting geofence:", error);
      throw error;
    }
    
    return true;
  } catch (error) {
    console.error("[Geo-fencing DB] Failed to delete geofence:", error);
    return false;
  }
}

/**
 * 경보 로그 저장
 */
export async function saveGeofenceAlert(alert: Omit<GeofenceAlert, "id">): Promise<GeofenceAlert> {
  try {
    const { data, error } = await supabase
      .from("geofence_alerts")
      .insert({
        patient_id: alert.patientId,
        geo_fence_id: alert.geoFenceId,
        alert_type: alert.alertType,
        latitude: alert.latitude,
        longitude: alert.longitude,
        distance: alert.distance,
        timestamp: alert.timestamp.toISOString(),
        notification_sent: alert.notificationSent,
        notification_channels: alert.notificationChannels || [],
      })
      .select()
      .single();
    
    if (error) {
      console.error("[Geo-fencing DB] Error saving alert:", error);
      throw error;
    }
    
    return convertToGeofenceAlert(data);
  } catch (error) {
    console.error("[Geo-fencing DB] Failed to save alert:", error);
    throw error;
  }
}

/**
 * 경보 로그 조회
 */
export async function findGeofenceAlerts(
  patientId?: string,
  geoFenceId?: string,
  limit: number = 100
): Promise<GeofenceAlert[]> {
  try {
    let query = supabase
      .from("geofence_alerts")
      .select("*")
      .order("timestamp", { ascending: false })
      .limit(limit);
    
    if (patientId) {
      query = query.eq("patient_id", patientId);
    }
    
    if (geoFenceId) {
      query = query.eq("geo_fence_id", geoFenceId);
    }
    
    const { data, error } = await query;
    
    if (error) {
      console.error("[Geo-fencing DB] Error fetching alerts:", error);
      throw error;
    }
    
    return (data || []).map(convertToGeofenceAlert);
  } catch (error) {
    console.error("[Geo-fencing DB] Failed to fetch alerts:", error);
    return [];
  }
}

/**
 * 데이터베이스 레코드를 GeoFence 객체로 변환
 */
function convertToGeoFence(data: any): GeoFence {
  return {
    id: data.id,
    patientId: data.patient_id,
    userId: data.user_id,
    name: data.name,
    type: data.type,
    geometry: data.geometry,
    isActive: data.is_active,
    bufferDistance: data.buffer_distance,
    createdAt: new Date(data.created_at),
    updatedAt: new Date(data.updated_at),
  };
}

/**
 * 데이터베이스 레코드를 GeofenceAlert 객체로 변환
 */
function convertToGeofenceAlert(data: any): GeofenceAlert {
  return {
    id: data.id,
    patientId: data.patient_id,
    geoFenceId: data.geo_fence_id,
    alertType: data.alert_type,
    latitude: data.latitude,
    longitude: data.longitude,
    distance: data.distance,
    timestamp: new Date(data.timestamp),
    notificationSent: data.notification_sent,
    notificationChannels: data.notification_channels || [],
  };
}

