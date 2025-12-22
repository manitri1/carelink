# 스마트 태그 데이터 표시 확인

**확인 일시:** 2025년 1월  
**목적:** 실제 스마트 태그 데이터가 화면에 표시되는지 확인

---

## ✅ 데이터 흐름 확인 결과

### 1. 위치 데이터 표시 경로

**보호자 관리 페이지 (`/caregiver`)**

```
SmartThings 스마트 태그
    ↓
SmartThings API (웹훅 또는 동기화)
    ↓
/api/webhooks/smartthings 또는 /api/smartthings/sync
    ↓
saveLocationData() → Supabase location_logs 테이블
    ↓
/api/location/patient/[patientId]
    ↓
useLatestLocation() / useLocationHistory() 훅
    ↓
EnhancedPatientDetail 컴포넌트
    ↓
화면 표시 (지도 + 테이블)
```

### 2. 실제 데이터 사용 확인

#### ✅ API 엔드포인트: 실제 데이터베이스 사용

**파일:** `carelink/src/app/api/location/patient/[patientId]/route.ts`

```typescript
// 실제 Supabase 데이터베이스에서 조회
const location = await findLatestLocationByPatientId(patientId);
const logs = await findLocationLogsByPatientId(patientId, limit, offset);
```

**확인 사항:**
- ✅ 목업 데이터 사용 안 함
- ✅ 실제 `location_logs` 테이블에서 데이터 조회
- ✅ `findLatestLocationByPatientId`, `findLocationLogsByPatientId` 함수 사용

#### ✅ React Hook: 실제 API 호출

**파일:** `carelink/src/hooks/use-location.ts`

```typescript
// 실제 API 엔드포인트 호출
const response = await fetch(`/api/location/patient/${patientId}?latest=true`, {
  headers: { Authorization: `Bearer ${token}` },
});
```

**확인 사항:**
- ✅ 5초마다 자동 갱신 (`refetchInterval: 5000`)
- ✅ 실제 API 응답 데이터 사용
- ✅ 목업 데이터 사용 안 함

#### ✅ 컴포넌트: 실제 데이터 표시

**파일:** `carelink/src/components/caregiver/enhanced-patient-detail.tsx`

```typescript
// 실제 훅에서 데이터 가져오기
const { data: latestLocation } = useLatestLocation(patient?.id || null);
const { data: locationHistory } = useLocationHistory(patient?.id || null, 50);

// 실제 데이터를 지도와 테이블에 표시
<MapView location={latestLocation} locations={locationHistory} />
```

**확인 사항:**
- ✅ 실제 위치 데이터를 지도에 표시
- ✅ 실제 위치 이력을 테이블에 표시
- ✅ 목업 데이터 사용 안 함

### 3. 데이터 저장 경로 확인

#### ✅ SmartThings 웹훅 수신

**파일:** `carelink/src/app/api/webhooks/smartthings/route.ts`

```typescript
// SmartThings에서 실제 위치 데이터 수신
const smartTagData: SmartTagData = {
  deviceId: eventData.deviceId,
  location: {
    latitude: eventData.location.latitude,
    longitude: eventData.location.longitude,
    // ...
  },
  batteryLevel: eventData.batteryLevel,
};

// 실제 데이터베이스에 저장
await saveLocationData(smartTagData);
```

**확인 사항:**
- ✅ SmartThings 웹훅에서 실제 데이터 수신
- ✅ 실제 데이터베이스에 저장

#### ✅ SmartThings 동기화

**파일:** `carelink/src/lib/smartthings/sync.ts`

```typescript
// SmartThings API에서 실제 기기 위치 조회
const status = await getDeviceLocation(userId, device.deviceId);

// 실제 데이터베이스에 저장
await saveLocationData(smartTagData);
```

**확인 사항:**
- ✅ SmartThings API에서 실제 위치 데이터 조회
- ✅ 실제 데이터베이스에 저장

---

## 🔍 하드코딩된 테스트 데이터 위치

### ⚠️ 테스트 목적의 하드코딩된 좌표

**파일:** `carelink/src/app/device/check/page.tsx`

```typescript
// 테스트용 기본 좌표 (서울시청)
const [latitude, setLatitude] = useState(37.5665);
const [longitude, setLongitude] = useState(126.9780);
```

**용도:**
- `/device/check` 페이지에서 위치 수신 API 테스트용
- 실제 데이터 표시에는 사용되지 않음
- 테스트 목적으로만 사용

**확인 사항:**
- ✅ 보호자 관리 페이지에는 영향 없음
- ✅ 실제 데이터 표시에는 사용되지 않음

---

## 📊 실제 데이터 표시 확인 방법

### 1. 데이터베이스 확인

