# 환경 변수 설정 요약

## ✅ 완료된 작업

환경 변수 설정을 위한 다음 파일들이 준비되었습니다:

1. **환경 변수 예제 파일** (참고용)
   - `.env.shared.example` - 공통 환경 변수 템플릿
   - `carelink-ai-service/.env.example` - AI Service 템플릿
   - `carelink-geofencing-service/.env.local.example` - Geo-fencing Service 템플릿
   - `carelink-emergency-service/.env.local.example` - Emergency Service 템플릿

2. **설정 스크립트**
   - `scripts/setup-env.ps1` - 자동 환경 변수 파일 생성 스크립트

3. **설정 가이드**
   - `ENV_SETUP_GUIDE.md` - 상세한 환경 변수 설정 가이드

## 📝 다음 단계

### 1. 환경 변수 파일 생성

**방법 1: 자동 생성 (권장)**
```powershell
cd carelink
powershell -ExecutionPolicy Bypass -File scripts/setup-env.ps1
```

**방법 2: 수동 생성**
예제 파일을 복사하여 생성:
```powershell
# 공통 환경 변수
Copy-Item .env.shared.example .env.shared

# AI Service
Copy-Item carelink-ai-service\.env.example carelink-ai-service\.env

# Geo-fencing Service
Copy-Item carelink-geofencing-service\.env.local.example carelink-geofencing-service\.env.local

# Emergency Service
Copy-Item carelink-emergency-service\.env.local.example carelink-emergency-service\.env.local
```

### 2. 환경 변수 값 입력

생성된 파일들을 편집하여 실제 값으로 수정:

#### 필수 설정 항목

1. **Supabase 설정** (`.env.shared` 또는 각 서비스의 `.env` 파일)
   ```
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_KEY=your-supabase-anon-key
   ```
   - Supabase 대시보드 → Settings → API에서 확인
   - [SUPABASE_KEYS_GUIDE.md](./SUPABASE_KEYS_GUIDE.md) 참조

2. **Redis 설정**
   ```
   # 로컬 개발
   REDIS_URL=redis://localhost:6379
   
   # Docker 환경
   REDIS_URL=redis://redis:6379
   ```

3. **관제센터 API** (Emergency Service용, 선택사항)
   ```
   CONTROL_CENTER_API_URL=https://api.control-center.example.com
   CONTROL_CENTER_API_KEY=your-control-center-api-key
   ```

### 3. 설정 확인

```powershell
# 파일 존재 확인
Test-Path .env.shared
Test-Path carelink-ai-service\.env
Test-Path carelink-geofencing-service\.env.local
Test-Path carelink-emergency-service\.env.local
```

모든 파일이 `True`를 반환하면 설정 완료입니다.

## 📚 참고 문서

- [환경 변수 설정 가이드](./ENV_SETUP_GUIDE.md) - 상세한 설정 방법
- [Supabase 키 찾기 가이드](./SUPABASE_KEYS_GUIDE.md) - Supabase 설정 방법
- [통합 체크리스트](./INTEGRATION_CHECKLIST.md) - 전체 체크리스트

## ⚠️ 주의사항

1. `.env` 파일은 Git에 커밋하지 마세요 (이미 `.gitignore`에 포함됨)
2. 민감한 정보(API 키, 비밀번호)는 안전하게 관리하세요
3. 환경별(개발/스테이징/프로덕션)로 다른 값을 사용하세요

