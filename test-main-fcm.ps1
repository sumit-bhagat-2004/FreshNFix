# Test FCM Push Notification for Main Customer App

Write-Host "`n📲 Testing FCM Push Notification - Main Customer App`n" -ForegroundColor Cyan

# Test payload
$payload = @{
    userId = "test-user-123"
    title = "Test Notification"
    message = "Hello from FreshNFix! Your order is ready."
    data = @{
        type = "order_update"
        orderId = "ORD-TEST-001"
        action = "view_order"
    }
} | ConvertTo-Json

Write-Host "Test Payload:" -ForegroundColor Yellow
Write-Host $payload -ForegroundColor White

$payload | Out-File -FilePath "test-fcm-payload.json" -Encoding utf8

Write-Host "`n🚀 Invoking Lambda function...`n" -ForegroundColor Green

$env:AWS_PROFILE = 'amplify-gen2'
aws lambda invoke `
    --function-name sendPushNotification `
    --payload file://test-fcm-payload.json `
    --region ap-south-1 `
    test-fcm-response.json

Write-Host "`n📋 Response:" -ForegroundColor Yellow
Get-Content test-fcm-response.json | ConvertFrom-Json | ConvertTo-Json -Depth 10

# Cleanup
Remove-Item test-fcm-payload.json, test-fcm-response.json -ErrorAction SilentlyContinue

Write-Host "`n⚠️  Note: This will fail if no FCM token is registered for test-user-123" -ForegroundColor Yellow
Write-Host "To register a token, the app needs to be running and call the /register-fcm-token endpoint" -ForegroundColor Gray
