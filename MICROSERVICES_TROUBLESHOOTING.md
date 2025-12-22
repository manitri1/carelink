# 마이크로서비스 문제 해결 가이드

## 현재 상태 확인

헬스 체크 결과:
- ✅ Geo-fencing Service: 정상 동작 (포트 3003)
- ✅ Emergency Service: 정상 동작 (포트 3003)
- ❌ AI Service: 실행되지 않음 (포트 3003)
- ⚠️ Redis: 실행 중 (하지만 redis-cli 명령 확인 실패)

## 문제 1: AI Service가 실행되지 않음

### 원인
AI Service가 시작되지 않았거나 실행 중 오류가 발생했습니다.

**주요 원인:**
- `uvicorn` 명령을 찾을 수 없음 (가상환경에 설치되지 않음)
- 가상환경이 제대로 활성화되지 않음
- 의존성이 설치되지 않음

### 해결 방법

#### 방법 1: 통합 스크립트 사용 (권장)

모든 서비스를 한 번에 시작:

```powershell
cd carelink
powershell -ExecutionPolicy Bypass -File scripts/start-local.ps1
```

이 스크립트는 다음을 수행합니다:
1. Redis 확인 및 시작
2. AI Service 가상환경 확인 및 생성
3. 각 서비스를 별도 PowerShell 창에서 시작
4. `python -m uvicorn`을 사용하여 실행 (더 안정적)

#### 방법 2: 수동으로 AI Service 시작

**새 PowerShell 창에서 실행:**

```powershell
# 1. AI Service 디렉토리로 이동
cd E:\work\Projects\CareLink\carelink\carelink-ai-service

# 2. 가상환경 활성화
.\CareLink\Scripts\Activate.ps1

# 3. 의존성 설치 확인 (필요한 경우)
python -m pip install -r requirements.txt

# 4. 서비스 시작 (python -m uvicorn 사용 권장)
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**또는 직접 uvicorn 사용 (가상환경이 활성화된 경우):**
```powershell
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**예상 출력:**
```
INFO:     Started server process [xxxxx]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
```

#### 방법 3: 가상환경이 없는 경우

```powershell
cd carelink\carelink-ai-service

# 가상환경 생성
python -m venv CareLink

# 가상환경 활성화
.\CareLink\Scripts\Activate.ps1

# pip 업그레이드
python -m pip install --upgrade pip

# 의존성 설치
pip install -r requirements.txt

# 서비스 시작
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### AI Service 확인

서비스가 정상적으로 시작되면:

1. **헬스 체크:**
   ```powershell
   curl http://localhost:3001/health
   ```

2. **API 문서:**
   브라우저에서 http://localhost:3001/docs 열기

3. **루트 엔드포인트:**
   ```powershell
   curl http://localhost:3001/
   ```

## 문제 2: Next.js 설정 경고

### 경고 메시지
```
⚠ Invalid next.config.js options detected:
⚠     Expected object, received boolean at "experimental.serverActions"
⚠ Server Actions are available by default now, `experimental.serverActions` option can be safely removed.
```

### 해결됨 ✅
- `carelink-geofencing-service/next.config.js` 수정 완료
- `carelink-emergency-service/next.config.js` 수정 완료

**변경 사항:**
- `experimental.serverActions: true` 옵션 제거
- Next.js 14.2+에서는 Server Actions가 기본적으로 활성화되어 있음

서비스를 재시작하면 경고가 사라집니다.

## 문제 3: Redis 연결 확인

### Redis 실행 확인

**Docker로 실행한 경우:**
```powershell
docker ps --filter "name=redis"
docker exec carelink-redis redis-cli ping
```

**로컬 Redis인 경우:**
```powershell
# Redis 프로세스 확인
Get-Process -Name "redis-server" -ErrorAction SilentlyContinue

# Redis 연결 테스트
redis-cli ping
```

**Redis가 실행되지 않은 경우:**

1. **Docker로 시작 (권장):**
   ```powershell
   docker run -d -p 6379:6379 --name carelink-redis redis:7-alpine
   ```

2. **로컬 Redis 시작:**
   ```powershell
   redis-server
   ```

## 전체 서비스 상태 확인

### 헬스 체크 스크립트 실행

```powershell
cd carelink
powershell -ExecutionPolicy Bypass -File scripts/health-check-local.ps1
```

### 예상 결과

```
🏥 Local Service Health Check
========================================

1. Checking AI Service...
   ✅ AI Service: Healthy

2. Checking Geo-fencing Service...
   ✅ Geo-fencing Service: Healthy

3. Checking Emergency Service...
   ✅ Emergency Service: Healthy

4. Checking Redis (Local)...
   ✅ Redis: Healthy

========================================
✅ All services are healthy!
```

## 서비스별 포트 확인

- **AI Service**: http://localhost:3001
- **Geo-fencing Service**: http://localhost:3002
- **Emergency Service**: http://localhost:3003
- **Redis**: localhost:6379

## 일반적인 문제 해결

### 포트 충돌

포트가 이미 사용 중인 경우:

```powershell
# 포트 사용 확인
netstat -ano | findstr :3001
netstat -ano | findstr :3002
netstat -ano | findstr :3003

# 프로세스 종료 (필요한 경우)
taskkill /PID <PID> /F
```

### Python 가상환경 문제

**문제: uvicorn 명령을 찾을 수 없음**

```powershell
# 1. 가상환경 활성화 확인
cd E:\work\Projects\CareLink\carelink\carelink-ai-service
.\CareLink\Scripts\Activate.ps1

# 2. 의존성 재설치
python -m pip install -r requirements.txt

# 3. python -m uvicorn 사용 (더 안정적)
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**문제: 실행 정책 오류**

```powershell
# 실행 정책 확인
Get-ExecutionPolicy

# 실행 정책 변경 (필요한 경우)
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

**문제: Conda 경고 메시지**

```
Error while loading conda entry point: conda-libmamba-solver
```

이 경고는 무시해도 됩니다. Conda와 관련된 경고이며 실제 실행에는 영향을 주지 않습니다.

### 의존성 문제

**AI Service:**
```powershell
cd carelink\carelink-ai-service
.\CareLink\Scripts\Activate.ps1
pip install -r requirements.txt
```

**Next.js 서비스:**
```powershell
cd carelink\carelink-geofencing-service
npm install

cd ..\carelink-emergency-service
npm install
```

## 빠른 시작 요약

### 모든 서비스 시작 (권장)

```powershell
cd carelink
powershell -ExecutionPolicy Bypass -File scripts/start-local.ps1
```

### 서비스 종료

각 PowerShell 창에서 `Ctrl+C`를 누르거나 창을 닫습니다.

또는:

```powershell
cd carelink
powershell -ExecutionPolicy Bypass -File scripts/stop-local.ps1
```

### 상태 확인

```powershell
cd carelink
powershell -ExecutionPolicy Bypass -File scripts/health-check-local.ps1
```

## 추가 도움말

- [로컬 개발 가이드](./LOCAL_DEVELOPMENT_GUIDE.md)
- [마이크로서비스 통합 가이드](./doc/design/MICROSERVICES_INTEGRATION_GUIDE.md)
- [환경 변수 설정 가이드](./ENV_SETUP_GUIDE.md)

