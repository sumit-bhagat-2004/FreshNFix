import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, Alert, Modal, ActivityIndicator, ScrollView, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { usePermissions } from '../../hooks/usePermissions';
import { Order, OrderStatus } from '../../types/order';
import { useGetOrdersQuery, useGetActiveDeliveryBoysQuery, useAssignOrderToDeliveryBoyMutation, useUpdateStaffDetailsMutation, DeliveryBoy } from '../../store/apiSlice';
import { useSelector } from 'react-redux';
import { RootState } from '../../store/store';
import axios from 'axios';

const API_BASE_URL = 'https://dix5cxhi5i.execute-api.ap-south-1.amazonaws.com/prod';

const OrderManagementScreen: React.FC = () => {
  const { theme } = useTheme();
  const permissions = usePermissions();
  const user = useSelector((state: RootState) => state.auth.user);
  
  // Fetch ALL orders from API (not filtered by user) for delivery personnel
  // Delivery staff need to see all orders to assign and manage them
  const { data: allOrders = [], isLoading, error, refetch } = useGetOrdersQuery(null);
  
  // Debug logging
  React.useEffect(() => {
    console.log('📦 OrderManagement - isLoading:', isLoading);
    console.log('📦 OrderManagement - error:', error);
    console.log('📦 OrderManagement - allOrders count:', allOrders?.length);
    console.log('📦 OrderManagement - allOrders data:', JSON.stringify(allOrders, null, 2));
  }, [isLoading, error, allOrders]);

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [assignModalVisible, setAssignModalVisible] = useState(false);
  const [editStaffModalVisible, setEditStaffModalVisible] = useState(false);
  const [selectedDeliveryBoy, setSelectedDeliveryBoy] = useState<DeliveryBoy | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [newStatus, setNewStatus] = useState<OrderStatus>('confirmed');
  const [remarks, setRemarks] = useState('');
  const [filterStatus, setFilterStatus] = useState<OrderStatus | 'all'>('all');
  const [filterTime, setFilterTime] = useState<'all' | '2h' | '6h' | '12h' | '24h' | '48h'>('all');
  const [updating, setUpdating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch active delivery boys
  const { data: deliveryBoysData, isLoading: loadingDeliveryBoys, refetch: refetchDeliveryBoys } = useGetActiveDeliveryBoysQuery();
  const [assignOrder] = useAssignOrderToDeliveryBoyMutation();
  const [updateStaffDetails] = useUpdateStaffDetailsMutation();

  const statusOptions: OrderStatus[] = ['confirmed', 'preparing', 'delivery_partner_assigned', 'picked_up_from_inventory', 'out_for_delivery', 'delivered', 'cancelled'];

  // Filter orders based on time period
  const filterOrdersByTime = (orders: Order[]) => {
    if (filterTime === 'all') return orders;
    
    const now = Date.now();
    const timeMap = {
      '2h': 2 * 60 * 60 * 1000,
      '6h': 6 * 60 * 60 * 1000,
      '12h': 12 * 60 * 60 * 1000,
      '24h': 24 * 60 * 60 * 1000,
      '48h': 48 * 60 * 60 * 1000,
    };
    
    const cutoffTime = now - timeMap[filterTime];
    
    return orders.filter(order => {
      const orderTime = typeof order.orderDate === 'number' 
        ? order.orderDate * 1000 // Convert seconds to milliseconds
        : new Date(order.orderDate).getTime();
      return orderTime >= cutoffTime;
    });
  };

  // Filter orders based on selected status and time
  const filteredOrders = filterOrdersByTime(
    filterStatus === 'all' 
      ? allOrders 
      : allOrders.filter(order => order.orderStatus === filterStatus)
  );

  const orders = filteredOrders;

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refetch();
      await refetchDeliveryBoys();
    } catch (error) {
      console.error('Error refreshing orders:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const updateOrderStatus = async () => {
    if (!permissions.canChangeOrderStatus || !selectedOrder) {
      Alert.alert('Permission Denied', 'You do not have permission to change order status.');
      return;
    }

    if (!newStatus) {
      Alert.alert('Error', 'Please select a status.');
      return;
    }

    setUpdating(true);
    try {
      // Call API to update order status
      const response = await axios.put(`${API_BASE_URL}/orders/${selectedOrder.orderId}`, {
        userId: selectedOrder.userId,
        orderStatus: newStatus,
        remarks: remarks || undefined,
        updatedBy: user?.userId || 'admin',
      });
      
      Alert.alert('Success', 'Order status updated successfully.');
      setModalVisible(false);
      setRemarks('');
      refetch(); // Refresh orders list
    } catch (error: any) {
      console.error('Error updating order status:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to update order status.');
    } finally {
      setUpdating(false);
    }
  };

  const assignDeliveryBoy = async (order: Order) => {
    if (!permissions.canAssignOrders) {
      Alert.alert('Permission Denied', 'You do not have permission to assign orders.');
      return;
    }

    setSelectedOrder(order);
    setAssignModalVisible(true);
    refetchDeliveryBoys(); // Refresh delivery boys list
  };

  const handleDeliveryBoyPress = (deliveryBoy: DeliveryBoy) => {
    setSelectedDeliveryBoy(deliveryBoy);
    setEditName(deliveryBoy.name || '');
    setEditEmail(deliveryBoy.email || '');
    setEditStaffModalVisible(true);
  };

  const handleUpdateAndAssign = async () => {
    if (!selectedOrder || !selectedDeliveryBoy) return;

    setUpdating(true);
    try {
      // Update staff details if changed
      if (editName !== selectedDeliveryBoy.name || editEmail !== selectedDeliveryBoy.email) {
        await updateStaffDetails({
          phoneNumber: selectedDeliveryBoy.phoneNumber,
          name: editName,
          email: editEmail,
          updatedBy: user?.userId || 'admin',
        }).unwrap();
      }

      // Assign the order
      await assignOrder({
        userId: selectedOrder.userId,
        orderId: selectedOrder.orderId,
        deliveryBoyPhone: selectedDeliveryBoy.phoneNumber,
        assignedBy: user?.userId || 'admin',
      }).unwrap();

      Alert.alert('Success', `Order assigned to ${editName} successfully.`);
      setEditStaffModalVisible(false);
      setAssignModalVisible(false);
      refetch();
      refetchDeliveryBoys();
    } catch (error: any) {
      console.error('Error updating and assigning:', error);
      console.error('Error details:', JSON.stringify(error, null, 2));
      Alert.alert('Error', error.data?.error || error.message || 'Failed to assign order.');
    } finally {
      setUpdating(false);
    }
  };

  const handleDirectAssign = async (deliveryBoy: DeliveryBoy) => {
    if (!selectedOrder) return;

    setUpdating(true);
    try {
      await assignOrder({
        userId: selectedOrder.userId,
        orderId: selectedOrder.orderId,
        deliveryBoyPhone: deliveryBoy.phoneNumber,
        assignedBy: user?.userId || 'admin',
      }).unwrap();

      Alert.alert('Success', `Order assigned to ${deliveryBoy.name} successfully.`);
      setAssignModalVisible(false);
      refetch();
    } catch (error: any) {
      console.error('Error assigning delivery boy:', error);
      Alert.alert('Error', error.data?.error || 'Failed to assign delivery boy.');
    } finally {
      setUpdating(false);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
          Loading orders...
        </Text>
      </View>
    );
  }

  const renderOrder = ({ item }: { item: Order }) => (
    <TouchableOpacity
      style={[styles.orderCard, { backgroundColor: theme.colors.card }]}
      onPress={() => {
        setSelectedOrder(item);
        setNewStatus(item.orderStatus);
        setModalVisible(true);
      }}
    >
      <View style={styles.orderHeader}>
        <Text style={[styles.orderId, { color: theme.colors.text }]}>
          Order #{item.orderId.slice(0, 8)}
        </Text>
        <Text style={[styles.orderStatus, { color: getStatusColor(item.orderStatus) }]}>
          {item.orderStatus.replace('_', ' ').toUpperCase()}
        </Text>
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
        <Text style={[styles.addressText, { color: theme.colors.textSecondary }]} numberOfLines={2}>
          📍 {item.address.street}, {item.address.city}, {item.address.state} - {item.address.postalCode}
        </Text>
      )}

      {item.assignedDeliveryBoyName && (
        <Text style={[styles.assignedText, { color: theme.colors.text }]}>
          Assigned to: {item.assignedDeliveryBoyName}
        </Text>
      )}

      {item.remarks && (
        <Text style={[styles.remarksText, { color: theme.colors.textSecondary }]}>
          Remarks: {item.remarks}
        </Text>
      )}

      {permissions.canAssignOrders && !item.assignedDeliveryBoyId && item.orderStatus !== 'delivered' && item.orderStatus !== 'cancelled' && (
        <TouchableOpacity
          style={[styles.assignButton, { backgroundColor: theme.colors.primary }]}
          onPress={(e) => {
            e.stopPropagation();
            assignDeliveryBoy(item);
          }}
        >
          <Text style={styles.buttonText}>Assign Delivery Boy</Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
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

  const getStatusLabel = (status: string) => {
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

  if (!permissions.canViewOrders) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Text style={[styles.message, { color: theme.colors.text }]}>
          You do not have permission to view orders.
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['top']}>
      <Text style={[styles.title, { color: theme.colors.text }]}>Order Management</Text>
      
      {/* Loading State */}
      {isLoading && (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={[styles.message, { color: theme.colors.text, marginTop: 10 }]}>Loading orders...</Text>
        </View>
      )}
      
      {/* Error State */}
      {error && (
        <View style={styles.centerContainer}>
          <Text style={[styles.message, { color: theme.colors.error }]}>Error loading orders</Text>
          <Text style={[styles.subtitle, { color: theme.colors.textSecondary, marginTop: 10 }]}>
            {JSON.stringify(error)}
          </Text>
          <TouchableOpacity 
            style={[styles.retryButton, { backgroundColor: theme.colors.primary }]}
            onPress={() => refetch()}
          >
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}
      
      {/* Content */}
      {!isLoading && !error && (
        <>
          {/* Time Period Filter */}
          <View style={styles.filterSection}>
            <Text style={[styles.filterLabel, { color: theme.colors.textSecondary }]}>Filter by Time:</Text>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false} 
              style={styles.filterScrollView}
              contentContainerStyle={styles.filterContent}
            >
              {(['all', '2h', '6h', '12h', '24h', '48h'] as const).map((time) => (
                <TouchableOpacity
                  key={time}
                  style={[
                    styles.filterChip,
                    { 
                      backgroundColor: filterTime === time ? theme.colors.primary : theme.colors.background,
                      borderColor: filterTime === time ? theme.colors.primary : theme.colors.border,
                    }
                  ]}
                  onPress={() => setFilterTime(time)}
                  activeOpacity={0.7}
                >
                  {filterTime === time && <View style={styles.selectedDot} />}
                  <Text style={[
                    styles.filterChipText,
                    { color: filterTime === time ? '#FFFFFF' : theme.colors.text }
                  ]}>
                    {time === 'all' ? '🕒 All Time' : `⏱️ Last ${time.toUpperCase()}`}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Professional Filter Chips */}
          <View style={styles.filterSection}>
            <Text style={[styles.filterLabel, { color: theme.colors.textSecondary }]}>Filter by Status:</Text>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false} 
              style={styles.filterScrollView}
              contentContainerStyle={styles.filterContent}
            >
              {['all', ...statusOptions].map((status) => (
                <TouchableOpacity
                  key={status}
                  style={[
                    styles.filterChip,
                    { 
                      backgroundColor: filterStatus === status ? theme.colors.primary : theme.colors.background,
                      borderColor: filterStatus === status ? theme.colors.primary : theme.colors.border,
                    }
                  ]}
                  onPress={() => setFilterStatus(status as OrderStatus | 'all')}
                  activeOpacity={0.7}
                >
                  {filterStatus === status && <View style={styles.selectedDot} />}
                  <Text style={[
                    styles.filterChipText,
                    { color: filterStatus === status ? '#FFFFFF' : theme.colors.text }
                  ]}>
                    {status === 'all' ? '📋 All' : getStatusLabel(status)}
                  </Text>
                  {status !== 'all' && (
                    <View style={[
                      styles.statusIndicator,
                      { backgroundColor: filterStatus === status ? '#FFFFFF' : getStatusColor(status as OrderStatus) }
                    ]} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

      <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
        {orders.length} {filterStatus === 'all' ? 'Total' : filterStatus.replace('_', ' ')} Orders
      </Text>

      {orders.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
            No orders found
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
        </>
      )}

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContainer, { backgroundColor: theme.colors.background }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                Order #{selectedOrder?.orderId.slice(0, 8)}
              </Text>

              <View style={styles.modalSection}>
                <Text style={[styles.sectionLabel, { color: theme.colors.text }]}>
                  Amount: ₹{selectedOrder?.totalAmount.toFixed(2)}
                </Text>
                <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>
                  Date: {selectedOrder ? new Date(selectedOrder.orderDate * 1000).toLocaleString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true
                  }) : ''}
                </Text>
                {selectedOrder?.address && (
                  <>
                    <Text style={[styles.sectionLabel, { color: theme.colors.text, marginTop: 8 }]}>
                      Delivery Address:
                    </Text>
                    <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>
                      {selectedOrder.address.name}
                    </Text>
                    <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>
                      {selectedOrder.address.street}
                    </Text>
                    <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>
                      {selectedOrder.address.city}, {selectedOrder.address.state} - {selectedOrder.address.postalCode}
                    </Text>
                    <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>
                      📞 {selectedOrder.address.phone}
                    </Text>
                  </>
                )}
              </View>

              {permissions.canChangeOrderStatus && (
                <>
                  <Text style={[styles.label, { color: theme.colors.text }]}>Update Status:</Text>
                  <View style={styles.statusContainer}>
                    {statusOptions.map((status) => (
                      <TouchableOpacity
                        key={status}
                        style={[
                          styles.statusOption,
                          { 
                            backgroundColor: newStatus === status ? theme.colors.primary : theme.colors.card,
                            borderColor: theme.colors.border,
                          }
                        ]}
                        onPress={() => setNewStatus(status)}
                      >
                        <Text style={[
                          styles.statusText,
                          { color: newStatus === status ? '#FFFFFF' : theme.colors.text }
                        ]}>
                          {status.replace('_', ' ')}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </>
              )}

              {permissions.canAddRemarks && (
                <>
                  <Text style={[styles.label, { color: theme.colors.text }]}>Remarks:</Text>
                  <TextInput
                    style={[styles.textInput, { borderColor: theme.colors.border, color: theme.colors.text, backgroundColor: theme.colors.card }]}
                    multiline
                    numberOfLines={3}
                    value={remarks}
                    onChangeText={setRemarks}
                    placeholder="Add remarks..."
                    placeholderTextColor={theme.colors.textSecondary}
                  />
                </>
              )}

              <View style={styles.buttonContainer}>
                <TouchableOpacity
                  style={[styles.modalButton, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}
                  onPress={() => {
                    setModalVisible(false);
                    setRemarks('');
                  }}
                >
                  <Text style={[styles.modalButtonText, { color: theme.colors.text }]}>Cancel</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.modalButton, { backgroundColor: theme.colors.primary }]}
                  onPress={updateOrderStatus}
                  disabled={updating}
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

      {/* Assign Delivery Boy Modal */}
      <Modal visible={assignModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContainer, { backgroundColor: theme.colors.background }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
              Assign Delivery Boy
            </Text>
            
            <Text style={[styles.subtitle, { color: theme.colors.textSecondary, marginBottom: 16 }]}>
              Order #{selectedOrder?.orderId.slice(0, 8)}
            </Text>

            {loadingDeliveryBoys ? (
              <View style={styles.centered}>
                <ActivityIndicator size="large" color={theme.colors.primary} />
                <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
                  Loading delivery personnel...
                </Text>
              </View>
            ) : deliveryBoysData?.deliveryBoys.length === 0 ? (
              <View style={styles.centered}>
                <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
                  No active delivery personnel available
                </Text>
              </View>
            ) : (
              <ScrollView style={styles.deliveryBoyList} showsVerticalScrollIndicator={false}>
                {deliveryBoysData?.deliveryBoys.map((deliveryBoy) => (
                  <TouchableOpacity
                    key={deliveryBoy.phoneNumber}
                    style={[styles.deliveryBoyCard, { 
                      backgroundColor: theme.colors.card,
                      borderColor: theme.colors.border
                    }]}
                    onPress={() => handleDeliveryBoyPress(deliveryBoy)}
                    disabled={updating}
                  >
                    <View style={styles.deliveryBoyInfo}>
                      <Text style={[styles.deliveryBoyName, { color: theme.colors.text }]}>
                        {deliveryBoy.name}
                      </Text>
                      <Text style={[styles.deliveryBoyPhone, { color: theme.colors.textSecondary }]}>
                        📱 {deliveryBoy.phoneNumber}
                      </Text>
                      {deliveryBoy.email && (
                        <Text style={[styles.deliveryBoyPhone, { color: theme.colors.textSecondary }]}>
                          ✉️ {deliveryBoy.email}
                        </Text>
                      )}
                      {deliveryBoy.assignedOrders && deliveryBoy.assignedOrders.length > 0 && (
                        <Text style={[styles.deliveryBoyOrders, { color: theme.colors.primary }]}>
                          {deliveryBoy.assignedOrders.length} active orders
                        </Text>
                      )}
                    </View>
                    <Text style={[styles.assignArrow, { color: theme.colors.primary }]}>→</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}

            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}
                onPress={() => {
                  setAssignModalVisible(false);
                  setSelectedOrder(null);
                }}
                disabled={updating}
              >
                <Text style={[styles.modalButtonText, { color: theme.colors.text }]}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Staff Details Modal */}
      <Modal visible={editStaffModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContainer, { backgroundColor: theme.colors.background }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
              Confirm Assignment
            </Text>
            
            <Text style={[styles.subtitle, { color: theme.colors.textSecondary, marginBottom: 16 }]}>
              You can update staff details before assigning
            </Text>

            <View style={styles.formContainer}>
              <Text style={[styles.label, { color: theme.colors.text }]}>Name:</Text>
              <TextInput
                style={[styles.textInput, { 
                  borderColor: theme.colors.border, 
                  color: theme.colors.text, 
                  backgroundColor: theme.colors.card 
                }]}
                value={editName}
                onChangeText={setEditName}
                placeholder="Enter name"
                placeholderTextColor={theme.colors.textSecondary}
              />

              <Text style={[styles.label, { color: theme.colors.text, marginTop: 12 }]}>Email:</Text>
              <TextInput
                style={[styles.textInput, { 
                  borderColor: theme.colors.border, 
                  color: theme.colors.text, 
                  backgroundColor: theme.colors.card 
                }]}
                value={editEmail}
                onChangeText={setEditEmail}
                placeholder="Enter email"
                placeholderTextColor={theme.colors.textSecondary}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <Text style={[styles.label, { color: theme.colors.text, marginTop: 12 }]}>Phone:</Text>
              <Text style={[styles.readOnlyText, { 
                color: theme.colors.textSecondary,
                backgroundColor: theme.colors.card,
                borderColor: theme.colors.border
              }]}>
                {selectedDeliveryBoy?.phoneNumber}
              </Text>
            </View>

            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}
                onPress={() => {
                  setEditStaffModalVisible(false);
                  setSelectedDeliveryBoy(null);
                }}
                disabled={updating}
              >
                <Text style={[styles.modalButtonText, { color: theme.colors.text }]}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: theme.colors.primary }]}
                onPress={handleUpdateAndAssign}
                disabled={updating || !editName.trim()}
              >
                <Text style={[styles.modalButtonText, { color: '#FFFFFF' }]}>
                  {updating ? 'Assigning...' : 'Update & Assign'}
                </Text>
              </TouchableOpacity>
            </View>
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
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  filterSection: {
    marginBottom: 16,
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  filterScrollView: {
    flexGrow: 0,
  },
  filterContent: {
    paddingRight: 16,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 24,
    marginRight: 10,
    borderWidth: 1.5,
    minHeight: 38,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
    marginHorizontal: 4,
  },
  selectedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
    marginRight: 6,
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 6,
  },
  subtitle: {
    fontSize: 14,
    marginBottom: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 50,
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
  },
  message: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 50,
  },
  listContainer: {
    paddingBottom: 20,
  },
  orderCard: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  orderId: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  orderStatus: {
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  orderDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  orderAmount: {
    fontSize: 16,
    fontWeight: '600',
  },
  orderDate: {
    fontSize: 14,
  },
  assignedText: {
    fontSize: 12,
    marginBottom: 4,
  },
  addressText: {
    fontSize: 12,
    marginTop: 4,
    marginBottom: 4,
  },
  remarksText: {
    fontSize: 12,
    fontStyle: 'italic',
    marginBottom: 8,
  },
  assignButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 4,
    marginTop: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  retryButton: {
    marginTop: 20,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 16,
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
    marginBottom: 16,
    textAlign: 'center',
  },
  modalSection: {
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  sectionLabel: {
    fontSize: 14,
    marginBottom: 4,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 8,
  },
  formContainer: {
    width: '100%',
    marginBottom: 16,
  },
  readOnlyText: {
    fontSize: 14,
    padding: 12,
    borderWidth: 1,
    borderRadius: 8,
    marginBottom: 8,
  },
  statusContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  statusOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    margin: 4,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 16,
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
  deliveryBoyList: {
    maxHeight: 400,
    marginBottom: 16,
  },
  deliveryBoyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
  },
  deliveryBoyInfo: {
    flex: 1,
  },
  deliveryBoyName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  deliveryBoyPhone: {
    fontSize: 14,
    marginBottom: 2,
  },
  deliveryBoyOrders: {
    fontSize: 12,
    marginTop: 4,
    fontWeight: '500',
  },
  assignArrow: {
    fontSize: 24,
    fontWeight: 'bold',
    marginLeft: 12,
  },
});

export default OrderManagementScreen;
