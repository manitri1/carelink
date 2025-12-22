#!/bin/bash

# CareLink 마이크로서비스 헬스 체크 스크립트

echo "🏥 Health Check for CareLink Microservices"
echo "=========================================="
echo ""

# 헬스 체크 함수
check_service() {
    local url=$1
    local name=$2
    
    if curl -f -s "$url" > /dev/null 2>&1; then
        echo "✅ $name: Healthy"
        return 0
    else
        echo "❌ $name: Unhealthy"
        return 1
    fi
}

# 서비스 목록
services=(
    "http://localhost:3001/health:AI Service"
    "http://localhost:3002/api/v1/health:Geo-fencing Service"
    "http://localhost:3003/api/v1/health:Emergency Service"
)

# Redis 체크
if redis-cli -h localhost ping > /dev/null 2>&1; then
    echo "✅ Redis: Healthy"
else
    echo "❌ Redis: Unhealthy"
fi

echo ""

# 각 서비스 헬스 체크
failed=0
for service in "${services[@]}"; do
    IFS=':' read -r url name <<< "$service"
    if ! check_service "$url" "$name"; then
        failed=$((failed + 1))
    fi
done

echo ""
echo "=========================================="

if [ $failed -eq 0 ]; then
    echo "✅ All services are healthy"
    exit 0
else
    echo "❌ $failed service(s) are unhealthy"
    exit 1
fi

