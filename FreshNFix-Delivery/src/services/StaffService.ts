import axios from 'axios';
import { Staff } from '../types/user';

const API_BASE_URL = 'https://dix5cxhi5i.execute-api.ap-south-1.amazonaws.com/prod';

export interface CheckUserResponse {
  success: boolean;
  userExists: boolean;
  user?: {
    userId: string;
    phoneNumber: string;
    name: string;
    email: string;
    phoneNumberVerified: boolean;
    hasProfile?: boolean;
    profileImageUrl?: string;
  };
  message?: string;
}

export interface StaffResponse {
  success: boolean;
  staff?: Staff;
  message?: string;
}

export interface AllStaffResponse {
  success: boolean;
  staff?: Staff[];
  count?: number;
  message?: string;
}

export const StaffService = {
  /**
   * Check if a user exists in Cognito by phone number
   */
  checkUserInCognito: async (phoneNumber: string): Promise<CheckUserResponse> => {
    try {
      const response = await axios.post(`${API_BASE_URL}/staff/check-user`, {
        phoneNumber,
      });
      return response.data;
    } catch (error: any) {
      console.error('Error checking user in Cognito:', error);
      throw error.response?.data || error;
    }
  },

  /**
   * Add or update staff member
   */
  addOrUpdateStaff: async (staffData: {
    phoneNumber: string;
    userId: string;
    name: string;
    email?: string;
    role: 'admin' | 'inventory_manager' | 'delivery';
    isActive: boolean;
    createdBy?: string;
  }): Promise<{ success: boolean; message: string; isUpdate: boolean }> => {
    try {
      const response = await axios.post(`${API_BASE_URL}/staff`, staffData);
      return response.data;
    } catch (error: any) {
      console.error('Error adding/updating staff:', error);
      throw error.response?.data || error;
    }
  },

  /**
   * Get staff member by phone number
   */
  getStaffByPhone: async (phoneNumber: string): Promise<StaffResponse> => {
    try {
      const response = await axios.get(`${API_BASE_URL}/staff`, {
        params: { phoneNumber },
      });
      return response.data;
    } catch (error: any) {
      // If 404, user is not in staff table (this is OK - they're a customer)
      if (error.response?.status === 404) {
        return {
          success: false,
          message: 'Staff not found',
        };
      }
      console.error('Error getting staff by phone:', error);
      throw error.response?.data || error;
    }
  },

  /**
   * Get all staff members
   */
  getAllStaff: async (): Promise<AllStaffResponse> => {
    try {
      const response = await axios.get(`${API_BASE_URL}/staff/all`);
      return response.data;
    } catch (error: any) {
      console.error('Error getting all staff:', error);
      throw error.response?.data || error;
    }
  },
};
