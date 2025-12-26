import React from 'react';
import { ScrollView, StyleSheet, View, Alert } from 'react-native';
import { useSelector } from 'react-redux';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import {
  useCancelOrderMutation,
  useCreateSupportTicketMutation,
} from '../../store/apiSlice';
import { RootState } from '../../store/store';
import { Order, CartItem, OrderStatusEvent } from '../../types';
import { RootStackParamList } from '../../types/navigation';
import { useTheme } from '../../contexts/ThemeContext';
import { Column, Row, Card, SafeLayout } from '../../components/Layout/Layout';
import { Heading1, Heading3, Heading2, BodyText, Caption } from '../../components/Typography/Typography';
import AnimatedButton from '../../components/Button/AnimatedButton';
import Icon from 'react-native-vector-icons/Ionicons';
import FastImage from 'react-native-fast-image';

// --- OrderItemSummary component ---
const OrderItemSummary: React.FC<{ item: CartItem }> = ({ item }) => {
  const { theme } = useTheme();

  if (!item.product) {
    return null;
  }

  return (
    <View
      style={[
        styles.itemCard,
        {
          backgroundColor: theme.colors.background,
          borderColor: theme.colors.border,
        },
      ]}
    >
      <Row style={styles.itemRow}>
        {/* Product Image */}
        <FastImage
          source={{
            uri: item.product.images?.[0]?.url || 'https://via.placeholder.com/60x60',
            priority: FastImage.priority.normal,
          }}
          style={styles.itemImage}
          resizeMode={FastImage.resizeMode.cover}
        />

        {/* Product Details */}
        <Column style={styles.itemDetails}>
          <BodyText style={styles.itemName} numberOfLines={2}>
            {item.product.name}
          </BodyText>
          {item.selectedVariant && (
            <Caption style={[styles.itemVariant, { color: theme.colors.textSecondary }]}>
              {item.selectedVariant.name}
            </Caption>
          )}
          <Row style={styles.itemPriceRow}>
            <Caption style={[styles.itemQuantity, { color: theme.colors.textSecondary }]}>
              Qty: {item.quantity}
            </Caption>
            <BodyText style={[styles.itemPrice, { color: theme.colors.primary }]}>
              ₹{item.totalItemPrice.toFixed(2)}
            </BodyText>
          </Row>
        </Column>
      </Row>
    </View>
  );
};

// --- StatusHistoryItem component ---
const StatusHistoryItem: React.FC<{ event: OrderStatusEvent; isLast: boolean }> = ({
  event,
  isLast,
}) => {
  const { theme } = useTheme();
  const eventTime = new Date(event.timestamp * 1000).toLocaleString();

  const getStatusColor = () => {
    switch (event.status.toLowerCase()) {
      case 'pending':
        return '#FFA500';
      case 'confirmed':
        return '#2196F3';
      case 'preparing':
        return '#9C27B0';
      case 'ready':
        return '#4CAF50';
      case 'out_for_delivery':
        return '#FF5722';
      case 'delivered':
        return '#4CAF50';
      case 'cancelled':
        return '#F44336';
      default:
        return theme.colors.primary;
    }
  };

  const statusColor = getStatusColor();

  return (
    <Row style={styles.statusHistoryRow}>
      <Column style={styles.timelineColumn}>
        <View style={[styles.timelineDot, { backgroundColor: statusColor }]} />
        {!isLast && <View style={[styles.timelineLine, { backgroundColor: theme.colors.border }]} />}
      </Column>
      <Column style={styles.statusContent}>
        <Heading3 style={[styles.statusTitle, { color: statusColor }]}>
          {event.status.replace('_', ' ')}
        </Heading3>
        <BodyText style={[styles.statusMessage, { color: theme.colors.textSecondary }]}>
          {event.message}
        </BodyText>
        <Caption style={[styles.statusTime, { color: theme.colors.textSecondary }]}>
          {eventTime}
        </Caption>
      </Column>
    </Row>
  );
};

