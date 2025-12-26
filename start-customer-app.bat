@echo off
echo ========================================
echo Starting FreshNFix Customer App
echo ========================================
echo Port: 8081
echo Package: com.freshnfix
echo.
cd /d "%~dp0"
echo Building and installing app...
echo.
npx react-native run-android --port 8081
