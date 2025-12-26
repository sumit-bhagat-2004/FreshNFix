# Kill all Metro bundlers and Node processes
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Killing Metro Bundlers" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check for Node processes
$nodeProcesses = Get-Process -Name node -ErrorAction SilentlyContinue
if ($nodeProcesses) {
    Write-Host "Found $($nodeProcesses.Count) Node process(es)" -ForegroundColor Yellow
    Write-Host "Killing all Node processes..." -ForegroundColor Yellow
    Stop-Process -Name node -Force
    Write-Host "✓ All Node processes killed" -ForegroundColor Green
} else {
    Write-Host "No Node processes found" -ForegroundColor Gray
}

Write-Host ""

# Check ports
Write-Host "Checking ports..." -ForegroundColor White
$port8081 = Get-NetTCPConnection -LocalPort 8081 -ErrorAction SilentlyContinue
$port8082 = Get-NetTCPConnection -LocalPort 8082 -ErrorAction SilentlyContinue

if (-not $port8081) {
    Write-Host "✓ Port 8081: Free" -ForegroundColor Green
} else {
    Write-Host "⚠ Port 8081: Still in use (may take a moment to release)" -ForegroundColor Yellow
}

if (-not $port8082) {
    Write-Host "✓ Port 8082: Free" -ForegroundColor Green
} else {
    Write-Host "⚠ Port 8082: Still in use (may take a moment to release)" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Metro bundlers stopped. You can now restart the apps." -ForegroundColor Cyan
Write-Host ""
