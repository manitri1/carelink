# 최근 이동 내역 반영 방식 및 SmartThings 앱과의 위치 차이

## 📍 최근 이동 내역 반영 방식

### 1. 데이터 수신 경로

#### 경로 A: SmartThings 웹훅 (실시간)
```
SmartThings 스마트 태그
    ↓ (위치 업데이트 시)
SmartThings 서버
    ↓ (웹훅 호출)
/api/webhooks/smartthings
    ↓
saveLocationData()
    ↓
Supabase location_logs 테이블
```

**특징:**
- 위치가 업데이트될 때마다 즉시 전송
- 가장 빠른 반영 속도
- 웹훅이 제대로 설정되어 있어야 함

#### 경로 B: SmartThings 동기화 (주기적)
```
사용자 액션 또는 스케줄러
    ↓
syncDeviceLocation()
    ↓
getDeviceLocation() (SmartThings API 호출)
    ↓
saveLocationData()
    ↓
Supabase location_logs 테이블
```

**특징:**
- 수동 동기화 또는 주기적 실행 필요
- 웹훅보다 지연 가능
- API 호출 제한 고려 필요

### 2. 데이터 조회 및 표시

```
useLocationHistory() 훅
    ↓ (5초마다 최신 위치, 30초마다 이력)
/api/location/patient/[patientId]
    ↓
findLocationLogsByPatientId()
    ↓
Supabase location_logs 테이블 조회
    ↓
보호자 관리 페이지 테이블 표시
```

**갱신 주기:**
- 최신 위치: 5초마다 자동 갱신
- 이동 이력: 30초마다 자동 갱신
- `staleTime: 0`으로 항상 최신 데이터 조회

---

## 🔍 SmartThings 앱과 위치가 다른 이유

### 가능한 원인들

#### 1. **웹훅 미설정 또는 실패**
- SmartThings Schema App에 웹훅 URL이 제대로 설정되지 않음
- 웹훅 서명 검증 실패
- 네트워크 문제로 웹훅 전송 실패

**확인 방법:**
```bash
# 서버 로그에서 웹훅 수신 확인
[SmartThings Webhook] Received location data: ...
[SmartThings Webhook] Saved location for device ...
```

#### 2. **동기화 주기 차이**
- SmartThings 앱: 실시간 위치 표시
- CareLink: 웹훅 또는 동기화를 통해서만 업데이트
- 동기화가 자주 실행되지 않으면 지연 발생

**해결 방법:**
- 웹훅 설정 확인 및 활성화
- 주기적 동기화 스케줄 설정

#### 3. **좌표 변환 문제**
- SmartThings API가 다양한 형식으로 응답 가능:
  - `{ latitude, longitude }`
  - `{ lat, lng }`
  - GeoJSON `[longitude, latitude]` 배열
- 변환 로직이 잘못되면 위치가 반대로 저장될 수 있음

**이미 수정됨:**
- `carelink/src/lib/smartthings/api.ts`: 여러 형식 지원
- `carelink/src/app/api/webhooks/smartthings/route.ts`: 좌표 변환 로직 추가

#### 4. **타임스탬프 차이**
- SmartThings 앱: 스마트 태그의 최신 위치 표시
- CareLink: 데이터베이스에 저장된 마지막 위치 표시
- 웹훅 지연 또는 동기화 지연으로 시간 차이 발생

#### 5. **데이터베이스 저장 실패**
- 위치 데이터 저장 중 오류 발생
- 기기 매핑 실패 (deviceId 불일치)
- 권한 문제

---

## 🛠️ 문제 해결 방법

### 1. 웹훅 확인

**서버 로그 확인:**
```bash
# 웹훅 수신 로그
[SmartThings Webhook] Received location data: {...}
[SmartThings Webhook] Converted location: { latitude: ..., longitude: ... }
[SmartThings Webhook] Saved location for device ...
```

**웹훅이 없으면:**
- SmartThings Schema App 설정 확인
- Target URL이 올바른지 확인
- ngrok URL이 유효한지 확인

### 2. 동기화 확인

**수동 동기화:**
```typescript
// API 엔드포인트 호출
POST /api/smartthings/sync
```

**자동 동기화:**
- 스케줄러 설정 확인
- 주기적 실행 로직 확인

### 3. 데이터베이스 확인

**최신 위치 확인:**
```sql
SELECT * FROM location_logs 
WHERE patient_id = '환자ID' 
ORDER BY timestamp DESC 
LIMIT 10;
```

**좌표 확인:**
- SmartThings 앱의 좌표와 비교
- 위도/경도 순서 확인
- 값이 반대로 저장되었는지 확인

### 4. 디버깅 로그 확인

**개발 환경에서:**
```typescript
// SmartThings API 응답 로그
[SmartThings API] Device location response: {...}
[SmartThings API] Location data: { latitude: ..., longitude: ... }

// 웹훅 수신 로그
[SmartThings Webhook] Received location data: {...}
[SmartThings Webhook] Converted location: { latitude: ..., longitude: ... }
```

---

## 📊 데이터 흐름 다이어그램

```
┌─────────────────┐
│ SmartThings     │
│ 스마트 태그      │
└────────┬────────┘
         │ 위치 업데이트
         ↓
┌─────────────────┐
│ SmartThings     │
│ 서버            │
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
    ↓         ↓
┌────────┐ ┌──────────────┐
│ 웹훅   │ │ API 동기화    │
│ (실시간)│ │ (주기적)     │
└───┬────┘ └──────┬───────┘
    │             │
    └─────┬───────┘
          ↓
┌─────────────────┐
│ CareLink API    │
│ /api/webhooks/  │
│ smartthings     │
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│ saveLocationData│
│ 좌표 변환 및 저장│
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│ Supabase DB     │
│ location_logs   │
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│ useLocationHistory│
│ (5초/30초 갱신)  │
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│ 보호자 관리 페이지│
│ 이동 내역 테이블 │
└─────────────────┘
```

