"""
데이터 전처리 단위 테스트
"""
import pytest
import pandas as pd
import numpy as np
from app.services.preprocessing import PreprocessingService


@pytest.fixture
def preprocessing_service():
    """전처리 서비스 인스턴스"""
    return PreprocessingService()


@pytest.fixture
def sample_dataframe():
    """샘플 DataFrame"""
    return pd.DataFrame({
        "latitude": [37.5665, 37.5670, 37.5675],
        "longitude": [126.9780, 126.9785, 126.9790],
        "timestamp": pd.to_datetime([
            "2025-11-15T10:30:00Z",
            "2025-11-15T10:30:05Z",
            "2025-11-15T10:30:10Z",
        ]),
        "batteryLevel": [100, 99, 98],
        "accuracy": [10.0, 10.0, 10.0],
    })


def test_fill_missing_values(preprocessing_service, sample_dataframe):
    """결측치 보정 테스트"""
    # 결측치 추가
    df = sample_dataframe.copy()
    df.loc[1, "batteryLevel"] = np.nan
    
    # 결측치 보정
    result = preprocessing_service._fill_missing_values(df)
    
    # 결측치가 보정되었는지 확인
    assert result["batteryLevel"].isna().sum() == 0


def test_feature_extraction(preprocessing_service, sample_dataframe):
    """특징 추출 테스트"""
    df = preprocessing_service._extract_features(sample_dataframe)
    
    # 특징이 추가되었는지 확인
    assert "speed" in df.columns
    assert "distance" in df.columns
    assert "heading" in df.columns
    assert "time_delta" in df.columns


def test_create_feature_vector(preprocessing_service, sample_dataframe):
    """특징 벡터 생성 테스트"""
    df = preprocessing_service._extract_features(sample_dataframe)
    features = preprocessing_service._create_feature_vector(df)
    
    # 특징 벡터 형태 확인
    assert features.shape[0] == 60  # sequence_length
    assert features.shape[1] == 8  # feature_dim
    assert np.all(features >= 0) and np.all(features <= 1)  # 정규화 확인


@pytest.mark.asyncio
async def test_preprocess(preprocessing_service):
    """전처리 파이프라인 테스트"""
    current_location = {
        "latitude": 37.5665,
        "longitude": 126.9780,
        "timestamp": "2025-11-15T10:30:00Z",
        "accuracy": 10.0,
    }
    
    history = []
    
    result = await preprocessing_service.preprocess(
        patient_id="test-patient",
        current_location=current_location,
        history=history,
    )
    
    assert "patient_id" in result
    assert "features" in result
    assert "dataframe" in result
    assert result["features"].shape[0] == 60

