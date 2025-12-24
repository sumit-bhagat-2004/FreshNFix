import React from 'react';
import { StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Card, Row, Column } from '../Layout/Layout';
import { BodyText, Heading3 } from '../Typography/Typography';
import { useTheme } from '../../contexts/ThemeContext';
import { Order } from '../../types/order';
import { RootStackParamList } from '../../types/navigation';

type Props = {
  order: Order;
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'OrderDetails'>;

export const OrderHistoryItem: React.FC<Props> = ({ order }) => {
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();

  const openDetails = (): void => {
    console.log('OrderHistoryItem: Opening order details', {
      orderId: order.orderId,
      status: order.orderStatus,
      totalAmount: order.totalAmount,
    });
    navigation.navigate('OrderDetails', { order });
  };

  const orderDate = new Date(order.orderDate * 1000).toLocaleDateString();

  console.log('OrderHistoryItem: Rendering item', {
    orderId: order.orderId,
    status: order.orderStatus,
    totalAmount: order.totalAmount,
    orderDate,
  });

  return (
    <Card style={styles.card} onPress={openDetails}>
      <Row style={styles.row}>
        <Column>
          <Heading3>Order #{order.orderId.substring(0, 8)}...</Heading3>
          <BodyText style={{ color: theme.colors.textSecondary }}>
            {orderDate} - Status: {order.orderStatus}
          </BodyText>
        </Column>
        <Column style={styles.amountColumn}>
          <Heading3>₹{(order.totalAmount || 0).toFixed(2)}</Heading3>
        </Column>
      </Row>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    marginVertical: 8,
    marginHorizontal: 16,
  },
  row: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  amountColumn: {
    alignItems: 'flex-end',
  },
});

export default OrderHistoryItem;
