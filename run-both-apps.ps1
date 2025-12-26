# Fully automated script to run both FreshNFix apps simultaneously
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Starting Both FreshNFix Apps (Automated)" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Customer App: Port 8081 (com.freshnfix)" -ForegroundColor Green
Write-Host "Delivery App: Port 8082 (com.freshnfix.delivery)" -ForegroundColor Yellow
Write-Host ""
Write-Host "Both apps will install on the same device!" -ForegroundColor Cyan
Write-Host ""

# Check if device is connected
Write-Host "Checking for connected devices..." -ForegroundColor White
$devices = adb devices | Select-Object -Skip 1 | Where-Object { $_ -match '\t' }
if (-not $devices) {
    Write-Host "ERROR: No Android device/emulator detected!" -ForegroundColor Red
    Write-Host "Please connect a device or start an emulator." -ForegroundColor Red
    Write-Host ""
    Write-Host "Press any key to exit..." -ForegroundColor Cyan
    $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
    exit 1
}
Write-Host "Device connected successfully" -ForegroundColor Green
Write-Host ""

# Start Customer App (this will start its own Metro bundler)
Write-Host "Starting Customer App with Metro bundler (Port 8081)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd 'd:\Projects\FreshNFix'; Write-Host 'Building Customer App (Port 8081)...' -ForegroundColor Green; npx react-native run-android --port 8081"

# Wait for first app to initialize Metro and start building
Write-Host "Waiting 15 seconds for Customer App Metro to initialize..." -ForegroundColor Cyan
Start-Sleep -Seconds 15

# Start Delivery App (this will start its own Metro bundler)
Write-Host "Starting Delivery App with Metro bundler (Port 8082)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd 'd:\Projects\FreshNFix\FreshNFix-Delivery'; Write-Host 'Building Delivery App (Port 8082)...' -ForegroundColor Yellow; npx react-native run-android --port 8082"

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Apps are building and installing..." -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Two terminal windows have opened:" -ForegroundColor White
Write-Host "  1. Customer App - Building on Port 8081" -ForegroundColor Green
Write-Host "  2. Delivery App - Building on Port 8082" -ForegroundColor Yellow
Write-Host ""
Write-Host "Each app will:" -ForegroundColor White
Write-Host "  - Start its own Metro bundler" -ForegroundColor Gray
Write-Host "  - Build the Android APK" -ForegroundColor Gray
Write-Host "  - Install on your device" -ForegroundColor Gray
Write-Host "  - Launch automatically" -ForegroundColor Gray
Write-Host ""
Write-Host "Wait for both builds to complete - takes 5 to 10 minutes first time" -ForegroundColor Cyan
Write-Host ""
Write-Host "Once installed, both apps will appear on your device:" -ForegroundColor Green
Write-Host "  Customer App - FreshNFix" -ForegroundColor Green
Write-Host "  Delivery App - FreshNFix Delivery" -ForegroundColor Yellow
Write-Host ""
Write-Host "Press any key to close this window - builds will continue in other windows" -ForegroundColor Cyan
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
