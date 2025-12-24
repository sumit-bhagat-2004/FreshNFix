/**
 * Restaurant List Screen
 * Displays a list of all available restaurants.
 */
import React from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  Image,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useGetRestaurantsQuery } from '../../store/apiSlice'; // Adjust path if needed
import { Restaurant } from '../../types/product'; // Adjust path if needed
import { Layout, Card, Row, Column, SafeLayout } from '../../components/Layout/Layout'; // Adjust path if needed
import { Typography } from '../../components/Typography/Typography'; // Adjust path if needed
import { useTheme } from '../../contexts/ThemeContext'; // Adjust path if needed
import { FullScreenLoader } from '../../components/Loading/LoadingComponents';

const RestaurantListScreen: React.FC = () => {
  const { theme } = useTheme();
  const navigation = useNavigation();
  const { data: restaurants, isLoading, isError } = useGetRestaurantsQuery({});

  const handleRestaurantPress = (restaurant: Restaurant): void => {
    // We will build the RestaurantDetailsScreen in a future step
    console.log('Pressed restaurant:', restaurant.name);
  };

  if (isLoading) {
    return <FullScreenLoader message="Loading restaurants..." />;
  }

  if (isError) {
    return (
      <Layout style={styles.center}>
        <Typography variant="h4" color="error">
          Could not load restaurants.
        </Typography>
      </Layout>
    );
  }

  const renderRestaurantItem = ({ item }: { item: Restaurant }): React.JSX.Element => (
    <TouchableOpacity onPress={() => handleRestaurantPress(item)}>
      <Card style={styles.card}>
        <Row gap="md">
          <Image source={{ uri: item.logo }} style={styles.logo} />
          <Column style={styles.restaurantInfo} gap="xs">
            <Typography variant="h5">{item.name}</Typography>
            <Typography variant="body2" color="textSecondary" numberOfLines={1}>
              {item.description}
            </Typography>
            <Row justify="space-between">
              <Typography variant="caption">
                ⭐ {item.rating.toFixed(1)} ({item.reviewCount} reviews)
              </Typography>
              <Typography variant="caption">🚚 {item.estimatedDeliveryTime}</Typography>
            </Row>
          </Column>
        </Row>
      </Card>
    </TouchableOpacity>
  );

  return (
    <SafeLayout edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Typography variant="h3">←</Typography>
        </TouchableOpacity>
        <Typography variant="h4">All Restaurants</Typography>
        <View style={styles.headerSpacer} />
      </View>
      <FlatList
        data={restaurants}
        renderItem={renderRestaurantItem}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContainer}
      />
    </SafeLayout>
  );
};

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    flex: 1,
    backgroundColor: 'background',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  headerSpacer: {
    width: 20,
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  card: {
    marginBottom: 12,
  },
  logo: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  restaurantInfo: {
    flex: 1,
  },
});

export default RestaurantListScreen;
