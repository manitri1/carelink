# CareLink AI Service 실행 가이드

**프로젝트명:** CareLink AI Service  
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

- Python 3.10 이상
- pip (Python 패키지 관리자)
- Redis (이벤트 버스용)
- PostgreSQL 또는 Supabase (데이터베이스)

### 1.2 빠른 설치 및 실행

```bash
# 1. 프로젝트 디렉토리로 이동
cd carelink-ai-service

# 2. 가상 환경 생성 (권장)
python -m venv venv

# 3. 가상 환경 활성화
# Windows
venv\Scripts\activate
# Linux/Mac
source venv/bin/activate

# 4. 의존성 설치
pip install -r requirements.txt

# 5. 환경 변수 설정
# Windows
copy .env.example .env
# Linux/Mac
cp .env.example .env

# .env 파일 편집 (필수 값 설정)
# Windows
notepad .env
# Linux/Mac
nano .env

# 6. 개발 서버 실행
uvicorn app.main:app --reload --host 0.0.0.0 --port 3001
```

서비스가 `http://localhost:3001`에서 실행됩니다.

---

## 2. 환경 설정

### 2.1 환경 변수 파일 생성

`.env` 파일을 생성하고 다음 변수를 설정합니다:

```env
# 애플리케이션
APP_NAME=CareLink AI Service
APP_VERSION=1.0.0
DEBUG=false

# 서비스 식별
SERVICE_NAME=carelink-ai-service
SERVICE_VERSION=1.0.0

# 서버
HOST=0.0.0.0
PORT=3001

# 데이터베이스 (Supabase)
DATABASE_URL=postgresql://user:password@host:port/database
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-supabase-key

# Redis (이벤트 버스)
REDIS_URL=redis://localhost:6379
REDIS_DB=0

# 모델 저장 경로
MODEL_STORAGE_PATH=./models
DATASET_STORAGE_PATH=./data/datasets

# AI 모델
MODEL_PATH=./models
LSTM_MODEL_PATH=./models/location_pattern_lstm.pth
ISOLATION_FOREST_MODEL_PATH=./models/wandering_anomaly_detector.pkl
MODEL_VERSION=1.0.0

# 데이터베이스 (선택적)
USE_DATABASE=false
DATABASE_URL=

# 외부 서비스 연동
MAIN_SERVICE_URL=http://localhost:3001
API_KEY=

# 학습 설정
DEFAULT_EPOCHS=100
DEFAULT_BATCH_SIZE=32
DEFAULT_LEARNING_RATE=0.001

# 리소스 제한
MAX_CONCURRENT_TRAINING_JOBS=2
TRAINING_TIMEOUT=3600

# 예측 설정
SEQUENCE_LENGTH=60
FEATURE_DIM=8
PREDICTION_TIMEOUT=1.5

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

# 방법 2: Windows용 Redis 다운로드
# https://github.com/microsoftarchive/redis/releases
# 또는 Memurai (Redis 호환) 사용
# https://www.memurai.com/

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

# Windows용 Redis 사용 시
redis-cli.exe ping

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
3. `.env` 파일에 설정

---

## 3. 개발 모드 실행

### 3.1 기본 실행

```bash
# 개발 서버 실행 (자동 리로드)
uvicorn app.main:app --reload --host 0.0.0.0 --port 3001
```

### 3.2 상세 옵션

```bash
# 로그 레벨 설정
uvicorn app.main:app --reload --log-level debug

# 워커 수 설정
uvicorn app.main:app --workers 4

# 호스트 및 포트 지정
uvicorn app.main:app --host 127.0.0.1 --port 3001
```

### 3.3 환경 변수 지정

```bash
# 환경 변수 파일 지정
uvicorn app.main:app --reload --env-file .env.local

# 환경 변수 직접 지정
REDIS_URL=redis://localhost:6379 uvicorn app.main:app --reload
```

---

## 4. 프로덕션 배포

### 4.1 Gunicorn 사용 (권장)

```bash
# Gunicorn 설치
pip install gunicorn

# 프로덕션 실행
gunicorn app.main:app \
  --workers 4 \
  --worker-class uvicorn.workers.UvicornWorker \
  --bind 0.0.0.0:3001 \
  --timeout 120 \
  --access-logfile - \
  --error-logfile -
