"""
모델 평가 API 엔드포인트
"""
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict
import structlog

from app.services.evaluation import EvaluationService
from app.services.dataset import DatasetService
from app.storage import StorageService
from app.api.errors import ErrorCode, create_error_response
from app.api.v1.schemas import DatasetItem
from app.api.v1.dependencies import get_storage_service

logger = structlog.get_logger()
router = APIRouter()


def get_evaluation_service(
    storage: StorageService = Depends(get_storage_service),
) -> EvaluationService:
    """평가 서비스 의존성 주입"""
    return EvaluationService(storage=storage)


def get_dataset_service(
    storage: StorageService = Depends(get_storage_service),
) -> DatasetService:
    """데이터셋 서비스 의존성 주입"""
    from app.services.dataset import DatasetService
    return DatasetService(storage=storage)


class EvaluateRequest(BaseModel):
    """평가 요청"""
    model_config = ConfigDict()
    
    model_path: str = Field(..., description="모델 파일 경로")
    test_data: List[DatasetItem] = Field(..., description="테스트 데이터")
    config: Optional[Dict] = Field(default=None, description="모델 설정")


class EvaluateResponse(BaseModel):
    """평가 응답"""
    model_config = ConfigDict()
    
    eval_id: str
    model_path: str
    metrics: Dict
    confusion_matrix: List[List[int]]
    classification_report: Dict
    test_samples: int
    evaluated_at: str


class AnalyzeRequest(BaseModel):
    """분석 요청"""
    model_config = ConfigDict()
    
    evaluation_result: Dict = Field(..., description="평가 결과")


class AnalyzeResponse(BaseModel):
    """분석 응답"""
    model_config = ConfigDict()
    
    overall_performance: str
    recommendations: List[str]


class SuggestConfigRequest(BaseModel):
    """설정 제안 요청"""
    model_config = ConfigDict()
    
    evaluation_result: Dict = Field(..., description="평가 결과")


class SuggestConfigResponse(BaseModel):
    """설정 제안 응답"""
    model_config = ConfigDict()
    
    suggestions: Dict


@router.post("/evaluate", response_model=EvaluateResponse)
async def evaluate_model(
    request: EvaluateRequest,
    service: EvaluationService = Depends(get_evaluation_service),
):
    """
    모델 평가 실행
    
    테스트 데이터를 사용하여 모델의 성능을 평가합니다.
    """
    try:
        # 데이터 변환
        test_data = [item.model_dump() for item in request.test_data]
        
        # 평가 실행
        result = service.evaluate_model(
            model_path=request.model_path,
            test_data=test_data,
            model_config=request.config,
        )
        
        return EvaluateResponse(**result)
        
    except Exception as e:
        logger.error("Failed to evaluate model", error=str(e), exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=create_error_response(
                ErrorCode.EVALUATION_FAILED,
                f"모델 평가 실패: {str(e)}",
            ),
        )


@router.post("/evaluate/analyze", response_model=AnalyzeResponse)
async def analyze_evaluation(
    request: AnalyzeRequest,
    service: EvaluationService = Depends(get_evaluation_service),
):
    """
    평가 결과 분석
    
    평가 결과를 분석하여 개선 방안을 제안합니다.
    """
    try:
        analysis = service.analyze_evaluation_result(request.evaluation_result)
        
        return AnalyzeResponse(**analysis)
        
    except Exception as e:
        logger.error("Failed to analyze evaluation", error=str(e), exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=create_error_response(
                ErrorCode.EVALUATION_FAILED,
                f"평가 결과 분석 실패: {str(e)}",
            ),
        )


@router.post("/evaluate/suggest-config", response_model=SuggestConfigResponse)
async def suggest_training_config(
    request: SuggestConfigRequest,
    service: EvaluationService = Depends(get_evaluation_service),
):
    """
    재학습 설정 제안
    
    평가 결과를 바탕으로 재학습 설정을 제안합니다.
    """
    try:
        suggestions = service.suggest_training_config(request.evaluation_result)
        
        return SuggestConfigResponse(suggestions=suggestions)
        
    except Exception as e:
        logger.error("Failed to suggest config", error=str(e), exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=create_error_response(
                ErrorCode.EVALUATION_FAILED,
                f"설정 제안 실패: {str(e)}",
            ),
        )

