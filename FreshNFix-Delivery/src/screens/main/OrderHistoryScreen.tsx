import React, { useEffect, useState } from 'react';
import { FlatList, TouchableOpacity, StyleSheet, View, RefreshControl } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSelector } from 'react-redux';
import { useGetOrdersQuery } from '../../store/apiSlice';
import { RootState } from '../../store/store';
import { Order } from '../../types';
import { Column, Row, Card, Center, SafeLayout } from '../../components/Layout/Layout';
import { Heading1, Heading3, Heading2, BodyText, Caption } from '../../components/Typography/Typography';
import { Spinner } from '../../components/Loading/LoadingComponents';
import { useTheme } from '../../contexts/ThemeContext';
import { RootStackParamList } from '../../types/navigation';
import Icon from 'react-native-vector-icons/Ionicons';
import FastImage from 'react-native-fast-image';

// --- Reusable Order Item Component ---
// This is the card that will show a single order in the list
type OrderItemProps = {
  order: Order;
  onPress: () => void;
};

const getStatusColor = (status: string, theme: any) => {
  switch (status.toLowerCase()) {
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

const getStatusIcon = (status: string) => {
  switch (status.toLowerCase()) {
    case 'pending':
      return 'time-outline';
    case 'confirmed':
      return 'checkmark-circle-outline';
    case 'preparing':
      return 'restaurant-outline';
    case 'ready':
      return 'bag-check-outline';
    case 'out_for_delivery':
      return 'bicycle-outline';
    case 'delivered':
      return 'checkmark-done-circle';
    case 'cancelled':
      return 'close-circle-outline';
    default:
      return 'receipt-outline';
  }
};

const OrderItem: React.FC<OrderItemProps> = ({ order, onPress }) => {
  const { theme } = useTheme();
  const orderDate = new Date(order.orderDate * 1000).toLocaleDateString();
  const statusColor = getStatusColor(order.orderStatus, theme);
  const statusIcon = getStatusIcon(order.orderStatus);

  console.log('OrderHistoryScreen: Rendering OrderItem', {
    orderId: order.orderId,
    status: order.orderStatus,
    totalAmount: order.totalAmount,
    itemCount: order.cart.length,
    orderDate,
  });

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
      <View
        style={[
          styles.orderCard,
          {
            backgroundColor: theme.colors.surface,
            ...theme.shadows.medium,
          },
        ]}
      >
        {/* Header Section */}
        <Row style={styles.orderHeader}>
          <View style={styles.orderIdSection}>
            <Caption style={[styles.orderLabel, { color: theme.colors.textSecondary }]}>
              Order ID
            </Caption>
            <Heading3 style={styles.orderId}>#{order.orderId.substring(0, 8)}</Heading3>
          </View>
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: statusColor + '15',
              },
            ]}
          >
            <Icon name={statusIcon} size={16} color={statusColor} />
            <Caption style={[styles.statusText, { color: statusColor }]}>
              {order.orderStatus.replace('_', ' ')}
            </Caption>
          </View>
        </Row>

        {/* Date and Items Info */}
        <Row style={styles.orderInfo}>
          <Row style={styles.infoItem}>
            <Icon name="calendar-outline" size={14} color={theme.colors.textSecondary} />
            <Caption style={[styles.infoText, { color: theme.colors.textSecondary }]}>
              {orderDate}
            </Caption>
          </Row>
          <Row style={styles.infoItem}>
            <Icon name="fast-food-outline" size={14} color={theme.colors.textSecondary} />
            <Caption style={[styles.infoText, { color: theme.colors.textSecondary }]}>
              {order.cart.length} {order.cart.length === 1 ? 'item' : 'items'}
            </Caption>
          </Row>
        </Row>

        {/* Price and Action Section */}
        <Row style={styles.orderFooter}>
          <View>
            <Caption style={[styles.totalLabel, { color: theme.colors.textSecondary }]}>
              Total Amount
            </Caption>
            <Heading2 style={[styles.totalAmount, { color: theme.colors.primary }]}>
              ₹{(order.totalAmount || 0).toFixed(2)}
            </Heading2>
          </View>
          <View style={[styles.viewDetailsButton, { backgroundColor: theme.colors.primary }]}>
            <Caption style={[styles.viewDetailsText, { color: theme.colors.white }]}>
              View Details
            </Caption>
            <Icon name="chevron-forward" size={16} color={theme.colors.white} />
          </View>
        </Row>
      </View>
    </TouchableOpacity>
  );
};

// --- Main Order History Screen ---
// This is the screen that will be shown in the tab
type OrderHistoryNavigationProp = NativeStackNavigationProp<RootStackParamList>;

