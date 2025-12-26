import React from 'react';
import {
  StyleSheet,
  View,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Text,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import { useSelector } from 'react-redux';
import { RootState } from '../../store/store';
import { useGetSupportTicketsQuery, SupportTicket } from '../../store/apiSlice';
import { useTheme } from '../../contexts/ThemeContext';
import { SafeLayout, Card } from '../../components/Layout/Layout';
import { Heading2, BodyText } from '../../components/Typography/Typography';
import { Spinner } from '../../components/Loading/LoadingComponents';

const getStatusColor = (status: string) => {
  switch (status) {
    case 'open':
      return '#FF9800';
    case 'in-progress':
      return '#2196F3';
    case 'resolved':
      return '#4CAF50';
    case 'closed':
      return '#9E9E9E';
    default:
      return '#757575';
  }
};

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'open':
      return 'alert-circle';
    case 'in-progress':
      return 'time';
    case 'resolved':
      return 'checkmark-circle';
    case 'closed':
      return 'close-circle';
    default:
      return 'help-circle';
  }
};

const formatDate = (timestamp: number): string => {
  const date = new Date(timestamp * 1000);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 60) {
    return `${diffMins} min${diffMins !== 1 ? 's' : ''} ago`;
  } else if (diffHours < 24) {
    return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
  } else if (diffDays < 7) {
    return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
  } else {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    });
  }
};

const TicketCard: React.FC<{ ticket: SupportTicket; theme: any }> = ({ ticket, theme }) => {
  const statusColor = getStatusColor(ticket.status);
  const statusIcon = getStatusIcon(ticket.status);

  return (
    <Card style={styles.ticketCard}>
      <View style={styles.ticketHeader}>
        <View style={styles.ticketLeft}>
          <View style={[styles.statusBadge, { backgroundColor: statusColor + '20' }]}>
            <Icon name={statusIcon} size={16} color={statusColor} />
            <Text style={[styles.statusText, { color: statusColor }]}>
              {ticket.status.charAt(0).toUpperCase() + ticket.status.slice(1).replace('-', ' ')}
            </Text>
          </View>
        </View>
        <Text style={[styles.ticketDate, { color: theme.colors.textSecondary }]}>
          {formatDate(ticket.createdAt)}
        </Text>
      </View>

      <View style={styles.ticketBody}>
        <Text style={[styles.ticketSubject, { color: theme.colors.text }]} numberOfLines={2}>
          {ticket.subject}
        </Text>
        <Text style={[styles.ticketDescription, { color: theme.colors.textSecondary }]} numberOfLines={3}>
          {ticket.description}
        </Text>
      </View>

      <View style={styles.ticketFooter}>
        <View style={styles.orderIdContainer}>
          <Icon name="receipt-outline" size={14} color={theme.colors.textSecondary} />
          <Text style={[styles.orderId, { color: theme.colors.textSecondary }]}>
            Order #{ticket.orderId}
          </Text>
        </View>
        <Text style={[styles.ticketId, { color: theme.colors.textSecondary }]}>
          #{ticket.ticketId.slice(0, 8)}
        </Text>
      </View>
    </Card>
  );
};

export const SupportTicketsScreen: React.FC = () => {
  const { theme } = useTheme();
  const navigation = useNavigation();
  const userId = useSelector((state: RootState) => state.auth.user?.id);

  const {
    data: ticketsData,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useGetSupportTicketsQuery(
    { userId: userId! },
    {
      skip: !userId,
      refetchOnMountOrArgChange: true,
    }
  );

  const tickets = ticketsData?.tickets || [];

  const renderContent = () => {
    if (isLoading) {
      return (
        <View style={styles.centerContent}>
          <Spinner />
          <BodyText style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
            Loading your tickets...
          </BodyText>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.centerContent}>
          <Icon name="alert-circle" size={64} color={theme.colors.error} />
          <Heading2 style={[styles.emptyTitle, { color: theme.colors.text }]}>
            Failed to Load Tickets
          </Heading2>
          <BodyText style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
            Could not fetch your support tickets. Please try again.
          </BodyText>
          <TouchableOpacity
            style={[styles.retryButton, { backgroundColor: theme.colors.primary }]}
            onPress={() => refetch()}
          >
            <Icon name="refresh" size={20} color="#fff" />
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (tickets.length === 0) {
      return (
        <View style={styles.centerContent}>
          <Icon name="chatbubbles-outline" size={64} color={theme.colors.textSecondary} />
          <Heading2 style={[styles.emptyTitle, { color: theme.colors.text }]}>
            No Support Tickets
          </Heading2>
          <BodyText style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
            You haven't created any support tickets yet.{'\n'}
            Need help? Create a ticket from the Help & Support page.
          </BodyText>
          <TouchableOpacity
            style={[styles.createButton, { backgroundColor: theme.colors.primary }]}
            onPress={() => navigation.goBack()}
          >
            <Icon name="add-circle" size={20} color="#fff" />
            <Text style={styles.createButtonText}>Create Ticket</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={styles.ticketsList}>
        <View style={styles.ticketsHeader}>
          <BodyText style={[styles.ticketsCount, { color: theme.colors.text }]}>
            {tickets.length} Ticket{tickets.length !== 1 ? 's' : ''}
          </BodyText>
        </View>
        {tickets.map((ticket) => (
          <TicketCard key={ticket.ticketId} ticket={ticket} theme={theme} />
        ))}
      </View>
    );
  };

  return (
    <SafeLayout
      edges={['top', 'left', 'right']}
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <View style={[styles.header, { backgroundColor: theme.colors.primary }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Icon name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Support Tickets</Text>
        <TouchableOpacity
          onPress={() => refetch()}
          style={styles.refreshButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          disabled={isFetching}
        >
          <Icon
            name="refresh"
            size={24}
            color="#fff"
            style={isFetching ? styles.spinning : undefined}
          />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isFetching && !isLoading}
            onRefresh={refetch}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
      >
        {renderContent()}
      </ScrollView>
    </SafeLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    flex: 1,
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    minHeight: 400,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 15,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginTop: 24,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 24,
    gap: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 24,
    gap: 8,
  },
  createButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  ticketsList: {
    flex: 1,
  },
  ticketsHeader: {
    marginBottom: 16,
  },
  ticketsCount: {
    fontSize: 16,
    fontWeight: '600',
  },
  ticketCard: {
    marginBottom: 12,
    padding: 16,
    borderRadius: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  ticketHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  ticketLeft: {
    flex: 1,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 12,
    gap: 6,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
  },
  ticketDate: {
    fontSize: 13,
    fontWeight: '500',
  },
  ticketBody: {
    marginBottom: 12,
  },
  ticketSubject: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
    lineHeight: 22,
  },
  ticketDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  ticketFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  orderIdContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  orderId: {
    fontSize: 13,
    fontWeight: '500',
  },
  ticketId: {
    fontSize: 12,
    fontWeight: '500',
  },
  spinning: {
    // Animation would be added via Animated API if needed
  },
});

export default SupportTicketsScreen;
