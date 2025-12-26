import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, Modal, Button, TextInput, ActivityIndicator, RefreshControl } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { usePermissions } from '../../hooks/usePermissions';
import { Staff } from '../../types/user';
import { StaffService, CheckUserResponse } from '../../services/StaffService';
import { useSelector } from 'react-redux';
import { RootState } from '../../store/store';

const StaffManagementScreen: React.FC = () => {
  const { theme } = useTheme();
  const permissions = usePermissions();
  const currentUser = useSelector((state: RootState) => state.auth.user);
  
  const [staff, setStaff] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);
  
  // Add staff form state
  const [phoneNumber, setPhoneNumber] = useState('');
  const [checkingUser, setCheckingUser] = useState(false);
  const [cognitoUser, setCognitoUser] = useState<CheckUserResponse['user'] | null>(null);
  const [selectedRole, setSelectedRole] = useState<'admin' | 'inventory_manager' | 'delivery'>('delivery');
  const [isActive, setIsActive] = useState(true);
  
  // Edit staff form state
  const [newRole, setNewRole] = useState<'admin' | 'inventory_manager' | 'delivery'>('delivery');

  const roleOptions = ['admin', 'inventory_manager', 'delivery'];

  useEffect(() => {
    if (permissions.canViewStaff) {
      fetchAllStaff();
    }
  }, [permissions.canViewStaff]);

  const fetchAllStaff = async () => {
    setLoading(true);
    try {
      const response = await StaffService.getAllStaff();
      if (response.success && response.staff) {
        setStaff(response.staff as Staff[]);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to load staff members');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const response = await StaffService.getAllStaff();
      if (response.success && response.staff) {
        setStaff(response.staff as Staff[]);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to refresh staff members');
    } finally {
      setRefreshing(false);
    }
  };

  const handleCheckUser = async () => {
    if (!phoneNumber.trim()) {
      Alert.alert('Error', 'Please enter a phone number');
      return;
    }

    setCheckingUser(true);
    try {
      const response = await StaffService.checkUserInCognito(phoneNumber);
      
      if (response.success && response.userExists && response.user) {
        setCognitoUser(response.user);
        Alert.alert('User Found', `User ${response.user.name} found in Cognito`);
      } else {
        Alert.alert('Not Found', 'User not found in Cognito. User must register first.');
        setCognitoUser(null);
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to check user');
    } finally {
      setCheckingUser(false);
    }
  };

  const handleAddStaff = async () => {
    if (!cognitoUser) {
      Alert.alert('Error', 'Please check if user exists first');
      return;
    }

    setLoading(true);
    try {
      const response = await StaffService.addOrUpdateStaff({
        phoneNumber: cognitoUser.phoneNumber,
        userId: cognitoUser.userId,
        name: cognitoUser.name,
        email: cognitoUser.email,
        role: selectedRole,
        isActive,
        createdBy: currentUser?.id || 'admin',
      });

      if (response.success) {
        Alert.alert('Success', response.message);
        setAddModalVisible(false);
        resetAddForm();
        fetchAllStaff();
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to add staff member');
    } finally {
      setLoading(false);
    }
  };

  const resetAddForm = () => {
    setPhoneNumber('');
    setCognitoUser(null);
    setSelectedRole('delivery');
    setIsActive(true);
  };

  const updateRole = async () => {
    if (!permissions.canChangeRoles || !selectedStaff) {
      Alert.alert('Permission Denied', 'You do not have permission to change roles.');
      return;
    }

    setLoading(true);
    try {
      const response = await StaffService.addOrUpdateStaff({
        phoneNumber: selectedStaff.phoneNumber,
        userId: selectedStaff.userId,
        name: selectedStaff.name,
        email: selectedStaff.email,
        role: newRole,
        isActive: selectedStaff.isActive,
      });

      if (response.success) {
        Alert.alert('Success', 'Role updated successfully');
        setEditModalVisible(false);
        fetchAllStaff();
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to update role');
    } finally {
      setLoading(false);
    }
  };

  const toggleActiveStatus = async (staffMember: Staff) => {
    if (!permissions.canManageStaff) {
      Alert.alert('Permission Denied', 'You do not have permission to manage staff.');
      return;
    }

    setLoading(true);
    try {
      const response = await StaffService.addOrUpdateStaff({
        phoneNumber: staffMember.phoneNumber,
        userId: staffMember.userId,
        name: staffMember.name,
        email: staffMember.email,
        role: staffMember.role,
        isActive: !staffMember.isActive,
      });

      if (response.success) {
        Alert.alert('Success', 'Staff status updated successfully');
        fetchAllStaff();
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to update staff status');
    } finally {
      setLoading(false);
    }
  };

  const renderStaff = ({ item }: { item: Staff }) => (
    <View style={[styles.staffCard, { backgroundColor: theme.colors.card }]}>
      <Text style={[styles.staffName, { color: theme.colors.text }]}>{item.name}</Text>
      <Text style={[styles.staffRole, { color: theme.colors.primary }]}>
        {item.role.replace('_', ' ').toUpperCase()}
      </Text>
      <Text style={[styles.staffPhone, { color: theme.colors.textSecondary }]}>{item.phoneNumber}</Text>
      <Text style={[styles.staffStatus, { color: item.isActive ? '#008000' : '#FF0000' }]}>
        Status: {item.isActive ? 'Active' : 'Inactive'}
      </Text>

      <View style={styles.buttonContainer}>
        {permissions.canChangeRoles && (
          <TouchableOpacity
            style={[styles.button, { backgroundColor: theme.colors.primary }]}
            onPress={() => {
              setSelectedStaff(item);
              setNewRole(item.role);
              setEditModalVisible(true);
            }}
          >
            <Text style={styles.buttonText}>Change Role</Text>
          </TouchableOpacity>
        )}

        {permissions.canManageStaff && (
          <TouchableOpacity
            style={[styles.button, { backgroundColor: item.isActive ? '#FF0000' : '#008000' }]}
            onPress={() => toggleActiveStatus(item)}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              {item.isActive ? 'Deactivate' : 'Activate'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  if (!permissions.canViewStaff) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Text style={[styles.message, { color: theme.colors.text }]}>
          You do not have permission to view staff.
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Text style={[styles.title, { color: theme.colors.text }]}>Staff Management</Text>
      
      {permissions.canManageStaff && (
        <TouchableOpacity
          style={[styles.addButton, { backgroundColor: theme.colors.primary }]}
          onPress={() => setAddModalVisible(true)}
        >
          <Text style={styles.addButtonText}>+ Add Staff Member</Text>
        </TouchableOpacity>
      )}

      {loading && !addModalVisible && !editModalVisible ? (
        <ActivityIndicator size="large" color={theme.colors.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={staff}
          renderItem={renderStaff}
          keyExtractor={(item) => item.phoneNumber}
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
      )}

      {/* Add Staff Modal */}
      <Modal visible={addModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContainer, { backgroundColor: theme.colors.background }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
              Add Staff Member
            </Text>

            <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Phone Number:</Text>
            <TextInput
              style={[styles.input, { borderColor: theme.colors.border, color: theme.colors.text }]}
              placeholder="+1234567890"
              placeholderTextColor={theme.colors.textSecondary}
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              keyboardType="phone-pad"
            />

            <TouchableOpacity
              style={[styles.checkButton, { backgroundColor: theme.colors.primary }]}
              onPress={handleCheckUser}
              disabled={checkingUser}
            >
              {checkingUser ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text style={styles.buttonText}>Check User</Text>
              )}
            </TouchableOpacity>

            {cognitoUser && (
              <>
                <View style={styles.userInfo}>
                  <Text style={[styles.userInfoText, { color: theme.colors.text }]}>
                    Name: {cognitoUser.name}
                  </Text>
                  <Text style={[styles.userInfoText, { color: theme.colors.text }]}>
                    Email: {cognitoUser.email || 'N/A'}
                  </Text>
                  <Text style={[styles.userInfoText, { color: theme.colors.text }]}>
                    Verified: {cognitoUser.phoneNumberVerified ? 'Yes' : 'No'}
                  </Text>
                </View>

                <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Select Role:</Text>
                <View style={styles.roleContainer}>
                  {roleOptions.map((role) => (
                    <TouchableOpacity
                      key={role}
                      style={[
                        styles.roleOption,
                        { backgroundColor: selectedRole === role ? theme.colors.primary : theme.colors.card }
                      ]}
                      onPress={() => setSelectedRole(role as any)}
                    >
                      <Text style={[styles.roleText, { color: selectedRole === role ? 'white' : theme.colors.text }]}>
                        {role.replace('_', ' ').toUpperCase()}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.activeContainer}>
                  <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Active Status:</Text>
                  <TouchableOpacity
                    style={[styles.activeButton, { backgroundColor: isActive ? '#008000' : '#FF0000' }]}
                    onPress={() => setIsActive(!isActive)}
                  >
                    <Text style={styles.buttonText}>{isActive ? 'Active' : 'Inactive'}</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            <View style={styles.modalButtonContainer}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: theme.colors.border }]}
                onPress={() => {
                  setAddModalVisible(false);
                  resetAddForm();
                }}
              >
                <Text style={[styles.modalButtonText, { color: theme.colors.text }]}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: theme.colors.primary, opacity: cognitoUser ? 1 : 0.5 }]}
                onPress={handleAddStaff}
                disabled={!cognitoUser || loading}
              >
                {loading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={styles.buttonText}>Add Staff</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Role Modal */}
      <Modal visible={editModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContainer, { backgroundColor: theme.colors.background }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
              Change Role for {selectedStaff?.name}
            </Text>

            <Text style={[styles.label, { color: theme.colors.textSecondary }]}>New Role:</Text>
            <View style={styles.roleContainer}>
              {roleOptions.map((role) => (
                <TouchableOpacity
                  key={role}
                  style={[
                    styles.roleOption,
                    { backgroundColor: newRole === role ? theme.colors.primary : theme.colors.card }
                  ]}
                  onPress={() => setNewRole(role as any)}
                >
                  <Text style={[styles.roleText, { color: newRole === role ? 'white' : theme.colors.text }]}>
                    {role.replace('_', ' ').toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalButtonContainer}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: theme.colors.border }]}
                onPress={() => setEditModalVisible(false)}
              >
                <Text style={[styles.modalButtonText, { color: theme.colors.text }]}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: theme.colors.primary }]}
                onPress={updateRole}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={styles.buttonText}>Update</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  message: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 50,
  },
  addButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 16,
  },
  addButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  loader: {
    marginTop: 50,
  },
  listContainer: {
    paddingBottom: 20,
  },
  staffCard: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
  },
  staffName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  staffRole: {
    fontSize: 16,
    marginBottom: 4,
  },
  staffPhone: {
    fontSize: 14,
    marginBottom: 4,
  },
  staffStatus: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  button: {
    padding: 8,
    borderRadius: 4,
    flex: 1,
    marginHorizontal: 4,
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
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
    padding: 20,
    borderRadius: 12,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  label: {
    fontSize: 16,
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 12,
  },
  checkButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 16,
  },
  userInfo: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    padding: 12,
    borderRadius: 8,
    marginVertical: 12,
  },
  userInfoText: {
    fontSize: 14,
    marginBottom: 4,
  },
  roleContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  roleOption: {
    padding: 10,
    borderRadius: 6,
    margin: 4,
  },
  roleText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  activeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 12,
  },
  activeButton: {
    padding: 10,
    borderRadius: 6,
    minWidth: 100,
    alignItems: 'center',
  },
  modalButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 20,
  },
  modalButton: {
    padding: 12,
    borderRadius: 8,
    flex: 1,
    marginHorizontal: 8,
    alignItems: 'center',
  },
  modalButtonText: {
    fontWeight: 'bold',
  },
});

export default StaffManagementScreen;