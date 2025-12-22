"""
모델 정확도 테스트 스크립트
"""
import json
import argparse
import sys
import io
from pathlib import Path
from typing import List, Dict
import numpy as np
import pandas as pd

# Windows에서 UTF-8 인코딩 설정
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

# 프로젝트 루트를 Python 경로에 추가
sys.path.insert(0, str(Path(__file__).parent.parent))

try:
    from app.models.isolation_forest import IsolationForestPredictor
    from app.services.preprocessing import PreprocessingService
    HAS_IF_MODEL = True
except ImportError as e:
    HAS_IF_MODEL = False
    IF_IMPORT_ERROR = str(e)

# LSTM은 선택적 (PyTorch DLL 문제로 인해 실패할 수 있음)
try:
    from app.models.lstm_model import LSTMPredictor
    HAS_LSTM_MODEL = True
except (ImportError, OSError) as e:
    HAS_LSTM_MODEL = False
    LSTM_IMPORT_ERROR = str(e)


def load_test_data(data_dir: Path) -> List[Dict]:
    """테스트 데이터 로드"""
    data = []
    
    # test.json 로드
    test_file = data_dir / "test.json"
    if test_file.exists():
        with open(test_file, 'r', encoding='utf-8') as f:
            data = json.load(f)
        print(f"[로딩] 테스트 데이터: {len(data)}개 시퀀스")
    else:
        print(f"[경고] 테스트 데이터 파일을 찾을 수 없습니다: {test_file}")
    
    return data


def calculate_accuracy(predictions: List[Dict], ground_truth: List[str]) -> Dict:
    """정확도 계산"""
    correct = 0
    total = len(predictions)
    
    for pred, truth in zip(predictions, ground_truth):
        pred_label = "normal" if pred.get("patternProb", [0.5, 0.5])[0] > 0.5 else "anomaly"
        if pred_label == truth:
            correct += 1
    
    accuracy = correct / total if total > 0 else 0.0
    
    return {
        "accuracy": accuracy,
        "correct": correct,
        "total": total,
    }


def calculate_metrics(predictions: List[Dict], ground_truth: List[str]) -> Dict:
    """성능 지표 계산"""
    tp = 0  # True Positive
    tn = 0  # True Negative
    fp = 0  # False Positive
    fn = 0  # False Negative
    
    for pred, truth in zip(predictions, ground_truth):
        pred_label = "normal" if pred.get("patternProb", [0.5, 0.5])[0] > 0.5 else "anomaly"
        
        if pred_label == "anomaly" and truth == "anomaly":
            tp += 1
        elif pred_label == "normal" and truth == "normal":
            tn += 1
        elif pred_label == "anomaly" and truth == "normal":
            fp += 1
        elif pred_label == "normal" and truth == "anomaly":
            fn += 1
    
    # 정확도
    accuracy = (tp + tn) / (tp + tn + fp + fn) if (tp + tn + fp + fn) > 0 else 0.0
    
    # 정밀도
    precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
    
    # 재현율
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0
    
    # F1 Score
    f1 = 2 * (precision * recall) / (precision + recall) if (precision + recall) > 0 else 0.0
    
    # False Positive Rate
    fpr = fp / (fp + tn) if (fp + tn) > 0 else 0.0
    
    # False Negative Rate
    fnr = fn / (fn + tp) if (fn + tp) > 0 else 0.0
    
    return {
        "accuracy": accuracy,
        "precision": precision,
        "recall": recall,
        "f1_score": f1,
        "false_positive_rate": fpr,
        "false_negative_rate": fnr,
        "confusion_matrix": {
            "tp": tp,
            "tn": tn,
            "fp": fp,
            "fn": fn,
        },
    }


async def test_lstm_model(test_data: List[Dict]) -> List[Dict]:
    """LSTM 모델 테스트"""
    if not HAS_LSTM_MODEL:
        print("[경고] LSTM 모델을 임포트할 수 없습니다. 스킵합니다.")
        return []
    
    predictor = LSTMPredictor()
    preprocessing = PreprocessingService()
    
    predictions = []
    
    for sequence in test_data:
        locations = sequence.get("locations", [])
        if len(locations) < 2:
            continue
        
        current_location = locations[-1]
        history = locations[:-1]
        
        try:
            # 전처리
            processed_data = await preprocessing.preprocess(
                patient_id=sequence.get("patient_id", "test"),
                current_location=current_location,
                history=history,
            )
            
            # 예측
            result = await predictor.predict(processed_data)
            predictions.append(result)
        except Exception as e:
            print(f"[경고] 예측 실패: {e}")
            continue
    
    return predictions


