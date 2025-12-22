"""
테스트 데이터셋 생성 스크립트
"""
import json
import math
import random
from datetime import datetime, timedelta
from pathlib import Path
import sys
import os

# numpy가 없으면 기본 라이브러리 사용
try:
    import numpy as np
    HAS_NUMPY = True
except ImportError:
    HAS_NUMPY = False
    print("경고: numpy가 설치되지 않았습니다. 기본 라이브러리를 사용합니다.")

# 프로젝트 루트를 Python 경로에 추가
project_root = Path(__file__).parent.parent
sys.path.insert(0, str(project_root))

# numpy 대체 함수
if not HAS_NUMPY:
    def uniform(a, b):
        return random.uniform(a, b)
    
    def linspace(start, stop, num):
        return [start + (stop - start) * i / (num - 1) for i in range(num)]
    
    def cos(x):
        return math.cos(x)
    
    def sin(x):
        return math.sin(x)
    
    def radians(x):
        return math.radians(x)
    
    def degrees(x):
        return math.degrees(x)
    
    def choice(seq):
        return random.choice(seq)
    
    np = type('np', (), {
        'random': type('random', (), {
            'uniform': uniform,
            'seed': lambda x: random.seed(x),
        })(),
        'linspace': linspace,
        'cos': cos,
        'sin': sin,
        'radians': radians,
        'degrees': degrees,
        'pi': math.pi,
        'choice': choice,
    })()


def generate_normal_pattern(
    center_lat: float = 37.5665,
    center_lon: float = 126.9780,
    radius: float = 500.0,  # 미터
    num_points: int = 60,
    interval_seconds: int = 5,
) -> list:
    """
    정상 패턴 데이터 생성
    
    Args:
        center_lat: 중심 위도
        center_lon: 중심 경도
        radius: 이동 반경 (미터)
        num_points: 생성할 포인트 수
        interval_seconds: 시간 간격 (초)
    
    Returns:
        위치 데이터 리스트
    """
    locations = []
    base_time = datetime.utcnow()
    
    # 원형 경로 생성
    angles = np.linspace(0, 2 * np.pi, num_points)
    
    for i, angle in enumerate(angles):
        # 반경 내 랜덤 거리
        distance = np.random.uniform(0, radius)
        
        # 위도/경도 오프셋 계산 (미터 → 도)
        lat_offset = distance * np.cos(angle) / 111000.0
        lon_offset = distance * np.sin(angle) / (111000.0 * np.cos(np.radians(center_lat)))
        
        locations.append({
            "latitude": float(center_lat + lat_offset),
            "longitude": float(center_lon + lon_offset),
            "timestamp": (base_time + timedelta(seconds=i * interval_seconds)).isoformat() + "Z",
            "accuracy": float(np.random.uniform(5.0, 15.0)),
            "speed": float(np.random.uniform(0.5, 2.0)),
            "heading": float(np.degrees(angle) % 360),
            "batteryLevel": float(np.random.uniform(80, 100)),
        })
    
    return locations


def generate_anomaly_pattern(
    center_lat: float = 37.5665,
    center_lon: float = 126.9780,
    num_points: int = 60,
    interval_seconds: int = 5,
) -> list:
    """
    비정상 패턴 데이터 생성 (배회 패턴)
    
    Returns:
        위치 데이터 리스트
    """
    locations = []
    base_time = datetime.utcnow()
    
    current_lat = center_lat
    current_lon = center_lon
    
    for i in range(num_points):
        # 무작위 방향과 거리
        angle = np.random.uniform(0, 2 * np.pi)
        distance = np.random.uniform(10, 50)  # 10 ~ 50미터
        
        # 위치 업데이트
        lat_offset = distance * np.cos(angle) / 111000.0
        lon_offset = distance * np.sin(angle) / (111000.0 * np.cos(np.radians(current_lat)))
        
        current_lat += lat_offset
        current_lon += lon_offset
        
        # 속도 변화가 큰 패턴
        speed = np.random.uniform(0.5, 5.0)
        
        locations.append({
            "latitude": float(current_lat),
            "longitude": float(current_lon),
            "timestamp": (base_time + timedelta(seconds=i * interval_seconds)).isoformat() + "Z",
            "accuracy": float(np.random.uniform(5.0, 15.0)),
            "speed": float(speed),
            "heading": float(np.degrees(angle) % 360),
            "batteryLevel": float(np.random.uniform(50, 80)),
        })
    
    return locations


