# CareLink AI Service 빠른 시작 가이드

**프로젝트명:** CareLink AI Service  
**버전:** 1.0.0

---

## 🚀 5분 안에 시작하기

### 1단계: 환경 설정 (1분)

```bash
# 프로젝트 디렉토리로 이동
cd carelink-ai-service

# 가상 환경 생성 및 활성화
python -m venv venv
# Windows
venv\Scripts\activate
# Linux/Mac
source venv/bin/activate

# 의존성 설치
pip install -r requirements.txt
```

### 2단계: 환경 변수 설정 (1분)

`.env` 파일 생성:

**Windows (PowerShell):**
```powershell
# .env 파일 생성
New-Item -Path .env -ItemType File -Force
# 메모장으로 편집
notepad .env
```

**Windows (CMD):**
```cmd
copy NUL .env
notepad .env
```

**Linux/Mac:**
```bash
touch .env
nano .env
```

**`.env` 파일 내용:**
```env
REDIS_URL=redis://localhost:6379
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-supabase-key
```

### 3단계: Redis 실행 (1분)

**Windows:**

```powershell
# Docker 사용 (권장)
docker run -d -p 6379:6379 --name redis redis:alpine

# 또는 WSL2에서 Redis 실행
wsl redis-server

# 또는 Windows용 Redis 설치
# https://github.com/microsoftarchive/redis/releases 에서 다운로드
```

**Linux/Mac:**

```bash
# Docker 사용
docker run -d -p 6379:6379 redis:alpine

# 또는 로컬 Redis
redis-server
```

### 4단계: 서버 실행 (1분)

```bash
uvicorn app.main:app --reload
```

### 5단계: 확인 (1분)

**Windows (PowerShell):**
```powershell
# 헬스 체크
Invoke-WebRequest -Uri http://localhost:8000/health -UseBasicParsing

# 또는 curl 사용 (Windows 10 1803+)
curl http://localhost:8000/health
```

**Windows (CMD):**
```cmd
# curl 사용 (Windows 10 1803+)
curl http://localhost:8000/health

# 또는 PowerShell 명령어 사용
powershell -Command "Invoke-WebRequest -Uri http://localhost:8000/health"
```

**Linux/Mac:**
```bash
# 헬스 체크
curl http://localhost:8000/health
```

**API 문서 확인:**
브라우저에서 `http://localhost:8000/docs` 접속

---

## ✅ 확인 사항

- [ ] Python 3.10+ 설치됨
- [ ] 가상 환경 활성화됨
- [ ] 의존성 설치 완료
- [ ] `.env` 파일 설정 완료
- [ ] Redis 실행 중
- [ ] 서버 실행 중
- [ ] 헬스 체크 통과

---

## 📚 다음 단계

- [실행 가이드](./RUNNING_GUIDE.md) - 상세한 실행 방법
- [테스트 가이드](./TESTING_GUIDE.md) - 테스트 작성 및 실행
- [README](../README.md) - 프로젝트 개요

---

**문제가 있나요?** [문제 해결](./RUNNING_GUIDE.md#7-문제-해결) 섹션을 확인하세요.

