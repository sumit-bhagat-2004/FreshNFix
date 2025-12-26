import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Text,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../types/navigation';
import Icon from 'react-native-vector-icons/Ionicons';
import { useSelector } from 'react-redux';
import { RootState } from '../../store/store';
import { useCreateSupportTicketMutation } from '../../store/apiSlice';
import { useTheme } from '../../contexts/ThemeContext';
import { SafeLayout, Card, Column } from '../../components/Layout/Layout';
import { Heading1, Heading2, Heading3, BodyText } from '../../components/Typography/Typography';
import AnimatedButton from '../../components/Button/AnimatedButton';
import { Spinner } from '../../components/Loading/LoadingComponents';

interface FAQItem {
  question: string;
  answer: string;
}

const faqs: FAQItem[] = [
  {
    question: 'How do I place an order?',
    answer: 'Browse products, add them to your cart, and proceed to checkout. Select your delivery address and payment method to complete your order.',
  },
  {
    question: 'What payment methods are accepted?',
    answer: 'We accept credit/debit cards, UPI, net banking, and Cash on Delivery (COD) for eligible orders.',
  },
  {
    question: 'How can I track my order?',
    answer: 'Go to Order History, select your order, and tap "Track Order" to see real-time delivery updates.',
  },
  {
    question: 'What is the return/refund policy?',
    answer: 'You can cancel orders before they are dispatched. For returns after delivery, contact support within 24 hours with your order details.',
  },
  {
    question: 'How do I update my delivery address?',
    answer: 'Go to Profile → Address Book → Manage. You can add, edit, or delete addresses from there.',
  },
  {
    question: 'How do I save payment methods?',
    answer: 'During checkout, select "Save this card for future purchases". Saved cards will appear in Profile → Payment Methods.',
  },
  {
    question: 'What if I received a damaged product?',
    answer: 'Please contact support immediately with photos of the damaged item and your order ID. We will arrange a replacement or refund.',
  },
  {
    question: 'How do I use my referral code?',
    answer: 'Share your referral code from Profile → Referral Program. When friends sign up with your code, both of you get rewards!',
  },
  {
    question: 'Can I change my order after placing it?',
    answer: 'You can cancel an order before it is dispatched. Unfortunately, we cannot modify orders once placed.',
  },
  {
    question: 'How do I contact customer support?',
    answer: 'Fill out the support ticket form below with your order details, and our team will respond within 24 hours.',
  },
];

