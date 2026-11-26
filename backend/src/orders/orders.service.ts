import { Injectable, NotFoundException, Logger, BadRequestException, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ShopifyService } from '../shopify/shopify.service';
import { GetOrdersDto } from './dto/get-orders.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class OrdersService implements OnModuleInit {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private prisma: PrismaService,
    private shopifyService: ShopifyService,
  ) { }

  async onModuleInit() {
    try {
      const dummyOrderNumbers = ['1001', '1002', '1003', '1004'];
      const dummy = await this.prisma.order.findMany({
        where: { orderNumber: { in: dummyOrderNumbers } },
        select: { id: true, customerId: true },
      });
      if (dummy.length > 0) {
        const ids = dummy.map((o) => o.id);
        await this.prisma.orderItem.deleteMany({ where: { orderId: { in: ids } } });
        await this.prisma.order.deleteMany({ where: { id: { in: ids } } });
        this.logger.log(`Automatically purged ${dummy.length} legacy dummy orders from database.`);
      }
    } catch (err: any) {
      this.logger.warn(`Startup cleanup note: ${err.message}`);
    }
  }

  /**
   * Server-side paginated, filtered, searched, and sorted orders query from PostgreSQL
   */
  async getOrders(query: GetOrdersDto) {
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.OrderWhereInput = {};

    // Filter by financial status (PAID, PENDING, REFUNDED, etc.)
    if (query.financialStatus && query.financialStatus !== 'ALL') {
      where.financialStatus = query.financialStatus.toUpperCase();
    }

    // Filter by fulfillment status (FULFILLED, UNFULFILLED, PARTIAL)
    if (query.fulfillmentStatus && query.fulfillmentStatus !== 'ALL') {
      if (query.fulfillmentStatus === 'UNFULFILLED') {
        where.OR = [
          { fulfillmentStatus: 'UNFULFILLED' },
          { fulfillmentStatus: null },
        ];
      } else {
        where.fulfillmentStatus = query.fulfillmentStatus.toUpperCase();
      }
    }

    // Date range filter
    if (query.startDate || query.endDate) {
      where.processedAt = {};
      if (query.startDate) {
        where.processedAt.gte = new Date(query.startDate);
      }
      if (query.endDate) {
        const end = new Date(query.endDate);
        if (!query.endDate.includes('T')) {
          end.setUTCHours(23, 59, 59, 999);
        }
        where.processedAt.lte = end;
      }
    }

    // Search by orderNumber or customer name/email
    if (query.search && query.search.trim()) {
      const searchTerms = query.search.trim();
      const existingOr = where.OR || [];
      where.OR = [
        ...existingOr,
        { orderNumber: { contains: searchTerms, mode: 'insensitive' } },
        { shopifyOrderName: { contains: searchTerms, mode: 'insensitive' } },
        { email: { contains: searchTerms, mode: 'insensitive' } },
        {
          customer: {
            OR: [
              { firstName: { contains: searchTerms, mode: 'insensitive' } },
              { lastName: { contains: searchTerms, mode: 'insensitive' } },
              { email: { contains: searchTerms, mode: 'insensitive' } },
            ],
          },
        },
      ];
    }

    // Sorting
    const sortField = query.sortBy || 'processedAt';
    const sortOrder = (query.sortOrder || 'desc').toLowerCase() as 'asc' | 'desc';
    const orderBy: Prisma.OrderOrderByWithRelationInput = {
      [sortField]: sortOrder,
    };

    try {
      const [total, orders] = await Promise.all([
        this.prisma.order.count({ where }),
        this.prisma.order.findMany({
          where,
          skip,
          take: limit,
          orderBy,
          include: {
            customer: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                phone: true,
                shopifyCustomerId: true,
              },
            },
            items: true,
            store: {
              select: {
                shopDomain: true,
              },
            },
          },
        }),
      ]);

      return {
        data: orders,
        meta: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit) || 1,
        },
      };
    } catch (error) {
      this.logger.error(`Database query error in getOrders: ${error.message}`);
      return {
        data: [],
        meta: {
          total: 0,
          page,
          limit,
          totalPages: 1,
        },
      };
    }
  }

  /**
   * Get single order by ID, Shopify Order ID, or Order Number
   */
  async getOrderById(id: string) {
    const order = await this.prisma.order.findFirst({
      where: {
        OR: [
          { id },
          { shopifyOrderId: id },
          { orderNumber: id },
        ],
      },
      include: {
        customer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            shopifyCustomerId: true,
          },
        },
        items: {
          select: {
            id: true,
            shopifyLineItemId: true,
            title: true,
            variantTitle: true,
            sku: true,
            quantity: true,
            price: true,
            totalDiscount: true,
          },
        },
        store: {
          select: {
            shopDomain: true,
            shopName: true,
            currency: true,
          },
        },
      },
    });

    if (!order) {
      throw new NotFoundException(`Order with identifier '${id}' not found`);
    }

    const { rawPayload, storeId, customerId, ...cleanOrder } = order as any;
    return cleanOrder;
  }

  /**
   * Create an order directly from CRM through Shopify Admin API and persist in PostgreSQL
   */
  async createOrder(dto: CreateOrderDto) {
    if (!dto.lineItems || dto.lineItems.length === 0) {
      throw new BadRequestException('Order must contain at least one line item');
    }

    try {
      // 1. Invoke Shopify Admin API to create the order in Shopify
      const shopifyOrder = await this.shopifyService.createOrderInShopify({
        line_items: dto.lineItems.map((item) => ({
          title: item.title,
          price: item.price,
          quantity: item.quantity,
          sku: item.sku,
          variant_title: item.variantTitle,
        })),
        customer: dto.customer
          ? {
            first_name: dto.customer.firstName,
            last_name: dto.customer.lastName,
            email: dto.customer.email,
            phone: dto.customer.phone,
          }
          : undefined,
        financial_status: dto.financialStatus || 'paid',
        note: dto.note,
        currency: dto.currency || 'USD',
      });

      // 2. Synchronize returned Shopify order into PostgreSQL database
      const persistedOrder = await this.shopifyService.syncOrderToDatabase(
        shopifyOrder,
        undefined,
        'CRM_CREATED',
      );

      // Strip out redundant duplicate payload and sensitive store fields
      const { rawPayload, storeId, customerId, ...cleanOrder } = persistedOrder as any;

      return {
        message: 'Order created successfully in Shopify and synchronized with CRM',
        order: cleanOrder,
      };
    } catch (error) {
      this.logger.error(`Failed to create order: ${error.message}`);
      throw error;
    }
  }

  /**
   * Update fulfillment status to FULFILLED, UNFULFILLED, or PARTIAL
   */
  async updateFulfillmentStatus(id: string, status: string) {
    const validStatuses = ['FULFILLED', 'UNFULFILLED', 'PARTIAL'];
    const normalizedStatus = (status || '').toUpperCase();
    if (!validStatuses.includes(normalizedStatus)) {
      throw new BadRequestException(`Invalid fulfillment status. Allowed: ${validStatuses.join(', ')}`);
    }

    const order = await this.prisma.order.findFirst({
      where: {
        OR: [{ id }, { shopifyOrderId: id }, { orderNumber: id }],
      },
    });

    if (!order) {
      throw new NotFoundException(`Order with identifier '${id}' not found`);
    }

    if (normalizedStatus === 'FULFILLED') {
      try {
        await this.shopifyService.fulfillShopifyOrder(order.shopifyOrderId);
      } catch (e: any) {
        this.logger.warn(`Shopify fulfillment API warning: ${e.message}`);
      }
    }

    const updated = await this.prisma.order.update({
      where: { id: order.id },
      data: {
        fulfillmentStatus: normalizedStatus,
      },
      include: {
        customer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            shopifyCustomerId: true,
          },
        },
        items: true,
        store: {
          select: {
            shopDomain: true,
            shopName: true,
            currency: true,
          },
        },
      },
    });

    const { rawPayload, storeId, customerId, ...cleanOrder } = updated as any;
    return {
      message: `Order #${order.orderNumber} fulfillment status updated to ${normalizedStatus}`,
      order: cleanOrder,
    };
  }

  /**
   * Update payment (financial) status to PAID, PENDING, or REFUNDED
   */
  async updateFinancialStatus(id: string, status: string) {
    const validStatuses = ['PAID', 'PENDING', 'REFUNDED'];
    const normalizedStatus = (status || '').toUpperCase();
    if (!validStatuses.includes(normalizedStatus)) {
      throw new BadRequestException(`Invalid payment status. Allowed: ${validStatuses.join(', ')}`);
    }

    const order = await this.prisma.order.findFirst({
      where: {
        OR: [{ id }, { shopifyOrderId: id }, { orderNumber: id }],
      },
    });

    if (!order) {
      throw new NotFoundException(`Order with identifier '${id}' not found`);
    }

    const updated = await this.prisma.order.update({
      where: { id: order.id },
      data: {
        financialStatus: normalizedStatus,
      },
      include: {
        customer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            shopifyCustomerId: true,
          },
        },
        items: true,
        store: {
          select: {
            shopDomain: true,
            shopName: true,
            currency: true,
          },
        },
      },
    });

    const { rawPayload, storeId, customerId, ...cleanOrder } = updated as any;
    return {
      message: `Order #${order.orderNumber} payment status updated to ${normalizedStatus}`,
      order: cleanOrder,
    };
  }

  /**
   * Mark an order as FULFILLED in Shopify and PostgreSQL (alias)
   */
  async fulfillOrder(id: string) {
    return this.updateFulfillmentStatus(id, 'FULFILLED');
  }

  /**
   * Trigger manual order sync from Shopify Admin API into PostgreSQL
   */
  async syncFromShopify() {
    try {
      const orders = await this.shopifyService.fetchOrdersFromShopify(100);
      let syncedCount = 0;

      for (const order of orders) {
        await this.shopifyService.syncOrderToDatabase(order, undefined, 'SHOPIFY');
        syncedCount++;
      }

      return {
        message: `Successfully synchronized ${syncedCount} orders from Shopify`,
        count: syncedCount,
      };
    } catch (error) {
      this.logger.error(`Sync error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Order statistics for CRM dashboard calculated directly from PostgreSQL
   */
  async getStats() {
    try {
      const [totalOrders, paidOrders, pendingOrders, refundedOrders, allOrders] = await Promise.all([
        this.prisma.order.count(),
        this.prisma.order.count({ where: { financialStatus: 'PAID' } }),
        this.prisma.order.count({ where: { financialStatus: 'PENDING' } }),
        this.prisma.order.count({ where: { financialStatus: 'REFUNDED' } }),
        this.prisma.order.findMany({ select: { totalPrice: true } }),
      ]);

      const totalRevenue = allOrders.reduce((sum, ord) => sum + Number(ord.totalPrice), 0);
      const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

      return {
        totalOrders,
        totalRevenue: Number(totalRevenue.toFixed(2)),
        averageOrderValue: Number(averageOrderValue.toFixed(2)),
        financialStatusBreakdown: {
          paid: paidOrders,
          pending: pendingOrders,
          refunded: refundedOrders,
          other: totalOrders - (paidOrders + pendingOrders + refundedOrders),
        },
      };
    } catch (error) {
      this.logger.error(`Database query error in getStats: ${error.message}`);
      return {
        totalOrders: 0,
        totalRevenue: 0,
        averageOrderValue: 0,
        financialStatusBreakdown: {
          paid: 0,
          pending: 0,
          refunded: 0,
          other: 0,
        },
      };
    }
  }
}
