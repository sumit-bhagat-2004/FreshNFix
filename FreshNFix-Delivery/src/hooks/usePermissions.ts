import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '../store/store';

export type UserRole = 'admin' | 'inventory_manager' | 'delivery' | 'customer';

export interface Permissions {
  canChangePrice: boolean;
  canChangeStock: boolean;
  canViewOrders: boolean;
  canFilterOrders: boolean;
  canAssignOrders: boolean;
  canChangeOrderStatus: boolean;
  canAddRemarks: boolean;
  canChangeRoles: boolean;
  canViewStaff: boolean;
  canManageStaff: boolean;
}

export const usePermissions = (): Permissions => {
  const userRole = useSelector((state: RootState) => state.auth.user?.role) || 'customer';

  return useMemo(() => {
    switch (userRole) {
      case 'admin':
        return {
          canChangePrice: true,
          canChangeStock: true,
          canViewOrders: true,
          canFilterOrders: true,
          canAssignOrders: true,
          canChangeOrderStatus: true,
          canAddRemarks: true,
          canChangeRoles: true,
          canViewStaff: true,
          canManageStaff: true,
        };
      case 'inventory_manager':
        return {
          canChangePrice: true,
          canChangeStock: true,
          canViewOrders: true,
          canFilterOrders: true,
          canAssignOrders: true,
          canChangeOrderStatus: true,
          canAddRemarks: true,
          canChangeRoles: false,
          canViewStaff: false,
          canManageStaff: false,
        };
      case 'delivery':
        return {
          canChangePrice: false,
          canChangeStock: false,
          canViewOrders: false, // Delivery shouldn't see admin orders screen
          canFilterOrders: false,
          canAssignOrders: false,
          canChangeOrderStatus: true, // Can update to delivered
          canAddRemarks: true,
          canChangeRoles: false,
          canViewStaff: false,
          canManageStaff: false,
        };
      default:
        return {
          canChangePrice: false,
          canChangeStock: false,
          canViewOrders: false,
          canFilterOrders: false,
          canAssignOrders: false,
          canChangeOrderStatus: false,
          canAddRemarks: false,
          canChangeRoles: false,
          canViewStaff: false,
          canManageStaff: false,
        };
    }
  }, [userRole]);
};