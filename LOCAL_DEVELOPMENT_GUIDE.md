# 로컬 개발 환경 가이드 (Docker 없이 실행)

## 📋 개요

Docker를 사용하지 않고 각 마이크로서비스를 로컬에서 직접 실행하는 방법입니다.

## 🔧 사전 준비사항

### 필수 도구
- Python 3.10 이상
- Node.js 18 이상
- npm 또는 yarn
- Redis (로컬 설치 또는 Docker로만 Redis 실행)

### 선택 사항
- Anaconda (Python 가상환경 관리용)

## 🐍 Python 가상환경 설정 (AI Service)

### 방법 1: venv 사용 (권장)

```powershell
# 1. AI Service 디렉토리로 이동
cd carelink\carelink-ai-service

# 2. 가상환경 생성 (CareLink라는 이름으로)
python -m venv CareLink

# 3. 가상환경 활성화
# Windows PowerShell:
.\CareLink\Scripts\Activate.ps1
# Windows CMD:
# CareLink\Scripts\activate.bat
# Linux/Mac:
# source CareLink/bin/activate

# 4. pip 업그레이드
python -m pip install --upgrade pip

# 5. 의존성 설치
pip install -r requirements.txt

# 6. 가상환경 비활성화 (작업 완료 후)
# deactivate
```

### 방법 2: Anaconda 사용

```powershell
# 1. Anaconda Prompt 열기

# 2. 가상환경 생성
conda create -n CareLink python=3.10

# 3. 가상환경 활성화
conda activate CareLink

# 4. 의존성 설치
cd carelink\carelink-ai-service
pip install -r requirements.txt

# 5. 가상환경 비활성화 (작업 완료 후)
# conda deactivate
```

## 🚀 서비스별 실행 방법

### 1. Redis 시작

#### 방법 A: Docker로 Redis만 실행 (가장 간단)

```powershell
# Redis만 Docker로 실행
docker run -d -p 6379:6379 --name carelink-redis redis:7-alpine

# Redis 확인
docker exec carelink-redis redis-cli ping
```

#### 방법 B: 로컬 Redis 설치

