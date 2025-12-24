# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# Add any project specific keep options here:

# React Native Geolocation Service - Keep Google Play Services classes
-keep class com.google.android.gms.location.** { *; }
-keep class com.google.android.gms.common.** { *; }
-keep class com.google.android.gms.tasks.** { *; }

# Keep FusedLocationProviderClient interface
-keep interface com.google.android.gms.location.FusedLocationProviderClient { *; }

# Keep location-related classes
-keep class com.agontuk.RNFusedLocation.** { *; }
