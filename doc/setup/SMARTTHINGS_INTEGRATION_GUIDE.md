# SmartThings Find API 연동 가이드

**작성일:** 2025년 11월  
**목적:** 실제 기기(갤럭시 스마트 태그2, 갤럭시 워치)에서 자동으로 위치 데이터를 수신하기 위한 SmartThings Find API 연동 가이드

---

## 📋 목차

1. [개요](#1-개요)
2. [사전 준비](#2-사전-준비)
3. [환경 변수 설정](#3-환경-변수-설정)
4. [데이터베이스 마이그레이션](#4-데이터베이스-마이그레이션)
5. [OAuth 인증 설정](#5-oauth-인증-설정)
6. [사용 방법](#6-사용-방법)
7. [API 엔드포인트](#7-api-엔드포인트)
8. [백그라운드 서비스](#8-백그라운드-서비스)
9. [문제 해결](#9-문제-해결)

---

## 1. 개요

### 구현된 기능

✅ **OAuth 2.0 인증**
- SmartThings 계정 연동
- Access Token 및 Refresh Token 관리
- 자동 토큰 갱신

✅ **SmartThings API 클라이언트**
- 기기 목록 조회
- 기기 위치 조회
- 에러 처리 및 재시도 로직
- Rate limiting 처리

✅ **백그라운드 동기화**
- Vercel Cron Job 지원
- 주기적 위치 데이터 폴링 (30초 간격)
- 자동 위치 데이터 저장

✅ **웹훅 수신** (선택사항)
- 실시간 위치 업데이트 수신
- 웹훅 검증 (구현 필요)

✅ **설정 UI**
- SmartThings 연결/해제
- 수동 동기화
- 연결 상태 확인

---

## 2. 사전 준비

### 2.1 Samsung Developers 계정 생성

1. [Samsung Developers](https://developer.samsung.com/) 접속
2. 계정 생성 및 로그인
3. SmartThings 앱 등록

### 2.2 SmartThings 앱 등록

1. **앱 등록**
   - 앱 이름: CareLink
   - 앱 설명: 치매 환자 위치 추적 플랫폼
   - OAuth Redirect URI: `http://localhost:3000/api/smartthings/callback` (개발)
   - OAuth Redirect URI: `https://your-domain.com/api/smartthings/callback` (프로덕션)

2. **API 권한 요청**
   - Device Location
   - Device Status
   - Device List

3. **OAuth 클라이언트 정보 발급**
   - Client ID
   - Client Secret

---

## 3. 환경 변수 설정

`.env.local` 파일에 다음 변수를 추가합니다:

```env
# SmartThings API
SMARTTHINGS_CLIENT_ID=your_client_id
SMARTTHINGS_CLIENT_SECRET=your_client_secret
SMARTTHINGS_REDIRECT_URI=http://localhost:3000/api/smartthings/callback

# App URL (for OAuth redirect)
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Cron Secret (for Vercel Cron authentication)
CRON_SECRET=your_random_secret_string

# Test User ID (optional, for cron job testing)
TEST_USER_ID=optional_test_user_id
```

**참고:** `.env.example` 파일을 참조하세요.

---

## 4. 데이터베이스 마이그레이션

Supabase에서 다음 SQL을 실행하여 `smartthings_tokens` 테이블을 생성합니다:

```sql
-- supabase/migrations/20251115000000_create_smartthings_tokens.sql 파일 참조
```

또는 Supabase Dashboard에서 직접 실행:

1. Supabase Dashboard → SQL Editor
2. `supabase/migrations/20251115000000_create_smartthings_tokens.sql` 파일 내용 복사
3. 실행

---

## 5. OAuth 인증 설정

### 5.1 SmartThings 앱 설정

1. Samsung Developers Dashboard 접속
2. SmartThings 앱 선택
3. OAuth 설정에서 Redirect URI 추가:
   - 개발: `http://localhost:3000/api/smartthings/callback`
   - 프로덕션: `https://your-domain.com/api/smartthings/callback`

### 5.2 환경 변수 확인

`.env.local` 파일에 다음이 설정되어 있는지 확인:
- `SMARTTHINGS_CLIENT_ID`
- `SMARTTHINGS_CLIENT_SECRET`
- `SMARTTHINGS_REDIRECT_URI`

---

## 6. 사용 방법

### 6.1 SmartThings 연결

1. **설정 페이지 접속**
   - `/settings` 페이지로 이동
   - "기기" 탭 선택

2. **SmartThings 연결**
   - "SmartThings 연동" 카드에서 "SmartThings 연결" 버튼 클릭
   - SmartThings 로그인 페이지로 리다이렉트
   - 계정 로그인 및 권한 승인
   - 자동으로 설정 페이지로 돌아옴

3. **연결 확인**
   - "SmartThings 계정이 연결되어 있습니다" 메시지 확인
   - 토큰 만료 시간 확인

### 6.2 수동 동기화

1. **설정 페이지 접속**
2. **"지금 동기화" 버튼 클릭**
   - 등록된 기기의 위치 데이터를 즉시 동기화
   - 동기화 완료 토스트 메시지 확인

### 6.3 자동 동기화

- **Vercel Cron Job** (프로덕션)
  - `vercel.json`에 설정된 Cron Job이 30초마다 자동 실행
  - 등록된 모든 기기의 위치 데이터를 자동으로 동기화

- **로컬 개발 환경**
  - 별도 스크립트 실행 필요 (선택사항)
  - 또는 수동 동기화 사용

### 6.4 연결 해제

1. **설정 페이지 접속**
2. **"연결 해제" 버튼 클릭**
3. **확인 다이얼로그에서 확인**
   - SmartThings 토큰이 삭제됨
   - 자동 동기화 중지

---

## 7. API 엔드포인트

### 7.1 OAuth 인증

#### `GET /api/smartthings/auth`
SmartThings OAuth 인증 URL 생성

**요청:**
```bash
curl -X GET http://localhost:3000/api/smartthings/auth \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**응답:**
```json
{
  "authUrl": "https://account.smartthings.com/oauth/authorize?...",
  "state": "user-id-timestamp"
}
```

#### `GET /api/smartthings/callback?code=...&state=...`
OAuth 콜백 처리 (자동 리다이렉트)

---

### 7.2 연결 상태

#### `GET /api/smartthings/status`
SmartThings 연결 상태 조회

**요청:**
```bash
curl -X GET http://localhost:3000/api/smartthings/status \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**응답:**
```json
{
  "connected": true,
  "expiresAt": "2025-11-16T10:30:00Z"
}
```

---

### 7.3 동기화

#### `POST /api/smartthings/sync`
기기 위치 데이터 동기화

**요청:**
```bash
# 모든 기기 동기화
curl -X POST http://localhost:3000/api/smartthings/sync \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json"

# 특정 기기만 동기화
curl -X POST http://localhost:3000/api/smartthings/sync \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"deviceId": "galaxy-smarttag2-001"}'
```

**응답:**
```json
{
  "success": true,
  "message": "All devices synced successfully"
}
```

---

### 7.4 연결 해제

#### `POST /api/smartthings/disconnect`
SmartThings 연결 해제

**요청:**
```bash
curl -X POST http://localhost:3000/api/smartthings/disconnect \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**응답:**
```json
{
  "success": true,
  "message": "SmartThings connection disconnected"
}
```

---

### 7.5 Cron Job

#### `GET /api/cron/sync-devices`
Vercel Cron Job 엔드포인트 (자동 호출)

**인증:**
- `Authorization: Bearer {CRON_SECRET}` 헤더 필요
- 또는 개발 환경에서는 인증 생략 가능

---

### 7.6 웹훅

#### `POST /api/webhooks/smartthings`
SmartThings 웹훅 수신 엔드포인트

**요청 본문 예시:**
```json
{
  "lifecycle": "UPDATE",
  "eventData": {
    "deviceId": "galaxy-smarttag2-001",
    "location": {
      "latitude": 37.5665,
      "longitude": 126.9780,
      "accuracy": 10.0,
      "timestamp": "2025-11-15T10:30:00Z"
    },
    "batteryLevel": 85
  }
}
```

**참고:** 웹훅 서명 검증은 아직 구현되지 않았습니다. 프로덕션 환경에서는 반드시 구현해야 합니다.

---

## 8. 백그라운드 서비스

### 8.1 Vercel Cron Job (권장)

`vercel.json` 파일에 Cron Job이 설정되어 있습니다:

```json
{
  "crons": [
    {
      "path": "/api/cron/sync-devices",
      "schedule": "*/30 * * * * *"
    }
  ]
}
```

**설정:**
- 30초마다 실행
- `CRON_SECRET` 환경 변수로 인증

### 8.2 로컬 개발 환경

로컬 개발 환경에서는 다음 방법을 사용할 수 있습니다:

**옵션 1: 수동 동기화**
- 설정 페이지에서 "지금 동기화" 버튼 사용

**옵션 2: 별도 스크립트 실행**
```bash
# node-cron을 사용하는 별도 서비스 실행 (구현 필요)
npm run sync-devices
```

**옵션 3: API 직접 호출**
```bash
# 수동으로 동기화 API 호출
curl -X POST http://localhost:3000/api/smartthings/sync \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

---

## 9. 문제 해결

### 9.1 OAuth 인증 실패

**증상:** "authentication_failed" 에러

**해결 방법:**
1. 환경 변수 확인 (`SMARTTHINGS_CLIENT_ID`, `SMARTTHINGS_CLIENT_SECRET`)
2. Redirect URI가 SmartThings 앱 설정과 일치하는지 확인
3. SmartThings 앱이 승인되었는지 확인

### 9.2 토큰 만료

**증상:** "Token expired" 또는 "Failed to refresh token"

**해결 방법:**
1. 설정 페이지에서 "연결 해제" 후 재연결
2. SmartThings 앱 권한 확인

### 9.3 기기 위치 조회 실패

**증상:** "Failed to fetch device location" 에러

**해결 방법:**
1. 기기가 SmartThings에 등록되어 있는지 확인
2. 기기 ID가 정확한지 확인
3. SmartThings API 권한 확인

### 9.4 동기화가 작동하지 않음

**증상:** 위치 데이터가 업데이트되지 않음

**해결 방법:**
1. SmartThings 연결 상태 확인 (`/api/smartthings/status`)
2. 등록된 기기 목록 확인
3. 기기 ID가 SmartThings 기기 ID와 일치하는지 확인
4. 서버 로그 확인

### 9.5 Cron Job이 실행되지 않음

**증상:** 자동 동기화가 작동하지 않음

**해결 방법:**
1. Vercel Cron 설정 확인 (`vercel.json`)
2. `CRON_SECRET` 환경 변수 확인
3. Vercel Dashboard에서 Cron Job 실행 로그 확인

---

## 10. 보안 고려사항

### 10.1 토큰 암호화

**현재 상태:** 토큰이 평문으로 저장됨 (보안 강화 필요)

**향후 개선:**
- `crypto` 모듈을 사용한 토큰 암호화
- 환경 변수에 암호화 키 저장

### 10.2 웹훅 서명 검증

**현재 상태:** 웹훅 서명 검증 미구현

**향후 개선:**
- SmartThings 웹훅 서명 검증 구현
- `SMARTTHINGS_WEBHOOK_SECRET` 환경 변수 사용

### 10.3 Rate Limiting

**현재 상태:** 기본 재시도 로직만 구현

**향후 개선:**
- API 호출 제한 모니터링
- Rate limit 초과 시 적절한 대기 시간 설정

---

## 11. 제한사항 및 알려진 이슈

### 현재 제한사항

1. **토큰 암호화 미구현**
   - 토큰이 평문으로 저장됨
   - 프로덕션 환경에서는 반드시 암호화 필요

2. **웹훅 서명 검증 미구현**
   - 웹훅 검증이 개발 환경에서만 생략됨
   - 프로덕션 환경에서는 반드시 구현 필요

3. **SmartThings API 스펙 의존**
   - 실제 SmartThings Find API 스펙에 맞게 엔드포인트 수정 필요
   - 현재는 예시 URL 사용

4. **다중 사용자 지원 제한**
   - Cron Job은 현재 단일 사용자만 지원
   - 다중 사용자 지원을 위해서는 추가 구현 필요

---

## 12. 다음 단계

### 향후 개선 사항

- [ ] 토큰 암호화 구현
- [ ] 웹훅 서명 검증 구현
- [ ] 다중 사용자 Cron Job 지원
- [ ] SmartThings API 실제 스펙 반영
- [ ] 에러 모니터링 및 알림
- [ ] 동기화 성능 최적화

---

## 13. 참고 자료

- [Samsung SmartThings Developers](https://developer.samsung.com/smartthings)
- [SmartThings Find API](https://developer.samsung.com/smartthings/find)
- [SmartThings OAuth Guide](https://developer.samsung.com/smartthings/docs/guides/oauth)
- [Vercel Cron Jobs](https://vercel.com/docs/cron-jobs)

---

**문서 버전:** 1.0  
**최종 수정일:** 2025년 11월

