# 테스트 디렉토리

이 디렉토리에는 CareLink AI Service의 모든 테스트 파일이 포함되어 있습니다.

## 디렉토리 구조

```
tests/
├── __init__.py
├── conftest.py              # pytest 설정 및 공통 픽스처
├── unit/                    # 단위 테스트
│   ├── test_preprocessing.py
│   ├── test_lstm_model.py
│   └── test_isolation_forest.py
├── integration/              # 통합 테스트
│   ├── test_prediction_pipeline.py
│   └── test_event_subscriber.py
├── api/                     # API 테스트
│   ├── test_predict.py
│   └── test_models.py
└── performance/             # 성능 테스트
    └── test_latency.py
```

## 테스트 실행

### 전체 테스트 실행

```bash
pytest
```

### 특정 카테고리 테스트

```bash
# 단위 테스트만
pytest tests/unit/

# 통합 테스트만
pytest tests/integration/

# API 테스트만
pytest tests/api/
```

### 커버리지 포함

```bash
pytest --cov=app --cov-report=html
```

## 테스트 마커

테스트는 마커로 분류됩니다:

- `@pytest.mark.unit` - 단위 테스트
- `@pytest.mark.integration` - 통합 테스트
- `@pytest.mark.api` - API 테스트
- `@pytest.mark.performance` - 성능 테스트
- `@pytest.mark.slow` - 느린 테스트

마커별 실행:

```bash
pytest -m unit
pytest -m integration
pytest -m api
```

## 참고

자세한 내용은 [테스트 가이드](../doc/TESTING_GUIDE.md)를 참조하세요.

