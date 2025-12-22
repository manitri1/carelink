# 위치 정확도 문제 분석 및 해결

## 문제 현상

실제 Smart Tag 2의 위치와 시스템에 표시되는 위치 정보가 많이 차이가 나는 경우

## 가능한 원인 분석

### 1. GPS 정확도 문제 (가장 흔한 원인)

#### 원인
- **실내 환경**: GPS 신호가 약하거나 차단되어 위치 정확도가 크게 떨어짐
- **날씨 조건**: 구름, 비, 눈 등이 GPS 신호를 방해
- **건물 간섭**: 고층 건물, 지하실 등에서 신호 반사로 인한 오차
- **GPS 칩 성능**: 저가형 GPS 칩은 정확도가 낮을 수 있음
- **GPS 다중 경로 오차**: GPS 신호가 건물이나 구조물에 반사되어 간접 경로로 수신 (도시 환경에서 흔함)

#### 확인 방법
```javascript
// 위치 데이터의 accuracy 값 확인
console.log('GPS 정확도:', location.accuracy); // 미터 단위
// accuracy가 50m 이상이면 정확도가 낮은 것
```

```sql
-- GPS 정확도 분포 확인
SELECT 
  accuracy,
  COUNT(*) as count,
  AVG(accuracy) as avg_accuracy,
  MIN(accuracy) as min_accuracy,
  MAX(accuracy) as max_accuracy
FROM location_logs
WHERE created_at >= NOW() - INTERVAL '1 day'
GROUP BY accuracy
ORDER BY accuracy;
```

#### 해결 방법
- 실외에서 테스트 (GPS 신호가 강한 곳)
- accuracy 값이 20m 이하인 데이터만 신뢰
- 여러 위치 데이터를 평균화하여 사용 (필터링)
- 정확도 필터링: accuracy > 50m인 데이터는 경고 표시 또는 제외

### 2. 좌표계 변환 오류

#### 원인
- **GeoJSON 형식 처리**: `[longitude, latitude]` 순서를 잘못 처리
- **좌표계 불일치**: WGS84, GRS80 등 다른 좌표계 사용
- **위도/경도 순서 혼동**: 일부 API는 `[lat, lng]`, 일부는 `[lng, lat]`

#### 현재 코드 확인
```typescript:carelink/src/app/api/webhooks/smartthings/route.ts
// 형식 3: GeoJSON 형식 [longitude, latitude] 배열
// GeoJSON은 [longitude, latitude] 순서이므로 반대로 변환
longitude = eventData.location.coordinates[0];
latitude = eventData.location.coordinates[1];
```

#### 확인 방법
1. SmartThings API에서 실제로 어떤 형식으로 데이터가 오는지 로그 확인
2. 수신된 원본 데이터와 변환된 데이터 비교
3. 지도에서 표시된 위치와 실제 위치 비교
4. 테스트 시 알려진 위치(예: 서울시청)로 검증

### 3. 위치 데이터 정규화 문제

#### 원인
```typescript:carelink/src/lib/location/validation.ts
export function normalizeLocationData(
  data: Partial<LocationData>
): LocationData {
  // 위도/경도는 필수 필드이므로 기본값 사용 금지
  if (data.latitude === undefined || data.latitude === null) {
    throw new Error('위도(latitude)는 필수 필드입니다.');
  }
  if (data.longitude === undefined || data.longitude === null) {
    throw new Error('경도(longitude)는 필수 필드입니다.');
  }
  // ...
}
```

**문제점**: 위도/경도가 없을 때 기본값 0을 사용하면 아프리카 기니만(0, 0) 좌표로 저장됨

#### 해결 방법
- 필수 필드 검증 강화
- 기본값 사용 금지 (에러 발생)

### 4. SmartThings API 응답 형식 불일치

#### 가능한 형식들
1. `{ latitude: 37.5665, longitude: 126.978 }`
2. `{ lat: 37.5665, lng: 126.978 }`
3. `{ coordinates: [126.978, 37.5665] }` (GeoJSON)
4. 기타 형식

#### 확인 방법
```typescript
// 웹훅 수신 시 원본 데이터 로깅
console.log('[SmartThings Webhook] 원본 위치 데이터:', JSON.stringify(eventData.location, null, 2));
```

