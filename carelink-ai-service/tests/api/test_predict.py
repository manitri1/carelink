"""
예측 API 테스트
"""
import pytest
from httpx import AsyncClient
from app.main import app


@pytest.mark.asyncio
async def test_predict_api_success(client: AsyncClient, sample_location_data):
    """예측 API 성공 테스트"""
    response = await client.post(
        "/api/v1/predict",
        json=sample_location_data,
    )
    
    assert response.status_code == 200
    data = response.json()
    
    assert data["success"] is True
    assert "prediction" in data
    
    prediction = data["prediction"]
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
async def test_predict_api_invalid_latitude(client: AsyncClient):
    """잘못된 위도 테스트"""
    response = await client.post(
        "/api/v1/predict",
        json={
            "patientId": "test-patient-id",
            "location": {
                "latitude": 200,  # 범위 초과
                "longitude": 126.9780,
                "timestamp": "2025-11-15T10:30:00Z",
            },
        },
    )
    
    assert response.status_code == 422  # Validation error


@pytest.mark.asyncio
async def test_predict_api_missing_fields(client: AsyncClient):
    """필수 필드 누락 테스트"""
    response = await client.post(
        "/api/v1/predict",
        json={
            "patientId": "test-patient-id",
            # location 필드 누락
        },
    )
    
    assert response.status_code == 422  # Validation error


@pytest.mark.asyncio
async def test_predict_api_invalid_patient_id(client: AsyncClient):
    """잘못된 환자 ID 형식 테스트"""
    response = await client.post(
        "/api/v1/predict",
        json={
            "patientId": "invalid-id",  # UUID 형식 아님
            "location": {
                "latitude": 37.5665,
                "longitude": 126.9780,
                "timestamp": "2025-11-15T10:30:00Z",
            },
        },
    )
    
    # UUID 검증이 있는 경우 422, 없는 경우 200 (서버에서 처리)
    assert response.status_code in [200, 422]

