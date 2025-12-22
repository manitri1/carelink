# CareLink Emergency Service 빠른 시작 가이드

**프로젝트명:** CareLink Emergency Service  
**버전:** 1.0.0

---

## 🚀 5분 안에 시작하기

### 1단계: 환경 설정 (1분)

```bash
# 프로젝트 디렉토리로 이동
cd carelink-emergency-service

# 의존성 설치
npm install
```

### 2단계: 데이터베이스 마이그레이션 (1분)

Supabase 대시보드에서 SQL Editor를 열고 다음 마이그레이션 파일을 실행하세요:

**파일 경로:** `../../supabase/migrations/20251115000001_create_emergency_reports.sql`

또는 Supabase CLI를 사용하는 경우:

```bash
supabase db push
```

### 3단계: 환경 변수 설정 (1분)

`.env.example` 파일을 복사하여 `.env.local` 파일을 생성하세요:

**Windows (PowerShell):**
```powershell
# .env.local 파일 생성
Copy-Item .env.example .env.local
# 메모장으로 편집
notepad .env.local
```

**Windows (CMD):**
```cmd
copy .env.example .env.local
notepad .env.local
```

**Linux/Mac:**
```bash
cp .env.example .env.local
nano .env.local
```

**`.env.local` 파일 최소 설정:**
```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-supabase-anon-key
REDIS_URL=redis://localhost:6379
```

### 4단계: Redis 실행 (1분)

**Windows:**

```powershell
# Docker 사용 (권장)
docker run -d -p 6379:6379 --name redis redis:alpine

# 또는 WSL2에서 Redis 실행
wsl redis-server
```

**Linux/Mac:**

```bash
# Docker 사용
docker run -d -p 6379:6379 redis:alpine

# 또는 로컬 Redis
redis-server
```

### 5단계: 서버 실행 (1분)

```bash
npm run dev
```

서버가 `http://localhost:3002`에서 실행됩니다.

### 6단계: 확인 (1분)

**Windows (PowerShell):**
```powershell
# 헬스 체크
Invoke-WebRequest -Uri http://localhost:3002/api/v1/health -UseBasicParsing

# 또는 curl 사용 (Windows 10 1803+)
curl http://localhost:3002/api/v1/health
```

**Windows (CMD):**
```cmd
# curl 사용 (Windows 10 1803+)
curl http://localhost:3002/api/v1/health
```

**Linux/Mac:**
```bash
# 헬스 체크
curl http://localhost:3002/api/v1/health
```

**이벤트 구독자 초기화:**
```bash
curl http://localhost:3002/api/init
```

---

## ✅ 확인 사항

- [ ] Node.js 18+ 설치됨
- [ ] 의존성 설치 완료 (`npm install`)
- [ ] 데이터베이스 마이그레이션 완료
- [ ] `.env.local` 파일 설정 완료
- [ ] Redis 실행 중
- [ ] 서버 실행 중 (`npm run dev`)
- [ ] 헬스 체크 통과 (`GET /api/v1/health`)
- [ ] 이벤트 구독자 초기화 완료 (`GET /api/init`)

---

## 📚 다음 단계

- [실행 가이드](./RUNNING_GUIDE.md) - 상세한 실행 방법
- [시스템 개요](./SYSTEM_OVERVIEW.md) - 아키텍처 및 컴포넌트 설명
- [테스트 가이드](./TESTING_GUIDE.md) - 테스트 작성 및 실행
- [API 명세서](./API_SPECIFICATION.md) - API 상세 명세
- [README](../README.md) - 프로젝트 개요

---

**문제가 있나요?** [문제 해결](./RUNNING_GUIDE.md#7-문제-해결) 섹션을 확인하세요.

