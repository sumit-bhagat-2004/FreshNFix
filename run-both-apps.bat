@echo off
echo ========================================
echo Starting Both FreshNFix Apps (Automated)
echo ========================================
echo.
echo Customer App: Port 8081 (com.freshnfix)
echo Delivery App: Port 8082 (com.freshnfix.delivery)
echo.
echo Both apps will install on the same device!
echo.

echo Checking for connected devices...
adb devices
echo.

echo Starting Customer App (this will open in new window)...
cd /d "%~dp0"
start "Customer App (8081)" cmd /k "cd /d %~dp0 && echo Building Customer App... && npx react-native run-android --port 8081"

echo Waiting 15 seconds before starting Delivery App...
timeout /t 15 /nobreak

echo Starting Delivery App (this will open in new window)...
cd /d "%~dp0\FreshNFix-Delivery"
start "Delivery App (8082)" cmd /k "cd /d %~dp0\FreshNFix-Delivery && echo Building Delivery App... && npx react-native run-android --port 8082"

echo.
echo ========================================
echo Both apps are building in separate windows
echo ========================================
echo.
echo Wait for both builds to complete (5-10 minutes first time)
echo Once done, you'll see both apps on your device!
echo.
pause