```

### 4.2 Systemd 서비스 설정

**파일:** `/etc/systemd/system/carelink-ai.service`

```ini
[Unit]
Description=CareLink AI Service
After=network.target redis.service

[Service]
Type=notify
User=www-data
Group=www-data
WorkingDirectory=/opt/carelink-ai-service
Environment="PATH=/opt/carelink-ai-service/venv/bin"
ExecStart=/opt/carelink-ai-service/venv/bin/gunicorn \
  app.main:app \
  --workers 4 \
  --worker-class uvicorn.workers.UvicornWorker \
  --bind 0.0.0.0:3002
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

**서비스 관리:**

```bash
# 서비스 시작
sudo systemctl start carelink-ai

# 서비스 상태 확인
sudo systemctl status carelink-ai

# 서비스 자동 시작 설정
sudo systemctl enable carelink-ai

# 로그 확인
sudo journalctl -u carelink-ai -f
```

### 4.3 Nginx 리버스 프록시 설정

**파일:** `/etc/nginx/sites-available/carelink-ai`

```nginx
server {
    listen 80;
    server_name ai-service.example.com;

    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # WebSocket 지원 (필요한 경우)
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

**활성화:**

```bash
sudo ln -s /etc/nginx/sites-available/carelink-ai /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

---

## 5. Docker 실행

### 5.1 Docker 이미지 빌드

```bash
docker build -t carelink-ai-service:latest .
```

### 5.2 Docker 컨테이너 실행

```bash
docker run -d \
  --name carelink-ai \
  -p 3001:3001 \
  --env-file .env \
  carelink-ai-service:latest
```

### 5.3 Docker Compose 사용

**파일:** `docker-compose.yml`

```yaml
version: '3.8'

services:
  redis:
    image: redis:alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data

  ai-service:
    build: .
    ports:
      - "3001:3001"
    environment:
      - REDIS_URL=redis://redis:6379
      - DATABASE_URL=${DATABASE_URL}
      - SUPABASE_URL=${SUPABASE_URL}
      - SUPABASE_KEY=${SUPABASE_KEY}
    depends_on:
      - redis
    volumes:
      - ./models:/app/models
    restart: unless-stopped

volumes:
  redis_data:
```

**실행:**

```bash
docker-compose up -d
```

---

## 6. 서비스 확인

### 6.1 헬스 체크

```bash
# 기본 헬스 체크
curl http://localhost:3001/health

# 응답 예시
{
  "status": "healthy",
  "service": "CareLink AI Service",
  "version": "1.0.0"
}
```

### 6.2 API 문서 확인

FastAPI는 자동으로 API 문서를 생성합니다:

- Swagger UI: `http://localhost:3001/docs`
- ReDoc: `http://localhost:3001/redoc`

### 6.3 예측 API 테스트

**Windows (PowerShell):**

```powershell
$body = @{
    patientId = "test-patient-id"
    location = @{
        latitude = 37.5665
        longitude = 126.9780
        timestamp = "2025-11-15T10:30:00Z"
    }
    includeHistory = $true
} | ConvertTo-Json

Invoke-RestMethod -Uri http://localhost:3001/api/v1/predict `
    -Method Post `
    -ContentType "application/json" `
    -Body $body
```

**Windows (CMD - curl 사용, Windows 10 1803+):**

```cmd
curl -X POST http://localhost:3001/api/v1/predict ^
  -H "Content-Type: application/json" ^
  -d "{\"patientId\":\"test-patient-id\",\"location\":{\"latitude\":37.5665,\"longitude\":126.9780,\"timestamp\":\"2025-11-15T10:30:00Z\"},\"includeHistory\":true}"
```

**Linux/Mac:**

```bash
curl -X POST http://localhost:3001/api/v1/predict \
  -H "Content-Type: application/json" \
  -d '{
    "patientId": "test-patient-id",
    "location": {
      "latitude": 37.5665,
      "longitude": 126.9780,
      "timestamp": "2025-11-15T10:30:00Z"
    },
    "includeHistory": true
  }'
