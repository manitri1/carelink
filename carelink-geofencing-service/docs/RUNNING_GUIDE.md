# CareLink Geo-fencing Service 실행 가이드

**프로젝트명:** CareLink Geo-fencing Service  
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
- npm 또는 yarn
- Redis (이벤트 버스용)
- PostgreSQL 또는 Supabase (데이터베이스)

### 1.2 빠른 설치 및 실행

```bash
# 1. 프로젝트 디렉토리로 이동
cd carelink-geofencing-service

# 2. 의존성 설치
npm install

# 3. 환경 변수 설정
# Windows
copy .env.example .env.local
# Linux/Mac
cp .env.example .env.local

# .env.local 파일 편집 (필수 값 설정)
# Windows
notepad .env.local
# Linux/Mac
nano .env.local

# 4. 개발 서버 실행
npm run dev
```

서비스가 `http://localhost:3001`에서 실행됩니다.

---

## 2. 환경 설정

### 2.1 환경 변수 파일 생성

`.env.local` 파일을 생성하고 다음 변수를 설정합니다:

```env
# 애플리케이션
APP_NAME=CareLink Geo-fencing Service
APP_VERSION=1.0.0
PORT=3001
NODE_ENV=development

# 데이터베이스 (Supabase)
DATABASE_URL=postgresql://user:password@host:port/database
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-supabase-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Redis (이벤트 버스)
REDIS_URL=redis://localhost:6379
REDIS_DB=0

# Geo-fencing 설정
GEOFENCE_BUFFER_DISTANCE=10
MAX_RESPONSE_TIME=2

# 로깅
LOG_LEVEL=INFO
```

### 2.2 필수 서비스 준비

#### Redis 실행

**옵션 1: Docker 사용 (권장)**

```bash
docker run -d -p 6379:6379 --name redis redis:alpine
```

**옵션 2: 로컬 설치**

**Windows:**

```powershell
# 방법 1: WSL2 사용 (권장)
wsl
sudo apt-get update
sudo apt-get install redis-server
sudo service redis-server start

# 방법 2: Memurai 사용 (Windows 네이티브)
# https://www.memurai.com/ 에서 다운로드

# 방법 3: Chocolatey 사용
choco install redis-64
```

**Linux:**

```bash
# Ubuntu/Debian
sudo apt-get install redis-server
sudo systemctl start redis

# CentOS/RHEL
sudo yum install redis
sudo systemctl start redis
```

**macOS:**

```bash
brew install redis
brew services start redis
```

**연결 확인:**

**Windows:**
```powershell
# WSL2 사용 시
wsl redis-cli ping

# Docker 사용 시
docker exec -it redis redis-cli ping
```

**Linux/Mac:**
```bash
redis-cli ping
# 응답: PONG
```

#### Supabase 설정

