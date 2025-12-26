/**
 * Admin Product Card
 * Product card with Edit and Delete buttons for admin inventory management
 * Reuses the customer product card design
 */

import React from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import FastImage from 'react-native-fast-image';
import { Product } from '../../types/product';
import { Typography } from '../Typography/Typography';
import { useTheme } from '../../contexts/ThemeContext';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

interface AdminProductCardProps {
  product: Product;
  onEdit: (product: Product) => void;
  onDelete: (productId: string) => void;
}

export const AdminProductCard: React.FC<AdminProductCardProps> = ({
  product,
  onEdit,
  onDelete,
}) => {
  const { theme } = useTheme();
  const screenWidth = Dimensions.get('window').width;
  const cardWidth = (screenWidth - 24) / 2; // 2 columns with padding

  return (
    <View
      style={[
        styles.card,
        {
          width: cardWidth,
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
        },
      ]}
    >
      {/* Product Image */}
      <View style={styles.imageContainer}>
        <FastImage
          source={{
            uri: product.images?.[0]?.url || 'https://via.placeholder.com/200x150',
            priority: FastImage.priority.normal,
          }}
          style={[
            styles.image,
            {
              borderTopLeftRadius: theme.borderRadius.md,
              borderTopRightRadius: theme.borderRadius.md,
            },
          ]}
          resizeMode={FastImage.resizeMode.cover}
        />

        {/* Stock Badge */}
        {product.stockQuantity < 10 && (
          <View
            style={[
              styles.stockBadge,
              {
                backgroundColor:
                  product.stockQuantity === 0
                    ? theme.colors.error
                    : theme.colors.warning,
              },
            ]}
          >
            <Typography variant="caption" style={styles.badgeText}>
              {product.stockQuantity === 0
                ? 'Out of Stock'
                : `Low Stock: ${product.stockQuantity}`}
            </Typography>
          </View>
        )}

        {!product.isAvailable && (
          <View style={styles.overlay}>
            <Typography variant="body2" color="white">
              Unavailable
            </Typography>
          </View>
        )}
      </View>

      {/* Product Info */}
      <View style={styles.infoContainer}>
        <Typography variant="subtitle1" numberOfLines={2} style={styles.productName}>
          {product.name}
        </Typography>

        <Typography variant="caption" color="textSecondary" numberOfLines={1}>
          {product.category?.name}
        </Typography>

        <Typography variant="caption" color="textSecondary" numberOfLines={1}>
          {product.restaurant?.name}
        </Typography>

        <View style={styles.ratingRow}>
          <View style={styles.ratingContainer}>
            <Icon name="star" size={12} color="#FFA000" />
            <Typography variant="caption" style={styles.rating}>
              {product.rating?.toFixed(1)}
            </Typography>
          </View>
          <Typography variant="caption" color="textSecondary">
            ({product.reviewCount})
          </Typography>
        </View>

        <Typography variant="h6" color="primary" style={styles.price}>
          ₹{product.price?.toFixed(2)}
        </Typography>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[
              styles.actionButton,
              styles.editButton,
              { backgroundColor: theme.colors.primary },
            ]}
            onPress={() => onEdit(product)}
          >
            <Icon name="pencil" size={16} color="#fff" />
            <Typography variant="caption" style={styles.buttonText}>
              Edit
            </Typography>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.actionButton,
              styles.deleteButton,
              { borderColor: theme.colors.error },
            ]}
            onPress={() => onDelete(product.id)}
          >
            <Icon name="delete" size={16} color={theme.colors.error} />
            <Typography variant="caption" color="error">
              Delete
            </Typography>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    margin: 4,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  imageContainer: {
    position: 'relative',
    height: 120,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  stockBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoContainer: {
    padding: 8,
  },
  productName: {
    height: 36,
    marginBottom: 4,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
    gap: 4,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  rating: {
    fontSize: 11,
  },
  price: {
    marginVertical: 6,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    gap: 4,
  },
  editButton: {},
  deleteButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
  },
  buttonText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
});
