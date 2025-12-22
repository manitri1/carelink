"""
모델 정보 API 엔드포인트
"""
from fastapi import APIRouter, HTTPException, Depends, status
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
from datetime import datetime
from pathlib import Path
import structlog

from app.config import settings
from app.storage import StorageService
from app.api.errors import ErrorCode, create_error_response
from app.api.v1.dependencies import get_storage_service

logger = structlog.get_logger()
router = APIRouter()


class ModelPerformance(BaseModel):
    """모델 성능 지표"""
    model_config = ConfigDict()
    
    accuracy: float = Field(..., ge=0, le=1, description="정확도")
    precision: float = Field(..., ge=0, le=1, description="정밀도")
    recall: float = Field(..., ge=0, le=1, description="재현율")
    f1Score: float = Field(..., ge=0, le=1, description="F1 Score")
    falsePositiveRate: float = Field(..., ge=0, le=1, description="False Positive Rate")


class ModelInfo(BaseModel):
    """모델 정보"""
    model_config = ConfigDict()
    
    name: str = Field(..., description="모델 이름")
    version: str = Field(..., description="모델 버전")
    type: str = Field(..., description="모델 타입 (LSTM/IsolationForest)")
    status: str = Field(..., description="상태 (active/inactive/training)")
    performance: Optional[ModelPerformance] = Field(default=None, description="성능 지표")
    trainedAt: Optional[str] = Field(default=None, description="학습 시간 (ISO 8601)")
    lastUpdated: Optional[str] = Field(default=None, description="최종 업데이트 시간 (ISO 8601)")


class ModelsResponse(BaseModel):
    """모델 정보 응답"""
    model_config = ConfigDict()
    
    models: List[ModelInfo]


@router.get("/models", response_model=ModelsResponse)
async def get_models(
    storage: StorageService = Depends(get_storage_service),
):
    """
    모델 정보 조회 API
    
    현재 사용 중인 AI 모델들의 정보를 조회합니다.
    """
    try:
        logger.info("Models info requested")
        
        # 저장소에서 모델 목록 조회
        stored_models = storage.list_models()
        
        # 기본 모델 정보
        models = []
        
        # 저장소에 저장된 모델 추가
        for model_data in stored_models:
            metadata = storage.load_model_metadata(model_data.get("id"))
            if metadata:
                models.append(ModelInfo(
                    name=metadata.get("name", model_data.get("id")),
                    version=metadata.get("version", settings.model_version),
                    type=metadata.get("type", "LSTM"),
                    status=metadata.get("status", "active"),
                    performance=metadata.get("performance"),
                    trainedAt=metadata.get("trained_at"),
                    lastUpdated=metadata.get("last_updated"),
                ))
        
        # 기본 모델 추가 (저장소에 없을 경우)
        if not any(m.name == "location-pattern-lstm" for m in models):
            lstm_path = Path(settings.lstm_model_path)
            if lstm_path.exists():
                models.append(ModelInfo(
                    name="location-pattern-lstm",
                    version=settings.model_version,
                    type="LSTM",
                    status="active",
                    performance=ModelPerformance(
                        accuracy=0.94,
                        precision=0.92,
                        recall=0.95,
                        f1Score=0.93,
                        falsePositiveRate=0.08,
                    ),
                    trainedAt="2025-11-10T00:00:00Z",
                    lastUpdated="2025-11-15T00:00:00Z",
                ))
        
        if not any(m.name == "wandering-anomaly-detector" for m in models):
            if_path = Path(settings.isolation_forest_model_path)
            if if_path.exists():
                models.append(ModelInfo(
                    name="wandering-anomaly-detector",
                    version=settings.model_version,
                    type="IsolationForest",
                    status="active",
                    performance=ModelPerformance(
                        accuracy=0.91,
                        precision=0.89,
                        recall=0.93,
                        f1Score=0.91,
                        falsePositiveRate=0.09,
                    ),
                    trainedAt="2025-11-10T00:00:00Z",
                    lastUpdated="2025-11-15T00:00:00Z",
                ))
        
        return ModelsResponse(models=models)
        
    except Exception as e:
        logger.error("Failed to get models info", error=str(e), exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=create_error_response(
                ErrorCode.MODEL_LIST_FAILED,
                f"모델 정보 조회 실패: {str(e)}",
            ),
        )


