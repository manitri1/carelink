# CareLink 마이크로서비스 통합 체크리스트

이 문서는 세 개의 마이크로서비스를 통합 운영하기 위한 단계별 체크리스트입니다.

## 📋 사전 준비사항

### 필수 도구 설치
- [x] Docker Desktop 설치 및 실행 확인 ✅ (Docker version 29.0.1)
- [x] Docker Compose 설치 확인 ✅ (Docker Compose version v2.40.3-desktop.1)
- [x] Git 설치 확인 ✅ (git version 2.49.0.windows.1)

**확인 결과:**
- ✅ Docker: 설치 및 실행 중
- ✅ Docker Compose: 설치됨
- ✅ Git: 설치됨
- ✅ Node.js: v22.16.0 (로컬 개발용)
- ✅ Python: 3.12.4 (로컬 개발용)

**확인 스크립트:** `scripts/check-requirements.ps1` 실행하여 재확인 가능

### 환경 변수 설정
- [x] `.env.shared` 파일 생성 ✅
- [x] `carelink-ai-service/.env` 파일 생성 ✅
- [x] `carelink-geofencing-service/.env.local` 파일 생성 ✅
- [x] `carelink-emergency-service/.env.local` 파일 생성 ✅

**생성 완료!** 다음 단계: 각 파일을 편집하여 실제 값으로 수정하세요.

**필수 설정 항목:**
- `SUPABASE_URL`: Supabase 프로젝트 URL (각 파일에서 수정 필요)
- `SUPABASE_KEY`: Supabase anon public key (각 파일에서 수정 필요)
- `REDIS_URL`: Redis 연결 URL (로컬: `redis://localhost:6379`, Docker: `redis://redis:6379`)

**참고:**
- [환경 변수 설정 가이드](./ENV_SETUP_GUIDE.md)
- [Supabase 키 찾기 가이드](./SUPABASE_KEYS_GUIDE.md)

### Redis 설정
- [x] Redis 확인 스크립트 생성 ✅ (`scripts/check-redis.ps1`)
- [ ] Redis 서버 실행 확인 (로컬 또는 Docker)
- [ ] Redis 연결 테스트

**Redis 시작:**
```powershell
cd carelink
docker-compose up -d redis
```

**Redis 확인:**
```powershell
# 확인 스크립트 실행
cd carelink
powershell -ExecutionPolicy Bypass -File scripts/check-redis.ps1

# 또는 수동 확인
docker exec carelink-redis redis-cli ping
```

**참고:**
- [Redis 설정 가이드](./REDIS_SETUP_GUIDE.md)
- Docker Compose를 사용하면 자동으로 Redis가 시작됩니다 (`scripts/start-all.bat`)

### 데이터베이스 설정
- [ ] Supabase 프로젝트 생성 및 URL/Key 확인
- [ ] 데이터베이스 마이그레이션 실행 확인

## 🐳 Docker 설정

### Docker Compose 파일
- [x] `docker-compose.yml` 생성 완료
- [ ] Docker Compose 파일 검증 (`docker-compose config`)

### Dockerfile 확인
- [x] `carelink-ai-service/Dockerfile` 확인 (기존)
- [x] `carelink-geofencing-service/Dockerfile` 생성 완료
- [x] `carelink-emergency-service/Dockerfile` 생성 완료

### Next.js 설정
- [x] `carelink-geofencing-service/next.config.js`에 `output: 'standalone'` 추가 완료
- [x] `carelink-emergency-service/next.config.js`에 `output: 'standalone'` 추가 완료

## 🔧 서비스 설정

### AI Service (carelink-ai-service)
- [ ] 환경 변수 설정 확인
- [ ] Redis 연결 URL 확인 (로컬: `redis://localhost:6379`, Docker: `redis://redis:6379`)
- [ ] Supabase 연결 정보 확인
- [ ] AI 모델 파일 경로 확인

### Geo-fencing Service (carelink-geofencing-service)
- [ ] 환경 변수 설정 확인
- [ ] Redis 연결 URL 확인
- [ ] Supabase 연결 정보 확인
- [ ] 포트 3002 확인

### Emergency Service (carelink-emergency-service)
- [ ] 환경 변수 설정 확인
- [ ] Redis 연결 URL 확인
- [ ] Supabase 연결 정보 확인
- [ ] 관제센터 API 설정 확인
- [ ] 포트 3002 확인

## 🔌 네트워크 및 통신

### 서비스 간 통신
- [ ] Docker 네트워크 생성 확인 (`carelink-network`)
- [ ] 서비스 간 통신 테스트
- [ ] Redis Pub/Sub 연결 테스트

### 이벤트 버스
- [ ] 이벤트 채널 이름 통일 확인:
  - `location.received`
  - `geofence.exit`
  - `ai.prediction`
  - `emergency.triggered`
- [ ] 이벤트 발행/구독 테스트

## 🧪 테스트

### 단위 테스트
- [ ] AI Service 단위 테스트 실행
- [ ] Geo-fencing Service 단위 테스트 실행
- [ ] Emergency Service 단위 테스트 실행

### 통합 테스트
- [ ] 이벤트 흐름 테스트:
  1. `location.received` 이벤트 발행
  2. Geo-fencing Service 이탈 감지 확인
  3. AI Service 예측 결과 확인
  4. Emergency Service 자동 신고 확인

### 헬스 체크
- [ ] AI Service 헬스 체크 (`http://localhost:3001/health`)
- [ ] Geo-fencing Service 헬스 체크 (`http://localhost:3002/api/v1/health`)
- [ ] Emergency Service 헬스 체크 (`http://localhost:3003/api/v1/health`)

