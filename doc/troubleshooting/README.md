# 트러블슈팅 가이드 (Troubleshooting Guides)

이 폴더에는 문제 해결 및 오류 처리 가이드가 포함되어 있습니다.

## 📋 문서 목록

### 환경 설정 문제
- **CONDA_PATH_FIX.md** - Conda 명령어 실행 안 되는 문제 해결
  - PATH 환경 변수 추가
  - Conda 초기화 스크립트 실행
  - Anaconda Prompt 사용

### Redis 설치 및 문제 해결
- **CHOCOLATEY_REDIS_INSTALL.md** - Chocolatey로 Redis 설치 가이드
- **MANUAL_REDIS_INSTALL.md** - Redis 수동 설치 가이드 (4가지 방법)
  - Memurai (Windows 네이티브)
  - WSL2
  - Docker
  - GitHub 포트

### 서비스 실행 문제
- **UVICORN_ERROR_GUIDE.md** - Uvicorn 실행 오류 해결 가이드

---

## 📁 파일 이동 명령어

```powershell
# PowerShell에서 실행
cd E:\work\Projects\CareLink\carelink\doc

# 트러블슈팅 문서 이동
Move-Item -Path "CONDA_PATH_FIX.md" -Destination "troubleshooting\"
Move-Item -Path "CHOCOLATEY_REDIS_INSTALL.md" -Destination "troubleshooting\"
Move-Item -Path "MANUAL_REDIS_INSTALL.md" -Destination "troubleshooting\"
Move-Item -Path "UVICORN_ERROR_GUIDE.md" -Destination "troubleshooting\"
```

