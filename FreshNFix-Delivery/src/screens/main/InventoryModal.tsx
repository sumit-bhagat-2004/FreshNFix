/**
 * Inventory Modal - Add/Edit Product, Category, Restaurant
 * Comprehensive form with all fields and image upload
 */

import React, { useState, useEffect } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  View,
  Alert,
  Switch,
} from 'react-native';
import { Typography } from '../../components/Typography/Typography';
import { useTheme } from '../../contexts/ThemeContext';
import { SafeLayout, Box, Row, Column } from '../../components/Layout/Layout';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import FastImage from 'react-native-fast-image';
import { launchImageLibrary } from 'react-native-image-picker';
import { useLocation } from '../../hooks/useLocation';
import MapPicker from '../../components/MapPicker';
import InventoryService from '../../services/InventoryService';
import { Picker } from '@react-native-picker/picker';

interface InventoryModalProps {
  visible: boolean;
  type: 'products' | 'categories' | 'restaurants';
  item: any;
  categories: any[];
  restaurants: any[];
  onClose: () => void;
  onSave: () => void;
}

const InventoryModal: React.FC<InventoryModalProps> = ({
  visible,
  type,
  item,
  categories,
  restaurants,
  onClose,
  onSave,
}) => {
  const { theme } = useTheme();
  const { location, getCurrentLocation } = useLocation();
  const isEdit = !!item;

  // Location picker modal
  const [showMapPicker, setShowMapPicker] = useState(false);

  // Product fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [stock, setStock] = useState('');
  const [unit, setUnit] = useState('kg');
  const [categoryId, setCategoryId] = useState('');
  const [restaurantId, setRestaurantId] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [isAvailable, setIsAvailable] = useState(true);
  const [isVegetarian, setIsVegetarian] = useState(false);
  const [isVegan, setIsVegan] = useState(false);
  const [isGlutenFree, setIsGlutenFree] = useState(false);
  const [isKeto, setIsKeto] = useState(false);
  const [isHalal, setIsHalal] = useState(false);
  const [isKosher, setIsKosher] = useState(false);
  const [isDairyFree, setIsDairyFree] = useState(false);
  const [isNutFree, setIsNutFree] = useState(false);
  const [spiceLevel, setSpiceLevel] = useState<'none' | 'mild' | 'medium' | 'hot' | 'extra_hot'>('none');
  const [allergens, setAllergens] = useState('');
  const [preparationTime, setPreparationTime] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [fiber, setFiber] = useState('');
  const [sugar, setSugar] = useState('');
  const [sodium, setSodium] = useState('');
  const [servingSize, setServingSize] = useState('');
  const [rating, setRating] = useState('');
  const [barcode, setBarcode] = useState('');  const [discountPercentage, setDiscountPercentage] = useState('');

  // Category fields
  const [displayOrder, setDisplayOrder] = useState('');

  // Restaurant fields
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pincode, setPincode] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [cuisineTypes, setCuisineTypes] = useState('');
  const [deliveryTime, setDeliveryTime] = useState('');
  const [minimumOrder, setMinimumOrder] = useState('');

  const [saving, setSaving] = useState(false);
  const [loadingLocation, setLoadingLocation] = useState(false);

  useEffect(() => {
    if (item) {
      setName(item.name || '');
      setDescription(item.description || '');

      if (type === 'products') {
        setPrice(item.price?.toString() || '');
        setOriginalPrice(item.originalPrice?.toString() || '');
        setStock(item.stock?.toString() || '');
        setUnit(item.unit || 'kg');
        setCategoryId(item.category?.id || item.categoryId || '');
        setRestaurantId(item.restaurant?.id || item.restaurantId || '');
        setImages(item.images?.map((img: any) => img.url || img) || []);
        setIsAvailable(item.isAvailable !== false);
        setIsVegetarian(item.dietary?.isVegetarian || item.dietaryInfo?.isVegetarian || false);
        setIsVegan(item.dietary?.isVegan || item.dietaryInfo?.isVegan || false);
        setIsGlutenFree(item.dietary?.isGlutenFree || item.dietaryInfo?.isGlutenFree || false);
        setIsKeto(item.dietary?.isKeto || false);
        setIsHalal(item.dietary?.isHalal || false);
        setIsKosher(item.dietary?.isKosher || false);
        setIsDairyFree(item.dietary?.isDairyFree || false);
        setIsNutFree(item.dietary?.isNutFree || false);
        setSpiceLevel(item.dietary?.spiceLevel || 'none');
        setAllergens(item.dietary?.allergens?.join(', ') || '');
        setPreparationTime(item.preparationTime || item.estimatedDeliveryTime || '');
        setCalories(item.nutritional?.calories?.toString() || item.calories?.toString() || '');
        setProtein(item.nutritional?.protein?.toString() || '');
        setCarbs(item.nutritional?.carbs?.toString() || '');
        setFat(item.nutritional?.fat?.toString() || '');
        setFiber(item.nutritional?.fiber?.toString() || '');
        setSugar(item.nutritional?.sugar?.toString() || '');
        setSodium(item.nutritional?.sodium?.toString() || '');
        setServingSize(item.nutritional?.servingSize || '');
        setRating(item.rating?.toString() || '');
        setBarcode(item.barcode || '');
        setDiscountPercentage(item.discountPercentage?.toString() || '');
      } else if (type === 'categories') {
        setImages([item.icon || item.image || '']);
        setDisplayOrder(item.displayOrder?.toString() || '');
      } else if (type === 'restaurants') {
        setImages([item.logo || item.coverImage || '']);
        setPhone(item.phone || '');
        setEmail(item.email || '');
        setAddress(item.address?.street || '');
        setCity(item.address?.city || '');
        setState(item.address?.state || '');
        setPincode(item.address?.zipCode || '');
        setLatitude(item.address?.coordinates?.latitude?.toString() || '');
        setLongitude(item.address?.coordinates?.longitude?.toString() || '');
        setCuisineTypes(item.cuisine?.join(', ') || '');
        setDeliveryTime(item.estimatedDeliveryTime || '');
        setMinimumOrder(item.minimumOrder?.toString() || '');
        setRating(item.rating?.toString() || '');
        setMinimumOrder(item.minimumOrder?.toString() || '');
        setRating(item.rating?.toString() || '');
      }
    } else {
      resetForm();
    }
  }, [item, type]);

  const resetForm = () => {
    setName('');
    setDescription('');
    setPrice('');
    setOriginalPrice('');
    setStock('');
    setUnit('kg');
    setCategoryId('');
    setRestaurantId('');
    setImages([]);
    setIsAvailable(true);
    setIsVegetarian(false);
    setIsVegan(false);
    setIsGlutenFree(false);
    setIsKeto(false);
    setIsHalal(false);
    setIsKosher(false);
    setIsDairyFree(false);
    setIsNutFree(false);
    setSpiceLevel('none');
    setAllergens('');
    setPreparationTime('');
    setCalories('');
    setProtein('');
    setCarbs('');
    setFat('');
    setFiber('');
    setSugar('');
    setSodium('');
    setServingSize('');
    setRating('');
    setBarcode('');
    setDiscountPercentage('');
    setDisplayOrder('');
    setPhone('');
    setEmail('');
    setAddress('');
    setCity('');
    setState('');
    setPincode('');
    setLatitude('');
    setLongitude('');
    setCuisineTypes('');
    setDeliveryTime('');
    setMinimumOrder('');
  };

  const handleImagePick = async () => {
    const result = await launchImageLibrary({
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 1024,
      maxHeight: 1024,
      includeBase64: true, // Enable base64 encoding
    });

    if (!result.didCancel && result.assets?.[0]) {
      const asset = result.assets[0];
      if (asset.base64) {
        try {
          const uploadResult = await InventoryService.uploadImage(
            asset.base64,
            type,
            asset.type?.split('/')[1] || 'jpg'
          );
          setImages([...images, uploadResult.imageUrl]);
          Alert.alert('Success', 'Image uploaded successfully');
        } catch (error: any) {
          Alert.alert('Error', error.message || 'Failed to upload image');
        }
      } else {
        Alert.alert('Error', 'Failed to get image data');
      }
    }
  };

  const handleUseCurrentLocation = async () => {
    if (loadingLocation) return; // Prevent multiple clicks
    
    setLoadingLocation(true);
    try {
      const currentLocation = await getCurrentLocation();
      if (currentLocation) {
        setLatitude(currentLocation.latitude.toString());
        setLongitude(currentLocation.longitude.toString());
        Alert.alert('Success', 'Location updated to current position');
      }
    } catch (error: any) {
      Alert.alert('Error', 'Failed to get current location: ' + error.message);
    } finally {
      setLoadingLocation(false);
    }
  };

  const handleMapLocationSelect = (latitude: number, longitude: number) => {
    setLatitude(latitude.toString());
    setLongitude(longitude.toString());
    Alert.alert('Success', 'Location selected from map');
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Name is required');
      return;
    }

    setSaving(true);
    try {
      if (type === 'products') {
        if (!categoryId || !restaurantId) {
          Alert.alert('Error', 'Category and Restaurant are required');
          setSaving(false);
          return;
        }

        // Find full category and restaurant objects
        const selectedCategory = categories.find(c => c.id === categoryId);
        const selectedRestaurant = restaurants.find(r => r.id === restaurantId);

        if (!selectedCategory || !selectedRestaurant) {
          Alert.alert('Error', 'Invalid category or restaurant selected');
          setSaving(false);
          return;
        }

        // Lambda now properly handles float conversion using Python Decimal
        const productData: any = {
          name: name.trim(),
          description: description.trim(),
          shortDescription: description.trim(),
          price: parseFloat(price) || 0,
          originalPrice: parseFloat(originalPrice) || undefined,
          discountPercentage: parseFloat(discountPercentage) || undefined,
          category: selectedCategory, // Full object - Lambda converts floats
          restaurant: selectedRestaurant, // Full object - Lambda converts floats
          images: images.map(img => ({ url: img, isPrimary: true })),
          isAvailable,
          stockQuantity: parseInt(stock, 10) || 0,
          isLimitedQuantity: parseInt(stock, 10) > 0,
          rating: parseFloat(rating) || 0,
          reviewCount: 0,
          estimatedDeliveryTime: preparationTime || '30-45 min',
          barcode: barcode.trim(),
        };

        // Add complete dietary info
        productData.dietary = {
          isVegetarian,
          isVegan,
          isGlutenFree,
          isKeto,
          isHalal,
          isKosher,
          isDairyFree,
          isNutFree,
          spiceLevel,
          allergens: allergens.split(',').map(a => a.trim()).filter(Boolean),
        };

        // Add complete nutritional info
        if (calories || protein || carbs || fat) {
          productData.nutritional = {
            calories: parseInt(calories, 10) || 0,
            protein: parseFloat(protein) || 0,
            carbs: parseFloat(carbs) || 0,
            fat: parseFloat(fat) || 0,
            fiber: parseFloat(fiber) || 0,
            sugar: parseFloat(sugar) || 0,
            sodium: parseFloat(sodium) || 0,
            servingSize: servingSize.trim() || '100g',
          };
        }

        console.log('📤 Sending product data:', JSON.stringify(productData, null, 2));

        if (isEdit) {
          await InventoryService.updateProduct(item.id, productData);
        } else {
          await InventoryService.addProduct(productData);
        }
      } else if (type === 'categories') {
        const categoryData = {
          name: name.trim(),
          description: description.trim(),
          icon: images[0] || '',
          image: images[0] || '', // Keep both for compatibility
          displayOrder: parseInt(displayOrder, 10) || 0,
          isActive: true,
        };

        console.log('📤 Sending category data:', JSON.stringify(categoryData, null, 2));

        if (isEdit) {
          await InventoryService.updateCategory(item.id, categoryData);
        } else {
          await InventoryService.addCategory(categoryData);
        }
      } else if (type === 'restaurants') {
        // Lambda expects these fields exactly as shown in Lambda code
        const restaurantData: any = {
          name: name.trim(),
          description: description.trim(),
          logo: images[0] || '',
          cuisine: cuisineTypes
            .split(',')
            .map(c => c.trim())
            .filter(Boolean),
          rating: parseFloat(rating) || 0, // Lambda converts to appropriate type
          reviewCount: 0,
          estimatedDeliveryTime: deliveryTime.trim() || '30-45 min',
          minimumOrder: parseInt(minimumOrder, 10) || 0,
          deliveryFee: 0,
          isOpen: true,
          address: {
            street: address.trim(),
            city: city.trim(),
            state: state.trim(),
            zipCode: pincode.trim(),
            coordinates: {
              latitude: parseFloat(latitude) || 0, // Lambda handles conversion
              longitude: parseFloat(longitude) || 0,
            },
          },
          openingHours: [],
        };

        // Optional fields
        if (phone.trim()) restaurantData.phone = phone.trim();
        if (email.trim()) restaurantData.email = email.trim();

        console.log('📤 Sending restaurant data:', JSON.stringify(restaurantData, null, 2));

        if (isEdit) {
          await InventoryService.updateRestaurant(item.id, restaurantData);
        } else {
          await InventoryService.addRestaurant(restaurantData);
        }
      }

      Alert.alert('Success', `${isEdit ? 'Updated' : 'Added'} successfully`);
      onSave();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const renderProductForm = () => (
    <>
      {/* Basic Info */}
      <Typography variant="h6" style={styles.sectionTitle}>
        Basic Information
      </Typography>

      <Typography variant="caption" style={styles.label}>
        Product Name *
      </Typography>
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: theme.colors.background,
            color: theme.colors.text,
            borderColor: theme.colors.border,
          },
        ]}
        value={name}
        onChangeText={setName}
        placeholder="Enter product name"
        placeholderTextColor={theme.colors.textSecondary}
      />

      <Typography variant="caption" style={styles.label}>
        Description
      </Typography>
      <TextInput
        style={[
          styles.input,
          styles.textArea,
          {
            backgroundColor: theme.colors.background,
            color: theme.colors.text,
            borderColor: theme.colors.border,
          },
        ]}
        value={description}
        onChangeText={setDescription}
        placeholder="Enter product description"
        placeholderTextColor={theme.colors.textSecondary}
        multiline
        numberOfLines={4}
      />

      {/* Pricing */}
      <Typography variant="h6" style={styles.sectionTitle}>
        Pricing & Stock
      </Typography>

      <Row gap={12}>
        <Column flex={1}>
          <Typography variant="caption" style={styles.label}>
            Price (₹) *
          </Typography>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.colors.background,
                color: theme.colors.text,
                borderColor: theme.colors.border,
              },
            ]}
            value={price}
            onChangeText={setPrice}
            placeholder="0.00"
            keyboardType="decimal-pad"
            placeholderTextColor={theme.colors.textSecondary}
          />
        </Column>
        <Column flex={1}>
          <Typography variant="caption" style={styles.label}>
            Original Price (₹)
          </Typography>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.colors.background,
                color: theme.colors.text,
                borderColor: theme.colors.border,
              },
            ]}
            value={originalPrice}
            onChangeText={setOriginalPrice}
            placeholder="0.00"
            keyboardType="decimal-pad"
            placeholderTextColor={theme.colors.textSecondary}
          />
        </Column>
      </Row>

      <Row gap={12}>
        <Column flex={1}>
          <Typography variant="caption" style={styles.label}>
            Stock Quantity *
          </Typography>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.colors.background,
                color: theme.colors.text,
                borderColor: theme.colors.border,
              },
            ]}
            value={stock}
            onChangeText={setStock}
            placeholder="0"
            keyboardType="number-pad"
            placeholderTextColor={theme.colors.textSecondary}
          />
        </Column>
        <Column flex={1}>
          <Typography variant="caption" style={styles.label}>
            Unit
          </Typography>
          <View
            style={[
              styles.pickerContainer,
              { backgroundColor: theme.colors.background, borderColor: theme.colors.border },
            ]}
          >
            <Picker
              selectedValue={unit}
              onValueChange={setUnit}
              style={[styles.picker, { color: theme.colors.text }]}
            >
              <Picker.Item label="kg" value="kg" />
              <Picker.Item label="gm" value="gm" />
              <Picker.Item label="ltr" value="ltr" />
              <Picker.Item label="ml" value="ml" />
              <Picker.Item label="pcs" value="pcs" />
              <Picker.Item label="pack" value="pack" />
            </Picker>
          </View>
        </Column>
      </Row>

      {/* Category & Restaurant */}
      <Typography variant="h6" style={styles.sectionTitle}>
        Classification
      </Typography>

      <Typography variant="caption" style={styles.label}>
        Category *
      </Typography>
      <View
        style={[
          styles.pickerContainer,
          { backgroundColor: theme.colors.background, borderColor: theme.colors.border },
        ]}
      >
        <Picker
          selectedValue={categoryId}
          onValueChange={setCategoryId}
          style={[styles.picker, { color: theme.colors.text }]}
        >
          <Picker.Item label="Select Category" value="" />
          {categories.map(cat => (
            <Picker.Item key={cat.id} label={cat.name} value={cat.id} />
          ))}
        </Picker>
      </View>

      <Typography variant="caption" style={styles.label}>
        Restaurant *
      </Typography>
      <View
        style={[
          styles.pickerContainer,
          { backgroundColor: theme.colors.background, borderColor: theme.colors.border },
        ]}
      >
        <Picker
          selectedValue={restaurantId}
          onValueChange={setRestaurantId}
          style={[styles.picker, { color: theme.colors.text }]}
        >
          <Picker.Item label="Select Restaurant" value="" />
          {restaurants.map(rest => (
            <Picker.Item key={rest.id} label={rest.name} value={rest.id} />
          ))}
        </Picker>
      </View>

      {/* Additional Info */}
      <Typography variant="h6" style={styles.sectionTitle}>
        Additional Details
      </Typography>

      <Row gap={12}>
        <Column flex={1}>
          <Typography variant="caption" style={styles.label}>
            Preparation Time
          </Typography>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.colors.background,
                color: theme.colors.text,
                borderColor: theme.colors.border,
              },
            ]}
            value={preparationTime}
            onChangeText={setPreparationTime}
            placeholder="e.g., 15 min"
            placeholderTextColor={theme.colors.textSecondary}
          />
        </Column>
        <Column flex={1}>
          <Typography variant="caption" style={styles.label}>
            Calories
          </Typography>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.colors.background,
                color: theme.colors.text,
                borderColor: theme.colors.border,
              },
            ]}
            value={calories}
            onChangeText={setCalories}
            placeholder="0"
            keyboardType="number-pad"
            placeholderTextColor={theme.colors.textSecondary}
          />
        </Column>
      </Row>

      <Typography variant="caption" style={styles.label}>
        Barcode
      </Typography>
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: theme.colors.background,
            color: theme.colors.text,
            borderColor: theme.colors.border,
          },
        ]}
        value={barcode}
        onChangeText={setBarcode}
        placeholder="Enter barcode"
        placeholderTextColor={theme.colors.textSecondary}
      />

      {/* Dietary Info */}
      <Typography variant="h6" style={styles.sectionTitle}>
        Dietary Information
      </Typography>

      <Row justifyContent="space-between" alignItems="center" marginBottom={12}>
        <Typography variant="body2">Vegetarian</Typography>
        <Switch value={isVegetarian} onValueChange={setIsVegetarian} />
      </Row>
      <Row justifyContent="space-between" alignItems="center" marginBottom={12}>
        <Typography variant="body2">Vegan</Typography>
        <Switch value={isVegan} onValueChange={setIsVegan} />
      </Row>
      <Row justifyContent="space-between" alignItems="center" marginBottom={12}>
        <Typography variant="body2">Gluten Free</Typography>
        <Switch value={isGlutenFree} onValueChange={setIsGlutenFree} />
      </Row>
      <Row justifyContent="space-between" alignItems="center" marginBottom={12}>
        <Typography variant="body2">Keto</Typography>
        <Switch value={isKeto} onValueChange={setIsKeto} />
      </Row>
      <Row justifyContent="space-between" alignItems="center" marginBottom={12}>
        <Typography variant="body2">Halal</Typography>
        <Switch value={isHalal} onValueChange={setIsHalal} />
      </Row>
      <Row justifyContent="space-between" alignItems="center" marginBottom={12}>
        <Typography variant="body2">Kosher</Typography>
        <Switch value={isKosher} onValueChange={setIsKosher} />
      </Row>
      <Row justifyContent="space-between" alignItems="center" marginBottom={12}>
        <Typography variant="body2">Dairy Free</Typography>
        <Switch value={isDairyFree} onValueChange={setIsDairyFree} />
      </Row>
      <Row justifyContent="space-between" alignItems="center" marginBottom={12}>
        <Typography variant="body2">Nut Free</Typography>
        <Switch value={isNutFree} onValueChange={setIsNutFree} />
      </Row>

      <Typography variant="caption" style={styles.label}>
        Spice Level
      </Typography>
      <View
        style={[
          styles.pickerContainer,
          { backgroundColor: theme.colors.background, borderColor: theme.colors.border },
        ]}
      >
        <Picker
          selectedValue={spiceLevel}
          onValueChange={setSpiceLevel}
          style={[styles.picker, { color: theme.colors.text }]}
        >
          <Picker.Item label="None" value="none" />
          <Picker.Item label="Mild" value="mild" />
          <Picker.Item label="Medium" value="medium" />
          <Picker.Item label="Hot" value="hot" />
          <Picker.Item label="Extra Hot" value="extra_hot" />
        </Picker>
      </View>

      <Typography variant="caption" style={styles.label}>
        Allergens (comma-separated)
      </Typography>
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: theme.colors.background,
            color: theme.colors.text,
            borderColor: theme.colors.border,
          },
        ]}
        value={allergens}
        onChangeText={setAllergens}
        placeholder="e.g., peanuts, dairy, gluten"
        placeholderTextColor={theme.colors.textSecondary}
      />

      {/* Nutritional Info */}
      <Typography variant="h6" style={styles.sectionTitle}>
        Nutritional Information (Optional)
      </Typography>

      <Row gap={12}>
        <Column flex={1}>
          <Typography variant="caption" style={styles.label}>
            Protein (g)
          </Typography>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.colors.background,
                color: theme.colors.text,
                borderColor: theme.colors.border,
              },
            ]}
            value={protein}
            onChangeText={setProtein}
            placeholder="0"
            keyboardType="decimal-pad"
            placeholderTextColor={theme.colors.textSecondary}
          />
        </Column>
        <Column flex={1}>
          <Typography variant="caption" style={styles.label}>
            Carbs (g)
          </Typography>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.colors.background,
                color: theme.colors.text,
                borderColor: theme.colors.border,
              },
            ]}
            value={carbs}
            onChangeText={setCarbs}
            placeholder="0"
            keyboardType="decimal-pad"
            placeholderTextColor={theme.colors.textSecondary}
          />
        </Column>
      </Row>

      <Row gap={12}>
        <Column flex={1}>
          <Typography variant="caption" style={styles.label}>
            Fat (g)
          </Typography>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.colors.background,
                color: theme.colors.text,
                borderColor: theme.colors.border,
              },
            ]}
            value={fat}
            onChangeText={setFat}
            placeholder="0"
            keyboardType="decimal-pad"
            placeholderTextColor={theme.colors.textSecondary}
          />
        </Column>
        <Column flex={1}>
          <Typography variant="caption" style={styles.label}>
            Fiber (g)
          </Typography>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.colors.background,
                color: theme.colors.text,
                borderColor: theme.colors.border,
              },
            ]}
            value={fiber}
            onChangeText={setFiber}
            placeholder="0"
            keyboardType="decimal-pad"
            placeholderTextColor={theme.colors.textSecondary}
          />
        </Column>
      </Row>

      <Row gap={12}>
        <Column flex={1}>
          <Typography variant="caption" style={styles.label}>
            Sugar (g)
          </Typography>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.colors.background,
                color: theme.colors.text,
                borderColor: theme.colors.border,
              },
            ]}
            value={sugar}
            onChangeText={setSugar}
            placeholder="0"
            keyboardType="decimal-pad"
            placeholderTextColor={theme.colors.textSecondary}
          />
        </Column>
        <Column flex={1}>
          <Typography variant="caption" style={styles.label}>
            Sodium (mg)
          </Typography>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.colors.background,
                color: theme.colors.text,
                borderColor: theme.colors.border,
              },
            ]}
            value={sodium}
            onChangeText={setSodium}
            placeholder="0"
            keyboardType="number-pad"
            placeholderTextColor={theme.colors.textSecondary}
          />
        </Column>
      </Row>

      <Typography variant="caption" style={styles.label}>
        Serving Size
      </Typography>
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: theme.colors.background,
            color: theme.colors.text,
            borderColor: theme.colors.border,
          },
        ]}
        value={servingSize}
        onChangeText={setServingSize}
        placeholder="e.g., 100g, 1 cup"
        placeholderTextColor={theme.colors.textSecondary}
      />

      <Row justifyContent="space-between" alignItems="center" marginBottom={12}>
        <Typography variant="body2">Available for Sale</Typography>
        <Switch value={isAvailable} onValueChange={setIsAvailable} />
      </Row>
    </>
  );

  const renderCategoryForm = () => (
    <>
      <Typography variant="caption" style={styles.label}>
        Category Name *
      </Typography>
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: theme.colors.background,
            color: theme.colors.text,
            borderColor: theme.colors.border,
          },
        ]}
        value={name}
        onChangeText={setName}
        placeholder="Enter category name"
        placeholderTextColor={theme.colors.textSecondary}
      />

      <Typography variant="caption" style={styles.label}>
        Description
      </Typography>
      <TextInput
        style={[
          styles.input,
          styles.textArea,
          {
            backgroundColor: theme.colors.background,
            color: theme.colors.text,
            borderColor: theme.colors.border,
          },
        ]}
        value={description}
        onChangeText={setDescription}
        placeholder="Enter category description"
        placeholderTextColor={theme.colors.textSecondary}
        multiline
        numberOfLines={4}
      />

      <Typography variant="caption" style={styles.label}>
        Display Order
      </Typography>
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: theme.colors.background,
            color: theme.colors.text,
            borderColor: theme.colors.border,
          },
        ]}
        value={displayOrder}
        onChangeText={setDisplayOrder}
        placeholder="0"
        keyboardType="number-pad"
        placeholderTextColor={theme.colors.textSecondary}
      />
    </>
  );

  const renderRestaurantForm = () => (
    <>
      <Typography variant="h6" style={styles.sectionTitle}>
        Basic Information
      </Typography>

      <Typography variant="caption" style={styles.label}>
        Restaurant Name *
      </Typography>
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: theme.colors.background,
            color: theme.colors.text,
            borderColor: theme.colors.border,
          },
        ]}
        value={name}
        onChangeText={setName}
        placeholder="Enter restaurant name"
        placeholderTextColor={theme.colors.textSecondary}
      />

      <Typography variant="caption" style={styles.label}>
        Description
      </Typography>
      <TextInput
        style={[
          styles.input,
          styles.textArea,
          {
            backgroundColor: theme.colors.background,
            color: theme.colors.text,
            borderColor: theme.colors.border,
          },
        ]}
        value={description}
        onChangeText={setDescription}
        placeholder="Enter restaurant description"
        placeholderTextColor={theme.colors.textSecondary}
        multiline
        numberOfLines={4}
      />

      <Typography variant="h6" style={styles.sectionTitle}>
        Contact Information
      </Typography>

      <Typography variant="caption" style={styles.label}>
        Phone
      </Typography>
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: theme.colors.background,
            color: theme.colors.text,
            borderColor: theme.colors.border,
          },
        ]}
        value={phone}
        onChangeText={setPhone}
        placeholder="+91 XXXXXXXXXX"
        keyboardType="phone-pad"
        placeholderTextColor={theme.colors.textSecondary}
      />

      <Typography variant="caption" style={styles.label}>
        Email
      </Typography>
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: theme.colors.background,
            color: theme.colors.text,
            borderColor: theme.colors.border,
          },
        ]}
        value={email}
        onChangeText={setEmail}
        placeholder="email@example.com"
        keyboardType="email-address"
        placeholderTextColor={theme.colors.textSecondary}
      />

      <Typography variant="h6" style={styles.sectionTitle}>
        Address
      </Typography>

      <Typography variant="caption" style={styles.label}>
        Street Address
      </Typography>
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: theme.colors.background,
            color: theme.colors.text,
            borderColor: theme.colors.border,
          },
        ]}
        value={address}
        onChangeText={setAddress}
        placeholder="Enter street address"
        placeholderTextColor={theme.colors.textSecondary}
      />

      <Row gap={12}>
        <Column flex={1}>
          <Typography variant="caption" style={styles.label}>
            City
          </Typography>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.colors.background,
                color: theme.colors.text,
                borderColor: theme.colors.border,
              },
            ]}
            value={city}
            onChangeText={setCity}
            placeholder="City"
            placeholderTextColor={theme.colors.textSecondary}
          />
        </Column>
        <Column flex={1}>
          <Typography variant="caption" style={styles.label}>
            State
          </Typography>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.colors.background,
                color: theme.colors.text,
                borderColor: theme.colors.border,
              },
            ]}
            value={state}
            onChangeText={setState}
            placeholder="State"
            placeholderTextColor={theme.colors.textSecondary}
          />
        </Column>
      </Row>

      <Row gap={12}>
        <Column flex={1}>
          <Typography variant="caption" style={styles.label}>
            Pincode
          </Typography>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.colors.background,
                color: theme.colors.text,
                borderColor: theme.colors.border,
              },
            ]}
            value={pincode}
            onChangeText={setPincode}
            placeholder="000000"
            keyboardType="number-pad"
            placeholderTextColor={theme.colors.textSecondary}
          />
        </Column>
        <Column flex={1}>
          <Typography variant="caption" style={styles.label}>
            Delivery Time
          </Typography>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.colors.background,
                color: theme.colors.text,
                borderColor: theme.colors.border,
              },
            ]}
            value={deliveryTime}
            onChangeText={setDeliveryTime}
            placeholder="30-40 min"
            placeholderTextColor={theme.colors.textSecondary}
          />
        </Column>
      </Row>

      <Row gap={12}>
        <Column flex={1}>
          <Typography variant="caption" style={styles.label}>
            Latitude
          </Typography>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.colors.background,
                color: theme.colors.text,
                borderColor: theme.colors.border,
              },
            ]}
            value={latitude}
            onChangeText={setLatitude}
            placeholder="0.00"
            keyboardType="decimal-pad"
            placeholderTextColor={theme.colors.textSecondary}
          />
        </Column>
        <Column flex={1}>
          <Typography variant="caption" style={styles.label}>
            Longitude
          </Typography>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.colors.background,
                color: theme.colors.text,
                borderColor: theme.colors.border,
              },
            ]}
            value={longitude}
            onChangeText={setLongitude}
            placeholder="0.00"
            keyboardType="decimal-pad"
            placeholderTextColor={theme.colors.textSecondary}
          />
        </Column>
      </Row>

      <TouchableOpacity
        style={[
          styles.locationButton,
          { backgroundColor: loadingLocation ? theme.colors.border : theme.colors.primary },
        ]}
        onPress={handleUseCurrentLocation}
        disabled={loadingLocation}
      >
        <Icon name={loadingLocation ? "loading" : "crosshairs-gps"} size={20} color="#fff" />
        <Typography variant="button" color="white" style={{ marginLeft: 8 }}>
          {loadingLocation ? 'Getting Location...' : 'Use Current Location'}
        </Typography>
      </TouchableOpacity>

      <TouchableOpacity
        style={[
          styles.locationButton,
          { backgroundColor: theme.colors.secondary, marginTop: 8 },
        ]}
        onPress={() => setShowMapPicker(true)}
      >
        <Icon name="map" size={20} color="#fff" />
        <Typography variant="button" color="white" style={{ marginLeft: 8 }}>
          Pick on Map
        </Typography>
      </TouchableOpacity>

      <Typography variant="h6" style={styles.sectionTitle}>
        Additional Details
      </Typography>

      <Typography variant="caption" style={styles.label}>
        Cuisine Types (comma separated)
      </Typography>
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: theme.colors.background,
            color: theme.colors.text,
            borderColor: theme.colors.border,
          },
        ]}
        value={cuisineTypes}
        onChangeText={setCuisineTypes}
        placeholder="Indian, Chinese, Continental"
        placeholderTextColor={theme.colors.textSecondary}
      />

      <Typography variant="caption" style={styles.label}>
        Minimum Order (₹)
      </Typography>
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: theme.colors.background,
            color: theme.colors.text,
            borderColor: theme.colors.border,
          },
        ]}
        value={minimumOrder}
        onChangeText={setMinimumOrder}
        placeholder="0"
        keyboardType="number-pad"
        placeholderTextColor={theme.colors.textSecondary}
      />
    </>
  );

  return (
    <React.Fragment>
      <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeLayout edges={['top', 'bottom']}>
        {/* Header */}
        <Box
          style={[
            styles.header,
            {
              backgroundColor: theme.colors.surface,
              borderBottomWidth: 1,
              borderBottomColor: theme.colors.border,
            },
          ]}
          padding={16}
        >
          <Row alignItems="center" justifyContent="space-between">
            <Typography variant="h5">
              {isEdit ? 'Edit' : 'Add'}{' '}
              {type === 'products' ? 'Product' : type === 'categories' ? 'Category' : 'Restaurant'}
            </Typography>
            <TouchableOpacity onPress={onClose}>
              <Icon name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </Row>
        </Box>

        <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
          {/* Images */}
          <Typography variant="h6" style={styles.sectionTitle}>
            Images
          </Typography>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.imagesScroll}>
            {images.map((img, index) => (
              <View key={index} style={styles.imageWrapper}>
                <FastImage
                  source={{ uri: img }}
                  style={styles.image}
                  resizeMode={FastImage.resizeMode.cover}
                />
                <TouchableOpacity
                  style={[styles.removeImageButton, { backgroundColor: theme.colors.error }]}
                  onPress={() => handleRemoveImage(index)}
                >
                  <Icon name="close" size={16} color="#fff" />
                </TouchableOpacity>
              </View>
            ))}
            <TouchableOpacity
              style={[
                styles.addImageButton,
                { backgroundColor: theme.colors.background, borderColor: theme.colors.border },
              ]}
              onPress={handleImagePick}
            >
              <Icon name="camera-plus" size={32} color={theme.colors.textSecondary} />
              <Typography variant="caption" color="textSecondary">
                Add Image
              </Typography>
            </TouchableOpacity>
          </ScrollView>

          {/* Form Fields */}
          {type === 'products' && renderProductForm()}
          {type === 'categories' && renderCategoryForm()}
          {type === 'restaurants' && renderRestaurantForm()}
        </ScrollView>

        {/* Footer */}
        <Box
          style={[
            styles.footer,
            {
              backgroundColor: theme.colors.surface,
              borderTopWidth: 1,
              borderTopColor: theme.colors.border,
            },
          ]}
          padding={16}
        >
          <TouchableOpacity
            style={[styles.saveButton, { backgroundColor: theme.colors.primary }]}
            onPress={handleSave}
            disabled={saving}
          >
            <Typography variant="button" color="white">
              {saving ? 'Saving...' : isEdit ? 'Update' : 'Add'}
            </Typography>
          </TouchableOpacity>
        </Box>
      </SafeLayout>
    </Modal>

    {/* Map Picker Modal */}
    <MapPicker
      visible={showMapPicker}
      initialLatitude={parseFloat(latitude) || 28.6139}
      initialLongitude={parseFloat(longitude) || 77.2090}
      onLocationSelect={handleMapLocationSelect}
      onClose={() => setShowMapPicker(false)}
    />
    </React.Fragment>
  );
};

const styles = StyleSheet.create({
  header: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  sectionTitle: {
    marginTop: 20,
    marginBottom: 12,
    fontWeight: '600',
  },
  label: {
    marginBottom: 6,
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  pickerContainer: {
    borderWidth: 1,
    borderRadius: 8,
    overflow: 'hidden',
  },
  picker: {
    height: 50,
  },
  imagesScroll: {
    marginBottom: 16,
  },
  imageWrapper: {
    marginRight: 12,
    position: 'relative',
  },
  image: {
    width: 100,
    height: 100,
    borderRadius: 8,
  },
  removeImageButton: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addImageButton: {
    width: 100,
    height: 100,
    borderRadius: 8,
    borderWidth: 2,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footer: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  saveButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  locationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
  },
});

export default InventoryModal;
