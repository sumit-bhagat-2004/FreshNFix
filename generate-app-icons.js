/**
 * App Icon Generator Script
 * Generates all required app icon sizes for Android and iOS from the logo image
 */

const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

// Source logo image
const logoPath = path.join(__dirname, 'src', 'assets', 'images', '1000267052.png');

// Android icon sizes (in pixels)
const androidSizes = {
  'mipmap-mdpi': 48,
  'mipmap-hdpi': 72,
  'mipmap-xhdpi': 96,
  'mipmap-xxhdpi': 144,
  'mipmap-xxxhdpi': 192,
};

// iOS icon sizes (in pixels) - actual pixel sizes for each required icon
const iosSizes = [
  { size: 40, scale: 2, name: 'Icon-20@2x.png' },      // 20pt @2x = 40px
  { size: 60, scale: 3, name: 'Icon-20@3x.png' },      // 20pt @3x = 60px
  { size: 58, scale: 2, name: 'Icon-29@2x.png' },      // 29pt @2x = 58px
  { size: 87, scale: 3, name: 'Icon-29@3x.png' },      // 29pt @3x = 87px
  { size: 80, scale: 2, name: 'Icon-40@2x.png' },      // 40pt @2x = 80px
  { size: 120, scale: 3, name: 'Icon-40@3x.png' },     // 40pt @3x = 120px
  { size: 120, scale: 2, name: 'Icon-60@2x.png' },     // 60pt @2x = 120px
  { size: 180, scale: 3, name: 'Icon-60@3x.png' },     // 60pt @3x = 180px
  { size: 1024, scale: 1, name: 'Icon-1024.png' },     // App Store icon
];

async function generateAndroidIcons() {
  console.log('🤖 Generating Android icons...');
  
  for (const [folder, size] of Object.entries(androidSizes)) {
    const outputDir = path.join(__dirname, 'android', 'app', 'src', 'main', 'res', folder);
    
    // Generate ic_launcher.png
    const iconPath = path.join(outputDir, 'ic_launcher.png');
    await sharp(logoPath)
      .resize(size, size, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } })
      .png()
      .toFile(iconPath);
    console.log(`✅ Generated ${folder}/ic_launcher.png (${size}x${size})`);
    
    // Generate ic_launcher_round.png
    const roundIconPath = path.join(outputDir, 'ic_launcher_round.png');
    await sharp(logoPath)
      .resize(size, size, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } })
      .png()
      .toFile(roundIconPath);
    console.log(`✅ Generated ${folder}/ic_launcher_round.png (${size}x${size})`);
  }
  
  console.log('✅ Android icons generated successfully!');
}

async function generateiOSIcons() {
  console.log('🍎 Generating iOS icons...');
  
  const outputDir = path.join(__dirname, 'ios', 'FreshNFix', 'Images.xcassets', 'AppIcon.appiconset');
  
  for (const icon of iosSizes) {
    const iconPath = path.join(outputDir, icon.name);
    await sharp(logoPath)
      .resize(icon.size, icon.size, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } })
      .png()
      .toFile(iconPath);
    console.log(`✅ Generated ${icon.name} (${icon.size}x${icon.size})`);
  }
  
  // Update Contents.json
  const contentsJson = {
    "images": [
      {
        "filename": "Icon-20@2x.png",
        "idiom": "iphone",
        "scale": "2x",
        "size": "20x20"
      },
      {
        "filename": "Icon-20@3x.png",
        "idiom": "iphone",
        "scale": "3x",
        "size": "20x20"
      },
      {
        "filename": "Icon-29@2x.png",
        "idiom": "iphone",
        "scale": "2x",
        "size": "29x29"
      },
      {
        "filename": "Icon-29@3x.png",
        "idiom": "iphone",
        "scale": "3x",
        "size": "29x29"
      },
      {
        "filename": "Icon-40@2x.png",
        "idiom": "iphone",
        "scale": "2x",
        "size": "40x40"
      },
      {
        "filename": "Icon-40@3x.png",
        "idiom": "iphone",
        "scale": "3x",
        "size": "40x40"
      },
      {
        "filename": "Icon-60@2x.png",
        "idiom": "iphone",
        "scale": "2x",
        "size": "60x60"
      },
      {
        "filename": "Icon-60@3x.png",
        "idiom": "iphone",
        "scale": "3x",
        "size": "60x60"
      },
      {
        "filename": "Icon-1024.png",
        "idiom": "ios-marketing",
        "scale": "1x",
        "size": "1024x1024"
      }
    ],
    "info": {
      "author": "xcode",
      "version": 1
    }
  };
  
  const contentsPath = path.join(outputDir, 'Contents.json');
  fs.writeFileSync(contentsPath, JSON.stringify(contentsJson, null, 2));
  console.log('✅ Updated Contents.json');
  
  console.log('✅ iOS icons generated successfully!');
}

