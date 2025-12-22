/**
 * Geo-fencing 엔진
 */
import * as turf from "@turf/turf";
import type { GeoFence, CircleGeoFence, PolygonGeoFence } from "@/lib/types/geofence";
import { config } from "@/lib/config";

/**
 * 위치가 Geo-fence 경계를 벗어났는지 확인
 */
export async function checkGeofenceExit(
  geoFence: GeoFence,
  latitude: number,
  longitude: number,
  accuracy?: number
): Promise<{ exited: boolean; distance: number }> {
  const bufferDistance = geoFence.bufferDistance || config.geofencing.defaultBufferDistance;
  
  if (geoFence.type === "circle") {
    return checkCircleExit(geoFence as CircleGeoFence, latitude, longitude, accuracy, bufferDistance);
  } else {
    return checkPolygonExit(geoFence as PolygonGeoFence, latitude, longitude, accuracy, bufferDistance);
  }
}

/**
 * Circle 타입 Geo-fence 이탈 확인
 */
function checkCircleExit(
  geoFence: CircleGeoFence,
  latitude: number,
  longitude: number,
  accuracy: number = 0,
  bufferDistance: number
): { exited: boolean; distance: number } {
  const center = geoFence.geometry.coordinates; // [경도, 위도]
  const radius = geoFence.radius;
  
  // 현재 위치와 중심점 간의 거리 계산 (Haversine)
  const distance = turf.distance(
    turf.point([longitude, latitude]),
    turf.point(center),
    { units: "meters" }
  );
  
  // 허용 거리 = 반경 + 버퍼 거리 + 위치 정확도
  const allowedDistance = radius + bufferDistance + accuracy;
  
  return {
    exited: distance > allowedDistance,
    distance: distance - radius, // 경계로부터의 거리 (양수면 외부, 음수면 내부)
  };
}

/**
 * Polygon 타입 Geo-fence 이탈 확인
 */
function checkPolygonExit(
  geoFence: PolygonGeoFence,
  latitude: number,
  longitude: number,
  accuracy: number = 0,
  bufferDistance: number
): { exited: boolean; distance: number } {
  const polygon = turf.polygon(geoFence.geometry.coordinates);
  const point = turf.point([longitude, latitude]);
  
  // Point-in-Polygon 체크
  const isInside = turf.booleanPointInPolygon(point, polygon);
  
  if (isInside) {
    // 내부에 있으면 이탈하지 않음
    // 경계로부터의 거리는 음수로 반환 (내부 거리)
    const distanceToBoundary = calculateDistanceToPolygonBoundary(polygon, point);
    return {
      exited: false,
      distance: -distanceToBoundary,
    };
  } else {
    // 외부에 있으면 이탈
    // 버퍼 거리와 위치 정확도를 고려
    const distanceToBoundary = calculateDistanceToPolygonBoundary(polygon, point);
    const allowedDistance = bufferDistance + accuracy;
    
    return {
      exited: distanceToBoundary > allowedDistance,
      distance: distanceToBoundary,
    };
  }
}

/**
 * Polygon 경계로부터의 거리 계산
 */
function calculateDistanceToPolygonBoundary(
  polygon: turf.Feature<turf.Polygon>,
  point: turf.Feature<turf.Point>
): number {
  // Polygon의 각 경계선과의 최소 거리 계산
  const coordinates = polygon.geometry.coordinates[0];
  let minDistance = Infinity;
  
  for (let i = 0; i < coordinates.length - 1; i++) {
    const line = turf.lineString([coordinates[i], coordinates[i + 1]]);
    const distance = turf.pointToLineDistance(point, line, { units: "meters" });
    minDistance = Math.min(minDistance, distance);
  }
  
  return minDistance;
}

/**
 * 여러 Geo-fence 중 이탈한 것 찾기
 */
export async function findExitedGeofences(
  geoFences: GeoFence[],
  latitude: number,
  longitude: number,
  accuracy?: number
): Promise<Array<{ geoFence: GeoFence; distance: number }>> {
  const exited: Array<{ geoFence: GeoFence; distance: number }> = [];
  
  for (const geoFence of geoFences) {
    if (!geoFence.isActive) continue;
    
    const result = await checkGeofenceExit(geoFence, latitude, longitude, accuracy);
    
    if (result.exited) {
      exited.push({
        geoFence,
        distance: result.distance,
      });
    }
  }
  
  return exited;
}

