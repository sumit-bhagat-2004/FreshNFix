import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../store/store';
import { StaffService } from '../services/StaffService';
import { setUserRole } from '../store/slices/authSlice';

/**
 * Hook to check and set user role from Staff table on app startup
 */
export const useCheckUserRole = () => {
  const dispatch = useDispatch();
  const user = useSelector((state: RootState) => state.auth.user);
  const isAuthenticated = useSelector((state: RootState) => state.auth.isAuthenticated);

  useEffect(() => {
    const checkUserRole = async () => {
      // Only proceed if user is authenticated and phone number is available
      if (!isAuthenticated || !user?.phoneNumber?.e164Format) {
        return;
      }

      try {
        const response = await StaffService.getStaffByPhone(user.phoneNumber.e164Format);
        
        if (response.success && response.staff) {
          // Update user role in Redux store
          dispatch(setUserRole({
            role: response.staff.role,
            isActive: response.staff.isActive,
          }));
        } else {
          // User not in staff table, set as customer
          dispatch(setUserRole({
            role: 'customer',
            isActive: true,
          }));
        }
      } catch (error: any) {
        console.error('❌ Error checking user role:', error);
        // Default to customer on error
        dispatch(setUserRole({
          role: 'customer',
          isActive: true,
        }));
      }
    };

    checkUserRole();
  }, [isAuthenticated, user, dispatch]);
};
