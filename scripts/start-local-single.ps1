# CareLink Microservices Local Execution Script (Single Terminal)
# UTF-8 Encoding Setup
$PSDefaultParameterValues['*:Encoding'] = 'utf8'
[Console]::InputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
$env:PYTHONIOENCODING = 'utf-8'
chcp 65001 | Out-Null

Write-Host "🚀 CareLink Microservices Local Execution (Single Terminal)" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "⚠️  Note: This script runs all services in a single terminal." -ForegroundColor Yellow
Write-Host "   Each service runs as a background job, and logs may be mixed." -ForegroundColor Yellow
Write-Host "   To run in separate terminals, use start-local.ps1 instead." -ForegroundColor Yellow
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

if (-not (Test-Path $venvActivate)) {
    Write-Host "   ❌ Virtual environment not found. Please run setup-python-venv.ps1 first." -ForegroundColor Red
    exit 1
}

# AI Service Start (Background)
Write-Host ""
Write-Host "3. Starting AI Service..." -ForegroundColor Yellow
$aiServiceJob = Start-Job -ScriptBlock {
    param($aiServicePath, $venvActivate)
    $PSDefaultParameterValues['*:Encoding'] = 'utf8'
    [Console]::InputEncoding = [System.Text.Encoding]::UTF8
    [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
    $OutputEncoding = [System.Text.Encoding]::UTF8
    chcp 65001 | Out-Null
    Set-Location $aiServicePath
    & $venvActivate
    uvicorn app.main:app --reload --host 0.0.0.0 --port 3001
} -ArgumentList $aiServicePath, $venvActivate
Write-Host "   ✅ AI Service has been started in background. (Job ID: $($aiServiceJob.Id))" -ForegroundColor Green
Write-Host "      URL: http://localhost:3001" -ForegroundColor Gray

# Geo-fencing Service Dependencies Check
Write-Host ""
Write-Host "4. Checking Geo-fencing Service..." -ForegroundColor Yellow
$geoServicePath = Join-Path $rootPath "carelink-geofencing-service"
if (-not (Test-Path (Join-Path $geoServicePath "node_modules"))) {
    Write-Host "   📝 Installing dependencies..." -ForegroundColor Yellow
    Push-Location $geoServicePath
    npm install | Out-Null
    Pop-Location
}

# Geo-fencing Service Start (Background)
Write-Host "   Starting..." -ForegroundColor Yellow
$geoServiceJob = Start-Job -ScriptBlock {
    param($geoServicePath)
    $PSDefaultParameterValues['*:Encoding'] = 'utf8'
    [Console]::InputEncoding = [System.Text.Encoding]::UTF8
    [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
    $OutputEncoding = [System.Text.Encoding]::UTF8
    chcp 65001 | Out-Null
    Set-Location $geoServicePath
    npm run dev
} -ArgumentList $geoServicePath
Write-Host "   ✅ Geo-fencing Service has been started in background. (Job ID: $($geoServiceJob.Id))" -ForegroundColor Green
Write-Host "      URL: http://localhost:3002" -ForegroundColor Gray

# Emergency Service Dependencies Check
Write-Host ""
Write-Host "5. Checking Emergency Service..." -ForegroundColor Yellow
$emergencyServicePath = Join-Path $rootPath "carelink-emergency-service"
if (-not (Test-Path (Join-Path $emergencyServicePath "node_modules"))) {
    Write-Host "   📝 Installing dependencies..." -ForegroundColor Yellow
    Push-Location $emergencyServicePath
    npm install | Out-Null
    Pop-Location
}

# Emergency Service Start (Background)
Write-Host "   Starting..." -ForegroundColor Yellow
$emergencyServiceJob = Start-Job -ScriptBlock {
    param($emergencyServicePath)
    $PSDefaultParameterValues['*:Encoding'] = 'utf8'
    [Console]::InputEncoding = [System.Text.Encoding]::UTF8
    [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
    $OutputEncoding = [System.Text.Encoding]::UTF8
    chcp 65001 | Out-Null
    Set-Location $emergencyServicePath
    npm run dev
} -ArgumentList $emergencyServicePath
Write-Host "   ✅ Emergency Service has been started in background. (Job ID: $($emergencyServiceJob.Id))" -ForegroundColor Green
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
Write-Host "Background Job Management:" -ForegroundColor Cyan
Write-Host "  - Check jobs: Get-Job" -ForegroundColor Gray
Write-Host "  - Check logs: Receive-Job -Id <JobId>" -ForegroundColor Gray
Write-Host "  - Stop job: Stop-Job -Id <JobId>" -ForegroundColor Gray
Write-Host "  - Stop all jobs: Get-Job | Stop-Job" -ForegroundColor Gray
Write-Host ""
Write-Host "Service Shutdown:" -ForegroundColor Yellow
Write-Host "  Get-Job | Stop-Job; Get-Job | Remove-Job" -ForegroundColor White
Write-Host ""
Write-Host "⚠️  To check logs, run the following commands in a separate terminal:" -ForegroundColor Yellow
Write-Host "  Receive-Job -Id $($aiServiceJob.Id) -Keep" -ForegroundColor Gray
Write-Host "  Receive-Job -Id $($geoServiceJob.Id) -Keep" -ForegroundColor Gray
Write-Host "  Receive-Job -Id $($emergencyServiceJob.Id) -Keep" -ForegroundColor Gray

# Save job IDs to file (for later shutdown)
$jobsFile = Join-Path $rootPath ".local-jobs.txt"
@($aiServiceJob.Id, $geoServiceJob.Id, $emergencyServiceJob.Id) | Out-File $jobsFile -Encoding UTF8

Write-Host ""
Write-Host "Job IDs have been saved to $jobsFile" -ForegroundColor Gray
