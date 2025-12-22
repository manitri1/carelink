# CareLink Environment Variable Setup Script (PowerShell)
# UTF-8 Encoding Setup
$PSDefaultParameterValues['*:Encoding'] = 'utf8'
[Console]::InputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
chcp 65001 | Out-Null

Write-Host "🔧 CareLink Environment Variable Setup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$created = 0
$skipped = 0

# .env.shared File Creation
Write-Host "1. Checking common environment variable file (.env.shared)..." -ForegroundColor Yellow
if (Test-Path ".env.shared") {
    Write-Host "   ⚠️  .env.shared file already exists." -ForegroundColor Yellow
    $skip = Read-Host "   Do you want to overwrite it? (y/N)"
    if ($skip -ne "y" -and $skip -ne "Y") {
        Write-Host "   ⏭️  Skipped" -ForegroundColor Gray
        $skipped++
    } else {
        Copy-Item ".env.shared.example" ".env.shared" -Force
        Write-Host "   ✅ .env.shared file created" -ForegroundColor Green
        Write-Host "   📝 Please edit .env.shared file with actual values." -ForegroundColor Yellow
        $created++
    }
} else {
    Copy-Item ".env.shared.example" ".env.shared"
    Write-Host "   ✅ .env.shared file created" -ForegroundColor Green
    Write-Host "   📝 Please edit .env.shared file with actual values." -ForegroundColor Yellow
    $created++
}

# AI Service .env File Creation
Write-Host ""
Write-Host "2. Checking AI Service environment variable file (.env)..." -ForegroundColor Yellow
$aiEnvPath = "carelink-ai-service\.env"
if (Test-Path $aiEnvPath) {
    Write-Host "   ⚠️  $aiEnvPath file already exists." -ForegroundColor Yellow
    $skip = Read-Host "   Do you want to overwrite it? (y/N)"
    if ($skip -ne "y" -and $skip -ne "Y") {
        Write-Host "   ⏭️  Skipped" -ForegroundColor Gray
        $skipped++
    } else {
        Copy-Item "carelink-ai-service\.env.example" $aiEnvPath -Force
        Write-Host "   ✅ $aiEnvPath file created" -ForegroundColor Green
        Write-Host "   📝 Please edit $aiEnvPath file with actual values." -ForegroundColor Yellow
        $created++
    }
} else {
    Copy-Item "carelink-ai-service\.env.example" $aiEnvPath
    Write-Host "   ✅ $aiEnvPath file created" -ForegroundColor Green
    Write-Host "   📝 Please edit $aiEnvPath file with actual values." -ForegroundColor Yellow
    $created++
}

# Geo-fencing Service .env.local File Creation
Write-Host ""
Write-Host "3. Checking Geo-fencing Service environment variable file (.env.local)..." -ForegroundColor Yellow
$geoEnvPath = "carelink-geofencing-service\.env.local"
if (Test-Path $geoEnvPath) {
    Write-Host "   ⚠️  $geoEnvPath file already exists." -ForegroundColor Yellow
    $skip = Read-Host "   Do you want to overwrite it? (y/N)"
    if ($skip -ne "y" -and $skip -ne "Y") {
        Write-Host "   ⏭️  Skipped" -ForegroundColor Gray
        $skipped++
    } else {
        Copy-Item "carelink-geofencing-service\.env.local.example" $geoEnvPath -Force
        Write-Host "   ✅ $geoEnvPath file created" -ForegroundColor Green
        Write-Host "   📝 Please edit $geoEnvPath file with actual values." -ForegroundColor Yellow
        $created++
    }
} else {
    Copy-Item "carelink-geofencing-service\.env.local.example" $geoEnvPath
    Write-Host "   ✅ $geoEnvPath file created" -ForegroundColor Green
    Write-Host "   📝 Please edit $geoEnvPath file with actual values." -ForegroundColor Yellow
    $created++
}

# Emergency Service .env.local File Creation
Write-Host ""
Write-Host "4. Checking Emergency Service environment variable file (.env.local)..." -ForegroundColor Yellow
$emergencyEnvPath = "carelink-emergency-service\.env.local"
if (Test-Path $emergencyEnvPath) {
    Write-Host "   ⚠️  $emergencyEnvPath file already exists." -ForegroundColor Yellow
    $skip = Read-Host "   Do you want to overwrite it? (y/N)"
    if ($skip -ne "y" -and $skip -ne "Y") {
        Write-Host "   ⏭️  Skipped" -ForegroundColor Gray
        $skipped++
    } else {
        Copy-Item "carelink-emergency-service\.env.local.example" $emergencyEnvPath -Force
        Write-Host "   ✅ $emergencyEnvPath file created" -ForegroundColor Green
        Write-Host "   📝 Please edit $emergencyEnvPath file with actual values." -ForegroundColor Yellow
        $created++
    }
} else {
    Copy-Item "carelink-emergency-service\.env.local.example" $emergencyEnvPath
    Write-Host "   ✅ $emergencyEnvPath file created" -ForegroundColor Green
    Write-Host "   📝 Please edit $emergencyEnvPath file with actual values." -ForegroundColor Yellow
    $created++
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "✅ Environment variable file setup complete" -ForegroundColor Green
Write-Host ""
Write-Host "📊 Results:" -ForegroundColor Cyan
Write-Host "   - Created: $created files" -ForegroundColor Green
Write-Host "   - Skipped: $skipped files" -ForegroundColor Yellow
Write-Host ""
Write-Host "📝 Next steps:" -ForegroundColor Cyan
Write-Host "   1. Edit .env.shared file to enter common settings" -ForegroundColor White
Write-Host "      - SUPABASE_URL" -ForegroundColor Gray
Write-Host "      - SUPABASE_KEY" -ForegroundColor Gray
Write-Host "      - REDIS_URL (When using Docker: redis://redis:6379)" -ForegroundColor Gray
Write-Host ""
Write-Host "   2. Edit each service's .env file to enter service-specific settings" -ForegroundColor White
Write-Host ""
Write-Host "   3. After checking environment variables, start services:" -ForegroundColor White
Write-Host "      scripts\start-all.bat" -ForegroundColor Gray
