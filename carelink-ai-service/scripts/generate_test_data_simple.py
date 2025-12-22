"""
간단한 테스트 데이터셋 생성 스크립트 (numpy 없이)
"""
import json
import math
import random
from datetime import datetime, timedelta
from pathlib import Path

# 재현성을 위한 시드 설정
random.seed(42)


def generate_normal_pattern(
    center_lat: float = 37.5665,
    center_lon: float = 126.9780,
    radius: float = 500.0,
    num_points: int = 60,
    interval_seconds: int = 5,
) -> list:
    """정상 패턴 데이터 생성"""
    locations = []
    base_time = datetime.utcnow()
    
    # 원형 경로 생성
    angles = [2 * math.pi * i / num_points for i in range(num_points)]
    
    for i, angle in enumerate(angles):
        distance = random.uniform(0, radius)
        
        lat_offset = distance * math.cos(angle) / 111000.0
        lon_offset = distance * math.sin(angle) / (111000.0 * math.cos(math.radians(center_lat)))
        
        locations.append({
            "latitude": round(center_lat + lat_offset, 6),
            "longitude": round(center_lon + lon_offset, 6),
            "timestamp": (base_time + timedelta(seconds=i * interval_seconds)).isoformat() + "Z",
            "accuracy": round(random.uniform(5.0, 15.0), 1),
            "speed": round(random.uniform(0.5, 2.0), 1),
            "heading": round(math.degrees(angle) % 360, 1),
            "batteryLevel": round(random.uniform(80, 100), 1),
        })
    
    return locations


def generate_anomaly_pattern(
    center_lat: float = 37.5665,
    center_lon: float = 126.9780,
    num_points: int = 60,
    interval_seconds: int = 5,
) -> list:
    """비정상 패턴 데이터 생성 (배회 패턴)"""
    locations = []
    base_time = datetime.utcnow()
    
    current_lat = center_lat
    current_lon = center_lon
    
    for i in range(num_points):
        angle = random.uniform(0, 2 * math.pi)
        distance = random.uniform(10, 50)
        
        lat_offset = distance * math.cos(angle) / 111000.0
        lon_offset = distance * math.sin(angle) / (111000.0 * math.cos(math.radians(current_lat)))
        
        current_lat += lat_offset
        current_lon += lon_offset
        
        speed = random.uniform(0.5, 5.0)
        
        locations.append({
            "latitude": round(current_lat, 6),
            "longitude": round(current_lon, 6),
            "timestamp": (base_time + timedelta(seconds=i * interval_seconds)).isoformat() + "Z",
            "accuracy": round(random.uniform(5.0, 15.0), 1),
            "speed": round(speed, 1),
            "heading": round(math.degrees(angle) % 360, 1),
            "batteryLevel": round(random.uniform(50, 80), 1),
        })
    
    return locations


def generate_fast_speed_pattern(
    center_lat: float = 37.5665,
    center_lon: float = 126.9780,
    num_points: int = 60,
    interval_seconds: int = 5,
) -> list:
    """빠른 속도 이동 패턴 생성"""
    locations = []
    base_time = datetime.utcnow()
    
    current_lat = center_lat
    current_lon = center_lon
    direction = random.uniform(0, 2 * math.pi)
    
    for i in range(num_points):
        distance = random.uniform(20, 40)
        
        lat_offset = distance * math.cos(direction) / 111000.0
        lon_offset = distance * math.sin(direction) / (111000.0 * math.cos(math.radians(current_lat)))
        
        current_lat += lat_offset
        current_lon += lon_offset
        
        locations.append({
            "latitude": round(current_lat, 6),
            "longitude": round(current_lon, 6),
            "timestamp": (base_time + timedelta(seconds=i * interval_seconds)).isoformat() + "Z",
            "accuracy": round(random.uniform(5.0, 15.0), 1),
            "speed": round(random.uniform(5.0, 7.0), 1),
            "heading": round(math.degrees(direction) % 360, 1),
            "batteryLevel": round(random.uniform(60, 80), 1),
        })
    
    return locations


def generate_far_from_home_pattern(
    home_lat: float = 37.5665,
    home_lon: float = 126.9780,
    num_points: int = 60,
    interval_seconds: int = 5,
) -> list:
    """집에서 멀리 이동하는 패턴 생성"""
    locations = []
    base_time = datetime.utcnow()
    
    start_lat = home_lat + 0.027
    start_lon = home_lon + 0.022
    
    current_lat = start_lat
    current_lon = start_lon
    
    for i in range(num_points):
        angle = random.uniform(0, math.pi / 4)
        distance = random.uniform(5, 15)
        
        lat_offset = distance * math.cos(angle) / 111000.0
        lon_offset = distance * math.sin(angle) / (111000.0 * math.cos(math.radians(current_lat)))
        
        current_lat += lat_offset
        current_lon += lon_offset
        
        locations.append({
            "latitude": round(current_lat, 6),
            "longitude": round(current_lon, 6),
            "timestamp": (base_time + timedelta(seconds=i * interval_seconds)).isoformat() + "Z",
            "accuracy": round(random.uniform(5.0, 15.0), 1),
            "speed": round(random.uniform(1.5, 2.5), 1),
            "heading": round(math.degrees(angle) % 360, 1),
            "batteryLevel": round(random.uniform(70, 90), 1),
        })
    
    return locations


