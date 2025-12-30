# CareLink Microservices

CareLink 플랫폼의 마이크로서비스 모음입니다. 세 개의 독립적인 서비스로 구성되어 있으며, 각 서비스는 특정 기능을 담당합니다.

## 명명 규칙

### 데이터셋 및 모델 명명 규칙

CareLink 플랫폼에서는 일관된 명명 규칙을 사용합니다:

- **데이터셋**: `{페르소나 이름} 데이터셋 v1`
  - 예: "경증 치매 - 활동적 데이터셋 v1"
  - 예: "중등도 치매 - 배회 데이터셋 v1"
  - 예: "중증 치매 - 거동 불편 데이터셋 v1"

- **초기 학습 모델**: `학습 모델 {페르소나 이름} 데이터셋 v1`
  - 예: "학습 모델 경증 치매 - 활동적 데이터셋 v1"

- **하이퍼파라미터 조정 모델**: `학습 모델 조정 {페르소나 이름} 데이터셋 v1`
  - 예: "학습 모델 조정 경증 치매 - 활동적 데이터셋 v1"

### 관리 페르소나 (3개)

- `mild-active`: 경증 치매 - 활동적
- `moderate-wandering`: 중등도 치매 - 배회
- `severe-sedentary`: 중증 치매 - 거동 불편

## 서비스 구성

### 1. AI Service (ai-service)
- **기술 스택**: Python 3.10+, FastAPI
- **포트**: 3001
- **기능**: 치매 환자의 위치 데이터를 분석하여 비정상적인 배회 패턴을 감지하고 실종 위험을 예측
- **주요 기능**:
  - LSTM/GRU 기반 시계열 분석
  - Isolation Forest 기반 이상 탐지
  - 실시간 위험 점수 계산
  - 모델 학습 및 평가

### 2. Geo-fencing Service (geofencing-service)
- **기술 스택**: Next.js 14+, TypeScript
- **포트**: 3002
- **기능**: 환자의 안전 구역(Geo-fence)을 설정하고, 경계 이탈 시 경보 전송
- **주요 기능**:
  - Geo-fence 설정 및 관리 (Circle/Polygon)
  - 실시간 이탈 감지
  - 경보 알림 전송
  - 경보 로그 관리

### 3. Emergency Service (emergency-service)
- **기술 스택**: Next.js 14+, TypeScript
- **포트**: 3003
- **기능**: 긴급 상황 감지 및 관제센터 신고
- **주요 기능**:
  - 긴급 신고 생성 및 관리
  - 관제센터 API 연동
  - 자동 신고 트리거 (Geo-fence 이탈, AI 위험 점수)
  - 신고 상태 추적

## 빠른 시작

### 사전 요구사항

- **Node.js 18+**: Next.js 서비스 실행용
- **Python 3.10+**: AI 서비스 실행용
- **Redis**: 이벤트 버스용 (로컬 또는 Docker)

### 1. 환경 변수 설정

```powershell
# 환경 변수 자동 설정 스크립트 실행
.\scripts\setup-env.ps1
```

또는 수동으로 `.env.shared` 파일을 생성하고 각 서비스의 환경 변수 파일을 설정하세요.

### 2. 로컬 실행

```powershell
# 모든 서비스 시작
.\scripts\start-local.ps1

# 서비스 종료
.\scripts\stop-local.ps1

# 헬스 체크
.\scripts\health-check-local.ps1
```

### 3. Docker 실행

```powershell
# 모든 서비스 Docker로 실행
docker-compose up -d

# 서비스 종료
docker-compose down
```

## 프로젝트 구조

```
carelink-microservices/
├── services/
│   ├── ai-service/              # AI 서비스
│   ├── geofencing-service/      # Geo-fencing 서비스
│   └── emergency-service/       # Emergency 서비스
├── scripts/                     # 공통 스크립트
├── docs/                        # 공통 문서
├── docker-compose.yml           # Docker 통합 실행
└── README.md                    # 이 파일
```

## 개발 가이드

각 서비스의 상세한 개발 가이드는 해당 서비스의 README.md를 참조하세요:

- [AI Service README](services/ai-service/README.md)
- [Geo-fencing Service README](services/geofencing-service/README.md)
- [Emergency Service README](services/emergency-service/README.md)

## 이벤트 기반 통신

모든 서비스는 Redis Pub/Sub을 통해 이벤트 기반으로 통신합니다:

- `location.received`: 위치 데이터 수신 이벤트
- `ai.prediction`: AI 위험 점수 예측 이벤트
- `geofence.exit`: Geo-fence 이탈 이벤트
- `emergency.triggered`: 긴급 상황 발생 이벤트

## 라이선스

이 프로젝트는 CareLink 플랫폼의 일부입니다.

