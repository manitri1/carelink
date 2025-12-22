# CareLink 마이크로서비스 통합 요약

## 📌 개요

세 개의 CareLink 마이크로서비스를 통합 운영하기 위해 필요한 변경 작업들이 완료되었습니다.

## ✅ 완료된 작업

### 1. Docker 설정
- ✅ `docker-compose.yml` 생성 (루트 디렉토리)
- ✅ `carelink-geofencing-service/Dockerfile` 생성
- ✅ `carelink-emergency-service/Dockerfile` 생성
- ✅ Next.js 설정 파일에 `output: 'standalone'` 추가

### 2. 환경 변수 템플릿
- ✅ `.env.shared.example` 생성 (공통 환경 변수 템플릿)
- ✅ 각 서비스별 `.env.example` 파일 참고용 안내

### 3. 배포 스크립트
- ✅ `scripts/start-all.sh` / `start-all.bat` (서비스 시작)
- ✅ `scripts/stop-all.sh` / `stop-all.bat` (서비스 중지)
- ✅ `scripts/health-check.sh` / `health-check.bat` (헬스 체크)

### 4. 문서
- ✅ `doc/design/MICROSERVICES_INTEGRATION_GUIDE.md` (상세 가이드)
- ✅ `INTEGRATION_CHECKLIST.md` (체크리스트)

## 🚀 빠른 시작

### 1단계: 환경 변수 설정

```bash
# 공통 환경 변수 파일 생성
cp .env.shared.example .env.shared
# .env.shared 파일을 편집하여 실제 값 입력

# 각 서비스별 환경 변수 파일 생성
cp carelink-ai-service/.env.example carelink-ai-service/.env
cp carelink-geofencing-service/.env.local.example carelink-geofencing-service/.env.local
cp carelink-emergency-service/.env.local.example carelink-emergency-service/.env.local
# 각 파일을 편집하여 실제 값 입력
```

### 2단계: 서비스 시작

**Linux/Mac:**
```bash
chmod +x scripts/*.sh
./scripts/start-all.sh
```

**Windows:**
```cmd
scripts\start-all.bat
```

### 3단계: 헬스 체크

**Linux/Mac:**
```bash
./scripts/health-check.sh
```

**Windows:**
```cmd
scripts\health-check.bat
```

## 📊 서비스 구성

| 서비스 | 포트 | 기술 스택 | 주요 기능 |
|--------|------|-----------|-----------|
| AI Service | 8000 | Python/FastAPI | AI 배회 패턴 분석 |
| Geo-fencing Service | 3001 | Next.js/TypeScript | Geo-fence 경보 |
| Emergency Service | 3002 | Next.js/TypeScript | 긴급 신고 관리 |
| Redis | 6379 | Redis | 이벤트 버스 |

## 🔄 이벤트 흐름

```
location.received
    ├─→ Geo-fencing Service → geofence.exit
    └─→ AI Service → ai.prediction
            ↓
    Emergency Service
            ↓
    emergency.triggered
```

## 📝 주요 변경 사항

### Docker 환경
- 모든 서비스가 Docker Compose로 통합 관리
- 공통 네트워크(`carelink-network`) 사용
- Redis를 이벤트 버스로 사용

### 환경 변수
- 공통 환경 변수는 `.env.shared`에서 관리
- 각 서비스는 자체 `.env` 파일 사용
- Docker 환경에서는 `redis://redis:6379` 사용

### Next.js 서비스
- `output: 'standalone'` 모드로 Docker 최적화
- 멀티 스테이지 빌드로 이미지 크기 최소화

## 🔧 추가 설정 필요 사항

### 필수
1. **환경 변수 설정**: `.env.shared` 및 각 서비스의 `.env` 파일 생성
2. **Supabase 설정**: 데이터베이스 URL 및 키 설정
3. **Redis 실행**: 로컬 또는 Docker로 Redis 실행

### 선택사항
1. **API 게이트웨이**: Nginx 등을 통한 통합 엔드포인트
2. **모니터링**: Prometheus, Grafana 등
3. **로깅**: ELK Stack 또는 CloudWatch

## 📚 상세 문서

- [통합 운영 가이드](./doc/design/MICROSERVICES_INTEGRATION_GUIDE.md) - 상세한 설정 및 운영 방법
- [통합 체크리스트](./INTEGRATION_CHECKLIST.md) - 단계별 체크리스트

## ⚠️ 주의사항

1. **환경 변수 보안**: `.env` 파일은 절대 Git에 커밋하지 마세요
2. **포트 충돌**: 각 서비스의 포트가 다른 서비스와 충돌하지 않는지 확인하세요
3. **Redis 연결**: Docker 환경에서는 `redis://redis:6379`를 사용하세요
4. **데이터베이스**: Supabase를 사용하는 경우 PostgreSQL 컨테이너는 필요 없습니다

## 🆘 문제 해결

### 서비스가 시작되지 않는 경우
```bash
# 로그 확인
docker-compose logs -f [service-name]

# 환경 변수 확인
docker-compose config
```

### Redis 연결 실패
- Redis 서버가 실행 중인지 확인
- 환경 변수의 `REDIS_URL`이 올바른지 확인
- Docker 환경에서는 `redis://redis:6379` 사용

### 포트 충돌
- 각 서비스의 포트가 사용 중인지 확인
- `docker-compose.yml`에서 포트 변경 가능

## 📞 지원

문제가 발생하면 다음을 확인하세요:
1. [통합 운영 가이드](./doc/design/MICROSERVICES_INTEGRATION_GUIDE.md)
2. 각 서비스의 README 파일
3. Docker Compose 로그

