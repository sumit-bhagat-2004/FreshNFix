import { CartItem } from './cart';
// Assuming you have an Address type, if not, we can use 'any'
// import { Address } from './user';

// These are the statuses our backend can currently set
export type OrderStatus =
  | 'confirmed'
  | 'preparing'
  | 'delivery_partner_assigned'
  | 'picked_up_from_inventory'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

// This defines one event in the order's history
export interface OrderStatusEvent {
  status: OrderStatus;
  timestamp: number; // Stored as a number (Unix timestamp)
  message: string;
}

// --- NEW TYPE FOR DRIVER LOCATION ---
export interface DriverLocation {
  latitude: number;
  longitude: number;
}

// --- NEW TYPE FOR DRIVER DETAILS ---
// This matches the mock object from our Lambda
export interface AssignedDriver {
  id: string;
  name: string;
  phone: string;
  rating: number;
  vehicle: {
    type: string;
    licensePlate: string;
  };
}

// This is the main Order object
export interface Order {
  userId: string;
  orderId: string;
  orderDate: number; // Stored as a number (Unix timestamp)

  cart: CartItem[];
  totalAmount: number;
  address: any; // Replace 'any' with your Address type if you have one

  orderStatus: OrderStatus;
  statusHistory: OrderStatusEvent[];

  // For admin management
  assignedDeliveryBoyId?: string;
  assignedDeliveryBoyName?: string;
  assignedDeliveryBoyPhone?: string;
  remarks?: string;

  // For real-time tracking
  deliveryLocation?: {
    latitude: number;
    longitude: number;
    timestamp: number;
    speed?: number;
    heading?: number;
  };

  paymentDetails: {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
  };
}

// --- UPDATED RESPONSE TYPE ---
// This now includes the assignedDriver
export interface OrderStatusResponse {
  orderId: string;
  orderStatus: string;
  statusHistory: OrderStatusEvent[];
  address: any; // Replace 'any' with your Address type
  driverLocation: DriverLocation;
  assignedDriver: AssignedDriver; // <-- ADDED THIS
}
