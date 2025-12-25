# FreshNFix Build & Deploy Scripts
# Run these commands in PowerShell from D:\Projects\FreshNFix

Write-Host "
╔════════════════════════════════════════════════════════════════╗
║         FreshNFix Apps - Quick Build Scripts                   ║
╚════════════════════════════════════════════════════════════════╝
" -ForegroundColor Cyan

# Function to show menu
function Show-Menu {
    Write-Host "`nSelect an option:" -ForegroundColor Yellow
    Write-Host "1. Build Main App (Release APK)"
    Write-Host "2. Build Delivery App (Release APK)"
    Write-Host "3. Build Both Apps"
    Write-Host "4. Clean All Builds"
    Write-Host "5. Test FCM Token Registration"
    Write-Host "6. View Lambda Logs (Main App)"
    Write-Host "7. View Lambda Logs (Delivery App)"
    Write-Host "8. Check DynamoDB Tables"
    Write-Host "9. Send Test Notification (Main App)"
    Write-Host "10. Send Test Notification (Delivery App)"
    Write-Host "0. Exit"
    Write-Host ""
}

function Build-MainApp {
    Write-Host "`n🔨 Building Main Customer App..." -ForegroundColor Cyan
    Push-Location android
    .\gradlew clean
    .\gradlew assembleRelease
    Pop-Location
    Write-Host "`n✅ Main App Built!" -ForegroundColor Green
    Write-Host "Location: android\app\build\outputs\apk\release\app-release.apk" -ForegroundColor White
}

function Build-DeliveryApp {
    Write-Host "`n🔨 Building Delivery App..." -ForegroundColor Cyan
    Push-Location FreshNFix-Delivery\android
    .\gradlew clean
    .\gradlew assembleRelease
    Pop-Location
    Write-Host "`n✅ Delivery App Built!" -ForegroundColor Green
    Write-Host "Location: FreshNFix-Delivery\android\app\build\outputs\apk\release\app-release.apk" -ForegroundColor White
}

function Clean-Builds {
    Write-Host "`n🧹 Cleaning all builds..." -ForegroundColor Cyan
    Push-Location android
    .\gradlew clean
    Pop-Location
    
    Push-Location FreshNFix-Delivery\android
    .\gradlew clean
    Pop-Location
    
    Write-Host "`n✅ All builds cleaned!" -ForegroundColor Green
}

function Test-FCMRegistration {
    Write-Host "`n🧪 Testing FCM Token Registration..." -ForegroundColor Cyan
    $env:AWS_PROFILE = 'amplify-gen2'
    
    Write-Host "`nMain App Tokens:" -ForegroundColor Yellow
    aws dynamodb scan --table-name FCMTokensTable --region ap-south-1 --query "Items[].{UserId:userId.S,DeviceId:deviceId.S,Platform:platform.S}" --output table
    
    Write-Host "`nDelivery App Tokens:" -ForegroundColor Yellow
    aws dynamodb scan --table-name FCMTokensDeliveryTable --region ap-south-1 --query "Items[].{StaffId:staffId.S,DeviceId:deviceId.S,Platform:platform.S}" --output table
}

function View-MainAppLogs {
    Write-Host "`n📋 Viewing Main App Lambda Logs..." -ForegroundColor Cyan
    Write-Host "Press Ctrl+C to stop" -ForegroundColor Yellow
    $env:AWS_PROFILE = 'amplify-gen2'
    aws logs tail /aws/lambda/registerFCMToken --follow --region ap-south-1
}

function View-DeliveryAppLogs {
    Write-Host "`n📋 Viewing Delivery App Lambda Logs..." -ForegroundColor Cyan
    Write-Host "Press Ctrl+C to stop" -ForegroundColor Yellow
    $env:AWS_PROFILE = 'amplify-gen2'
    aws logs tail /aws/lambda/registerFCMTokenDelivery --follow --region ap-south-1
}

