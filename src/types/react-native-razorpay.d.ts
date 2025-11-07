declare module 'react-native-razorpay' {
  interface RazorpayOptions {
    key: string;
    amount: number;
    currency: string;
    name: string;
    description?: string;
    image?: string;
    order_id: string;
    prefill?: {
      email?: string;
      contact?: string;
      name?: string;
    };
    notes?: Record<string, string>;
    theme?: {
      color?: string;
    };
    retry?: {
      enabled: boolean;
      max_count: number;
    };
    timeout?: number;
    remember_customer?: boolean;
    readonly?: {
      email?: boolean;
      name?: boolean;
      contact?: boolean;
    };
  }

  interface RazorpaySuccessResponse {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
  }

  interface RazorpayError {
    code: number;
    description: string;
    metadata?: {
      order_id?: string;
      payment_id?: string;
    };
  }

  class RazorpayCheckout {
    static open(options: RazorpayOptions): Promise<RazorpaySuccessResponse>;
    static on(event: string, callback: (data: any) => void): void;
    static off(event: string, callback?: (data: any) => void): void;
  }

  export default RazorpayCheckout;
}
