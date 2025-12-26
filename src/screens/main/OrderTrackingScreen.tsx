import React from 'react';
import { ScrollView, StyleSheet, View, Alert, TouchableOpacity } from 'react-native';
import { useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import MapView, { Marker } from 'react-native-maps';
import communications from 'react-native-communications';

// Declare module for react-native-communications
declare module 'react-native-communications' {
  export function phonecall(phoneNumber: string, prompt?: boolean): void;
}

import { useGetOrderStatusQuery } from '../../store/apiSlice';
import { OrderStatusEvent } from '../../types';
import { RootStackParamList } from '../../types/navigation';
import { useTheme } from '../../contexts/ThemeContext';
import { Column, Row, Card, SafeLayout } from '../../components/Layout/Layout';
import { Heading3, Heading2, Heading1, BodyText, Caption } from '../../components/Typography/Typography';
import { Spinner } from '../../components/Loading/LoadingComponents';
import AnimatedButton from '../../components/Button/AnimatedButton';
import Icon from 'react-native-vector-icons/Ionicons';

// --- TrackingStep component ---
const TrackingStep: React.FC<{ event: OrderStatusEvent; isLast: boolean }> = ({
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
    <Row style={styles.statusRow}>
      <Column style={styles.timelineCol}>
        <View style={[styles.dot, { backgroundColor: statusColor }]} />
        {!isLast && <View style={[styles.line, { backgroundColor: theme.colors.border }]} />}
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

// --- Main Order Tracking Screen ---
export const OrderTrackingScreen = (): JSX.Element => {
  const route = useRoute<RouteProp<RootStackParamList, 'OrderTracking'>>();
  const { orderId, userId } = route.params;
  const { theme } = useTheme();

  const { data, isLoading, isError } = useGetOrderStatusQuery(
    { userId, orderId },
    {
      pollingInterval: 8000,
    }
  );

  // Debug logging
  React.useEffect(() => {
    if (data) {
      console.log('📍 OrderTrackingScreen - Order data:', JSON.stringify({
        orderId: data.orderId,
        orderStatus: data.orderStatus,
        hasDriverLocation: !!data.driverLocation,
        driverLocation: data.driverLocation,
        hasDeliveryLocation: !!data.deliveryLocation,
        deliveryLocation: data.deliveryLocation,
        hasAddress: !!data.address,
        addressCoords: data.address ? { lat: data.address.latitude, lng: data.address.longitude } : null,
      }, null, 2));
    }
  }, [data]);

  // --- 4. CREATE FUNCTION TO HANDLE CALLING ---
  const handleCallDriver = (): void => {
    if (data?.assignedDriver?.phone) {
      // Use the communications library to open the dialer
      communications.phonecall(data.assignedDriver.phone, true);
    } else {
      Alert.alert('Error', "Driver's phone number is not available.");
    }
  };

  const renderContent = (): React.JSX.Element => {
    if (isLoading && !data) {
      return (
        <View style={styles.loadingContainer}>
          <Spinner />
        </View>
      );
    }

    if (isError || !data) {
      return (
        <View style={styles.loadingContainer}>
          <BodyText>Could not load order status.</BodyText>
        </View>
      );
    }

    const { driverLocation, address, statusHistory, assignedDriver } = data;

    // This assumes address.latitude/longitude exists.
    // Adjust if your structure is different (e.g., address.coords.latitude)
    const deliveryLocation = address.latitude
      ? {
          latitude: address.latitude,
          longitude: address.longitude,
        }
      : null;

    const reversedHistory = [...statusHistory].reverse();

    return (
      <Column>
        {/* --- (Map Card remains the same) --- */}
        <Card style={styles.card}>
          <Heading3 style={styles.cardTitle}>Live Tracking</Heading3>
          <View style={styles.mapContainer}>
            {driverLocation ? (
              <MapView
                style={styles.map}
                initialRegion={{
                  ...driverLocation,
                  latitudeDelta: 0.02,
                  longitudeDelta: 0.02,
                }}
                showsUserLocation={false}
                showsMyLocationButton={false}
              >
                <Marker coordinate={driverLocation} title="Driver" />
                {deliveryLocation && (
                  <Marker
                    coordinate={deliveryLocation}
                    title="Your Address"
                    pinColor={theme.colors.primary}
                  />
                )}
              </MapView>
            ) : (
              <View style={[styles.map, styles.mapPlaceholder]}>
                <BodyText style={{ textAlign: 'center', color: theme.colors.textSecondary }}>
                  Map not available
                </BodyText>
              </View>
            )}
          </View>
        </Card>

        {/* --- Driver Details Card --- */}
        {assignedDriver && (
          <Card style={[styles.card, { backgroundColor: theme.colors.surface, ...theme.shadows.medium }]}>
            <Row style={styles.driverHeader}>
              <Icon name="person-circle" size={50} color={theme.colors.primary} />
              <Column style={styles.driverInfo}>
                <Heading3 style={styles.driverName}>{assignedDriver.name}</Heading3>
                <Row style={styles.driverRating}>
                  <Icon name="star" size={14} color="#FFB800" />
                  <Caption style={[styles.ratingText, { color: theme.colors.textSecondary }]}>
                    {assignedDriver.rating} Rating
                  </Caption>
                </Row>
                <Caption style={[styles.vehicleText, { color: theme.colors.textSecondary }]}>
                  {assignedDriver.vehicle.type} • {assignedDriver.vehicle.licensePlate}
                </Caption>
              </Column>
            </Row>
            <AnimatedButton
              title="Call Driver"
              onPress={handleCallDriver}
              style={styles.callButton}
            />
          </Card>
        )}

        {/* --- (Status Timeline Card remains the same) --- */}
        <Card style={styles.card}>
          <Heading3 style={styles.cardTitle}>Tracking Details</Heading3>
          <BodyText style={styles.currentStatus}>
            Current Status:
            <BodyText
              style={{
                fontWeight: 'bold',
                color: theme.colors.primary,
                textTransform: 'capitalize',
              }}
            >
              {' '}
              {data.orderStatus}
            </BodyText>
          </BodyText>

          {reversedHistory.map((event, index) => (
            <TrackingStep
              key={event.timestamp}
              event={event}
              isLast={index === reversedHistory.length - 1}
            />
          ))}
        </Card>
      </Column>
    );
  };

  return (
    <SafeLayout edges={['top', 'left', 'right']} style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <Column style={styles.column}>{renderContent()}</Column>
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
  column: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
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
  mapContainer: {
    height: 280,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#eee',
    marginBottom: 12,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  mapPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  currentStatus: {
    fontSize: 16,
    marginBottom: 24,
    fontWeight: '600',
  },
  statusRow: {
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  timelineCol: {
    alignItems: 'center',
    marginRight: 16,
    paddingTop: 2,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    zIndex: 1,
  },
  line: {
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
  // Driver Card Styles
  driverHeader: {
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  driverInfo: {
    flex: 1,
  },
  driverName: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  driverRating: {
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  ratingText: {
    fontSize: 13,
    fontWeight: '600',
  },
  vehicleText: {
    fontSize: 13,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  callButton: {
    backgroundColor: '#10B981',
    paddingVertical: 14,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 60,
  },
});

export default OrderTrackingScreen;