async function generateDeliveryAppIcons() {
  console.log('📦 Generating icons for FreshNFix-Delivery app...');
  
  // Android icons for delivery app
  console.log('🤖 Generating Android icons for Delivery app...');
  for (const [folder, size] of Object.entries(androidSizes)) {
    const outputDir = path.join(__dirname, 'FreshNFix-Delivery', 'android', 'app', 'src', 'main', 'res', folder);
    
    // Create directory if it doesn't exist
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
    
    // Generate ic_launcher.png
    const iconPath = path.join(outputDir, 'ic_launcher.png');
    await sharp(logoPath)
      .resize(size, size, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } })
      .png()
      .toFile(iconPath);
    console.log(`✅ Generated Delivery/${folder}/ic_launcher.png (${size}x${size})`);
    
    // Generate ic_launcher_round.png
    const roundIconPath = path.join(outputDir, 'ic_launcher_round.png');
    await sharp(logoPath)
      .resize(size, size, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } })
      .png()
      .toFile(roundIconPath);
    console.log(`✅ Generated Delivery/${folder}/ic_launcher_round.png (${size}x${size})`);
  }
  
  // iOS icons for delivery app
  console.log('🍎 Generating iOS icons for Delivery app...');
  const iosOutputDir = path.join(__dirname, 'FreshNFix-Delivery', 'ios', 'FreshNFix', 'Images.xcassets', 'AppIcon.appiconset');
  
  // Create directory if it doesn't exist
  if (!fs.existsSync(iosOutputDir)) {
    fs.mkdirSync(iosOutputDir, { recursive: true });
  }
  
  for (const icon of iosSizes) {
    const iconPath = path.join(iosOutputDir, icon.name);
    await sharp(logoPath)
      .resize(icon.size, icon.size, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } })
      .png()
      .toFile(iconPath);
    console.log(`✅ Generated Delivery/${icon.name} (${icon.size}x${icon.size})`);
  }
  
  // Update Contents.json for delivery app
  const contentsJson = {
    "images": [
      {
        "filename": "Icon-20@2x.png",
        "idiom": "iphone",
        "scale": "2x",
        "size": "20x20"
      },
      {
        "filename": "Icon-20@3x.png",
        "idiom": "iphone",
        "scale": "3x",
        "size": "20x20"
      },
      {
        "filename": "Icon-29@2x.png",
        "idiom": "iphone",
        "scale": "2x",
        "size": "29x29"
      },
      {
        "filename": "Icon-29@3x.png",
        "idiom": "iphone",
        "scale": "3x",
        "size": "29x29"
      },
      {
        "filename": "Icon-40@2x.png",
        "idiom": "iphone",
        "scale": "2x",
        "size": "40x40"
      },
      {
        "filename": "Icon-40@3x.png",
        "idiom": "iphone",
        "scale": "3x",
        "size": "40x40"
      },
      {
        "filename": "Icon-60@2x.png",
        "idiom": "iphone",
        "scale": "2x",
        "size": "60x60"
      },
      {
        "filename": "Icon-60@3x.png",
        "idiom": "iphone",
        "scale": "3x",
        "size": "60x60"
      },
      {
        "filename": "Icon-1024.png",
        "idiom": "ios-marketing",
        "scale": "1x",
        "size": "1024x1024"
      }
    ],
    "info": {
      "author": "xcode",
      "version": 1
    }
  };
  
  const contentsPath = path.join(iosOutputDir, 'Contents.json');
  fs.writeFileSync(contentsPath, JSON.stringify(contentsJson, null, 2));
  console.log('✅ Updated Delivery/Contents.json');
  
  console.log('✅ Delivery app icons generated successfully!');
}

async function main() {
  try {
    console.log('🚀 Starting app icon generation...\n');
    
    // Check if sharp is installed
    try {
      require.resolve('sharp');
    } catch (e) {
      console.error('❌ Sharp is not installed. Installing sharp...');
      const { execSync } = require('child_process');
      execSync('npm install sharp', { stdio: 'inherit' });
    }
    
    await generateAndroidIcons();
    console.log('');
    await generateiOSIcons();
    console.log('');
    await generateDeliveryAppIcons();
    
    console.log('\n🎉 All app icons generated successfully!');
    console.log('📱 Your logo is now set as the app installation icon for both Android and iOS.');
    console.log('\n⚠️  Important: For Android, clean and rebuild your app:');
    console.log('   cd android && ./gradlew clean && cd ..');
    console.log('\n⚠️  Important: For iOS, clean build folder in Xcode or run:');
    console.log('   cd ios && pod install && cd ..');
  } catch (error) {
    console.error('❌ Error generating icons:', error);
    process.exit(1);
  }
}

main();
