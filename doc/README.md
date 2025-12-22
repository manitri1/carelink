# CareLink 프로젝트 문서

이 디렉토리는 CareLink 프로젝트의 모든 문서를 용도별로 분류하여 관리합니다.

## 📁 폴더 구조

```
doc/
├── design/              # 설계 문서
│   ├── AI_WANDERING_PATTERN_DESIGN.md
│   ├── GEOFENCING_ALERT_DESIGN.md
│   ├── SYSTEM_INTEGRATION_DESIGN.md
│   ├── MICROSERVICES_ARCHITECTURE_PLAN.md
│   ├── design.md
│   ├── ia.md
│   ├── prd.md
│   ├── FRS.md
│   ├── RD_plan.md
│   ├── ssd.md
│   └── usecase.md
│
├── setup/               # 설정 가이드
│   ├── ANACONDA_ENVIRONMENT_GUIDE.md
│   ├── SMARTTHINGS_INTEGRATION_GUIDE.md
│   ├── LOCATION_SERVICE_CONFIG.md  # 위치 서비스 설정 (Smart Tag2, Traccar, Simulator)
│   └── ss_smarttag.md
│
├── DATABASE_OVERVIEW.md # 데이터베이스 개요
├── DESIGN_SYSTEM.md     # 디자인 시스템 가이드
├── USABILITY_IMPROVEMENTS.md # 사용성 개선 포인트
│
├── troubleshooting/     # 트러블슈팅 가이드
│   ├── CONDA_PATH_FIX.md
│   ├── CHOCOLATEY_REDIS_INSTALL.md
│   ├── MANUAL_REDIS_INSTALL.md
│   └── UVICORN_ERROR_GUIDE.md
│
├── testing/             # 테스트 문서
│   ├── usecase_test1.md
│   ├── usecase_test2.md
│   └── smarttag/        # Smart Tag 테스트 문서
│       ├── README.md
│       ├── test-plan.md
│       ├── test-plan-slides.md
│       ├── location-accuracy.md
│       ├── simulation-data.md
│       └── location-detection.md
│
└── status/              # 구현 현황 및 상태
    ├── task.md
    ├── DEVICE_INTEGRATION_STATUS.md
    └── SMARTTHINGS_IMPLEMENTATION_SUMMARY.md
```

---

## 📋 문서 분류 기준

### 설계 (design/)
시스템 아키텍처, 기능 설계, UI/UX 설계, 요구사항 명세서 등

### 설정 (setup/)
개발 환경 설정, 외부 서비스 연동, 기기 등록 가이드 등

### 데이터베이스
- **데이터베이스 개요**: `DATABASE_OVERVIEW.md` - Supabase 데이터베이스 스키마, 테이블 구조, 데이터 소스, 관계도 등

### 트러블슈팅 (troubleshooting/)
문제 해결 가이드, 오류 처리, 설치 문제 해결 등

### 테스트 (testing/)
테스트 시나리오, 테스트 케이스, 테스트 가이드 등
- **Smart Tag 테스트**: `testing/smarttag/` - Smart Tag 2 관련 테스트 및 문제 해결 문서

### 상태 (status/)
프로젝트 진행 현황, 구현 상태, 작업 계획서 등

---

## 🚀 파일 이동 스크립트

모든 문서를 한 번에 이동하려면 다음 PowerShell 스크립트를 실행하세요:

