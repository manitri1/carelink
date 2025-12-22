@echo off
REM 테스트 데이터 생성 스크립트 (Windows)

echo ========================================
echo CareLink Geo-fencing Service
echo 테스트 데이터 생성
echo ========================================
echo.

cd /d %~dp0\..

echo 현재 디렉토리: %CD%
echo.

echo 테스트 데이터 생성 중...
call npm run generate:test-data

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================
    echo 테스트 데이터 생성 완료!
    echo ========================================
    echo.
    echo 생성된 파일:
    echo - tests/data/circle_geofences.json
    echo - tests/data/polygon_geofences.json
    echo - tests/data/location_data_inside.json
    echo - tests/data/location_data_outside.json
    echo - tests/data/edge_cases.json
    echo.
) else (
    echo.
    echo ========================================
    echo 오류 발생!
    echo ========================================
    echo.
    exit /b 1
)

pause