**Windows:**
1. [Redis for Windows](https://github.com/microsoftarchive/redis/releases) 다운로드
2. 설치 후 `redis-server.exe` 실행

**또는 WSL 사용:**
```powershell
wsl
sudo apt-get update
sudo apt-get install redis-server
redis-server
```

### 2. AI Service 실행 (Python)

```powershell
# 1. 가상환경 활성화
cd carelink\carelink-ai-service
.\CareLink\Scripts\Activate.ps1  # 또는 conda activate CareLink

# 2. 환경 변수 확인
# .env 파일이 올바르게 설정되어 있는지 확인

# 3. 서비스 시작
uvicorn app.main:app --reload --host 0.0.0.0 --port 3001

# 또는 개발 모드로 실행
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 3001
```

**서비스 확인:**
- API 문서: http://localhost:3001/docs
- 헬스 체크: http://localhost:3001/health

### 3. Geo-fencing Service 실행 (Next.js)

```powershell
# 1. 디렉토리로 이동
cd carelink\carelink-geofencing-service

# 2. 의존성 설치 (최초 1회)
npm install

# 3. 환경 변수 확인
# .env.local 파일이 올바르게 설정되어 있는지 확인

# 4. 개발 서버 시작
npm run dev

# 서비스는 http://localhost:3002 에서 실행됩니다
```

**서비스 확인:**
- API: http://localhost:3002/api/v1/health
- 헬스 체크: http://localhost:3002/api/v1/health

### 4. Emergency Service 실행 (Next.js)

```powershell
# 1. 디렉토리로 이동
cd carelink\carelink-emergency-service

# 2. 의존성 설치 (최초 1회)
npm install

# 3. 환경 변수 확인
# .env.local 파일이 올바르게 설정되어 있는지 확인

# 4. 개발 서버 시작
npm run dev

# 서비스는 http://localhost:3003 에서 실행됩니다
```

**서비스 확인:**
- API: http://localhost:3003/api/v1/health
- 헬스 체크: http://localhost:3003/api/v1/health

## 📝 환경 변수 설정

### AI Service (.env)

```env
# Redis (로컬)
REDIS_URL=redis://localhost:6379
REDIS_DB=0

# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-supabase-anon-key

# 기타 설정은 .env 파일 참조
```

### Geo-fencing Service (.env.local)

```env
# Redis (로컬)
REDIS_URL=redis://localhost:6379
REDIS_DB=0

# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-supabase-anon-key

PORT=3002
```

### Emergency Service (.env.local)

```env
# Redis (로컬)
REDIS_URL=redis://localhost:6379
REDIS_DB=0

# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-supabase-anon-key

PORT=3003
```

## 🎯 통합 실행 스크립트

### 방법 1: 각 서비스를 별도 터미널에서 실행 (권장)

**scripts/start-local.ps1** 사용:

이 스크립트는 **한 터미널에서 실행**하지만, 각 서비스는 **별도의 PowerShell 창**에서 실행됩니다.
각 서비스의 로그를 개별적으로 확인할 수 있어 디버깅에 유리합니다.

```powershell
cd carelink
powershell -ExecutionPolicy Bypass -File scripts/start-local.ps1
```

**장점:**
- 각 서비스의 로그를 개별 창에서 확인 가능
- 특정 서비스만 종료 가능 (해당 창 닫기)
- 디버깅이 쉬움

**단점:**
- 여러 창이 열림

### 방법 2: 한 터미널에서 모든 서비스 실행

**scripts/start-local-single.ps1** 사용:

이 스크립트는 **한 터미널에서 모든 서비스를 백그라운드 작업으로 실행**합니다.

```powershell
cd carelink
powershell -ExecutionPolicy Bypass -File scripts/start-local-single.ps1
```

**장점:**
- 한 터미널에서 모든 서비스 관리
- 창이 많아지지 않음

**단점:**
- 로그가 섞일 수 있음
- 로그 확인이 불편할 수 있음

**백그라운드 작업 관리:**
```powershell
# 실행 중인 작업 확인
Get-Job

# 특정 작업의 로그 확인
Receive-Job -Id <JobId> -Keep

# 특정 작업 종료
Stop-Job -Id <JobId>
Remove-Job -Id <JobId>

# 모든 작업 종료
Get-Job | Stop-Job
Get-Job | Remove-Job

# 또는 종료 스크립트 사용
powershell -ExecutionPolicy Bypass -File scripts/stop-local.ps1
```

### Windows PowerShell 스크립트 (참고)

**scripts/start-local.ps1** 내용:

```powershell
# CareLink 마이크로서비스 로컬 실행 스크립트

Write-Host "🚀 CareLink 마이크로서비스 로컬 실행" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Redis 확인
Write-Host "1. Redis 확인 중..." -ForegroundColor Yellow
$redisRunning = docker ps --filter "name=carelink-redis" --format "{{.Names}}" 2>&1
if ($redisRunning -match "carelink-redis") {
    Write-Host "   ✅ Redis가 실행 중입니다." -ForegroundColor Green
} else {
    Write-Host "   ⚠️  Redis를 시작합니다..." -ForegroundColor Yellow
    docker run -d -p 6379:6379 --name carelink-redis redis:7-alpine
    Start-Sleep -Seconds 3
}

# AI Service 시작
Write-Host ""
Write-Host "2. AI Service 시작 중..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PWD\carelink-ai-service'; .\CareLink\Scripts\Activate.ps1; uvicorn app.main:app --reload --host 0.0.0.0 --port 3001"

# Geo-fencing Service 시작
Write-Host ""
Write-Host "3. Geo-fencing Service 시작 중..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PWD\carelink-geofencing-service'; npm run dev"

# Emergency Service 시작
Write-Host ""
Write-Host "4. Emergency Service 시작 중..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PWD\carelink-emergency-service'; npm run dev"

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "✅ 모든 서비스가 시작되었습니다!" -ForegroundColor Green
Write-Host ""
Write-Host "서비스 URL:" -ForegroundColor Cyan
Write-Host "  - AI Service: http://localhost:3001" -ForegroundColor White
Write-Host "  - Geo-fencing Service: http://localhost:3002" -ForegroundColor White
Write-Host "  - Emergency Service: http://localhost:3003" -ForegroundColor White
Write-Host ""
Write-Host "각 서비스를 종료하려면 해당 PowerShell 창을 닫으세요." -ForegroundColor Yellow
```

## 🔍 서비스 확인

### 헬스 체크

```powershell
# AI Service
curl http://localhost:3001/health

# Geo-fencing Service
curl http://localhost:3002/api/v1/health

# Emergency Service
curl http://localhost:3003/api/v1/health

# Redis
docker exec carelink-redis redis-cli ping
```

### 통합 헬스 체크 스크립트

**scripts/health-check-local.ps1**:

```powershell
Write-Host "🏥 로컬 서비스 헬스 체크" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$services = @(
    @{Name="AI Service"; Url="http://localhost:3001/health"},
    @{Name="Geo-fencing Service"; Url="http://localhost:3002/api/v1/health"},
    @{Name="Emergency Service"; Url="http://localhost:3003/api/v1/health"}
)

foreach ($service in $services) {
    try {
        $response = Invoke-WebRequest -Uri $service.Url -UseBasicParsing -TimeoutSec 2
        if ($response.StatusCode -eq 200) {
            Write-Host "  ✅ $($service.Name): Healthy" -ForegroundColor Green
        } else {
            Write-Host "  ❌ $($service.Name): Unhealthy (Status: $($response.StatusCode))" -ForegroundColor Red
        }
    } catch {
        Write-Host "  ❌ $($service.Name): Unreachable" -ForegroundColor Red
    }
}

Write-Host ""
```

## 🛑 서비스 종료

### 방법 1: 별도 터미널에서 실행한 경우

**개별 서비스 종료:**
- 각 PowerShell 창에서 `Ctrl+C`로 종료
- 또는 PowerShell 창을 닫기

### 방법 2: 한 터미널에서 실행한 경우

**종료 스크립트 사용 (권장):**
```powershell
cd carelink
powershell -ExecutionPolicy Bypass -File scripts/stop-local.ps1
```

**또는 수동 종료:**
```powershell
# 모든 백그라운드 작업 종료
Get-Job | Stop-Job
Get-Job | Remove-Job
```

### Redis 종료
```powershell
# Docker로 실행한 경우
docker stop carelink-redis
docker rm carelink-redis

# 로컬 Redis인 경우
# Redis 서버 프로세스 종료
```

## 📦 의존성 관리

### Python (AI Service)

```powershell
# 가상환경 활성화
cd carelink\carelink-ai-service
.\CareLink\Scripts\Activate.ps1

# 새 패키지 설치
pip install package-name

# requirements.txt 업데이트
pip freeze > requirements.txt

# 의존성 재설치
pip install -r requirements.txt
```

### Node.js (Geo-fencing, Emergency Service)

```powershell
# 새 패키지 설치
npm install package-name

# 개발 의존성 설치
npm install --save-dev package-name

# package.json 업데이트 후
npm install
```

## 🔧 문제 해결

### Python 가상환경 문제

**문제: 가상환경 활성화 실패**
```powershell
# 실행 정책 확인
Get-ExecutionPolicy

# 실행 정책 변경 (필요 시)
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

**문제: 패키지 설치 실패**
```powershell
# pip 업그레이드
python -m pip install --upgrade pip

# 캐시 클리어
pip cache purge
```

### Node.js 문제

**문제: 포트 이미 사용 중**
```powershell
# 포트 사용 확인
netstat -ano | findstr :3001
netstat -ano | findstr :3002
netstat -ano | findstr :3003

# 프로세스 종료
taskkill /PID <PID> /F
```

**문제: node_modules 문제**
```powershell
# node_modules 삭제 후 재설치
Remove-Item -Recurse -Force node_modules
npm install
```

### Redis 연결 문제

**문제: Redis 연결 실패**
```powershell
# Redis 실행 확인
docker ps --filter "name=redis"

# Redis 재시작
docker restart carelink-redis

# 환경 변수 확인
# REDIS_URL=redis://localhost:6379
```

## 📚 참고 문서

- [환경 변수 설정 가이드](./ENV_SETUP_GUIDE.md)
- [Redis 설정 가이드](./REDIS_SETUP_GUIDE.md)
- [통합 체크리스트](./INTEGRATION_CHECKLIST.md)

## 🎯 빠른 시작 요약

### 방법 1: 통합 스크립트 사용 (권장)

**별도 터미널에서 실행:**
```powershell
cd carelink
powershell -ExecutionPolicy Bypass -File scripts/start-local.ps1
```

**한 터미널에서 실행:**
```powershell
cd carelink
powershell -ExecutionPolicy Bypass -File scripts/start-local-single.ps1
```

### 방법 2: 수동 실행

```powershell
# 1. Redis 시작 (Docker 사용)
docker run -d -p 6379:6379 --name carelink-redis redis:7-alpine

# 2. AI Service (새 PowerShell 창)
cd carelink\carelink-ai-service
.\CareLink\Scripts\Activate.ps1
uvicorn app.main:app --reload --host 0.0.0.0 --port 3001

# 3. Geo-fencing Service (새 PowerShell 창)
cd carelink\carelink-geofencing-service
npm run dev

# 4. Emergency Service (새 PowerShell 창)
cd carelink\carelink-emergency-service
npm run dev
```

**참고:** 수동 실행 시 각 서비스는 별도의 터미널 창에서 실행해야 합니다.
