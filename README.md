# FreshNFix 🍔🔧

![React Native](https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![AWS Amplify](https://img.shields.io/badge/AWS_Amplify-FF9900?style=for-the-badge&logo=aws-amplify&logoColor=white)
![AWS Lambda](https://img.shields.io/badge/AWS_Lambda-FF9900?style=for-the-badge&logo=aws-lambda&logoColor=white)
![Redux Toolkit](https://img.shields.io/badge/Redux-593D88?style=for-the-badge&logo=redux&logoColor=white)

**FreshNFix** is a comprehensive, multi-sided mobile platform encompassing a Customer App, a Delivery Partner App, and Admin/Staff management capabilities. Designed for scale and performance, it facilitates seamless ordering, real-time inventory management, and live delivery tracking with a highly secure serverless architecture.

---

## 🚀 Platform Ecosystem

The repository contains a multi-app architecture orchestrated via synchronized scripts (`run-both-apps.bat`, `start-customer-app.bat`, `start-delivery-app.bat`):
1. **Customer App:** Allows users to browse products/restaurants, manage carts, checkout securely, and track orders via GPS. Features advanced capabilities like Barcode Scanning and Voice Search.
2. **Delivery/Staff App:** Empowers delivery personnel with order assignments, optimized routing, real-time location broadcasting, and delivery status updates.
3. **Admin/Management:** Integrated screens for Staff Management, Inventory Management, and Support Ticketing.

---

## 🛠️ Tech Stack & Architecture

### **Frontend (Mobile)**
* **Framework:** React Native (Bare Workflow)
* **Language:** TypeScript (Strict typing for robust development)
* **State Management:** Redux Toolkit (`apiSlice.ts`, `cartSlice.ts`, `authSlice.ts`)
* **Navigation:** React Navigation v6 (Bottom Tabs, Stack, Linking Configurations)
* **UI/UX:** Custom Design Tokens (`designTokens.ts`), dynamic theming, and smooth React Native Reanimated page transitions.

### **Backend (Serverless)**
* **Infrastructure:** AWS Amplify (`amplify/backend.ts`)
* **Compute:** AWS Lambda (Python scripts for routing logic, e.g., `assignOrderToDeliveryBoy.py`, `updateDeliveryLocation.py`)
* **Database:** Amazon DynamoDB
* **Authentication:** AWS Cognito (Phone/OTP-based passwordless entry)

### **Integrations & Native Features**
* **Payments:** Razorpay API (`react-native-razorpay`)
* **Mapping & Location:** Google Maps (`MapPicker.tsx`) with background geolocation tracking.
* **Device Hardware:** * Barcode Scanner (`BarcodeScanner.tsx`)
  * Voice Search Recognition (`VoiceSearch.tsx` / `react-native-voice`)
* **Notifications:** Push Notification Service implementation.

---

## 🔒 Security Features

FreshNFix is built with a zero-trust mindset, ensuring data integrity and user privacy at every layer:

* **Authentication & Identity:** Fully integrated with AWS Cognito. Features OTP-based phone verification (`OtpVerificationScreen.tsx`) to prevent brute-force attacks and ensure passwordless security.
* **Role-Based Access Control (RBAC):** Custom hooks (`useCheckUserRole.ts`) and backend verification (`checkUserInCognito.py`) ensure that Customers, Delivery Boys, and Staff can only access their respective domains and data.
* **Secure API Communication:** All interactions with AWS API Gateway are protected via IAM policies and Cognito Authorizers. Cross-Origin Resource Sharing (CORS) is strictly defined (`cors-response.json`).
* **Payment Security:** Transactions are processed off-server using the Razorpay gateway, ensuring PCI-DSS compliance and secure cryptographic checksum validation.
* **Environment Security:** Secrets and keystores are abstracted from the codebase (e.g., `android/app/debug.keystore`, `.xcode.env`), preventing accidental exposure of cloud credentials.

---

## 🌟 Core Features

### **Customer Experience**
* 🎙️ **Voice & Barcode Search:** Advanced search capabilities beyond text.
* 🛒 **Advanced Cart Management:** Dynamic pricing, currency formatting (`currency.ts`), and tax calculations.
* 💳 **Seamless Checkout:** Multi-step checkout flow (Address Management -> Order Review -> Payment Management).
* 📍 **Live Order Tracking:** Real-time map updates polling data from the delivery partner's device.

### **Delivery & Operations**
* 🚥 **Active Status Toggling:** Delivery boys can toggle availability (`updateDeliveryBoyStatus.py`).
* 📡 **Live Location Broadcasting:** Continuous coordinate pushing to DynamoDB (`updateDeliveryLocation.py`).
* 📦 **Order Lifecycle Management:** Accept, pickup, and deliver status updates (`updateOrderStatus.py`).
* 📊 **Inventory & Staff:** Real-time inventory syncing and staff detail modifications directly from the app.

---

## 🏗️ Production Readiness & Feasibility

This project is architected as a **Production-Grade** system, ready for deployment at scale:

* **High Feasibility & Scalability:** By leveraging an AWS Serverless backend (Lambda + DynamoDB), the platform automatically scales compute and database throughput based on user traffic, eliminating server bottleneck issues during peak ordering times.
* **Fault Tolerance:** Implements a `GlobalErrorBoundary` to catch UI crashes gracefully, alongside extensive custom error handling (`AppError.ts`) and network status monitoring (`useNetworkStatus.ts`).
* **Performance Optimization:** Features network request debouncing (`useDebounce.ts`), caching via Redux RTK Query (`apiSlice.ts`), and memoized React components.
* **Maintainability:** Strictly adhered to separation of concerns—Hooks, Services, Store, Themes, and Components are logically decoupled, making future feature iterations rapid and stable.

---

## 💻 Getting Started

### Prerequisites
* Node.js (v16+)
* React Native CLI & Android Studio / Xcode
* AWS CLI configured with appropriate IAM permissions
* Python 3.x (for Lambda development)

### Installation & Execution
1. Clone the repository.
2. Install dependencies for the specific app module:
   ```bash
   cd FreshNFix-Delivery
   npm install