#### 해결 방법
- 실제 SmartThings API 응답 형식 확인
- 모든 가능한 형식 처리 로직 추가
- 알 수 없는 형식일 경우 에러 발생 및 로깅

### 5. 데이터 수집 간격 문제

#### 원인
- **수집 간격이 너무 짧음**: 5초 간격은 GPS 업데이트 주기보다 빠를 수 있음
- **GPS 업데이트 주기**: 일반적으로 1-10초
- **이동 속도**: 빠르게 이동 중일 때 짧은 간격으로 인한 오차 누적

#### 확인 방법
```sql
-- 데이터 수집 간격 확인
SELECT 
  device_id,
  timestamp,
  LAG(timestamp) OVER (PARTITION BY device_id ORDER BY timestamp) as prev_timestamp,
  EXTRACT(EPOCH FROM (timestamp - LAG(timestamp) OVER (PARTITION BY device_id ORDER BY timestamp))) as interval_seconds
FROM location_logs
WHERE device_id = 'YOUR_DEVICE_ID'
ORDER BY timestamp DESC
LIMIT 20;
```

#### 해결 방법
- **수집 간격 조정**: 10-30초로 증가
- **이동 속도 기반 동적 간격**: 빠르게 이동 중일 때는 더 짧은 간격

### 6. 위치 데이터 필터링/스무딩 부재

#### 현재 상태
- **필터링 없음**: 모든 GPS 데이터를 그대로 저장
- **스무딩 없음**: 노이즈 제거 로직 없음
- **이상치 제거 없음**: 비정상적인 위치 점프 감지 없음

#### 필요한 기능
1. **이동 속도 기반 이상치 제거**
   - 이전 위치와의 거리와 시간으로 계산한 속도가 비정상적이면 제외
   - 예: 5초에 1km 이동 (720km/h) → 이상치

2. **Kalman 필터 또는 이동 평균**
   - 여러 위치 데이터를 평균화하여 노이즈 제거
   - 이동 방향과 속도를 고려한 예측

3. **정확도 기반 가중 평균**
   - 정확도가 높은 데이터에 더 높은 가중치 부여

### 7. 시간 지연으로 인한 위치 차이

#### 원인
- 위치 데이터 수집 시간과 표시 시간 사이의 지연
- 이동 중인 경우 시간 차이만큼 위치가 달라짐

#### 확인 방법
```typescript
const timeDiff = Date.now() - new Date(location.timestamp).getTime();
console.log('데이터 지연 시간:', timeDiff, 'ms');
```

```sql
-- 데이터 지연 시간 확인
SELECT 
  timestamp,
  created_at,
  EXTRACT(EPOCH FROM (created_at - timestamp)) as delay_seconds
FROM location_logs
WHERE device_id = 'YOUR_DEVICE_ID'
ORDER BY timestamp DESC
LIMIT 20;
```

#### 해결 방법
- 실시간 업데이트 주기 단축
- 타임스탬프 기반 위치 보정

### 8. 데이터베이스 저장/조회 과정에서의 오차

#### 확인 사항
- 저장 시 좌표 값이 변경되는지
- 조회 시 좌표 값이 변경되는지
- 부동소수점 정밀도 손실

#### 확인 방법
```typescript
// 저장 전
console.log('저장 전:', { lat: data.latitude, lng: data.longitude });

// 저장 후
console.log('저장 후:', { lat: saved.latitude, lng: saved.longitude });

// 조회 후
console.log('조회 후:', { lat: retrieved.latitude, lng: retrieved.longitude });
```

### 9. 지도 표시 오류

#### 원인
- Leaflet 지도 라이브러리의 좌표계 변환 문제
- 마커 위치 설정 오류

#### 확인 방법
- 지도에서 표시된 좌표와 실제 좌표 비교
- 브라우저 개발자 도구에서 마커 위치 확인

## 진단 체크리스트

### 1단계: 원본 데이터 확인
- [ ] SmartThings 웹훅에서 수신한 원본 위치 데이터 로그 확인
- [ ] 위도/경도 값이 유효한 범위인지 확인 (-90~90, -180~180)
- [ ] accuracy 값 확인 (정확도가 너무 낮지 않은지)

