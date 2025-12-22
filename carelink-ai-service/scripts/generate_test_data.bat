@echo off
REM 테스트 데이터셋 생성 스크립트 (Windows 배치 파일)

cd /d %~dp0\..

REM Python 경로 확인
where python >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo Python을 찾을 수 없습니다.
    echo Python이 설치되어 있고 PATH에 추가되어 있는지 확인하세요.
    pause
    exit /b 1
)

REM 스크립트 실행
echo 테스트 데이터셋 생성 중...
python scripts\generate_test_data_simple.py

if %ERRORLEVEL% EQU 0 (
    echo.
    echo 데이터셋 생성 완료!
) else (
    echo.
    echo 데이터셋 생성 실패!
    pause
    exit /b 1
)

pause

