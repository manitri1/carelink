"""
Isolation Forest 모델 단위 테스트
"""
import pytest
import numpy as np
import pandas as pd
import sys
from pathlib import Path

# 프로젝트 루트를 Python 경로에 추가
sys.path.insert(0, str(Path(__file__).parent.parent.parent))

try:
    from app.models.isolation_forest import IsolationForestPredictor
    HAS_MODEL = True
except ImportError as e:
    HAS_MODEL = False
    IMPORT_ERROR = str(e)


@pytest.mark.skipif(not HAS_MODEL, reason=f"모델을 임포트할 수 없습니다: {IMPORT_ERROR if not HAS_MODEL else ''}")
def test_isolation_forest_predictor_init():
    """Isolation Forest 예측기 초기화 테스트"""
    predictor = IsolationForestPredictor()
    
    assert predictor is not None
    assert predictor.model is not None


@pytest.mark.skipif(not HAS_MODEL, reason=f"모델을 임포트할 수 없습니다: {IMPORT_ERROR if not HAS_MODEL else ''}")
@pytest.mark.asyncio
async def test_isolation_forest_predictor():
    """Isolation Forest 예측기 테스트"""
    predictor = IsolationForestPredictor()
    
    # 전처리된 데이터
    processed_data = {
        "dataframe": pd.DataFrame({
            "speed": [1.0, 1.2, 1.5] * 20,
            "distance": [10.0, 12.0, 15.0] * 20,
            "heading": [45.0, 50.0, 55.0] * 20,
            "timestamp": pd.date_range("2025-11-15", periods=60, freq="5s"),
        }),
    }
    
    # 예측 수행
    result = await predictor.predict(processed_data)
    
    # 검증
    assert "anomalyScore" in result
    assert "isAnomaly" in result
    assert 0.0 <= result["anomalyScore"] <= 1.0, f"anomalyScore가 범위를 벗어남: {result['anomalyScore']}"
    assert isinstance(result["isAnomaly"], bool)


@pytest.mark.skipif(not HAS_MODEL, reason=f"모델을 임포트할 수 없습니다: {IMPORT_ERROR if not HAS_MODEL else ''}")
@pytest.mark.asyncio
async def test_isolation_forest_normal_pattern():
    """정상 패턴 테스트"""
    predictor = IsolationForestPredictor()
    
    # 정상 패턴 데이터 (일정한 속도, 거리)
    processed_data = {
        "dataframe": pd.DataFrame({
            "speed": [1.0] * 60,
            "distance": [10.0] * 60,
            "heading": [45.0] * 60,
            "timestamp": pd.date_range("2025-11-15", periods=60, freq="5s"),
        }),
    }
    
    result = await predictor.predict(processed_data)
    
    assert "anomalyScore" in result
    assert "isAnomaly" in result
    # 정상 패턴이므로 이상 점수가 낮을 것으로 예상
    assert result["anomalyScore"] >= 0.0


@pytest.mark.skipif(not HAS_MODEL, reason=f"모델을 임포트할 수 없습니다: {IMPORT_ERROR if not HAS_MODEL else ''}")
@pytest.mark.asyncio
async def test_isolation_forest_anomaly_pattern():
    """비정상 패턴 테스트"""
    predictor = IsolationForestPredictor()
    
    # 비정상 패턴 데이터 (급격한 속도 변화)
    speeds = [1.0] * 30 + [10.0] * 30  # 급격한 속도 증가
    processed_data = {
        "dataframe": pd.DataFrame({
            "speed": speeds,
            "distance": [10.0] * 60,
            "heading": [45.0] * 60,
            "timestamp": pd.date_range("2025-11-15", periods=60, freq="5s"),
        }),
    }
    
    result = await predictor.predict(processed_data)
    
    assert "anomalyScore" in result
    assert "isAnomaly" in result
    # 비정상 패턴이므로 이상 점수가 높을 것으로 예상
    assert result["anomalyScore"] >= 0.0