### 2단계: 데이터 변환 확인
- [ ] 좌표 형식 변환이 올바른지 확인
- [ ] 위도/경도 순서가 올바른지 확인
- [ ] 정규화 과정에서 값이 변경되지 않는지 확인

### 3단계: 저장/조회 확인
- [ ] 데이터베이스에 저장된 좌표 값 확인
- [ ] 조회 시 좌표 값이 변경되지 않는지 확인
- [ ] 부동소수점 정밀도 확인

### 4단계: 표시 확인
- [ ] 지도에 표시된 좌표와 실제 좌표 비교
- [ ] 마커 위치가 올바른지 확인

## 즉시 확인할 사항

### 1. 로그 확인
터미널에서 다음 로그들을 확인하세요:

```bash
# 원본 데이터
[SmartThings Webhook] Received location data: {...}

# 변환된 데이터
[SmartThings Webhook] Converted location: {...}

# 정규화된 데이터
[DB Supabase] 정규화된 위치 데이터: {...}

# 저장된 데이터
[DB Supabase] 저장된 위치 로그: {...}
```

### 2. 실제 위치와 비교
- 알려진 위치(예: 서울시청: 37.5665, 126.9780)에서 테스트
- 표시된 위치와 실제 위치의 거리 측정
- Google Maps나 Naver Maps에서 좌표 검증

### 3. GPS 정확도 확인
```javascript
// accuracy 값 확인
if (location.accuracy > 50) {
  console.warn('GPS 정확도가 낮습니다:', location.accuracy, 'm');
}
```

```sql
-- 최근 위치 데이터의 정확도 확인
SELECT 
  latitude,
  longitude,
  accuracy,
  timestamp,
  CASE 
    WHEN accuracy <= 10 THEN '매우 정확'
    WHEN accuracy <= 20 THEN '정확'
    WHEN accuracy <= 50 THEN '보통'
    WHEN accuracy <= 100 THEN '낮음'
    ELSE '매우 낮음'
  END as accuracy_level
FROM location_logs
WHERE device_id = 'YOUR_DEVICE_ID'
ORDER BY timestamp DESC
LIMIT 20;
```

## 권장 해결 방법

### 단기 해결책 (즉시 적용 가능)

1. **디버깅 로그 강화**: 모든 단계에서 좌표 값 로깅
2. **GPS 정확도 필터링**: accuracy > 50m인 데이터는 경고 표시
3. **알려진 위치로 테스트**: 서울시청 등 정확한 좌표로 검증
4. **정확도 필터링 추가**
   ```typescript
   if (normalizedLocation.accuracy && normalizedLocation.accuracy > 100) {
     console.warn('[DB Supabase] ⚠️ GPS 정확도가 매우 낮습니다:', normalizedLocation.accuracy, 'm');
   }
   ```
5. **이상치 제거 로직 추가**
   ```typescript
   // 이전 위치와의 거리 및 속도 계산
   const previousLocation = await getPreviousLocation(device.id);
   if (previousLocation) {
     const distance = calculateDistance(...);
     const timeDiff = (normalizedLocation.timestamp.getTime() - previousLocation.timestamp.getTime()) / 1000;
     const speed = distance / timeDiff; // m/s
     
     // 비정상적인 속도 (예: 50 m/s = 180 km/h 이상)
     if (speed > 50) {
       console.warn('[DB Supabase] ⚠️ 비정상적인 이동 속도 감지:', speed, 'm/s');
     }
   }
   ```
6. **데이터 수집 간격 조정**: 5초 → 10-15초로 증가

### 장기 해결책 (코드 개선)

1. **위치 데이터 검증 강화**: 
   - 필수 필드 검증
   - 좌표 범위 검증
   - accuracy 기반 필터링

2. **위치 데이터 평균화**:
   - 여러 위치 데이터를 평균화하여 노이즈 제거
   - 이동 속도 기반 이상치 제거

3. **위치 데이터 스무딩 구현**
   - 이동 평균 필터
   - Kalman 필터 적용
   - 가중 평균 (정확도 기반)

4. **이동 경로 보정**
   - 이전 위치와 다음 위치를 고려한 보정
   - 도로 네트워크에 맞춘 경로 보정 (Map Matching)

