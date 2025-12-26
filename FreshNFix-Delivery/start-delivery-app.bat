@echo off
echo ========================================
echo Starting FreshNFix Delivery App
echo ========================================
echo Port: 8082
echo Package: com.freshnfix.delivery
echo.
cd /d "%~dp0"
echo Building and installing app...
echo.
npx react-native run-android --port 8082