---

## ✅ 권장 사항

1. **웹훅 우선 사용**
   - 실시간 업데이트를 위해 웹훅 설정 필수
   - 웹훅 서명 검증 구현

2. **동기화 백업**
   - 웹훅 실패 시를 대비한 주기적 동기화
   - 최소 5분마다 동기화 권장

3. **로깅 강화**
   - 모든 위치 데이터 수신/저장 로그 기록
   - 좌표 변환 전후 값 비교

4. **에러 처리**
   - 웹훅 실패 시 재시도 로직
   - 동기화 실패 시 알림

---

## 🔧 즉시 확인할 사항

### 1. 서버 로그 확인

#### 개발 환경 (로컬 서버)

**터미널에서 확인:**
```bash
# Next.js 개발 서버 실행 중인 터미널에서 확인
npm run dev

# 다음 로그들이 출력되는지 확인:
```

**확인할 로그 메시지:**

1. **웹훅 수신 로그** (개발 환경에서만)
   ```
   [SmartThings Webhook] Received location data: {
     "latitude": 36.064269,
     "longitude": 129.325154,
     ...
   }
   ```

2. **좌표 변환 로그** (개발 환경에서만)
   ```
   [SmartThings Webhook] Converted location: {
     "latitude": 36.064269,
     "longitude": 129.325154
   }
   ```

3. **저장 성공 로그** (항상 출력)
   ```
   [SmartThings Webhook] Saved location for device {deviceId}: 36.064269, 129.325154
   ```

4. **저장 실패 로그** (에러 발생 시)
   ```
   [SmartThings Webhook] Error: ...
   [DB Supabase] 위치 데이터 저장 실패: ...
   ```

5. **API 동기화 로그** (수동 동기화 시)
   ```
   [SmartThings API] Device location response: {...}
   [SmartThings API] Location data: { latitude: ..., longitude: ... }
   [SmartThings Sync] Saved location for device {deviceId}: ...
   ```

#### 프로덕션 환경

**서버 로그 확인 방법:**
- 배포 플랫폼의 로그 대시보드 확인 (Vercel, AWS, 등)
- 로그 파일 직접 확인
- 모니터링 도구 사용

**참고:** 프로덕션에서는 개발 환경 전용 로그(`process.env.NODE_ENV === 'development'`)는 출력되지 않습니다.

#### 로그가 없을 때 확인 사항

1. **웹훅이 전혀 수신되지 않는 경우:**
   - SmartThings Schema App의 Target URL 확인
   - ngrok URL이 유효한지 확인 (개발 환경)
   - 웹훅 서명 검증 실패 여부 확인
   - 네트워크 방화벽 설정 확인

2. **웹훅은 수신되지만 저장 실패:**
   - 데이터베이스 연결 확인
   - 기기 매핑 확인 (deviceId가 데이터베이스에 존재하는지)
   - 권한 문제 확인

3. **좌표 변환 로그가 없는 경우:**
   - 개발 환경이 아닌 경우 정상 (프로덕션에서는 출력 안 됨)
   - 개발 환경인데도 없으면 로그 레벨 확인

#### 브라우저 개발자 도구에서 확인

**Network 탭:**
- `/api/webhooks/smartthings` 요청 확인
- 요청/응답 본문 확인
- 상태 코드 확인 (200, 400, 500 등)

**Console 탭:**
- 클라이언트 측 에러 메시지 확인
- API 호출 실패 메시지 확인

### 2. 데이터베이스 확인

**Supabase 대시보드에서 확인:**
```sql
-- 최신 위치 데이터 확인
SELECT * FROM location_logs 
WHERE patient_id = '환자ID' 
ORDER BY timestamp DESC 
LIMIT 10;

-- 특정 기기의 위치 데이터 확인
SELECT * FROM location_logs 
WHERE device_id = '기기ID'
ORDER BY timestamp DESC 
LIMIT 10;

-- 오늘 저장된 위치 데이터 개수 확인
SELECT COUNT(*) FROM location_logs 
WHERE DATE(timestamp) = CURRENT_DATE;
```

**확인 사항:**
- 최신 위치 데이터 존재 여부
- 타임스탬프가 최근인지 확인
- 좌표 값이 유효한 범위인지 확인 (위도: -90~90, 경도: -180~180)
- 위도/경도 순서 확인

### 3. SmartThings 앱과 비교

**비교 방법:**
1. SmartThings 앱에서 현재 위치 좌표 확인
2. CareLink 보호자 관리 페이지의 최신 이동 내역 좌표 확인
3. 직접 비교:
   - 위도 값 비교
   - 경도 값 비교
   - 순서 확인 (위도, 경도 vs 경도, 위도)

**예상되는 차이:**
- 시간 차이: SmartThings 앱은 실시간, CareLink는 웹훅/동기화 후
- 정확도 차이: GPS 정확도에 따른 미세한 차이 (수십 미터)
- 좌표계 차이: WGS84 vs 다른 좌표계 (일반적으로 WGS84 사용)

**문제가 되는 차이:**
- 좌표가 완전히 다른 지역 (수백 km 이상)
- 위도와 경도가 반대로 저장됨
- 좌표 값이 비정상적 (0, 0 또는 범위를 벗어남)

