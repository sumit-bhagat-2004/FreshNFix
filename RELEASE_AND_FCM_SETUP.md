# FreshNFix Release Setup & Push Notifications Guide

> **📦 For Delivery App Setup**: See [FreshNFix-Delivery/DELIVERY_RELEASE_AND_FCM_SETUP.md](FreshNFix-Delivery/DELIVERY_RELEASE_AND_FCM_SETUP.md)

## 📱 Part 1: Android Release Signing (Main Customer App)

### ✅ What We've Done:
1. **Generated Release Keystore**: `freshnfix-release-key.keystore`
   - Location: `android/app/freshnfix-release-key.keystore`
   - Alias: `freshnfix-key-alias`
   - Password: `FreshNFix@2025` (stored in gradle.properties)
   - Valid for: 10,000 days (~27 years)

2. **Configured Gradle for Release Build**:
   - Added signing config in `android/app/build.gradle`
   - Stored credentials in `android/gradle.properties`
   - Release builds will now be signed automatically

### 🔑 Important: Keep These Safe!
- **Keystore file**: `android/app/freshnfix-release-key.keystore`
- **Passwords**: Stored in `gradle.properties` (DO NOT commit to Git!)

### 📦 Build Release APK:
```bash
cd android
./gradlew assembleRelease
```

Output APK: `android/app/build/outputs/apk/release/app-release.apk`

### 📦 Build Release AAB (for Play Store):
```bash
cd android
./gradlew bundleRelease
```

Output AAB: `android/app/build/outputs/bundle/release/app-release.aab`

---

## 🔔 Part 2: Firebase Cloud Messaging (FCM) Setup

### Step 1: Create Firebase Project

1. **Go to Firebase Console**: https://console.firebase.google.com/
2. **Create New Project** or select existing
3. **Add Android App**:
   - Package name: `com.freshnfix`
   - App nickname: `FreshNFix`
   - Debug SHA-1: Get with `cd android && ./gradlew signingReport`
   - Release SHA-1: Get with `keytool -list -v -keystore android/app/freshnfix-release-key.keystore -alias freshnfix-key-alias`

4. **Download google-services.json**:
   - Place in: `android/app/google-services.json`
   - Replace the template file we have

### Step 2: Get FCM Server Key

1. In Firebase Console → Project Settings → Cloud Messaging
2. Find "Server Key" under Cloud Messaging API (Legacy)
3. Copy the server key

### Step 3: Store FCM Server Key in AWS

```bash
# Use AWS CLI with amplify-gen2 profile
$env:AWS_PROFILE = 'amplify-gen2'

# Store FCM server key in AWS Systems Manager Parameter Store
aws ssm put-parameter `
  --name "/fcm/server-key" `
  --value "YOUR_FCM_SERVER_KEY_HERE" `
  --type "SecureString" `
  --description "Firebase Cloud Messaging Server Key for FreshNFix"
```

### Step 4: Create DynamoDB Table for FCM Tokens

```bash
aws dynamodb create-table `
  --table-name FCMTokensTable `
  --attribute-definitions `
    AttributeName=userId,AttributeType=S `
    AttributeName=deviceId,AttributeType=S `
  --key-schema `
    AttributeName=userId,KeyType=HASH `
    AttributeName=deviceId,KeyType=RANGE `
  --billing-mode PAY_PER_REQUEST `
  --tags Key=Project,Value=FreshNFix Key=Purpose,Value=PushNotifications
```

### Step 5: Deploy Lambda Functions

#### A. Deploy registerFCMToken Lambda

```bash
# Navigate to Lambda directory
cd d:\Projects\FreshNFix\aws-lambdas\registerFCMToken

# Package Lambda
Compress-Archive -Path "lambda_function.py" -DestinationPath "registerFCMToken.zip" -Force

# Create Lambda function
aws lambda create-function `
  --function-name registerFCMToken `
  --runtime python3.12 `
  --role arn:aws:iam::625512667079:role/IAM_Roles `
  --handler lambda_function.lambda_handler `
  --zip-file fileb://registerFCMToken.zip `
  --timeout 30 `
  --memory-size 128 `
  --description "Register FCM tokens for push notifications"
```

#### B. Deploy sendPushNotification Lambda

**IMPORTANT**: This Lambda needs the `requests` library. Create a deployment package:

```bash
# Navigate to Lambda directory
cd d:\Projects\FreshNFix\aws-lambdas\sendPushNotification

