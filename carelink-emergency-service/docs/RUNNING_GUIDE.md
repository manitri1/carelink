# CareLink Emergency Service 실행 가이드

**프로젝트명:** CareLink Emergency Service  
**버전:** 1.0.0  
**작성일:** 2025년 11월

---

## 📋 목차

1. [빠른 시작](#1-빠른-시작)
2. [환경 설정](#2-환경-설정)
3. [개발 모드 실행](#3-개발-모드-실행)
4. [프로덕션 배포](#4-프로덕션-배포)
5. [Docker 실행](#5-docker-실행)
6. [서비스 확인](#6-서비스-확인)
7. [문제 해결](#7-문제-해결)

---

## 1. 빠른 시작

### 1.1 최소 요구사항

- Node.js 18.0 이상
- npm (Node.js 패키지 관리자)
- Redis (이벤트 버스용)
- PostgreSQL 또는 Supabase (데이터베이스)

### 1.2 빠른 설치 및 실행

```bash
# 1. 프로젝트 디렉토리로 이동
cd carelink-emergency-service

# 2. 의존성 설치
npm install

# 3. 환경 변수 설정
# Windows
Copy-Item .env.example .env.local
# Linux/Mac
cp .env.example .env.local

# .env.local 파일 편집 (필수 값 설정)
# Windows
notepad .env.local
# Linux/Mac
nano .env.local

# 4. 데이터베이스 마이그레이션 실행
# Supabase 대시보드에서 SQL Editor 열기
# ../../supabase/migrations/20251115000001_create_emergency_reports.sql 실행

# 5. Redis 실행
# Docker 사용 (권장)
docker run -d -p 6379:6379 --name redis redis:alpine

# 6. 개발 서버 실행
npm run dev
```

서비스가 `http://localhost:3002`에서 실행됩니다.

---

## 2. 환경 설정

### 2.1 환경 변수 파일 생성

`.env.local` 파일을 생성하고 다음 변수를 설정합니다:

```env
# 애플리케이션
APP_NAME=CareLink Emergency Service
APP_VERSION=1.0.0
PORT=3002

# 데이터베이스 (Supabase)
DATABASE_URL=postgresql://user:password@host:port/database
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-supabase-anon-key

# Redis (이벤트 버스)
REDIS_URL=redis://localhost:6379
REDIS_DB=0

# 관제센터 API
CONTROL_CENTER_API_URL=https://api.control-center.example.com
CONTROL_CENTER_API_KEY=your-control-center-api-key

# 자동 신고 설정
AUTO_REPORT_ENABLED=true
AUTO_REPORT_RISK_THRESHOLD=0.8

# 로깅
LOG_LEVEL=INFO
```

### 2.2 필수 환경 변수

| 변수 | 설명 | 필수 |
|------|------|------|
| `SUPABASE_URL` | Supabase 프로젝트 URL | ✅ |
| `SUPABASE_KEY` | Supabase Anon Key | ✅ |
| `REDIS_URL` | Redis 서버 URL | ✅ |

### 2.3 선택 환경 변수

| 변수 | 설명 | 기본값 |
|------|------|--------|
| `APP_NAME` | 애플리케이션 이름 | `CareLink Emergency Service` |
| `APP_VERSION` | 애플리케이션 버전 | `1.0.0` |
| `PORT` | 서버 포트 | `3002` |
| `CONTROL_CENTER_API_URL` | 관제센터 API URL | - |
| `CONTROL_CENTER_API_KEY` | 관제센터 API Key | - |
| `AUTO_REPORT_ENABLED` | 자동 신고 활성화 여부 | `true` |
| `AUTO_REPORT_RISK_THRESHOLD` | 자동 신고 위험 점수 임계값 | `0.8` |

---

## 3. 개발 모드 실행

### 3.1 개발 서버 실행

```bash
npm run dev
```

서버는 `http://localhost:3002`에서 실행되며, 파일 변경 시 자동으로 재시작됩니다.

### 3.2 이벤트 구독자 초기화

서버 시작 시 자동으로 이벤트 구독자가 시작됩니다. 수동으로 초기화하려면:

```bash
curl http://localhost:3002/api/init
```

### 3.3 개발 모드 특징

- **Hot Reload**: 파일 변경 시 자동 재시작
- **상세 로그**: 개발 모드에서 상세한 로그 출력
- **에러 표시**: 브라우저에서 에러 메시지 확인 가능

---

## 4. 프로덕션 배포

### 4.1 빌드

```bash
npm run build
```

빌드 결과는 `.next` 디렉토리에 생성됩니다.

### 4.2 프로덕션 서버 실행

```bash
npm start
```

### 4.3 Vercel 배포

**Vercel CLI 사용:**

```bash
# Vercel CLI 설치
npm i -g vercel

# 배포
vercel --prod
```

**환경 변수 설정:**

Vercel 대시보드에서 다음 환경 변수를 설정하세요:

- `SUPABASE_URL`
- `SUPABASE_KEY`
- `REDIS_URL`
- `CONTROL_CENTER_API_URL` (선택)
- `CONTROL_CENTER_API_KEY` (선택)

---

## 5. Docker 실행

### 5.1 Dockerfile 생성

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

EXPOSE 3002

CMD ["npm", "start"]
```

### 5.2 Docker Compose

```yaml
version: '3.8'

services:
  redis:
    image: redis:alpine
    ports:
      - "6379:6379"
  
  emergency-service:
    build: .
    ports:
      - "3002:3002"
    environment:
      - SUPABASE_URL=${SUPABASE_URL}
      - SUPABASE_KEY=${SUPABASE_KEY}
      - REDIS_URL=redis://redis:6379
    depends_on:
      - redis
```

### 5.3 실행

```bash
docker-compose up -d
```

---

## 6. 서비스 확인

### 6.1 헬스 체크

```bash
curl http://localhost:3002/api/v1/health
```

**응답:**
```json
{
  "status": "healthy",
  "service": "CareLink Emergency Service",
  "version": "1.0.0",
  "timestamp": "2025-11-14T10:00:00Z"
}
```

### 6.2 이벤트 구독자 확인

```bash
curl http://localhost:3002/api/init
```

**응답:**
```json
{
  "success": true,
  "message": "Emergency worker started"
}
```

### 6.3 API 테스트

**긴급 신고 생성:**
```bash
curl -X POST http://localhost:3002/api/v1/reports \
  -H "Content-Type: application/json" \
  -d '{
    "patientId": "550e8400-e29b-41d4-a716-446655440000",
    "userId": "660e8400-e29b-41d4-a716-446655440001",
    "triggerType": "manual",
    "location": {
      "latitude": 37.5665,
      "longitude": 126.9780,
      "accuracy": 10.0
    },
    "description": "테스트 긴급 신고"
  }'
```

**긴급 신고 목록 조회:**
```bash
curl http://localhost:3002/api/v1/reports?patientId=550e8400-e29b-41d4-a716-446655440000
```

---

## 7. 문제 해결

### 7.1 Redis 연결 실패

**증상:**
```
[Emergency Worker] Redis client error: connect ECONNREFUSED
```

**해결 방법:**
1. Redis 서버가 실행 중인지 확인:
   ```bash
   redis-cli ping
   ```
2. `REDIS_URL` 환경 변수가 올바른지 확인
3. 방화벽 설정 확인

### 7.2 데이터베이스 연결 실패

**증상:**
```
Failed to create emergency report: Invalid API key
```

**해결 방법:**
1. `SUPABASE_URL`과 `SUPABASE_KEY`가 올바른지 확인
2. Supabase 프로젝트가 활성화되어 있는지 확인
3. 마이그레이션이 실행되었는지 확인

### 7.3 이벤트 구독이 작동하지 않음

**증상:**
- 이벤트를 구독하지만 처리되지 않음

**해결 방법:**
1. Redis 서버가 실행 중인지 확인
2. 이벤트 구독자 초기화 확인:
   ```bash
   curl http://localhost:3002/api/init
   ```
3. 서버 로그에서 에러 메시지 확인

### 7.4 관제센터 API 호출 실패

**증상:**
```
[Control Center] Failed to submit report: 401 Unauthorized
```

**해결 방법:**
1. `CONTROL_CENTER_API_URL`과 `CONTROL_CENTER_API_KEY`가 올바른지 확인
2. API 키가 만료되지 않았는지 확인
3. 관제센터 API 문서 확인

### 7.5 포트가 이미 사용 중

**증상:**
```
Error: listen EADDRINUSE: address already in use :::3002
```

**해결 방법:**
1. 다른 프로세스가 포트 3002를 사용 중인지 확인:
   ```bash
   # Windows
   netstat -ano | findstr :3002
   
   # Linux/Mac
   lsof -i :3002
   ```
2. 다른 포트 사용:
   ```env
   PORT=3003
   ```

---

## 8. 로그 확인

### 8.1 개발 모드 로그

개발 모드에서는 콘솔에 상세한 로그가 출력됩니다:

```
[Emergency Worker] Redis connected redis://localhost:6379
[Emergency Worker] Subscribed to geofence.exit and ai.prediction events
[Instrumentation] Emergency worker started
```

### 8.2 프로덕션 로그

프로덕션 모드에서는 구조화된 로그를 사용하는 것을 권장합니다.

---

**문서 버전:** 1.0  
**최종 수정일:** 2025년 11월

