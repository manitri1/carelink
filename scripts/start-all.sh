#!/bin/bash

# CareLink 마이크로서비스 통합 시작 스크립트

echo "🚀 Starting CareLink microservices..."

# 환경 변수 확인
if [ ! -f .env.shared ]; then
    echo "⚠️  .env.shared file not found"
    echo "📝 Creating .env.shared from example..."
    if [ -f .env.shared.example ]; then
        cp .env.shared.example .env.shared
        echo "✅ Created .env.shared. Please update with your actual values."
    else
        echo "❌ .env.shared.example not found. Please create .env.shared manually."
        exit 1
    fi
fi

# 각 서비스의 환경 변수 파일 확인
services=(
    "carelink-ai-service/.env"
    "carelink-geofencing-service/.env.local"
    "carelink-emergency-service/.env.local"
)

for env_file in "${services[@]}"; do
    if [ ! -f "$env_file" ]; then
        echo "⚠️  $env_file not found"
        example_file="${env_file}.example"
        if [ -f "$example_file" ]; then
            echo "📝 Creating $env_file from example..."
            cp "$example_file" "$env_file"
            echo "✅ Created $env_file. Please update with your actual values."
        fi
    fi
done

# Docker Compose로 모든 서비스 시작
echo "🐳 Starting Docker containers..."
docker-compose up -d

# 헬스 체크 대기
echo "⏳ Waiting for services to be healthy..."
sleep 15

# 헬스 체크 실행
if [ -f "scripts/health-check.sh" ]; then
    ./scripts/health-check.sh
else
    echo "⚠️  health-check.sh not found. Skipping health checks."
fi

echo "✅ All services started"
echo ""
echo "📊 Service URLs:"
echo "  - AI Service: http://localhost:3001"
echo "  - Geo-fencing Service: http://localhost:3002"
echo "  - Emergency Service: http://localhost:3003"
echo "  - Redis: localhost:6379"
echo ""
echo "📝 To view logs: docker-compose logs -f"
echo "🛑 To stop: docker-compose down"