# Create package directory
mkdir package
cd package

# Install requests library
pip install requests -t .

# Copy lambda function
copy ..\lambda_function.py .

# Create zip
Compress-Archive -Path * -DestinationPath "..\sendPushNotification.zip" -Force
cd ..

# Create Lambda function
aws lambda create-function `
  --function-name sendPushNotification `
  --runtime python3.12 `
  --role arn:aws:iam::625512667079:role/IAM_Roles `
  --handler lambda_function.lambda_handler `
  --zip-file fileb://sendPushNotification.zip `
  --timeout 30 `
  --memory-size 128 `
  --description "Send push notifications via FCM"
```

### Step 6: Create API Gateway Endpoint

```bash
# Get your API Gateway REST API ID
$API_ID = "dix5cxhi5i"

# Create resource for FCM token registration
aws apigateway create-resource `
  --rest-api-id $API_ID `
  --parent-id (aws apigateway get-resources --rest-api-id $API_ID --query "items[?path=='/'].id" --output text) `
  --path-part "register-fcm-token"

# Get the resource ID (save this)
$REGISTER_RESOURCE_ID = (aws apigateway get-resources --rest-api-id $API_ID --query "items[?path=='/register-fcm-token'].id" --output text)

# Create POST method
aws apigateway put-method `
  --rest-api-id $API_ID `
  --resource-id $REGISTER_RESOURCE_ID `
  --http-method POST `
  --authorization-type NONE

# Integrate with Lambda
aws apigateway put-integration `
  --rest-api-id $API_ID `
  --resource-id $REGISTER_RESOURCE_ID `
  --http-method POST `
  --type AWS_PROXY `
  --integration-http-method POST `
  --uri "arn:aws:apigateway:ap-south-1:lambda:path/2015-03-31/functions/arn:aws:lambda:ap-south-1:625512667079:function:registerFCMToken/invocations"

# Grant API Gateway permission to invoke Lambda
aws lambda add-permission `
  --function-name registerFCMToken `
  --statement-id apigateway-register-fcm-token `
  --action lambda:InvokeFunction `
  --principal apigateway.amazonaws.com `
  --source-arn "arn:aws:execute-api:ap-south-1:625512667079:$API_ID/*/POST/register-fcm-token"

# Deploy API
aws apigateway create-deployment `
  --rest-api-id $API_ID `
  --stage-name prod `
  --description "Deploy FCM token registration endpoint"
```

### Step 7: Install Dependencies

```bash
cd d:\Projects\FreshNFix

# Install Firebase Messaging package
npm install @react-native-firebase/messaging@^23.3.1

# Install for iOS (if applicable)
cd ios
pod install
cd ..
```

---

## 🔄 Part 3: How Push Notifications Work

### Flow Diagram:
```
1. App Starts → NotificationService.configure()
2. FCM generates token → onRegister callback
3. User logs in → App.tsx registers token with backend
4. Token stored in DynamoDB (FCMTokensTable)

When backend wants to send notification:
5. Backend calls sendPushNotification Lambda
6. Lambda retrieves user's FCM tokens from DynamoDB
7. Lambda sends notification via FCM API
8. FCM delivers to user's device(s)
9. NotificationService displays notification
```

### Triggering Notifications from Backend:

#### Example: Order Status Update
Add this to your existing order status Lambda:

```python
import boto3

lambda_client = boto3.client('lambda')

def notify_user(user_id, title, message, order_data):
    """Send push notification to user"""
    payload = {
        'userId': user_id,
        'title': title,
        'message': message,
        'data': order_data
    }
    
    lambda_client.invoke(
        FunctionName='sendPushNotification',
        InvocationType='Event',  # Async
        Payload=json.dumps(payload)
    )

# Example usage in your order Lambda:
notify_user(
    user_id='user-123',
    title='Order Update',
    message='Your order is out for delivery!',
    order_data={
        'orderId': 'order-456',
        'status': 'out_for_delivery',
        'action': 'open_order_tracking'
    }
)
```

---

## 🧪 Part 4: Testing

### Test Local Notification:
```typescript
// In your app, call:
notificationService.testLocalNotification();
```

