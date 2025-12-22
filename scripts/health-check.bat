@echo off
chcp 65001 >nul 2>&1
REM CareLink 마이크로서비스 헬스 체크 스크립트 (Windows)

echo 🏥 Health Check for CareLink Microservices
echo ==========================================
echo.

REM AI Service 체크
curl -f -s http://localhost:8000/health > nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ AI Service: Healthy
) else (
    echo ❌ AI Service: Unhealthy
    set failed=1
)

REM Geo-fencing Service 체크
curl -f -s http://localhost:3001/api/v1/health > nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ Geo-fencing Service: Healthy
) else (
    echo ❌ Geo-fencing Service: Unhealthy
    set failed=1
)

REM Emergency Service 체크
curl -f -s http://localhost:3002/api/v1/health > nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ Emergency Service: Healthy
) else (
    echo ❌ Emergency Service: Unhealthy
    set failed=1
)

echo.
echo ==========================================

if defined failed (
    echo ❌ Some services are unhealthy
    exit /b 1
) else (
    echo ✅ All services are healthy
    exit /b 0
)

