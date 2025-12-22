export interface LocationData {
  latitude: number;
  longitude: number;
  altitude?: number;
  accuracy?: number;
  timestamp: Date;
  speed?: number;
  heading?: number;
}

export interface SmartTagData {
  deviceId: string;
  location: LocationData;
  batteryLevel: number;
  signalStrength?: number;
  temperature?: number;
  isSimulation?: boolean;
}

export interface LocationLog {
  id: string;
  patientId: string;
  deviceId: string;
  latitude: number;
  longitude: number;
  altitude?: number;
  accuracy?: number;
  speed?: number;
  heading?: number;
  batteryLevel: number;
  signalStrength?: number;
  timestamp: Date;
  createdAt: Date;
  isSimulation?: boolean;
}

export interface Patient {
  id: string;
  userId: string;
  name: string;
  age?: number;
  gender?: 'male' | 'female' | 'other';
  diagnosis?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
  locationSaveMode?: 'save' | 'realtime';
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Simulator 설정
 */
export interface SimulatorConfig {
  simulationId?: string;
  pollingInterval?: number;
  autoStart?: boolean;
  batteryLevel?: number;
}

export interface Device {
  id: string;
  patientId: string;
  deviceId: string;
  deviceType: 'BLE' | 'LoRa' | 'GPS';
  batteryLevel: number;
  lastSeen: Date;
  isActive: boolean;
  locationServiceProvider?: 'smarttag' | 'traccar' | 'simulator';
  simulatorConfig?: SimulatorConfig;
  createdAt: Date;
  updatedAt: Date;
}

export interface LocationValidationResult {
  isValid: boolean;
  errors: string[];
}

