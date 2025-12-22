# CORS 설정 가이드

## 현재 상태

### ✅ 완료된 조치

1. **FastAPI 서버 CORS 설정 완료**
   - `carelink-ai-service/app/main.py`에 CORS 미들웨어가 이미 설정되어 있습니다.
   - 개발 환경에서는 `http://localhost:3000`을 자동으로 허용합니다.

2. **클라이언트 기본 URL 수정**
   - `carelink-client.ts`의 기본 URL을 `http://localhost:8000`에서 `http://localhost:3001`로 변경했습니다.
   - `ml-training/train/page.tsx`의 기본 URL도 동일하게 수정했습니다.

3. **CORS 설정 개선**
   - 환경 변수를 통한 Origin 관리 지원
   - `allow_credentials`와 와일드카드(`*`) 호환성 문제 해결
   - 개발/프로덕션 환경별 자동 설정

## 환경 변수 설정

### 개발 환경 (기본값)

기본적으로 개발 환경에서는 모든 Origin을 허용합니다:

```bash
# .env 파일 (선택사항)
CORS_ORIGINS=*
DEBUG=true
```

### 프로덕션 환경

프로덕션에서는 특정 도메인만 허용하도록 설정하세요:

```bash
# .env 파일
CORS_ORIGINS=http://localhost:3000,https://yourdomain.com
DEBUG=false
```

## 테스트 방법

### 1. 서버 실행 확인

```bash
# AI Service 실행
cd carelink/carelink-ai-service
uvicorn app.main:app --reload --host 0.0.0.0 --port 3001

# 프론트엔드 실행
cd carelink
npm run dev
```

### 2. 브라우저 개발자 도구에서 확인

1. 브라우저 개발자 도구 열기 (F12)
2. Network 탭으로 이동
3. `/ml-training/train` 페이지에서 학습 시작 버튼 클릭
4. 다음을 확인:
   - OPTIONS 요청이 200으로 응답하는지
   - 실제 요청에 CORS 헤더가 포함되어 있는지
   - `Access-Control-Allow-Origin` 헤더가 있는지

### 3. API 직접 테스트

```bash
# 헬스 체크
curl -X GET http://localhost:3001/health \
  -H "Origin: http://localhost:3000" \
  -v

# CORS 헤더 확인
curl -X OPTIONS http://localhost:3001/api/v1/train \
  -H "Origin: http://localhost:3000" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: Content-Type" \
  -v
```

## 문제 해결

### CORS 오류가 계속 발생하는 경우

1. **서버가 실행 중인지 확인**
   ```bash
   curl http://localhost:3001/health
   ```

2. **포트 번호 확인**
   - AI Service: `3001`
   - 프론트엔드: `3000`
   - 클라이언트 코드의 기본 URL이 올바른지 확인

3. **환경 변수 확인**
   ```bash
   # .env 파일 확인
   cat carelink/carelink-ai-service/.env
   ```

4. **브라우저 캐시 클리어**
   - 브라우저 캐시를 지우고 다시 시도

### `allow_credentials` 관련 오류

현재 설정에서는:
- `CORS_ORIGINS=*`인 경우: `allow_credentials=False` (브라우저 보안 정책)
- 특정 Origin을 지정한 경우: `allow_credentials=True`

프로덕션 환경에서는 반드시 특정 Origin을 지정하세요.

## 참고 사항

### 보안 고려사항

1. **프로덕션 환경**
   - `CORS_ORIGINS`에 와일드카드(`*`) 사용 금지
   - 허용할 도메인을 명시적으로 지정
   - HTTPS 사용 권장

2. **개발 환경**
   - 로컬 개발 시에는 `*` 사용 가능
   - `DEBUG=true`로 설정하면 자동으로 localhost 허용

### FastAPI CORS 미들웨어 동작

- **OPTIONS 요청 (Preflight)**: 자동으로 처리
- **실제 요청**: CORS 헤더 자동 추가
- **에러 응답**: CORS 헤더 포함하여 반환

## 추가 리소스

- [FastAPI CORS 문서](https://fastapi.tiangolo.com/tutorial/cors/)
- [MDN CORS 가이드](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS)