```

### 6.4 모델 정보 확인

**Windows (PowerShell):**

```powershell
Invoke-RestMethod -Uri http://localhost:3001/api/v1/models
```

**Windows (CMD):**

```cmd
curl http://localhost:3001/api/v1/models
```

**Linux/Mac:**

```bash
curl http://localhost:3001/api/v1/models
```

### 6.5 이벤트 구독 확인

서버 로그에서 다음 메시지 확인:

```
[Instrumentation] Geo-fencing worker started
[Geo-fencing Worker] Redis connected redis://localhost:6379
[Geo-fencing Worker] Subscribed to location.received events
```

---

## 7. 문제 해결

### 7.1 포트가 이미 사용 중

**증상:**
```
Error: [Errno 48] Address already in use
```

**해결 방법:**

**Windows:**

```powershell
# 포트 사용 중인 프로세스 확인
netstat -ano | findstr :3001

# 프로세스 ID 확인 후 종료
# 예: PID가 1234인 경우
taskkill /PID 1234 /F

# 또는 다른 포트 사용
uvicorn app.main:app --reload --port 8001
```

**PowerShell에서 더 자세한 정보:**

```powershell
# 포트 사용 중인 프로세스와 이름 확인
Get-NetTCPConnection -LocalPort 3001 | Select-Object OwningProcess, State
# 프로세스 이름 확인
Get-Process -Id (Get-NetTCPConnection -LocalPort 3001).OwningProcess
```

**Linux/Mac:**

```bash
# 포트 사용 중인 프로세스 확인
lsof -i :3001

# 프로세스 종료
kill -9 <PID>

# 또는 다른 포트 사용
uvicorn app.main:app --reload --port 8001
```

### 7.2 Redis 연결 실패

**증상:**
```
[Geo-fencing Worker] Failed to start: Error connecting to Redis
```

**해결 방법:**

1. Redis 실행 확인:
   ```bash
   redis-cli ping
   ```

2. Redis URL 확인:

   **Windows (PowerShell):**
   ```powershell
   $env:REDIS_URL
   # 또는 .env 파일 확인
   Get-Content .env | Select-String REDIS_URL
   ```

   **Windows (CMD):**
   ```cmd
   echo %REDIS_URL%
   type .env | findstr REDIS_URL
   ```

   **Linux/Mac:**
   ```bash
   echo $REDIS_URL
   # 또는 .env 파일 확인
   cat .env | grep REDIS_URL
   ```

3. 방화벽 확인:

   **Windows:**
   ```powershell
   # PowerShell에서 포트 확인
   Test-NetConnection -ComputerName localhost -Port 6379
   
   # 또는 telnet 사용 (Windows 기능 활성화 필요)
   telnet localhost 6379
   ```

   **Linux/Mac:**
   ```bash
   # Redis 포트 확인
   telnet localhost 6379
   # 또는
   nc -zv localhost 6379
   ```

### 7.3 모델 파일 없음

**증상:**
```
FileNotFoundError: Model file not found
```

**해결 방법:**

1. 모델 파일 경로 확인:

   **Windows:**
   ```powershell
   # PowerShell
   Get-ChildItem models\
   
   # CMD
   dir models
   ```

   **Linux/Mac:**
   ```bash
   ls -la models/
   ```

2. 환경 변수 확인:

   **Windows (PowerShell):**
   ```powershell
   $env:LSTM_MODEL_PATH
   $env:ISOLATION_FOREST_MODEL_PATH
   ```

   **Windows (CMD):**
   ```cmd
   echo %LSTM_MODEL_PATH%
   echo %ISOLATION_FOREST_MODEL_PATH%
   ```

   **Linux/Mac:**
   ```bash
   echo $LSTM_MODEL_PATH
   echo $ISOLATION_FOREST_MODEL_PATH
   ```

3. 학습되지 않은 모델 사용 시:
   - 경고 메시지가 출력되지만 서비스는 정상 동작
   - 예측 결과는 기본값 반환

### 7.4 데이터베이스 연결 실패

**증상:**
```
Error: Supabase URL and Key must be set
```

**해결 방법:**

1. 환경 변수 확인:

   **Windows (PowerShell):**
   ```powershell
   $env:SUPABASE_URL
   $env:SUPABASE_KEY
   ```

   **Windows (CMD):**
   ```cmd
   echo %SUPABASE_URL%
   echo %SUPABASE_KEY%
   ```

   **Linux/Mac:**
   ```bash
   echo $SUPABASE_URL
   echo $SUPABASE_KEY
   ```

2. `.env` 파일 확인:

   **Windows:**
   ```powershell
   # PowerShell
   Get-Content .env | Select-String SUPABASE
   
   # CMD
   type .env | findstr SUPABASE
   ```

   **Linux/Mac:**
   ```bash
   cat .env | grep SUPABASE
   ```

3. Supabase 프로젝트 상태 확인

### 7.5 의존성 오류

**증상:**
```
ModuleNotFoundError: No module named 'xxx'
```

**해결 방법:**

**Windows:**

```powershell
# 의존성 재설치
pip install -r requirements.txt --force-reinstall

