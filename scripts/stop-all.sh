#!/bin/bash

# CareLink 마이크로서비스 통합 중지 스크립트

echo "🛑 Stopping CareLink microservices..."

docker-compose down

echo "✅ All services stopped"

