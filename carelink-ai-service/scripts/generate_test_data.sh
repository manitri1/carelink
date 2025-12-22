#!/bin/bash
# 테스트 데이터셋 생성 스크립트 (Linux/Mac)

cd "$(dirname "$0")/.."

# Python 경로 확인
if ! command -v python3 &> /dev/null; then
    if ! command -v python &> /dev/null; then
        echo "Python을 찾을 수 없습니다."
        echo "Python이 설치되어 있는지 확인하세요."
        exit 1
    else
        PYTHON_CMD=python
    fi
else
    PYTHON_CMD=python3
fi

# 스크립트 실행
echo "테스트 데이터셋 생성 중..."
$PYTHON_CMD scripts/generate_test_data_simple.py

if [ $? -eq 0 ]; then
    echo ""
    echo "데이터셋 생성 완료!"
else
    echo ""
    echo "데이터셋 생성 실패!"
    exit 1
fi

