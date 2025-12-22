import { createServerClient } from '@/lib/supabase/server';
import type {
  LocationLog,
  Patient,
  Device,
  SmartTagData,
  LocationData,
} from './types';
import { validateLocationData, normalizeLocationData } from './validation';
import { filterLocationData, type LocationFilterResult } from './filtering';
import { encryptLocationData } from './encryption';
import type { LocationLogger } from './utils/location-logger';

const supabase = createServerClient();

/**
 * DB Device 데이터를 Device 타입으로 변환하는 헬퍼 함수
 */
function mapDeviceFromDb(data: any): Device {
  return {
    id: data.id,
    patientId: data.patient_id,
    deviceId: data.device_id,
    deviceType: data.device_type,
    batteryLevel: data.battery_level,
    lastSeen: new Date(data.last_seen),
    isActive: data.is_active,
    locationServiceProvider: data.location_service_provider as 'smarttag' | 'traccar' | 'simulator' | undefined,
    simulatorConfig: data.simulator_config as any,
    createdAt: new Date(data.created_at),
    updatedAt: new Date(data.updated_at),
  };
}

export async function createPatient(data: Omit<Patient, 'id' | 'createdAt' | 'updatedAt'>): Promise<Patient> {
  const insertData: any = {
    user_id: data.userId,
    name: data.name,
    age: data.age,
    gender: data.gender,
    diagnosis: data.diagnosis,
    emergency_contact: data.emergencyContact,
    emergency_phone: data.emergencyPhone,
  };
  
  // location_save_mode 컬럼이 존재하는 경우에만 추가
  if (data.locationSaveMode !== undefined) {
    insertData.location_save_mode = data.locationSaveMode;
  }

  const { data: patientData, error } = await supabase
    .from('patients')
    .insert(insertData)
    .select()
    .single();

  if (error) {
    throw new Error(`환자 생성 실패: ${error.message}`);
  }

  return {
    id: patientData.id,
    userId: patientData.user_id,
    name: patientData.name,
    age: patientData.age,
    gender: patientData.gender,
    diagnosis: patientData.diagnosis,
    emergencyContact: patientData.emergency_contact,
    emergencyPhone: patientData.emergency_phone,
    locationSaveMode: patientData.location_save_mode as 'save' | 'realtime' | undefined,
    createdAt: new Date(patientData.created_at),
    updatedAt: new Date(patientData.updated_at),
  };
}

export async function findPatientById(id: string): Promise<Patient | null> {
  const { data, error } = await supabase
    .from('patients')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !data) {
    return null;
  }

  return {
    id: data.id,
    userId: data.user_id,
    name: data.name,
    age: data.age,
    gender: data.gender,
    diagnosis: data.diagnosis,
    emergencyContact: data.emergency_contact,
    emergencyPhone: data.emergency_phone,
    locationSaveMode: data.location_save_mode as 'save' | 'realtime' | undefined,
    createdAt: new Date(data.created_at),
    updatedAt: new Date(data.updated_at),
  };
}

export async function findPatientsByUserId(userId: string): Promise<Patient[]> {
  try {
    const { data, error } = await supabase
      .from('patients')
      .select('*')
      .eq('user_id', userId);

    if (error) {
      throw new Error(`환자 목록 조회 실패: ${error.message}${error.details ? ` (${error.details})` : ''}`);
    }

    if (!data) {
      return [];
    }

    return data.map((patient) => ({
      id: patient.id,
      userId: patient.user_id,
      name: patient.name,
      age: patient.age,
      gender: patient.gender,
      diagnosis: patient.diagnosis,
      emergencyContact: patient.emergency_contact,
      emergencyPhone: patient.emergency_phone,
      locationSaveMode: patient.location_save_mode as 'save' | 'realtime' | undefined,
      createdAt: new Date(patient.created_at),
      updatedAt: new Date(patient.updated_at),
    }));
  } catch (error) {
    throw error;
  }
}

