import React from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import {
  selectCurrentCart,
  selectCartItems,
  selectCartTotals,
  setCheckoutStep,
} from '../../store/slices/cartSlice';
import { Layout, Column, Row, Card, Spacer } from '../Layout/Layout';
import { Heading2, BodyText, Caption, Typography } from '../Typography/Typography';
import AnimatedButton from '../Button/AnimatedButton';
import FastImage from 'react-native-fast-image';
import { CartItem } from '../../types/cart';
import { Address } from '../../types/user';

/**
 * OrderReview
 *
 * Component for the 'review' step of the checkout process.
 * Displays a summary of the cart, address, and totals.
 */
export const OrderReview: React.FC = () => {
  const dispatch = useAppDispatch();

  const cart = useAppSelector(selectCurrentCart);
  const items = useAppSelector(selectCartItems);
  const totals = useAppSelector(selectCartTotals);
  const deliveryAddress = cart?.deliveryAddress as Address | undefined;

  const handleConfirmAndPay = (): void => {
    // Move to the final payment step
    dispatch(setCheckoutStep('payment'));
  };

  return (
    <Layout style={styles.container}>
      <ScrollView>
        <Layout padding="lg">
          <Heading2 style={styles.heading}>Step 2: Review Your Order</Heading2>

          {/* Delivery Address Review */}
          <Card elevation="light" style={styles.card}>
            <Layout padding="md">
              <Typography variant="h6">Delivery To:</Typography>
              <Spacer size="xs" />
              {deliveryAddress ? (
                <>
                  {(deliveryAddress.label || deliveryAddress.name) && (
                    <BodyText weight="bold">
                      {deliveryAddress.label || deliveryAddress.name}
                    </BodyText>
                  )}
                  <BodyText>
                    {deliveryAddress.streetAddress || deliveryAddress.street || 'No street address'}
                    {deliveryAddress.apartment && `, ${deliveryAddress.apartment}`}
                  </BodyText>
                  <BodyText>
                    {deliveryAddress.city}
                    {deliveryAddress.state && `, ${deliveryAddress.state}`}
                    {deliveryAddress.postalCode && ` - ${deliveryAddress.postalCode}`}
                  </BodyText>
                  {(deliveryAddress.contactPhone || deliveryAddress.phone) && (
                    <BodyText color="textSecondary">
                      Phone: {deliveryAddress.contactPhone || deliveryAddress.phone}
                    </BodyText>
                  )}
                </>
              ) : (
                <BodyText color="error">No address selected.</BodyText>
              )}
            </Layout>
          </Card>

          {/* Items Review */}
          <Card elevation="light" style={styles.card}>
            <Layout padding="md">
              <Typography variant="h6" style={styles.sectionTitle}>
                Your Items
              </Typography>
              <Column gap="md">
                {items.map(item => (
                  <ItemSummary key={item.id} item={item} />
                ))}
              </Column>
            </Layout>
          </Card>

          {/* Totals Review */}
          {totals && (
            <Card elevation="light">
              <Layout padding="md">
                <Typography variant="h6" style={styles.sectionTitle}>
                  Price Details
                </Typography>
                <Column gap="sm">
                  <Row justify="space-between">
                    <BodyText>Subtotal</BodyText>
                    <BodyText>₹{totals.subtotal.toFixed(2)}</BodyText>
                  </Row>
                  {totals.couponDiscount > 0 && (
                    <Row justify="space-between">
                      <BodyText color="success">Coupon Discount</BodyText>
                      <BodyText color="success">-₹{totals.couponDiscount.toFixed(2)}</BodyText>
                    </Row>
                  )}
                  <Row justify="space-between">
                    <BodyText>Delivery Fee</BodyText>
                    <BodyText>
                      {totals.deliveryFee === 0 ? 'FREE' : `₹${totals.deliveryFee.toFixed(2)}`}
                    </BodyText>
                  </Row>
                  <Row justify="space-between">
                    <BodyText>Service Fee & Tax</BodyText>
                    <BodyText>₹{(totals.serviceFee + totals.taxAmount).toFixed(2)}</BodyText>
                  </Row>
                  <View style={styles.divider} />
                  <Row justify="space-between">
                    <Typography variant="h5">Total to Pay</Typography>
                    <Typography variant="h5" color="primary">
                      ₹{totals.totalAmount.toFixed(2)}
                    </Typography>
                  </Row>
                </Column>
              </Layout>
            </Card>
          )}
        </Layout>
      </ScrollView>

      {/* Button at the bottom */}
      <Layout padding="lg" style={styles.buttonContainer}>
        <AnimatedButton title="Proceed to Payment" onPress={handleConfirmAndPay} />
      </Layout>
    </Layout>
  );
};

// A small component to render item summaries
const ItemSummary: React.FC<{ item: CartItem }> = ({ item }) => {
  return (
    <Row gap="md" align="center">
      <FastImage
        source={{
          uri: item.product.images[0]?.url || 'https://via.placeholder.com/80x80',
        }}
        style={styles.itemImage}
      />
      <Column style={styles.itemDetails}>
        <BodyText numberOfLines={1}>{item.product.name}</BodyText>
        <Caption color="textSecondary">Qty: {item.quantity}</Caption>
      </Column>
      <BodyText>₹{item.totalItemPrice.toFixed(2)}</BodyText>
    </Row>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  heading: {
    marginBottom: 16,
  },
  card: {
    marginBottom: 12,
  },
  sectionTitle: {
    marginBottom: 8,
  },
  divider: {
    height: 1,
    backgroundColor: '#E0E0E0', // border color
    marginVertical: 8,
  },
  buttonContainer: {
    borderTopWidth: 1,
    borderColor: '#E0E0E0', // border color
    backgroundColor: '#FFFFFF', // background color
  },
  itemImage: {
    width: 40,
    height: 40,
    borderRadius: 4,
  },
  itemDetails: {
    flex: 1,
  },
});

export default OrderReview;
