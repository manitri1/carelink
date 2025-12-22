# AI 서비스 재시작 스크립트
# 변경 사항을 반영하기 위해 AI 서비스를 재시작합니다.

$ErrorActionPreference = "Stop"

Write-Host "🔄 AI 서비스 재시작 중..." -ForegroundColor Yellow

# 루트 경로 설정
$rootPath = Split-Path -Parent $PSScriptRoot
$aiServicePath = Join-Path $rootPath "carelink-ai-service"

# 1. 실행 중인 AI 서비스 프로세스 종료
Write-Host ""
Write-Host "1. 실행 중인 AI 서비스 종료 중..." -ForegroundColor Yellow

# uvicorn 프로세스 찾기 및 종료
$uvicornProcesses = Get-Process -Name "python" -ErrorAction SilentlyContinue | Where-Object {
    $_.CommandLine -like "*uvicorn*app.main:app*" -or
    $_.CommandLine -like "*python*m*uvicorn*"
}

if ($uvicornProcesses) {
    foreach ($proc in $uvicornProcesses) {
        Write-Host "   종료 중: PID $($proc.Id)" -ForegroundColor Gray
        Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
    }
    Start-Sleep -Seconds 2
    Write-Host "   ✅ AI 서비스 프로세스 종료 완료" -ForegroundColor Green
} else {
    Write-Host "   ℹ️  실행 중인 AI 서비스 프로세스가 없습니다." -ForegroundColor Gray
}

# 2. 가상환경 확인
Write-Host ""
Write-Host "2. 가상환경 확인 중..." -ForegroundColor Yellow
$venvPath = Join-Path $aiServicePath "CareLink"
$venvActivate = Join-Path $venvPath "Scripts\Activate.ps1"

if (-not (Test-Path $venvActivate)) {
    Write-Host "   ❌ Virtual environment not found. Please run setup-python-venv.ps1 first." -ForegroundColor Red
    exit 1
}
Write-Host "   ✅ Virtual environment exists." -ForegroundColor Green

# 3. 환경 변수 확인
Write-Host ""
Write-Host "3. 환경 변수 확인 중..." -ForegroundColor Yellow
$envFile = Join-Path $aiServicePath ".env"
if (Test-Path $envFile) {
    Write-Host "   ✅ .env 파일이 존재합니다." -ForegroundColor Green
    
    # Supabase 설정 확인
    $envContent = Get-Content $envFile -Raw
    if ($envContent -match "SUPABASE_URL" -and $envContent -match "SUPABASE_KEY") {
        Write-Host "   ✅ Supabase 설정이 있습니다." -ForegroundColor Green
    } else {
        Write-Host "   ⚠️  Supabase 설정이 없습니다. SUPABASE_URL과 SUPABASE_KEY를 .env 파일에 추가하세요." -ForegroundColor Yellow
    }
} else {
    Write-Host "   ⚠️  .env 파일이 없습니다. 생성 중..." -ForegroundColor Yellow
    $envExample = Join-Path $aiServicePath ".env.example"
    if (Test-Path $envExample) {
        Copy-Item $envExample $envFile
        Write-Host "   ✅ .env 파일을 생성했습니다. SUPABASE_URL과 SUPABASE_KEY를 설정하세요." -ForegroundColor Green
    } else {
        Write-Host "   ⚠️  .env.example 파일이 없습니다. 수동으로 .env 파일을 생성하세요." -ForegroundColor Yellow
    }
}

# 4. AI 서비스 재시작
Write-Host ""
Write-Host "4. AI 서비스 시작 중..." -ForegroundColor Yellow
$encodingSetup = "[Console]::InputEncoding = [System.Text.Encoding]::UTF8; [Console]::OutputEncoding = [System.Text.Encoding]::UTF8; `$OutputEncoding = [System.Text.Encoding]::UTF8; chcp 65001 | Out-Null;"
$aiServiceCommand = "$encodingSetup cd '$aiServicePath'; .\CareLink\Scripts\Activate.ps1; python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 3001"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $aiServiceCommand
Write-Host "   ✅ AI 서비스가 새 창에서 시작되었습니다." -ForegroundColor Green
Write-Host "      URL: http://localhost:3001" -ForegroundColor Gray
Write-Host "      API 문서: http://localhost:3001/docs" -ForegroundColor Gray

Write-Host ""
Write-Host "✅ AI 서비스 재시작 완료!" -ForegroundColor Green
Write-Host ""
Write-Host "📝 참고 사항:" -ForegroundColor Cyan
Write-Host "   - 변경된 코드는 --reload 옵션으로 자동으로 반영됩니다." -ForegroundColor Gray
Write-Host "   - Supabase 설정이 없다면 .env 파일에 다음을 추가하세요:" -ForegroundColor Gray
Write-Host "     SUPABASE_URL=your_supabase_url" -ForegroundColor Gray
Write-Host "     SUPABASE_KEY=your_supabase_key" -ForegroundColor Gray