### Test FCM Token Registration:
1. Run app and log in
2. Check CloudWatch logs for `registerFCMToken` Lambda
3. Verify token in DynamoDB:
```bash
aws dynamodb scan --table-name FCMTokensTable
```

### Test Push Notification:
```bash
# Invoke sendPushNotification Lambda
aws lambda invoke `
  --function-name sendPushNotification `
  --payload '{"userId":"YOUR_USER_ID","title":"Test","message":"Hello from FCM!"}' `
  output.json

cat output.json
```

---

## 📋 Checklist

### Release Build:
- [ ] Keystore generated and secured
- [ ] Passwords stored in gradle.properties
- [ ] gradle.properties added to .gitignore
- [ ] Test release build: `./gradlew assembleRelease`

### Firebase Setup:
- [ ] Firebase project created
- [ ] Android app added to Firebase
- [ ] google-services.json downloaded and placed
- [ ] SHA-1 certificates added (debug + release)
- [ ] FCM Server Key retrieved

### AWS Setup:
- [ ] FCM Server Key stored in AWS SSM
- [ ] DynamoDB FCMTokensTable created
- [ ] registerFCMToken Lambda deployed
- [ ] sendPushNotification Lambda deployed (with requests library)
- [ ] API Gateway endpoint created
- [ ] Lambda permissions granted

### App Setup:
- [ ] @react-native-firebase/messaging installed
- [ ] NotificationService updated with FCM
- [ ] App.tsx registers tokens on login
- [ ] apiSlice has registerFCMToken endpoint

### Testing:
- [ ] Local notification works
- [ ] FCM token registered in DynamoDB
- [ ] Push notification received on device

---

## 🚨 Troubleshooting

### Issue: "FCM token not generated"
**Solution**: Check google-services.json is in android/app/ and run `./gradlew clean`

### Issue: "Notification not received"
**Solution**: 
1. Check device has internet
2. Verify token in DynamoDB
3. Check CloudWatch logs for sendPushNotification Lambda
4. Verify FCM Server Key is correct

### Issue: "Build fails with google-services.json not found"
**Solution**: Make sure google-services.json exists at `android/app/google-services.json`

### Issue: "Lambda can't send notification"
**Solution**: 
1. Verify FCM Server Key in AWS SSM: `aws ssm get-parameter --name /fcm/server-key --with-decryption`
2. Check Lambda has internet access (not in VPC without NAT)
3. Check requests library is included in Lambda package

---

## 📚 Additional Resources

- [React Native Firebase Messaging](https://rnfirebase.io/messaging/usage)
- [FCM HTTP v1 API](https://firebase.google.com/docs/cloud-messaging/send-message)
- [Android App Signing](https://developer.android.com/studio/publish/app-signing)
- [AWS Systems Manager Parameter Store](https://docs.aws.amazon.com/systems-manager/latest/userguide/systems-manager-parameter-store.html)

---

## 🔐 Security Notes

1. **Never commit these files**:
   - `android/app/freshnfix-release-key.keystore`
   - `android/gradle.properties` (contains passwords)
   - `android/app/google-services.json` (use template)

2. **Add to .gitignore**:
```gitignore
# Signing
*.keystore
!debug.keystore
gradle.properties

# Firebase
google-services.json
```

3. **Backup keystore securely**:
   - Store in encrypted cloud storage
   - Keep multiple backups
   - **NEVER lose this file** - you can't update the app without it!

---

## ✅ Summary

You now have:
1. ✅ Release-ready Android app with signing configured (Main Customer App)
2. ✅ FCM push notifications setup for customers
3. ✅ Backend Lambda functions for notifications
4. ✅ Automatic token registration on login
5. ✅ Complete notification infrastructure

**For Delivery App**: The delivery app has its own separate setup. See [FreshNFix-Delivery/DELIVERY_RELEASE_AND_FCM_SETUP.md](FreshNFix-Delivery/DELIVERY_RELEASE_AND_FCM_SETUP.md) for:
- Separate release keystore
- Separate Firebase project/app configuration
- Dedicated Lambda functions for delivery staff notifications
- Separate DynamoDB table for delivery tokens

**Next Steps**:
1. Download google-services.json from Firebase
2. Store FCM Server Key in AWS SSM
3. Deploy Lambda functions
4. Test notifications
5. Build release APK/AAB
6. Submit to Play Store!
