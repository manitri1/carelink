"""
CareLink 가상환경에서 모든 테스트 실행
"""
import sys
import io
import subprocess
import json
from pathlib import Path
import asyncio

# Windows에서 UTF-8 인코딩 설정
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

sys.path.insert(0, str(Path(__file__).parent.parent))

print("="*70)
print("CareLink AI Service - 전체 테스트 실행")
print("="*70)

results = {
    "simple_test": False,
    "unit_tests": False,
    "accuracy_test": False,
    "integration_test": False,
}

# 1. 간단한 통합 테스트
print("\n[1/4] 간단한 통합 테스트 실행")
try:
    result = subprocess.run(
        [sys.executable, "scripts/simple_test.py"],
        cwd=str(Path(__file__).parent.parent),
        capture_output=True,
        text=True,
        encoding='utf-8'
    )
    if result.returncode == 0:
        print("  [결과] 통과")
        results["simple_test"] = True
    else:
        print(f"  [결과] 실패 (코드: {result.returncode})")
        if result.stderr:
            print(f"  오류: {result.stderr[:200]}")
except Exception as e:
    print(f"  [결과] 실패: {e}")

# 2. 단위 테스트 (PyTorch 제외)
print("\n[2/4] 단위 테스트 실행 (전처리 서비스)")
try:
    result = subprocess.run(
        [sys.executable, "-m", "pytest", 
         "tests/unit/test_preprocessing.py", 
         "-v", "--tb=short",
         "--ignore=tests/conftest.py"],
        cwd=str(Path(__file__).parent.parent),
        capture_output=True,
        text=True,
        encoding='utf-8',
        timeout=30
    )
    if result.returncode == 0:
        print("  [결과] 통과")
        results["unit_tests"] = True
    else:
        print(f"  [결과] 부분 실패 (코드: {result.returncode})")
        print(result.stdout[-500:] if result.stdout else "")
except subprocess.TimeoutExpired:
    print("  [결과] 타임아웃")
except Exception as e:
    print(f"  [결과] 실패: {e}")

# 3. 정확도 테스트 (Isolation Forest만)
print("\n[3/4] 모델 정확도 테스트 (Isolation Forest)")
try:
    result = subprocess.run(
        [sys.executable, "scripts/test_model_accuracy.py",
         "--test-data", "data/processed/test.json",
         "--output", "results/accuracy_report.json",
         "--model", "isolation_forest"],
        cwd=str(Path(__file__).parent.parent),
        capture_output=True,
        text=True,
        encoding='utf-8',
        timeout=60
    )
    if result.returncode == 0:
        print("  [결과] 통과")
        results["accuracy_test"] = True
        
        # 리포트 확인
        report_path = Path(__file__).parent.parent / "results" / "accuracy_report.json"
        if report_path.exists():
            with open(report_path, 'r', encoding='utf-8') as f:
                report = json.load(f)
            print(f"  - 리포트 생성: {report_path}")
    else:
        print(f"  [결과] 실패 (코드: {result.returncode})")
        if result.stderr:
            print(f"  오류: {result.stderr[:300]}")
except subprocess.TimeoutExpired:
    print("  [결과] 타임아웃")
except Exception as e:
    print(f"  [결과] 실패: {e}")

# 4. 통합 테스트 (PyTorch 제외)
print("\n[4/4] 통합 테스트 실행")
try:
    # Isolation Forest만 테스트
    sys.path.insert(0, str(Path(__file__).parent.parent))
    
    from app.models.isolation_forest import IsolationForestPredictor
    from app.services.preprocessing import PreprocessingService
    import pandas as pd
    
    async def test_integration():
        predictor = IsolationForestPredictor()
        preprocessing = PreprocessingService()
        
        # 테스트 데이터
        current_location = {
            "latitude": 37.5665,
            "longitude": 126.9780,
            "timestamp": "2025-11-15T10:30:00Z",
            "accuracy": 10.0,
            "speed": 1.2,
            "heading": 45.0,
            "batteryLevel": 85,
        }
        
        history = [
            {
                "latitude": 37.5660 + i * 0.0001,
                "longitude": 126.9775 + i * 0.0001,
                "timestamp": f"2025-11-15T10:{29-i//12}:{59-i%60:02d}Z",
                "accuracy": 10.0,
                "speed": 1.0 + i * 0.01,
                "heading": 45.0 + i * 0.5,
                "batteryLevel": 85 + i,
            }
            for i in range(59)
        ]
        
        # 전처리
        processed = await preprocessing.preprocess(
            patient_id="test-patient",
            current_location=current_location,
            history=history,
        )
        
        # 예측
        result = await predictor.predict(processed)
        
        assert "anomalyScore" in result
        assert "isAnomaly" in result
        return True
    
    result = asyncio.run(test_integration())
    if result:
        print("  [결과] 통과")
        results["integration_test"] = True
    else:
        print("  [결과] 실패")
except Exception as e:
    print(f"  [결과] 실패: {e}")

# 결과 요약
print("\n" + "="*70)
print("테스트 결과 요약")
print("="*70)

total = len(results)
passed = sum(1 for v in results.values() if v)

for test_name, result in results.items():
    status = "통과" if result else "실패"
    icon = "✓" if result else "✗"
    print(f"  {icon} {test_name}: {status}")

print(f"\n총 {total}개 테스트 중 {passed}개 통과 ({passed/total*100:.1f}%)")

# 최종 결과
if passed == total:
    print("\n[최종 결과] 모든 테스트 통과!")
    sys.exit(0)
else:
    print(f"\n[최종 결과] {total - passed}개 테스트 실패")
    sys.exit(1)

