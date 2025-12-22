/**
 * 위치 데이터 필터링 및 스무딩 유틸리티
 * 
 * GPS 데이터의 노이즈를 제거하고 정확도를 향상시키는 함수들
 */

import type { LocationData, LocationLog } from './types';

/**
 * Haversine 거리 계산 (미터)
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000; // 지구 반지름 (미터)
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * 이동 속도 계산 (m/s)
 */
export function calculateSpeed(
  lat1: number,
  lon1: number,
  timestamp1: Date,
  lat2: number,
  lon2: number,
  timestamp2: Date
): number {
  const distance = calculateDistance(lat1, lon1, lat2, lon2);
  const timeDiff = Math.abs(timestamp2.getTime() - timestamp1.getTime()) / 1000; // 초
  return timeDiff > 0 ? distance / timeDiff : 0;
}

/**
 * 위치 데이터 이상치 감지
 * 
 * @param currentLocation 현재 위치
 * @param previousLocation 이전 위치
 * @param maxSpeed 최대 허용 속도 (m/s, 기본값: 50m/s = 180km/h)
 * @returns 이상치 여부
 */
export function isOutlier(
  currentLocation: LocationData,
  previousLocation: LocationData | null,
  maxSpeed: number = 50
): boolean {
  if (!previousLocation) {
    return false; // 첫 번째 데이터는 이상치가 아님
  }

  const speed = calculateSpeed(
    previousLocation.latitude,
    previousLocation.longitude,
    previousLocation.timestamp,
    currentLocation.latitude,
    currentLocation.longitude,
    currentLocation.timestamp
  );

  // 비정상적인 속도 감지
  if (speed > maxSpeed) {
    return true;
  }

  // 정확도가 매우 낮은 경우 (100m 이상)
  if (currentLocation.accuracy && currentLocation.accuracy > 100) {
    return true;
  }

  return false;
}

/**
 * 이동 평균 필터 (Moving Average Filter)
 * 
 * 최근 N개 위치의 평균을 계산하여 노이즈 제거
 * 
 * @param locations 최근 위치 데이터 배열
 * @param windowSize 평균 계산할 위치 개수 (기본값: 5)
 * @returns 필터링된 위치
 */
export function applyMovingAverage(
  locations: LocationLog[],
  windowSize: number = 5
): { latitude: number; longitude: number } | null {
  if (locations.length < windowSize) {
    return null; // 충분한 데이터가 없으면 필터링 불가
  }

  const recentLocations = locations.slice(-windowSize);
  
  // 정확도 기반 가중 평균
  let totalWeight = 0;
  let weightedLat = 0;
  let weightedLng = 0;

  for (const loc of recentLocations) {
    // 정확도가 높을수록 높은 가중치 (역수 사용)
    const weight = loc.accuracy && loc.accuracy > 0 
      ? 1 / (loc.accuracy * loc.accuracy) // 정확도의 제곱의 역수
      : 1;
    
    weightedLat += loc.latitude * weight;
    weightedLng += loc.longitude * weight;
    totalWeight += weight;
  }

  if (totalWeight === 0) {
    return null;
  }

  return {
    latitude: weightedLat / totalWeight,
    longitude: weightedLng / totalWeight,
  };
}

/**
 * 위치 데이터 필터링 및 검증
 * 
 * @param currentLocation 현재 위치
 * @param previousLocation 이전 위치 (선택)
 * @returns 필터링 결과
 */
export interface LocationFilterResult {
  isValid: boolean;
  isOutlier: boolean;
  accuracyWarning: boolean;
  filteredLocation?: LocationData;
  reason?: string;
}

