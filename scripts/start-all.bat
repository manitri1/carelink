@echo off
chcp 65001 >nul 2>&1
REM CareLink 마이크로서비스 통합 시작 스크립트 (Windows)

echo 🚀 Starting CareLink microservices...

REM 환경 변수 확인
if not exist .env.shared (
    echo ⚠️  .env.shared file not found
    echo 📝 Creating .env.shared from example...
    if exist .env.shared.example (
        copy .env.shared.example .env.shared
        echo ✅ Created .env.shared. Please update with your actual values.
    ) else (
        echo ❌ .env.shared.example not found. Please create .env.shared manually.
        exit /b 1
    )
)

REM Docker Compose로 모든 서비스 시작
echo 🐳 Starting Docker containers...
docker-compose up -d

REM 헬스 체크 대기
echo ⏳ Waiting for services to be healthy...
timeout /t 15 /nobreak > nul

REM 헬스 체크 실행
if exist scripts\health-check.bat (
    call scripts\health-check.bat
) else (
    echo ⚠️  health-check.bat not found. Skipping health checks.
)

echo ✅ All services started
echo.
echo 📊 Service URLs:
echo   - AI Service: http://localhost:8000
echo   - Geo-fencing Service: http://localhost:3001
echo   - Emergency Service: http://localhost:3002
echo   - Redis: localhost:6379
echo.
echo 📝 To view logs: docker-compose logs -f
echo 🛑 To stop: docker-compose down

