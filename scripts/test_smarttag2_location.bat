@echo off
chcp 65001 >nul 2>&1
REM Smart Tag2 Location Data Collection Test Script (Windows)

setlocal enabledelayedexpansion

REM 기본값 설정
set DEVICE_ID=RF7Y9B6RCFXAMB
set DURATION=600
set INTERVAL=5
set API_URL=http://localhost:3000/api/location/receive
set OUTPUT=results\location_test.json

REM 인자 파싱
:parse_args
if "%~1"=="" goto :run_test
if "%~1"=="--device-id" (
    set DEVICE_ID=%~2
    shift
    shift
    goto :parse_args
)
if "%~1"=="--duration" (
    set DURATION=%~2
    shift
    shift
    goto :parse_args
)
if "%~1"=="--interval" (
    set INTERVAL=%~2
    shift
    shift
    goto :parse_args
)
if "%~1"=="--api-url" (
    set API_URL=%~2
    shift
    shift
    goto :parse_args
)
if "%~1"=="--output" (
    set OUTPUT=%~2
    shift
    shift
    goto :parse_args
)
shift
goto :parse_args

:run_test
echo ============================================================
echo Smart Tag2 Location Data Collection Test
echo ============================================================
echo.
echo Device ID: %DEVICE_ID%
echo Duration: %DURATION% seconds
echo Interval: %INTERVAL% seconds
echo API URL: %API_URL%
echo Output File: %OUTPUT%
echo.

REM Python 스크립트 실행
python scripts\test_smarttag2_location.py --device-id "%DEVICE_ID%" --duration %DURATION% --interval %INTERVAL% --api-url "%API_URL%" --output "%OUTPUT%"

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ============================================================
    echo Test completed successfully.
    echo ============================================================
) else (
    echo.
    echo ============================================================
    echo An error occurred during the test.
    echo ============================================================
)

pause