export const OrderHistoryScreen: React.FC = () => {
  const navigation = useNavigation<OrderHistoryNavigationProp>();
  const { theme } = useTheme();
  const [refreshing, setRefreshing] = useState(false);

  // 1. Get the userId from our authSlice
  // Note: 'id' is the standard user ID field in our AuthUser type.
  const userId = useSelector((state: RootState) => state.auth.user?.id);

  console.log('OrderHistoryScreen: Component rendered', { userId });

  // 2. Fetch orders using our new RTK Query hook
  // It automatically handles loading, error, and caching
  const {
    data: orders,
    isLoading,
    isError,
    refetch,
  } = useGetOrdersQuery(userId!, {
    skip: !userId, // Don't run the query if we don't have a userId yet
  });

  useEffect(() => {
    console.log('OrderHistoryScreen: Component mounted');
    console.log('OrderHistoryScreen: Fetching orders for user', { userId });
  }, [userId]);

  useEffect(() => {
    if (orders) {
      console.log('OrderHistoryScreen: Orders fetched successfully', {
        orderCount: orders.length,
        orders: orders.map(order => ({
          id: order.orderId,
          status: order.orderStatus,
          total: order.totalAmount,
          itemCount: order.cart.length,
          date: new Date(order.orderDate * 1000).toLocaleDateString(),
        })),
      });
    }
  }, [orders]);

  useEffect(() => {
    if (isError) {
      console.error('OrderHistoryScreen: Error fetching orders', { userId, isError });
    }
  }, [isError, userId]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refetch();
    } catch (error) {
      console.error('Error refreshing orders:', error);
    } finally {
      setRefreshing(false);
    }
  };

  // 3. Handle different loading states
  const renderContent = (): React.ReactElement => {
    if (isLoading) {
      console.log('OrderHistoryScreen: Loading orders...');
      return (
        <Center>
          <Spinner />
        </Center>
      );
    }

    if (isError) {
      console.error('OrderHistoryScreen: Error loading orders');
      return (
        <Center>
          <BodyText>Could not load your orders.</BodyText>
        </Center>
      );
    }

    if (!orders || orders.length === 0) {
      console.log('OrderHistoryScreen: No orders found');
      return (
        <View style={styles.emptyState}>
          <View style={[styles.emptyIconContainer, { backgroundColor: theme.colors.surface }]}>
            <Icon name="receipt-outline" size={64} color={theme.colors.primary} />
          </View>
          <Heading2 style={[styles.emptyTitle, { color: theme.colors.text }]}>
            No orders yet
          </Heading2>
          <BodyText style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
            Your order history will appear here once you place your first order.
          </BodyText>
        </View>
      );
    }

    // 4. If we have data, show the list
    console.log('OrderHistoryScreen: Rendering order list', {
      totalOrders: orders.length,
    });
    return (
      <FlatList
        data={orders} // 'data' is already sorted by our Lambda
        keyExtractor={item => item.orderId}
        renderItem={({ item }) => (
          <OrderItem
            order={item}
            onPress={() => {
              console.log('OrderHistoryScreen: Navigating to order details', {
                orderId: item.orderId,
                orderStatus: item.orderStatus,
              });
              // Navigate to OrderDetails when an item is pressed
              // This matches our 'navigation.ts' type
              navigation.navigate('OrderDetails', { order: item });
            }}
          />
        )}
        onRefresh={onRefresh} // Allows user to pull-to-refresh
        refreshing={refreshing}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
      />
    );
  };

  return (
    <SafeLayout edges={['top', 'left', 'right']} style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.headerContainer}>
        <Heading1 style={[styles.headerTitle, { color: theme.colors.text }]}>My Orders</Heading1>
        {orders && orders.length > 0 && (
          <View style={[styles.orderCountBadge, { backgroundColor: theme.colors.primary + '15' }]}>
            <Caption style={[styles.orderCountText, { color: theme.colors.primary }]}>
              {orders.length} {orders.length === 1 ? 'order' : 'orders'}
            </Caption>
          </View>
        )}
      </View>
      {renderContent()}
    </SafeLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '700',
    marginBottom: 8,
  },
  orderCountBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
    marginTop: 4,
  },
  orderCountText: {
    fontSize: 13,
    fontWeight: '600',
  },
  listContainer: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  orderCard: {
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
  },
  orderHeader: {
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  orderIdSection: {
    flex: 1,
  },
  orderLabel: {
    fontSize: 11,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  orderId: {
    fontSize: 18,
    fontWeight: '700',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  orderInfo: {
    marginBottom: 16,
    gap: 16,
  },
  infoItem: {
    alignItems: 'center',
    gap: 6,
  },
  infoText: {
    fontSize: 12,
    fontWeight: '500',
  },
  orderFooter: {
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  totalLabel: {
    fontSize: 11,
    fontWeight: '500',
    marginBottom: 4,
  },
  totalAmount: {
    fontSize: 22,
    fontWeight: '800',
  },
  viewDetailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  viewDetailsText: {
    fontSize: 13,
    fontWeight: '700',
  },
  // Empty State
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
});

export default OrderHistoryScreen;
