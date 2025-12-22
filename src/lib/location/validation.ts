import type { LocationData, LocationValidationResult } from './types';

const MIN_LATITUDE = -90;
const MAX_LATITUDE = 90;
const MIN_LONGITUDE = -180;
const MAX_LONGITUDE = 180;
const MAX_ACCURACY = 1000; // meters
const MAX_SPEED = 200; // km/h (reasonable max for human movement)

export function validateLocationData(
  location: LocationData
): LocationValidationResult {
  const errors: string[] = [];

  // 위도 검증
  if (
    typeof location.latitude !== 'number' ||
    isNaN(location.latitude) ||
    location.latitude < MIN_LATITUDE ||
    location.latitude > MAX_LATITUDE
  ) {
    errors.push(`위도는 ${MIN_LATITUDE}와 ${MAX_LATITUDE} 사이의 값이어야 합니다.`);
  }

  // 경도 검증
  if (
    typeof location.longitude !== 'number' ||
    isNaN(location.longitude) ||
    location.longitude < MIN_LONGITUDE ||
    location.longitude > MAX_LONGITUDE
  ) {
    errors.push(`경도는 ${MIN_LONGITUDE}와 ${MAX_LONGITUDE} 사이의 값이어야 합니다.`);
  }

  // 정확도 검증
  if (
    location.accuracy !== undefined &&
    (location.accuracy < 0 || location.accuracy > MAX_ACCURACY)
  ) {
    errors.push(`정확도는 0과 ${MAX_ACCURACY}미터 사이의 값이어야 합니다.`);
  }

  // 속도 검증
  if (
    location.speed !== undefined &&
    (location.speed < 0 || location.speed > MAX_SPEED)
  ) {
    errors.push(`속도는 0과 ${MAX_SPEED}km/h 사이의 값이어야 합니다.`);
  }

  // 타임스탬프 검증
  if (!(location.timestamp instanceof Date) || isNaN(location.timestamp.getTime())) {
    errors.push('유효한 타임스탬프가 필요합니다.');
  } else {
    const now = new Date();
    const diff = Math.abs(now.getTime() - location.timestamp.getTime());
    const maxDiff = 24 * 60 * 60 * 1000; // 24시간

    if (diff > maxDiff) {
      errors.push('타임스탬프가 현재 시간과 너무 차이가 납니다.');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

export function normalizeLocationData(
  data: Partial<LocationData>
): LocationData {
  const timestamp = data.timestamp
    ? new Date(data.timestamp)
    : new Date();

  // 위도/경도는 필수 필드이므로 기본값 사용 금지
  if (data.latitude === undefined || data.latitude === null) {
    throw new Error('위도(latitude)는 필수 필드입니다.');
  }
  if (data.longitude === undefined || data.longitude === null) {
    throw new Error('경도(longitude)는 필수 필드입니다.');
  }

  return {
    latitude: data.latitude,
    longitude: data.longitude,
    altitude: data.altitude,
    accuracy: data.accuracy,
    timestamp,
    speed: data.speed,
    heading: data.heading,
  };
}

