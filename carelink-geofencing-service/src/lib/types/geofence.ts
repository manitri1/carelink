/**
 * Geo-fence 타입 정의
 */

export type GeoFenceType = "circle" | "polygon";

export interface GeoFence {
  id: string;
  patientId: string;
  userId: string;
  name: string;
  type: GeoFenceType;
  geometry: GeoJSON.Geometry;
  isActive: boolean;
  bufferDistance?: number; // 버퍼 거리 (미터, 기본값: 10m)
  createdAt: Date;
  updatedAt: Date;
}

export interface CircleGeoFence extends GeoFence {
  type: "circle";
  geometry: {
    type: "Point";
    coordinates: [number, number]; // [경도, 위도]
  };
  radius: number; // 반경 (미터)
}

export interface PolygonGeoFence extends GeoFence {
  type: "polygon";
  geometry: {
    type: "Polygon";
    coordinates: number[][][]; // [[[경도, 위도], ...]]
  };
}

export interface GeofenceAlert {
  id: string;
  patientId: string;
  geoFenceId: string;
  alertType: "exit" | "enter";
  latitude: number;
  longitude: number;
  distance: number; // 경계로부터의 거리 (미터)
  timestamp: Date;
  notificationSent: boolean;
  notificationChannels?: string[]; // ["push", "email", "sms"]
}

