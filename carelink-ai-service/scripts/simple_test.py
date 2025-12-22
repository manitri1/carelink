"""
간단한 모델 테스트 스크립트
"""
import sys
import io
from pathlib import Path

# Windows에서 UTF-8 인코딩 설정
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

sys.path.insert(0, str(Path(__file__).parent.parent))

print("="*60)
print("CareLink AI Service 모델 테스트")
print("="*60)

# 1. Isolation Forest 모델 테스트
print("\n[1] Isolation Forest 모델 테스트")
try:
    from app.models.isolation_forest import IsolationForestPredictor
    import pandas as pd
    import asyncio
    
    predictor = IsolationForestPredictor()
    print("  - 모델 로드: 성공")
    
    # 간단한 테스트 데이터
    test_data = {
        "dataframe": pd.DataFrame({
            "speed": [1.0, 1.2, 1.5] * 20,
            "distance": [10.0, 12.0, 15.0] * 20,
            "heading": [45.0, 50.0, 55.0] * 20,
            "timestamp": pd.date_range("2025-11-15", periods=60, freq="5s"),
        }),
    }
    
    async def test_if():
        result = await predictor.predict(test_data)
        assert "anomalyScore" in result
        assert "isAnomaly" in result
        assert 0.0 <= result["anomalyScore"] <= 1.0
        print(f"  - 예측 테스트: 성공 (anomalyScore={result['anomalyScore']:.4f})")
        return True
    
    result = asyncio.run(test_if())
    print("  [결과] 통과")
except Exception as e:
    print(f"  [결과] 실패: {e}")
    result = False

# 2. 전처리 서비스 테스트
print("\n[2] 전처리 서비스 테스트")
try:
    from app.services.preprocessing import PreprocessingService
    import asyncio
    
    service = PreprocessingService()
    print("  - 서비스 초기화: 성공")
    
    current_location = {
        "latitude": 37.5665,
        "longitude": 126.9780,
        "timestamp": "2025-11-15T10:30:00Z",
        "accuracy": 10.0,
    }
    
    history = [
        {
            "latitude": 37.5660 + i * 0.0001,
            "longitude": 126.9775 + i * 0.0001,
            "timestamp": f"2025-11-15T10:{29-i//12}:{59-i%60:02d}Z",
            "accuracy": 10.0,
        }
        for i in range(59)
    ]
    
    async def test_preprocessing():
        result = await service.preprocess(
            patient_id="test-patient",
            current_location=current_location,
            history=history,
        )
        assert "features" in result
        assert result["features"].shape[0] == 60
        assert result["features"].shape[1] == 8
        print(f"  - 전처리 테스트: 성공 (features shape: {result['features'].shape})")
        return True
    
    result = asyncio.run(test_preprocessing())
    print("  [결과] 통과")
except Exception as e:
    print(f"  [결과] 실패: {e}")

# 3. 테스트 데이터 확인
print("\n[3] 테스트 데이터 확인")
try:
    import json
    
    test_file = Path(__file__).parent.parent / "data" / "processed" / "test.json"
    if test_file.exists():
        with open(test_file, 'r', encoding='utf-8') as f:
            test_data = json.load(f)
        
        normal_count = sum(1 for d in test_data if d.get("label") == "normal")
        anomaly_count = sum(1 for d in test_data if d.get("label") == "anomaly")
        
        print(f"  - 테스트 데이터: {len(test_data)}개 시퀀스")
        print(f"  - 정상 패턴: {normal_count}개")
        print(f"  - 비정상 패턴: {anomaly_count}개")
        print("  [결과] 통과")
    else:
        print(f"  [결과] 실패: 테스트 데이터 파일을 찾을 수 없습니다: {test_file}")
except Exception as e:
    print(f"  [결과] 실패: {e}")

# 4. 모델 파일 확인
print("\n[4] 모델 파일 확인")
try:
    models_dir = Path(__file__).parent.parent / "models"
    
    lstm_model = models_dir / "location_pattern_lstm.pth"
    if_model = models_dir / "wandering_anomaly_detector.pkl"
    
    if lstm_model.exists():
        size = lstm_model.stat().st_size / (1024 * 1024)  # MB
        print(f"  - LSTM 모델: 존재 ({size:.2f} MB)")
    else:
        print("  - LSTM 모델: 없음")
    
    if if_model.exists():
        size = if_model.stat().st_size / 1024  # KB
        print(f"  - Isolation Forest 모델: 존재 ({size:.2f} KB)")
    else:
        print("  - Isolation Forest 모델: 없음")
    
    print("  [결과] 통과")
except Exception as e:
    print(f"  [결과] 실패: {e}")

print("\n" + "="*60)
print("테스트 완료")
print("="*60)

