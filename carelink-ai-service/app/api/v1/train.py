"""
모델 학습 API 엔드포인트
"""
from fastapi import APIRouter, HTTPException, BackgroundTasks, Depends
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict
import structlog
import uuid

from app.services.training import TrainingService
from app.storage import StorageService
from app.api.errors import ErrorCode, create_error_response
from app.api.v1.schemas import LocationData, DatasetItem
from app.api.v1.dependencies import get_storage_service

logger = structlog.get_logger()
router = APIRouter()


def get_training_service(
    storage: StorageService = Depends(get_storage_service),
) -> TrainingService:
    """학습 서비스 의존성 주입"""
    return TrainingService(storage=storage)


class TrainRequest(BaseModel):
    """학습 요청"""
    model_config = ConfigDict()
    
    modelName: str = Field(..., description="모델 이름")
    dataset: List[DatasetItem] = Field(..., description="학습 데이터셋")
    epochs: int = Field(default=100, ge=1, le=1000, description="에폭 수")
    batchSize: int = Field(default=32, ge=1, le=512, description="배치 크기")
    learningRate: float = Field(default=0.001, ge=0.0001, le=1.0, description="학습률")
    hiddenDim: int = Field(default=128, ge=32, le=512, description="LSTM 은닉층 크기")
    numLayers: int = Field(default=2, ge=1, le=5, description="LSTM 레이어 수")
    dropout: float = Field(default=0.2, ge=0.0, le=0.5, description="드롭아웃 비율")
    trainRatio: float = Field(default=0.7, ge=0.5, le=0.9, description="학습 데이터 비율")
    valRatio: float = Field(default=0.15, ge=0.05, le=0.3, description="검증 데이터 비율")
    testRatio: float = Field(default=0.15, ge=0.05, le=0.3, description="테스트 데이터 비율")


class TrainResponse(BaseModel):
    """학습 시작 응답"""
    model_config = ConfigDict()
    
    success: bool
    jobId: str
    message: str


class TrainingStatusResponse(BaseModel):
    """학습 상태 응답"""
    model_config = ConfigDict()
    
    jobId: str
    status: str
    progress: float
    currentEpoch: int
    totalEpochs: int
    metrics: Optional[Dict] = None
    startedAt: Optional[str] = None
    completedAt: Optional[str] = None
    error: Optional[str] = None
    finalMetrics: Optional[Dict] = None
    modelPath: Optional[str] = None


class TrainingMetricsResponse(BaseModel):
    """학습 메트릭 응답"""
    model_config = ConfigDict()
    
    jobId: str
    metrics: Dict


async def run_training_task(
    job_id: str,
    dataset: List[Dict],
    model_name: str,
    epochs: int,
    batch_size: int,
    learning_rate: float,
    hidden_dim: int,
    num_layers: int,
    dropout: float,
    train_ratio: float,
    val_ratio: float,
    test_ratio: float,
    service: TrainingService,
):
    """백그라운드 학습 작업"""
    try:
        await service.train_model(
            job_id=job_id,
            dataset=dataset,
            model_name=model_name,
            epochs=epochs,
            batch_size=batch_size,
            learning_rate=learning_rate,
            hidden_dim=hidden_dim,
            num_layers=num_layers,
            dropout=dropout,
            train_ratio=train_ratio,
            val_ratio=val_ratio,
            test_ratio=test_ratio,
        )
    except Exception as e:
        logger.error(
            "Background training task failed",
            job_id=job_id,
            error=str(e),
            exc_info=True,
        )


