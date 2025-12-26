# Check if Metro bundlers are running
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Metro Bundler Status Check" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check port 8081 (Customer App)
$port8081 = Get-NetTCPConnection -LocalPort 8081 -ErrorAction SilentlyContinue
if ($port8081) {
    Write-Host "✓ Customer App Metro (Port 8081): RUNNING" -ForegroundColor Green
} else {
    Write-Host "✗ Customer App Metro (Port 8081): NOT RUNNING" -ForegroundColor Red
}

# Check port 8082 (Delivery App)
$port8082 = Get-NetTCPConnection -LocalPort 8082 -ErrorAction SilentlyContinue
if ($port8082) {
    Write-Host "✓ Delivery App Metro (Port 8082): RUNNING" -ForegroundColor Green
} else {
    Write-Host "✗ Delivery App Metro (Port 8082): NOT RUNNING" -ForegroundColor Red
}

Write-Host ""

# Check ADB devices
Write-Host "Connected Android Devices:" -ForegroundColor Cyan
adb devices

Write-Host ""
Write-Host "Node Processes:" -ForegroundColor Cyan
Get-Process -Name node -ErrorAction SilentlyContinue | Select-Object Id, ProcessName, CPU | Format-Table

Write-Host ""
