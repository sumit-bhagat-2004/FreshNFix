# 🚀 FreshNFix Apps - Complete Setup Guide for Beginners

**Last Updated**: December 26, 2025

This guide will walk you through setting up push notifications and building release versions for both FreshNFix apps. Everything is explained step-by-step!

---

## 📱 What You're Setting Up

You have **TWO separate apps**:
1. **FreshNFix** - Main customer app (for ordering food)
2. **FreshNFix Delivery** - Delivery staff app (for drivers)

Each app needs:
- Release signing keys (to publish on Play Store)
- Firebase Cloud Messaging (for push notifications)
- AWS infrastructure (to send notifications)

---

## 📂 Project Structure

```
D:\Projects\FreshNFix\
├── android/                           # Main app Android files
│   ├── app/
│   │   ├── freshnfix-release-key.keystore    # ⚠️ KEEP THIS SAFE!
│   │   └── google-services.json              # From Firebase (to download)
│   └── gradle.properties                      # Contains passwords
│
├── FreshNFix-Delivery/                # Delivery app
│   └── android/
│       ├── app/
│       │   ├── freshnfix-delivery-release-key.keystore  # ⚠️ KEEP THIS SAFE!
│       │   └── google-services.json          # From Firebase (to download)
│       └── gradle.properties                  # Contains passwords
│
└── aws-lambdas/                       # Backend functions
    ├── registerFCMToken/
    ├── registerFCMTokenDelivery/
    ├── sendPushNotification/
    └── sendPushNotificationDelivery/
```

---

## ✅ What's Already Done

✅ Release signing keys created for both apps  
✅ Build configuration updated  
✅ AWS infrastructure deployed (DynamoDB, Lambda, API Gateway)  
✅ Lambda functions created and deployed  
✅ API endpoints ready  

---

## 🔥 What You Need to Do

### Part 1: Firebase Setup (Required for Push Notifications)
### Part 2: Store Firebase Keys in AWS
### Part 3: Update App Code
### Part 4: Build & Test Apps

---

# 📖 PART 1: Firebase Setup

## Step 1.1: Create Firebase Projects

### For Main Customer App

1. **Go to Firebase Console**
   - Open: https://console.firebase.google.com/
   - Click: **"Add project"** or **"Create a project"**

2. **Create Project**
   - Project name: `FreshNFix` (or any name you like)
   - Click: **Continue**
   - Disable Google Analytics (optional)
   - Click: **Create project**
   - Wait for setup to complete
   - Click: **Continue**

3. **Add Android App**
   - Click: Android icon (robot)
   - Android package name: **`com.freshnfix`**
   - App nickname: `FreshNFix Customer App`
   - Click: **Register app**

4. **Add SHA-1 Certificates**
   
   Open PowerShell in `D:\Projects\FreshNFix` and run:
   
   ```powershell
   # Get Debug SHA-1
   cd android
   .\gradlew signingReport
   ```
   
   Look for the **SHA1** under **Variant: debug**. Copy it.
   
   Then get Release SHA-1:
   ```powershell
   cd app
   keytool -list -v -keystore freshnfix-release-key.keystore -alias freshnfix-key-alias -storepass "FreshNFix@2025"
   ```
   
   Look for **SHA1:** and copy it.
   
   In Firebase Console:
   - Paste both SHA-1 fingerprints (click "Add fingerprint" for the second one)
   - Click: **Next**

5. **Download google-services.json**
   - Click: **Download google-services.json**
   - **IMPORTANT**: Save it to:
     ```
     D:\Projects\FreshNFix\android\app\google-services.json
     ```
   - Click: **Next**
   - Click: **Continue to console**

6. **Get FCM Server Key**
   - In Firebase Console, go to: **Project Settings** (gear icon)
   - Click: **Cloud Messaging** tab
   - Under **Cloud Messaging API (Legacy)**, find **"Server key"**
   - Click to copy the key
   - **SAVE THIS KEY** - You'll need it in Part 2!

---

### For Delivery App

