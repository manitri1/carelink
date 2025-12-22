#!/bin/bash
# 테스트 데이터 생성 스크립트 (Linux/Mac)

echo "========================================"
echo "CareLink Geo-fencing Service"
echo "테스트 데이터 생성"
echo "========================================"
echo ""

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR/.."

echo "현재 디렉토리: $(pwd)"
echo ""

echo "테스트 데이터 생성 중..."
npm run generate:test-data

if [ $? -eq 0 ]; then
    echo ""
    echo "========================================"
    echo "테스트 데이터 생성 완료!"
    echo "========================================"
    echo ""
    echo "생성된 파일:"
    echo "- tests/data/circle_geofences.json"
    echo "- tests/data/polygon_geofences.json"
    echo "- tests/data/location_data_inside.json"
    echo "- tests/data/location_data_outside.json"
    echo "- tests/data/edge_cases.json"
    echo ""
else
    echo ""
    echo "========================================"
    echo "오류 발생!"
    echo "========================================"
    echo ""
    exit 1
fi

