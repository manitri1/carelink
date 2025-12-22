# 고정 위치 감지 및 경로 필터링

## 문제 현상

### 문제 1: 고정 위치에 있는데도 지도에 경로선이 그려짐

**원인:**
1. **GPS 정확도 오차**
   - 같은 위치에 있어도 GPS 좌표가 계속 변동함
   - 일반적으로 ±5~20m 범위 내에서 변동
   - 건물 근처, 날씨, 위성 수 등에 따라 더 커질 수 있음

2. **경로선 표시 로직**
   - 현재 코드는 `locations.length > 1`이면 무조건 경로선을 그림
   - GPS 오차로 인한 작은 변동도 경로선으로 표시됨

3. **고정 위치 감지 부재**
   - 실제로 이동하지 않았는지 판단하는 로직이 없음

### 문제 2: 고정 위치 중심 좌표가 실제 위치와 많이 벗어남

**원인:**
1. **가중치 계산 로직 오류** ⚠️ **가장 심각**
   - 정확도가 낮은 데이터에 더 높은 가중치 부여
   - 정확도가 높은 데이터는 낮은 가중치
   - 결과: 잘못된 위치가 중심 좌표에 더 큰 영향

2. **최근 위치만 사용**
   - 오래된 정확한 위치가 제외됨
   - 최근 위치가 모두 GPS 오차를 포함할 수 있음

3. **정확도 값의 신뢰성**
   - `accuracy` 값이 실제 GPS 정확도를 반영하지 않을 수 있음
   - `accuracy` 값이 없거나 잘못된 경우 기본값 사용

4. **순환 검증 로직**
   - 중심 좌표 계산 → 그 중심 기준 검증
   - 잘못된 중심 좌표가 검증을 통과할 수 있음

## 해결 방법

### 1. 고정 위치 감지 기능 추가

**`detectStationaryLocation()` 함수**
- 최근 위치들이 일정 반경(기본 20m) 내에 모여있는지 확인
- 최소 3개 이상의 위치가 반경 내에 있으면 고정 위치로 판단
- 중심 좌표와 반경 계산

**구현:**
```typescript
// carelink/src/lib/location/filtering.ts

export interface StationaryLocationResult {
  isStationary: boolean;
  center?: { latitude: number; longitude: number };
  radius?: number; // 반경 (미터)
  pointCount?: number;
}

export function detectStationaryLocation(
  locations: LocationLog[],
  maxRadius: number = 20,  // 20m 반경
  minPoints: number = 3     // 최소 3개 위치
): StationaryLocationResult {
  if (locations.length < minPoints) {
    return { isStationary: false };
  }

  // 최근 위치들만 사용 (최근 10개)
  const recentLocations = locations.slice(-10);

  // 중심 좌표 계산 (가중 평균, 정확도 기반)
  // ⚠️ 주의: 가중치 계산 로직이 올바른지 확인 필요
  let totalWeight = 0;
  let weightedLat = 0;
  let weightedLng = 0;

  for (const loc of recentLocations) {
    // 정확도가 높을수록 높은 가중치 (정확도의 역수)
    const weight = loc.accuracy && loc.accuracy > 0 
      ? 1 / loc.accuracy  // 정확도가 높을수록 큰 가중치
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
```

### 2. 실제 이동 경로 필터링

**`filterActualMovement()` 함수**
- GPS 오차로 인한 작은 변동 제거
- 최소 이동 거리(기본 10m) 이상 이동한 경우만 경로에 포함
- 실제 이동만 표시

**구현:**
```typescript
// carelink/src/lib/location/filtering.ts

export function filterActualMovement(
  locations: LocationLog[],
  minDistance: number = 10  // 10m 이상 이동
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
```

### 3. 지도 표시 개선

**고정 위치일 때:**
- 경로선 대신 원형 영역 표시
- 초록색 원으로 고정 위치 영역 표시
- 반경과 위치 개수 표시

**실제 이동일 때:**
- 필터링된 경로만 파란색 선으로 표시
- GPS 오차로 인한 작은 변동은 제외

**구현:**
```typescript
// carelink/src/components/dashboard/map-view-client.tsx

// 고정 위치 감지
const stationaryResult = useMemo(() => {
  if (locations.length < 3) {
    return { isStationary: false };
  }
  return detectStationaryLocation(locations, 20, 3);
}, [locations]);

// 실제 이동 경로 필터링 (GPS 오차 제거)
const filteredLocations = useMemo(() => {
  if (locations.length <= 1) {
    return locations;
  }
  // 10m 이상 이동한 경우만 경로에 포함
  return filterActualMovement(locations, 10);
}, [locations]);

// 경로선 표시 여부 결정
const shouldShowPath = useMemo(() => {
  // 고정 위치가 아니고, 필터링된 위치가 2개 이상일 때만 경로선 표시
  if (stationaryResult.isStationary) {
    return false;
  }
  return filteredLocations.length > 1;
}, [stationaryResult, filteredLocations]);
```

## 사용 예시

### 고정 위치 감지

```typescript
const stationaryResult = detectStationaryLocation(locations, 20, 3);

if (stationaryResult.isStationary) {
  // 고정 위치: 원형 영역 표시
  console.log('고정 위치:', stationaryResult.center);
  console.log('반경:', stationaryResult.radius, 'm');
} else {
  // 이동 중: 경로선 표시
  console.log('이동 중');
}
```

