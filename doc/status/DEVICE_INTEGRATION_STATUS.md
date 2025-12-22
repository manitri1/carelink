# 기기 연동 현황 및 추가 작업 가이드

**작성일:** 2025년 11월  
**목적:** 현재 시스템의 기기 연동 상태를 파악하고, 실제 기기에서 자동으로 데이터를 수신하기 위한 추가 작업을 정리

---

## 📊 현재 구현 상태

### ✅ 구현 완료된 기능

1. **기기 등록 시스템**
   - 웹 UI를 통한 기기 등록 (`/settings`)
   - API를 통한 기기 등록 (`POST /api/devices`)
   - 기기 정보 저장 (deviceId, patientId, deviceType, batteryLevel 등)
   - 기기 목록 조회 (`GET /api/devices`)

2. **위치 데이터 수신 API (추상화 시스템)**
   - 통합 위치 데이터 수신 엔드포인트 (`POST /api/location/receive`)
   - 위치 서비스 추상화 시스템 (LocationProcessor)
   - Smart Tag2 및 Traccar 지원
   - 서비스 제공자 자동 감지 기능
   - 데이터 검증 및 저장 기능
   - 기기 상태 업데이트 (lastSeen, batteryLevel)
   
3. **웹훅 수신 기능**
   - SmartThings 웹훅 엔드포인트 (`POST /api/webhooks/smartthings`) ✅
   - Traccar 웹훅 엔드포인트 (`POST /api/webhooks/traccar`) ✅

4. **데이터 저장 및 조회**
   - Supabase 데이터베이스 연동
   - 위치 로그 저장 (`location_logs` 테이블)
   - 최신 위치 조회 (`GET /api/location/patient/[patientId]`)
   - 위치 이력 조회

5. **대시보드 표시**
   - 실시간 위치 표시 (Leaflet 지도)
   - 배터리 상태 모니터링
   - 위치 이력 표시

### ✅ 최근 추가된 기능 (2025년 1월)

1. **위치 서비스 추상화 시스템**
   - 다양한 위치 서비스 지원을 위한 어댑터 패턴 구현
   - Smart Tag2 어댑터 (SmartTagAdapter)
   - Traccar 어댑터 (TraccarAdapter)
   - 서비스 제공자 자동 감지 기능
   - 환경 변수 기반 서비스 선택

2. **Traccar 지원**
   - Traccar 웹훅 수신 기능
   - Traccar 위치 데이터 형식 처리
   - Traccar 설정 관리

### ❌ 현재 구현되지 않은 기능

1. **실제 기기에서 자동 데이터 수신**
   - SmartThings Find API 직접 연동 ❌
   - 백그라운드 서비스/크론잡 ❌
   - OAuth 인증 (SmartThings API) ❌

2. **자동화된 위치 업데이트**
   - 주기적인 위치 데이터 폴링 ❌
   - 실시간 위치 업데이트 알림 ❌
   - 네트워크 기반 위치 추적 ❌

---

## 🔍 현재 동작 방식

### 현재 데이터 흐름

```
[위치 서비스]
    ├─ SmartThings Webhook
    ├─ Traccar Webhook
    └─ 수동 전송 (테스트)
         │
         ▼
[통합 위치 수신 API]
    ├─ POST /api/webhooks/smartthings
    ├─ POST /api/webhooks/traccar
    └─ POST /api/location/receive
         │
         ▼
[LocationProcessor]
    ├─ 서비스 제공자 자동 감지
    ├─ 어댑터 선택 (SmartTagAdapter / TraccarAdapter)
    └─ 데이터 변환 및 검증
         │
         ▼
[데이터베이스 저장]
    ↓
[대시보드 표시]
```

### 현재 테스트 방법

1. **웹 UI를 통한 테스트** (`/device/check` 페이지)
   - 브라우저의 Geolocation API 사용
   - 수동으로 "위치 테스트" 버튼 클릭
   - 실제 기기와는 무관

2. **API를 통한 수동 테스트**
   
   **Smart Tag 형식:**
   ```bash
   curl -X POST http://localhost:3000/api/location/receive \
     -H "Content-Type: application/json" \
     -H "X-Location-Service-Provider: smarttag" \
     -d '{
       "deviceId": "galaxy-smarttag2-001",
       "location": {
         "latitude": 37.5665,
         "longitude": 126.9780
       },
       "batteryLevel": 85
     }'
   ```
   
   **Traccar 형식:**
   ```bash
   curl -X POST http://localhost:3000/api/location/receive \
     -H "Content-Type: application/json" \
     -H "X-Location-Service-Provider: traccar" \
     -d '{
       "deviceId": "12345",
       "latitude": 37.5665,
       "longitude": 126.9780,
       "fixTime": "2025-01-15T10:30:00Z"
     }'
   ```

3. **Postman/Thunder Client 등을 통한 테스트**
   - 수동으로 요청 본문 작성
   - 실제 기기 데이터와 무관

---

## 🚧 실제 기기 연동을 위해 필요한 작업

