# 테스트 데이터셋

이 디렉토리에는 CareLink AI Service의 테스트 데이터셋이 포함되어 있습니다.

## 데이터셋 구성

| 파일명 | 설명 | 샘플 수 |
|--------|------|---------|
| `normal_patterns.json` | 정상 패턴 데이터 | 100개 |
| `anomaly_patterns.json` | 비정상 패턴 데이터 | 50개 |
| `edge_cases.json` | 엣지 케이스 데이터 | 30개 |

## 생성 방법

다음 명령어로 테스트 데이터셋을 생성할 수 있습니다:

### Windows

**방법 1: 배치 파일 사용 (권장)**
```cmd
scripts\generate_test_data.bat
```

**방법 2: Python 직접 실행**
```cmd
python scripts\generate_test_data_simple.py
```

**방법 3: 가상 환경 사용**
```cmd
venv\Scripts\activate
python scripts\generate_test_data_simple.py
```

### Linux/Mac

**방법 1: 스크립트 사용 (권장)**
```bash
chmod +x scripts/generate_test_data.sh
./scripts/generate_test_data.sh
```

**방법 2: Python 직접 실행**
```bash
python3 scripts/generate_test_data_simple.py
```

**방법 3: 가상 환경 사용**
```bash
source venv/bin/activate
python scripts/generate_test_data_simple.py
```

### 참고

- `generate_test_data_simple.py`: numpy 없이도 실행 가능한 간단한 버전
- `generate_test_data.py`: numpy를 사용하는 전체 기능 버전 (더 정확한 데이터 생성)

## 데이터 형식

각 JSON 파일은 다음 형식의 배열입니다:

```json
[
  {
    "patientId": "patient-normal-001",
    "location": {
      "latitude": 37.5665,
      "longitude": 126.9780,
      "timestamp": "2025-11-15T10:00:00Z",
      "accuracy": 10.0,
      "speed": 1.2,
      "heading": 45.0,
      "batteryLevel": 90.0
    },
    "history": [
      // 최근 위치 이력 (최대 59개)
    ],
    "includeHistory": true
  }
]
```

## 사용 예시

테스트에서 데이터셋을 사용하는 방법:

```python
import json
from pathlib import Path

# 정상 패턴 데이터 로드
with open(Path(__file__).parent / "normal_patterns.json", "r", encoding="utf-8") as f:
    normal_data = json.load(f)

# 첫 번째 샘플 사용
test_sample = normal_data[0]
```

## 참고 문서

- [테스트 데이터셋 가이드](../../doc/TEST_DATASET.md)
- [API 명세서](../../doc/API_SPECIFICATION.md)

