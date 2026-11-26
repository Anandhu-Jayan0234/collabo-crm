import { Test, TestingModule } from '@nestjs/testing';
import { WebhooksService } from './webhooks.service';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { ShopifyService } from '../shopify/shopify.service';
import { UnauthorizedException } from '@nestjs/common';
import * as crypto from 'crypto';

describe('WebhooksService', () => {
  let service: WebhooksService;
  let prismaService: any;
  let shopifyService: any;

  const mockSecret = 'test_shopify_webhook_secret_key_12345';

  const mockPrisma = {
    webhookEvent: {
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
      findMany: jest.fn(),
    },
  };

  const mockShopify = {
    ensureStore: jest.fn().mockResolvedValue('store-id-123'),
    syncOrderToDatabase: jest.fn().mockResolvedValue({ id: 'order-123' }),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WebhooksService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              if (key === 'SHOPIFY_WEBHOOK_SECRET') return mockSecret;
              return null;
            }),
          },
        },
        { provide: PrismaService, useValue: mockPrisma },
        { provide: ShopifyService, useValue: mockShopify },
      ],
    }).compile();

    service = module.get<WebhooksService>(WebhooksService);
    prismaService = module.get(PrismaService);
    shopifyService = module.get(ShopifyService);
  });

  describe('HMAC Signature Verification', () => {
    it('should verify a valid HMAC signature matching the payload and secret', () => {
      const payload = JSON.stringify({ id: 1001, test: true });
      const validHmac = crypto
        .createHmac('sha256', mockSecret)
        .update(Buffer.from(payload, 'utf8'))
        .digest('base64');

      const isValid = service.verifyHmac(payload, validHmac, mockSecret);
      expect(isValid).toBe(true);
    });

    it('should reject an invalid HMAC signature or tampered payload', () => {
      const payload = JSON.stringify({ id: 1001, test: true });
      const invalidHmac = 'tampered_or_bogus_hmac_signature_base64==';

      const isValid = service.verifyHmac(payload, invalidHmac, mockSecret);
      expect(isValid).toBe(false);
    });

    it('should reject when signature is missing', () => {
      const payload = JSON.stringify({ id: 1001 });
      const isValid = service.verifyHmac(payload, '', mockSecret);
      expect(isValid).toBe(false);
    });
  });

  describe('Webhook Idempotency & Duplicate Handling', () => {
    const rawPayload = JSON.stringify({
      id: 5678901234567,
      order_number: 1001,
      total_price: '250.00',
    });

    const signature = crypto
      .createHmac('sha256', mockSecret)
      .update(Buffer.from(rawPayload, 'utf8'))
      .digest('base64');

    it('should throw UnauthorizedException when HMAC verification fails in processWebhook', async () => {
      await expect(
        service.processWebhook(
          rawPayload,
          'invalid_signature',
          'orders/create',
          'wh_test_123',
          'test.myshopify.com',
        ),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should process new webhook event and persist order when eventId has not been seen', async () => {
      mockPrisma.webhookEvent.findFirst.mockResolvedValue(null);
      mockPrisma.webhookEvent.create.mockResolvedValue({ id: 'evt-rec-1', status: 'PENDING' });
      mockPrisma.webhookEvent.update.mockResolvedValue({ id: 'evt-rec-1', status: 'PROCESSED' });

      const result = await service.processWebhook(
        rawPayload,
        signature,
        'orders/create',
        'wh_event_unique_001',
        'test.myshopify.com',
      );

      expect(result.status).toBe('PROCESSED');
      expect(shopifyService.syncOrderToDatabase).toHaveBeenCalledTimes(1);
      expect(mockPrisma.webhookEvent.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: 'PROCESSED' }),
        }),
      );
    });

    it('should recognize duplicate webhook delivery and acknowledge with DUPLICATE without repeating mutation', async () => {
      // Simulate previously processed event in DB
      mockPrisma.webhookEvent.findFirst.mockResolvedValue({
        id: 'evt-rec-1',
        shopifyWebhookId: 'wh_event_unique_001',
        topic: 'orders/create',
        status: 'PROCESSED',
      });

      const result = await service.processWebhook(
        rawPayload,
        signature,
        'orders/create',
        'wh_event_unique_001',
        'test.myshopify.com',
      );

      expect(result.status).toBe('DUPLICATE');
      expect(result.message).toContain('already processed previously');
      // Critical check: order sync should NOT be repeated for duplicates!
      expect(shopifyService.syncOrderToDatabase).not.toHaveBeenCalled();
    });
  });
});
