"""
예측 API 엔드포인트
"""
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Dict
import structlog

from app.services.prediction import PredictionService
from app.api.v1.schemas import LocationData

logger = structlog.get_logger()
router = APIRouter()


class LocationHistoryItem(BaseModel):
    """위치 이력 항목"""
    model_config = ConfigDict()
    
    latitude: float
    longitude: float
    timestamp: str
    accuracy: Optional[float] = None
    speed: Optional[float] = None
    altitude: Optional[float] = None
    heading: Optional[float] = None
    batteryLevel: Optional[int] = None


class PredictRequest(BaseModel):
    """예측 요청 모델"""
    model_config = ConfigDict()
    
    patientId: str = Field(..., description="환자 ID")
    locationLogId: Optional[str] = Field(default=None, description="위치 로그 ID")
    location: LocationData = Field(..., description="위치 데이터")
    includeHistory: bool = Field(default=True, description="최근 위치 이력 포함 여부")
    locationHistory: Optional[List[LocationHistoryItem]] = Field(default=None, description="프론트엔드에서 제공한 위치 이력 (선택사항)")


class PatternProbability(BaseModel):
    """패턴 확률"""
    model_config = ConfigDict()
    
    normal: float = Field(..., description="정상 패턴 확률")
    anomaly: float = Field(..., description="비정상 패턴 확률")


class LSTMDetails(BaseModel):
    """LSTM 예측 상세 정보"""
    model_config = ConfigDict()
    
    patternProb: PatternProbability
    locationError: float = Field(..., description="위치 예측 오차 (미터)")
    nextLocationPrediction: Optional[dict] = Field(default=None, description="다음 위치 예측")


class IsolationForestDetails(BaseModel):
    """Isolation Forest 상세 정보"""
    model_config = ConfigDict()
    
    anomalyScore: float = Field(..., description="이상 점수 (0.0 ~ 1.0)")
    isAnomaly: bool = Field(..., description="이상 여부")


class PredictionDetails(BaseModel):
    """예측 상세 정보"""
    model_config = ConfigDict()
    
    lstm: LSTMDetails
    isolationForest: IsolationForestDetails


class Recommendation(BaseModel):
    """권장 조치"""
    model_config = ConfigDict()
    
    action: str = Field(..., description="권장 조치")
    message: str = Field(..., description="메시지")


class PredictionResponse(BaseModel):
    """예측 응답 모델"""
    model_config = ConfigDict()
    
    riskScore: float = Field(..., ge=0, le=1, description="위험 점수 (0.0 ~ 1.0)")
    riskLevel: str = Field(..., description="위험 등급 (low/medium/high/critical)")
    isAnomaly: bool = Field(..., description="이상 여부")
    details: PredictionDetails
    recommendation: Recommendation
    timestamp: str = Field(..., description="예측 시간 (ISO 8601)")


class PredictResponse(BaseModel):
    """예측 API 응답"""
    model_config = ConfigDict()
    
    success: bool
    prediction: PredictionResponse


class BatchPredictRequest(BaseModel):
    """배치 예측 요청 모델"""
    # Pydantic v2는 기본적으로 필드 이름을 그대로 사용하므로 별도 설정 불필요
    model_config = ConfigDict()
    
    patientIds: List[str] = Field(..., description="환자 ID 목록")
    timeWindow: Optional[int] = Field(default=3600, ge=1, description="시간 창 (초)")


class BatchPredictResponse(BaseModel):
    """배치 예측 응답 모델"""
    model_config = ConfigDict()
    
    success: bool
    predictions: List[Dict]


# 전역 예측 서비스 인스턴스
prediction_service: Optional[PredictionService] = None


def get_prediction_service() -> PredictionService:
    """예측 서비스 의존성 주입"""
    global prediction_service
    if prediction_service is None:
        prediction_service = PredictionService()
    return prediction_service


@router.post("/predict", response_model=PredictResponse)
async def predict_risk_score(
    request: PredictRequest,
    service: PredictionService = Depends(get_prediction_service),
):
    """
    위험 점수 예측 API
    
    위치 데이터를 기반으로 AI 모델을 사용하여 위험 점수를 계산합니다.
    """
    try:
        logger.info(
            "Prediction request received",
            patient_id=request.patientId,
            location_log_id=request.locationLogId,
        )
        
        # 프론트엔드에서 제공한 위치 이력 변환
        provided_history = None
        if request.locationHistory and len(request.locationHistory) > 0:
            provided_history = [
                {
                    "latitude": item.latitude,
                    "longitude": item.longitude,
                    "timestamp": item.timestamp,
                    "accuracy": item.accuracy,
                    "speed": item.speed,
                    "altitude": item.altitude,
                    "heading": item.heading,
                    "batteryLevel": item.batteryLevel,
                }
                for item in request.locationHistory
            ]
            logger.info(
                "Received location history from frontend",
                patient_id=request.patientId,
                count=len(provided_history),
                first_location={
                    "latitude": provided_history[0]["latitude"],
                    "longitude": provided_history[0]["longitude"],
                    "timestamp": provided_history[0]["timestamp"],
                } if provided_history else None,
                last_location={
                    "latitude": provided_history[-1]["latitude"],
                    "longitude": provided_history[-1]["longitude"],
                    "timestamp": provided_history[-1]["timestamp"],
                } if provided_history else None,
            )
        else:
            logger.warning(
                "No location history provided from frontend",
                patient_id=request.patientId,
                locationHistory_provided=request.locationHistory is not None,
                locationHistory_count=len(request.locationHistory) if request.locationHistory else 0,
            )
        
        # 예측 수행
        prediction = await service.predict(
            patient_id=request.patientId,
            location=request.location.model_dump(),
            include_history=request.includeHistory,
            provided_history=provided_history,
        )
        
        logger.info(
            "Prediction completed",
            patient_id=request.patientId,
            risk_score=prediction["riskScore"],
            risk_level=prediction["riskLevel"],
        )
        
        return PredictResponse(
            success=True,
            prediction=PredictionResponse(**prediction),
        )
        
    except ValueError as e:
        logger.error("Invalid request data", error=str(e))
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error("Prediction failed", error=str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="예측 실패")


@router.post("/predict/batch", response_model=BatchPredictResponse)
async def predict_batch(
    request: BatchPredictRequest,
    service: PredictionService = Depends(get_prediction_service),
):
    """
    배치 예측 API
    
    여러 환자에 대한 위험 점수를 일괄 계산합니다.
    """
    try:
        logger.info("Batch prediction request", patient_count=len(request.patientIds))
        
        predictions = []
        for patient_id in request.patientIds:
            try:
                # 최신 위치 데이터 조회 (구현 필요)
                # location = await get_latest_location(patient_id)
                
                # 예측 수행
                # prediction = await service.predict(...)
                # predictions.append(prediction)
                pass
            except Exception as e:
                logger.error(
                    "Failed to predict for patient",
                    patient_id=patient_id,
                    error=str(e),
                )
        
        return BatchPredictResponse(
            success=True,
            predictions=predictions,
        )
        
    except Exception as e:
        logger.error("Batch prediction failed", error=str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="배치 예측 실패")

