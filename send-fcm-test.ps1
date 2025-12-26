# Simple FCM Test Script
$env:AWS_PROFILE = 'amplify-gen2'

Write-Host "`nSending FCM Test Notification..." -ForegroundColor Cyan

# Payload
$payload = @{
    userId = "51a34d2a-f051-7030-7980-8298f7be8c46"
    title = "Test Notification"
    message = "Hello from FCM! Time: $(Get-Date -Format 'HH:mm:ss')"
    data = @{
        type = "test"
        timestamp = (Get-Date -Format "yyyy-MM-dd HH:mm:ss")
    }
}

# Invoke Lambda
Write-Host "Invoking sendPushNotification Lambda..." -ForegroundColor Yellow
$payload | ConvertTo-Json | Out-File -FilePath temp-payload.json -Encoding ascii

aws lambda invoke `
    --function-name sendPushNotification `
    --payload file://temp-payload.json `
    --region ap-south-1 `
    --profile amplify-gen2 `
    temp-response.json

if ($LASTEXITCODE -eq 0) {
    Write-Host "`nSuccess! Response:" -ForegroundColor Green
    Get-Content temp-response.json | ConvertFrom-Json | ConvertTo-Json -Depth 10 | Write-Host
    Write-Host "`nCheck your phone for the notification!" -ForegroundColor Yellow
} else {
    Write-Host "`nFailed to invoke Lambda!" -ForegroundColor Red
}

# Cleanup
Remove-Item temp-payload.json, temp-response.json -ErrorAction SilentlyContinue