function Check-DynamoDB {
    Write-Host "`n📊 Checking DynamoDB Tables..." -ForegroundColor Cyan
    $env:AWS_PROFILE = 'amplify-gen2'
    
    Write-Host "`nAll FCM Tables:" -ForegroundColor Yellow
    aws dynamodb list-tables --region ap-south-1 --query "TableNames[?contains(@, 'FCM')]" --output table
    
    Write-Host "`nMain App Token Count:" -ForegroundColor Yellow
    $mainCount = (aws dynamodb scan --table-name FCMTokensTable --region ap-south-1 --select COUNT --query "Count" --output text)
    Write-Host "  Tokens: $mainCount" -ForegroundColor White
    
    Write-Host "`nDelivery App Token Count:" -ForegroundColor Yellow
    $deliveryCount = (aws dynamodb scan --table-name FCMTokensDeliveryTable --region ap-south-1 --select COUNT --query "Count" --output text)
    Write-Host "  Tokens: $deliveryCount" -ForegroundColor White
}

function Send-MainAppNotification {
    Write-Host "`n📲 Send Test Notification to Main App..." -ForegroundColor Cyan
    $userId = Read-Host "Enter User ID"
    
    $payload = @{
        userId = $userId
        title = "Test Notification"
        message = "Hello from FreshNFix! This is a test."
        data = @{
            type = "test"
            timestamp = (Get-Date -Format "yyyy-MM-dd HH:mm:ss")
        }
    } | ConvertTo-Json -Compress
    
    $payload | Out-File -FilePath "test-payload.json" -Encoding utf8
    
    $env:AWS_PROFILE = 'amplify-gen2'
    aws lambda invoke `
        --function-name sendPushNotification `
        --payload file://test-payload.json `
        --region ap-south-1 `
        test-output.json
    
    Write-Host "`nResponse:" -ForegroundColor Yellow
    Get-Content test-output.json | ConvertFrom-Json | ConvertTo-Json -Depth 10
    
    Remove-Item test-payload.json, test-output.json -ErrorAction SilentlyContinue
}

function Send-DeliveryAppNotification {
    Write-Host "`n📲 Send Test Notification to Delivery App..." -ForegroundColor Cyan
    $staffId = Read-Host "Enter Staff ID"
    
    $payload = @{
        staffId = $staffId
        title = "New Delivery Assignment"
        message = "You have a new order to deliver!"
        data = @{
            orderId = "test-order-" + (Get-Random -Minimum 1000 -Maximum 9999)
            action = "view_order"
            timestamp = (Get-Date -Format "yyyy-MM-dd HH:mm:ss")
        }
    } | ConvertTo-Json -Compress
    
    $payload | Out-File -FilePath "test-delivery-payload.json" -Encoding utf8
    
    $env:AWS_PROFILE = 'amplify-gen2'
    aws lambda invoke `
        --function-name sendPushNotificationDelivery `
        --payload file://test-delivery-payload.json `
        --region ap-south-1 `
        test-delivery-output.json
    
    Write-Host "`nResponse:" -ForegroundColor Yellow
    Get-Content test-delivery-output.json | ConvertFrom-Json | ConvertTo-Json -Depth 10
    
    Remove-Item test-delivery-payload.json, test-delivery-output.json -ErrorAction SilentlyContinue
}

# Main loop
do {
    Show-Menu
    $choice = Read-Host "Enter your choice"
    
    switch ($choice) {
        "1" { Build-MainApp }
        "2" { Build-DeliveryApp }
        "3" { 
            Build-MainApp
            Build-DeliveryApp
        }
        "4" { Clean-Builds }
        "5" { Test-FCMRegistration }
        "6" { View-MainAppLogs }
        "7" { View-DeliveryAppLogs }
        "8" { Check-DynamoDB }
        "9" { Send-MainAppNotification }
        "10" { Send-DeliveryAppNotification }
        "0" { 
            Write-Host "`n👋 Goodbye!" -ForegroundColor Green
            exit
        }
        default { 
            Write-Host "`n❌ Invalid choice. Please try again." -ForegroundColor Red
        }
    }
    
    if ($choice -ne "0") {
        Write-Host "`nPress any key to continue..." -ForegroundColor Gray
        $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
    }
} while ($choice -ne "0")
