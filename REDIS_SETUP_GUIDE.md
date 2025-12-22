# Redis 설정 가이드

## 📋 개요

CareLink 마이크로서비스는 Redis를 이벤트 버스로 사용합니다. 이 문서는 Redis를 설정하고 확인하는 방법을 안내합니다.

## 🚀 Redis 시작 방법

### 방법 1: Docker Compose 사용 (권장)

```powershell
cd carelink
docker-compose up -d redis
```

이 방법은 `docker-compose.yml`에 정의된 Redis 컨테이너를 시작합니다.

### 방법 2: Docker 직접 실행

```powershell
docker run -d -p 6379:6379 --name carelink-redis redis:7-alpine
```

### 방법 3: 로컬 Redis 설치 (Windows)

1. Redis for Windows 다운로드 및 설치
2. Redis 서버 실행:
   ```powershell
   redis-server
   ```

## ✅ Redis 연결 확인

### 방법 1: 확인 스크립트 사용

```powershell
cd carelink
powershell -ExecutionPolicy Bypass -File scripts/check-redis.ps1
```

### 방법 2: 수동 확인

#### Docker Redis 확인
```powershell
# Redis 컨테이너 상태 확인
docker ps --filter "name=redis"

# Redis 연결 테스트
docker exec carelink-redis redis-cli ping
# 응답: PONG
```

#### 로컬 Redis 확인
```powershell
# Redis 연결 테스트
redis-cli ping
# 응답: PONG
```

## 🔧 환경 변수 설정

Redis가 시작되면 환경 변수 파일에서 `REDIS_URL`을 확인하세요:

### 로컬 Redis 사용 시
```env
REDIS_URL=redis://localhost:6379
```

### Docker Compose 사용 시
```env
# Docker 네트워크 내에서
REDIS_URL=redis://redis:6379

# 호스트에서 접근 시
REDIS_URL=redis://localhost:6379
```

## 📊 Redis 상태 모니터링

### Redis 정보 확인
```powershell
docker exec carelink-redis redis-cli info
```

### Redis 메모리 사용량 확인
```powershell
docker exec carelink-redis redis-cli info memory
```

### Redis 클라이언트 연결 확인
```powershell
docker exec carelink-redis redis-cli client list
```

## 🛠️ 문제 해결

### Redis가 시작되지 않는 경우

1. **포트 충돌 확인**
   ```powershell
   netstat -ano | findstr :6379
   ```
   다른 프로세스가 6379 포트를 사용 중이면 중지하거나 포트를 변경하세요.

2. **Docker 로그 확인**
   ```powershell
   docker logs carelink-redis
   ```

3. **Redis 컨테이너 재시작**
   ```powershell
   docker-compose restart redis
   ```

### Redis 연결 실패

1. **환경 변수 확인**
   - `.env.shared` 또는 각 서비스의 `.env` 파일에서 `REDIS_URL` 확인
   - 올바른 URL 형식: `redis://host:port`

2. **네트워크 확인**
   - Docker 네트워크에 서비스가 포함되어 있는지 확인
   - `docker network inspect carelink-network`

3. **방화벽 확인**
   - Windows 방화벽에서 6379 포트가 허용되어 있는지 확인

## 📝 다음 단계

Redis 설정이 완료되면:

1. ✅ 환경 변수에서 `REDIS_URL` 확인
2. ✅ 서비스 시작: `scripts/start-all.bat`
3. ✅ 헬스 체크: `scripts/health-check.bat`

## 🔗 참고 문서

- [통합 체크리스트](./INTEGRATION_CHECKLIST.md)
- [Docker Compose 설정](./docker-compose.yml)

