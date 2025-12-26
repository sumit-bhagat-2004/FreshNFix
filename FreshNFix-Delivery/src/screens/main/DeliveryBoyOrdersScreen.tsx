import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert, Modal, TextInput, ScrollView, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { Order, OrderStatus } from '../../types/order';
import { useGetMyOrdersQuery, useUpdateDeliveryBoyStatusMutation, useUpdateDeliveryLocationMutation } from '../../store/apiSlice';
import { useSelector } from 'react-redux';
import { RootState } from '../../store/store';
import axios from 'axios';
import LocationTrackingService from '../../services/LocationTrackingService';

const API_BASE_URL = 'https://dix5cxhi5i.execute-api.ap-south-1.amazonaws.com/prod';

const DeliveryBoyOrdersScreen: React.FC = () => {
  const { theme } = useTheme();
  const user = useSelector((state: RootState) => state.auth.user);
  
  // Extract phone number from object if needed
  const phoneNumber = typeof user?.phoneNumber === 'string'
    ? user.phoneNumber
    : user?.phoneNumber?.e164Format || user?.userId || '';
  
  // Fetch orders assigned to this delivery boy
  const { data: ordersData, isLoading, error, refetch } = useGetMyOrdersQuery(phoneNumber, {
    skip: !phoneNumber,
  });
  
  const [updateStatus] = useUpdateDeliveryBoyStatusMutation();
  const [updateLocation] = useUpdateDeliveryLocationMutation();
  const [isActive, setIsActive] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [selectedNewStatus, setSelectedNewStatus] = useState<OrderStatus | null>(null);
  const [remarks, setRemarks] = useState('');
  const [updating, setUpdating] = useState(false);
  const [isTrackingLocation, setIsTrackingLocation] = useState(false);
  const locationUpdateIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const locationUnsubscribeRef = useRef<(() => void) | null>(null);
  const ordersRef = useRef(orders);
  const [refreshing, setRefreshing] = useState(false);

  const rawOrders = ordersData?.orders || [];
  
  // Filter orders: Show today's orders + all uncompleted orders (regardless of date)
  const orders = rawOrders.filter(order => {
    const orderDate = typeof order.orderDate === 'number' 
      ? order.orderDate * 1000 // Convert seconds to milliseconds
      : new Date(order.orderDate).getTime();
    
    const orderDateObj = new Date(orderDate);
    const today = new Date();
    
    // Check if order is from today (same day)
    const isToday = orderDateObj.getDate() === today.getDate() &&
                    orderDateObj.getMonth() === today.getMonth() &&
                    orderDateObj.getFullYear() === today.getFullYear();
    
    // Show if: order is from today OR order is not completed (delivered/cancelled)
    const isUncompleted = order.orderStatus !== 'delivered' && order.orderStatus !== 'cancelled';
    
    return isToday || isUncompleted;
  });
  
  // Update ordersRef whenever orders change
  useEffect(() => {
    ordersRef.current = orders;
  }, [orders]);
  
  // Find active delivery orders (out_for_delivery or picked_up_from_inventory)
  const activeDeliveryOrders = orders.filter(
    order => order.orderStatus === 'out_for_delivery' || order.orderStatus === 'picked_up_from_inventory'
  );

  // Start/Stop location tracking based on active orders
  useEffect(() => {
    console.log('🔄 Active delivery orders changed:', {
      count: activeDeliveryOrders.length,
      isTrackingLocation,
      orderIds: activeDeliveryOrders.map(o => `${o.orderId}-${o.orderStatus}`)
    });

    if (activeDeliveryOrders.length > 0 && !isTrackingLocation) {
      startLocationTracking();
    } else if (activeDeliveryOrders.length === 0 && isTrackingLocation) {
      stopLocationTracking();
    }
    
    // NOTE: No cleanup! Location tracking should persist across navigation.
    // The callback will continue running in background even when navigating away.
    // Cleanup only happens when there are no active orders (stopLocationTracking).
  }, [activeDeliveryOrders.length, isTrackingLocation]);

  const startLocationTracking = async () => {
    try {
      console.log('🚀 Starting location tracking for active deliveries...', {
        activeOrderCount: activeDeliveryOrders.length
      });
      
      // Start watching location
      await LocationTrackingService.startTracking();
      setIsTrackingLocation(true);
      
      // Clean up old subscription if exists
      if (locationUnsubscribeRef.current) {
        console.log('🧹 Cleaning up old subscription before creating new one');
        locationUnsubscribeRef.current();
      }
      
      // Subscribe to location updates
      const unsubscribe = LocationTrackingService.subscribe(async (location) => {
        console.log('📍 Location update received:', location);
        
        // Get fresh list of active orders at the time of update using ref
        const currentActiveOrders = ordersRef.current.filter(
          order => order.orderStatus === 'out_for_delivery' || order.orderStatus === 'picked_up_from_inventory'
        );
        
        console.log('📦 Updating location for orders:', {
          count: currentActiveOrders.length,
          orderIds: currentActiveOrders.map(o => `${o.orderId}-${o.orderStatus}`)
        });
        
        // Update location for all currently active orders
        for (const order of currentActiveOrders) {
          try {
            await updateLocation({
              orderId: order.orderId,
              userId: order.userId,
              phoneNumber: phoneNumber,
              latitude: location.latitude,
              longitude: location.longitude,
            }).unwrap();
            
            console.log(`✅ Location updated for order ${order.orderId}`);
          } catch (error) {
            console.error(`❌ Failed to update location for order ${order.orderId}:`, error);
          }
        }
      });
      
      // Store unsubscribe function in ref
      locationUnsubscribeRef.current = unsubscribe;
    } catch (error) {
      console.error('❌ Failed to start location tracking:', error);
      Alert.alert('Location Error', 'Could not start location tracking. Please check your location permissions.');
    }
  };

  const stopLocationTracking = () => {
    console.log('🛑 Stopping location tracking...', {
      wasTracking: isTrackingLocation,
      hasUnsubscribe: !!locationUnsubscribeRef.current
    });
    
    // Clean up subscription
    if (locationUnsubscribeRef.current) {
      locationUnsubscribeRef.current();
      locationUnsubscribeRef.current = null;
    }
    
    LocationTrackingService.stopTracking();
    setIsTrackingLocation(false);
    
    if (locationUpdateIntervalRef.current) {
      clearInterval(locationUpdateIntervalRef.current);
      locationUpdateIntervalRef.current = null;
    }
  };

  const handleToggleStatus = async () => {
    setUpdatingStatus(true);
    try {
      await updateStatus({
        phoneNumber: phoneNumber,
        isActive: !isActive,
      }).unwrap();
      
      setIsActive(!isActive);
      Alert.alert('Success', `You are now ${!isActive ? 'active' : 'inactive'}`);
    } catch (error: any) {
      console.error('Error updating status:', error);
      Alert.alert('Error', error.data?.error || 'Failed to update status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleUpdateOrderStatus = async () => {
    if (!selectedOrder || !selectedNewStatus) {
      return;
    }

    // For cancelled status, remarks are required
    if (selectedNewStatus === 'cancelled' && !remarks.trim()) {
      Alert.alert('Remarks Required', 'Please provide a cancellation reason in remarks.');
      return;
    }

    setUpdating(true);
    try {
      await axios.put(`${API_BASE_URL}/orders/${selectedOrder.orderId}`, {
        userId: selectedOrder.userId,
        orderStatus: selectedNewStatus,
        remarks: remarks || `Updated by delivery partner ${phoneNumber}`,
        updatedBy: user?.userId || phoneNumber,
      });
      
      Alert.alert('Success', 'Order status updated successfully.');
      setModalVisible(false);
      setRemarks('');
      setSelectedOrder(null);
      setSelectedNewStatus(null);
      refetch();
    } catch (error: any) {
      console.error('Error updating order status:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to update order status.');
    } finally {
      setUpdating(false);
    }
  };

  const showStatusOptions = (order: Order) => {
    setSelectedOrder(order);
    setRemarks('');
    setModalVisible(true);
  };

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

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
          Loading your orders...
        </Text>
      </View>
    );
  }

  const renderOrder = ({ item }: { item: Order }) => (
    <View style={[styles.orderCard, { backgroundColor: theme.colors.card }]}>
      <View style={styles.orderHeader}>
        <Text style={[styles.orderId, { color: theme.colors.text }]}>
          Order #{item.orderId.slice(0, 8)}
        </Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.orderStatus) }]}>
          <Text style={styles.statusText}>
            {item.orderStatus.replace('_', ' ').toUpperCase()}
          </Text>
        </View>
      </View>
      
      <View style={styles.orderDetails}>
        <Text style={[styles.orderAmount, { color: theme.colors.primary }]}>
          ₹{item.totalAmount.toFixed(2)}
        </Text>
        <Text style={[styles.orderDate, { color: theme.colors.textSecondary }]}>
          {new Date(item.orderDate * 1000).toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          })}
        </Text>
      </View>
      
      {item.address && (
        <View style={styles.addressContainer}>
          <Text style={[styles.addressLabel, { color: theme.colors.text }]}>
            Delivery Address:
          </Text>
          <Text style={[styles.addressText, { color: theme.colors.textSecondary }]}>
            {item.address.name}
          </Text>
          <Text style={[styles.addressText, { color: theme.colors.textSecondary }]}>
            📍 {item.address.street}
          </Text>
          <Text style={[styles.addressText, { color: theme.colors.textSecondary }]}>
            {item.address.city}, {item.address.state} - {item.address.postalCode}
          </Text>
          <Text style={[styles.addressPhone, { color: theme.colors.primary }]}>
            📞 {item.address.phone}
          </Text>
        </View>
      )}

      {item.orderStatus !== 'delivered' && item.orderStatus !== 'cancelled' && (
        <TouchableOpacity
          style={[styles.updateButton, { backgroundColor: theme.colors.primary }]}
          onPress={() => showStatusOptions(item)}
        >
          <Text style={styles.buttonText}>Update Status</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  const getStatusColor = (status: OrderStatus) => {
    switch (status) {
      case 'confirmed': return '#FF9800';
      case 'preparing': return '#2196F3';
      case 'delivery_partner_assigned': return '#00BCD4';
      case 'picked_up_from_inventory': return '#673AB7';
      case 'out_for_delivery': return '#9C27B0';
      case 'delivered': return '#4CAF50';
      case 'cancelled': return '#F44336';
      default: return '#808080';
    }
  };

  const getAvailableStatuses = (currentStatus: OrderStatus): OrderStatus[] => {
    switch (currentStatus) {
      case 'delivery_partner_assigned':
        return ['picked_up_from_inventory', 'cancelled'];
      case 'picked_up_from_inventory':
        return ['out_for_delivery', 'cancelled'];
      case 'out_for_delivery':
        return ['delivered', 'cancelled'];
      default:
        return ['out_for_delivery', 'delivered', 'cancelled'];
    }
  };

  const getStatusLabel = (status: OrderStatus): string => {
    switch (status) {
      case 'confirmed': return '✅ Confirmed';
      case 'preparing': return '👨‍🍳 Preparing';
      case 'delivery_partner_assigned': return '🚗 Partner Assigned';
      case 'picked_up_from_inventory': return '📦 Picked Up';
      case 'out_for_delivery': return '🚚 Out for Delivery';
      case 'delivered': return '✔️ Delivered';
      case 'cancelled': return '❌ Cancelled';
      default: return status.replace('_', ' ');
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>My Deliveries</Text>
        
        <TouchableOpacity
          style={[
            styles.statusToggle,
            { backgroundColor: isActive ? '#4CAF50' : '#F44336' }
          ]}
          onPress={handleToggleStatus}
          disabled={updatingStatus}
        >
          <Text style={styles.statusToggleText}>
            {updatingStatus ? 'Updating...' : (isActive ? '🟢 Active' : '🔴 Inactive')}
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
        {orders.length} Assigned Orders
      </Text>

      {error && (
        <View style={styles.errorContainer}>
          <Text style={[styles.errorText, { color: '#F44336' }]}>
            Error loading orders. Please try again.
          </Text>
          <TouchableOpacity
            style={[styles.retryButton, { backgroundColor: theme.colors.primary }]}
            onPress={() => refetch()}
          >
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}

      {orders.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
            No orders assigned to you yet
          </Text>
        </View>
      ) : (
        <FlatList
          data={orders}
          renderItem={renderOrder}
          keyExtractor={(item) => item.orderId}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[theme.colors.primary]}
              tintColor={theme.colors.primary}
            />
          }
        />
      )}

      {/* Status Update Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContainer, { backgroundColor: theme.colors.background }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                Update Order Status
              </Text>

              <Text style={[styles.orderInfo, { color: theme.colors.textSecondary }]}>
                Order #{selectedOrder?.orderId.slice(0, 8)}
              </Text>

              <Text style={[styles.currentStatusLabel, { color: theme.colors.text }]}>
                Current Status: <Text style={{ color: getStatusColor(selectedOrder?.orderStatus || 'confirmed') }}>
                  {getStatusLabel(selectedOrder?.orderStatus || 'confirmed')}
                </Text>
              </Text>

              <Text style={[styles.label, { color: theme.colors.text }]}>Select New Status:</Text>
              <View style={styles.statusContainer}>
                {selectedOrder && getAvailableStatuses(selectedOrder.orderStatus).map((status) => (
                  <TouchableOpacity
                    key={status}
                    style={[
                      styles.statusOption,
                      {
                        backgroundColor: selectedNewStatus === status ? theme.colors.primary : theme.colors.card,
                        borderColor: theme.colors.border,
                      }
                    ]}
                    onPress={() => setSelectedNewStatus(status)}
                  >
                    <Text style={[
                      styles.statusOptionText,
                      { color: selectedNewStatus === status ? '#FFFFFF' : theme.colors.text }
                    ]}>
                      {getStatusLabel(status)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.label, { color: theme.colors.text }]}>
                Remarks: {selectedNewStatus === 'cancelled' && <Text style={{ color: '#F44336' }}>*Required</Text>}
              </Text>
              <TextInput
                style={[styles.textInput, {
                  borderColor: theme.colors.border,
                  color: theme.colors.text,
                  backgroundColor: theme.colors.card
                }]}
                multiline
                numberOfLines={4}
                value={remarks}
                onChangeText={setRemarks}
                placeholder={selectedNewStatus === 'cancelled' ? 'Enter cancellation reason...' : 'Add remarks (optional)...'}
                placeholderTextColor={theme.colors.textSecondary}
              />

              <View style={styles.buttonContainer}>
                <TouchableOpacity
                  style={[styles.modalButton, {
                    backgroundColor: theme.colors.card,
                    borderColor: theme.colors.border
                  }]}
                  onPress={() => {
                    setModalVisible(false);
                    setRemarks('');
                    setSelectedOrder(null);
                    setSelectedNewStatus(null);
                  }}
                  disabled={updating}
                >
                  <Text style={[styles.modalButtonText, { color: theme.colors.text }]}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.modalButton, { backgroundColor: theme.colors.primary }]}
                  onPress={handleUpdateOrderStatus}
                  disabled={updating || !selectedNewStatus}
                >
                  <Text style={[styles.modalButtonText, { color: '#FFFFFF' }]}>
                    {updating ? 'Updating...' : 'Update'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  statusToggle: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  statusToggleText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  subtitle: {
    fontSize: 14,
    marginBottom: 16,
  },
  errorContainer: {
    padding: 16,
    alignItems: 'center',
  },
  errorText: {
    fontSize: 14,
    marginBottom: 12,
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
  },
  listContainer: {
    paddingBottom: 20,
  },
  orderCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  orderId: {
    fontSize: 16,
    fontWeight: '600',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  orderDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  orderAmount: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  orderDate: {
    fontSize: 12,
  },
  addressContainer: {
    marginTop: 8,
    marginBottom: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  addressLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  addressText: {
    fontSize: 13,
    marginBottom: 2,
  },
  addressPhone: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  updateButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginTop: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '90%',
    maxHeight: '80%',
    borderRadius: 12,
    padding: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  orderInfo: {
    fontSize: 14,
    marginBottom: 16,
    textAlign: 'center',
  },
  currentStatusLabel: {
    fontSize: 14,
    marginBottom: 16,
    textAlign: 'center',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 8,
  },
  statusContainer: {
    marginBottom: 16,
  },
  statusOption: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
  },
  statusOptionText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 8,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export default DeliveryBoyOrdersScreen;
