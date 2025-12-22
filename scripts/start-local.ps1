# CareLink Microservices Local Execution Script
# All services run locally without Docker
# UTF-8 Encoding Setup
$PSDefaultParameterValues['*:Encoding'] = 'utf8'
[Console]::InputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
chcp 65001 | Out-Null

Write-Host "🚀 CareLink Microservices Local Execution" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Path
$rootPath = Split-Path -Parent $scriptPath

# Redis Check and Start (Local)
Write-Host "1. Checking Redis (Local)..." -ForegroundColor Yellow
$redisRunning = $false

# Check if Redis is running locally
try {
    $redisCheck = redis-cli ping 2>&1
    if ($LASTEXITCODE -eq 0 -and $redisCheck -match "PONG") {
        Write-Host "   ✅ Redis is running locally." -ForegroundColor Green
        $redisRunning = $true
    }
} catch {
    # redis-cli not found or Redis not running
}

if (-not $redisRunning) {
    # Check if redis-server process is running
    $redisProcess = Get-Process -Name "redis-server" -ErrorAction SilentlyContinue
    if ($redisProcess) {
        Write-Host "   ✅ Redis server process is running." -ForegroundColor Green
        $redisRunning = $true
    } else {
        Write-Host "   ⚠️  Redis is not running. Attempting to start..." -ForegroundColor Yellow
        try {
            # Try to start redis-server
            Start-Process redis-server -WindowStyle Hidden -ErrorAction Stop
            Start-Sleep -Seconds 2
            
            # Verify it started
            $redisCheck = redis-cli ping 2>&1
            if ($LASTEXITCODE -eq 0 -and $redisCheck -match "PONG") {
                Write-Host "   ✅ Redis has been started locally." -ForegroundColor Green
                $redisRunning = $true
            } else {
                Write-Host "   ❌ Failed to start Redis. Please start Redis manually:" -ForegroundColor Red
                Write-Host "      - Install Redis for Windows" -ForegroundColor Yellow
                Write-Host "      - Or run: redis-server" -ForegroundColor Yellow
            }
        } catch {
            Write-Host "   ❌ Redis is not installed or cannot be started." -ForegroundColor Red
            Write-Host "      Please install Redis for Windows or start it manually." -ForegroundColor Yellow
            Write-Host "      Download: https://github.com/microsoftarchive/redis/releases" -ForegroundColor Gray
        }
    }
}

# AI Service Virtual Environment Check
Write-Host ""
Write-Host "2. Checking AI Service virtual environment..." -ForegroundColor Yellow
$aiServicePath = Join-Path $rootPath "carelink-ai-service"
$venvPath = Join-Path $aiServicePath "CareLink"
$venvActivate = Join-Path $venvPath "Scripts\Activate.ps1"

if (Test-Path $venvActivate) {
    Write-Host "   ✅ Virtual environment exists." -ForegroundColor Green
} else {
    Write-Host "   ⚠️  Virtual environment not found. Creating..." -ForegroundColor Yellow
    Push-Location $aiServicePath
    python -m venv CareLink
    Pop-Location
    if (Test-Path $venvActivate) {
        Write-Host "   ✅ Virtual environment has been created." -ForegroundColor Green
        Write-Host "   📝 Installing dependencies..." -ForegroundColor Yellow
        & $venvActivate
        python -m pip install --upgrade pip
        pip install -r requirements.txt
        deactivate
    }
}

# AI Service Start
Write-Host ""
Write-Host "3. Starting AI Service..." -ForegroundColor Yellow
$encodingSetup = "[Console]::InputEncoding = [System.Text.Encoding]::UTF8; [Console]::OutputEncoding = [System.Text.Encoding]::UTF8; `$OutputEncoding = [System.Text.Encoding]::UTF8; chcp 65001 | Out-Null;"
# Use python -m uvicorn instead of uvicorn directly to ensure it works even if uvicorn is not in PATH
$aiServiceCommand = "$encodingSetup cd '$aiServicePath'; .\CareLink\Scripts\Activate.ps1; python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 3001"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $aiServiceCommand
Write-Host "   ✅ AI Service has been started in a new window." -ForegroundColor Green
Write-Host "      URL: http://localhost:3001" -ForegroundColor Gray

# Geo-fencing Service Dependencies Check
Write-Host ""
Write-Host "4. Checking Geo-fencing Service..." -ForegroundColor Yellow
$geoServicePath = Join-Path $rootPath "carelink-geofencing-service"
if (-not (Test-Path (Join-Path $geoServicePath "node_modules"))) {
    Write-Host "   📝 Installing dependencies..." -ForegroundColor Yellow
    Push-Location $geoServicePath
    npm install
    Pop-Location
}

# Geo-fencing Service Start
Write-Host "   Starting..." -ForegroundColor Yellow
$encodingSetup = "[Console]::InputEncoding = [System.Text.Encoding]::UTF8; [Console]::OutputEncoding = [System.Text.Encoding]::UTF8; `$OutputEncoding = [System.Text.Encoding]::UTF8; chcp 65001 | Out-Null;"
$geoServiceCommand = "$encodingSetup cd '$geoServicePath'; npm run dev"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $geoServiceCommand
Write-Host "   ✅ Geo-fencing Service has been started in a new window." -ForegroundColor Green
Write-Host "      URL: http://localhost:3002" -ForegroundColor Gray

# Emergency Service Dependencies Check
Write-Host ""
Write-Host "5. Checking Emergency Service..." -ForegroundColor Yellow
$emergencyServicePath = Join-Path $rootPath "carelink-emergency-service"
if (-not (Test-Path (Join-Path $emergencyServicePath "node_modules"))) {
    Write-Host "   📝 Installing dependencies..." -ForegroundColor Yellow
    Push-Location $emergencyServicePath
    npm install
    Pop-Location
}

# Emergency Service Start
Write-Host "   Starting..." -ForegroundColor Yellow
$encodingSetup = "[Console]::InputEncoding = [System.Text.Encoding]::UTF8; [Console]::OutputEncoding = [System.Text.Encoding]::UTF8; `$OutputEncoding = [System.Text.Encoding]::UTF8; chcp 65001 | Out-Null;"
$emergencyServiceCommand = "$encodingSetup cd '$emergencyServicePath'; npm run dev"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $emergencyServiceCommand
Write-Host "   ✅ Emergency Service has been started in a new window." -ForegroundColor Green
Write-Host "      URL: http://localhost:3003" -ForegroundColor Gray

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "✅ All services have been started!" -ForegroundColor Green
Write-Host ""
Write-Host "Service URLs:" -ForegroundColor Cyan
Write-Host "  - AI Service: http://localhost:3001" -ForegroundColor White
Write-Host "  - Geo-fencing Service: http://localhost:3002" -ForegroundColor White
Write-Host "  - Emergency Service: http://localhost:3003" -ForegroundColor White
Write-Host ""
Write-Host "To stop each service, close the corresponding PowerShell window." -ForegroundColor Yellow
Write-Host ""
Write-Host "Health Check:" -ForegroundColor Cyan
Write-Host "  scripts\health-check-local.ps1" -ForegroundColor Gray
