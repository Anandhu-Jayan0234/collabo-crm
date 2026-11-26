import { Controller, Post, Get, Headers, Req, HttpCode, HttpStatus, Query, Param, Body } from '@nestjs/common';
import { WebhooksService } from './webhooks.service';
import { Request } from 'express';

@Controller('webhooks')
export class WebhooksController {
  constructor(private readonly webhooksService: WebhooksService) {}

  /**
   * Shopify Webhook Endpoint: receives orders/create, orders/updated, etc.
   */
  @Post('shopify')
  @HttpCode(HttpStatus.OK)
  async handleShopifyWebhook(
    @Req() req: Request & { rawBody?: Buffer },
    @Headers('x-shopify-hmac-sha256') signature: string,
    @Headers('x-shopify-topic') topic: string,
    @Headers('x-shopify-webhook-id') webhookId: string,
    @Headers('x-shopify-shop-domain') shopDomain: string,
  ) {
    // rawBody is attached by express raw buffer middleware in main.ts
    const rawBody = req.rawBody || (typeof req.body === 'string' ? req.body : JSON.stringify(req.body));

    return this.webhooksService.processWebhook(
      rawBody,
      signature,
      topic || 'orders/updated',
      webhookId,
      shopDomain,
    );
  }

  /**
   * Endpoint for CRM users/evaluators to view webhook logs and diagnose outcomes
   */
  @Get('logs')
  async getWebhookLogs(
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Query('status') status?: string,
  ) {
    return this.webhooksService.getWebhookLogs(Number(page), Number(limit), status);
  }

  /**
   * Endpoint to manually retry a failed or pending webhook event
   */
  @Post('retry/:id')
  async retryWebhook(@Param('id') id: string) {
    return this.webhooksService.retryWebhook(id);
  }

  /**
   * Endpoint to simulate a signed Shopify webhook event
   */
  @Post('simulate')
  async simulateWebhook(@Body('duplicate') duplicate?: boolean) {
    return this.webhooksService.simulateWebhook('orders/create', Boolean(duplicate));
  }
}