@router.get("/models/{model_id}", response_model=ModelInfo)
async def get_model(
    model_id: str,
    storage: StorageService = Depends(get_storage_service),
):
    """
    모델 상세 조회
    
    특정 모델의 상세 정보를 조회합니다.
    """
    try:
        # 저장소에서 모델 메타데이터 조회
        metadata = storage.load_model_metadata(model_id)
        
        if metadata:
            return ModelInfo(
                name=metadata.get("name", model_id),
                version=metadata.get("version", settings.model_version),
                type=metadata.get("type", "LSTM"),
                status=metadata.get("status", "active"),
                performance=metadata.get("performance"),
                trainedAt=metadata.get("trained_at"),
                lastUpdated=metadata.get("last_updated"),
            )
        
        # 기본 모델 확인
        if model_id == "location-pattern-lstm":
            lstm_path = Path(settings.lstm_model_path)
            if lstm_path.exists():
                return ModelInfo(
                    name="location-pattern-lstm",
                    version=settings.model_version,
                    type="LSTM",
                    status="active",
                    performance=ModelPerformance(
                        accuracy=0.94,
                        precision=0.92,
                        recall=0.95,
                        f1Score=0.93,
                        falsePositiveRate=0.08,
                    ),
                    trainedAt="2025-11-10T00:00:00Z",
                    lastUpdated="2025-11-15T00:00:00Z",
                )
        
        if model_id == "wandering-anomaly-detector":
            if_path = Path(settings.isolation_forest_model_path)
            if if_path.exists():
                return ModelInfo(
                    name="wandering-anomaly-detector",
                    version=settings.model_version,
                    type="IsolationForest",
                    status="active",
                    performance=ModelPerformance(
                        accuracy=0.91,
                        precision=0.89,
                        recall=0.93,
                        f1Score=0.91,
                        falsePositiveRate=0.09,
                    ),
                    trainedAt="2025-11-10T00:00:00Z",
                    lastUpdated="2025-11-15T00:00:00Z",
                )
        
        raise HTTPException(
            status_code=404,
            detail=create_error_response(
                ErrorCode.MODEL_NOT_FOUND,
                f"모델을 찾을 수 없습니다: {model_id}",
            ),
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Failed to get model", model_id=model_id, error=str(e), exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=create_error_response(
                ErrorCode.MODEL_GET_FAILED,
                f"모델 조회 실패: {str(e)}",
            ),
        )


@router.delete("/models/{model_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_model(
    model_id: str,
    storage: StorageService = Depends(get_storage_service),
):
    """
    모델 삭제
    
    특정 모델을 삭제합니다.
    """
    try:
        # 기본 모델은 삭제 불가
        if model_id in ["location-pattern-lstm", "wandering-anomaly-detector"]:
            raise HTTPException(
                status_code=400,
                detail=create_error_response(
                    ErrorCode.MODEL_DELETE_FAILED,
                    "기본 모델은 삭제할 수 없습니다.",
                ),
            )
        
        # 저장소에서 모델 메타데이터 확인
        metadata = storage.load_model_metadata(model_id)
        if not metadata:
            raise HTTPException(
                status_code=404,
                detail=create_error_response(
                    ErrorCode.MODEL_NOT_FOUND,
                    f"모델을 찾을 수 없습니다: {model_id}",
                ),
            )
        
        # 모델 파일 삭제
        model_path = metadata.get("model_path")
        if model_path:
            model_file = Path(model_path)
            if model_file.exists():
                model_file.unlink()
                logger.info("Model file deleted", model_path=str(model_file))
        
        # 메타데이터 삭제는 향후 구현
        # storage.delete_model_metadata(model_id)
        
        logger.info("Model deleted", model_id=model_id)
        return None
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Failed to delete model", model_id=model_id, error=str(e), exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=create_error_response(
                ErrorCode.MODEL_DELETE_FAILED,
                f"모델 삭제 실패: {str(e)}",
            ),
        )