5. **다중 센서 융합**
   - 가속도계, 자이로스코프와 GPS 융합
   - 보행자 추적 알고리즘 (PDR: Pedestrian Dead Reckoning)

6. **실시간 위치 보정**:
   - 이동 방향과 속도 기반 위치 예측
   - Kalman 필터 등 적용

## 구현 예시

### 1. 정확도 필터링

```typescript
// carelink/src/lib/location/db-supabase.ts에 추가
if (normalizedLocation.accuracy && normalizedLocation.accuracy > 100) {
  console.warn('[DB Supabase] ⚠️ GPS 정확도가 매우 낮습니다:', normalizedLocation.accuracy, 'm');
  // 선택: 정확도가 너무 낮으면 저장하지 않음
  // throw new Error(`GPS accuracy too low: ${normalizedLocation.accuracy}m`);
}
```

### 2. 이상치 제거

```typescript
// 이전 위치와의 거리 및 속도 계산
const previousLocation = await getPreviousLocation(device.id);
if (previousLocation) {
  const distance = calculateDistance(
    previousLocation.latitude,
    previousLocation.longitude,
    normalizedLocation.latitude,
    normalizedLocation.longitude
  );
  const timeDiff = (normalizedLocation.timestamp.getTime() - previousLocation.timestamp.getTime()) / 1000;
  const speed = distance / timeDiff; // m/s
  
  // 비정상적인 속도 (예: 50 m/s = 180 km/h 이상)
  if (speed > 50) {
    console.warn('[DB Supabase] ⚠️ 비정상적인 이동 속도 감지:', speed, 'm/s');
    // 선택: 이상치로 판단하여 저장하지 않음
  }
}
```

### 3. 이동 평균 필터

```typescript
// 최근 N개 위치의 평균 계산
const recentLocations = await getRecentLocations(device.id, 5);
if (recentLocations.length >= 3) {
  const avgLat = recentLocations.reduce((sum, loc) => sum + loc.latitude, 0) / recentLocations.length;
  const avgLng = recentLocations.reduce((sum, loc) => sum + loc.longitude, 0) / recentLocations.length;
  
  // 평균 위치 사용 (단, 현재 위치와 차이가 너무 크지 않은 경우만)
  const distanceFromAvg = calculateDistance(
    avgLat, avgLng,
    normalizedLocation.latitude, normalizedLocation.longitude
  );
  
  if (distanceFromAvg < 100) { // 100m 이내
    normalizedLocation.latitude = avgLat;
    normalizedLocation.longitude = avgLng;
  }
}
```

## 추가 디버깅 코드

### 위치 데이터 추적 로그 추가

```typescript
// carelink/src/app/api/webhooks/smartthings/route.ts에 추가
console.log('[DEBUG] 원본 위치 데이터:', {
  raw: eventData.location,
  hasLatitude: eventData.location.latitude !== undefined,
  hasLongitude: eventData.location.longitude !== undefined,
  hasLat: eventData.location.lat !== undefined,
  hasLng: eventData.location.lng !== undefined,
  hasCoordinates: Array.isArray(eventData.location.coordinates),
});

console.log('[DEBUG] 변환된 좌표:', {
  latitude,
  longitude,
  accuracy: eventData.location.accuracy,
});
```

### 저장 전후 비교

```typescript
// carelink/src/lib/location/db-supabase.ts에 추가
console.log('[DEBUG] 저장 전 좌표:', {
  lat: smartTagData.location.latitude,
  lng: smartTagData.location.longitude,
});

console.log('[DEBUG] 저장 후 좌표:', {
  lat: logData.latitude,
  lng: logData.longitude,
  diff: {
    lat: Math.abs(logData.latitude - smartTagData.location.latitude),
    lng: Math.abs(logData.longitude - smartTagData.location.longitude),
  },
});
```

## 관련 파일

- `carelink/src/lib/location/validation.ts` - 위치 데이터 검증 및 정규화
- `carelink/src/lib/location/db-supabase.ts` - 위치 데이터 저장
- `carelink/src/app/api/webhooks/smartthings/route.ts` - SmartThings 웹훅 처리
- `carelink/src/app/api/location/receive/route.ts` - 위치 데이터 수신 API
- `carelink/src/lib/location/filtering.ts` - 위치 데이터 필터링

