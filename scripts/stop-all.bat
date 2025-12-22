@echo off
chcp 65001 >nul 2>&1
REM CareLink 마이크로서비스 통합 중지 스크립트 (Windows)

echo 🛑 Stopping CareLink microservices...

docker-compose down

echo ✅ All services stopped

