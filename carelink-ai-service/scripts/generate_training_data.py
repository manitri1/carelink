"""
학습용 위치 데이터 생성 스크립트

이 스크립트는 모델 학습을 위한 임의의 위치 데이터를 생성합니다.
정상 패턴과 비정상 패턴 데이터를 생성할 수 있습니다.
"""
import json
import math
import random
import argparse
from datetime import datetime, timedelta
from pathlib import Path
from typing import List, Dict
import sys
import io

# Windows에서 UTF-8 인코딩 설정
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

# numpy가 있으면 사용, 없으면 기본 라이브러리 사용
try:
    import numpy as np
    HAS_NUMPY = True
except ImportError:
    HAS_NUMPY = False
    print("경고: numpy가 설치되지 않았습니다. 기본 라이브러리를 사용합니다.")

# 프로젝트 루트를 Python 경로에 추가
project_root = Path(__file__).parent.parent
sys.path.insert(0, str(project_root))


def haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Haversine 공식으로 두 지점 간 거리 계산 (미터)"""
    R = 6371000  # 지구 반지름 (미터)
    
    lat1_rad = math.radians(lat1)
    lat2_rad = math.radians(lat2)
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    
    a = (math.sin(dlat / 2) ** 2 +
         math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(dlon / 2) ** 2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    
    return R * c


def calculate_heading(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """두 지점 간 방향 계산 (도, 0~360)"""
    dlon = math.radians(lon2 - lon1)
    
    y = math.sin(dlon) * math.cos(math.radians(lat2))
    x = (math.cos(math.radians(lat1)) * math.sin(math.radians(lat2)) -
         math.sin(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.cos(dlon))
    
    heading = math.degrees(math.atan2(y, x))
    return (heading + 360) % 360


def generate_normal_pattern(
    base_lat: float,
    base_lon: float,
    num_points: int,
    interval_seconds: int = 5,
    start_time: datetime = None
) -> List[Dict]:
    """
    정상 패턴 데이터 생성
    
    특징:
    - 집 주변 반경 500m 이내 순환 이동
    - 속도: 0.5 ~ 2.0 m/s (보행 속도)
    - 일정한 패턴 (예: 집 → 공원 → 집)
    """
    if start_time is None:
        start_time = datetime.now() - timedelta(days=1)
    
    locations = []
    current_lat = base_lat
    current_lon = base_lon
    current_time = start_time
    
    # 원형 경로 생성 (집 주변 순환)
    radius = 0.005  # 약 500m (위도/경도 단위)
    angle_step = 2 * math.pi / (num_points / 2)  # 반바퀴씩
    
    for i in range(num_points):
        # 원형 경로
        angle = (i * angle_step) % (2 * math.pi)
        offset_lat = radius * math.cos(angle) + random.uniform(-0.001, 0.001)
        offset_lon = radius * math.sin(angle) + random.uniform(-0.001, 0.001)
        
        current_lat = base_lat + offset_lat
        current_lon = base_lon + offset_lon
        
        # 속도 계산 (보행 속도: 0.5 ~ 2.0 m/s)
        if i > 0:
            distance = haversine_distance(
                locations[-1]["latitude"],
                locations[-1]["longitude"],
                current_lat,
                current_lon
            )
            speed = distance / interval_seconds
            speed = max(0.5, min(2.0, speed))  # 보행 속도 범위로 제한
        else:
            speed = random.uniform(0.5, 2.0)
        
        # 방향 계산
        if i > 0:
            heading = calculate_heading(
                locations[-1]["latitude"],
                locations[-1]["longitude"],
                current_lat,
                current_lon
            )
        else:
            heading = random.uniform(0, 360)
        
        location = {
            "latitude": round(current_lat, 6),
            "longitude": round(current_lon, 6),
            "timestamp": current_time.isoformat() + "Z",
            "accuracy": random.uniform(5.0, 15.0),
            "speed": round(speed, 2),
            "heading": round(heading, 1),
            "batteryLevel": random.randint(80, 100),
        }
        
        locations.append(location)
        current_time += timedelta(seconds=interval_seconds)
    
    return locations


def generate_anomaly_pattern(
    base_lat: float,
    base_lon: float,
    num_points: int,
    interval_seconds: int = 5,
    start_time: datetime = None
) -> List[Dict]:
    """
    비정상 패턴 데이터 생성
    
    특징:
    - 급격한 방향 변화
    - 비정상적인 속도 (너무 빠르거나 느림)
    - 예상치 못한 경로
    - 집에서 멀리 떨어진 위치
    """
    if start_time is None:
        start_time = datetime.now() - timedelta(days=1)
    
    locations = []
    current_lat = base_lat
    current_lon = base_lon
    current_time = start_time
    
    # 비정상 패턴: 집에서 멀리 떨어지는 경로
    direction = random.uniform(0, 2 * math.pi)
    distance_per_step = 0.01  # 약 1km씩 이동
    
    for i in range(num_points):
        # 가끔 급격한 방향 변화
        if random.random() < 0.3:  # 30% 확률
            direction += random.uniform(-math.pi / 2, math.pi / 2)
        
        # 비정상적인 속도 (너무 빠르거나 느림)
        if random.random() < 0.2:  # 20% 확률
            speed = random.choice([
                random.uniform(0.1, 0.3),  # 너무 느림
                random.uniform(5.0, 10.0),  # 너무 빠름 (차량 속도)
            ])
        else:
            speed = random.uniform(2.0, 5.0)  # 비정상적으로 빠름
        
        # 위치 업데이트
        current_lat += distance_per_step * math.cos(direction) + random.uniform(-0.002, 0.002)
        current_lon += distance_per_step * math.sin(direction) + random.uniform(-0.002, 0.002)
        
        # 방향 계산
        if i > 0:
            heading = calculate_heading(
                locations[-1]["latitude"],
                locations[-1]["longitude"],
                current_lat,
                current_lon
            )
        else:
            heading = math.degrees(direction)
        
        location = {
            "latitude": round(current_lat, 6),
            "longitude": round(current_lon, 6),
            "timestamp": current_time.isoformat() + "Z",
            "accuracy": random.uniform(10.0, 50.0),  # 정확도 낮음
            "speed": round(speed, 2),
            "heading": round(heading, 1),
            "batteryLevel": random.randint(50, 90),  # 배터리 낮음
        }
        
        locations.append(location)
        current_time += timedelta(seconds=interval_seconds)
    
    return locations


def generate_wandering_pattern(
    base_lat: float,
    base_lon: float,
    num_points: int,
    interval_seconds: int = 5,
    start_time: datetime = None
) -> List[Dict]:
    """
    배회 패턴 데이터 생성
    
    특징:
    - 반복적인 이동 (같은 곳을 계속 돌아다님)
    - 불규칙한 경로
    - 속도 변화가 큼
    """
    if start_time is None:
        start_time = datetime.now() - timedelta(days=1)
    
    locations = []
    current_lat = base_lat
    current_lon = base_lon
    current_time = start_time
    
    # 배회 패턴: 작은 원을 반복
    radius = 0.003  # 약 300m
    angle = 0
    
    for i in range(num_points):
        # 작은 원형 경로
        if i % 20 == 0:  # 20포인트마다 중심 이동
            base_lat += random.uniform(-0.002, 0.002)
            base_lon += random.uniform(-0.002, 0.002)
            angle = 0
        
        angle += random.uniform(0.1, 0.3)
        offset_lat = radius * math.cos(angle)
        offset_lon = radius * math.sin(angle)
        
        current_lat = base_lat + offset_lat
        current_lon = base_lon + offset_lon
        
        # 속도 변화가 큼
        speed = random.uniform(0.2, 3.0)
        
        # 방향 계산
        if i > 0:
            heading = calculate_heading(
                locations[-1]["latitude"],
                locations[-1]["longitude"],
                current_lat,
                current_lon
            )
        else:
            heading = random.uniform(0, 360)
        
        location = {
            "latitude": round(current_lat, 6),
            "longitude": round(current_lon, 6),
            "timestamp": current_time.isoformat() + "Z",
            "accuracy": random.uniform(8.0, 20.0),
            "speed": round(speed, 2),
            "heading": round(heading, 1),
            "batteryLevel": random.randint(70, 95),
        }
        
        locations.append(location)
        current_time += timedelta(seconds=interval_seconds)
    
    return locations


def generate_training_data(
    pattern_type: str,
    patient_id: str,
    num_sequences: int,
    sequence_length: int = 60,
    base_lat: float = 37.5665,
    base_lon: float = 126.9780,
    output_file: str = None
) -> List[Dict]:
    """
    학습용 데이터 생성
    
    Args:
        pattern_type: "normal", "anomaly", "wandering"
        patient_id: 환자 ID
        num_sequences: 생성할 시퀀스 개수
        sequence_length: 각 시퀀스의 길이 (위치 포인트 수)
        base_lat: 기준 위도
        base_lon: 기준 경도
        output_file: 출력 파일 경로 (None이면 반환만)
    
    Returns:
        생성된 데이터 리스트
    """
    data = []
    start_time = datetime.now() - timedelta(days=30)
    
    for seq_idx in range(num_sequences):
        # 각 시퀀스마다 약간 다른 시작 시간
        seq_start_time = start_time + timedelta(
            hours=seq_idx * 2,
            minutes=random.randint(0, 59)
        )
        
        # 패턴 타입에 따라 데이터 생성
        if pattern_type == "normal":
            locations = generate_normal_pattern(
                base_lat + random.uniform(-0.01, 0.01),
                base_lon + random.uniform(-0.01, 0.01),
                sequence_length,
                interval_seconds=5,
                start_time=seq_start_time
            )
            label = "normal"
        elif pattern_type == "anomaly":
            locations = generate_anomaly_pattern(
                base_lat + random.uniform(-0.01, 0.01),
                base_lon + random.uniform(-0.01, 0.01),
                sequence_length,
                interval_seconds=5,
                start_time=seq_start_time
            )
            label = "anomaly"
        elif pattern_type == "wandering":
            locations = generate_wandering_pattern(
                base_lat + random.uniform(-0.01, 0.01),
                base_lon + random.uniform(-0.01, 0.01),
                sequence_length,
                interval_seconds=5,
                start_time=seq_start_time
            )
            label = "anomaly"  # 배회도 비정상으로 분류
        else:
            raise ValueError(f"Unknown pattern type: {pattern_type}")
        
        # 데이터 포맷
        sequence_data = {
            "patient_id": f"{patient_id}-{seq_idx:04d}",
            "sequence_id": f"seq-{seq_idx:04d}",
            "label": label,
            "pattern_type": pattern_type,
            "locations": locations,
            "num_points": len(locations),
            "start_time": locations[0]["timestamp"],
            "end_time": locations[-1]["timestamp"],
        }
        
        data.append(sequence_data)
    
    # 파일로 저장
    if output_file:
        output_path = Path(output_file)
        output_path.parent.mkdir(parents=True, exist_ok=True)
        
        with open(output_path, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        
        print(f"[완료] {len(data)}개의 시퀀스가 생성되어 {output_file}에 저장되었습니다.")
        print(f"   - 패턴 타입: {pattern_type}")
        print(f"   - 시퀀스 길이: {sequence_length} 포인트")
        print(f"   - 총 위치 데이터: {len(data) * sequence_length} 포인트")
    
    return data


def main():
    parser = argparse.ArgumentParser(
        description="학습용 위치 데이터 생성 스크립트"
    )
    parser.add_argument(
        "--type",
        type=str,
        choices=["normal", "anomaly", "wandering", "all"],
        default="all",
        help="생성할 패턴 타입 (normal, anomaly, wandering, all)"
    )
    parser.add_argument(
        "--count",
        type=int,
        default=100,
        help="각 패턴 타입별 생성할 시퀀스 개수"
    )
    parser.add_argument(
        "--sequence-length",
        type=int,
        default=60,
        help="각 시퀀스의 길이 (위치 포인트 수)"
    )
    parser.add_argument(
        "--base-lat",
        type=float,
        default=37.5665,
        help="기준 위도 (서울 시청 기본값)"
    )
    parser.add_argument(
        "--base-lon",
        type=float,
        default=126.9780,
        help="기준 경도 (서울 시청 기본값)"
    )
    parser.add_argument(
        "--output-dir",
        type=str,
        default="data/train",
        help="출력 디렉토리"
    )
    parser.add_argument(
        "--patient-id",
        type=str,
        default="patient-train",
        help="환자 ID 접두사"
    )
    
    args = parser.parse_args()
    
    # 출력 디렉토리 생성
    output_dir = Path(args.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)
    
    # 패턴 타입별 데이터 생성
    pattern_types = ["normal", "anomaly", "wandering"] if args.type == "all" else [args.type]
    
    total_sequences = 0
    
    for pattern_type in pattern_types:
        output_file = output_dir / f"{pattern_type}_data.json"
        
        print(f"\n[{pattern_type}] 패턴 데이터 생성 중...")
        data = generate_training_data(
            pattern_type=pattern_type,
            patient_id=f"{args.patient_id}-{pattern_type}",
            num_sequences=args.count,
            sequence_length=args.sequence_length,
            base_lat=args.base_lat,
            base_lon=args.base_lon,
            output_file=str(output_file)
        )
        
        total_sequences += len(data)
    
    print(f"\n[완료] 총 {total_sequences}개의 시퀀스가 생성되었습니다.")
    print(f"[출력] 디렉토리: {output_dir.absolute()}")


if __name__ == "__main__":
    main()

