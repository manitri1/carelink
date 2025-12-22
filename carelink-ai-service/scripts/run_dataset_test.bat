@echo off
REM 테스트 데이터셋 테스트 실행 스크립트 (Windows)

echo ========================================
echo CareLink AI Service - 테스트 실행
echo ========================================
echo.

REM conda 환경 활성화
call conda activate CareLink
if errorlevel 1 (
    echo 경고: conda 환경 활성화 실패. Python이 PATH에 있는지 확인하세요.
)

REM 현재 디렉토리 확인
cd /d "%~dp0\.."
echo 현재 디렉토리: %CD%
echo.

REM 서버 연결 확인
echo 서버 연결 확인 중...
curl -s http://localhost:8000/health >nul 2>&1
if errorlevel 1 (
    echo.
    echo ========================================
    echo 경고: 서버에 연결할 수 없습니다!
    echo ========================================
    echo.
    echo 서버를 먼저 실행하세요:
    echo   uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
    echo.
    pause
    exit /b 1
)

echo 서버가 실행 중입니다.
echo.

REM 테스트 실행
echo 테스트 실행 중...
python scripts/run_dataset_test.py

if errorlevel 1 (
    echo.
    echo ========================================
    echo 테스트 실행 실패
    echo ========================================
    echo.
    pause
    exit /b 1
)

echo.
echo ========================================
echo 테스트 완료!
echo ========================================
echo 리포트 파일: tests\test_report.md
echo.
pause