@router.post("/train", response_model=TrainResponse)
async def start_training(
    request: TrainRequest,
    background_tasks: BackgroundTasks,
    service: TrainingService = Depends(get_training_service),
):
    """
    모델 학습 시작
    
    학습 작업을 백그라운드에서 시작하고 작업 ID를 반환합니다.
    """
    try:
        # 작업 ID 생성
        job_id = str(uuid.uuid4())
        
        # 데이터셋 변환
        dataset = [item.model_dump() for item in request.dataset]
        
        # 비율 검증
        total_ratio = request.trainRatio + request.valRatio + request.testRatio
        if abs(total_ratio - 1.0) > 0.01:
            raise HTTPException(
                status_code=400,
                detail=f"데이터 분할 비율의 합이 1.0이어야 합니다. 현재: {total_ratio}",
            )
        
        logger.info(
            "Training job started",
            job_id=job_id,
            model_name=request.modelName,
            dataset_size=len(dataset),
            epochs=request.epochs,
        )
        
        # 백그라운드 작업 추가
        background_tasks.add_task(
            run_training_task,
            job_id=job_id,
            dataset=dataset,
            model_name=request.modelName,
            epochs=request.epochs,
            batch_size=request.batchSize,
            learning_rate=request.learningRate,
            hidden_dim=request.hiddenDim,
            num_layers=request.numLayers,
            dropout=request.dropout,
            train_ratio=request.trainRatio,
            val_ratio=request.valRatio,
            test_ratio=request.testRatio,
            service=service,
        )
        
        return TrainResponse(
            success=True,
            jobId=job_id,
            message="학습 작업이 시작되었습니다.",
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Failed to start training", error=str(e), exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=create_error_response(
                ErrorCode.TRAINING_JOB_CREATE_FAILED,
                f"학습 시작 실패: {str(e)}",
            ),
        )