export const HelpSupportScreen: React.FC = () => {
  const { theme } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const userId = useSelector((state: RootState) => state.auth.user?.id);

  const [expandedFAQ, setExpandedFAQ] = useState<number | null>(null);
  const [showTicketForm, setShowTicketForm] = useState(false);

  // Support ticket form state
  const [orderId, setOrderId] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');

  const [createSupportTicket, { isLoading: isSubmitting }] = useCreateSupportTicketMutation();

  const handleSubmitTicket = async () => {
    if (!userId) {
      Alert.alert('Error', 'User ID not found. Please log in again.');
      return;
    }

    if (!orderId.trim()) {
      Alert.alert('Required Field', 'Please enter your Order ID.');
      return;
    }

    if (!subject.trim()) {
      Alert.alert('Required Field', 'Please enter a subject for your issue.');
      return;
    }

    if (!description.trim()) {
      Alert.alert('Required Field', 'Please describe your issue in detail.');
      return;
    }

    try {
      await createSupportTicket({
        userId,
        orderId: orderId.trim(),
        subject: subject.trim(),
        description: description.trim(),
      }).unwrap();

      Alert.alert(
        'Ticket Submitted',
        'Your support ticket has been submitted successfully. Our team will contact you within 24 hours.',
        [
          {
            text: 'OK',
            onPress: () => {
              // Reset form
              setOrderId('');
              setSubject('');
              setDescription('');
              setShowTicketForm(false);
            },
          },
        ]
      );
    } catch (err: any) {
      console.error('Support ticket error:', err);
      Alert.alert(
        'Error',
        err?.data?.error || err?.message || 'Could not submit support ticket. Please try again.'
      );
    }
  };

  const toggleFAQ = (index: number) => {
    setExpandedFAQ(expandedFAQ === index ? null : index);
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
        <Text style={styles.headerTitle}>Help & Support</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Column>
          {/* My Tickets Button */}
          <TouchableOpacity
            style={[styles.myTicketsButton, { backgroundColor: theme.colors.primary }]}
            onPress={() => navigation.navigate('SupportTickets')}
            activeOpacity={0.8}
          >
            <View style={styles.myTicketsLeft}>
              <Icon name="chatbubbles" size={24} color="#fff" />
              <View>
                <Text style={styles.myTicketsTitle}>My Support Tickets</Text>
                <Text style={styles.myTicketsSubtitle}>View your submitted tickets</Text>
              </View>
            </View>
            <Icon name="chevron-forward" size={24} color="#fff" />
          </TouchableOpacity>

          {/* FAQ Section */}
          <Card style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Icon name="help-circle" size={28} color={theme.colors.primary} />
              <Heading2 style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Frequently Asked Questions
              </Heading2>
            </View>

            {faqs.map((faq, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.faqItem,
                  { borderBottomColor: theme.colors.border || '#e0e0e0' },
                ]}
                onPress={() => toggleFAQ(index)}
                activeOpacity={0.7}
              >
                <View style={styles.faqQuestion}>
                  <Icon
                    name={expandedFAQ === index ? 'remove-circle' : 'add-circle'}
                    size={22}
                    color={theme.colors.primary}
                    style={styles.faqIcon}
                  />
                  <Text style={[styles.faqQuestionText, { color: theme.colors.text }]}>
                    {faq.question}
                  </Text>
                </View>
                {expandedFAQ === index && (
                  <Text style={[styles.faqAnswer, { color: theme.colors.textSecondary }]}>
                    {faq.answer}
                  </Text>
                )}
              </TouchableOpacity>
            ))}
          </Card>

          {/* Contact Support Section */}
          <Card style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Icon name="chatbubbles" size={28} color={theme.colors.primary} />
              <Heading2 style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Contact Support
              </Heading2>
            </View>

            <BodyText style={[styles.description, { color: theme.colors.textSecondary }]}>
              Can't find what you're looking for? Submit a support ticket and our team will get back to
              you within 24 hours.
            </BodyText>

            {!showTicketForm ? (
              <AnimatedButton
                title="Create Support Ticket"
                onPress={() => setShowTicketForm(true)}
                style={[styles.submitButton, { backgroundColor: theme.colors.primary }]}
                textStyle={styles.submitButtonText}
              />
            ) : (
              <View style={styles.ticketForm}>
                <View style={styles.inputContainer}>
                  <Text style={[styles.label, { color: theme.colors.text }]}>Order ID *</Text>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        backgroundColor: theme.colors.surface,
                        color: theme.colors.text,
                        borderColor: theme.colors.border || '#ddd',
                      },
                    ]}
                    placeholder="Enter your order ID"
                    placeholderTextColor={theme.colors.textSecondary}
                    value={orderId}
                    onChangeText={setOrderId}
                    editable={!isSubmitting}
                  />
                </View>

                <View style={styles.inputContainer}>
                  <Text style={[styles.label, { color: theme.colors.text }]}>Subject *</Text>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        backgroundColor: theme.colors.surface,
                        color: theme.colors.text,
                        borderColor: theme.colors.border || '#ddd',
                      },
                    ]}
                    placeholder="Brief summary of your issue"
                    placeholderTextColor={theme.colors.textSecondary}
                    value={subject}
                    onChangeText={setSubject}
                    editable={!isSubmitting}
                  />
                </View>

                <View style={styles.inputContainer}>
                  <Text style={[styles.label, { color: theme.colors.text }]}>Description *</Text>
                  <TextInput
                    style={[
                      styles.input,
                      styles.textArea,
                      {
                        backgroundColor: theme.colors.surface,
                        color: theme.colors.text,
                        borderColor: theme.colors.border || '#ddd',
                      },
                    ]}
                    placeholder="Please describe your issue in detail..."
                    placeholderTextColor={theme.colors.textSecondary}
                    value={description}
                    onChangeText={setDescription}
                    multiline
                    numberOfLines={6}
                    textAlignVertical="top"
                    editable={!isSubmitting}
                  />
                </View>

                <View style={styles.buttonRow}>
                  <AnimatedButton
                    title="Cancel"
                    onPress={() => {
                      setShowTicketForm(false);
                      setOrderId('');
                      setSubject('');
                      setDescription('');
                    }}
                    style={[styles.cancelButton, { backgroundColor: theme.colors.textSecondary }]}
                    textStyle={styles.cancelButtonText}
                    disabled={isSubmitting}
                  />
                  <AnimatedButton
                    title={isSubmitting ? 'Submitting...' : 'Submit Ticket'}
                    onPress={handleSubmitTicket}
                    style={[styles.submitButton, { backgroundColor: theme.colors.primary }]}
                    textStyle={styles.submitButtonText}
                    loading={isSubmitting}
                    disabled={isSubmitting}
                  />
                </View>
              </View>
            )}
          </Card>

          {/* Quick Contact Info */}
          <Card style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Icon name="information-circle" size={28} color={theme.colors.primary} />
              <Heading2 style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Other Ways to Reach Us
              </Heading2>
            </View>

            <View style={styles.contactItem}>
              <Icon name="mail" size={20} color={theme.colors.primary} />
              <BodyText style={[styles.contactText, { color: theme.colors.text }]}>
                support@freshnfix.com
              </BodyText>
            </View>

            <View style={styles.contactItem}>
              <Icon name="call" size={20} color={theme.colors.primary} />
              <BodyText style={[styles.contactText, { color: theme.colors.text }]}>
                1800-123-4567 (Toll Free)
              </BodyText>
            </View>

            <View style={styles.contactItem}>
              <Icon name="time" size={20} color={theme.colors.primary} />
              <BodyText style={[styles.contactText, { color: theme.colors.text }]}>
                Mon-Sat: 9 AM - 9 PM IST
              </BodyText>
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
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  myTicketsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
  },
  myTicketsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  myTicketsTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 2,
  },
  myTicketsSubtitle: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '500',
  },
  sectionCard: {
    marginBottom: 16,
    padding: 20,
    borderRadius: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginLeft: 12,
    flex: 1,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 20,
  },
  faqItem: {
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  faqQuestion: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  faqIcon: {
    marginRight: 12,
  },
  faqQuestionText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
  },
  faqAnswer: {
    marginTop: 12,
    marginLeft: 34,
    fontSize: 14,
    lineHeight: 20,
  },
  ticketForm: {
    marginTop: 8,
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
  },
  textArea: {
    minHeight: 120,
    paddingTop: 14,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
  },
  submitButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
  },
  submitButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  contactText: {
    fontSize: 15,
    marginLeft: 12,
    fontWeight: '500',
  },
});

export default HelpSupportScreen;