## 💻 로컬 개발 (Docker 없이)

### Python 가상환경 설정
- [ ] Python 3.10 이상 설치 확인
- [ ] AI Service 가상환경 생성 (CareLink)
- [ ] 의존성 설치 (`pip install -r requirements.txt`)

**설정 방법:**
```powershell
# 자동 설정 스크립트
cd carelink
powershell -ExecutionPolicy Bypass -File scripts/setup-python-venv.ps1

# 또는 수동 설정
cd carelink-ai-service
python -m venv CareLink
.\CareLink\Scripts\Activate.ps1
pip install -r requirements.txt
```

### Node.js 서비스 설정
- [ ] Geo-fencing Service 의존성 설치 (`npm install`)
- [ ] Emergency Service 의존성 설치 (`npm install`)

### 로컬 실행
- [ ] Redis 시작 (Docker 또는 로컬)
- [ ] AI Service 실행
- [ ] Geo-fencing Service 실행
- [ ] Emergency Service 실행

**실행 방법:**
```powershell
# 통합 실행 스크립트
cd carelink
powershell -ExecutionPolicy Bypass -File scripts/start-local.ps1

# 또는 개별 실행
# AI Service
cd carelink-ai-service
.\CareLink\Scripts\Activate.ps1
uvicorn app.main:app --reload --host 0.0.0.0 --port 3001

# Geo-fencing Service
cd carelink-geofencing-service
npm run dev

# Emergency Service
cd carelink-emergency-service
npm run dev
```

**참고:**
- [로컬 개발 환경 가이드](./LOCAL_DEVELOPMENT_GUIDE.md)

## 🚀 배포

### 로컬 개발 환경 (Docker 없이)
- [ ] Python 가상환경 생성 및 활성화 (`CareLink`)
- [ ] AI Service 의존성 설치 (`pip install -r requirements.txt`)
- [ ] Node.js 서비스 의존성 설치 (`npm install`)
- [ ] Redis 시작 (Docker 또는 로컬 설치)
- [ ] 각 서비스 개별 실행
- [ ] `scripts/start-local.ps1` 실행 (준비 확인)

**참고:** [로컬 개발 환경 가이드](./LOCAL_DEVELOPMENT_GUIDE.md)

### Docker 환경
- [ ] `scripts/start-all.sh` (또는 `start-all.bat`) 실행
- [ ] 모든 서비스 정상 시작 확인
- [ ] `scripts/health-check.sh` (또는 `health-check.bat`) 실행
- [ ] 로그 확인 (`docker-compose logs -f`)

### Docker 환경
- [ ] Docker 이미지 빌드 테스트
- [ ] Docker Compose로 모든 서비스 시작
- [ ] 서비스 간 통신 확인
- [ ] 이벤트 흐름 확인

## 📊 모니터링

### 로그 확인
- [ ] 각 서비스 로그 확인 방법 숙지
- [ ] 로그 레벨 설정 확인
- [ ] 에러 로그 모니터링

### 성능 모니터링
- [ ] 서비스 응답 시간 확인
- [ ] Redis 메모리 사용량 확인
- [ ] 데이터베이스 연결 풀 확인

## 🔒 보안

### 환경 변수 보안
- [ ] 민감한 정보가 `.env` 파일에 포함되어 있는지 확인
- [ ] `.env` 파일이 `.gitignore`에 포함되어 있는지 확인
- [ ] 프로덕션 환경 변수 관리 방법 확인

### 네트워크 보안
- [ ] 불필요한 포트 노출 확인
- [ ] 내부 네트워크 통신 확인
- [ ] 외부 API 호출 보안 확인

## 📝 문서화

### API 문서
- [ ] 각 서비스 API 문서 확인
- [ ] 통합 API 문서 작성 (선택사항)

### 운영 문서
- [ ] 배포 절차 문서화
- [ ] 트러블슈팅 가이드 작성
- [ ] 백업 및 복구 절차 문서화

## ✅ 최종 확인

### 전체 시스템 테스트
- [ ] 위치 데이터 수신 → Geo-fencing 이탈 감지 → AI 예측 → 긴급 신고 전체 플로우 테스트
- [ ] 각 서비스 재시작 테스트
- [ ] Redis 재시작 시 복구 테스트
- [ ] 데이터베이스 연결 끊김 시 복구 테스트

### 성능 테스트
- [ ] 동시 요청 처리 테스트
- [ ] 이벤트 처리 지연 시간 확인
- [ ] 메모리 사용량 확인

## 🆘 문제 해결

### 일반적인 문제
- [ ] 포트 충돌 확인
- [ ] 환경 변수 누락 확인
- [ ] Redis 연결 실패 확인
- [ ] 데이터베이스 연결 실패 확인

### 로그 확인 명령어
```bash
# 모든 서비스 로그
docker-compose logs -f

# 특정 서비스 로그
docker-compose logs -f ai-service
docker-compose logs -f geofencing-service
docker-compose logs -f emergency-service

# Redis 로그
docker-compose logs -f redis
```

## 📚 참고 문서

- [통합 운영 가이드](./doc/design/MICROSERVICES_INTEGRATION_GUIDE.md)
- [AI Service README](./carelink-ai-service/README.md)
- [Geo-fencing Service README](./carelink-geofencing-service/README.md)
- [Emergency Service README](./carelink-emergency-service/README.md)

