/**
 * SmartThings Find API 타입 정의
 */

export interface SmartThingsToken {
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
  tokenType: string;
  scope?: string;
}

export interface SmartThingsDevice {
  deviceId: string;
  name: string;
  label?: string;
  deviceType: 'BLE' | 'GPS';
  manufacturerName?: string;
  modelName?: string;
  locationId?: string;
  roomId?: string;
}

export interface SmartThingsLocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number;
  timestamp: Date;
  source?: 'GPS' | 'Network' | 'BLE';
}

export interface SmartThingsDeviceStatus {
  deviceId: string;
  location?: SmartThingsLocation;
  batteryLevel?: number;
  signalStrength?: number;
  isOnline: boolean;
  lastSeen: Date;
}

export interface SmartThingsOAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  authorizationUrl: string;
  tokenUrl: string;
  scope: string;
}

export interface SmartThingsApiError {
  error: string;
  errorDescription?: string;
  errorCode?: string;
}

export interface SmartThingsWebhookPayload {
  lifecycle: 'CREATE' | 'UPDATE' | 'DELETE';
  eventData: {
    deviceId: string;
    location?: SmartThingsLocation;
    batteryLevel?: number;
    timestamp: string;
  };
}

