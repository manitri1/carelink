# CareLink Geo-fencing Service 빠른 시작 가이드

**프로젝트명:** CareLink Geo-fencing Service  
**버전:** 1.0.0

---

## 🚀 5분 안에 시작하기

### 1단계: 환경 설정 (1분)

```bash
# 프로젝트 디렉토리로 이동
cd carelink-geofencing-service

# 의존성 설치
npm install
```

### 2단계: 환경 변수 설정 (1분)

`.env.local` 파일 생성:

**Windows (PowerShell):**
```powershell
# .env.local 파일 생성
New-Item -Path .env.local -ItemType File -Force
# 메모장으로 편집
notepad .env.local
```

**Windows (CMD):**
```cmd
copy NUL .env.local
notepad .env.local
```

**Linux/Mac:**
```bash
touch .env.local
nano .env.local
```

**`.env.local` 파일 내용:**
```env
# 애플리케이션
APP_NAME=CareLink Geo-fencing Service
APP_VERSION=1.0.0
PORT=3001

# 데이터베이스 (Supabase)
DATABASE_URL=postgresql://user:password@host:port/database
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-supabase-key

# Redis (이벤트 버스)
REDIS_URL=redis://localhost:6379
REDIS_DB=0

# Geo-fencing 설정
GEOFENCE_BUFFER_DISTANCE=10
MAX_RESPONSE_TIME=2

# 로깅
LOG_LEVEL=INFO
```

### 3단계: Redis 실행 (1분)

**Windows:**

```powershell
# Docker 사용 (권장)
docker run -d -p 6379:6379 --name redis redis:alpine

# 또는 WSL2에서 Redis 실행
wsl redis-server

# 또는 Memurai 사용 (Windows 네이티브)
# https://www.memurai.com/ 에서 다운로드
```

**Linux/Mac:**

```bash
# Docker 사용
docker run -d -p 6379:6379 redis:alpine

# 또는 로컬 Redis
redis-server
```

### 4단계: 개발 서버 실행 (1분)

```bash
npm run dev
```

서버는 `http://localhost:3001`에서 실행됩니다.

### 5단계: 서비스 확인 (1분)

**브라우저에서 확인:**
```
http://localhost:3001/api/v1/health
```

**PowerShell에서 확인:**
```powershell
Invoke-RestMethod -Uri "http://localhost:3001/api/v1/health"
```

**예상 응답:**
```json
{
  "status": "healthy",
  "timestamp": "2025-11-15T10:30:00Z",
  "service": "carelink-geofencing-service",
  "version": "1.0.0"
}
```

---

## ✅ 설치 확인

### 필수 요구사항 확인

```bash
# Node.js 버전 확인 (18.0 이상 필요)
node --version

# npm 버전 확인
npm --version

# Redis 연결 확인
# Windows (PowerShell)
Test-NetConnection -ComputerName localhost -Port 6379

# Linux/Mac
redis-cli ping
# 응답: PONG
```

### 패키지 설치 확인

```bash
# 설치된 패키지 확인
npm list --depth=0
```

**필수 패키지:**
- `next`: ^14.0.4
- `@supabase/supabase-js`: ^2.38.5
- `redis`: ^4.6.12
- `@turf/turf`: ^6.5.0
- `zod`: ^3.22.4

---

## 🧪 간단한 테스트

### 1. Geo-fence 생성 테스트

**PowerShell:**
```powershell
$body = @{
    patientId = "550e8400-e29b-41d4-a716-446655440000"
    userId = "660e8400-e29b-41d4-a716-446655440001"
    name = "테스트 집"
    type = "circle"
    geometry = @{
        type = "Point"
        coordinates = @(126.978, 37.5665)
    }
    isActive = $true
    bufferDistance = 10
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3001/api/v1/geofences" `
    -Method Post -ContentType "application/json" -Body $body
```

**curl:**
```bash
curl -X POST http://localhost:3001/api/v1/geofences \
  -H "Content-Type: application/json" \
  -d '{
    "patientId": "550e8400-e29b-41d4-a716-446655440000",
    "userId": "660e8400-e29b-41d4-a716-446655440001",
    "name": "테스트 집",
    "type": "circle",
    "geometry": {
      "type": "Point",
      "coordinates": [126.978, 37.5665]
    },
    "isActive": true,
    "bufferDistance": 10
  }'
```

### 2. 위치 이탈 체크 테스트

**PowerShell:**
```powershell
$body = @{
    patientId = "550e8400-e29b-41d4-a716-446655440000"
    latitude = 37.5675
    longitude = 126.9780
    accuracy = 10.0
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3001/api/v1/check" `
    -Method Post -ContentType "application/json" -Body $body
```

**curl:**
```bash
curl -X POST http://localhost:3001/api/v1/check \
  -H "Content-Type: application/json" \
  -d '{
    "patientId": "550e8400-e29b-41d4-a716-446655440000",
    "latitude": 37.5675,
    "longitude": 126.9780,
    "accuracy": 10.0
  }'
```

---

## 🔧 문제 해결

### Redis 연결 오류

**증상:**
```
Error: connect ECONNREFUSED 127.0.0.1:6379
```

**해결 방법:**
1. Redis가 실행 중인지 확인
2. 포트 6379가 사용 가능한지 확인
3. `.env.local`의 `REDIS_URL` 확인

### Supabase 연결 오류

**증상:**
```
Error: Invalid API key
```

**해결 방법:**
1. `.env.local`의 `SUPABASE_URL`과 `SUPABASE_KEY` 확인
2. Supabase 프로젝트 설정에서 API 키 확인

### 포트 충돌

**증상:**
```
Error: listen EADDRINUSE: address already in use :::3001
```

**해결 방법:**
1. 다른 프로세스가 포트 3001을 사용 중인지 확인
2. `.env.local`에서 `PORT` 변경
3. 또는 실행 중인 프로세스 종료

---

## 📚 다음 단계

- [실행 가이드](./RUNNING_GUIDE.md) - 상세한 실행 방법
- [API 명세서](./API_SPECIFICATION.md) - API 엔드포인트 상세 설명
- [시스템 개요](./SYSTEM_OVERVIEW.md) - 시스템 아키텍처 및 컴포넌트 설명

---

**문서 버전:** 1.0  
**최종 수정일:** 2025년 11월

