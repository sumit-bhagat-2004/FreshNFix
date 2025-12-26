# Quick restart script - kills old Metro and starts both apps fresh
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Restarting Both Apps" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Kill old Metro bundlers
Write-Host "Killing old Metro bundlers..." -ForegroundColor Yellow
Stop-Process -Name node -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2

# Kill ADB server and restart
Write-Host "Restarting ADB..." -ForegroundColor Yellow
adb kill-server
Start-Sleep -Seconds 1
adb start-server
Start-Sleep -Seconds 2

Write-Host "Checking device..." -ForegroundColor White
$devices = adb devices | Select-Object -Skip 1 | Where-Object { $_ -match '\t' }
if (-not $devices) {
    Write-Host "ERROR: No device detected!" -ForegroundColor Red
    exit 1
}
Write-Host "Device connected" -ForegroundColor Green
Write-Host ""

# Start Customer App
Write-Host "Starting Customer App (Port 8081)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd 'd:\Projects\FreshNFix'; Write-Host 'Customer App - Metro Port 8081' -ForegroundColor Green; npx react-native start --port 8081"

Start-Sleep -Seconds 8

# Start Delivery App
Write-Host "Starting Delivery App (Port 8082)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd 'd:\Projects\FreshNFix\FreshNFix-Delivery'; Write-Host 'Delivery App - Metro Port 8082' -ForegroundColor Yellow; npx react-native start --port 8082"

Write-Host ""
Write-Host "Metro bundlers started!" -ForegroundColor Cyan
Write-Host "Wait 10 seconds, then press 'r' in each Metro window to reload the apps" -ForegroundColor White
Write-Host ""
Write-Host "If apps do not reload automatically:" -ForegroundColor Yellow
Write-Host "  1. Open each app on your device" -ForegroundColor Gray
Write-Host "  2. Shake device" -ForegroundColor Gray
Write-Host "  3. Tap 'Reload'" -ForegroundColor Gray
Write-Host ""
