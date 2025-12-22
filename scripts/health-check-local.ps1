# Local Service Health Check Script
# UTF-8 Encoding Setup
$PSDefaultParameterValues['*:Encoding'] = 'utf8'
[Console]::InputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
chcp 65001 | Out-Null

Write-Host "🏥 Local Service Health Check" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$allHealthy = $true

# AI Service
Write-Host "1. Checking AI Service..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:3001/health" -UseBasicParsing -TimeoutSec 2 -ErrorAction Stop
    if ($response.StatusCode -eq 200) {
        Write-Host "   ✅ AI Service: Healthy" -ForegroundColor Green
    } else {
        Write-Host "   ❌ AI Service: Unhealthy (Status: $($response.StatusCode))" -ForegroundColor Red
        $allHealthy = $false
    }
} catch {
    Write-Host "   ❌ AI Service: Unreachable" -ForegroundColor Red
    Write-Host "      Error: $_" -ForegroundColor Gray
    $allHealthy = $false
}

# Geo-fencing Service
Write-Host ""
Write-Host "2. Checking Geo-fencing Service..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:3002/api/v1/health" -UseBasicParsing -TimeoutSec 2 -ErrorAction Stop
    if ($response.StatusCode -eq 200) {
        Write-Host "   ✅ Geo-fencing Service: Healthy" -ForegroundColor Green
    } else {
        Write-Host "   ❌ Geo-fencing Service: Unhealthy (Status: $($response.StatusCode))" -ForegroundColor Red
        $allHealthy = $false
    }
} catch {
    Write-Host "   ❌ Geo-fencing Service: Unreachable" -ForegroundColor Red
    Write-Host "      Error: $_" -ForegroundColor Gray
    $allHealthy = $false
}

# Emergency Service
Write-Host ""
Write-Host "3. Checking Emergency Service..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:3002/api/v1/health" -UseBasicParsing -TimeoutSec 2 -ErrorAction Stop
    if ($response.StatusCode -eq 200) {
        Write-Host "   ✅ Emergency Service: Healthy" -ForegroundColor Green
    } else {
        Write-Host "   ❌ Emergency Service: Unhealthy (Status: $($response.StatusCode))" -ForegroundColor Red
        $allHealthy = $false
    }
} catch {
    Write-Host "   ❌ Emergency Service: Unreachable" -ForegroundColor Red
    Write-Host "      Error: $_" -ForegroundColor Gray
    $allHealthy = $false
}

# Redis Check (Local)
Write-Host ""
Write-Host "4. Checking Redis (Local)..." -ForegroundColor Yellow
try {
    $redisCheck = redis-cli ping 2>&1
    if ($LASTEXITCODE -eq 0 -and $redisCheck -match "PONG") {
        Write-Host "   ✅ Redis: Healthy" -ForegroundColor Green
    } else {
        Write-Host "   ❌ Redis: Unhealthy or not running" -ForegroundColor Red
        $allHealthy = $false
    }
} catch {
    Write-Host "   ❌ Redis: Not running or cannot be checked." -ForegroundColor Red
    Write-Host "      Please ensure Redis is installed and running locally." -ForegroundColor Yellow
    $allHealthy = $false
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan

if ($allHealthy) {
    Write-Host "✅ All services are healthy!" -ForegroundColor Green
    exit 0
} else {
    Write-Host "❌ Some services have issues." -ForegroundColor Red
    exit 1
}