### 1. SmartThings Find API 연동 (권장 방법)

#### 1.1 SmartThings Developer 계정 및 앱 등록

**필요 작업:**
1. [Samsung Developers](https://developer.samsung.com/) 계정 생성
2. SmartThings 앱 등록
3. OAuth 2.0 클라이언트 ID/Secret 발급
4. API 권한 요청 (Device Location, Device Status 등)

**참고 문서:**
- [SmartThings API 공식 문서](https://developer.samsung.com/smartthings)
- [SmartThings Find API 가이드](https://developer.samsung.com/smartthings/find)

#### 1.2 OAuth 인증 구현

**필요 파일:**
- `src/lib/smartthings/auth.ts` - OAuth 인증 로직
- `src/app/api/smartthings/callback/route.ts` - OAuth 콜백 처리
- `src/app/api/smartthings/token/route.ts` - 토큰 갱신

**구현 내용:**
```typescript
// 예시: OAuth 인증 플로우
1. 사용자가 SmartThings 계정으로 로그인
2. OAuth 인증 코드 받기
3. Access Token 및 Refresh Token 발급
4. 토큰을 데이터베이스에 저장 (암호화)
5. API 호출 시 토큰 사용
```

#### 1.3 SmartThings Find API 클라이언트 구현

**필요 파일:**
- `src/lib/smartthings/api.ts` - API 클라이언트
- `src/lib/smartthings/types.ts` - 타입 정의

**구현 내용:**
```typescript
// 예시: 기기 위치 조회
async function getDeviceLocation(deviceId: string, accessToken: string) {
  const response = await fetch(
    `https://api.smartthings.com/v1/devices/${deviceId}/location`,
    {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      }
    }
  );
  return response.json();
}
```

#### 1.4 백그라운드 서비스 구현

**옵션 1: Next.js API Route + Cron Job (Vercel Cron)**
- `src/app/api/cron/sync-devices/route.ts` - 주기적 동기화
- `vercel.json` - Cron 설정

**옵션 2: 별도 Node.js 서비스**
- 독립적인 백그라운드 서비스
- `node-cron` 또는 `bull` 사용
- 데이터베이스에서 등록된 기기 목록 조회
- 주기적으로 SmartThings API 호출
- 위치 데이터를 `/api/location/receive`로 전송

**옵션 3: Serverless Function (AWS Lambda, Google Cloud Functions)**
- 클라우드 서비스의 스케줄러 사용
- 주기적으로 실행되는 함수

#### 1.5 웹훅 수신 기능 (선택사항)

**필요 파일:**
- `src/app/api/webhooks/smartthings/route.ts` - 웹훅 수신 엔드포인트

**구현 내용:**
```typescript
// SmartThings에서 위치 업데이트 시 웹훅 호출
export async function POST(request: NextRequest) {
  const webhook = await request.json();
  
  // 웹훅 검증
  // 위치 데이터 추출
  // /api/location/receive로 전달
}
```

---

### 2. 대안: 직접 BLE/GPS 통신 (복잡함, 권장하지 않음)

#### 2.1 BLE 스캐너 구현

**필요 작업:**
- Node.js BLE 라이브러리 사용 (`noble`, `@abandonware/noble`)
- 서버에서 BLE 기기 스캔
- 기기 ID 매칭
- 위치 데이터 추출

**제약사항:**
- 서버가 BLE 하드웨어에 접근 가능해야 함
- 근거리 통신만 가능 (약 100m)
- 배터리 소모 증가

#### 2.2 GPS 데이터 직접 수신

**필요 작업:**
- GPS 수신기 하드웨어 필요
- 시리얼 통신 또는 USB 연결
- NMEA 프로토콜 파싱

**제약사항:**
- 하드웨어 추가 비용
- 서버 위치에 제약
- 갤럭시 워치는 직접 연결 불가

---

## 📋 구현 우선순위 및 단계별 계획

### Phase 1: SmartThings API 연동 준비 (1-2주)

1. **개발 환경 설정**
   - [ ] Samsung Developers 계정 생성
   - [ ] SmartThings 앱 등록
   - [ ] OAuth 클라이언트 ID/Secret 발급
   - [ ] 환경 변수 설정 (`.env.local`)

2. **OAuth 인증 구현**
   - [ ] OAuth 인증 플로우 구현
   - [ ] 토큰 저장 및 관리
   - [ ] 토큰 갱신 로직

### Phase 2: API 클라이언트 구현 (1주)

3. **SmartThings API 클라이언트**
   - [ ] 기기 목록 조회 API
   - [ ] 기기 위치 조회 API
   - [ ] 기기 상태 조회 API
   - [ ] 에러 처리 및 재시도 로직

### Phase 3: 자동화 구현 (1-2주)

4. **백그라운드 서비스**
   - [ ] 등록된 기기 목록 조회
   - [ ] 주기적 위치 데이터 폴링 (5-30초 간격)
   - [ ] 위치 데이터를 `/api/location/receive`로 전송
   - [ ] 에러 처리 및 로깅

5. **웹훅 수신 (선택사항)**
   - [ ] 웹훅 엔드포인트 구현
   - [ ] 웹훅 검증
   - [ ] 실시간 위치 업데이트 처리

### Phase 4: 테스트 및 최적화 (1주)

6. **테스트 및 최적화**
   - [ ] 실제 기기로 테스트
   - [ ] 성능 최적화
   - [ ] 에러 처리 개선
   - [ ] 모니터링 및 알림 설정

---

## 🔧 필요한 기술 스택

### 필수
- **Next.js API Routes** - 백엔드 API 구현
- **OAuth 2.0** - SmartThings 인증
- **HTTP Client** - SmartThings API 호출 (fetch 또는 axios)
- **데이터베이스** - 토큰 및 기기 정보 저장 (이미 Supabase 사용 중)

### 선택
- **Vercel Cron** - 주기적 작업 실행 (Vercel 배포 시)
- **node-cron** - 서버에서 주기적 작업 실행
- **Queue System** (Bull, BullMQ) - 작업 큐 관리 (선택사항)

---

## 📝 환경 변수 설정

### 위치 서비스 설정

```env
# 기본 위치 서비스 제공자 선택
LOCATION_SERVICE_PROVIDER=smarttag  # 또는 traccar

