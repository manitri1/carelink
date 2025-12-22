@echo off
chcp 65001 >nul 2>&1
REM 시뮬레이션 데이터 정리 스크립트 (Windows)

echo ============================================================
echo 시뮬레이션 데이터 정리 스크립트
echo ============================================================
echo.

REM 환경 변수 확인
if not exist ".env.local" (
    echo [경고] .env.local 파일이 없습니다.
    echo Supabase 설정을 확인하세요.
    pause
    exit /b 1
)

echo [1단계] 시뮬레이션 데이터 확인 중...
echo.
echo 다음 SQL을 Supabase SQL Editor에서 실행하여 확인하세요:
echo   scripts\check_simulation_data.sql
echo.
echo 또는 TypeScript 스크립트를 실행하세요:
echo   npx tsx scripts\cleanup_simulation_data.ts
echo.

pause