// --- Main Order Details Screen ---
const OrderDetailsScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList, 'OrderDetails'>>();
  const route = useRoute<RouteProp<RootStackParamList, 'OrderDetails'>>();
  const { order } = route.params;
  const { theme } = useTheme();
  
  const userId = useSelector((state: RootState) => state.auth.user?.id);

  // --- 3. CALL THE NEW MUTATION HOOK ---
  const [cancelOrder, { isLoading: isCancelling }] = useCancelOrderMutation();

  // --- ADD THIS LINE ---
  const [createSupportTicket, { isLoading: isCreatingTicket }] = useCreateSupportTicketMutation();

  const handleTrackOrder = (): void => {
    if (order) {
      navigation.navigate('OrderTracking', {
        orderId: order.orderId,
        userId: order.userId,
      });
    }
  };

  // --- 4. CREATE CANCELLATION HANDLER ---
  const handleCancelOrder = (): void => {
    if (!order || !userId) return;

    // Show a confirmation dialog first
    Alert.alert(
      'Cancel Order',
      'Are you sure you want to cancel this order? This action cannot be undone.',
      [
        {
          text: "Don't Cancel",
          style: 'cancel',
        },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async (): Promise<void> => {
            try {
              // Call the mutation
              console.log('Cancelling order:', { userId, orderId: order.orderId });
              await cancelOrder({ userId, orderId: order.orderId }).unwrap();
              // If successful, show a confirmation
              Alert.alert('Success', 'Your order has been cancelled.');
              // Go back to the previous screen (the order list)
              navigation.goBack();
            } catch (err: any) {
              console.error('Cancel order error:', err);
              console.error('Error details:', JSON.stringify(err, null, 2));
              // If it fails (e.g., 409 Conflict), show the error
              Alert.alert(
                'Cancellation Failed', 
                err.data?.error || err.message || 'Could not cancel the order. Please try again.'
              );
            }
          },
        },
      ]
    );
  };

  // --- ADD THIS NEW FUNCTION ---
  const handleGetSupport = (): void => {
    if (!order || !userId) return;

    // Show a confirmation dialog
    Alert.alert(
      'Get Support',
      'Do you want to report an issue with this order? A support ticket will be created.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Yes, Report Issue',
          style: 'default',
          onPress: async (): Promise<void> => {
            try {
              // Call the mutation with a generic subject/description
              await createSupportTicket({
                userId,
                orderId: order.orderId,
                subject: `Issue with Order #${order.orderId.substring(0, 8)}`,
                description: 'User reported an issue from the order details screen.',
              }).unwrap();

              Alert.alert('Success', 'Your support ticket has been created.');
            } catch (err) {
              Alert.alert('Error', 'Could not create support ticket. Please try again.');
            }
          },
        },
      ]
    );
  };

  const orderDate = new Date(order.orderDate * 1000).toLocaleDateString();
  
  // Check if order is cancellable
  const isCancellable = order.orderStatus !== 'delivered' && order.orderStatus !== 'cancelled';

  return (
    <SafeLayout edges={['top', 'left', 'right']} style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <Column style={styles.contentColumn}>
          {/* Header */}
          <View style={styles.headerSection}>
            <Caption style={[styles.headerLabel, { color: theme.colors.textSecondary }]}>
              Order ID
            </Caption>
            <Heading1 style={[styles.headerTitle, { color: theme.colors.text }]}>
              #{order.orderId.substring(0, 8)}
            </Heading1>
          </View>

        {/* --- Summary Card --- */}
        <Card style={styles.card}>
          <Heading3 style={styles.cardTitle}>Order Summary</Heading3>
          <Row style={styles.detailRow}>
            <BodyText>Order Date:</BodyText>
            <BodyText style={styles.valueText}>{orderDate}</BodyText>
          </Row>
          <Row style={styles.detailRow}>
            <BodyText>Status:</BodyText>
            <BodyText style={[styles.valueText, { color: theme.colors.primary, textTransform: 'capitalize' }]}>
              {order.orderStatus}
            </BodyText>
          </Row>
          <Row style={styles.detailRow}>
            <Heading2>Total Amount:</Heading2>
            <Heading2 style={{ color: theme.colors.primary }}>
              ₹{order.totalAmount.toFixed(2)}
            </Heading2>
          </Row>

          <AnimatedButton
            title="Track Order Status"
            onPress={handleTrackOrder}
            style={{ marginTop: 16 }}
          />
          
          {/* --- 6. ADD THE CANCEL BUTTON (conditionally) --- */}
          {isCancellable && (
            <AnimatedButton
              title="Cancel Order"
              onPress={handleCancelOrder}
              loading={isCancelling} // Show loading spinner
              disabled={isCancelling}
              style={{ marginTop: 12, backgroundColor: theme.colors.error }}
            />
          )}

          {/* --- ADD THIS NEW BUTTON --- */}
          <AnimatedButton
            title="Get Support"
            onPress={handleGetSupport}
            loading={isCreatingTicket}
            disabled={isCreatingTicket}
            style={{
              marginTop: 12,
              backgroundColor: theme.colors.textSecondary // A neutral color
            }}
          />
        </Card>

          {/* Order Items Card */}
          <Card style={[styles.card, { backgroundColor: theme.colors.surface, ...theme.shadows.medium }]}>
            <Heading3 style={styles.cardTitle}>Items ({order.cart.length})</Heading3>
            {order.cart.map(item => (
              <OrderItemSummary key={item.id} item={item} />
            ))}
          </Card>

          {/* Order History Card */}
          <Card style={[styles.card, { backgroundColor: theme.colors.surface, ...theme.shadows.medium }]}>
            <Heading3 style={styles.cardTitle}>Order Timeline</Heading3>
            {[...order.statusHistory].reverse().map((event, index) => (
              <StatusHistoryItem
                key={event.timestamp}
                event={event}
                isLast={index === order.statusHistory.length - 1}
              />
            ))}
          </Card>

          {/* Delivery Address Card */}
          <Card style={[styles.card, { backgroundColor: theme.colors.surface, ...theme.shadows.medium }]}>
            <Heading3 style={styles.cardTitle}>Delivery Address</Heading3>
            <View style={styles.addressContent}>
              <Icon name="location" size={20} color={theme.colors.primary} />
              <Column style={styles.addressText}>
                <BodyText style={styles.addressName}>{order.address.name}</BodyText>
                <BodyText style={styles.addressLine}>{order.address.street}</BodyText>
                <BodyText style={styles.addressLine}>
                  {order.address.city}, {order.address.postalCode}
                </BodyText>
                <BodyText style={styles.addressPhone}>{order.address.phone}</BodyText>
              </Column>
            </View>
          </Card>
        </Column>
      </ScrollView>
    </SafeLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  contentColumn: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  headerSection: {
    paddingTop: 20,
    paddingBottom: 24,
  },
  headerLabel: {
    fontSize: 11,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '700',
  },
  card: {
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  valueText: {
    fontWeight: '600',
    fontSize: 15,
  },
  // Item Card Styles
  itemCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    marginBottom: 12,
  },
  itemRow: {
    alignItems: 'flex-start',
    gap: 12,
  },
  itemImage: {
    width: 60,
    height: 60,
    borderRadius: 10,
    backgroundColor: '#f0f0f0',
  },
  itemDetails: {
    flex: 1,
  },
  itemName: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
    lineHeight: 20,
  },
  itemVariant: {
    fontSize: 12,
    marginBottom: 6,
  },
  itemPriceRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemQuantity: {
    fontSize: 12,
    fontWeight: '500',
  },
  itemPrice: {
    fontSize: 16,
    fontWeight: '700',
  },
  // Status History Timeline Styles
  statusHistoryRow: {
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  timelineColumn: {
    alignItems: 'center',
    marginRight: 16,
    paddingTop: 2,
  },
  timelineDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    zIndex: 1,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    minHeight: 40,
    marginTop: 4,
  },
  statusContent: {
    flex: 1,
    paddingBottom: 16,
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: '700',
    textTransform: 'capitalize',
    marginBottom: 4,
  },
  statusMessage: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 6,
  },
  statusTime: {
    fontSize: 11,
    fontWeight: '500',
  },
  // Address Styles
  addressContent: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  addressText: {
    flex: 1,
  },
  addressName: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  addressLine: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 2,
  },
  addressPhone: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
});

export default OrderDetailsScreen;