export async function updatePatient(
  id: string,
  updates: Partial<Omit<Patient, 'id' | 'createdAt'>>
): Promise<Patient | null> {
  const updateData: any = {};
  
  if (updates.userId) updateData.user_id = updates.userId;
  if (updates.name) updateData.name = updates.name;
  if (updates.age !== undefined) updateData.age = updates.age;
  if (updates.gender) updateData.gender = updates.gender;
  if (updates.diagnosis) updateData.diagnosis = updates.diagnosis;
  if (updates.emergencyContact) updateData.emergency_contact = updates.emergencyContact;
  if (updates.emergencyPhone) updateData.emergency_phone = updates.emergencyPhone;
  // location_save_mode는 컬럼이 존재할 때만 업데이트 (에러 방지)
  // if (updates.locationSaveMode !== undefined) updateData.location_save_mode = updates.locationSaveMode;

  const { data, error } = await supabase
    .from('patients')
    .update(updateData)
    .eq('id', id)
    .select()
    .single();

  if (error || !data) {
    return null;
  }

  return {
    id: data.id,
    userId: data.user_id,
    name: data.name,
    age: data.age,
    gender: data.gender,
    diagnosis: data.diagnosis,
    emergencyContact: data.emergency_contact,
    emergencyPhone: data.emergency_phone,
    locationSaveMode: data.location_save_mode as 'save' | 'realtime' | undefined,
    createdAt: new Date(data.created_at),
    updatedAt: new Date(data.updated_at),
  };
}

export async function deletePatient(id: string): Promise<boolean> {
  const { error } = await supabase
    .from('patients')
    .delete()
    .eq('id', id);

  return !error;
}

export async function createDevice(data: Omit<Device, 'id' | 'createdAt' | 'updatedAt'>): Promise<Device> {
  console.log('[DB Supabase] createDevice 호출:', {
    patientId: data.patientId,
    deviceId: data.deviceId,
    deviceType: data.deviceType,
    batteryLevel: data.batteryLevel,
    isActive: data.isActive,
  });

  try {
    const { data: deviceData, error } = await supabase
      .from('devices')
      .insert({
        patient_id: data.patientId,
        device_id: data.deviceId,
        device_type: data.deviceType,
        battery_level: data.batteryLevel,
        last_seen: data.lastSeen.toISOString(),
        is_active: data.isActive,
        location_service_provider: data.locationServiceProvider || 'simulator',
        simulator_config: data.simulatorConfig || null,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`기기 생성 실패: ${error.message}${error.details ? ` (${error.details})` : ''}${error.hint ? ` - ${error.hint}` : ''}`);
    }

    if (!deviceData) {
      throw new Error('기기 생성 후 데이터를 받지 못했습니다.');
    }

    return mapDeviceFromDb(deviceData);
  } catch (error) {
    throw error;
  }
}

export async function findDeviceById(id: string): Promise<Device | null> {
  const { data, error } = await supabase
    .from('devices')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !data) {
    return null;
  }

  return mapDeviceFromDb(data);
}

export async function findDeviceByDeviceId(deviceId: string): Promise<Device | null> {
  const { data, error } = await supabase
    .from('devices')
    .select('*')
    .eq('device_id', deviceId)
    .single();

  if (error) {
    // PGRST116: no rows returned (기기를 찾을 수 없음)
    if (error.code === 'PGRST116') {
      return null;
    }
    return null;
  }

  if (!data) {
    return null;
  }

  return mapDeviceFromDb(data);
}

export async function findDevicesByPatientId(patientId: string): Promise<Device[]> {
  const { data, error } = await supabase
    .from('devices')
    .select('*')
    .eq('patient_id', patientId);

  if (error || !data) {
    return [];
  }

  return data.map(mapDeviceFromDb);
}

export async function findDevicesByUserId(userId: string): Promise<Device[]> {
  // patients 테이블을 통해 userId로 기기 조회
  const { data: patients, error: patientsError } = await supabase
    .from('patients')
    .select('id')
    .eq('user_id', userId);

  if (patientsError || !patients || patients.length === 0) {
    return [];
  }

  const patientIds = patients.map(p => p.id);

  const { data, error } = await supabase
    .from('devices')
    .select('*')
    .in('patient_id', patientIds);

  if (error || !data) {
    return [];
  }

  return data.map(mapDeviceFromDb);
}

