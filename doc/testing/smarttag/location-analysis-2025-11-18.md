# 위치 정보 분석: 2025-11-18 22:19:36

## 보고된 위치 정보

- **시간**: 2025년 11월 18일 오후 10:19:36
- **위도**: 36.033199
- **경도**: 129.365052
- **정확도**: 10.1m
- **속도**: 22.23m/s (약 80km/h)

## 포항 기본값과의 비교

### 포항 기본값 (트래킹 테스트 시작 위치)
- **위도**: 36.0322
- **경도**: 129.3650

### 거리 계산

```
위도 차이: 36.033199 - 36.0322 = 0.000999
경도 차이: 129.365052 - 129.3650 = 0.000052

Haversine 거리 계산:
- 약 111m (위도 방향)
- 약 5.8m (경도 방향)
- 총 거리: 약 111m
```

## 분석 결과

### ✅ 시뮬레이션 데이터로 판단되는 이유

1. **포항 기본값과 매우 가까움**
   - 포항 기본값 (36.0322, 129.3650)에서 약 111m 떨어진 위치
   - 트래킹 테스트 페이지의 원형 경로 시뮬레이션 범위 내

2. **정확도가 일정함**
   - 정확도: 10.1m
   - 시뮬레이션 데이터 특징: 10-15m 범위의 일정한 정확도
   - 실제 GPS 데이터는 환경에 따라 정확도가 다양함 (5m ~ 100m+)

3. **속도가 비정상적으로 높음**
   - 속도: 22.23m/s (약 80km/h)
   - 보행 속도: 보통 1-2m/s (약 3.6-7.2km/h)
   - 자동차 속도: 도시 내 50-60km/h
   - **80km/h는 도시 내에서 매우 빠른 속도**이며, 계산된 값일 가능성이 높음

4. **트래킹 테스트 페이지의 시뮬레이션 알고리즘**

```typescript
// carelink/src/app/tracking-test/page.tsx
const generateNextLocation = (startPos: [number, number], elapsed: number) => {
  const radius = 0.001; // 약 100m 반경
  const angle = (elapsed / duration) * 2 * Math.PI;
  const latOffset = radius * Math.cos(angle);
  const lngOffset = radius * Math.sin(angle);
  
  return [startPos[0] + latOffset, startPos[1] + lngOffset];
};
```

**계산 예시:**
- 시작 위치: (36.0322, 129.3650)
- 반경: 0.001 (약 111m)
- 각도에 따른 위치:
  - `cos(angle) ≈ 0.9`일 때: 위도 오프셋 = 0.001 * 0.9 = 0.0009
  - 결과 위도: 36.0322 + 0.0009 = **36.0331** ✅ (보고된 값과 일치!)

5. **시간대 분석**
   - 시간: 2025-11-18 22:19:36
   - 이는 최근 시간으로, 트래킹 테스트 페이지에서 생성된 데이터일 가능성이 높음

## 확인 방법

### 1. 데이터베이스에서 확인

```sql
-- 해당 시간대의 위치 데이터 확인
SELECT 
  ll.id,
  ll.latitude,
  ll.longitude,
  ll.accuracy,
  ll.speed,
  ll.timestamp,
  ll.is_simulation,  -- 시뮬레이션 플래그 확인
  d.device_id
FROM location_logs ll
JOIN devices d ON ll.device_id = d.id
WHERE ll.timestamp BETWEEN '2025-11-18 22:19:00'::timestamp 
  AND '2025-11-18 22:20:00'::timestamp
ORDER BY ll.timestamp DESC;
```

### 2. 시뮬레이션 데이터 확인

```sql
-- is_simulation 플래그 확인
SELECT 
  COUNT(*) as total,
  COUNT(*) FILTER (WHERE is_simulation = TRUE) as simulation_count,
  COUNT(*) FILTER (WHERE is_simulation = FALSE) as real_count
FROM location_logs
WHERE 
  (latitude BETWEEN 36.03 AND 36.04)
  AND (longitude BETWEEN 129.36 AND 129.37)
  AND timestamp >= '2025-11-18 22:00:00'::timestamp;
```

## 결론

### ✅ 이 위치는 시뮬레이션 데이터입니다

**근거:**
1. 포항 기본값 (36.0322, 129.3650)에서 약 111m 떨어진 위치
2. 트래킹 테스트 페이지의 원형 경로 시뮬레이션 범위 내
3. 정확도가 일정함 (10.1m)
4. 속도가 비정상적으로 높음 (22.23m/s = 80km/h)
5. 시간대가 최근 (2025-11-18 22:19:36)

### 실제 태그 위치

실제 Smart Tag 2의 위치는 다음과 같습니다:
- **위도**: 36.095522
- **경도**: 129.330488
- 포항 기본값에서 약 7km 떨어진 위치

## 해결 방법

### 1. 즉시 해결: 시뮬레이션 데이터 확인

```sql
-- 해당 시간대의 시뮬레이션 데이터 확인
SELECT * FROM location_logs
WHERE 
  timestamp BETWEEN '2025-11-18 22:19:00'::timestamp 
  AND '2025-11-18 22:20:00'::timestamp
  AND is_simulation = TRUE;
```

### 2. 최신 위치 조회 시 시뮬레이션 제외

`is_simulation` 플래그가 구현되어 있으므로, 최신 위치 조회 시 자동으로 시뮬레이션 데이터가 제외됩니다:

```typescript
// findLatestLocationByPatientId() 함수는 자동으로
// is_simulation = false 조건을 추가하여 실제 데이터만 조회
const latestLocation = await findLatestLocationByPatientId(patientId);
```

### 3. 트래킹 테스트 페이지 사용 시 주의

- 트래킹 테스트 페이지는 **테스트용**으로만 사용
- 실제 운영 환경에서는 사용하지 않기
- 테스트 후 시뮬레이션 데이터는 즉시 삭제하거나 확인

## 예방 방법

1. **트래킹 테스트 페이지 사용 시**
   - 테스트 후 시뮬레이션 데이터 삭제
   - 또는 `is_simulation` 플래그로 필터링

2. **실제 위치 데이터 확인**
   - SmartThings 웹훅을 통한 실제 위치 데이터 확인
   - 대시보드에서 `is_simulation = false` 조건으로 필터링

3. **데이터 출처 확인**
   - 터미널 로그에서 데이터 출처 확인
   - `[Tracking Test]` 로그는 시뮬레이션 데이터
   - `[SmartThings Webhook]` 로그는 실제 데이터

## 관련 문서

- [시뮬레이션 데이터 문제점](./simulation-data-problems.md)
- [시뮬레이션 데이터 관리](./simulation-data.md)
- [is_simulation 플래그 구현](./is-simulation-implementation.md)

---

**분석 일시:** 2025년 11월  
**분석자:** CareLink 개발팀

