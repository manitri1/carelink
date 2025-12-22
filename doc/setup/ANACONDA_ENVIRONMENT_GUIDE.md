# CareLink 프로젝트 Anaconda 가상 환경 설정 가이드

**프로젝트명:** CareLink  
**작성일:** 2025년 11월  
**버전:** 1.0.0

---

## 📋 목차

1. [개요](#1-개요)
2. [사전 준비](#2-사전-준비)
3. [Anaconda 설치](#3-anaconda-설치)
4. [가상 환경 생성](#4-가상-환경-생성)
5. [carelink-ai-service 환경 설정](#5-carelink-ai-service-환경-설정)
6. [carelink-geofencing-service 환경 설정](#6-carelink-geofencing-service-환경-설정)
7. [서비스 실행](#7-서비스-실행)
8. [테스트](#8-테스트)
9. [문제 해결](#9-문제-해결)
10. [일상적인 사용](#10-일상적인-사용)

---

## 1. 개요

### 1.1 목적

이 가이드는 CareLink 프로젝트의 두 마이크로서비스를 Anaconda 가상 환경에서 별도로 테스트하기 위한 설정 방법을 제공합니다.

### 1.2 프로젝트 구조

```
CareLink/
├── carelink/                    # 메인 플랫폼 (Next.js)
├── carelink-ai-service/         # AI 서비스 (Python/FastAPI)
└── carelink-geofencing-service/ # Geo-fencing 서비스 (Next.js/TypeScript)
```

### 1.3 기술 스택

| 서비스 | 언어 | 프레임워크 | 패키지 관리자 |
|--------|------|-----------|--------------|
| carelink-ai-service | Python 3.10+ | FastAPI | pip/conda |
| carelink-geofencing-service | TypeScript | Next.js | npm |

---

## 2. 사전 준비

### 2.1 필수 소프트웨어

- **Anaconda** 또는 **Miniconda** (Python 환경 관리)
- **Node.js** 18.x 이상 (carelink-geofencing-service용)
- **npm** 또는 **yarn** (Node.js 패키지 관리)
- **Redis** (이벤트 버스)
- **PostgreSQL** 또는 **Supabase** (데이터베이스)

### 2.2 권장 사양

- **OS**: Windows 10/11, macOS, Linux
- **RAM**: 최소 8GB (권장 16GB)
- **디스크**: 최소 10GB 여유 공간
- **Python**: 3.10 이상
- **Node.js**: 18.x 이상

---

## 3. Anaconda 설치

### 3.1 Windows

**방법 1: Anaconda 설치 (권장)**

1. [Anaconda 공식 사이트](https://www.anaconda.com/products/distribution)에서 다운로드
2. 설치 프로그램 실행
3. 설치 옵션:
   - ✅ **"Add Anaconda to PATH" 체크 (반드시 권장)** - 이 옵션을 선택하지 않으면 일반 터미널에서 `conda` 명령어를 사용할 수 없습니다
   - ✅ "Register Anaconda as the system Python" 체크
4. 설치 완료 후 터미널 재시작

**⚠️ 중요: `conda` 명령어가 실행되지 않는 경우**

Anaconda가 설치되어 있지만 일반 터미널에서 `conda` 명령어가 실행되지 않는다면:

- **가장 간단한 해결책:** 시작 메뉴에서 "Anaconda Prompt" 또는 "Anaconda PowerShell Prompt" 사용
- **영구적 해결책:** [Conda PATH 문제 해결 가이드](./CONDA_PATH_FIX.md) 참조

**방법 2: Miniconda 설치 (경량 버전)**

1. [Miniconda 공식 사이트](https://docs.conda.io/en/latest/miniconda.html)에서 다운로드
2. 설치 프로그램 실행
3. 설치 옵션은 Anaconda와 동일

**설치 확인:**

```cmd
conda --version
python --version
```

**⚠️ 문제: `conda: command not found` 오류**

Anaconda가 설치되어 있지만 `conda` 명령어가 실행되지 않는 경우:

**원인:**
- PATH 환경 변수에 Anaconda 경로가 추가되지 않음
- 설치 시 "Add Anaconda to PATH" 옵션을 선택하지 않음
- 터미널을 재시작하지 않음

**해결 방법:**

**방법 1: Anaconda Prompt 사용 (가장 간단)**

1. 시작 메뉴에서 "Anaconda Prompt" 또는 "Anaconda PowerShell Prompt" 검색
2. Anaconda Prompt 실행
3. 이 터미널에서는 `conda` 명령어가 자동으로 사용 가능

**방법 2: PATH 환경 변수 수동 추가**

1. **Anaconda 설치 경로 확인:**
   ```powershell
   # 일반적인 설치 경로
   # C:\Users\USERNAME\anaconda3
   # C:\Users\USERNAME\miniconda3
   # C:\ProgramData\anaconda3
   ```

2. **PowerShell에서 경로 확인:**
   ```powershell
   # Anaconda3 찾기
   Get-ChildItem -Path "$env:USERPROFILE" -Directory -Filter "*anaconda*" -ErrorAction SilentlyContinue
   Get-ChildItem -Path "$env:USERPROFILE" -Directory -Filter "*miniconda*" -ErrorAction SilentlyContinue
   Get-ChildItem -Path "C:\ProgramData" -Directory -Filter "*conda*" -ErrorAction SilentlyContinue
   ```

3. **환경 변수 추가 (PowerShell 관리자 권한):**
   ```powershell
   # Anaconda 경로 (예시, 실제 경로로 변경)
   $anacondaPath = "C:\Users\USERNAME\anaconda3"
   $anacondaScripts = "$anacondaPath\Scripts"
   $anacondaLibrary = "$anacondaPath\Library\bin"
   
   # 현재 PATH에 추가 (현재 세션만)
   $env:Path += ";$anacondaScripts;$anacondaLibrary"
   
   # 영구적으로 추가 (시스템 환경 변수)
   [Environment]::SetEnvironmentVariable(
       "Path",
       [Environment]::GetEnvironmentVariable("Path", "User") + ";$anacondaScripts;$anacondaLibrary",
       "User"
   )
   ```

4. **환경 변수 추가 (GUI 방법):**
   - `Win + R` → `sysdm.cpl` 실행
   - "고급" 탭 → "환경 변수" 클릭
   - "사용자 변수" 또는 "시스템 변수"에서 "Path" 선택 → "편집"
   - "새로 만들기" 클릭 후 다음 경로 추가:
     ```
     C:\Users\USERNAME\anaconda3
     C:\Users\USERNAME\anaconda3\Scripts
     C:\Users\USERNAME\anaconda3\Library\bin
     ```
   - 터미널 재시작

**방법 3: Conda 초기화 스크립트 실행**

```powershell
# Anaconda 설치 경로로 이동 (실제 경로로 변경)
cd C:\Users\USERNAME\anaconda3

# PowerShell용 초기화
.\Scripts\conda.exe init powershell

# CMD용 초기화
.\Scripts\conda.exe init cmd.exe
```

초기화 후 터미널을 재시작하면 `conda` 명령어가 사용 가능합니다.

**방법 4: 임시로 경로 추가 (현재 세션만)**

```powershell
# Anaconda 경로를 현재 세션의 PATH에 추가
$env:Path += ";C:\Users\USERNAME\anaconda3\Scripts;C:\Users\USERNAME\anaconda3\Library\bin"

# 확인
conda --version
```

**확인 방법:**

```powershell
# conda 명령어 확인
conda --version

# Python 경로 확인
where python

# Conda 환경 목록 확인
conda env list
```

### 3.2 macOS

**Homebrew 사용 (권장):**

```bash
# Homebrew 설치 (없는 경우)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Anaconda 설치
brew install --cask anaconda

# 또는 Miniconda
brew install --cask miniconda
```

**수동 설치:**

1. [Anaconda 공식 사이트](https://www.anaconda.com/products/distribution)에서 macOS용 다운로드
2. `.pkg` 파일 실행하여 설치

**설치 확인:**

```bash
conda --version
python --version
```

### 3.3 Linux

```bash
# Anaconda 다운로드
wget https://repo.anaconda.com/archive/Anaconda3-2023.09-0-Linux-x86_64.sh

# 설치 실행
bash Anaconda3-2023.09-0-Linux-x86_64.sh

# 설치 후 shell 재시작 또는
source ~/.bashrc
```

**설치 확인:**

```bash
conda --version
python --version
```

---

## 4. 가상 환경 생성

### 4.1 CareLink Conda 환경 생성

**Python 3.10 환경 생성:**

```bash
# Windows (CMD/PowerShell)
conda create -n CareLink python=3.10 -y

# Linux/macOS
conda create -n CareLink python=3.10 -y
```

**환경 활성화:**

```bash
# Windows (CMD)
conda activate CareLink

# Windows (PowerShell)
conda activate CareLink

# Linux/macOS
conda activate CareLink
```

**환경 확인:**

```bash
conda env list
python --version
which python  # Linux/macOS
where python  # Windows
```

### 4.2 환경 정보 확인

```bash
# 현재 활성화된 환경 확인
conda info --envs

# 환경 상세 정보
conda info
```

---

## 5. carelink-ai-service 환경 설정

### 5.1 프로젝트 디렉토리로 이동

```bash
cd E:\work\Projects\CareLink\carelink\carelink-ai-service
```

### 5.2 Conda 환경 활성화

```bash
conda activate CareLink
```

### 5.3 필수 패키지 설치

**방법 1: requirements.txt 사용 (권장)**

```bash
pip install -r requirements.txt
```

**방법 2: Conda를 통한 설치 (일부 패키지)**

```bash
# 기본 패키지
conda install numpy pandas scikit-learn -y

# PyTorch (CPU 버전)
conda install pytorch torchvision torchaudio cpuonly -c pytorch -y

# 나머지 패키지는 pip로 설치
pip install -r requirements.txt
```

**방법 3: PyTorch GPU 버전 (CUDA 지원 시)**

```bash
# CUDA 11.8 예시
conda install pytorch torchvision torchaudio pytorch-cuda=11.8 -c pytorch -c nvidia -y

# 나머지 패키지
pip install -r requirements.txt
```

### 5.4 설치 확인

**주요 패키지 버전 확인:**

```bash
# AI/ML 라이브러리
python -c "import torch; print(f'PyTorch: {torch.__version__}')"
python -c "import sklearn; print(f'scikit-learn: {sklearn.__version__}')"
python -c "import numpy; print(f'NumPy: {numpy.__version__}')"
python -c "import pandas; print(f'Pandas: {pandas.__version__}')"

# 웹 프레임워크
python -c "import fastapi; print(f'FastAPI: {fastapi.__version__}')"
python -c "import uvicorn; print(f'Uvicorn: {uvicorn.__version__}')"
python -c "import pydantic; print(f'Pydantic: {pydantic.__version__}')"

# 데이터베이스 및 인프라
python -c "import supabase; print(f'Supabase: {supabase.__version__}')"
python -c "import redis; print(f'Redis: {redis.__version__}')"
python -c "import httpx; print(f'HTTPX: {httpx.__version__}')"
```

**예상 출력:**

```
PyTorch: 2.1.0+cpu
scikit-learn: 1.3.2
NumPy: 1.24.3
Pandas: 2.1.3
FastAPI: 0.104.1
Uvicorn: 0.24.0
Pydantic: 2.5.0
Supabase: 2.0.3
Redis: 5.0.1
HTTPX: 0.24.1
```

**PowerShell에서 한 번에 확인:**

```powershell
# 모든 패키지 버전 확인 스크립트
@(
    "torch", "sklearn", "numpy", "pandas",
    "fastapi", "uvicorn", "pydantic",
    "supabase", "redis", "httpx"
) | ForEach-Object {
    python -c "import $_; print(f'$_`: {$_.__version__}')"
}
```

**설치된 모든 패키지 목록 확인:**

```bash
# pip로 설치된 패키지 목록
pip list

# 또는 requirements.txt와 비교
pip freeze > installed_packages.txt
```

### 5.5 환경 변수 설정

`.env` 파일 생성:

```bash
# Windows
copy .env.example .env
notepad .env

# Linux/macOS
cp .env.example .env
nano .env
```

**.env 파일 내용:**

```env
# 애플리케이션
APP_NAME=CareLink AI Service
APP_VERSION=1.0.0
DEBUG=false

# 서버
HOST=0.0.0.0
PORT=8000

# 데이터베이스 (Supabase)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-supabase-key

# Redis (이벤트 버스)
REDIS_URL=redis://localhost:6379
REDIS_DB=0

# AI 모델
MODEL_PATH=./models
LSTM_MODEL_PATH=./models/location_pattern_lstm.pth
ISOLATION_FOREST_MODEL_PATH=./models/wandering_anomaly_detector.pkl
MODEL_VERSION=1.0.0

# 예측 설정
SEQUENCE_LENGTH=60
FEATURE_DIM=8
PREDICTION_TIMEOUT=1.5

# 로깅
LOG_LEVEL=INFO
```

---

## 6. carelink-geofencing-service 환경 설정

### 6.1 Node.js 설치 확인

```bash
node --version
npm --version
```

**Node.js가 없는 경우:**

- **Windows**: [Node.js 공식 사이트](https://nodejs.org/)에서 LTS 버전 다운로드
- **macOS**: `brew install node`
- **Linux**: 
  ```bash
  curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
  sudo apt-get install -y nodejs
  ```

### 6.2 프로젝트 디렉토리로 이동

```bash
cd E:\work\Projects\CareLink\carelink\carelink-geofencing-service
```

### 6.3 의존성 설치

```bash
npm install
```

### 6.4 환경 변수 설정

`.env.local` 파일 생성:

```bash
# Windows
notepad .env.local

# Linux/macOS
nano .env.local
```

**.env.local 파일 내용:**

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key

# Redis
REDIS_URL=redis://localhost:6379
REDIS_DB=0

# 서버
PORT=3001
NODE_ENV=development
```

---

## 7. 서비스 실행

### 7.1 Redis 실행

**Windows (Docker 사용 권장):**

```cmd
docker run -d -p 6379:6379 --name redis redis:alpine
```

**Linux/macOS:**

```bash
# Docker
docker run -d -p 6379:6379 redis:alpine

# 또는 로컬 Redis
redis-server
```

**연결 확인:**

```bash
redis-cli ping
# 응답: PONG
```

### 7.2 carelink-ai-service 실행

**터미널 1 (AI 서비스):**

```bash
# Conda 환경 활성화
conda activate CareLink

# 프로젝트 디렉토리로 이동
cd E:\work\Projects\CareLink\carelink\carelink-ai-service

# 서버 실행
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**확인:**

- API 문서: http://localhost:8000/docs
- 헬스 체크: http://localhost:8000/health

### 7.3 carelink-geofencing-service 실행

**터미널 2 (Geo-fencing 서비스):**

```bash
# 프로젝트 디렉토리로 이동
cd E:\work\Projects\CareLink\carelink\carelink-geofencing-service

# 개발 서버 실행
npm run dev
```

**확인:**

- 서비스: http://localhost:3001
- API: http://localhost:3001/api/v1/health

### 7.4 동시 실행 (선택사항)

**Windows PowerShell (여러 터미널):**

```powershell
# 터미널 1: AI 서비스
conda activate CareLink
cd E:\work\Projects\CareLink\carelink\carelink-ai-service
uvicorn app.main:app --reload --port 8000

# 터미널 2: Geo-fencing 서비스
cd E:\work\Projects\CareLink\carelink\carelink-geofencing-service
npm run dev
```

**Linux/macOS (tmux 사용):**

```bash
# tmux 세션 생성
tmux new -s carelink

# AI 서비스 실행 (Ctrl+B, C로 새 창)
conda activate CareLink
cd ~/Projects/CareLink/carelink/carelink-ai-service
uvicorn app.main:app --reload --port 8000

# Geo-fencing 서비스 실행 (Ctrl+B, C로 새 창)
cd ~/Projects/CareLink/carelink/carelink-geofencing-service
npm run dev
```

---

## 8. 테스트

### 8.1 carelink-ai-service 테스트

**단위 테스트:**

```bash
# Conda 환경 활성화
conda activate CareLink

# 프로젝트 디렉토리로 이동
cd E:\work\Projects\CareLink\carelink\carelink-ai-service

# 테스트 실행
pytest tests/

# 커버리지 포함
pytest --cov=app --cov-report=html tests/
```

**API 테스트:**

```bash
# 헬스 체크
curl http://localhost:8000/health

# 예측 API 테스트
curl -X POST http://localhost:8000/api/v1/predict \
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

**Windows PowerShell:**

```powershell
# 헬스 체크
Invoke-WebRequest -Uri http://localhost:8000/health -UseBasicParsing

# 예측 API 테스트
$body = @{
    patientId = "test-patient-id"
    location = @{
        latitude = 37.5665
        longitude = 126.9780
        timestamp = "2025-11-15T10:30:00Z"
    }
    includeHistory = $true
} | ConvertTo-Json

Invoke-RestMethod -Uri http://localhost:8000/api/v1/predict `
    -Method Post `
    -ContentType "application/json" `
    -Body $body
```

### 8.2 carelink-geofencing-service 테스트

**단위 테스트:**

```bash
# 프로젝트 디렉토리로 이동
cd E:\work\Projects\CareLink\carelink\carelink-geofencing-service

# 테스트 실행
npm test

# 또는
npm run test:watch
```

**API 테스트:**

```bash
# 헬스 체크
curl http://localhost:3001/api/v1/health

# Geo-fence 생성 테스트
curl -X POST http://localhost:3001/api/v1/geofences \
  -H "Content-Type: application/json" \
  -d '{
    "patientId": "test-patient-id",
    "name": "집",
    "type": "circle",
    "center": {
      "latitude": 37.5665,
      "longitude": 126.9780
    },
    "radius": 500
  }'
```

### 8.3 통합 테스트

**이벤트 통신 테스트:**

1. Redis 실행 확인
2. AI 서비스 실행 (포트 8000)
3. Geo-fencing 서비스 실행 (포트 3001)
4. 위치 데이터 이벤트 발행
5. 각 서비스에서 이벤트 수신 확인

---

## 9. 문제 해결

### 9.1 Conda 환경 문제

**문제: `conda: command not found`**

**Windows 해결 방법:**

**1. Anaconda Prompt 사용 (가장 간단)**
- 시작 메뉴에서 "Anaconda Prompt" 또는 "Anaconda PowerShell Prompt" 실행
- 이 터미널에서는 `conda` 명령어가 자동으로 사용 가능

**2. PATH 환경 변수 수동 추가**

```powershell
# Anaconda 설치 경로 확인
Get-ChildItem -Path "$env:USERPROFILE" -Directory -Filter "*anaconda*" -ErrorAction SilentlyContinue
Get-ChildItem -Path "$env:USERPROFILE" -Directory -Filter "*miniconda*" -ErrorAction SilentlyContinue

# 일반적인 경로 (실제 경로로 변경 필요)
$anacondaPath = "C:\Users\USERNAME\anaconda3"

# 현재 세션에 임시 추가
$env:Path += ";$anacondaPath\Scripts;$anacondaPath\Library\bin"

# 영구적으로 추가 (사용자 환경 변수)
[Environment]::SetEnvironmentVariable(
    "Path",
    [Environment]::GetEnvironmentVariable("Path", "User") + ";$anacondaPath\Scripts;$anacondaPath\Library\bin",
    "User"
)

# 터미널 재시작 후 확인
conda --version
```

**3. Conda 초기화 스크립트 실행**

```powershell
# Anaconda 설치 경로로 이동 (실제 경로로 변경)
cd C:\Users\USERNAME\anaconda3

# PowerShell 초기화
.\Scripts\conda.exe init powershell

# CMD 초기화
.\Scripts\conda.exe init cmd.exe
```

**초기화 후 적용 방법:**

**방법 A: 터미널 재시작 (권장)**
- 현재 터미널 완전히 닫기
- 새 터미널 열기
- `conda activate CareLink` 실행

**방법 B: 현재 세션에서 프로필 수동 로드**
```powershell
# PowerShell 프로필 수동 로드
. $PROFILE

# 또는 OneDrive 경로인 경우
. "$env:USERPROFILE\OneDrive\Documents\WindowsPowerShell\profile.ps1"

# 확인
conda activate CareLink
```

**방법 C: Conda 초기화 스크립트 직접 실행 (현재 세션만)**
```powershell
# Conda 초기화 스크립트 직접 실행
& "d:\ProgramData\anaconda3\Scripts\conda.exe" "shell.powershell" "hook" | Out-String | Invoke-Expression

# 확인
conda activate CareLink
```

**4. GUI로 환경 변수 추가**
- `Win + R` → `sysdm.cpl` 실행
- "고급" 탭 → "환경 변수" 클릭
- "Path" 변수 편집 → 다음 경로 추가:
  ```
  C:\Users\USERNAME\anaconda3
  C:\Users\USERNAME\anaconda3\Scripts
  C:\Users\USERNAME\anaconda3\Library\bin
  ```
- 터미널 재시작

**자세한 해결 방법:** [Conda PATH 문제 해결 가이드](./CONDA_PATH_FIX.md) 참조

**Linux/macOS 해결 방법:**

```bash
# .bashrc 또는 .zshrc에 추가
export PATH="$HOME/anaconda3/bin:$PATH"

# 또는 Miniconda
export PATH="$HOME/miniconda3/bin:$PATH"

# 적용
source ~/.bashrc
# 또는
source ~/.zshrc
```

**문제: 환경 활성화 실패**

**해결:**

```bash
# 환경 재생성
conda deactivate
conda env remove -n CareLink
conda create -n CareLink python=3.10 -y
conda activate CareLink
```

### 9.2 Python 패키지 설치 문제

**문제: `pip install` 실패**

**해결:**

```bash
# pip 업그레이드
python -m pip install --upgrade pip

# 캐시 클리어 후 재설치
pip cache purge
pip install -r requirements.txt --no-cache-dir
```

**문제: PyTorch 설치 실패**

**해결:**

```bash
# CPU 버전으로 설치
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cpu

# 또는 Conda 사용
conda install pytorch torchvision torchaudio cpuonly -c pytorch -y
```

### 9.3 Node.js 문제

**문제: `npm install` 실패**

**해결:**

```bash
# npm 캐시 클리어
npm cache clean --force

# node_modules 삭제 후 재설치
rm -rf node_modules package-lock.json
npm install
```

**문제: 포트 충돌**

**해결:**

```bash
# Windows: 포트 사용 중인 프로세스 확인
netstat -ano | findstr :3001

# 프로세스 종료
taskkill /PID <PID> /F

# Linux/macOS
lsof -i :3001
kill -9 <PID>
```

### 9.4 Redis 연결 문제

**문제: Redis 연결 실패**

**해결:**

```bash
# Redis 실행 확인
redis-cli ping

# Docker로 Redis 실행
docker run -d -p 6379:6379 --name redis redis:alpine

# 연결 테스트
docker exec -it redis redis-cli ping
```

### 9.5 환경 변수 문제

**문제: 환경 변수가 로드되지 않음**

**해결:**

```bash
# .env 파일 위치 확인
# carelink-ai-service: 프로젝트 루트
# carelink-geofencing-service: 프로젝트 루트 (.env.local)

# 환경 변수 직접 확인
# Windows
type .env

# Linux/macOS
cat .env
```

---

## 10. 일상적인 사용

### 10.1 작업 시작 시

**매일 첫 작업:**

```bash
# 1. Conda 환경 활성화
conda activate CareLink

# 2. Redis 실행 확인
redis-cli ping

# 3. AI 서비스 실행
cd E:\work\Projects\CareLink\carelink\carelink-ai-service
uvicorn app.main:app --reload --port 8000

# 4. Geo-fencing 서비스 실행 (새 터미널)
cd E:\work\Projects\CareLink\carelink\carelink-geofencing-service
npm run dev
```

### 10.2 작업 종료 시

```bash
# 서비스 종료
# Ctrl+C로 각 서비스 종료

# Conda 환경 비활성화 (선택사항)
conda deactivate
```

### 10.3 환경 업데이트

**Python 패키지 업데이트:**

```bash
conda activate CareLink
pip install -r requirements.txt --upgrade
```

**Node.js 패키지 업데이트:**

```bash
cd E:\work\Projects\CareLink\carelink\carelink-geofencing-service
npm update
```

### 10.4 환경 백업

**Conda 환경 내보내기:**

```bash
conda activate CareLink
conda env export > environment.yml
```

**환경 복원:**

```bash
conda env create -f environment.yml
```

---

## 11. 체크리스트

### 초기 설정

- [ ] Anaconda/Miniconda 설치 완료
- [ ] Node.js 설치 완료
- [ ] Redis 설치/설정 완료
- [ ] Conda 환경 생성 완료
- [ ] carelink-ai-service 의존성 설치 완료
- [ ] carelink-geofencing-service 의존성 설치 완료
- [ ] 환경 변수 파일 설정 완료

### 실행 전

- [ ] Conda 환경 활성화
- [ ] Redis 실행 중
- [ ] 환경 변수 확인
- [ ] 포트 사용 가능 확인 (8000, 3001)

### 실행 후

- [ ] AI 서비스 헬스 체크 통과
- [ ] Geo-fencing 서비스 헬스 체크 통과
- [ ] API 테스트 성공
- [ ] 이벤트 통신 확인

---

## 12. 참고 자료

### 공식 문서

- [Anaconda 공식 문서](https://docs.anaconda.com/)
- [Conda 사용 가이드](https://docs.conda.io/projects/conda/en/latest/user-guide/)
- [FastAPI 문서](https://fastapi.tiangolo.com/)
- [Next.js 문서](https://nextjs.org/docs)
- [Redis 문서](https://redis.io/docs/)

### 프로젝트 문서

- [carelink-ai-service 빠른 시작](../carelink-ai-service/doc/QUICK_START.md)
- [carelink-ai-service 실행 가이드](../carelink-ai-service/doc/RUNNING_GUIDE.md)
- [carelink-geofencing-service README](../carelink-geofencing-service/README.md)

### 문제 해결

- [Conda PATH 문제 해결 가이드](./CONDA_PATH_FIX.md) - `conda` 명령어가 실행되지 않는 문제 해결

---

## 13. 빠른 참조

### 자주 사용하는 명령어

```bash
# Conda 환경 관리
conda activate CareLink          # 환경 활성화
conda deactivate                 # 환경 비활성화
conda env list                   # 환경 목록
conda info                       # 환경 정보

# AI 서비스
cd carelink-ai-service
uvicorn app.main:app --reload --port 8000

# Geo-fencing 서비스
cd carelink-geofencing-service
npm run dev

# 테스트
pytest tests/                    # AI 서비스 테스트
npm test                         # Geo-fencing 서비스 테스트

# Redis
redis-cli ping                   # 연결 확인
docker start redis               # Docker Redis 시작
```

---

**문서 버전:** 1.0  
**최종 수정일:** 2025년 11월