export async function findDevicesByLocationServiceProvider(
  provider: 'smarttag' | 'traccar' | 'simulator'
): Promise<Device[]> {
  console.log('[DB Supabase] findDevicesByLocationServiceProvider 호출:', provider);

  try {
    const { data, error } = await supabase
      .from('devices')
      .select('*')
      .eq('location_service_provider', provider)
      .eq('is_active', true);

    if (error) {
      // HTML 응답 감지 (에러 페이지)
      if (typeof error.message === 'string' && error.message.includes('<!DOCTYPE html>')) {
        console.error('[DB Supabase] Supabase 서버가 다운되었습니다 (Error 521)');
        console.error('[DB Supabase] Supabase 프로젝트 상태를 확인하세요:');
        console.error('  1. Supabase 대시보드에서 프로젝트 상태 확인');
        console.error('  2. 프로젝트가 일시 중지되었는지 확인');
        console.error('  3. 프로젝트를 재활성화하거나 새 프로젝트 생성');
        console.error('  4. 임시로 인메모리 DB를 사용하려면 환경 변수를 제거하세요');
        return []; // 빈 배열 반환하여 앱이 계속 실행되도록
      }
      
      // Cloudflare 521 에러 감지
      if (typeof error.message === 'string' && 
          (error.message.includes('521') || 
           error.message.includes('Web server is down') ||
           error.message.includes('Error code 521'))) {
        console.error('[DB Supabase] Supabase 서버가 다운되었습니다 (Error 521)');
        console.error('[DB Supabase] Supabase 프로젝트 상태를 확인하세요:');
        console.error('  1. Supabase 대시보드에서 프로젝트 상태 확인');
        console.error('  2. 프로젝트가 일시 중지되었는지 확인');
        console.error('  3. 프로젝트를 재활성화하거나 새 프로젝트 생성');
        console.error('  4. 임시로 인메모리 DB를 사용하려면 환경 변수를 제거하세요');
        return [];
      }
      
      console.error('[DB Supabase] 기기 조회 오류:', error);
      return [];
    }

    if (!data) {
      return [];
    }

    return data.map(mapDeviceFromDb);
  } catch (error) {
    // 네트워크 에러 처리
    if (error instanceof Error && error.message.includes('fetch failed')) {
      console.error('[DB Supabase] Supabase 연결 실패');
      console.error('[DB Supabase] 네트워크 연결 또는 Supabase 서버 상태를 확인하세요');
      return [];
    }
    console.error('[DB Supabase] 예외:', error);
    return [];
  }
}

export async function deleteDevice(id: string): Promise<boolean> {
  const { error } = await supabase
    .from('devices')
    .delete()
    .eq('id', id);

  return !error;
}

export async function updateDevice(
  id: string,
  updates: Partial<Omit<Device, 'id' | 'createdAt'>>
): Promise<Device | null> {
  try {
    const updateData: any = {
      updated_at: new Date().toISOString(),
    };
    
    if (updates.patientId) updateData.patient_id = updates.patientId;
    if (updates.deviceId) updateData.device_id = updates.deviceId;
    if (updates.deviceType) updateData.device_type = updates.deviceType;
    // battery_level은 정수 타입이므로 반올림 처리
    if (updates.batteryLevel !== undefined) {
      updateData.battery_level = Math.round(updates.batteryLevel);
    }
    if (updates.lastSeen) updateData.last_seen = updates.lastSeen.toISOString();
    if (updates.isActive !== undefined) updateData.is_active = updates.isActive;
    if (updates.locationServiceProvider !== undefined) {
      updateData.location_service_provider = updates.locationServiceProvider;
    }
    if (updates.simulatorConfig !== undefined) {
      updateData.simulator_config = updates.simulatorConfig;
    }

    const { data, error } = await supabase
      .from('devices')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return null;
    }

    if (!data) {
      return null;
    }

    return mapDeviceFromDb(data);
  } catch (error) {
    return null;
  }
}

