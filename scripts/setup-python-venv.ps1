# Python Virtual Environment Setup Script
# UTF-8 Encoding Setup
$PSDefaultParameterValues['*:Encoding'] = 'utf8'
[Console]::InputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
chcp 65001 | Out-Null

Write-Host "🐍 Python Virtual Environment Setup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Path
$rootPath = Split-Path -Parent $scriptPath
$aiServicePath = Join-Path $rootPath "carelink-ai-service"
$venvPath = Join-Path $aiServicePath "CareLink"
$venvActivate = Join-Path $venvPath "Scripts\Activate.ps1"

# Python Version Check
Write-Host "1. Checking Python version..." -ForegroundColor Yellow
try {
    $pythonVersion = python --version 2>&1
    Write-Host "   ✅ $pythonVersion" -ForegroundColor Green
    
    # Python 3.10+ Check
    $versionMatch = $pythonVersion -match "Python (\d+)\.(\d+)"
    if ($versionMatch) {
        $major = [int]$matches[1]
        $minor = [int]$matches[2]
        if ($major -lt 3 -or ($major -eq 3 -and $minor -lt 10)) {
            Write-Host "   ⚠️  Python 3.10 or higher is required." -ForegroundColor Yellow
        }
    }
} catch {
    Write-Host "   ❌ Python is not installed." -ForegroundColor Red
    Write-Host "      Please install Python 3.10 or higher." -ForegroundColor Yellow
    exit 1
}

# Virtual Environment Check - Use existing if available
Write-Host ""
Write-Host "2. Checking for existing virtual environment..." -ForegroundColor Yellow

# Check multiple possible locations for existing virtual environment
$possibleVenvPaths = @(
    $venvPath,  # carelink-ai-service/CareLink
    (Join-Path $aiServicePath "venv"),  # carelink-ai-service/venv (alternative name)
    (Join-Path $rootPath "CareLink")  # Root level CareLink
)

$existingVenvPath = $null
$existingVenvActivate = $null

foreach ($path in $possibleVenvPaths) {
    $activatePath = Join-Path $path "Scripts\Activate.ps1"
    if (Test-Path $activatePath) {
        $existingVenvPath = $path
        $existingVenvActivate = $activatePath
        Write-Host "   ✅ Found existing virtual environment at: $path" -ForegroundColor Green
        break
    }
}

if ($existingVenvPath) {
    # If found in different location, update paths to use it
    if ($existingVenvPath -ne $venvPath) {
        Write-Host "   📝 Using existing virtual environment from: $existingVenvPath" -ForegroundColor Yellow
        $venvPath = $existingVenvPath
        $venvActivate = $existingVenvActivate
    } else {
        Write-Host "   ✅ Using existing virtual environment." -ForegroundColor Green
    }
    
    # Check if dependencies need to be installed/updated
    Write-Host ""
    Write-Host "3. Checking dependencies..." -ForegroundColor Yellow
    $requirementsPath = Join-Path $aiServicePath "requirements.txt"
    if (Test-Path $requirementsPath) {
        & $venvActivate
        Write-Host "   📝 Checking if dependencies need to be updated..." -ForegroundColor Yellow
        pip install -r requirements.txt --quiet
        if ($LASTEXITCODE -eq 0) {
            Write-Host "   ✅ Dependencies are up to date." -ForegroundColor Green
        } else {
            Write-Host "   ⚠️  Some dependencies may need attention." -ForegroundColor Yellow
        }
        deactivate
    }
    
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host "✅ Using existing virtual environment!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Virtual Environment Location:" -ForegroundColor Cyan
    Write-Host "  $venvPath" -ForegroundColor White
    Write-Host ""
    Write-Host "Virtual Environment Activation:" -ForegroundColor Cyan
    Write-Host "  cd carelink\carelink-ai-service" -ForegroundColor White
    if ($venvPath -eq (Join-Path $aiServicePath "CareLink")) {
        Write-Host "  .\CareLink\Scripts\Activate.ps1" -ForegroundColor White
    } elseif ($venvPath -eq (Join-Path $aiServicePath "venv")) {
        Write-Host "  .\venv\Scripts\Activate.ps1" -ForegroundColor White
    } else {
        Write-Host "  $venvActivate" -ForegroundColor White
    }
    Write-Host ""
    Write-Host "Service Execution:" -ForegroundColor Cyan
    Write-Host "  uvicorn app.main:app --reload --host 0.0.0.0 --port 3001" -ForegroundColor White
    exit 0
}

# Virtual Environment Creation (only if not found)
Write-Host ""
Write-Host "3. Creating new virtual environment..." -ForegroundColor Yellow
Push-Location $aiServicePath
try {
    python -m venv CareLink
    if (Test-Path $venvActivate) {
        Write-Host "   ✅ Virtual environment has been created." -ForegroundColor Green
    } else {
        Write-Host "   ❌ Virtual environment creation failed" -ForegroundColor Red
        Pop-Location
        exit 1
    }
} catch {
    Write-Host "   ❌ Virtual environment creation failed: $_" -ForegroundColor Red
    Pop-Location
    exit 1
}
Pop-Location

# Virtual Environment Activation and pip Upgrade
Write-Host ""
Write-Host "4. Upgrading pip..." -ForegroundColor Yellow
& $venvActivate
python -m pip install --upgrade pip
if ($LASTEXITCODE -eq 0) {
    Write-Host "   ✅ pip upgrade complete" -ForegroundColor Green
} else {
    Write-Host "   ⚠️  pip upgrade failed" -ForegroundColor Yellow
}

# Dependency Installation
Write-Host ""
Write-Host "5. Installing dependencies..." -ForegroundColor Yellow
$requirementsPath = Join-Path $aiServicePath "requirements.txt"
if (Test-Path $requirementsPath) {
    pip install -r requirements.txt
    if ($LASTEXITCODE -eq 0) {
        Write-Host "   ✅ Dependency installation complete" -ForegroundColor Green
    } else {
        Write-Host "   ❌ Dependency installation failed" -ForegroundColor Red
        deactivate
        exit 1
    }
} else {
    Write-Host "   ⚠️  requirements.txt file not found." -ForegroundColor Yellow
}

deactivate

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "✅ Python virtual environment setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "Virtual Environment Activation:" -ForegroundColor Cyan
Write-Host "  cd carelink\carelink-ai-service" -ForegroundColor White
Write-Host "  .\CareLink\Scripts\Activate.ps1" -ForegroundColor White
Write-Host ""
Write-Host "Service Execution:" -ForegroundColor Cyan
Write-Host "  uvicorn app.main:app --reload --host 0.0.0.0 --port 8000" -ForegroundColor White
