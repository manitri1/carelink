/**
 * 이벤트 타입 정의
 */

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
    distance: number;
  };
  timestamp: string;
  source: string;
}

export interface AIPredictionEvent {
  type: "ai.prediction";
  payload: {
    patientId: string;
    riskScore: number;
    isAnomaly: boolean;
    predictionId: string;
  };
  timestamp: string;
  source: string;
}

export interface EmergencyTriggeredEvent {
  type: "emergency.triggered";
  payload: {
    patientId: string;
    reportId: string;
    triggerType: "manual" | "geofence_exit" | "ai_high_risk";
    location: {
      latitude: number;
      longitude: number;
    };
    riskScore?: number;
  };
  timestamp: string;
  source: string;
}