def generate_fast_speed_pattern(
    center_lat: float = 37.5665,
    center_lon: float = 126.9780,
    num_points: int = 60,
    interval_seconds: int = 5,
) -> list:
    """
    빠른 속도 이동 패턴 생성
    
    Returns:
        위치 데이터 리스트
    """
    locations = []
    base_time = datetime.utcnow()
    
    current_lat = center_lat
    current_lon = center_lon
    direction = np.random.uniform(0, 2 * np.pi)  # 일정한 방향
    
    for i in range(num_points):
        # 빠른 속도로 일정한 방향으로 이동
        distance = np.random.uniform(20, 40)  # 20 ~ 40미터 (5초당)
        
        lat_offset = distance * np.cos(direction) / 111000.0
        lon_offset = distance * np.sin(direction) / (111000.0 * np.cos(np.radians(current_lat)))
        
        current_lat += lat_offset
        current_lon += lon_offset
        
        locations.append({
            "latitude": float(current_lat),
            "longitude": float(current_lon),
            "timestamp": (base_time + timedelta(seconds=i * interval_seconds)).isoformat() + "Z",
            "accuracy": float(np.random.uniform(5.0, 15.0)),
            "speed": float(np.random.uniform(5.0, 7.0)),  # 빠른 속도
            "heading": float(np.degrees(direction) % 360),
            "batteryLevel": float(np.random.uniform(60, 80)),
        })
    
    return locations


def generate_far_from_home_pattern(
    home_lat: float = 37.5665,
    home_lon: float = 126.9780,
    num_points: int = 60,
    interval_seconds: int = 5,
) -> list:
    """
    집에서 멀리 이동하는 패턴 생성
    
    Returns:
        위치 데이터 리스트
    """
    locations = []
    base_time = datetime.utcnow()
    
    # 집에서 멀리 떨어진 시작 위치 (약 3km)
    start_lat = home_lat + 0.027  # 약 3km
    start_lon = home_lon + 0.022
    
    current_lat = start_lat
    current_lon = start_lon
    
    for i in range(num_points):
        # 집에서 더 멀어지는 방향
        angle = np.random.uniform(0, np.pi / 4)  # 동쪽 방향
        distance = np.random.uniform(5, 15)
        
        lat_offset = distance * np.cos(angle) / 111000.0
        lon_offset = distance * np.sin(angle) / (111000.0 * np.cos(np.radians(current_lat)))
        
        current_lat += lat_offset
        current_lon += lon_offset
        
        locations.append({
            "latitude": float(current_lat),
            "longitude": float(current_lon),
            "timestamp": (base_time + timedelta(seconds=i * interval_seconds)).isoformat() + "Z",
            "accuracy": float(np.random.uniform(5.0, 15.0)),
            "speed": float(np.random.uniform(1.5, 2.5)),
            "heading": float(np.degrees(angle) % 360),
            "batteryLevel": float(np.random.uniform(70, 90)),
        })
    
    return locations


