# CareLink Microservices Required Tools Check Script (PowerShell)
# UTF-8 Encoding Setup
$PSDefaultParameterValues['*:Encoding'] = 'utf8'
[Console]::InputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
chcp 65001 | Out-Null

Write-Host "🔍 CareLink Required Tools Check" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$allPassed = $true

# 1. Docker Check
Write-Host "1. Checking Docker..." -ForegroundColor Yellow
try {
    $dockerVersion = docker --version 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "   ✅ Docker installed: $dockerVersion" -ForegroundColor Green
    } else {
        Write-Host "   ❌ Docker is not installed." -ForegroundColor Red
        Write-Host "      Download: https://www.docker.com/products/docker-desktop" -ForegroundColor Yellow
        $allPassed = $false
    }
} catch {
    Write-Host "   ❌ Docker is not installed." -ForegroundColor Red
    Write-Host "      Download: https://www.docker.com/products/docker-desktop" -ForegroundColor Yellow
    $allPassed = $false
}

# 2. Docker Desktop Running Check
Write-Host ""
Write-Host "2. Checking Docker Desktop running status..." -ForegroundColor Yellow
try {
    $dockerProcess = Get-Process -Name "Docker Desktop" -ErrorAction SilentlyContinue
    if ($dockerProcess) {
        Write-Host "   ✅ Docker Desktop is running." -ForegroundColor Green
    } else {
        Write-Host "   ⚠️  Docker Desktop is not running." -ForegroundColor Yellow
        Write-Host "      Please start Docker Desktop." -ForegroundColor Yellow
        $allPassed = $false
    }
} catch {
    Write-Host "   ⚠️  Cannot check Docker Desktop running status." -ForegroundColor Yellow
}

# Docker Daemon Connection Test
Write-Host ""
Write-Host "3. Checking Docker daemon connection..." -ForegroundColor Yellow
try {
    $dockerPs = docker ps 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "   ✅ Connected to Docker daemon." -ForegroundColor Green
    } else {
        Write-Host "   ❌ Cannot connect to Docker daemon." -ForegroundColor Red
        Write-Host "      Please check if Docker Desktop is running." -ForegroundColor Yellow
        $allPassed = $false
    }
} catch {
    Write-Host "   ❌ Cannot connect to Docker daemon." -ForegroundColor Red
    $allPassed = $false
}

# 4. Docker Compose Check
Write-Host ""
Write-Host "4. Checking Docker Compose..." -ForegroundColor Yellow
try {
    $composeVersion = docker-compose --version 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "   ✅ Docker Compose installed: $composeVersion" -ForegroundColor Green
    } else {
        # docker compose (v2) check
        $composeV2 = docker compose version 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Host "   ✅ Docker Compose (v2) installed: $composeV2" -ForegroundColor Green
        } else {
            Write-Host "   ❌ Docker Compose is not installed." -ForegroundColor Red
            $allPassed = $false
        }
    }
} catch {
    Write-Host "   ❌ Docker Compose is not installed." -ForegroundColor Red
    $allPassed = $false
}

# 5. Git Check
Write-Host ""
Write-Host "5. Checking Git..." -ForegroundColor Yellow
try {
    $gitVersion = git --version 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "   ✅ Git installed: $gitVersion" -ForegroundColor Green
    } else {
        Write-Host "   ❌ Git is not installed." -ForegroundColor Red
        Write-Host "      Download: https://git-scm.com/download/win" -ForegroundColor Yellow
        $allPassed = $false
    }
} catch {
    Write-Host "   ❌ Git is not installed." -ForegroundColor Red
    Write-Host "      Download: https://git-scm.com/download/win" -ForegroundColor Yellow
    $allPassed = $false
}

# 6. Node.js Check (Optional - for Next.js services)
Write-Host ""
Write-Host "6. Checking Node.js (Optional)..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "   ✅ Node.js installed: $nodeVersion" -ForegroundColor Green
    } else {
        Write-Host "   ⚠️  Node.js is not installed (required for local development)." -ForegroundColor Yellow
    }
} catch {
    Write-Host "   ⚠️  Node.js is not installed (required for local development)." -ForegroundColor Yellow
}

# 7. Python Check (Optional - for AI service)
Write-Host ""
Write-Host "7. Checking Python (Optional)..." -ForegroundColor Yellow
try {
    $pythonVersion = python --version 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "   ✅ Python installed: $pythonVersion" -ForegroundColor Green
    } else {
        Write-Host "   ⚠️  Python is not installed (required for local development)." -ForegroundColor Yellow
    }
} catch {
    Write-Host "   ⚠️  Python is not installed (required for local development)." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan

if ($allPassed) {
    Write-Host "✅ All required tools are installed!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Next steps:" -ForegroundColor Cyan
    Write-Host "  1. Set up environment variable files (.env.shared and each service's .env file)" -ForegroundColor White
    Write-Host "  2. Run scripts\start-all.bat" -ForegroundColor White
    exit 0
} else {
    Write-Host "❌ Some required tools are missing." -ForegroundColor Red
    Write-Host ""
    Write-Host "Please install missing tools according to the instructions above." -ForegroundColor Yellow
    exit 1
}
