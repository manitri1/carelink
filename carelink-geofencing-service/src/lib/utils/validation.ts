/**
 * 유효성 검증 유틸리티
 */

/**
 * 위도 유효성 검증
 */
export function isValidLatitude(lat: number): boolean {
  return lat >= -90 && lat <= 90;
}

/**
 * 경도 유효성 검증
 */
export function isValidLongitude(lng: number): boolean {
  return lng >= -180 && lng <= 180;
}

/**
 * 위치 좌표 유효성 검증
 */
export function isValidLocation(lat: number, lng: number): boolean {
  return isValidLatitude(lat) && isValidLongitude(lng);
}

/**
 * 정확도 유효성 검증 (0 ~ 1000 미터)
 */
export function isValidAccuracy(accuracy: number): boolean {
  return accuracy >= 0 && accuracy <= 1000;
}

