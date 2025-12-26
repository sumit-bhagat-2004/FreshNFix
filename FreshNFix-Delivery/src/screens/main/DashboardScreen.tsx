import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, FlatList, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { usePermissions } from '../../hooks/usePermissions';
import { useGetOrdersQuery, useGetProductsQuery, useGetMyOrdersQuery } from '../../store/apiSlice';
import { useSelector } from 'react-redux';
import { RootState } from '../../store/store';
import { Order } from '../../types/order';
import { Product } from '../../types/product';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../types/navigation';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const DashboardScreen: React.FC = () => {
  const { theme } = useTheme();
  const permissions = usePermissions();
  const user = useSelector((state: RootState) => state.auth.user);
  const navigation = useNavigation<NavigationProp>();
  const [refreshing, setRefreshing] = useState(false);

  // Extract phone number for delivery users
  const phoneNumber = typeof user?.phoneNumber === 'string'
    ? user.phoneNumber
    : user?.phoneNumber?.e164Format || '';

  // Delivery users see their own orders, admin/inventory see all orders
  const isDeliveryRole = user?.role === 'delivery';
  
  const { data: myOrdersData, isLoading: myOrdersLoading, error: myOrdersError, refetch: refetchMyOrders } = useGetMyOrdersQuery(phoneNumber, {
    skip: !isDeliveryRole || !phoneNumber,
  });
  
  const { data: allOrders = [], isLoading: allOrdersLoading, error: allOrdersError, refetch: refetchAllOrders } = useGetOrdersQuery(null, {
    skip: isDeliveryRole, // Skip for delivery users
  });

  // Use appropriate data based on role
  const orders = isDeliveryRole ? (myOrdersData?.orders || []) : allOrders;
  const ordersLoading = isDeliveryRole ? myOrdersLoading : allOrdersLoading;
  const ordersError = isDeliveryRole ? myOrdersError : allOrdersError;
  
  // Debug logging
  React.useEffect(() => {
    console.log('📊 Dashboard - ordersLoading:', ordersLoading);
    console.log('📊 Dashboard - ordersError:', ordersError);
    console.log('📊 Dashboard - orders count:', orders?.length);
    console.log('📊 Dashboard - orders data:', JSON.stringify(orders, null, 2));
  }, [ordersLoading, ordersError, orders]);
  
  const { data: products = [], isLoading: productsLoading, refetch: refetchProducts } = useGetProductsQuery(
    { userId: user?.userId || null },
    { skip: !permissions.canChangeStock }
  );
  const onRefresh = async () => {
    setRefreshing(true);
    try {
      if (isDeliveryRole) {
        await refetchMyOrders();
      } else {
        await refetchAllOrders();
      }
      if (permissions.canChangeStock) {
        await refetchProducts();
      }
    } catch (error) {
      console.error('Error refreshing dashboard:', error);
    } finally {
      setRefreshing(false);
    }
  };
  // Calculate real statistics
  const stats = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayTimestamp = Math.floor(today.getTime() / 1000); // Convert to Unix timestamp in seconds

    // For delivery users: count all assigned orders, not just today's orders
    // For admin/inventory: filter by order date
    const todayOrders = isDeliveryRole 
      ? orders // All assigned orders for delivery
      : orders.filter(order => order.orderDate >= todayTimestamp);
      
    // For delivery: "To Pickup" = orders assigned to them but not yet picked up
    // For admin/inventory: "Pending" = confirmed or preparing
    const pendingOrders = isDeliveryRole
      ? orders.filter(order => order.orderStatus === 'delivery_partner_assigned')
      : orders.filter(order => order.orderStatus === 'confirmed' || order.orderStatus === 'preparing');
      
    const outForDelivery = orders.filter(order => order.orderStatus === 'out_for_delivery');
    
    // For delivery: delivered orders from all time, for admin: only today
    const deliveredToday = isDeliveryRole
      ? orders.filter(order => order.orderStatus === 'delivered')
      : todayOrders.filter(order => order.orderStatus === 'delivered');
      
    const lowStockProducts = products.filter(p => 
      p.stockQuantity !== undefined && p.stockQuantity < 10
    );

    return {
      totalOrdersToday: todayOrders.length,
      pendingOrders: pendingOrders.length,
      outForDelivery: outForDelivery.length,
      deliveredToday: deliveredToday.length,
      lowStockCount: lowStockProducts.length,
      recentOrders: orders.slice(0, 5),
      lowStockProducts: lowStockProducts.slice(0, 5),
    };
  }, [orders, products, isDeliveryRole]);

  if (ordersLoading || (productsLoading && permissions.canChangeStock)) {
    return (
      <SafeAreaView style={[styles.container, styles.centered, { backgroundColor: theme.colors.background }]} edges={['top']}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
          Loading dashboard...
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={['top']}>
      <ScrollView
        style={[styles.container, { backgroundColor: theme.colors.background }]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
      >
      <View style={styles.headerContainer}>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          {isDeliveryRole ? '🚚 Delivery Dashboard' : 'Dashboard'}
        </Text>
        {isDeliveryRole && (
          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
            Welcome, {user?.username || 'Delivery Partner'}
          </Text>
        )}
      </View>

      {/* Delivery Boy Quick Access */}
      {isDeliveryRole && (
        <TouchableOpacity
          style={[styles.deliveryButton, { backgroundColor: theme.colors.primary }]}
          onPress={() => navigation.navigate('DeliveryBoyOrders')}
        >
          <Text style={styles.deliveryButtonText}>📦 View My Deliveries</Text>
          <Text style={styles.deliveryButtonSubtext}>
            {stats.totalOrdersToday} total assigned
          </Text>
        </TouchableOpacity>
      )}

      <View style={styles.statsContainer}>
        <View style={[styles.statCard, { backgroundColor: theme.colors.card }]}>
          <Text style={[styles.statNumber, { color: theme.colors.primary }]}>
            {stats.totalOrdersToday}
          </Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
            {isDeliveryRole ? 'Total Assigned' : 'Total Orders Today'}
          </Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: theme.colors.card }]}>
          <Text style={[styles.statNumber, { color: theme.colors.primary }]}>
            {stats.pendingOrders}
          </Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
            {isDeliveryRole ? 'To Pickup' : 'Pending Orders'}
          </Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: theme.colors.card }]}>
          <Text style={[styles.statNumber, { color: theme.colors.primary }]}>
            {stats.outForDelivery}
          </Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
            {isDeliveryRole ? 'In Transit' : 'Out for Delivery'}
          </Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: theme.colors.card }]}>
          <Text style={[styles.statNumber, { color: theme.colors.primary }]}>
            {stats.deliveredToday}
          </Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
            {isDeliveryRole ? 'Completed' : 'Delivered Today'}
          </Text>
        </View>
      </View>

      {(permissions.canViewOrders || isDeliveryRole) && (
        <View style={[styles.section, { backgroundColor: theme.colors.card }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            {isDeliveryRole ? 'My Recent Deliveries' : 'Recent Orders'}
          </Text>
          {stats.recentOrders.length > 0 ? (
            stats.recentOrders.map(order => (
              <TouchableOpacity
                key={order.orderId}
                style={styles.orderItem}
                onPress={() => isDeliveryRole && navigation.navigate('DeliveryBoyOrders')}
              >
                <Text style={[styles.orderText, { color: theme.colors.text }]}>
                  #{order.orderId.slice(0, 8)}
                </Text>
                <Text style={[styles.orderStatus, { color: getStatusColor(order.orderStatus, theme) }]}>
                  {order.orderStatus.replace('_', ' ')}
                </Text>
                <Text style={[styles.orderAmount, { color: theme.colors.primary }]}>
                  ₹{order.totalAmount.toFixed(2)}
                </Text>
              </TouchableOpacity>
            ))
          ) : (
            <Text style={[styles.placeholder, { color: theme.colors.textSecondary }]}>
              {isDeliveryRole ? 'No deliveries assigned yet' : 'No recent orders'}
            </Text>
          )}
          {isDeliveryRole && stats.recentOrders.length > 0 && (
            <TouchableOpacity
              style={styles.viewAllButton}
              onPress={() => navigation.navigate('DeliveryBoyOrders')}
            >
              <Text style={[styles.viewAllText, { color: theme.colors.primary }]}>
                View All Deliveries →
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {permissions.canChangeStock && (
        <View style={[styles.section, { backgroundColor: theme.colors.card }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Low Stock Alerts ({stats.lowStockCount})
          </Text>
          {stats.lowStockProducts.length > 0 ? (
            stats.lowStockProducts.map(product => (
              <View key={product.id} style={styles.productItem}>
                <Text style={[styles.productText, { color: theme.colors.text }]} numberOfLines={1}>
                  {product.name}
                </Text>
                <Text style={[styles.stockText, { color: '#FF0000' }]}>
                  Stock: {product.stockQuantity}
                </Text>
              </View>
            ))
          ) : (
            <Text style={[styles.placeholder, { color: theme.colors.textSecondary }]}>
              All products are well stocked
            </Text>
          )}
        </View>
      )}
      </ScrollView>
    </SafeAreaView>
  );
};

const getStatusColor = (status: string, theme: any) => {
  switch (status) {
    case 'confirmed': return '#FFA500';
    case 'preparing': return '#0000FF';
    case 'out_for_delivery': return '#9C27B0';
    case 'delivered': return '#4CAF50';
    case 'cancelled': return '#F44336';
    default: return theme.colors.textSecondary;
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  headerContainer: {
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  deliveryButton: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  deliveryButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  deliveryButtonSubtext: {
    color: '#FFFFFF',
    fontSize: 14,
    marginTop: 4,
    opacity: 0.9,
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statCard: {
    width: '48%',
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
  },
  section: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  placeholder: {
    fontStyle: 'italic',
  },
  orderItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  orderText: {
    flex: 1,
    fontSize: 14,
  },
  orderStatus: {
    fontSize: 12,
    marginHorizontal: 8,
  },
  orderAmount: {
    fontSize: 14,
    fontWeight: '600',
  },
  productItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  productText: {
    flex: 1,
    fontSize: 14,
  },
  stockText: {
    fontSize: 14,
    fontWeight: '600',
  },
  viewAllButton: {
    marginTop: 12,
    paddingVertical: 8,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '600',
  },
});

export default DashboardScreen;