export async function saveLocationData(
  smartTagData: SmartTagData,
  logger?: LocationLogger
): Promise<LocationLog> {
  // 기기 찾기
  const device = await findDeviceByDeviceId(smartTagData.deviceId);
  if (!device) {
    if (logger) {
      logger.logError('db_save', new Error(`Device not found: ${smartTagData.deviceId}`));
    }
    throw new Error(`Device not found: ${smartTagData.deviceId}`);
  }

  // 위치 데이터 정규화 및 검증
  const normalizedLocation = normalizeLocationData(smartTagData.location);

  // 이전 위치 조회 (이상치 감지용) - 시뮬레이션 데이터 포함
  const previousLocation = await findLatestLocationByPatientId(device.patientId, true);
  
  // 위치 데이터 필터링 (이상치 및 정확도 검증)
  const filterResult = filterLocationData(
    normalizedLocation,
    previousLocation
  );

  // 정확도 경고 또는 이상치 감지 시 로깅
  if (filterResult.accuracyWarning && logger) {
    logger.completeStep('db_save', 'success', {
      latitude: normalizedLocation.latitude,
      longitude: normalizedLocation.longitude,
      accuracy: normalizedLocation.accuracy,
      speed: normalizedLocation.speed,
      altitude: normalizedLocation.altitude,
      timestamp: normalizedLocation.timestamp,
    }, { warning: `GPS 정확도가 낮습니다: ${normalizedLocation.accuracy?.toFixed(1)}m` });
  }

  if (filterResult.isOutlier && logger) {
    logger.completeStep('db_save', 'success', {
      latitude: normalizedLocation.latitude,
      longitude: normalizedLocation.longitude,
      accuracy: normalizedLocation.accuracy,
      speed: normalizedLocation.speed,
      altitude: normalizedLocation.altitude,
      timestamp: normalizedLocation.timestamp,
    }, { warning: `이상치 감지: ${filterResult.reason}` });
  }

  const validation = validateLocationData(normalizedLocation);
  if (!validation.isValid) {
    if (logger) {
      logger.logError('db_save', new Error(`Invalid location data: ${validation.errors.join(', ')}`));
    }
    throw new Error(`Invalid location data: ${validation.errors.join(', ')}`);
  }

  // 위치 데이터 암호화 (선택사항)
  const locationJson = JSON.stringify({
    latitude: normalizedLocation.latitude,
    longitude: normalizedLocation.longitude,
    altitude: normalizedLocation.altitude,
    accuracy: normalizedLocation.accuracy,
  });
  const encryptedLocation = encryptLocationData(locationJson);

  // 위치 로그 생성
  const insertData = {
    patient_id: device.patientId,
    device_id: device.id,
    latitude: normalizedLocation.latitude,
    longitude: normalizedLocation.longitude,
    altitude: normalizedLocation.altitude,
    accuracy: normalizedLocation.accuracy,
    speed: normalizedLocation.speed,
    heading: normalizedLocation.heading,
    // battery_level은 정수 타입이므로 반올림 처리
    battery_level: smartTagData.batteryLevel != null 
      ? Math.round(smartTagData.batteryLevel) 
      : null,
    // signal_strength도 정수 타입일 수 있으므로 반올림 처리
    signal_strength: smartTagData.signalStrength != null 
      ? Math.round(smartTagData.signalStrength) 
      : null,
    timestamp: normalizedLocation.timestamp.toISOString(),
    // 시뮬레이션 데이터 플래그
    is_simulation: smartTagData.isSimulation ?? false,
  };

  // 디버깅: 저장 전 데이터 확인
  if (process.env.NODE_ENV === 'development') {
    console.log('[DB Supabase] 위치 데이터 저장 시도:', {
      patient_id: insertData.patient_id,
      device_id: insertData.device_id,
      latitude: insertData.latitude,
      longitude: insertData.longitude,
      timestamp: insertData.timestamp,
      is_simulation: insertData.is_simulation,
    });
  }

  // Supabase insert 실행
  let logData, error;
  try {
    console.log('[DB Supabase] Supabase insert 시작...');
    const result = await supabase
      .from('location_logs')
      .insert(insertData)
      .select()
      .single();
    
    logData = result.data;
    error = result.error;
    console.log('[DB Supabase] Supabase insert 완료:', {
      hasData: !!logData,
      hasError: !!error,
      errorMessage: error?.message,
    });
  } catch (e) {
    const errorMessage = e instanceof Error ? e.message : '알 수 없는 오류';
    console.error('[DB Supabase] Supabase insert 예외 발생:', {
      error: errorMessage,
      stack: e instanceof Error ? e.stack : undefined,
    });
    throw new Error(`위치 로그 저장 중 예외 발생: ${errorMessage}`);
  }

  if (error) {
    const errorMessage = `위치 로그 저장 실패: ${error.message}`;
    console.error('[DB Supabase] 위치 로그 저장 오류:', {
      error: error.message,
      code: error.code,
      details: error.details,
      hint: error.hint,
      insertData: {
        patient_id: insertData.patient_id,
        device_id: insertData.device_id,
        latitude: insertData.latitude,
        longitude: insertData.longitude,
      },
    });
    if (logger) {
      logger.logError('db_save', new Error(errorMessage));
    }
    throw new Error(errorMessage);
  }

  if (!logData) {
    const errorMessage = '위치 로그 저장 후 데이터를 받지 못했습니다.';
    console.error('[DB Supabase] 위치 로그 저장 후 데이터 없음:', {
      insertData: {
        patient_id: insertData.patient_id,
        device_id: insertData.device_id,
      },
    });
    throw new Error(errorMessage);
  }

  // 디버깅: 저장 성공 확인
  console.log('[DB Supabase] 위치 데이터 저장 성공:', {
    id: logData.id,
    patient_id: logData.patient_id,
    device_id: logData.device_id,
    timestamp: logData.timestamp,
  });

  // 기기 정보 업데이트
  await updateDevice(device.id, {
    batteryLevel: smartTagData.batteryLevel,
    lastSeen: new Date(),
  });

  const result: LocationLog = {
    id: logData.id,
    patientId: logData.patient_id,
    deviceId: logData.device_id,
    latitude: logData.latitude,
    longitude: logData.longitude,
    altitude: logData.altitude,
    accuracy: logData.accuracy,
    speed: logData.speed,
    heading: logData.heading,
    batteryLevel: logData.battery_level,
    signalStrength: logData.signal_strength,
    timestamp: new Date(logData.timestamp),
    createdAt: new Date(logData.created_at),
    isSimulation: logData.is_simulation ?? false,
  };

  return result;
}