def generate_edge_cases() -> list:
    """엣지 케이스 데이터 생성"""
    edge_cases = []
    base_time = datetime.utcnow()
    
    # 1. 일부 필드 누락
    edge_cases.append({
        "patientId": "patient-edge-001",
        "location": {
            "latitude": 37.5665,
            "longitude": 126.9780,
            "timestamp": base_time.isoformat() + "Z"
        },
        "includeHistory": False,
        "history": []
    })
    
    # 2. 타임스탬프 누락
    edge_cases.append({
        "patientId": "patient-edge-002",
        "location": {
            "latitude": 37.5665,
            "longitude": 126.9780
        },
        "includeHistory": False,
        "history": []
    })
    
    # 3-30: 추가 엣지 케이스
    case_types = [
        ("boundary_lat_max", {"latitude": 90.0}),
        ("boundary_lat_min", {"latitude": -90.0}),
        ("boundary_lon_max", {"longitude": 180.0}),
        ("boundary_lon_min", {"longitude": -180.0}),
        ("high_speed", {"speed": 50.0}),
        ("zero_speed", {"speed": 0.0}),
        ("max_accuracy", {"accuracy": 1000.0}),
        ("min_accuracy", {"accuracy": 0.0}),
        ("max_battery", {"batteryLevel": 100.0}),
        ("min_battery", {"batteryLevel": 0.0}),
    ]
    
    for i in range(3, 31):
        location = {
            "latitude": 37.5665,
            "longitude": 126.9780,
            "timestamp": (base_time + timedelta(seconds=i * 5)).isoformat() + "Z",
            "accuracy": 10.0,
        }
        
        if i - 3 < len(case_types):
            case_type, updates = case_types[i - 3]
            location.update(updates)
        else:
            # 랜덤 결측치
            if random.random() < 0.3:
                location.pop("accuracy", None)
            if random.random() < 0.3:
                location.pop("speed", None)
        
        edge_cases.append({
            "patientId": f"patient-edge-{i:03d}",
            "location": location,
            "includeHistory": False,
            "history": []
        })
    
    return edge_cases


def generate_test_dataset(output_dir: str = "tests/data"):
    """전체 테스트 데이터셋 생성"""
    output_path = Path(output_dir)
    output_path.mkdir(parents=True, exist_ok=True)
    
    print("테스트 데이터셋 생성 시작...")
    print(f"출력 디렉토리: {output_path.absolute()}")
    
    # 1. 정상 패턴 데이터 (100개)
    print("\n1. 정상 패턴 데이터 생성 중...")
    normal_data = []
    for i in range(100):
        center_lat = 37.5665 + random.uniform(-0.01, 0.01)
        center_lon = 126.9780 + random.uniform(-0.01, 0.01)
        data = generate_normal_pattern(center_lat=center_lat, center_lon=center_lon)
        normal_data.append({
            "patientId": f"patient-normal-{i:03d}",
            "location": data[-1],
            "history": data[:-1],
            "includeHistory": True,
        })
        if (i + 1) % 20 == 0:
            print(f"  {i + 1}/100 완료")
    
    # 2. 비정상 패턴 데이터 (50개)
    print("\n2. 비정상 패턴 데이터 생성 중...")
    anomaly_data = []
    
    for i in range(20):
        data = generate_anomaly_pattern()
        anomaly_data.append({
            "patientId": f"patient-anomaly-{i:03d}",
            "location": data[-1],
            "history": data[:-1],
            "includeHistory": True,
        })
    
    for i in range(20, 35):
        data = generate_fast_speed_pattern()
        anomaly_data.append({
            "patientId": f"patient-anomaly-{i:03d}",
            "location": data[-1],
            "history": data[:-1],
            "includeHistory": True,
        })
    
    for i in range(35, 50):
        data = generate_far_from_home_pattern()
        anomaly_data.append({
            "patientId": f"patient-anomaly-{i:03d}",
            "location": data[-1],
            "history": data[:-1],
            "includeHistory": True,
        })
    
    print(f"  {len(anomaly_data)}/50 완료")
    
    # 3. 엣지 케이스 데이터 (30개)
    print("\n3. 엣지 케이스 데이터 생성 중...")
    edge_cases = generate_edge_cases()
    print(f"  {len(edge_cases)}/30 완료")
    
    # 저장
    print("\n4. 파일 저장 중...")
    with open(output_path / "normal_patterns.json", "w", encoding="utf-8") as f:
        json.dump(normal_data, f, indent=2, ensure_ascii=False)
    print(f"  ✓ normal_patterns.json 저장 완료 ({len(normal_data)}개)")
    
    with open(output_path / "anomaly_patterns.json", "w", encoding="utf-8") as f:
        json.dump(anomaly_data, f, indent=2, ensure_ascii=False)
    print(f"  ✓ anomaly_patterns.json 저장 완료 ({len(anomaly_data)}개)")
    
    with open(output_path / "edge_cases.json", "w", encoding="utf-8") as f:
        json.dump(edge_cases, f, indent=2, ensure_ascii=False)
    print(f"  ✓ edge_cases.json 저장 완료 ({len(edge_cases)}개)")
    
    print("\n" + "=" * 50)
    print("테스트 데이터셋 생성 완료!")
    print("=" * 50)
    print(f"출력 디렉토리: {output_path.absolute()}")
    print(f"\n데이터셋 통계:")
    print(f"  - 정상 패턴: {len(normal_data)}개")
    print(f"  - 비정상 패턴: {len(anomaly_data)}개")
    print(f"  - 엣지 케이스: {len(edge_cases)}개")
    print(f"  - 총계: {len(normal_data) + len(anomaly_data) + len(edge_cases)}개")


if __name__ == "__main__":
    generate_test_dataset()
    print("\n✓ 모든 작업 완료!")

