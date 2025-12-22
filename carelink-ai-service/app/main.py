"""
FastAPI 애플리케이션 진입점
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Dict
import structlog

from app.config import settings
from app.api.v1 import predict, models, train, datasets, evaluate
from app.services.event_subscriber import start_event_subscriber

logger = structlog.get_logger()


async def initialize_services():
    """서비스 초기화"""
    try:
        # 저장소 초기화
        from app.storage import StorageService
        storage = StorageService()
        logger.info("Storage service initialized")
        
        # 이벤트 구독자 시작
        await start_event_subscriber()
        logger.info("Event subscriber started")
    except Exception as e:
        logger.error("Failed to initialize services", error=str(e))
        raise


async def cleanup_services():
    """서비스 정리"""
    try:
        logger.info("Cleaning up services")
        # 향후 정리 작업 추가
    except Exception as e:
        logger.error("Failed to cleanup services", error=str(e))


@asynccontextmanager
async def lifespan(app: FastAPI):
    """애플리케이션 생명주기 관리"""
    # 시작 시
    logger.info(
        "Starting CareLink AI Service",
        service=settings.service_name,
        version=settings.service_version,
    )
    
    # 서비스 초기화
    await initialize_services()
    
    yield
    
    # 종료 시
    logger.info("Shutting down CareLink AI Service")
    await cleanup_services()


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="AI 배회 패턴 분석 시스템 (F3)",
    lifespan=lifespan,
)

# CORS 설정
# 환경 변수에서 허용할 Origin 목록 가져오기 (쉼표로 구분)
if settings.cors_origins and settings.cors_origins != "*":
    allowed_origins = [origin.strip() for origin in settings.cors_origins.split(",")]
    allow_credentials = True
else:
    # 와일드카드(*)인 경우 credentials를 False로 설정해야 함
    allowed_origins = ["*"]
    allow_credentials = False
    logger.warning("CORS allow_origins가 '*'로 설정되어 있습니다. allow_credentials가 False로 설정됩니다.")

# 개발 환경에서는 localhost 허용
if settings.debug and "*" not in allowed_origins:
    allowed_origins = list(set(allowed_origins + ["http://localhost:3000", "http://127.0.0.1:3000"]))
    allow_credentials = True

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=allow_credentials,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allow_headers=["Content-Type", "Authorization", "X-API-Key"],
    expose_headers=["X-Request-ID", "X-Response-Time"],
)

# API 버전 관리
API_VERSION = "v1"
API_PREFIX = f"/api/{API_VERSION}"

# API 라우터 등록
app.include_router(predict.router, prefix=API_PREFIX, tags=["prediction"])
app.include_router(models.router, prefix=API_PREFIX, tags=["models"])
app.include_router(train.router, prefix=API_PREFIX, tags=["training"])
app.include_router(datasets.router, prefix=API_PREFIX, tags=["datasets"])
app.include_router(evaluate.router, prefix=API_PREFIX, tags=["evaluation"])


@app.get("/")
async def root():
    """루트 엔드포인트"""
    return {
        "service": settings.app_name,
        "version": settings.app_version,
        "status": "running",
    }


def check_database_health() -> Dict[str, str]:
    """데이터베이스 헬스 체크"""
    try:
        # 향후 DB 연결 확인 로직 추가
        if settings.use_database:
            # 실제 DB 연결 확인
            return {"status": "healthy", "type": "database"}
        else:
            return {"status": "healthy", "type": "file_storage"}
    except Exception as e:
        return {"status": "unhealthy", "error": str(e)}


def check_storage_health() -> Dict[str, str]:
    """저장소 헬스 체크"""
    try:
        from app.storage import StorageService
        storage = StorageService()
        # 저장소 접근 가능 여부 확인
        storage.list_datasets()
        return {"status": "healthy"}
    except Exception as e:
        return {"status": "unhealthy", "error": str(e)}


def check_models_health() -> Dict[str, str]:
    """모델 헬스 체크"""
    try:
        import os
        model_path = Path(settings.model_storage_path)
        if model_path.exists():
            return {"status": "healthy", "path": str(model_path)}
        else:
            return {"status": "unhealthy", "error": "Model path does not exist"}
    except Exception as e:
        return {"status": "unhealthy", "error": str(e)}


def get_active_jobs_count() -> int:
    """활성 학습 작업 수 조회"""
    try:
        from app.storage import StorageService
        storage = StorageService()
        jobs = storage.list_training_jobs()
        return len([job for job in jobs if job.get("status") == "running"])
    except Exception:
        return 0


def get_datasets_count() -> int:
    """데이터셋 수 조회"""
    try:
        from app.storage import StorageService
        storage = StorageService()
        return len(storage.list_datasets())
    except Exception:
        return 0


def get_models_count() -> int:
    """모델 수 조회"""
    try:
        from app.storage import StorageService
        storage = StorageService()
        return len(storage.list_models())
    except Exception:
        return 0


@app.get("/health")
async def health_check():
    """확장된 헬스 체크 엔드포인트"""
    return {
        "status": "healthy",
        "service": settings.service_name,
        "version": settings.service_version,
        "components": {
            "database": check_database_health(),
            "storage": check_storage_health(),
            "models": check_models_health(),
        },
        "metrics": {
            "active_training_jobs": get_active_jobs_count(),
            "total_datasets": get_datasets_count(),
            "total_models": get_models_count(),
        },
    }

