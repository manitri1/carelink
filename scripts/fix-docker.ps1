# Docker Troubleshooting Script
# UTF-8 Encoding Setup
$PSDefaultParameterValues['*:Encoding'] = 'utf8'
[Console]::InputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
chcp 65001 | Out-Null

Write-Host "🔧 Docker Troubleshooting Script" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 1. Docker Desktop Process Check
Write-Host "1. Checking Docker Desktop process..." -ForegroundColor Yellow
$dockerProcess = Get-Process -Name "Docker Desktop" -ErrorAction SilentlyContinue
if ($dockerProcess) {
    Write-Host "   ✅ Docker Desktop is running." -ForegroundColor Green
    Write-Host "      PID: $($dockerProcess.Id)" -ForegroundColor Gray
} else {
    Write-Host "   ❌ Docker Desktop is not running." -ForegroundColor Red
    Write-Host "      Please start Docker Desktop." -ForegroundColor Yellow
    exit 1
}

# 2. Docker Daemon Connection Check
Write-Host ""
Write-Host "2. Checking Docker daemon connection..." -ForegroundColor Yellow
try {
    $dockerInfo = docker ps 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "   ✅ Connected to Docker daemon." -ForegroundColor Green
    } else {
        Write-Host "   ❌ Cannot connect to Docker daemon." -ForegroundColor Red
        Write-Host "      Error: $dockerInfo" -ForegroundColor Gray
        Write-Host ""
        Write-Host "   Solutions:" -ForegroundColor Yellow
        Write-Host "   1. Restart Docker Desktop" -ForegroundColor White
        Write-Host "   2. Restart Windows" -ForegroundColor White
        exit 1
    }
} catch {
    Write-Host "   ❌ Docker command execution failed" -ForegroundColor Red
    Write-Host "      Error: $_" -ForegroundColor Gray
    exit 1
}

# 3. Docker Version Check
Write-Host ""
Write-Host "3. Checking Docker version..." -ForegroundColor Yellow
try {
    $dockerVersion = docker --version
    $composeVersion = docker-compose --version
    Write-Host "   ✅ $dockerVersion" -ForegroundColor Green
    Write-Host "   ✅ $composeVersion" -ForegroundColor Green
} catch {
    Write-Host "   ⚠️  Docker version check failed" -ForegroundColor Yellow
}

# 4. Redis Image Check
Write-Host ""
Write-Host "4. Checking Redis image..." -ForegroundColor Yellow
try {
    $redisImage = docker images redis:7-alpine 2>&1
    if ($redisImage -match "redis") {
        Write-Host "   ✅ Redis image is already downloaded." -ForegroundColor Green
    } else {
        Write-Host "   ⚠️  Redis image not found. Attempting download..." -ForegroundColor Yellow
        Write-Host "      Running docker pull redis:7-alpine..." -ForegroundColor Gray
        docker pull redis:7-alpine 2>&1 | Out-Null
        if ($LASTEXITCODE -eq 0) {
            Write-Host "   ✅ Redis image download complete" -ForegroundColor Green
        } else {
            Write-Host "   ❌ Redis image download failed" -ForegroundColor Red
            Write-Host "      Please restart Docker Desktop and try again." -ForegroundColor Yellow
        }
    }
} catch {
    Write-Host "   ⚠️  Redis image check failed" -ForegroundColor Yellow
}

# 5. Docker Compose File Validation
Write-Host ""
Write-Host "5. Validating Docker Compose file..." -ForegroundColor Yellow
try {
    Push-Location (Split-Path -Parent $PSScriptRoot)
    $composeConfig = docker-compose config 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "   ✅ Docker Compose file is valid." -ForegroundColor Green
    } else {
        Write-Host "   ❌ Docker Compose file has errors." -ForegroundColor Red
        Write-Host "      Error: $composeConfig" -ForegroundColor Gray
    }
    Pop-Location
} catch {
    Write-Host "   ⚠️  Docker Compose file validation failed" -ForegroundColor Yellow
    Pop-Location
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "✅ Diagnosis complete" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "  1. If problems persist, restart Docker Desktop" -ForegroundColor White
Write-Host "  2. Start Redis: docker-compose up -d redis" -ForegroundColor White
Write-Host "  3. Start all services: scripts\start-all.bat" -ForegroundColor White
