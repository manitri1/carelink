"""
Isolation Forest 모델 학습 스크립트
"""
import json
import argparse
import sys
import io
from pathlib import Path
from typing import List, Dict
import numpy as np
import pickle
from datetime import datetime

# Windows에서 UTF-8 인코딩 설정
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

try:
    from sklearn.ensemble import IsolationForest
    HAS_SKLEARN = True
except ImportError:
    HAS_SKLEARN = False
    print("[오류] scikit-learn이 설치되지 않았습니다. pip install scikit-learn 으로 설치하세요.")


def extract_anomaly_features(locations: List[Dict]) -> np.ndarray:
    """
    이상 탐지용 특징 추출
    
    Args:
        locations: 위치 데이터 리스트
    
    Returns:
        특징 벡터 배열
    """
    if len(locations) == 0:
        return np.zeros((1, 8))
    
    features = []
    
    for i, loc in enumerate(locations):
        # 속도
        speed = loc.get("speed", 0.0)
        
        # 이동 거리 계산
        if i > 0:
            prev_lat = locations[i-1].get("latitude", 0)
            prev_lon = locations[i-1].get("longitude", 0)
            curr_lat = loc.get("latitude", 0)
            curr_lon = loc.get("longitude", 0)
            distance = haversine_distance(prev_lat, prev_lon, curr_lat, curr_lon)
        else:
            distance = 0.0
        
        # 방향 변화율
        if i > 0:
            prev_heading = locations[i-1].get("heading", 0)
            curr_heading = loc.get("heading", 0)
            heading_diff = abs(curr_heading - prev_heading)
            if heading_diff > 180:
                heading_diff = 360 - heading_diff
        else:
            heading_diff = 0.0
        
        # 시간 특징
        timestamp = loc.get("timestamp", "")
        if timestamp:
            try:
                dt = datetime.fromisoformat(timestamp.replace('Z', '+00:00'))
                hour = dt.hour / 23.0  # 정규화
                day_of_week = dt.weekday() / 6.0  # 정규화
            except:
                hour = 0.5
                day_of_week = 0.5
        else:
            hour = 0.5
            day_of_week = 0.5
        
        # 통계적 특징 (전체 시퀀스 기준)
        speeds = [l.get("speed", 0) for l in locations]
        mean_speed = np.mean(speeds) if speeds else 1.0
        speed_ratio = speed / (mean_speed + 1e-6)
        
        distances = []
        for j in range(1, len(locations)):
            prev_lat = locations[j-1].get("latitude", 0)
            prev_lon = locations[j-1].get("longitude", 0)
            curr_lat = locations[j].get("latitude", 0)
            curr_lon = locations[j].get("longitude", 0)
            distances.append(haversine_distance(prev_lat, prev_lon, curr_lat, curr_lon))
        mean_distance = np.mean(distances) if distances else 1.0
        distance_ratio = distance / (mean_distance + 1e-6)
        
        features.append([
            speed,
            distance,
            heading_diff,
            hour,
            day_of_week,
            speed_ratio,
            distance_ratio,
            loc.get("batteryLevel", 100) / 100.0,
        ])
    
    if len(features) == 0:
        return np.zeros((1, 8))
    
    return np.array(features)


def haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Haversine 거리 계산 (미터)"""
    from math import radians, sin, cos, sqrt, atan2
    
    R = 6371000  # 지구 반지름 (미터)
    
    lat1, lon1 = radians(lat1), radians(lon1)
    lat2, lon2 = radians(lat2), radians(lon2)
    
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    
    a = sin(dlat / 2) ** 2 + cos(lat1) * cos(lat2) * sin(dlon / 2) ** 2
    c = 2 * atan2(sqrt(a), sqrt(1 - a))
    
    return R * c


def load_data(data_dir: Path) -> List[Dict]:
    """데이터 로드"""
    data = []
    
    # train.json 로드
    train_file = data_dir / "train.json"
    if train_file.exists():
        with open(train_file, 'r', encoding='utf-8') as f:
            train_data = json.load(f)
            data.extend(train_data)
        print(f"[로딩] 훈련 데이터: {len(train_data)}개 시퀀스")
    
    # val.json도 사용 (선택적)
    val_file = data_dir / "val.json"
    if val_file.exists():
        with open(val_file, 'r', encoding='utf-8') as f:
            val_data = json.load(f)
            data.extend(val_data)
        print(f"[로딩] 검증 데이터: {len(val_data)}개 시퀀스")
    
    return data


def prepare_features(data: List[Dict]) -> np.ndarray:
    """특징 벡터 준비"""
    all_features = []
    
    for sequence in data:
        locations = sequence.get("locations", [])
        if len(locations) > 0:
            features = extract_anomaly_features(locations)
            # 시퀀스의 평균 특징 사용 (또는 마지막 특징)
            if len(features) > 0:
                # 마지막 타임스텝의 특징 사용
                all_features.append(features[-1])
    
    if len(all_features) == 0:
        raise ValueError("특징 벡터를 생성할 수 없습니다.")
    
    return np.array(all_features)


def main():
    if not HAS_SKLEARN:
        print("[오류] scikit-learn이 필요합니다.")
        return
    
    parser = argparse.ArgumentParser(description="Isolation Forest 모델 학습 스크립트")
    parser.add_argument(
        "--data-dir",
        type=str,
        required=True,
        help="학습 데이터 디렉토리 (train.json, val.json 포함)"
    )
    parser.add_argument(
        "--output-dir",
        type=str,
        default="models",
        help="모델 저장 디렉토리"
    )
    parser.add_argument(
        "--contamination",
        type=float,
        default=0.1,
        help="오염 비율 (0.0 ~ 0.5)"
    )
    parser.add_argument(
        "--n-estimators",
        type=int,
        default=100,
        help="트리 개수"
    )
    parser.add_argument(
        "--max-samples",
        type=int,
        default=256,
        help="최대 샘플 수"
    )
    parser.add_argument(
        "--random-state",
        type=int,
        default=42,
        help="랜덤 시드"
    )
    
    args = parser.parse_args()
    
    print(f"\n[학습 시작]")
    print(f"  - 데이터 디렉토리: {args.data_dir}")
    print(f"  - 출력 디렉토리: {args.output_dir}")
    print(f"  - Contamination: {args.contamination}")
    print(f"  - 트리 개수: {args.n_estimators}")
    print(f"  - 최대 샘플: {args.max_samples}\n")
    
    # 데이터 로드
    data_dir = Path(args.data_dir)
    data = load_data(data_dir)
    
    if len(data) == 0:
        print("[오류] 학습 데이터를 찾을 수 없습니다.")
        return
    
    # 특징 추출
    print("[특징 추출] 중...")
    features = prepare_features(data)
    print(f"  - 특징 벡터 수: {len(features)}")
    print(f"  - 특징 차원: {features.shape[1]}")
    
    # 모델 생성 및 학습
    print("\n[모델 학습] 중...")
    model = IsolationForest(
        contamination=args.contamination,
        n_estimators=args.n_estimators,
        max_samples=args.max_samples,
        random_state=args.random_state,
        n_jobs=-1,  # 모든 CPU 코어 사용
    )
    
    model.fit(features)
    print("[완료] 모델 학습 완료")
    
    # 모델 저장
    output_dir = Path(args.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)
    
    model_path = output_dir / "wandering_anomaly_detector.pkl"
    
    with open(model_path, 'wb') as f:
        pickle.dump(model, f)
    
    print(f"\n[학습 완료]")
    print(f"  - 모델 저장 경로: {model_path}")
    print(f"  - 학습 샘플 수: {len(features)}")
    
    # 간단한 평가 (선택적)
    predictions = model.predict(features)
    anomaly_count = (predictions == -1).sum()
    normal_count = (predictions == 1).sum()
    
    print(f"\n[학습 데이터 평가]")
    print(f"  - 정상으로 예측: {normal_count}개 ({normal_count/len(features)*100:.1f}%)")
    print(f"  - 이상으로 예측: {anomaly_count}개 ({anomaly_count/len(features)*100:.1f}%)")


if __name__ == "__main__":
    main()

