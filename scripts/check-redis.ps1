# Redis Connection Check Script (PowerShell)
# UTF-8 Encoding Setup
$PSDefaultParameterValues['*:Encoding'] = 'utf8'
[Console]::InputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
chcp 65001 | Out-Null

Write-Host "🔍 Redis Connection Check" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$redisAvailable = $false

# 1. Local Redis Check
Write-Host "1. Checking local Redis server..." -ForegroundColor Yellow
try {
    $result = redis-cli ping 2>&1
    if ($LASTEXITCODE -eq 0 -and $result -match "PONG") {
        Write-Host "   ✅ Local Redis server is running." -ForegroundColor Green
        Write-Host "      Response: $result" -ForegroundColor Gray
        $redisAvailable = $true
    } else {
        Write-Host "   ❌ Cannot connect to local Redis server." -ForegroundColor Red
    }
} catch {
    Write-Host "   ⚠️  redis-cli is not installed or Redis server is not running." -ForegroundColor Yellow
}

# 2. Docker Redis Check
Write-Host ""
Write-Host "2. Checking Docker Redis container..." -ForegroundColor Yellow
try {
    $dockerRedis = docker ps --filter "name=redis" --format "{{.Names}}: {{.Status}}" 2>&1
    if ($dockerRedis -and $dockerRedis -notmatch "error") {
        Write-Host "   ✅ Docker Redis container is running." -ForegroundColor Green
        Write-Host "      $dockerRedis" -ForegroundColor Gray
        $redisAvailable = $true
    } else {
        Write-Host "   ⚠️  Docker Redis container is not running." -ForegroundColor Yellow
    }
} catch {
    Write-Host "   ⚠️  Docker is not running or Redis container is not found." -ForegroundColor Yellow
}

# 3. Docker Compose Redis Check
Write-Host ""
Write-Host "3. Checking Docker Compose Redis..." -ForegroundColor Yellow
try {
    $composeRedis = docker-compose ps redis 2>&1
    if ($composeRedis -match "Up" -or $composeRedis -match "running") {
        Write-Host "   ✅ Docker Compose Redis is running." -ForegroundColor Green
        $redisAvailable = $true
    } else {
        Write-Host "   ⚠️  Docker Compose Redis is not running." -ForegroundColor Yellow
    }
} catch {
    Write-Host "   ⚠️  Docker Compose is not available." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan

if ($redisAvailable) {
    Write-Host "✅ Redis is available!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Next steps:" -ForegroundColor Cyan
    Write-Host "  1. Check REDIS_URL in environment variables" -ForegroundColor White
    Write-Host "  2. Start services: scripts\start-all.bat" -ForegroundColor White
    exit 0
} else {
    Write-Host "❌ Redis is not available." -ForegroundColor Red
    Write-Host ""
    Write-Host "Ways to start Redis:" -ForegroundColor Yellow
    Write-Host "  1. Local Redis:" -ForegroundColor White
    Write-Host "     - Windows: Install Redis and run redis-server" -ForegroundColor Gray
    Write-Host "     - Or Docker: docker run -d -p 6379:6379 redis:7-alpine" -ForegroundColor Gray
    Write-Host ""
    Write-Host "  2. Docker Compose:" -ForegroundColor White
    Write-Host "     - docker-compose up -d redis" -ForegroundColor Gray
    Write-Host ""
    Write-Host "  3. Start all services:" -ForegroundColor White
    Write-Host "     - scripts\start-all.bat" -ForegroundColor Gray
    exit 1
}
