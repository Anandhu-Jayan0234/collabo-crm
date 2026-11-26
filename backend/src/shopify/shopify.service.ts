import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance, AxiosError } from 'axios';
import { PrismaService } from '../prisma/prisma.service';

export interface ShopifyLineItemInput {
  title: string;
  price: string | number;
  quantity: number;
  sku?: string;
  variant_title?: string;
}

export interface ShopifyCustomerInput {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
}

export interface CreateShopifyOrderDto {
  line_items: ShopifyLineItemInput[];
  customer?: ShopifyCustomerInput;
  financial_status?: 'paid' | 'pending' | 'authorized' | 'partially_paid';
  note?: string;
  currency?: string;
}

@Injectable()
export class ShopifyService {
  private readonly logger = new Logger(ShopifyService.name);
  private apiClient: AxiosInstance | null = null;
  private shopDomain: string;
  private accessToken: string;
  private apiVersion: string;

  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    this.shopDomain = this.configService.get<string>('SHOPIFY_SHOP_DOMAIN') || '';
    this.accessToken = this.configService.get<string>('SHOPIFY_ACCESS_TOKEN') || '';
    this.apiVersion = this.configService.get<string>('SHOPIFY_API_VERSION') || '2024-01';

    this.initApiClient();
  }

  private initApiClient() {
    if (this.shopDomain && this.accessToken && !this.accessToken.startsWith('shpat_mock')) {
      const sanitizedDomain = this.shopDomain.replace(/^https?:\/\//, '').replace(/\/$/, '');
      this.apiClient = axios.create({
        baseURL: `https://${sanitizedDomain}/admin/api/${this.apiVersion}`,
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Access-Token': this.accessToken,
        },
        timeout: 15000,
      });

      // Add retry interceptor for 429 Rate Limits
      this.apiClient.interceptors.response.use(
        (response) => response,
        async (error: AxiosError) => {
          const config = error.config as any;
          if (!config || config._retryCount >= 3) {
            return Promise.reject(error);
          }

          if (error.response?.status === 429) {
            config._retryCount = (config._retryCount || 0) + 1;
            const retryAfterHeader = error.response.headers['retry-after'];
            const delayMs = retryAfterHeader ? parseFloat(retryAfterHeader) * 1000 : 1500 * config._retryCount;
            this.logger.warn(`Shopify API rate limit hit (429). Retrying attempt ${config._retryCount} in ${delayMs}ms`);
            await new Promise((res) => setTimeout(res, delayMs));
            return this.apiClient(config);
          }

          return Promise.reject(error);
        },
      );
      this.logger.log(`Shopify API client initialized for store: ${sanitizedDomain}`);
    } else {
      this.logger.warn('Shopify live API credentials not configured or using mock mode. Mock fallback enabled.');
    }
  }

  /**
   * Helper to ensure a Store record exists in database
   */
  async ensureStore(shopDomainOverride?: string): Promise<string> {
    const domain = (shopDomainOverride || this.shopDomain || 'quickstart-example.myshopify.com')
      .replace(/^https?:\/\//, '')
      .replace(/\/$/, '');

    try {
      const store = await this.prisma.store.upsert({
        where: { shopDomain: domain },
        update: { isActive: true },
        create: {
          shopDomain: domain,
          shopName: domain.split('.')[0] || 'My Shopify Store',
          accessToken: this.accessToken || 'sandbox_token',
          currency: 'INR',
          isActive: true,
        },
      });
      return store.id;
    } catch (error) {
      this.logger.warn(`Could not persist store record: ${error.message}`);
      return 'store-default-id';
    }
  }

  /**
   * Fetch orders from Shopify Admin API
   */
  async fetchOrdersFromShopify(limit = 50, sinceId?: string): Promise<any[]> {
    if (!this.apiClient) {
      this.logger.log('Returning mock Shopify orders for demonstration mode');
      return this.getMockShopifyOrders();
    }

    try {
      const params: any = {
        status: 'any',
        limit: Math.min(limit, 250),
      };
      if (sinceId) {
        params.since_id = sinceId;
      }

      const response = await this.apiClient.get('/orders.json', { params });
      return response.data?.orders || [];
    } catch (error: any) {
      const message = error.response?.data?.errors || error.message;
      this.logger.error(`Failed to fetch orders from Shopify: ${JSON.stringify(message)}`);
      throw new HttpException(
        `Shopify Admin API error: ${typeof message === 'object' ? JSON.stringify(message) : message}`,
        error.response?.status || HttpStatus.BAD_GATEWAY,
      );
    }
  }

  /**
   * Create an order directly in Shopify Admin API
   */
  async createOrderInShopify(dto: CreateShopifyOrderDto): Promise<any> {
    if (!this.apiClient) {
      this.logger.log('Creating mock order for demonstration mode');
      return this.createMockShopifyOrder(dto);
    }

    try {
      const payload = {
        order: {
          line_items: dto.line_items.map((item) => ({
            title: item.title,
            price: String(item.price),
            quantity: item.quantity,
            sku: item.sku || undefined,
            variant_title: item.variant_title || undefined,
          })),
          customer: dto.customer
            ? {
                first_name: dto.customer.first_name,
                last_name: dto.customer.last_name,
                email: dto.customer.email,
                phone: dto.customer.phone,
              }
            : undefined,
          financial_status: dto.financial_status || 'paid',
          note: dto.note || 'Created via Mini Order Management CRM',
          currency: dto.currency || 'INR',
        },
      };

      const response = await this.apiClient.post('/orders.json', payload);
      return response.data?.order;
    } catch (error: any) {
      const shopifyErrors = error.response?.data?.errors || error.message;
      this.logger.error(`Shopify order creation error: ${JSON.stringify(shopifyErrors)}`);
      throw new HttpException(
        `Failed to create order in Shopify: ${typeof shopifyErrors === 'object' ? JSON.stringify(shopifyErrors) : shopifyErrors}`,
        error.response?.status || HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
  }

  /**
   * Synchronize a Shopify order payload into PostgreSQL database using transactions
   */
  async syncOrderToDatabase(shopifyOrder: any, storeDomain?: string, source: 'SHOPIFY' | 'CRM_CREATED' = 'SHOPIFY') {
    if (!shopifyOrder || !shopifyOrder.id) {
      throw new Error('Invalid Shopify order payload: missing id');
    }

    const storeId = await this.ensureStore(storeDomain);
    const shopifyOrderId = String(shopifyOrder.id);
    const orderNumber = String(shopifyOrder.order_number || shopifyOrder.name?.replace('#', '') || shopifyOrderId);
    const shopifyOrderName = shopifyOrder.name || `#${orderNumber}`;

    // Sync Customer if present
    let customerId: string | null = null;
    if (shopifyOrder.customer) {
      const cust = shopifyOrder.customer;
      const shopifyCustId = cust.id ? String(cust.id) : null;
      const email = cust.email || shopifyOrder.email || null;

      try {
        let existingCustomer = null;
        if (shopifyCustId) {
          existingCustomer = await this.prisma.customer.findFirst({
            where: { storeId, shopifyCustomerId: shopifyCustId },
          });
        }
        if (!existingCustomer && email) {
          existingCustomer = await this.prisma.customer.findFirst({
            where: { storeId, email },
          });
        }

        if (existingCustomer) {
          const updated = await this.prisma.customer.update({
            where: { id: existingCustomer.id },
            data: {
              shopifyCustomerId: shopifyCustId || existingCustomer.shopifyCustomerId,
              firstName: cust.first_name || existingCustomer.firstName,
              lastName: cust.last_name || existingCustomer.lastName,
              phone: cust.phone || existingCustomer.phone,
              email: email || existingCustomer.email,
            },
          });
          customerId = updated.id;
        } else {
          const created = await this.prisma.customer.create({
            data: {
              storeId,
              shopifyCustomerId: shopifyCustId,
              email: email,
              firstName: cust.first_name,
              lastName: cust.last_name,
              phone: cust.phone,
            },
          });
          customerId = created.id;
        }
      } catch (custErr) {
        this.logger.warn(`Failed customer sync, continuing order sync: ${custErr.message}`);
      }
    }

    // Map financial and fulfillment statuses
    const financialStatus = (shopifyOrder.financial_status || 'PENDING').toUpperCase();
    const fulfillmentStatus = shopifyOrder.fulfillment_status
      ? shopifyOrder.fulfillment_status.toUpperCase()
      : 'UNFULFILLED';

    const subtotalPrice = parseFloat(shopifyOrder.subtotal_price || shopifyOrder.current_subtotal_price || '0');
    const totalTax = parseFloat(shopifyOrder.total_tax || '0');
    const totalShipping = shopifyOrder.total_shipping_price_set?.shop_money?.amount
      ? parseFloat(shopifyOrder.total_shipping_price_set.shop_money.amount)
      : parseFloat(shopifyOrder.total_shipping || '0');
    const totalDiscounts = parseFloat(shopifyOrder.total_discounts || '0');
    const totalPrice = parseFloat(shopifyOrder.total_price || '0');
    const currency = shopifyOrder.currency || 'INR';
    const processedAt = shopifyOrder.processed_at ? new Date(shopifyOrder.processed_at) : new Date();
    const cancelledAt = shopifyOrder.cancelled_at ? new Date(shopifyOrder.cancelled_at) : null;

    // Execute atomic transaction for Order and OrderItems
    return await this.prisma.$transaction(async (tx) => {
      const order = await tx.order.upsert({
        where: { shopifyOrderId },
        update: {
          orderNumber,
          shopifyOrderName,
          email: shopifyOrder.email || (shopifyOrder.customer ? shopifyOrder.customer.email : null),
          financialStatus,
          fulfillmentStatus,
          currency,
          subtotalPrice,
          totalTax,
          totalShipping,
          totalDiscounts,
          totalPrice,
          customerId,
          processedAt,
          cancelledAt,
          rawPayload: shopifyOrder,
        },
        create: {
          storeId,
          shopifyOrderId,
          orderNumber,
          shopifyOrderName,
          email: shopifyOrder.email || (shopifyOrder.customer ? shopifyOrder.customer.email : null),
          financialStatus,
          fulfillmentStatus,
          currency,
          subtotalPrice,
          totalTax,
          totalShipping,
          totalDiscounts,
          totalPrice,
          customerId,
          source,
          processedAt,
          cancelledAt,
          rawPayload: shopifyOrder,
        },
      });

      // Synchronize Line Items: Delete existing items for idempotent refresh and re-insert
      await tx.orderItem.deleteMany({
        where: { orderId: order.id },
      });

      const lineItems = shopifyOrder.line_items || [];
      if (lineItems.length > 0) {
        await tx.orderItem.createMany({
          data: lineItems.map((item: any) => ({
            orderId: order.id,
            shopifyLineItemId: item.id ? String(item.id) : null,
            shopifyProductId: item.product_id ? String(item.product_id) : null,
            shopifyVariantId: item.variant_id ? String(item.variant_id) : null,
            title: item.title || item.name || 'Custom Item',
            variantTitle: item.variant_title || null,
            sku: item.sku || null,
            quantity: item.quantity || 1,
            price: parseFloat(item.price || '0'),
            totalDiscount: parseFloat(item.total_discount || '0'),
          })),
        });
      }

      return await tx.order.findUnique({
        where: { id: order.id },
        include: {
          customer: true,
          items: true,
          store: true,
        },
      });
    });
  }

  /**
   * Mock orders for testing without live credentials
   */
  getMockShopifyOrders(): any[] {
    return [
      {
        id: 5678901234567,
        order_number: 1001,
        name: '#1001',
        email: 'sophia.taylor@example.com',
        financial_status: 'paid',
        fulfillment_status: 'fulfilled',
        currency: 'INR',
        subtotal_price: '14999.00',
        total_tax: '2699.82',
        total_shipping: '0.00',
        total_discounts: '0.00',
        total_price: '17698.82',
        processed_at: new Date(Date.now() - 3600000 * 24 * 3).toISOString(),
        customer: {
          id: 7123456789001,
          first_name: 'Sophia',
          last_name: 'Taylor',
          email: 'sophia.taylor@example.com',
          phone: '+91 98765 43210',
        },
        line_items: [
          {
            id: 9012345678001,
            title: 'Mechanical Keyboard Pro',
            variant_title: 'RGB Brown Switches',
            sku: 'KB-PRO-BRN',
            quantity: 1,
            price: '10999.00',
          },
          {
            id: 9012345678002,
            title: 'Wireless Ergonomic Mouse',
            variant_title: 'Matte Black',
            sku: 'MS-ERG-BLK',
            quantity: 1,
            price: '4000.00',
          },
        ],
      },
      {
        id: 5678901234568,
        order_number: 1002,
        name: '#1002',
        email: 'marcus.vance@example.com',
        financial_status: 'pending',
        fulfillment_status: null,
        currency: 'INR',
        subtotal_price: '28999.00',
        total_tax: '5219.82',
        total_shipping: '0.00',
        total_discounts: '2000.00',
        total_price: '32218.82',
        processed_at: new Date(Date.now() - 3600000 * 24 * 2).toISOString(),
        customer: {
          id: 7123456789002,
          first_name: 'Marcus',
          last_name: 'Vance',
          email: 'marcus.vance@example.com',
          phone: '+91 98765 43211',
        },
        line_items: [
          {
            id: 9012345678003,
            title: 'Ultra-Wide 4K Gaming Monitor 34"',
            variant_title: '144Hz IPS Curved',
            sku: 'MON-34-4K',
            quantity: 1,
            price: '28999.00',
          },
        ],
      },
      {
        id: 5678901234569,
        order_number: 1003,
        name: '#1003',
        email: 'elena.rostova@example.com',
        financial_status: 'paid',
        fulfillment_status: 'partial',
        currency: 'INR',
        subtotal_price: '6999.00',
        total_tax: '1259.82',
        total_shipping: '250.00',
        total_discounts: '0.00',
        total_price: '8508.82',
        processed_at: new Date(Date.now() - 3600000 * 12).toISOString(),
        customer: {
          id: 7123456789003,
          first_name: 'Elena',
          last_name: 'Rostova',
          email: 'elena.rostova@example.com',
          phone: '+91 98765 43212',
        },
        line_items: [
          {
            id: 9012345678004,
            title: 'USB-C Dual Docking Station',
            variant_title: 'Space Gray',
            sku: 'DCK-USBC-GRY',
            quantity: 1,
            price: '6999.00',
          },
        ],
      },
      {
        id: 5678901234570,
        order_number: 1004,
        name: '#1004',
        email: 'david.kim@example.com',
        financial_status: 'refunded',
        fulfillment_status: 'unfulfilled',
        currency: 'INR',
        subtotal_price: '3499.00',
        total_tax: '629.82',
        total_shipping: '150.00',
        total_discounts: '0.00',
        total_price: '4278.82',
        processed_at: new Date(Date.now() - 3600000 * 5).toISOString(),
        customer: {
          id: 7123456789004,
          first_name: 'David',
          last_name: 'Kim',
          email: 'david.kim@example.com',
          phone: '+91 98765 43213',
        },
        line_items: [
          {
            id: 9012345678005,
            title: 'Noise Cancelling Earbuds',
            variant_title: 'White',
            sku: 'AUD-NC-WHT',
            quantity: 1,
            price: '3499.00',
          },
        ],
      },
    ];
  }

  private createMockShopifyOrder(dto: CreateShopifyOrderDto): any {
    const timestamp = Date.now();
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const mockId = 6000000000000 + randomSuffix;
    const orderNumber = 1000 + (randomSuffix % 900);

    const subtotal = dto.line_items.reduce((acc, item) => acc + Number(item.price) * (item.quantity || 1), 0);
    const tax = +(subtotal * 0.18).toFixed(2);
    const total = +(subtotal + tax).toFixed(2);

    return {
      id: mockId,
      order_number: orderNumber,
      name: `#${orderNumber}`,
      email: dto.customer?.email || 'guest@example.com',
      financial_status: dto.financial_status || 'paid',
      fulfillment_status: null,
      currency: dto.currency || 'INR',
      subtotal_price: subtotal.toFixed(2),
      total_tax: tax.toFixed(2),
      total_shipping: '0.00',
      total_discounts: '0.00',
      total_price: total.toFixed(2),
      processed_at: new Date(timestamp).toISOString(),
      customer: dto.customer
        ? {
            id: 7000000000000 + randomSuffix,
            first_name: dto.customer.first_name || 'Customer',
            last_name: dto.customer.last_name || 'User',
            email: dto.customer.email || 'guest@example.com',
            phone: dto.customer.phone || null,
          }
        : null,
      line_items: dto.line_items.map((item, idx) => ({
        id: 9100000000000 + randomSuffix + idx,
        title: item.title,
        variant_title: item.variant_title || null,
        sku: item.sku || `SKU-${randomSuffix}-${idx + 1}`,
        quantity: item.quantity,
        price: String(item.price),
        total_discount: '0.00',
      })),
    };
  }
}