### 실제 이동 경로 필터링

```typescript
// GPS 오차 제거 (10m 미만 이동은 제외)
const filteredLocations = filterActualMovement(locations, 10);

// 필터링된 경로만 표시
<Polyline positions={filteredLocations.map(...)} />
```

## 파라미터 조정

### 고정 위치 감지 민감도

- **maxRadius**: 반경 크기 (기본 20m)
  - 작게 설정: 더 엄격한 고정 위치 감지
  - 크게 설정: 더 넓은 범위에서 고정 위치로 인식

- **minPoints**: 최소 위치 개수 (기본 3개)
  - 작게 설정: 더 빠른 고정 위치 감지
  - 크게 설정: 더 확실한 고정 위치 감지

### 이동 경로 필터링 민감도

- **minDistance**: 최소 이동 거리 (기본 10m)
  - 작게 설정: 더 세밀한 경로 표시 (GPS 오차 포함 가능)
  - 크게 설정: 더 큰 이동만 표시 (GPS 오차 제거)

## 가중치 계산 로직 개선

### 현재 문제점

```typescript
// ❌ 잘못된 가중치 계산
const weight = loc.accuracy && loc.accuracy > 0 
  ? 1 / (loc.accuracy * loc.accuracy)  // 정확도가 낮을수록 큰 가중치
  : 1;
```

**문제:**
- `1 / (accuracy * accuracy)`는 정확도가 **낮을수록** 큰 가중치를 가짐
- 예: accuracy = 10m → weight = 0.01, accuracy = 50m → weight = 0.0004
- 결과: 정확도가 낮은 데이터에 더 높은 가중치 부여

### 올바른 가중치 계산

```typescript
// ✅ 올바른 가중치 계산
const weight = loc.accuracy && loc.accuracy > 0 
  ? 1 / loc.accuracy  // 정확도가 높을수록 큰 가중치
  : 1;
```

**설명:**
- `1 / accuracy`는 정확도가 **높을수록** 큰 가중치를 가짐
- 예: accuracy = 10m → weight = 0.1, accuracy = 50m → weight = 0.02
- 결과: 정확도가 높은 데이터에 더 높은 가중치 부여

## 테스트 시나리오

### 시나리오 1: 고정 위치
- 같은 위치에 5분간 머무름
- GPS 좌표가 ±10m 범위에서 변동
- **결과**: 경로선 없음, 초록색 원형 영역 표시

### 시나리오 2: 실제 이동
- 100m 이동
- GPS 좌표가 이동 경로를 따라 변동
- **결과**: 파란색 경로선 표시

### 시나리오 3: GPS 오차가 큰 경우
- 고정 위치에 있지만 GPS 정확도가 낮아 ±30m 변동
- **결과**: maxRadius를 조정하여 고정 위치로 인식하거나, 경로선 표시

## 확인 방법

### 1. 가중치 계산 확인

```typescript
// 디버깅: 각 위치의 가중치 확인
for (const loc of recentLocations) {
  const weight = loc.accuracy && loc.accuracy > 0 
    ? 1 / loc.accuracy
    : 1;
  console.log('Location:', {
    lat: loc.latitude,
    lng: loc.longitude,
    accuracy: loc.accuracy,
    weight: weight,
    contribution: {
      lat: loc.latitude * weight,
      lng: loc.longitude * weight
    }
  });
}
```

### 2. 중심 좌표 계산 과정 확인

```typescript
console.log('Center calculation:', {
  totalWeight,
  weightedLat,
  weightedLng,
  centerLat: weightedLat / totalWeight,
  centerLng: weightedLng / totalWeight,
  locations: recentLocations.map(loc => ({
    lat: loc.latitude,
    lng: loc.longitude,
    accuracy: loc.accuracy
  }))
});
```

### 3. 실제 위치와 비교

```typescript
// 알려진 실제 위치와 계산된 중심 좌표 비교
const actualLocation = { lat: 36.0322, lng: 129.3650 }; // 실제 태그 위치
const calculatedCenter = { lat: centerLat, lng: centerLng };
const distance = calculateDistance(
  actualLocation.lat,
  actualLocation.lng,
  calculatedCenter.lat,
  calculatedCenter.lng
);
console.log('Distance from actual location:', distance, 'm');
```

## 예상되는 오차 범위

### 현재 로직으로 인한 오차

- **가중치 계산 오류**: 정확도가 낮은 위치에 더 높은 가중치
  - 예: 정확도 50m 위치가 정확도 10m 위치보다 더 큰 영향
  - 결과: 중심 좌표가 실제 위치에서 20-50m 이상 벗어날 수 있음

- **최근 위치만 사용**: 오래된 정확한 위치 제외
  - 결과: GPS 오차가 누적되어 중심 좌표가 벗어남

- **순환 검증**: 잘못된 중심 좌표 기준으로 검증
  - 결과: 오차가 검증을 통과하여 더 커짐

## 관련 파일

- `carelink/src/lib/location/filtering.ts` - 필터링 유틸리티
  - `detectStationaryLocation()` 함수
  - `filterActualMovement()` 함수
  - `calculateDistance()` 함수
- `carelink/src/components/dashboard/map-view-client.tsx` - 지도 컴포넌트
  - 고정 위치 감지 호출
  - 실제 이동 경로 필터링 적용
  - 지도 표시 로직