export function filterLocationData(
  currentLocation: LocationData,
  previousLocation: LocationLog | null = null
): LocationFilterResult {
  // 1. 정확도 검증
  if (currentLocation.accuracy && currentLocation.accuracy > 100) {
    return {
      isValid: false,
      isOutlier: true,
      accuracyWarning: true,
      reason: `GPS 정확도가 너무 낮습니다: ${currentLocation.accuracy.toFixed(1)}m`,
    };
  }

  // 2. 이상치 감지
  if (previousLocation) {
    const outlier = isOutlier(currentLocation, {
      latitude: previousLocation.latitude,
      longitude: previousLocation.longitude,
      timestamp: previousLocation.timestamp,
      accuracy: previousLocation.accuracy,
    });

    if (outlier) {
      const speed = calculateSpeed(
        previousLocation.latitude,
        previousLocation.longitude,
        previousLocation.timestamp,
        currentLocation.latitude,
        currentLocation.longitude,
        currentLocation.timestamp
      );

      return {
        isValid: false,
        isOutlier: true,
        accuracyWarning: false,
        reason: `비정상적인 이동 속도 감지: ${(speed * 3.6).toFixed(1)}km/h`,
      };
    }
  }

  // 3. 정확도 경고 (50m 이상)
  const accuracyWarning = currentLocation.accuracy 
    ? currentLocation.accuracy > 50 
    : false;

  return {
    isValid: true,
    isOutlier: false,
    accuracyWarning,
    filteredLocation: currentLocation,
  };
}

/**
 * 고정 위치 감지
 * 
 * 일정 시간 동안 일정 반경 내에 위치가 모여있는지 확인
 * 
 * @param locations 위치 데이터 배열
 * @param maxRadius 최대 반경 (미터, 기본값: 20m)
 * @param minPoints 최소 위치 개수 (기본값: 3개)
 * @returns 고정 위치 여부 및 중심 좌표
 */
export interface StationaryLocationResult {
  isStationary: boolean;
  center?: { latitude: number; longitude: number };
  radius?: number; // 반경 (미터)
  pointCount?: number;
}

export function detectStationaryLocation(
  locations: LocationLog[],
  maxRadius: number = 20,
  minPoints: number = 3
): StationaryLocationResult {
  if (locations.length < minPoints) {
    return { isStationary: false };
  }

  // 최근 위치들만 사용 (최근 10개)
  const recentLocations = locations.slice(-10);

  // 중심 좌표 계산 (가중 평균, 정확도 기반)
  let totalWeight = 0;
  let weightedLat = 0;
  let weightedLng = 0;

  for (const loc of recentLocations) {
    const weight = loc.accuracy && loc.accuracy > 0 
      ? 1 / (loc.accuracy * loc.accuracy)
      : 1;
    
    weightedLat += loc.latitude * weight;
    weightedLng += loc.longitude * weight;
    totalWeight += weight;
  }

  if (totalWeight === 0) {
    return { isStationary: false };
  }

  const centerLat = weightedLat / totalWeight;
  const centerLng = weightedLng / totalWeight;

  // 모든 위치가 중심으로부터 maxRadius 이내에 있는지 확인
  let pointsInRadius = 0;
  let maxDistance = 0;

  for (const loc of recentLocations) {
    const distance = calculateDistance(
      centerLat,
      centerLng,
      loc.latitude,
      loc.longitude
    );
    
    if (distance <= maxRadius) {
      pointsInRadius++;
    }
    
    if (distance > maxDistance) {
      maxDistance = distance;
    }
  }

  // minPoints 이상이 반경 내에 있으면 고정 위치로 판단
  const isStationary = pointsInRadius >= minPoints;

  return {
    isStationary,
    center: isStationary ? { latitude: centerLat, longitude: centerLng } : undefined,
    radius: isStationary ? maxDistance : undefined,
    pointCount: pointsInRadius,
  };
}

/**
 * 실제 이동 경로 필터링
 * 
 * GPS 오차로 인한 작은 변동을 제거하고 실제 이동만 표시
 * 
 * @param locations 위치 데이터 배열
 * @param minDistance 최소 이동 거리 (미터, 기본값: 10m)
 * @returns 필터링된 위치 배열 (실제 이동만 포함)
 */
export function filterActualMovement(
  locations: LocationLog[],
  minDistance: number = 10
): LocationLog[] {
  if (locations.length <= 1) {
    return locations;
  }

  const filtered: LocationLog[] = [locations[0]]; // 첫 번째 위치는 항상 포함

  for (let i = 1; i < locations.length; i++) {
    const prev = filtered[filtered.length - 1];
    const current = locations[i];

    const distance = calculateDistance(
      prev.latitude,
      prev.longitude,
      current.latitude,
      current.longitude
    );

    // minDistance 이상 이동한 경우만 포함
    if (distance >= minDistance) {
      filtered.push(current);
    }
  }

  return filtered;
}

