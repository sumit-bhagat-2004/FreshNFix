# Environment Setup Guide

## Prerequisites

Before running this project, you need to set up your development environment with the required configuration files.

## Required Configuration Files

### 1. Firebase Configuration

1. Copy the template file:
   ```bash
   cp android/app/google-services.json.template android/app/google-services.json
   ```

2. Get your Firebase configuration from the Firebase Console:
   - Go to [Firebase Console](https://console.firebase.google.com/)
   - Select your project
   - Go to Project Settings > General > Your apps
   - Download the `google-services.json` file for Android
   - Replace the template values with your actual Firebase configuration

### 2. AWS Amplify Configuration

1. Copy the template file:
   ```bash
   cp amplify_outputs.json.template amplify_outputs.json
   ```

2. Set up AWS Amplify:
   - Install AWS CLI and configure your credentials
   - Run `amplify init` in your project root
   - Configure authentication with `amplify add auth`
   - Run `amplify push` to deploy resources
   - The `amplify_outputs.json` file will be generated automatically

### 3. AWS Credentials

Configure your AWS credentials using one of these methods:

**Option A: AWS CLI**
```bash
aws configure --profile amplify-gen2
```

**Option B: Environment Variables**
Create a `.env` file in the project root:
```
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_REGION=your_region
```

## Security Notes

- Never commit actual configuration files with real credentials
- Use the provided templates as guides for your local setup
- Keep your AWS credentials secure and rotate them regularly
- Use IAM roles with minimal required permissions

## Getting Started

After setting up the configuration files:

1. Install dependencies:
   ```bash
   npm install
   ```

2. For iOS:
   ```bash
   cd ios && pod install && cd ..
   ```

3. Run the app:
   ```bash
   npx react-native run-android
   # or
   npx react-native run-ios
   ```