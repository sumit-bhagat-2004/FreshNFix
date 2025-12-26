# Test FCM for Main Customer App

$env:AWS_PROFILE = 'amplify-gen2'
$region = 'ap-south-1'

Write-Host "`n================================" -ForegroundColor Cyan
Write-Host "  FCM Test - Main Customer App" -ForegroundColor Cyan
Write-Host "================================`n" -ForegroundColor Cyan

# Step 1: Check registered tokens
Write-Host "Step 1: Checking registered FCM tokens..." -ForegroundColor Yellow
$tokens = aws dynamodb scan --table-name FCMTokensTable --region $region --output json | ConvertFrom-Json

if ($tokens.Count -eq 0) {
    Write-Host "❌ No FCM tokens found! Please install and open the app first." -ForegroundColor Red
    exit 1
}

Write-Host "✅ Found $($tokens.Count) registered token(s)`n" -ForegroundColor Green

# Show tokens
$tokens.Items | ForEach-Object -Begin { $i = 1 } -Process {
    $userId = $_.userId.S
    $deviceId = $_.deviceId.S
    $platform = $_.platform.S
    Write-Host "  $i. UserId: $userId | Device: $deviceId | Platform: $platform" -ForegroundColor White
    $i++
}

# Step 2: Select user to send notification
Write-Host "`nStep 2: Select user to send notification to" -ForegroundColor Yellow
if ($tokens.Count -eq 1) {
    $selectedUserId = $tokens.Items[0].userId.S
    Write-Host "Auto-selected: $selectedUserId" -ForegroundColor White
} else {
    $index = Read-Host "Enter number (1-$($tokens.Count))"
    $selectedUserId = $tokens.Items[[int]$index - 1].userId.S
    Write-Host "Selected: $selectedUserId" -ForegroundColor White
}

# Step 3: Send test notification
Write-Host "`nStep 3: Sending test notification..." -ForegroundColor Yellow

$payload = @{
    userId = $selectedUserId
    title = "🎉 Test Notification"
    message = "Hello! Your FCM is working perfectly. Time: $(Get-Date -Format 'HH:mm:ss')"
    data = @{
        type = "test"
        timestamp = (Get-Date -Format "yyyy-MM-dd HH:mm:ss")
        action = "view_home"
    }
} | ConvertTo-Json -Depth 10

# Save payload to temp file
$payload | Out-File -FilePath "temp-fcm-payload.json" -Encoding UTF8

# Invoke Lambda
Write-Host "Invoking Lambda function..." -ForegroundColor Gray
aws lambda invoke `
    --function-name sendPushNotification `
    --payload file://temp-fcm-payload.json `
    --region $region `
    --output json `
    temp-fcm-response.json | Out-Null

# Check response
if ($LASTEXITCODE -eq 0) {
    $response = Get-Content temp-fcm-response.json | ConvertFrom-Json
    
    Write-Host "`n✅ Notification sent!" -ForegroundColor Green
    Write-Host "`nResponse:" -ForegroundColor Cyan
    $response | ConvertTo-Json -Depth 10 | Write-Host
    
    # Check your phone
    Write-Host "`n📱 Check your phone for the notification!" -ForegroundColor Yellow
    Write-Host "   If you don't see it:" -ForegroundColor Gray
    Write-Host "   1. Make sure the app is installed and has been opened once" -ForegroundColor Gray
    Write-Host "   2. Check notification permissions are granted" -ForegroundColor Gray
    Write-Host "   3. Try clearing and re-installing the app" -ForegroundColor Gray
} else {
    Write-Host "`n❌ Failed to send notification!" -ForegroundColor Red
    Get-Content temp-fcm-response.json | Write-Host -ForegroundColor Red
}

# Cleanup
Remove-Item temp-fcm-payload.json, temp-fcm-response.json -ErrorAction SilentlyContinue

Write-Host "`n================================`n" -ForegroundColor Cyan