1. [Supabase](https://supabase.com)에서 프로젝트 생성
2. 프로젝트 설정에서 API URL과 API Key 확인
3. `.env.local` 파일에 설정
4. 필요한 테이블 생성:
   - `geo_fences`
   - `geofence_alerts`

---

## 3. 개발 모드 실행

### 3.1 기본 실행

```bash
# 개발 서버 실행 (자동 리로드)
npm run dev
```

### 3.2 상세 옵션

```bash
# 포트 지정
PORT=3002 npm run dev

# 로그 레벨 설정
LOG_LEVEL=DEBUG npm run dev

# 환경 변수 파일 지정
npm run dev -- --env-file .env.local
```

### 3.3 환경 변수 직접 지정

```bash
# 환경 변수 직접 지정
REDIS_URL=redis://localhost:6379 \
SUPABASE_URL=https://your-project.supabase.co \
SUPABASE_KEY=your-key \
npm run dev
```

### 3.4 타입 체크

```bash
# TypeScript 타입 체크
npm run type-check
```

### 3.5 린트 실행

```bash
# ESLint 실행
npm run lint
```

---

## 4. 프로덕션 배포

### 4.1 빌드 및 실행

```bash
# 프로덕션 빌드
npm run build

# 프로덕션 서버 실행
npm start
```

### 4.2 PM2 사용 (권장)

**PM2 설치:**
```bash
npm install -g pm2
```

**PM2로 실행:**
```bash
# 프로덕션 모드로 실행
pm2 start npm --name "carelink-geofencing" -- start

# 또는 ecosystem 파일 사용
pm2 start ecosystem.config.js
```

**ecosystem.config.js 예시:**
```javascript
module.exports = {
  apps: [{
    name: 'carelink-geofencing',
    script: 'npm',
    args: 'start',
    instances: 2,
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3001
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true
  }]
};
```

**PM2 명령어:**
```bash
# 상태 확인
pm2 status

# 로그 확인
pm2 logs carelink-geofencing

# 재시작
pm2 restart carelink-geofencing

# 중지
pm2 stop carelink-geofencing

# 삭제
pm2 delete carelink-geofencing
```

### 4.3 Systemd 서비스 설정

**파일:** `/etc/systemd/system/carelink-geofencing.service`

```ini
[Unit]
Description=CareLink Geo-fencing Service
After=network.target redis.service

[Service]
Type=simple
User=www-data
Group=www-data
WorkingDirectory=/opt/carelink-geofencing-service
Environment="NODE_ENV=production"
Environment="PORT=3001"
ExecStart=/usr/bin/npm start
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

**서비스 관리:**

```bash
# 서비스 시작
sudo systemctl start carelink-geofencing

# 서비스 상태 확인
sudo systemctl status carelink-geofencing

# 서비스 자동 시작 설정
sudo systemctl enable carelink-geofencing

# 로그 확인
sudo journalctl -u carelink-geofencing -f
```

### 4.4 Nginx 리버스 프록시 설정

**파일:** `/etc/nginx/sites-available/carelink-geofencing`

```nginx
server {
    listen 80;
    server_name geofencing-service.example.com;

    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # 타임아웃 설정
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
}
```

**활성화:**
```bash
sudo ln -s /etc/nginx/sites-available/carelink-geofencing /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

---

## 5. Docker 실행

### 5.1 Dockerfile

프로젝트 루트에 `Dockerfile` 생성:

```dockerfile
FROM node:18-alpine AS base

# 의존성 설치 단계
FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# 빌드 단계
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# 실행 단계
FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
EXPOSE 3001
ENV PORT=3001
CMD ["node", "server.js"]
```

### 5.2 Docker Compose

**파일:** `docker-compose.yml`

```yaml
version: '3.8'

services:
  geofencing-service:
    build: .
    ports:
      - "3001:3001"
    environment:
      - NODE_ENV=production
      - PORT=3001
      - REDIS_URL=redis://redis:6379
      - SUPABASE_URL=${SUPABASE_URL}
      - SUPABASE_KEY=${SUPABASE_KEY}
    depends_on:
      - redis
    restart: unless-stopped

  redis:
    image: redis:alpine
    ports:
      - "6379:6379"
    volumes:
      - redis-data:/data
    restart: unless-stopped

volumes:
  redis-data:
```

**실행:**
```bash
# 빌드 및 실행
docker-compose up -d

# 로그 확인
docker-compose logs -f geofencing-service

# 중지
docker-compose down
```

---

## 6. 서비스 확인

### 6.1 헬스 체크

**브라우저:**
```
http://localhost:3001/api/v1/health
```

**PowerShell:**
```powershell
Invoke-RestMethod -Uri "http://localhost:3001/api/v1/health"
```

**curl:**
```bash
curl http://localhost:3001/api/v1/health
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

### 6.2 API 테스트

**Geo-fence 목록 조회:**
```bash
curl "http://localhost:3001/api/v1/geofences?patientId=550e8400-e29b-41d4-a716-446655440000"
```

**위치 이탈 체크:**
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

### 6.3 이벤트 구독 확인

**Redis에서 이벤트 확인:**
```bash
# Redis CLI 접속
redis-cli

# 이벤트 구독
SUBSCRIBE location.received
SUBSCRIBE geofence.exit
```

---

## 7. 문제 해결

### 7.1 Redis 연결 오류

**증상:**
```
Error: connect ECONNREFUSED 127.0.0.1:6379
```

**해결 방법:**
1. Redis가 실행 중인지 확인
2. 포트 6379가 사용 가능한지 확인
3. `.env.local`의 `REDIS_URL` 확인
4. 방화벽 설정 확인

### 7.2 Supabase 연결 오류

**증상:**
```
Error: Invalid API key
```

**해결 방법:**
1. `.env.local`의 `SUPABASE_URL`과 `SUPABASE_KEY` 확인
2. Supabase 프로젝트 설정에서 API 키 확인
3. 네트워크 연결 확인

### 7.3 포트 충돌

**증상:**
```
Error: listen EADDRINUSE: address already in use :::3001
```

**해결 방법:**
1. 다른 프로세스가 포트 3001을 사용 중인지 확인
2. `.env.local`에서 `PORT` 변경
3. 또는 실행 중인 프로세스 종료

**Windows:**
```powershell
# 포트 사용 중인 프로세스 확인
netstat -ano | findstr :3001

# 프로세스 종료
taskkill /PID <PID> /F
```

**Linux/Mac:**
```bash
# 포트 사용 중인 프로세스 확인
lsof -i :3001

# 프로세스 종료
kill -9 <PID>
```

### 7.4 빌드 오류

**증상:**
```
Error: Cannot find module
```

**해결 방법:**
1. `node_modules` 삭제 후 재설치
2. `package-lock.json` 삭제 후 재설치
3. Node.js 버전 확인 (18.0 이상 필요)

```bash
# 의존성 재설치
rm -rf node_modules package-lock.json
npm install
```

### 7.5 타입 오류

**증상:**
```
Type error: ...
```

**해결 방법:**
1. TypeScript 타입 체크 실행
2. 타입 정의 확인
3. `tsconfig.json` 설정 확인

```bash
npm run type-check
```

---

## 부록

### A. 환경 변수 목록

| 변수명 | 설명 | 필수 | 기본값 |
|--------|------|------|--------|
| `APP_NAME` | 애플리케이션 이름 | 아니오 | CareLink Geo-fencing Service |
| `APP_VERSION` | 애플리케이션 버전 | 아니오 | 1.0.0 |
| `PORT` | 서버 포트 | 아니오 | 3001 |
| `NODE_ENV` | 실행 환경 | 아니오 | development |
| `DATABASE_URL` | 데이터베이스 URL | 예 | - |
| `SUPABASE_URL` | Supabase URL | 예 | - |
| `SUPABASE_KEY` | Supabase API Key | 예 | - |
| `REDIS_URL` | Redis URL | 예 | redis://localhost:6379 |
| `REDIS_DB` | Redis DB 번호 | 아니오 | 0 |
| `GEOFENCE_BUFFER_DISTANCE` | 버퍼 거리 (미터) | 아니오 | 10 |
| `MAX_RESPONSE_TIME` | 최대 응답 시간 (초) | 아니오 | 2 |
| `LOG_LEVEL` | 로그 레벨 | 아니오 | INFO |

---

**문서 버전:** 1.0  
**최종 수정일:** 2025년 11월

