#!/bin/bash

# 테스트 실행 스크립트

set -e

echo "🧪 CareLink AI Service 테스트 실행"
echo "=================================="

# 가상 환경 확인
if [ ! -d "CareLink" ]; then
    echo "❌ 가상 환경이 없습니다. 생성 중..."
    python -m venv CareLink
fi

# 가상 환경 활성화
source CareLink/bin/activate

# 의존성 설치
echo "📦 의존성 설치 중..."
pip install -r requirements.txt

# 테스트 실행
echo "🚀 테스트 실행 중..."
pytest "$@"

echo "✅ 테스트 완료"

