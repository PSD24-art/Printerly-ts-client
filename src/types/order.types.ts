export type OrderStatus = "Pending" | "Accepted" | "Printing" | "Completed" | "Rejected" | "Cancelled";

export type PaymentStatus = "pending" | "completed" | "failed";

export type DeliveryType = "pickup" | "delivery";

export interface OrderShop {
  _id: string;
  shopName: string;
  locationUrl: string;
}

export interface PrintSettings {
  totalPages: number;
  copies: number;
  colorMode: string;
  pageSize: string;
  printSide: string;
}

export interface CustomerOrder {
  _id: string;
  customer: string;
  shop: OrderShop;
  files: string[];

  printSettings: PrintSettings;

  status: OrderStatus;
  paymentStatus: PaymentStatus;
  deliveryType: DeliveryType;

  totalPrice: number;

  createdAt: string;
  updatedAt: string;
  __v: number;

  otp?: number;
}

export interface CustomerOrdersResponse {
  success: boolean;
  message: string;
  orders: CustomerOrder[];
}