async def test_isolation_forest_model(test_data: List[Dict]) -> List[Dict]:
    """Isolation Forest 모델 테스트"""
    if not HAS_IF_MODEL:
        print("[경고] Isolation Forest 모델을 임포트할 수 없습니다. 스킵합니다.")
        return []
    
    predictor = IsolationForestPredictor()
    preprocessing = PreprocessingService()
    
    predictions = []
    
    for sequence in test_data:
        locations = sequence.get("locations", [])
        if len(locations) < 2:
            continue
        
        current_location = locations[-1]
        history = locations[:-1]
        
        try:
            # 전처리
            processed_data = await preprocessing.preprocess(
                patient_id=sequence.get("patient_id", "test"),
                current_location=current_location,
                history=history,
            )
            
            # 예측
            result = await predictor.predict(processed_data)
            predictions.append(result)
        except Exception as e:
            print(f"[경고] 예측 실패: {e}")
            continue
    
    return predictions


async def main():
    parser = argparse.ArgumentParser(description="모델 정확도 테스트 스크립트")
    parser.add_argument(
        "--test-data",
        type=str,
        required=True,
        help="테스트 데이터 디렉토리 또는 파일"
    )
    parser.add_argument(
        "--output",
        type=str,
        default="results/accuracy_report.json",
        help="출력 리포트 파일"
    )
    parser.add_argument(
        "--model",
        type=str,
        choices=["lstm", "isolation_forest", "both"],
        default="both",
        help="테스트할 모델"
    )
    
    args = parser.parse_args()
    
    if not HAS_IF_MODEL:
        print(f"[오류] Isolation Forest 모델을 임포트할 수 없습니다: {IF_IMPORT_ERROR}")
        return
    
    if args.model in ["lstm", "both"] and not HAS_LSTM_MODEL:
        print(f"[경고] LSTM 모델을 임포트할 수 없습니다: {LSTM_IMPORT_ERROR}")
        print("[경고] LSTM 테스트를 건너뜁니다.")
        if args.model == "lstm":
            print("[오류] LSTM 모델만 요청했지만 사용할 수 없습니다.")
            return
        args.model = "isolation_forest"
    
    # 테스트 데이터 로드
    test_data_path = Path(args.test_data)
    if test_data_path.is_file():
        with open(test_data_path, 'r', encoding='utf-8') as f:
            test_data = json.load(f)
    elif test_data_path.is_dir():
        test_data = load_test_data(test_data_path)
    else:
        print(f"[오류] 테스트 데이터를 찾을 수 없습니다: {test_data_path}")
        return
    
    if len(test_data) == 0:
        print("[오류] 테스트 데이터가 없습니다.")
        return
    
    print(f"\n[테스트 시작]")
    print(f"  - 테스트 데이터: {len(test_data)}개 시퀀스")
    print(f"  - 모델: {args.model}\n")
    
    results = {}
    
    # Ground truth 추출
    ground_truth = [seq.get("label", "normal") for seq in test_data]
    
    # LSTM 모델 테스트
    if args.model in ["lstm", "both"]:
        print("[LSTM 모델 테스트] 중...")
        lstm_predictions = await test_lstm_model(test_data)
        
        if len(lstm_predictions) > 0:
            lstm_metrics = calculate_metrics(lstm_predictions, ground_truth[:len(lstm_predictions)])
            results["lstm"] = lstm_metrics
            print(f"  - 정확도: {lstm_metrics['accuracy']:.4f}")
            print(f"  - 정밀도: {lstm_metrics['precision']:.4f}")
            print(f"  - 재현율: {lstm_metrics['recall']:.4f}")
            print(f"  - F1 Score: {lstm_metrics['f1_score']:.4f}\n")
    
    # Isolation Forest 모델 테스트
    if args.model in ["isolation_forest", "both"]:
        print("[Isolation Forest 모델 테스트] 중...")
        if_predictions = await test_isolation_forest_model(test_data)
        
        if len(if_predictions) > 0:
            # Isolation Forest는 이상 점수만 반환하므로 간단한 평가
            anomaly_scores = [pred.get("anomalyScore", 0.0) for pred in if_predictions]
            avg_score = np.mean(anomaly_scores) if anomaly_scores else 0.0
            results["isolation_forest"] = {
                "average_anomaly_score": avg_score,
                "predictions_count": len(if_predictions),
            }
            print(f"  - 평균 이상 점수: {avg_score:.4f}")
            print(f"  - 예측 수: {len(if_predictions)}\n")
    
    # 결과 저장
    output_path = Path(args.output)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(results, f, indent=2, ensure_ascii=False)
    
    print(f"[테스트 완료]")
    print(f"  - 리포트 저장: {output_path}")


if __name__ == "__main__":
    import asyncio
    asyncio.run(main())

