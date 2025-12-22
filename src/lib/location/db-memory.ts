import type {
  LocationLog,
  Patient,
  Device,
  SmartTagData,
  LocationData,
} from './types';
import { validateLocationData, normalizeLocationData } from './validation';
import { encryptLocationData } from './encryption';

// 임시 인메모리 데이터베이스 (Supabase 미사용 시)
const locationLogs: Map<string, LocationLog> = new Map();
const patients: Map<string, Patient> = new Map();
const devices: Map<string, Device> = new Map();

export async function createPatient(data: Omit<Patient, 'id' | 'createdAt' | 'updatedAt'>): Promise<Patient> {
  const id = `patient_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const patient: Patient = {
    id,
    ...data,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  patients.set(id, patient);
  return patient;
}

export async function findPatientById(id: string): Promise<Patient | null> {
  return patients.get(id) || null;
}

export async function findPatientsByUserId(userId: string): Promise<Patient[]> {
  return Array.from(patients.values()).filter((p) => p.userId === userId);
}

export async function updatePatient(
  id: string,
  updates: Partial<Omit<Patient, 'id' | 'createdAt'>>>
): Promise<Patient | null> {
  const patient = patients.get(id);
  if (!patient) return null;

  const updated = {
    ...patient,
    ...updates,
    updatedAt: new Date(),
  };

  patients.set(id, updated);
  return updated;
}

export async function deletePatient(id: string): Promise<boolean> {
  return patients.delete(id);
}

export async function createDevice(data: Omit<Device, 'id' | 'createdAt' | 'updatedAt'>): Promise<Device> {
  const id = `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const device: Device = {
    id,
    ...data,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  devices.set(id, device);
  return device;
}

export async function findDeviceById(id: string): Promise<Device | null> {
  return devices.get(id) || null;
}

export async function findDeviceByDeviceId(deviceId: string): Promise<Device | null> {
  for (const device of devices.values()) {
    if (device.deviceId === deviceId) {
      return device;
    }
  }
  return null;
}

export async function findDevicesByPatientId(patientId: string): Promise<Device[]> {
  return Array.from(devices.values()).filter((d) => d.patientId === patientId);
}

export async function findDevicesByUserId(userId: string): Promise<Device[]> {
  // patients를 통해 userId로 기기 조회
  const userPatients = Array.from(patients.values()).filter((p) => p.userId === userId);
  const patientIds = userPatients.map((p) => p.id);
  return Array.from(devices.values()).filter((d) => patientIds.includes(d.patientId));
}

export async function deleteDevice(id: string): Promise<boolean> {
  return devices.delete(id);
}

export async function updateDevice(
  id: string,
  updates: Partial<Omit<Device, 'id' | 'createdAt'>>>
): Promise<Device | null> {
  const device = devices.get(id);
  if (!device) return null;

  const updated = {
    ...device,
    ...updates,
    updatedAt: new Date(),
  };

  devices.set(id, updated);
  return updated;
}

export async function saveLocationData(
  smartTagData: SmartTagData
): Promise<LocationLog> {
  // 기기 찾기
  const device = await findDeviceByDeviceId(smartTagData.deviceId);
  if (!device) {
    throw new Error(`Device not found: ${smartTagData.deviceId}`);
  }

  // 위치 데이터 정규화 및 검증
  const normalizedLocation = normalizeLocationData(smartTagData.location);
  const validation = validateLocationData(normalizedLocation);

  if (!validation.isValid) {
    throw new Error(`Invalid location data: ${validation.errors.join(', ')}`);
  }

  // 위치 데이터 암호화
  const locationJson = JSON.stringify({
    latitude: normalizedLocation.latitude,
    longitude: normalizedLocation.longitude,
    altitude: normalizedLocation.altitude,
    accuracy: normalizedLocation.accuracy,
  });
  const encryptedLocation = encryptLocationData(locationJson);

  // 위치 로그 생성
  const id = `location_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const locationLog: LocationLog = {
    id,
    patientId: device.patientId,
    deviceId: smartTagData.deviceId,
    latitude: normalizedLocation.latitude,
    longitude: normalizedLocation.longitude,
    altitude: normalizedLocation.altitude,
    accuracy: normalizedLocation.accuracy,
    speed: normalizedLocation.speed,
    heading: normalizedLocation.heading,
    batteryLevel: smartTagData.batteryLevel,
    signalStrength: smartTagData.signalStrength,
    timestamp: normalizedLocation.timestamp,
    createdAt: new Date(),
  };

  locationLogs.set(id, locationLog);

  // 기기 정보 업데이트
  await updateDevice(device.id, {
    batteryLevel: smartTagData.batteryLevel,
    lastSeen: new Date(),
  });

  return locationLog;
}

export async function findLocationLogsByPatientId(
  patientId: string,
  limit: number = 100,
  offset: number = 0,
  includeSimulation: boolean = true,
  simulationOnly: boolean = false
): Promise<LocationLog[]> {
  const logs = Array.from(locationLogs.values())
    .filter((log) => {
      if (log.patientId !== patientId) return false;
      // 시뮬레이션 데이터 필터링
      if (simulationOnly) {
        // 시뮬레이션 데이터만 조회
        if (!log.isSimulation) return false;
      } else if (!includeSimulation) {
        // 실제 데이터만 조회
        if (log.isSimulation) return false;
      }
      // includeSimulation === true && simulationOnly === false인 경우 모든 데이터 포함
      return true;
    })
    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
    .slice(offset, offset + limit);

  return logs;
}

export async function findLatestLocationByPatientId(
  patientId: string,
  includeSimulation: boolean = true
): Promise<LocationLog | null> {
  const logs = await findLocationLogsByPatientId(patientId, 1, 0, includeSimulation);
  return logs[0] || null;
}

export async function findLocationLogsByDateRange(
  patientId: string,
  startDate: Date,
  endDate: Date
): Promise<LocationLog[]> {
  return Array.from(locationLogs.values())
    .filter(
      (log) =>
        log.patientId === patientId &&
        log.timestamp >= startDate &&
        log.timestamp <= endDate
    )
    .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
}

