"""
모델 정보 API 테스트
"""
import pytest
from httpx import AsyncClient
from app.main import app


@pytest.mark.asyncio
async def test_get_models(client: AsyncClient):
    """모델 정보 조회 테스트"""
    response = await client.get("/api/v1/models")
    
    assert response.status_code == 200
    data = response.json()
    
    assert "models" in data
    assert isinstance(data["models"], list)
    
    # 각 모델 정보 확인
    for model in data["models"]:
        assert "name" in model
        assert "version" in model
        assert "type" in model
        assert "status" in model
        assert model["type"] in ["LSTM", "IsolationForest"]


@pytest.mark.asyncio
async def test_models_performance_metrics(client: AsyncClient):
    """모델 성능 지표 확인 테스트"""
    response = await client.get("/api/v1/models")
    data = response.json()
    
    for model in data["models"]:
        if "performance" in model and model["performance"]:
            perf = model["performance"]
            assert "accuracy" in perf
            assert "precision" in perf
            assert "recall" in perf
            assert "f1Score" in perf
            assert "falsePositiveRate" in perf
            
            # 성능 지표 범위 확인
            assert 0 <= perf["accuracy"] <= 1
            assert 0 <= perf["precision"] <= 1
            assert 0 <= perf["recall"] <= 1
            assert 0 <= perf["f1Score"] <= 1
            assert 0 <= perf["falsePositiveRate"] <= 1