```powershell
# PowerShell에서 실행
cd E:\work\Projects\CareLink\carelink\doc

# 폴더 생성 (이미 생성되어 있으면 무시됨)
New-Item -ItemType Directory -Force -Path "design", "setup", "troubleshooting", "testing", "status"

# 설계 문서 이동
@(
    "AI_WANDERING_PATTERN_DESIGN.md",
    "GEOFENCING_ALERT_DESIGN.md",
    "SYSTEM_INTEGRATION_DESIGN.md",
    "MICROSERVICES_ARCHITECTURE_PLAN.md",
    "design.md",
    "ia.md",
    "prd.md",
    "FRS.md",
    "RD_plan.md",
    "ssd.md",
    "usecase.md"
) | ForEach-Object {
    if (Test-Path $_) {
        Move-Item -Path $_ -Destination "design\" -Force
        Write-Host "이동 완료: $_ -> design/"
    }
}

# 설정 문서 이동
@(
    "ANACONDA_ENVIRONMENT_GUIDE.md",
    "SMARTTHINGS_INTEGRATION_GUIDE.md",
    "ss_smarttag.md"
) | ForEach-Object {
    if (Test-Path $_) {
        Move-Item -Path $_ -Destination "setup\" -Force
        Write-Host "이동 완료: $_ -> setup/"
    }
}

# 트러블슈팅 문서 이동
@(
    "CONDA_PATH_FIX.md",
    "CHOCOLATEY_REDIS_INSTALL.md",
    "MANUAL_REDIS_INSTALL.md",
    "UVICORN_ERROR_GUIDE.md"
) | ForEach-Object {
    if (Test-Path $_) {
        Move-Item -Path $_ -Destination "troubleshooting\" -Force
        Write-Host "이동 완료: $_ -> troubleshooting/"
    }
}

# 테스트 문서 이동
@(
    "usecase_test1.md",
    "usecase_test2.md"
) | ForEach-Object {
    if (Test-Path $_) {
        Move-Item -Path $_ -Destination "testing\" -Force
        Write-Host "이동 완료: $_ -> testing/"
    }
}

# 상태 문서 이동
@(
    "task.md",
    "DEVICE_INTEGRATION_STATUS.md",
    "SMARTTHINGS_IMPLEMENTATION_SUMMARY.md"
) | ForEach-Object {
    if (Test-Path $_) {
        Move-Item -Path $_ -Destination "status\" -Force
        Write-Host "이동 완료: $_ -> status/"
    }
}

Write-Host "`n모든 파일 이동이 완료되었습니다!"
```

---

## 📚 빠른 참조

### 설계 문서 찾기
- **AI 시스템 설계**: `design/AI_WANDERING_PATTERN_DESIGN.md`
- **Geo-fencing 설계**: `design/GEOFENCING_ALERT_DESIGN.md`
- **시스템 통합**: `design/SYSTEM_INTEGRATION_DESIGN.md`
- **UI/UX 가이드**: `design/design.md`

### 설정 가이드 찾기
- **Python 환경 설정**: `setup/ANACONDA_ENVIRONMENT_GUIDE.md`
- **SmartThings 연동**: `setup/SMARTTHINGS_INTEGRATION_GUIDE.md`
- **위치 서비스 설정**: `setup/LOCATION_SERVICE_CONFIG.md` - Smart Tag2, Traccar, Simulator 모드 설정
- **기기 등록**: `setup/ss_smarttag.md`
- **데이터베이스 개요**: `DATABASE_OVERVIEW.md` - Supabase 스키마, 테이블 구조, 데이터 소스
- **디자인 시스템**: `DESIGN_SYSTEM.md` - 버튼, 아이콘, 색상 시스템 가이드
- **사용성 개선**: `USABILITY_IMPROVEMENTS.md` - UX/UI 개선 포인트 및 권장사항

### 문제 해결
- **Conda 문제**: `troubleshooting/CONDA_PATH_FIX.md`
- **Redis 설치**: `troubleshooting/MANUAL_REDIS_INSTALL.md`
- **Uvicorn 오류**: `troubleshooting/UVICORN_ERROR_GUIDE.md`

### 테스트 문서
- **유즈케이스 테스트**: `testing/usecase_test1.md`, `testing/usecase_test2.md`
- **Smart Tag 테스트**: `testing/smarttag/` - 테스트 계획, 위치 정확도, 시뮬레이션 데이터, 위치 감지

### 프로젝트 현황
- **작업 계획**: `status/task.md`
- **기기 연동 현황**: `status/DEVICE_INTEGRATION_STATUS.md`

---

---

## 🆕 최근 업데이트 (2025년 1월)

### 주요 기능 추가
- **시뮬레이션 모드**: 실제 디바이스 없이도 앱의 모든 기능을 테스트할 수 있는 시뮬레이션 모드 추가 (기본값)
- **도움말 시스템**: FAQ, 문의하기, 가이드 페이지를 통한 종합적인 도움말 시스템 구축
- **접근성 개선**: WCAG 2.2 준수를 위한 접근성 개선 (ARIA 속성, 키보드 네비게이션, 스크린 리더 지원)
- **온보딩 튜토리얼**: 신규 사용자를 위한 인터랙티브 온보딩 투어 추가
- **디자인 시스템**: 일관된 버튼, 아이콘, 색상 시스템 구축
- **위치 서비스 다중 지원**: Smart Tag2, Traccar, Simulator 모드 지원

### 문서 업데이트
- `DATABASE_OVERVIEW.md`: 시뮬레이션 관련 필드 추가 (`location_service_provider`, `simulator_config`, `is_simulation`)
- `LOCATION_SERVICE_CONFIG.md`: 시뮬레이션 모드 설정 가이드 추가
- `DESIGN_SYSTEM.md`: 디자인 시스템 가이드라인 정립
- `USABILITY_IMPROVEMENTS.md`: 사용성 개선 포인트 및 우선순위 정리

---

**문서 버전:** 2.0  
**최종 업데이트:** 2025년 1월

