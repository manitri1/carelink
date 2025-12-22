# Local Service Shutdown Script
# Stops locally running services and optionally stops local Redis
# UTF-8 Encoding Setup
$PSDefaultParameterValues['*:Encoding'] = 'utf8'
[Console]::InputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
chcp 65001 | Out-Null

Write-Host "🛑 CareLink Local Service Shutdown" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Path
$rootPath = Split-Path -Parent $scriptPath
$jobsFile = Join-Path $rootPath ".local-jobs.txt"

# Background Job Shutdown
Write-Host "1. Checking background jobs..." -ForegroundColor Yellow
$jobs = Get-Job
if ($jobs) {
    Write-Host "   Found jobs: $($jobs.Count)" -ForegroundColor Yellow
    foreach ($job in $jobs) {
        Write-Host "   - Job ID: $($job.Id), State: $($job.State), Name: $($job.Name)" -ForegroundColor Gray
    }
    
    Write-Host ""
    Write-Host "2. Stopping jobs..." -ForegroundColor Yellow
    $jobs | Stop-Job
    $jobs | Remove-Job
    Write-Host "   ✅ All background jobs have been stopped." -ForegroundColor Green
} else {
    Write-Host "   ⚠️  No running background jobs found." -ForegroundColor Yellow
}

# Job ID File Deletion
if (Test-Path $jobsFile) {
    Remove-Item $jobsFile
    Write-Host "   ✅ Job ID file has been deleted." -ForegroundColor Green
}

# Redis Shutdown (Optional - stops local Redis)
Write-Host ""
Write-Host "3. Redis Shutdown (Optional - Local)..." -ForegroundColor Yellow
$stopRedis = Read-Host "   Do you want to stop local Redis? (y/N)"
if ($stopRedis -eq "y" -or $stopRedis -eq "Y") {
    try {
        # Try to stop Redis gracefully
        redis-cli shutdown 2>&1 | Out-Null
        if ($LASTEXITCODE -eq 0) {
            Write-Host "   ✅ Local Redis has been stopped." -ForegroundColor Green
        } else {
            # If graceful shutdown fails, try to kill the process
            $redisProcess = Get-Process -Name "redis-server" -ErrorAction SilentlyContinue
            if ($redisProcess) {
                Stop-Process -Name "redis-server" -Force -ErrorAction SilentlyContinue
                Write-Host "   ✅ Local Redis process has been stopped." -ForegroundColor Green
            } else {
                Write-Host "   ⚠️  Redis is not running or already stopped." -ForegroundColor Yellow
            }
        }
    } catch {
        Write-Host "   ⚠️  Redis shutdown failed or already stopped." -ForegroundColor Yellow
    }
} else {
    Write-Host "   ⏭️  Local Redis will continue running." -ForegroundColor Gray
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "✅ Service shutdown complete" -ForegroundColor Green