def generate_edge_cases() -> list:
    """
    엣지 케이스 데이터 생성
    
    Returns:
        엣지 케이스 데이터 리스트
    """
    edge_cases = []
    base_time = datetime.utcnow()
    
    # 1. 일부 필드 누락
    edge_cases.append({
        "patientId": "patient-edge-001",
        "location": {
            "latitude": 37.5665,
            "longitude": 126.9780,
            "timestamp": base_time.isoformat() + "Z"
            # speed, heading, accuracy 누락
        },
        "includeHistory": False,
        "history": []
    })
    
    # 2. 타임스탬프 누락 (이건 유효성 검증에서 걸릴 것)
    # 하지만 테스트용으로 포함
    edge_cases.append({
        "patientId": "patient-edge-002",
        "location": {
            "latitude": 37.5665,
            "longitude": 126.9780
            # timestamp 누락
        },
        "includeHistory": False,
        "history": []
    })
    
    # 3. 최대/최소 좌표
    edge_cases.append({
        "patientId": "patient-edge-003",
        "location": {
            "latitude": 90.0,
            "longitude": 180.0,
            "timestamp": base_time.isoformat() + "Z",
            "accuracy": 10.0
        },
        "includeHistory": False,
        "history": []
    })
    
    # 4. 최대 속도
    edge_cases.append({
        "patientId": "patient-edge-004",
        "location": {
            "latitude": 37.5665,
            "longitude": 126.9780,
            "timestamp": base_time.isoformat() + "Z",
            "speed": 50.0,
            "accuracy": 10.0
        },
        "includeHistory": False,
        "history": []
    })
    
    # 5. 빈 이력 데이터
    edge_cases.append({
        "patientId": "patient-edge-005",
        "location": {
            "latitude": 37.5665,
            "longitude": 126.9780,
            "timestamp": base_time.isoformat() + "Z",
            "accuracy": 10.0
        },
        "includeHistory": True,
        "history": []
    })
    
    # 6. 최소 좌표
    edge_cases.append({
        "patientId": "patient-edge-006",
        "location": {
            "latitude": -90.0,
            "longitude": -180.0,
            "timestamp": base_time.isoformat() + "Z",
            "accuracy": 10.0
        },
        "includeHistory": False,
        "history": []
    })
    
    # 7. 최대 정확도
    edge_cases.append({
        "patientId": "patient-edge-007",
        "location": {
            "latitude": 37.5665,
            "longitude": 126.9780,
            "timestamp": base_time.isoformat() + "Z",
            "accuracy": 1000.0
        },
        "includeHistory": False,
        "history": []
    })
    
    # 8. 최소 정확도
    edge_cases.append({
        "patientId": "patient-edge-008",
        "location": {
            "latitude": 37.5665,
            "longitude": 126.9780,
            "timestamp": base_time.isoformat() + "Z",
            "accuracy": 0.0
        },
        "includeHistory": False,
        "history": []
    })
    
    # 9. 최대 배터리 레벨
    edge_cases.append({
        "patientId": "patient-edge-009",
        "location": {
            "latitude": 37.5665,
            "longitude": 126.9780,
            "timestamp": base_time.isoformat() + "Z",
            "batteryLevel": 100.0,
            "accuracy": 10.0
        },
        "includeHistory": False,
        "history": []
    })
    
    # 10. 최소 배터리 레벨
    edge_cases.append({
        "patientId": "patient-edge-010",
        "location": {
            "latitude": 37.5665,
            "longitude": 126.9780,
            "timestamp": base_time.isoformat() + "Z",
            "batteryLevel": 0.0,
            "accuracy": 10.0
        },
        "includeHistory": False,
        "history": []
    })
    
    # 11-30: 추가 엣지 케이스 (결측치 조합, 경계값 조합 등)
    for i in range(11, 31):
        case_type = np.random.choice([
            "missing_speed",
            "missing_heading",
            "missing_accuracy",
            "missing_battery",
            "boundary_lat",
            "boundary_lon",
            "high_speed",
            "zero_speed",
        ])
        
        location = {
            "latitude": 37.5665,
            "longitude": 126.9780,
            "timestamp": (base_time + timedelta(seconds=i * 5)).isoformat() + "Z",
        }
        
        if case_type == "missing_speed":
            location.update({
                "accuracy": 10.0,
                "heading": 45.0,
            })
        elif case_type == "missing_heading":
            location.update({
                "speed": 1.5,
                "accuracy": 10.0,
            })
        elif case_type == "missing_accuracy":
            location.update({
                "speed": 1.5,
                "heading": 45.0,
            })
        elif case_type == "missing_battery":
            location.update({
                "speed": 1.5,
                "heading": 45.0,
                "accuracy": 10.0,
            })
        elif case_type == "boundary_lat":
            location["latitude"] = np.random.choice([-90.0, 90.0])
            location.update({
                "speed": 1.5,
                "heading": 45.0,
                "accuracy": 10.0,
            })
        elif case_type == "boundary_lon":
            location["longitude"] = np.random.choice([-180.0, 180.0])
            location.update({
                "speed": 1.5,
                "heading": 45.0,
                "accuracy": 10.0,
            })
        elif case_type == "high_speed":
            location.update({
                "speed": 50.0,
                "heading": 45.0,
                "accuracy": 10.0,
            })
        elif case_type == "zero_speed":
            location.update({
                "speed": 0.0,
                "heading": 45.0,
                "accuracy": 10.0,
            })
        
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
        center_lat = 37.5665 + np.random.uniform(-0.01, 0.01)
        center_lon = 126.9780 + np.random.uniform(-0.01, 0.01)
        data = generate_normal_pattern(
            center_lat=center_lat,
            center_lon=center_lon,
        )
        normal_data.append({
            "patientId": f"patient-normal-{i:03d}",
            "location": data[-1],
            "history": data[:-1],
            "includeHistory": True,
        })
        if (i + 1) % 10 == 0:
            print(f"  {i + 1}/100 완료")
    
    # 2. 비정상 패턴 데이터 (50개)
    print("\n2. 비정상 패턴 데이터 생성 중...")
    anomaly_data = []
    
    # 무작위 방향 이동 (20개)
    for i in range(20):
        data = generate_anomaly_pattern(
            center_lat=37.5665,
            center_lon=126.9780,
        )
        anomaly_data.append({
            "patientId": f"patient-anomaly-{i:03d}",
            "location": data[-1],
            "history": data[:-1],
            "includeHistory": True,
        })
    
    # 빠른 속도 이동 (15개)
    for i in range(20, 35):
        data = generate_fast_speed_pattern(
            center_lat=37.5665,
            center_lon=126.9780,
        )
        anomaly_data.append({
            "patientId": f"patient-anomaly-{i:03d}",
            "location": data[-1],
            "history": data[:-1],
            "includeHistory": True,
        })
    
    # 집에서 멀리 이동 (15개)
    for i in range(35, 50):
        data = generate_far_from_home_pattern(
            home_lat=37.5665,
            home_lon=126.9780,
        )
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
    
    # 통계 출력
    print("\n" + "=" * 50)
    print("테스트 데이터셋 생성 완료!")
    print("=" * 50)
    print(f"출력 디렉토리: {output_path.absolute()}")
    print(f"\n데이터셋 통계:")
    print(f"  - 정상 패턴: {len(normal_data)}개")
    print(f"  - 비정상 패턴: {len(anomaly_data)}개")
    print(f"  - 엣지 케이스: {len(edge_cases)}개")
    print(f"  - 총계: {len(normal_data) + len(anomaly_data) + len(edge_cases)}개")
    print("\n생성된 파일:")
    print(f"  - {output_path / 'normal_patterns.json'}")
    print(f"  - {output_path / 'anomaly_patterns.json'}")
    print(f"  - {output_path / 'edge_cases.json'}")


if __name__ == "__main__":
    # 재현성을 위한 시드 설정
    np.random.seed(42)
    
    # 데이터셋 생성
    generate_test_dataset()
    
    print("\n✓ 모든 작업 완료!")

