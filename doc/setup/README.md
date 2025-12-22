# 설정 가이드 (Setup Guides)

이 폴더에는 개발 환경 설정 및 외부 서비스 연동 가이드가 포함되어 있습니다.

## 📋 문서 목록

### 개발 환경 설정
- **ANACONDA_ENVIRONMENT_GUIDE.md** - Anaconda 가상 환경 설정 가이드
  - Python 환경 설정
  - Conda 환경 생성 및 관리
  - AI 서비스 및 Geo-fencing 서비스 환경 설정

### 외부 서비스 연동
- **SMARTTHINGS_INTEGRATION_GUIDE.md** - SmartThings Find API 연동 가이드
  - OAuth 2.0 인증
  - API 클라이언트 구현
  - 백그라운드 동기화
- **ENV_LOCAL_SMARTTHINGS_SETUP.md** - SmartThings 환경 변수 설정 가이드
  - Samsung Developers 계정 생성
  - OAuth 클라이언트 생성
  - .env.local 파일 설정
  - 설정 검증 및 문제 해결
- **SCHEMA_APP_REGISTRATION_GUIDE.md** - SmartThings Schema App 등록 가이드 (새로 추가)
  - Schema App Details 폼 작성 가이드
  - 각 입력 항목 설명 및 예시 값
  - CareLink 프로젝트용 설정 예시

### 기기 연동
- **ss_smarttag.md** - 스마트 태그 기기 등록 및 연동 가이드

### 위치 서비스 설정
- **LOCATION_SERVICE_CONFIG.md** - 위치 서비스 추상화 시스템 설정 가이드
  - Smart Tag2 및 Traccar 지원
  - 환경 변수 설정
  - API 엔드포인트 사용법
  - 서비스 전환 방법

---

## 📁 파일 이동 명령어

```powershell
# PowerShell에서 실행
cd E:\work\Projects\CareLink\carelink\doc

# 설정 문서 이동
Move-Item -Path "ANACONDA_ENVIRONMENT_GUIDE.md" -Destination "setup\"
Move-Item -Path "SMARTTHINGS_INTEGRATION_GUIDE.md" -Destination "setup\"
Move-Item -Path "ss_smarttag.md" -Destination "setup\"
```

