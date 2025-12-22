# 다음 단계 가이드

## ✅ 완료된 작업

1. **필수 도구 설치** ✅
   - Docker Desktop 설치 및 실행 확인
   - Docker Compose 설치 확인
   - Git 설치 확인

2. **환경 변수 설정** ✅
   - `.env.shared` 파일 생성
   - 각 서비스별 `.env` 파일 생성

3. **Redis 설정 준비** ✅
   - Redis 확인 스크립트 생성
   - Redis 설정 가이드 작성

## 📝 다음 단계

### 1. 환경 변수 값 수정 (필수)

각 환경 변수 파일을 편집하여 실제 값으로 수정하세요:

#### `.env.shared` 및 각 서비스의 `.env` 파일에서 수정:

```env
# Supabase 설정 (필수)
SUPABASE_URL=https://your-project.supabase.co  # 실제 Supabase URL로 변경
SUPABASE_KEY=your-supabase-anon-key            # 실제 Supabase Key로 변경

# Redis 설정 (필요 시)
REDIS_URL=redis://localhost:6379               # 로컬 개발
# 또는
REDIS_URL=redis://redis:6379                  # Docker 환경
```

**Supabase 키 찾기:**
- [Supabase 키 찾기 가이드](./SUPABASE_KEYS_GUIDE.md) 참조

### 2. Redis 시작

```powershell
cd carelink
docker-compose up -d redis
```

**Redis 확인:**
```powershell
powershell -ExecutionPolicy Bypass -File scripts/check-redis.ps1
```

**참고:** [Redis 설정 가이드](./REDIS_SETUP_GUIDE.md)

### 3. 데이터베이스 마이그레이션 (필수)

Supabase 프로젝트에서 데이터베이스 마이그레이션을 실행하세요:

1. Supabase 대시보드 → SQL Editor 열기
2. `supabase/migrations/` 폴더의 마이그레이션 파일 실행
3. 필요한 테이블 생성 확인:
   - `geo_fences` (Geo-fencing Service)
   - `geofence_alerts` (Geo-fencing Service)
   - `emergency_reports` (Emergency Service)

### 4. 서비스 시작

모든 설정이 완료되면:

```powershell
cd carelink
scripts\start-all.bat
```

또는 개별 서비스 시작:

```powershell
# Redis만 시작
docker-compose up -d redis

# 모든 서비스 시작
docker-compose up -d
```

### 5. 헬스 체크

```powershell
cd carelink
scripts\health-check.bat
```

모든 서비스가 정상적으로 응답하는지 확인하세요.

## 🔍 확인 사항

### 환경 변수 확인
- [ ] `.env.shared`에 Supabase URL/Key 설정
- [ ] 각 서비스의 `.env` 파일에 Supabase URL/Key 설정
- [ ] `REDIS_URL`이 올바르게 설정되었는지 확인

### Redis 확인
- [ ] Redis 서버 실행 중
- [ ] Redis 연결 테스트 성공

### 데이터베이스 확인
- [ ] Supabase 프로젝트 생성 완료
- [ ] 필요한 테이블 마이그레이션 완료

### 서비스 확인
- [ ] 모든 서비스 헬스 체크 통과
- [ ] 서비스 간 통신 확인

## 📚 참고 문서

- [통합 체크리스트](./INTEGRATION_CHECKLIST.md) - 전체 체크리스트
- [환경 변수 설정 가이드](./ENV_SETUP_GUIDE.md) - 환경 변수 상세 가이드
- [Redis 설정 가이드](./REDIS_SETUP_GUIDE.md) - Redis 설정 방법
- [통합 운영 가이드](./doc/design/MICROSERVICES_INTEGRATION_GUIDE.md) - 상세 통합 가이드

## 🆘 문제 해결

### Docker 데몬 연결 실패
- Docker Desktop이 실행 중인지 확인
- Docker Desktop 재시작

### Redis 연결 실패
- Redis 서버가 실행 중인지 확인
- 환경 변수의 `REDIS_URL` 확인
- 포트 6379가 사용 가능한지 확인

### Supabase 연결 실패
- Supabase 프로젝트가 활성화되어 있는지 확인
- `SUPABASE_URL`과 `SUPABASE_KEY`가 올바른지 확인
- Supabase 대시보드에서 프로젝트 상태 확인

## 🎯 빠른 시작 요약

```powershell
# 1. 환경 변수 수정 (각 파일 편집)
# .env.shared
# carelink-ai-service/.env
# carelink-geofencing-service/.env.local
# carelink-emergency-service/.env.local

# 2. Redis 시작
cd carelink
docker-compose up -d redis

# 3. 전체 서비스 시작
scripts\start-all.bat

# 4. 헬스 체크
scripts\health-check.bat
```