**Supabase `location_logs` 테이블 확인:**

```sql
SELECT 
  id,
  patient_id,
  device_id,
  latitude,
  longitude,
  accuracy,
  battery_level,
  timestamp,
  created_at
FROM location_logs
ORDER BY timestamp DESC
LIMIT 10;
```

**확인 사항:**
- ✅ 실제 스마트 태그에서 수신한 위치 데이터가 있는지 확인
- ✅ `timestamp`가 최근 시간인지 확인
- ✅ `device_id`가 등록된 스마트 태그 ID와 일치하는지 확인

### 2. API 응답 확인

**브라우저 개발자 도구 → Network 탭:**

1. 보호자 관리 페이지 접속
2. 환자 선택
3. Network 탭에서 다음 요청 확인:
   - `GET /api/location/patient/[patientId]?latest=true`
   - `GET /api/location/patient/[patientId]?limit=50`

**확인 사항:**
- ✅ 응답 상태 코드: 200 OK
- ✅ 응답 본문에 실제 위치 데이터 포함
- ✅ `latitude`, `longitude` 값이 실제 좌표인지 확인

### 3. 화면 표시 확인

**보호자 관리 페이지 (`/caregiver`):**

1. 환자 선택
2. "이동 내역" 탭 확인
3. 다음 항목 확인:
   - ✅ 지도에 마커 표시 여부
   - ✅ 이동 경로 표시 여부
   - ✅ 테이블에 위치 이력 표시 여부
   - ✅ 시간, 위치, 정확도, 배터리 정보 표시 여부

---

## 🔧 문제 해결 가이드

### 문제 1: 위치 데이터가 표시되지 않음

**원인:**
- 스마트 태그가 등록되지 않음
- SmartThings 연결이 안 됨
- 데이터베이스에 위치 데이터가 없음

**해결 방법:**
1. **스마트 태그 등록 확인:**
   - `/device/check` 페이지에서 기기 등록 확인
   - 기기 ID가 데이터베이스 `devices` 테이블에 있는지 확인

2. **SmartThings 연결 확인:**
   - `/settings` 페이지에서 SmartThings 연결 상태 확인
   - OAuth 토큰이 유효한지 확인

3. **위치 데이터 수신 확인:**
   - SmartThings 웹훅이 정상 작동하는지 확인
   - `/api/smartthings/sync` API를 수동으로 호출하여 동기화

### 문제 2: 오래된 위치 데이터만 표시됨

**원인:**
- SmartThings 동기화가 실행되지 않음
- 웹훅이 정상 작동하지 않음

**해결 방법:**
1. **수동 동기화:**
   - `/api/smartthings/sync` API를 수동으로 호출
   - 또는 `/device/check` 페이지에서 "동기화" 버튼 클릭

2. **자동 동기화 확인:**
   - Cron job이 정상 작동하는지 확인
   - `/api/cron/sync-devices` 엔드포인트 확인

### 문제 3: 테스트 데이터가 표시됨

**원인:**
- `/device/check` 페이지에서 테스트 데이터를 전송했을 수 있음

**해결 방법:**
- 테스트 데이터는 실제 스마트 태그 데이터와 구분됨
- `device_id`와 `timestamp`를 확인하여 실제 데이터인지 확인

---

## 📝 요약

| 항목 | 상태 | 비고 |
|------|------|------|
| API 엔드포인트 | ✅ 실제 DB 사용 | 목업 데이터 없음 |
| React Hook | ✅ 실제 API 호출 | 5초마다 자동 갱신 |
| 컴포넌트 | ✅ 실제 데이터 표시 | 지도 + 테이블 |
| 데이터 저장 | ✅ 실제 DB 저장 | SmartThings 웹훅/동기화 |
| 테스트 데이터 | ⚠️ 테스트용만 | `/device/check` 페이지에서만 사용 |

**결론:** ✅ **실제 스마트 태그 데이터가 표시됩니다.**

화면에 표시되는 위치 데이터는:
- SmartThings API에서 수신한 실제 데이터
- Supabase 데이터베이스에 저장된 실제 데이터
- 목업 데이터가 아닌 실제 스마트 태그 위치 정보

---

## 🔗 관련 파일

- `carelink/src/app/api/location/patient/[patientId]/route.ts` - 위치 데이터 API
- `carelink/src/hooks/use-location.ts` - 위치 데이터 훅
- `carelink/src/components/caregiver/enhanced-patient-detail.tsx` - 환자 상세 컴포넌트
- `carelink/src/app/api/webhooks/smartthings/route.ts` - SmartThings 웹훅
- `carelink/src/lib/smartthings/sync.ts` - SmartThings 동기화
- `carelink/src/lib/location/db-supabase.ts` - 데이터베이스 저장

