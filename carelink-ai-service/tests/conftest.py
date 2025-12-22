"""
pytest 설정 및 공통 픽스처
"""
import pytest
import os
from unittest.mock import Mock, AsyncMock
from httpx import AsyncClient

# 테스트 환경 변수 설정
os.environ["ENVIRONMENT"] = "test"
os.environ["REDIS_URL"] = "redis://localhost:6379/1"
os.environ["DATABASE_URL"] = "postgresql://test:test@localhost:5432/carelink_test"

from app.main import app


@pytest.fixture
async def client():
    """테스트용 HTTP 클라이언트"""
    async with AsyncClient(app=app, base_url="http://test") as ac:
        yield ac


@pytest.fixture
def mock_redis():
    """모의 Redis 클라이언트"""
    mock = Mock()
    mock.ping = AsyncMock(return_value=True)
    mock.publish = AsyncMock(return_value=1)
    return mock


@pytest.fixture
def mock_prediction_service():
    """모의 예측 서비스"""
    mock = Mock()
    mock.predict = AsyncMock(return_value={
        "riskScore": 0.5,
        "riskLevel": "medium",
        "isAnomaly": False,
        "details": {
            "lstm": {
                "patternProb": {"normal": 0.5, "anomaly": 0.5},
                "locationError": 50.0,
            },
            "isolationForest": {
                "anomalyScore": 0.3,
                "isAnomaly": False,
            },
        },
        "recommendation": {
            "action": "정상 모니터링",
            "message": "정상적인 이동 패턴입니다.",
        },
        "timestamp": "2025-11-15T10:30:00Z",
    })
    return mock


@pytest.fixture
def sample_location_data():
    """샘플 위치 데이터"""
    return {
        "patientId": "test-patient-id",
        "location": {
            "latitude": 37.5665,
            "longitude": 126.9780,
            "timestamp": "2025-11-15T10:30:00Z",
            "accuracy": 10.0,
        },
        "includeHistory": True,
    }


@pytest.fixture
def sample_location_history():
    """샘플 위치 이력 데이터"""
    return [
        {
            "latitude": 37.5660,
            "longitude": 126.9775,
            "timestamp": "2025-11-15T10:29:50Z",
            "accuracy": 10.0,
        },
        {
            "latitude": 37.5662,
            "longitude": 126.9777,
            "timestamp": "2025-11-15T10:29:55Z",
            "accuracy": 10.0,
        },
        {
            "latitude": 37.5665,
            "longitude": 126.9780,
            "timestamp": "2025-11-15T10:30:00Z",
            "accuracy": 10.0,
        },
    ]

