# CareLink AI Service - 테스트 데이터셋 가이드

**프로젝트명:** CareLink AI Service  
**버전:** 1.0.0  
**작성일:** 2025년 11월

---

## 📋 목차

1. [테스트 데이터셋 개요](#1-테스트-데이터셋-개요)
2. [정상 패턴 데이터](#2-정상-패턴-데이터)
3. [비정상 패턴 데이터](#3-비정상-패턴-데이터)
4. [엣지 케이스 데이터](#4-엣지-케이스-데이터)
5. [테스트 데이터 생성 스크립트](#5-테스트-데이터-생성-스크립트)
6. [데이터 검증](#6-데이터-검증)

---

## 1. 테스트 데이터셋 개요

### 1.1 목적

테스트 데이터셋은 AI 모델의 성능을 검증하고, 다양한 시나리오에서 시스템이 올바르게 동작하는지 확인하기 위해 사용됩니다.

### 1.2 데이터셋 구성

| 데이터셋 타입 | 설명 | 샘플 수 |
|-------------|------|---------|
| 정상 패턴 | 일상적인 이동 패턴 | 100개 |
| 비정상 패턴 | 배회 및 이상 패턴 | 50개 |
| 엣지 케이스 | 결측치, 경계값 등 | 30개 |

---

## 2. 정상 패턴 데이터

### 2.1 일상적인 이동 패턴

#### 2.1.1 집 주변 순환 이동

**특징:**
- 반경 500m 이내 이동
- 속도: 0.5 ~ 2.0 m/s (보행 속도)
- 방향: 일정한 패턴 (예: 집 → 공원 → 집)

**샘플 데이터:**
```json
{
  "patientId": "patient-normal-001",
  "location": {
    "latitude": 37.5665,
    "longitude": 126.9780,
    "timestamp": "2025-11-15T10:00:00Z",
    "accuracy": 10.0,
    "speed": 1.2,
    "heading": 45.0
  },
  "history": [
    {
      "latitude": 37.5660,
      "longitude": 126.9775,
      "timestamp": "2025-11-15T09:59:55Z",
      "accuracy": 10.0,
      "speed": 1.0,
      "heading": 45.0
    },
    {
      "latitude": 37.5655,
      "longitude": 126.9770,
      "timestamp": "2025-11-15T09:59:50Z",
      "accuracy": 10.0,
      "speed": 0.8,
      "heading": 45.0
    }
  ]
}
```

**예상 결과:**
- `riskScore`: 0.0 ~ 0.3 (low)
- `riskLevel`: "low"
- `isAnomaly`: false

---

#### 2.1.2 정기적인 산책 경로

**특징:**
- 매일 같은 시간대에 같은 경로 이동
- 속도: 1.0 ~ 1.5 m/s
- 거리: 1 ~ 2km

**샘플 데이터:**
```json
{
  "patientId": "patient-normal-002",
  "location": {
    "latitude": 37.5700,
    "longitude": 126.9800,
    "timestamp": "2025-11-15T07:00:00Z",
    "accuracy": 10.0,
    "speed": 1.3,
    "heading": 90.0
  },
  "history": [
    // 5분간의 이동 이력 (60개 샘플)
    // 집(37.5665, 126.9780) → 공원(37.5700, 126.9800)
  ]
}
```

**예상 결과:**
- `riskScore`: 0.0 ~ 0.3 (low)
- `riskLevel`: "low"
- `isAnomaly`: false

---

### 2.2 정상 패턴 데이터 생성 규칙

**Python 코드:**
```python
import numpy as np
from datetime import datetime, timedelta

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
            "latitude": center_lat + lat_offset,
            "longitude": center_lon + lon_offset,
            "timestamp": (base_time + timedelta(seconds=i * interval_seconds)).isoformat() + "Z",
            "accuracy": np.random.uniform(5.0, 15.0),
            "speed": np.random.uniform(0.5, 2.0),
            "heading": np.degrees(angle) % 360,
            "batteryLevel": np.random.uniform(80, 100),
        })
    
    return locations
```

---

## 3. 비정상 패턴 데이터

### 3.1 배회 패턴

#### 3.1.1 무작위 방향 이동

**특징:**
- 방향이 자주 변경됨
- 속도 변화가 큼
- 일정한 패턴 없음

**샘플 데이터:**
```json
{
  "patientId": "patient-anomaly-001",
  "location": {
    "latitude": 37.5800,
    "longitude": 126.9900,
    "timestamp": "2025-11-15T10:00:00Z",
    "accuracy": 10.0,
    "speed": 3.5,
    "heading": 180.0
  },
  "history": [
    {
      "latitude": 37.5750,
      "longitude": 126.9850,
      "timestamp": "2025-11-15T09:59:55Z",
      "accuracy": 10.0,
      "speed": 2.0,
      "heading": 90.0
    },
    {
      "latitude": 37.5700,
      "longitude": 126.9800,
      "timestamp": "2025-11-15T09:59:50Z",
      "accuracy": 10.0,
      "speed": 1.5,
      "heading": 270.0
    }
    // ... 방향이 자주 변경되는 패턴
  ]
}
```

**예상 결과:**
- `riskScore`: 0.6 ~ 0.8 (high)
- `riskLevel`: "high"
- `isAnomaly`: true

---

#### 3.1.2 빠른 속도 이동

**특징:**
- 속도가 5 m/s 이상 (비정상적으로 빠름)
- 일정한 방향으로 장거리 이동

**샘플 데이터:**
```json
{
  "patientId": "patient-anomaly-002",
  "location": {
    "latitude": 37.6000,
    "longitude": 127.0000,
    "timestamp": "2025-11-15T10:00:00Z",
    "accuracy": 10.0,
    "speed": 6.0,
    "heading": 90.0
  },
  "history": [
    // 5분간 빠른 속도로 이동하는 패턴
    // 속도: 5.0 ~ 7.0 m/s
  ]
}
```

**예상 결과:**
- `riskScore`: 0.7 ~ 0.9 (high/critical)
- `riskLevel`: "high" 또는 "critical"
- `isAnomaly`: true

---

#### 3.1.3 집에서 멀리 이동

**특징:**
- 집(기준점)에서 1km 이상 떨어진 위치
- 평소와 다른 경로

**샘플 데이터:**
```json
{
  "patientId": "patient-anomaly-003",
  "location": {
    "latitude": 37.6000,  // 집에서 3.7km 떨어진 위치
    "longitude": 127.0000,
    "timestamp": "2025-11-15T10:00:00Z",
    "accuracy": 10.0,
    "speed": 2.0,
    "heading": 90.0
  },
  "history": [
    // 집(37.5665, 126.9780)에서 멀어지는 패턴
  ]
}
```

**예상 결과:**
- `riskScore`: 0.6 ~ 0.8 (high)
- `riskLevel`: "high"
- `isAnomaly`: true

---

### 3.2 비정상 패턴 데이터 생성 규칙

**Python 코드:**
```python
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
            "latitude": current_lat,
            "longitude": current_lon,
            "timestamp": (base_time + timedelta(seconds=i * interval_seconds)).isoformat() + "Z",
            "accuracy": np.random.uniform(5.0, 15.0),
            "speed": speed,
            "heading": np.degrees(angle) % 360,
            "batteryLevel": np.random.uniform(50, 80),
        })
    
    return locations
```

---

## 4. 엣지 케이스 데이터

### 4.1 결측치 데이터

#### 4.1.1 일부 필드 누락

**샘플 데이터:**
```json
{
  "patientId": "patient-edge-001",
  "location": {
    "latitude": 37.5665,
    "longitude": 126.9780,
    "timestamp": "2025-11-15T10:00:00Z"
    // speed, heading, accuracy 누락
  },
  "history": []
}
```

**예상 동작:**
- 결측치 자동 보정
- 기본값 사용 (speed: 0, heading: 0, accuracy: 1000)

---

#### 4.1.2 타임스탬프 누락

**샘플 데이터:**
```json
{
  "patientId": "patient-edge-002",
  "location": {
    "latitude": 37.5665,
    "longitude": 126.9780
    // timestamp 누락
  }
}
```

**예상 동작:**
- 400 Bad Request (필수 필드 누락)

---

### 4.2 경계값 데이터

#### 4.2.1 최대/최소 좌표

**샘플 데이터:**
```json
{
  "patientId": "patient-edge-003",
  "location": {
    "latitude": 90.0,  // 최대 위도
    "longitude": 180.0,  // 최대 경도
    "timestamp": "2025-11-15T10:00:00Z"
  }
}
```

**예상 동작:**
- 유효성 검증 통과
- 정상 처리

---

#### 4.2.2 최대 속도

**샘플 데이터:**
```json
{
  "patientId": "patient-edge-004",
  "location": {
    "latitude": 37.5665,
    "longitude": 126.9780,
    "timestamp": "2025-11-15T10:00:00Z",
    "speed": 50.0  // 매우 빠른 속도
  }
}
```

**예상 동작:**
- 정규화 처리 (speed / 50.0)
- 위험 점수 증가 가능

---

### 4.3 빈 이력 데이터

**샘플 데이터:**
```json
{
  "patientId": "patient-edge-005",
  "location": {
    "latitude": 37.5665,
    "longitude": 126.9780,
    "timestamp": "2025-11-15T10:00:00Z"
  },
  "includeHistory": true,
  "history": []  // 빈 이력
}
```

**예상 동작:**
- 현재 위치만으로 예측
- 패딩 적용 (현재 위치 값 반복)

---

## 5. 테스트 데이터 생성 스크립트

### 5.1 전체 테스트 데이터셋 생성

**파일:** `scripts/generate_test_data.py`

```python
"""
테스트 데이터셋 생성 스크립트
"""
import json
import numpy as np
from datetime import datetime, timedelta
from pathlib import Path

def generate_test_dataset(output_dir: str = "tests/data"):
    """전체 테스트 데이터셋 생성"""
    output_path = Path(output_dir)
    output_path.mkdir(parents=True, exist_ok=True)
    
    # 1. 정상 패턴 데이터 (100개)
    normal_data = []
    for i in range(100):
        data = generate_normal_pattern(
            center_lat=37.5665 + np.random.uniform(-0.01, 0.01),
            center_lon=126.9780 + np.random.uniform(-0.01, 0.01),
        )
        normal_data.append({
            "patientId": f"patient-normal-{i:03d}",
            "location": data[-1],
            "history": data[:-1],
        })
    
    # 2. 비정상 패턴 데이터 (50개)
    anomaly_data = []
    for i in range(50):
        data = generate_anomaly_pattern(
            center_lat=37.5665,
            center_lon=126.9780,
        )
        anomaly_data.append({
            "patientId": f"patient-anomaly-{i:03d}",
            "location": data[-1],
            "history": data[:-1],
        })
    
    # 3. 엣지 케이스 데이터 (30개)
    edge_cases = generate_edge_cases()
    
    # 저장
    with open(output_path / "normal_patterns.json", "w", encoding="utf-8") as f:
        json.dump(normal_data, f, indent=2, ensure_ascii=False)
    
    with open(output_path / "anomaly_patterns.json", "w", encoding="utf-8") as f:
        json.dump(anomaly_data, f, indent=2, ensure_ascii=False)
    
    with open(output_path / "edge_cases.json", "w", encoding="utf-8") as f:
        json.dump(edge_cases, f, indent=2, ensure_ascii=False)
    
    print(f"테스트 데이터셋 생성 완료: {output_dir}")
    print(f"- 정상 패턴: {len(normal_data)}개")
    print(f"- 비정상 패턴: {len(anomaly_data)}개")
    print(f"- 엣지 케이스: {len(edge_cases)}개")

if __name__ == "__main__":
    generate_test_dataset()
```

---

### 5.2 사용 방법

```bash
# 테스트 데이터 생성
python scripts/generate_test_data.py

# 생성된 데이터 확인
ls tests/data/
# normal_patterns.json
# anomaly_patterns.json
# edge_cases.json
```

---

## 6. 데이터 검증

### 6.1 데이터 검증 규칙

**Python 코드:**
```python
def validate_location_data(data: dict) -> tuple[bool, str]:
    """
    위치 데이터 검증
    
    Returns:
        (is_valid, error_message)
    """
    # 필수 필드 확인
    required_fields = ["latitude", "longitude", "timestamp"]
    for field in required_fields:
        if field not in data:
            return False, f"필수 필드 누락: {field}"
    
    # 위도 범위 확인
    if not (-90 <= data["latitude"] <= 90):
        return False, f"위도 범위 초과: {data['latitude']}"
    
    # 경도 범위 확인
    if not (-180 <= data["longitude"] <= 180):
        return False, f"경도 범위 초과: {data['longitude']}"
    
    # 타임스탬프 형식 확인
    try:
        datetime.fromisoformat(data["timestamp"].replace("Z", "+00:00"))
    except ValueError:
        return False, f"잘못된 타임스탬프 형식: {data['timestamp']}"
    
    # 선택 필드 범위 확인
    if "accuracy" in data and not (0 <= data["accuracy"] <= 1000):
        return False, f"정확도 범위 초과: {data['accuracy']}"
    
    if "speed" in data and data["speed"] < 0:
        return False, f"속도는 0 이상이어야 함: {data['speed']}"
    
    if "heading" in data and not (0 <= data["heading"] <= 360):
        return False, f"방향 범위 초과: {data['heading']}"
    
    return True, ""
```

---

### 6.2 테스트 데이터 검증

**pytest 테스트:**
```python
import pytest
from scripts.generate_test_data import generate_normal_pattern, generate_anomaly_pattern
from scripts.validate_data import validate_location_data

def test_normal_pattern_data():
    """정상 패턴 데이터 검증"""
    data = generate_normal_pattern()
    
    for location in data:
        is_valid, error = validate_location_data(location)
        assert is_valid, f"검증 실패: {error}"

def test_anomaly_pattern_data():
    """비정상 패턴 데이터 검증"""
    data = generate_anomaly_pattern()
    
    for location in data:
        is_valid, error = validate_location_data(location)
        assert is_valid, f"검증 실패: {error}"
```

---

## 7. 테스트 데이터 사용 예시

### 7.1 API 테스트

```python
import pytest
import json
from httpx import AsyncClient
from app.main import app

@pytest.mark.asyncio
async def test_predict_with_normal_pattern(client: AsyncClient):
    """정상 패턴으로 예측 테스트"""
    with open("tests/data/normal_patterns.json", "r", encoding="utf-8") as f:
        test_data = json.load(f)[0]
    
    response = await client.post("/api/v1/predict", json=test_data)
    
    assert response.status_code == 200
    result = response.json()
    
    assert result["success"] == True
    assert 0.0 <= result["prediction"]["riskScore"] <= 1.0
    assert result["prediction"]["riskLevel"] in ["low", "medium", "high", "critical"]

@pytest.mark.asyncio
async def test_predict_with_anomaly_pattern(client: AsyncClient):
    """비정상 패턴으로 예측 테스트"""
    with open("tests/data/anomaly_patterns.json", "r", encoding="utf-8") as f:
        test_data = json.load(f)[0]
    
    response = await client.post("/api/v1/predict", json=test_data)
    
    assert response.status_code == 200
    result = response.json()
    
    assert result["success"] == True
    # 비정상 패턴이므로 위험 점수가 높아야 함
    assert result["prediction"]["riskScore"] >= 0.5
    assert result["prediction"]["isAnomaly"] == True
```

---

## 8. 데이터셋 통계

### 8.1 데이터 분포

| 카테고리 | 샘플 수 | 위험 점수 범위 | 비고 |
|---------|--------|--------------|------|
| 정상 패턴 | 100 | 0.0 ~ 0.3 | 일상적인 이동 |
| 비정상 패턴 | 50 | 0.6 ~ 1.0 | 배회 및 이상 패턴 |
| 엣지 케이스 | 30 | - | 결측치, 경계값 |

### 8.2 데이터 특성

**정상 패턴:**
- 평균 속도: 1.2 m/s
- 평균 이동 거리: 200m
- 방향 변화: 적음

**비정상 패턴:**
- 평균 속도: 3.5 m/s
- 평균 이동 거리: 800m
- 방향 변화: 많음

---

**문서 버전:** 1.0  
**최종 수정일:** 2025년 11월