# 가상 환경 재생성
Remove-Item -Recurse -Force venv
python -m venv venv
.\venv\Scripts\Activate.ps1
# 실행 정책 오류 시:
# Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
pip install -r requirements.txt
```

**Windows (CMD):**

```cmd
pip install -r requirements.txt --force-reinstall

rmdir /s /q venv
python -m venv venv
venv\Scripts\activate.bat
pip install -r requirements.txt
```

**Linux/Mac:**

```bash
# 의존성 재설치
pip install -r requirements.txt --force-reinstall

# 가상 환경 재생성
rm -rf venv
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

---

## 8. 모니터링

### 8.1 로그 확인

**개발 모드:**
- 콘솔에 직접 출력

**프로덕션 모드:**
```bash
# Systemd 로그
sudo journalctl -u carelink-ai -f

# Gunicorn 로그
tail -f /var/log/carelink-ai/access.log
tail -f /var/log/carelink-ai/error.log
```

### 8.2 성능 모니터링

**메트릭 확인:**

```bash
# API 응답 시간
curl -w "@curl-format.txt" -o /dev/null -s http://localhost:3001/api/v1/predict

# curl-format.txt 내용:
#     time_namelookup:  %{time_namelookup}\n
#        time_connect:  %{time_connect}\n
#     time_starttransfer:  %{time_starttransfer}\n
#                    time_total:  %{time_total}\n
```

### 8.3 리소스 사용량 확인

**Windows (PowerShell):**

```powershell
# 프로세스 정보 확인
Get-Process | Where-Object {$_.ProcessName -like "*python*"}

# CPU 및 메모리 사용량 모니터링
Get-Counter "\Process(python*)\% Processor Time"
Get-Counter "\Process(python*)\Working Set"

# 작업 관리자에서 확인
taskmgr
```

**Windows (작업 관리자):**
- `Ctrl + Shift + Esc`로 작업 관리자 열기
- "세부 정보" 탭에서 Python 프로세스 확인

**Linux/Mac:**

```bash
# CPU 및 메모리 사용량
top -p $(pgrep -f "uvicorn app.main:app")

# 또는 htop 사용
htop -p $(pgrep -f "uvicorn app.main:app")
```

---

## 9. 업데이트 및 유지보수

### 9.1 코드 업데이트

```bash
# 코드 업데이트
git pull origin main

# 의존성 업데이트
pip install -r requirements.txt --upgrade

# 서비스 재시작
sudo systemctl restart carelink-ai
```

### 9.2 모델 업데이트

```bash
# 새 모델 파일 복사
cp new_model.pth models/location_pattern_lstm.pth

# 서비스 재시작
sudo systemctl restart carelink-ai
```

### 9.3 백업

```bash
# 모델 파일 백업
tar -czf models_backup_$(date +%Y%m%d).tar.gz models/

# 설정 파일 백업
cp .env .env.backup
```

---

## 10. 체크리스트

### 초기 설정
- [ ] Python 3.10+ 설치 확인
- [ ] 가상 환경 생성 및 활성화
- [ ] 의존성 설치 완료
- [ ] `.env` 파일 설정 완료
- [ ] Redis 실행 중
- [ ] Supabase 연결 확인

### 실행 전
- [ ] 환경 변수 검증
- [ ] 포트 사용 가능 확인
- [ ] 모델 파일 경로 확인 (선택사항)

### 실행 후
- [ ] 헬스 체크 통과
- [ ] API 문서 접근 가능
- [ ] 예측 API 테스트 성공
- [ ] 이벤트 구독자 실행 확인

---

## 11. 참고 자료

- [FastAPI 공식 문서](https://fastapi.tiangolo.com/)
- [Uvicorn 문서](https://www.uvicorn.org/)
- [Redis 문서](https://redis.io/docs/)
- [Supabase 문서](https://supabase.com/docs)

---

**문서 버전:** 1.0  
**최종 수정일:** 2025년 11월

