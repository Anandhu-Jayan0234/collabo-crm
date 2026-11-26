export interface Customer {
  id: string;
  storeId?: string;
  shopifyCustomerId?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  phone?: string | null;
  createdAt: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  shopifyLineItemId?: string | null;
  shopifyProductId?: string | null;
  shopifyVariantId?: string | null;
  title: string;
  variantTitle?: string | null;
  sku?: string | null;
  quantity: number;
  price: string | number;
  totalDiscount?: string | number;
}

export interface Order {
  id: string;
  storeId: string;
  shopifyOrderId: string;
  orderNumber: string;
  shopifyOrderName?: string | null;
  email?: string | null;
  financialStatus: 'PAID' | 'PENDING' | 'REFUNDED' | 'VOIDED' | 'PARTIALLY_PAID' | string;
  fulfillmentStatus?: 'FULFILLED' | 'UNFULFILLED' | 'PARTIAL' | 'RESTOCKED' | null;
  currency: string;
  subtotalPrice: string | number;
  totalTax: string | number;
  totalShipping: string | number;
  totalDiscounts: string | number;
  totalPrice: string | number;
  customerId?: string | null;
  source: 'SHOPIFY' | 'CRM_CREATED' | string;
  processedAt?: string | null;
  cancelledAt?: string | null;
  createdAt: string;
  updatedAt: string;
  customer?: Customer | null;
  items?: OrderItem[];
  store?: {
    shopDomain: string;
  } | null;
  rawPayload?: any;
}

export interface WebhookEvent {
  id: string;
  storeId?: string | null;
  shopifyWebhookId?: string | null;
  topic: string;
  payloadHash: string;
  status: 'PENDING' | 'PROCESSED' | 'DUPLICATE' | 'FAILED';
  errorMessage?: string | null;
  rawPayload?: any;
  receivedAt: string;
  processedAt?: string | null;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface OrdersResponse {
  data: Order[];
  meta: PaginationMeta;
}

export interface OrderStats {
  totalOrders: number;
  totalRevenue: number;
  averageOrderValue: number;
  financialStatusBreakdown: {
    paid: number;
    pending: number;
    refunded: number;
    other: number;
  };
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
}