export async function findLocationLogsByPatientId(
  patientId: string,
  limit: number = 100,
  offset: number = 0,
  includeSimulation: boolean = false,
  simulationOnly: boolean = false
): Promise<LocationLog[]> {
  
  try {
    let query = supabase
      .from('location_logs')
      .select('*')
      .eq('patient_id', patientId);
    
    // 시뮬레이션 데이터 필터링
    if (simulationOnly) {
      // 시뮬레이션 데이터만 조회
      query = query.eq('is_simulation', true);
    } else if (!includeSimulation) {
      // 실제 데이터만 조회
      query = query.eq('is_simulation', false);
    } else {
      // 모든 데이터 조회 (필터링 없음)
    }
    
    const { data, error } = await query
      .order('timestamp', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      // 위치 로그가 없을 수도 있으므로 빈 배열 반환 (에러를 던지지 않음)
      return [];
    }

    if (!data) {
      return [];
    }

    return data.map((log) => ({
      id: log.id,
      patientId: log.patient_id,
      deviceId: log.device_id,
      latitude: log.latitude,
      longitude: log.longitude,
      altitude: log.altitude,
      accuracy: log.accuracy,
      speed: log.speed,
      heading: log.heading,
      batteryLevel: log.battery_level,
      signalStrength: log.signal_strength,
      timestamp: new Date(log.timestamp),
      createdAt: new Date(log.created_at),
      isSimulation: log.is_simulation ?? false,
    }));
  } catch (error) {
    // 예외가 발생해도 빈 배열 반환 (대시보드가 계속 작동하도록)
    return [];
  }
}

export async function findLatestLocationByPatientId(
  patientId: string,
  includeSimulation: boolean = true
): Promise<LocationLog | null> {
  try {
    // 시뮬레이션 데이터 포함 여부에 따라 최신 위치 조회
    const logs = await findLocationLogsByPatientId(patientId, 1, 0, includeSimulation);
    return logs[0] || null;
  } catch (error) {
    throw error;
  }
}

export async function findLocationLogsByDateRange(
  patientId: string,
  startDate: Date,
  endDate: Date,
  includeSimulation: boolean = false
): Promise<LocationLog[]> {
  let query = supabase
    .from('location_logs')
    .select('*')
    .eq('patient_id', patientId)
    .gte('timestamp', startDate.toISOString())
    .lte('timestamp', endDate.toISOString());
  
  // 시뮬레이션 데이터 제외 (기본값)
  if (!includeSimulation) {
    query = query.eq('is_simulation', false);
  }
  
  const { data, error } = await query
    .order('timestamp', { ascending: true });

  if (error || !data) {
    return [];
  }

  return data.map((log) => ({
    id: log.id,
    patientId: log.patient_id,
    deviceId: log.device_id,
    latitude: log.latitude,
    longitude: log.longitude,
    altitude: log.altitude,
    accuracy: log.accuracy,
    speed: log.speed,
    heading: log.heading,
    batteryLevel: log.battery_level,
    signalStrength: log.signal_strength,
    timestamp: new Date(log.timestamp),
    createdAt: new Date(log.created_at),
    isSimulation: log.is_simulation ?? false,
  }));
}