@router.get("/train/{job_id}", response_model=TrainingStatusResponse)
async def get_training_status(
    job_id: str,
    service: TrainingService = Depends(get_training_service),
):
    """
    학습 작업 상태 조회
    
    학습 진행 상황, 메트릭, 완료 여부를 조회합니다.
    """
    try:
        status = service.get_training_status(job_id)
        
        if status is None:
            raise HTTPException(
                status_code=404,
                detail=create_error_response(
                    ErrorCode.TRAINING_JOB_NOT_FOUND,
                    f"학습 작업을 찾을 수 없습니다: {job_id}",
                ),
            )
        
        return TrainingStatusResponse(
            jobId=job_id,
            status=status["status"],
            progress=status["progress"],
            currentEpoch=status.get("current_epoch", 0),
            totalEpochs=status.get("total_epochs", 0),
            metrics=status.get("metrics"),
            startedAt=status.get("started_at"),
            completedAt=status.get("completed_at"),
            error=status.get("error"),
            finalMetrics=status.get("final_metrics"),
            modelPath=status.get("model_path"),
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Failed to get training status", job_id=job_id, error=str(e))
        raise HTTPException(
            status_code=500,
            detail=create_error_response(
                ErrorCode.TRAINING_JOB_GET_FAILED,
                f"상태 조회 실패: {str(e)}",
            ),
        )


@router.get("/train/{job_id}/metrics", response_model=TrainingMetricsResponse)
async def get_training_metrics(
    job_id: str,
    service: TrainingService = Depends(get_training_service),
):
    """
    학습 메트릭 조회
    
    학습 중인 작업의 상세 메트릭을 조회합니다.
    """
    try:
        status = service.get_training_status(job_id)
        
        if status is None:
            raise HTTPException(
                status_code=404,
                detail=create_error_response(
                    ErrorCode.TRAINING_JOB_NOT_FOUND,
                    f"학습 작업을 찾을 수 없습니다: {job_id}",
                ),
            )
        
        metrics = status.get("metrics", {})
        
        return TrainingMetricsResponse(
            jobId=job_id,
            metrics=metrics,
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Failed to get training metrics", job_id=job_id, error=str(e))
        raise HTTPException(
            status_code=500,
            detail=create_error_response(
                ErrorCode.TRAINING_JOB_GET_FAILED,
                f"메트릭 조회 실패: {str(e)}",
            ),
        )


@router.get("/train", response_model=List[Dict])
async def list_training_jobs(
    service: TrainingService = Depends(get_training_service),
):
    """
    학습 작업 목록 조회
    
    모든 학습 작업의 목록을 조회합니다.
    """
    try:
        jobs = service.list_training_jobs()
        return jobs
        
    except Exception as e:
        logger.error("Failed to list training jobs", error=str(e))
        raise HTTPException(
            status_code=500,
            detail=create_error_response(
                ErrorCode.TRAINING_JOB_LIST_FAILED,
                f"작업 목록 조회 실패: {str(e)}",
            ),
        )


class AnalyzeResponse(BaseModel):
    """분석 응답"""
    model_config = ConfigDict()
    
    job_id: str
    analysis: Dict
    recommendations: List[str]


class SuggestConfigRequest(BaseModel):
    """설정 제안 요청"""
    model_config = ConfigDict()
    
    job_id: str = Field(..., description="학습 작업 ID")


class SuggestConfigResponse(BaseModel):
    """설정 제안 응답"""
    model_config = ConfigDict()
    
    suggestions: Dict


@router.post("/train/{job_id}/analyze", response_model=AnalyzeResponse)
async def analyze_training_result(
    job_id: str,
    service: TrainingService = Depends(get_training_service),
):
    """
    학습 결과 분석
    
    학습 작업의 결과를 분석하여 개선 방안을 제안합니다.
    """
    try:
        status = service.get_training_status(job_id)
        
        if status is None:
            raise HTTPException(
                status_code=404,
                detail=create_error_response(
                    ErrorCode.TRAINING_JOB_NOT_FOUND,
                    f"학습 작업을 찾을 수 없습니다: {job_id}",
                ),
            )
        
        if status.get("status") != "completed":
            raise HTTPException(
                status_code=400,
                detail=create_error_response(
                    ErrorCode.TRAINING_JOB_NOT_COMPLETED,
                    "학습 작업이 완료되지 않았습니다.",
                ),
            )
        
        final_metrics = status.get("final_metrics", {})
        accuracy = final_metrics.get("test_accuracy", 0.0)
        
        analysis = {
            "overall_performance": "excellent" if accuracy >= 0.93 else "good" if accuracy >= 0.85 else "needs_improvement",
            "metrics": final_metrics,
        }
        
        recommendations = []
        if accuracy < 0.93:
            recommendations.append("모델 정확도가 목표(93%)보다 낮습니다. 재학습을 고려하세요.")
        if final_metrics.get("val_loss", float("inf")) > 0.5:
            recommendations.append("검증 손실이 높습니다. 하이퍼파라미터 조정을 고려하세요.")
        
        return AnalyzeResponse(
            job_id=job_id,
            analysis=analysis,
            recommendations=recommendations,
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Failed to analyze training result", job_id=job_id, error=str(e), exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=create_error_response(
                ErrorCode.TRAINING_JOB_ANALYZE_FAILED,
                f"학습 결과 분석 실패: {str(e)}",
            ),
        )


@router.post("/train/suggest-config", response_model=SuggestConfigResponse)
async def suggest_training_config(
    request: SuggestConfigRequest,
    service: TrainingService = Depends(get_training_service),
):
    """
    재학습 설정 제안
    
    학습 결과를 바탕으로 재학습 설정을 제안합니다.
    """
    try:
        status = service.get_training_status(request.job_id)
        
        if status is None:
            raise HTTPException(
                status_code=404,
                detail=create_error_response(
                    ErrorCode.TRAINING_JOB_NOT_FOUND,
                    f"학습 작업을 찾을 수 없습니다: {request.job_id}",
                ),
            )
        
        final_metrics = status.get("final_metrics", {})
        accuracy = final_metrics.get("test_accuracy", 0.0)
        
        suggestions = {
            "epochs": 100,
            "batch_size": 32,
            "learning_rate": 0.001,
            "hidden_dim": 128,
            "num_layers": 2,
            "dropout": 0.2,
        }
        
        # 정확도가 낮으면 더 많은 에폭과 더 작은 학습률 제안
        if accuracy < 0.85:
            suggestions["epochs"] = 150
            suggestions["learning_rate"] = 0.0005
        
        # 검증 손실이 높으면 드롭아웃 증가
        if final_metrics.get("val_loss", 0.0) > 0.5:
            suggestions["dropout"] = 0.3
        
        return SuggestConfigResponse(suggestions=suggestions)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Failed to suggest config", job_id=request.job_id, error=str(e), exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=create_error_response(
                ErrorCode.TRAINING_JOB_SUGGEST_FAILED,
                f"설정 제안 실패: {str(e)}",
            ),
        )

