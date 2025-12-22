/**
 * 이벤트 타입 정의
 */

export interface LocationReceivedEvent {
  type: "location.received";
  payload: {
    locationLog: {
      id: string;
      patientId: string;
      deviceId: string;
      latitude: number;
      longitude: number;
      accuracy?: number;
      timestamp: string;
    };
  };
  timestamp: string;
  source: string;
}

export interface GeofenceExitEvent {
  type: "geofence.exit";
  payload: {
    patientId: string;
    geoFenceId: string;
    location: {
      latitude: number;
      longitude: number;
      timestamp: string;
    };
    distance: number; // 경계로부터의 거리 (미터)
  };
  timestamp: string;
  source: string;
}

