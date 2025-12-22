.PHONY: install test test-unit test-integration test-api test-cov clean run dev

# 가상 환경 설정
venv:
	python -m venv venv
	./venv/bin/pip install -r requirements.txt

# 의존성 설치
install:
	pip install -r requirements.txt

# 전체 테스트 실행
test:
	pytest

# 단위 테스트만
test-unit:
	pytest tests/unit/

# 통합 테스트만
test-integration:
	pytest tests/integration/

# API 테스트만
test-api:
	pytest tests/api/

# 커버리지 포함 테스트
test-cov:
	pytest --cov=app --cov-report=html --cov-report=term-missing

# 정리
clean:
	find . -type d -name __pycache__ -exec rm -r {} +
	find . -type f -name "*.pyc" -delete
	find . -type f -name "*.pyo" -delete
	find . -type d -name "*.egg-info" -exec rm -r {} +
	find . -type d -name ".pytest_cache" -exec rm -r {} +
	find . -type d -name ".coverage" -exec rm -r {} +
	rm -rf htmlcov/

# 개발 서버 실행
dev:
	uvicorn app.main:app --reload --host 0.0.0.0 --port 3001

# 프로덕션 서버 실행
run:
	uvicorn app.main:app --host 0.0.0.0 --port 3001