1. **Create Another Project** (or add to existing)
   
   **Option A - Separate Project** (Recommended):
   - Click: **Add project**
   - Project name: `FreshNFix-Delivery`
   - Follow same steps as above
   
   **Option B - Same Project**:
   - Stay in same Firebase project
   - Add another Android app

2. **Add Android App**
   - Click: Android icon
   - Android package name: **`com.freshnfix.delivery`** (or your delivery package)
   - App nickname: `FreshNFix Delivery App`
   - Click: **Register app**

3. **Add SHA-1 Certificates**
   
   Open PowerShell in `D:\Projects\FreshNFix\FreshNFix-Delivery` and run:
   
   ```powershell
   # Get Debug SHA-1
   cd android
   .\gradlew signingReport
   ```
   
   Get Release SHA-1 (it's already been generated):
   ```
   SHA1: BE:74:D7:C4:4F:2B:6A:78:5A:F9:DA:72:33:15:1A:AB:0E:7B:66:3E
   ```
   
   Add both to Firebase Console.

4. **Download google-services.json**
   - Download it
   - **IMPORTANT**: Save it to:
     ```
     D:\Projects\FreshNFix\FreshNFix-Delivery\android\app\google-services.json
     ```

5. **Get FCM Server Key**
   - Same process as main app
   - **SAVE THIS KEY** separately from main app key!

---

# 🔐 PART 2: Store Firebase Keys in AWS

Now you'll store the FCM Server Keys securely in AWS.

Open PowerShell in `D:\Projects\FreshNFix` and run:

```powershell
# Set AWS profile
$env:AWS_PROFILE = 'amplify-gen2'

# Store MAIN APP FCM Key
aws ssm put-parameter `
  --name "/fcm/server-key" `
  --value "PASTE_YOUR_MAIN_APP_FCM_KEY_HERE" `
  --type "SecureString" `
  --description "FCM Server Key for FreshNFix Main App" `
  --region ap-south-1

# Store DELIVERY APP FCM Key
aws ssm put-parameter `
  --name "/fcm/delivery-server-key" `
  --value "PASTE_YOUR_DELIVERY_APP_FCM_KEY_HERE" `
  --type "SecureString" `
  --description "FCM Server Key for FreshNFix Delivery App" `
  --region ap-south-1
```

**Expected Output:**
```json
{
    "Version": 1,
    "Tier": "Standard"
}
```

---

# 💻 PART 3: Update App Code

## Step 3.1: Update Main Customer App

### 1. Update apiSlice.ts

Open: `D:\Projects\FreshNFix\src\store\apiSlice.ts`

Find the section with API endpoints and add/update:

```typescript
// Add this endpoint
registerFCMToken: builder.mutation({
  query: (tokenData) => ({
    url: 'https://dix5cxhi5i.execute-api.ap-south-1.amazonaws.com/prod/register-fcm-token',
    method: 'POST',
    body: tokenData,
  }),
}),
```

Make sure it's exported:
```typescript
export const {
  useRegisterFCMTokenMutation,
  // ... other exports
} = apiSlice;
```

### 2. Verify NotificationService.ts

File: `D:\Projects\FreshNFix\src\services\NotificationService.ts`

Make sure it has the FCM configuration. It should already be set up.

### 3. Verify App.tsx

File: `D:\Projects\FreshNFix\App.tsx`

Make sure it registers FCM tokens on login. It should already be configured.

---

## Step 3.2: Update Delivery App

### 1. Update apiSlice.ts

Open: `D:\Projects\FreshNFix\FreshNFix-Delivery\src\store\apiSlice.ts`

Add/update the endpoint (note the different URL):

```typescript
registerFCMToken: builder.mutation({
  query: (tokenData) => ({
    url: 'https://dix5cxhi5i.execute-api.ap-south-1.amazonaws.com/prod/register-fcm-token-delivery',
    method: 'POST',
    body: tokenData,
  }),
}),
```

### 2. Update App.tsx for Delivery

File: `D:\Projects\FreshNFix\FreshNFix-Delivery\App.tsx`

Make sure it uses `staffId` instead of `userId`:

```typescript
await registerFCMToken({
  staffId: staffId,  // NOT userId!
  fcmToken: token,
  deviceId,
  platform: Platform.OS,
}).unwrap();
```

---

# 🔨 PART 4: Build Release APKs

## Step 4.1: Clean Build Environment

Open PowerShell in `D:\Projects\FreshNFix`:

```powershell
# Clean Main App
cd android
.\gradlew clean
cd ..

# Clean Delivery App
cd FreshNFix-Delivery\android
.\gradlew clean
cd ..\..
```

---

## Step 4.2: Build Main Customer App

```powershell
cd D:\Projects\FreshNFix

# Option A: Build APK (for testing)
cd android
.\gradlew assembleRelease

# Option B: Build AAB (for Play Store)
.\gradlew bundleRelease
```

**Output locations:**
- APK: `android\app\build\outputs\apk\release\app-release.apk`
- AAB: `android\app\build\outputs\bundle\release\app-release.aab`

---

## Step 4.3: Build Delivery App

```powershell
cd D:\Projects\FreshNFix\FreshNFix-Delivery

# Option A: Build APK (for testing)
cd android
.\gradlew assembleRelease

# Option B: Build AAB (for Play Store)
.\gradlew bundleRelease
```

**Output locations:**
- APK: `android\app\build\outputs\apk\release\app-release.apk`
- AAB: `android\app\build\outputs\bundle\release\app-release.aab`

---

# 🧪 PART 5: Testing

## Test 1: Install and Run Apps

### Install Main App:
```powershell
cd D:\Projects\FreshNFix
adb install android\app\build\outputs\apk\release\app-release.apk
```

### Install Delivery App:
```powershell
cd D:\Projects\FreshNFix\FreshNFix-Delivery
adb install android\app\build\outputs\apk\release\app-release.apk
```

---

## Test 2: Verify FCM Token Registration

### For Main App:
1. Open the app
2. Log in as a customer
3. Check AWS logs:

```powershell
$env:AWS_PROFILE = 'amplify-gen2'
aws logs tail /aws/lambda/registerFCMToken --follow --region ap-south-1
```

### For Delivery App:
1. Open the delivery app
2. Log in as staff
3. Check AWS logs:

```powershell
$env:AWS_PROFILE = 'amplify-gen2'
aws logs tail /aws/lambda/registerFCMTokenDelivery --follow --region ap-south-1
```

You should see log entries showing tokens being registered.

---

## Test 3: Check Tokens in Database

```powershell
$env:AWS_PROFILE = 'amplify-gen2'

# Check main app tokens
aws dynamodb scan --table-name FCMTokensTable --region ap-south-1

# Check delivery app tokens
aws dynamodb scan --table-name FCMTokensDeliveryTable --region ap-south-1
```

---

## Test 4: Send Test Notifications

### Test Main App Notification:
```powershell
$env:AWS_PROFILE = 'amplify-gen2'

$payload = @{
    userId = "YOUR_USER_ID_HERE"
    title = "Test Notification"
    message = "Hello from FreshNFix!"
    data = @{
        type = "test"
        action = "open_app"
    }
} | ConvertTo-Json -Compress

$payload | Out-File -FilePath payload.json -Encoding utf8

aws lambda invoke `
  --function-name sendPushNotification `
  --payload file://payload.json `
  --region ap-south-1 `
  output.json

Get-Content output.json
```

### Test Delivery App Notification:
```powershell
$env:AWS_PROFILE = 'amplify-gen2'

$payload = @{
    staffId = "YOUR_STAFF_ID_HERE"
    title = "New Order"
    message = "You have a new delivery!"
    data = @{
        orderId = "order-123"
        action = "view_order"
    }
} | ConvertTo-Json -Compress

$payload | Out-File -FilePath payload-delivery.json -Encoding utf8

aws lambda invoke `
  --function-name sendPushNotificationDelivery `
  --payload file://payload-delivery.json `
  --region ap-south-1 `
  output-delivery.json

Get-Content output-delivery.json
```

---

# 📋 Quick Reference - All Commands

## Copy these files to this folder:
```
D:\Projects\FreshNFix\SETUP_FILES\
```

Create this folder and copy:

```powershell
# Create folder
New-Item -Path "D:\Projects\FreshNFix\SETUP_FILES" -ItemType Directory -Force

# Copy main app keystore
Copy-Item "android\app\freshnfix-release-key.keystore" "SETUP_FILES\"

# Copy delivery app keystore
Copy-Item "FreshNFix-Delivery\android\app\freshnfix-delivery-release-key.keystore" "SETUP_FILES\"

# Save passwords to text file (KEEP THIS SECURE!)
@"
MAIN APP:
Keystore: freshnfix-release-key.keystore
Alias: freshnfix-key-alias
Password: FreshNFix@2025

DELIVERY APP:
Keystore: freshnfix-delivery-release-key.keystore
Alias: freshnfix-delivery-alias
Password: FreshNFixDelivery@2025
Release SHA-1: BE:74:D7:C4:4F:2B:6A:78:5A:F9:DA:72:33:15:1A:AB:0E:7B:66:3E
"@ | Out-File "SETUP_FILES\PASSWORDS.txt"

Write-Host "✅ All files copied to SETUP_FILES folder!" -ForegroundColor Green
```

---

## All Commands in One Place

### Setup AWS (One Time):
```powershell
$env:AWS_PROFILE = 'amplify-gen2'

# Store FCM keys (replace with your actual keys)
aws ssm put-parameter --name "/fcm/server-key" --value "YOUR_MAIN_FCM_KEY" --type "SecureString" --region ap-south-1
aws ssm put-parameter --name "/fcm/delivery-server-key" --value "YOUR_DELIVERY_FCM_KEY" --type "SecureString" --region ap-south-1
```

### Build Main App:
```powershell
cd D:\Projects\FreshNFix\android
.\gradlew clean
.\gradlew assembleRelease
# Output: app\build\outputs\apk\release\app-release.apk
```

### Build Delivery App:
```powershell
cd D:\Projects\FreshNFix\FreshNFix-Delivery\android
.\gradlew clean
.\gradlew assembleRelease
# Output: app\build\outputs\apk\release\app-release.apk
```

### View Logs:
```powershell
$env:AWS_PROFILE = 'amplify-gen2'

# Main app
aws logs tail /aws/lambda/registerFCMToken --follow --region ap-south-1

# Delivery app
aws logs tail /aws/lambda/registerFCMTokenDelivery --follow --region ap-south-1
```

---

# 🚨 Common Issues & Solutions

## Issue 1: "google-services.json not found"
**Solution:** Make sure you downloaded it from Firebase and placed it in:
- Main app: `D:\Projects\FreshNFix\android\app\google-services.json`
- Delivery app: `D:\Projects\FreshNFix\FreshNFix-Delivery\android\app\google-services.json`

## Issue 2: Build fails with "keystore not found"
**Solution:** The keystores should be at:
- Main: `android\app\freshnfix-release-key.keystore`
- Delivery: `FreshNFix-Delivery\android\app\freshnfix-delivery-release-key.keystore`

## Issue 3: Notifications not received
**Solution:**
1. Check FCM keys are stored in AWS SSM
2. Verify app has internet connection
3. Check CloudWatch logs for errors
4. Verify token is in DynamoDB table

## Issue 4: AWS commands fail
**Solution:** 
```powershell
# Verify AWS credentials
$env:AWS_PROFILE = 'amplify-gen2'
aws sts get-caller-identity
```

---

# 📚 Important Files Reference

## Main Customer App

| File | Location | Purpose |
|------|----------|---------|
| Keystore | `android/app/freshnfix-release-key.keystore` | Signs release builds |
| Firebase Config | `android/app/google-services.json` | Firebase integration |
| Gradle Props | `android/gradle.properties` | Build configuration |
| API Config | `src/store/apiSlice.ts` | API endpoints |
| Notification Service | `src/services/NotificationService.ts` | FCM handling |

## Delivery App

| File | Location | Purpose |
|------|----------|---------|
| Keystore | `FreshNFix-Delivery/android/app/freshnfix-delivery-release-key.keystore` | Signs release builds |
| Firebase Config | `FreshNFix-Delivery/android/app/google-services.json` | Firebase integration |
| Gradle Props | `FreshNFix-Delivery/android/gradle.properties` | Build configuration |
| API Config | `FreshNFix-Delivery/src/store/apiSlice.ts` | API endpoints |

---

# 🔐 Security Checklist

## ⚠️ NEVER COMMIT THESE FILES TO GIT:

```gitignore
# Add to .gitignore
*.keystore
!debug.keystore
android/gradle.properties
FreshNFix-Delivery/android/gradle.properties
android/app/google-services.json
FreshNFix-Delivery/android/app/google-services.json
SETUP_FILES/
```

## ✅ BACKUP THESE FILES (Keep them safe!):
- [ ] `freshnfix-release-key.keystore`
- [ ] `freshnfix-delivery-release-key.keystore`
- [ ] `PASSWORDS.txt` (from SETUP_FILES folder)
- [ ] Both `google-services.json` files
- [ ] Both `gradle.properties` files

**Why?** Without these, you can't update your apps on Play Store!

---

# 🎯 Deployment Checklist

## Before Submitting to Play Store:

### Main Customer App
- [ ] Firebase project created
- [ ] google-services.json downloaded and placed
- [ ] FCM Server Key stored in AWS
- [ ] App code updated with API endpoint
- [ ] Release APK/AAB built successfully
- [ ] App tested on real device
- [ ] Push notifications working
- [ ] Version number updated in `build.gradle`

### Delivery App
- [ ] Firebase project/app created
- [ ] google-services.json downloaded and placed
- [ ] FCM Server Key stored in AWS
- [ ] App code updated with API endpoint (delivery URL!)
- [ ] Release APK/AAB built successfully
- [ ] App tested on real device
- [ ] Push notifications working
- [ ] Version number updated in `build.gradle`

---

# 📞 Need Help?

## Check Documentation:
- [RELEASE_AND_FCM_SETUP.md](RELEASE_AND_FCM_SETUP.md) - Main app setup
- [FreshNFix-Delivery/DELIVERY_RELEASE_AND_FCM_SETUP.md](FreshNFix-Delivery/DELIVERY_RELEASE_AND_FCM_SETUP.md) - Delivery app
- [AWS_DEPLOYMENT_COMPLETE.md](AWS_DEPLOYMENT_COMPLETE.md) - AWS infrastructure
- [API_ENDPOINTS.md](API_ENDPOINTS.md) - API reference

## Common Commands:

### Check AWS Resources:
```powershell
$env:AWS_PROFILE = 'amplify-gen2'

# List tables
aws dynamodb list-tables --region ap-south-1

# List Lambda functions
aws lambda list-functions --region ap-south-1 --query "Functions[].FunctionName"

# Check if FCM keys exist
aws ssm get-parameter --name "/fcm/server-key" --region ap-south-1
aws ssm get-parameter --name "/fcm/delivery-server-key" --region ap-south-1
```

### Get SHA-1 Fingerprints:
```powershell
# Main app debug
cd D:\Projects\FreshNFix\android
.\gradlew signingReport

# Main app release
keytool -list -v -keystore app\freshnfix-release-key.keystore -alias freshnfix-key-alias -storepass "FreshNFix@2025"

# Delivery app release (SHA-1 already known):
# BE:74:D7:C4:4F:2B:6A:78:5A:F9:DA:72:33:15:1A:AB:0E:7B:66:3E
```

---

# ✅ You're All Set!

Once you've completed all steps:
1. Both apps will have release builds ready
2. Push notifications will work
3. Apps can be submitted to Play Store

**Remember:** Keep your keystores and passwords safe. Losing them means you can't update your apps!

Good luck! 🚀