# SmartThings 설정
SMARTTHINGS_WEBHOOK_SECRET=your_webhook_secret

# Traccar 설정
TRACCAR_API_URL=http://localhost:8082
TRACCAR_API_KEY=your_api_key
TRACCAR_WEBHOOK_SECRET=your_webhook_secret
```

### SmartThings API 연동 (향후 구현)

```env
# SmartThings API
SMARTTHINGS_CLIENT_ID=your_client_id
SMARTTHINGS_CLIENT_SECRET=your_client_secret
SMARTTHINGS_REDIRECT_URI=http://localhost:3000/api/smartthings/callback

# 토큰 암호화 (선택사항)
SMARTTHINGS_TOKEN_ENCRYPTION_KEY=your_encryption_key
```

자세한 설정 방법은 [위치 서비스 설정 가이드](../setup/LOCATION_SERVICE_CONFIG.md)를 참조하세요.

---

## ⚠️ 주의사항

1. **API 호출 제한**
   - SmartThings API는 호출 제한이 있을 수 있음
   - Rate limiting 처리 필요
   - 적절한 폴링 간격 설정 (5-30초 권장)

2. **토큰 보안**
   - Access Token 및 Refresh Token은 암호화하여 저장
   - 환경 변수에 민감한 정보 저장 금지
   - 토큰 만료 시 자동 갱신 로직 필요

3. **에러 처리**
   - 네트워크 오류 처리
   - API 오류 처리
   - 기기 연결 실패 처리
   - 재시도 로직 구현

4. **개인정보 보호**
   - 위치 데이터는 암호화하여 저장 (이미 구현됨)
   - SmartThings 계정 정보 보호
   - GDPR 준수

---

## 📚 참고 자료

### 공식 문서
- [Samsung SmartThings Developers](https://developer.samsung.com/smartthings)
- [SmartThings Find API](https://developer.samsung.com/smartthings/find)
- [SmartThings OAuth Guide](https://developer.samsung.com/smartthings/docs/guides/oauth)

### 관련 문서
- [기기 등록 가이드](./ss_smarttag.md)
- [테스트 시나리오](./usecase_test1.md)

---

## ✅ 체크리스트

### 현재 상태 확인
- [x] 기기 등록 기능 구현 완료
- [x] 위치 데이터 수신 API 구현 완료
- [x] 위치 서비스 추상화 시스템 구현 완료
- [x] Smart Tag2 어댑터 구현 완료
- [x] Traccar 어댑터 구현 완료
- [x] SmartThings 웹훅 수신 기능 구현 완료
- [x] Traccar 웹훅 수신 기능 구현 완료
- [x] 데이터베이스 저장 기능 구현 완료
- [x] 대시보드 표시 기능 구현 완료
- [ ] SmartThings Find API 직접 연동 미구현
- [ ] 자동 위치 업데이트 (폴링) 미구현

### 다음 단계
- [ ] Samsung Developers 계정 생성
- [ ] SmartThings 앱 등록
- [ ] OAuth 인증 구현
- [ ] API 클라이언트 구현
- [ ] 백그라운드 서비스 구현
- [ ] 실제 기기 테스트

---

**결론:** 현재 시스템은 **위치 서비스 추상화 시스템**을 통해 Smart Tag2와 Traccar를 모두 지원합니다. 웹훅을 통한 실시간 위치 데이터 수신이 가능하며, 환경 변수 설정만으로 서비스를 전환할 수 있습니다. SmartThings Find API 직접 연동을 통한 자동 폴링 기능은 향후 구현 예정입니다.

**참고 문서:**
- [위치 서비스 설정 가이드](../setup/LOCATION_SERVICE_CONFIG.md)
- [기기 등록 가이드](../setup/ss_smarttag.md)

