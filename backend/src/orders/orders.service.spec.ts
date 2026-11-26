import { Test, TestingModule } from '@nestjs/testing';
import { OrdersService } from './orders.service';
import { PrismaService } from '../prisma/prisma.service';
import { ShopifyService } from '../shopify/shopify.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';

describe('OrdersService', () => {
  let service: OrdersService;
  let prismaService: any;
  let shopifyService: any;

  const mockOrders = [
    {
      id: 'ord-1',
      shopifyOrderId: 'shopify-ord-1',
      orderNumber: 'ORD-101',
      financialStatus: 'PAID',
      fulfillmentStatus: 'FULFILLED',
      totalPrice: 200.00,
      processedAt: new Date('2026-11-20T10:00:00Z'),
      customer: { firstName: 'Test', lastName: 'User', email: 'test@example.com' },
      items: [{ id: 'item-1', title: 'Product 1', quantity: 1, price: 200 }],
    },
    {
      id: 'ord-2',
      shopifyOrderId: 'shopify-ord-2',
      orderNumber: 'ORD-102',
      financialStatus: 'PENDING',
      fulfillmentStatus: 'UNFULFILLED',
      totalPrice: 300.00,
      processedAt: new Date('2026-11-21T10:00:00Z'),
      customer: { firstName: 'Sample', lastName: 'Customer', email: 'sample@example.com' },
      items: [{ id: 'item-2', title: 'Product 2', quantity: 1, price: 300 }],
    },
  ];

  const mockPrisma = {
    order: {
      count: jest.fn().mockResolvedValue(2),
      findMany: jest.fn().mockResolvedValue(mockOrders),
      findFirst: jest.fn(),
    },
  };

  const mockShopify = {
    createOrderInShopify: jest.fn(),
    syncOrderToDatabase: jest.fn(),
    fetchOrdersFromShopify: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: ShopifyService, useValue: mockShopify },
      ],
    }).compile();

    service = module.get<OrdersService>(OrdersService);
    prismaService = module.get(PrismaService);
    shopifyService = module.get(ShopifyService);
  });

  describe('getOrders (Server-side Pagination, Filtering & Searching)', () => {
    it('should return paginated orders with meta', async () => {
      const result = await service.getOrders({ page: 1, limit: 10 });

      expect(result.data).toHaveLength(2);
      expect(result.meta).toEqual({
        total: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      });
      expect(mockPrisma.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 0,
          take: 10,
        }),
      );
    });

    it('should filter by financial status when provided', async () => {
      await service.getOrders({ financialStatus: 'PAID' });

      expect(mockPrisma.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            financialStatus: 'PAID',
          }),
        }),
      );
    });

    it('should apply search filter across orderNumber and customer', async () => {
      await service.getOrders({ search: 'Test' });

      expect(mockPrisma.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.arrayContaining([
              expect.objectContaining({ orderNumber: { contains: 'Test', mode: 'insensitive' } }),
            ]),
          }),
        }),
      );
    });
  });

  describe('getOrderById', () => {
    it('should return order when found', async () => {
      mockPrisma.order.findFirst.mockResolvedValue(mockOrders[0]);

      const result = await service.getOrderById('ord-1');
      expect(result.orderNumber).toBe('ORD-101');
    });

    it('should throw NotFoundException when order does not exist', async () => {
      mockPrisma.order.findFirst.mockResolvedValue(null);

      await expect(service.getOrderById('non-existent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('createOrder', () => {
    it('should reject order creation without line items', async () => {
      await expect(
        service.createOrder({
          lineItems: [],
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should invoke Shopify API and synchronize order to database', async () => {
      const mockCreatedShopifyOrder = {
        id: 7777777,
        order_number: 1009,
        line_items: [{ title: 'Keyboard', price: '120.00', quantity: 1 }],
      };

      mockShopify.createOrderInShopify.mockResolvedValue(mockCreatedShopifyOrder);
      mockShopify.syncOrderToDatabase.mockResolvedValue({
        id: 'persisted-order-id',
        orderNumber: '1009',
        source: 'CRM_CREATED',
      });

      const result = await service.createOrder({
        lineItems: [{ title: 'Keyboard', price: 120, quantity: 1 }],
        customer: { firstName: 'Alex', email: 'alex@example.com' },
        financialStatus: 'paid',
      });

      expect(mockShopify.createOrderInShopify).toHaveBeenCalled();
      expect(mockShopify.syncOrderToDatabase).toHaveBeenCalledWith(
        mockCreatedShopifyOrder,
        undefined,
        'CRM_CREATED',
      );
      expect(result.order.orderNumber).toBe('1009');
    });
  });
});
