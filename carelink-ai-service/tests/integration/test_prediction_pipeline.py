"""
예측 파이프라인 통합 테스트
"""
import pytest
from app.services.preprocessing import PreprocessingService
from app.services.prediction import PredictionService


@pytest.mark.asyncio
async def test_end_to_end_prediction():
    """전체 예측 파이프라인 테스트"""
    service = PredictionService()
    
    location = {
        "latitude": 37.5665,
        "longitude": 126.9780,
        "timestamp": "2025-11-15T10:30:00Z",
        "accuracy": 10.0,
    }
    
    prediction = await service.predict(
        patient_id="test-patient",
        location=location,
        include_history=False,
    )
    
    # 예측 결과 검증
    assert "riskScore" in prediction
    assert "riskLevel" in prediction
    assert "isAnomaly" in prediction
    assert "details" in prediction
    assert "recommendation" in prediction
    
    # 위험 점수 범위 확인
    assert 0 <= prediction["riskScore"] <= 1
    
    # 위험 등급 확인
    assert prediction["riskLevel"] in ["low", "medium", "high", "critical"]


@pytest.mark.asyncio
async def test_prediction_with_history():
    """위치 이력 포함 예측 테스트"""
    service = PredictionService()
    
    location = {
        "latitude": 37.5665,
        "longitude": 126.9780,
        "timestamp": "2025-11-15T10:30:00Z",
    }
    
    # 위치 이력이 있는 경우 (실제 구현에서는 DB에서 조회)
    prediction = await service.predict(
        patient_id="test-patient",
        location=location,
        include_history=True,
    )
    
    assert prediction is not None
    assert "riskScore" in prediction

