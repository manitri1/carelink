# CareLink AI Learner

치매 환자의 GPS 위치 데이터를 시뮬레이션하고, AI 기반 위험도 분석을 수행하는 독립형 시스템입니다.

## 📋 목차

- [주요 기능](#주요-기능)
- [시스템 요구사항](#시스템-요구사항)
- [빠른 시작](#빠른-시작)
- [프로젝트 구조](#프로젝트-구조)
- [설정](#설정)
- [API 문서](#api-문서)
- [테스트](#테스트)
- [문서](#문서)

## 🚀 주요 기능

- **GPS 데이터 생성**: 정상/비정상/배회 패턴의 합성 GPS 데이터 생성
- **실시간 시뮬레이션**: 실시간 위치 추적 시뮬레이션
- **AI 모델 학습**: LSTM 및 Isolation Forest 모델 학습
- **AI 모델 평가**: 모델 성능 평가 및 비교
- **페르소나 관리**: 환자 특성을 반영한 페르소나 기반 데이터 생성
- **데이터셋 관리**: 훈련용 데이터셋 생성 및 관리

## 💻 시스템 요구사항

- **Python**: 3.8 이상 (권장: Python 3.10+)
- **Node.js**: 18 이상 (프론트엔드용)
- **최소 4GB RAM** (8GB 권장)

## 🏃 빠른 시작

### 백엔드 서버 실행

```bash
# 1. 가상 환경 생성 및 활성화
python -m venv venv
# Windows:
.\venv\Scripts\activate
# Linux/Mac:
# source venv/bin/activate

# 2. 의존성 설치
pip install -r requirements.txt

# 3. 환경 변수 설정 (선택사항)
# .env 파일 생성 또는 환경 변수 설정

# 4. 서버 실행
python -m uvicorn carelink_core.main:app --host 0.0.0.0 --port 4001 --reload
```

서버가 실행되면:
- API 문서: http://localhost:4001/docs
- 헬스 체크: http://localhost:4001/health

### 프론트엔드 실행 (선택사항)

```bash
cd src/web_app
npm install
npm run dev
```

프론트엔드는 http://localhost:4000 에서 실행됩니다.

## 📁 프로젝트 구조

```
carelink-ai-learner/
├── carelink_core/          # FastAPI 백엔드 코어
│   ├── api/               # API 엔드포인트
│   ├── services/          # 비즈니스 로직
│   ├── models/           # AI 모델 정의
│   ├── database/         # 데이터베이스 클라이언트
│   ├── utils/            # 유틸리티 함수
│   └── config.py         # 설정 관리
├── models/               # AI 모델 파일 및 데이터셋
├── src/
│   └── web_app/          # Next.js 프론트엔드
├── tests/                # 테스트 코드
├── docs/                 # 문서
├── data/                 # 샘플 데이터
└── requirements.txt      # Python 의존성
```

## ⚙️ 설정

### 환경 변수

`.env` 파일을 생성하거나 환경 변수를 설정합니다:

```env
# 애플리케이션 설정
APP_NAME=CareLink AI Service
APP_VERSION=1.0.0
DEBUG=True

# 서버 설정
HOST=0.0.0.0
PORT=4001

# 데이터베이스 (선택사항)
DATABASE_URL=postgresql://user:password@localhost:5432/carelink
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_key

# Redis (선택사항)
REDIS_URL=redis://localhost:6379
REDIS_DB=0

# AI 모델 경로
MODEL_PATH=./models

# CORS 설정
CORS_ORIGINS=http://localhost:4000,http://127.0.0.1:4000
```

자세한 설정은 [설정 가이드](docs/core_service_guide.md)를 참조하세요.

## 📚 API 문서

서버 실행 후 다음 URL에서 API 문서를 확인할 수 있습니다:

- **Swagger UI**: http://localhost:4001/docs
- **ReDoc**: http://localhost:4001/redoc

## 🧪 테스트

```bash
# 모든 테스트 실행
pytest

# 커버리지 포함 테스트
pytest --cov=carelink_core --cov-report=html

# 특정 테스트 파일 실행
pytest tests/test_prediction_service.py
```

## 📖 문서

자세한 문서는 `docs/` 디렉토리를 참조하세요:

- [빠른 시작 가이드](docs/quick_start_guide.md)
- [Core 서비스 가이드](docs/core_service_guide.md)
- [데이터셋 학습 평가 워크플로우](docs/dataset_training_evaluation_workflow.md)
- [마이크로서비스 아키텍처 설계](docs/microservices-architecture-design.md)

## 🔧 개발

### 코드 스타일

- Python: PEP 8 준수
- TypeScript: ESLint 설정 준수

### 의존성 관리

```bash
# Python 패키지 업데이트
pip install -r requirements.txt --upgrade

# 새 패키지 추가 후 requirements.txt 업데이트
pip freeze > requirements.txt
```

## 📝 라이선스

이 프로젝트는 내부 사용을 위한 것입니다.

## 🤝 기여

이슈 및 개선 사항은 이슈 트래커를 통해 제출해주세요.

