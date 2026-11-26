import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as express from 'express';

async function bootstrap() {
  const logger = new Logger('Bootstrap');

  // Enable rawBody preservation for Shopify webhook HMAC verification
  const app = await NestFactory.create(AppModule, {
    rawBody: true,
  });

  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT') || 4000;

  // Custom raw body buffer capture as backup for webhook verification
  app.use(
    express.json({
      verify: (req: any, _res, buf) => {
        req.rawBody = buf;
      },
    }),
  );

  // Enable global CORS
  app.enableCors({
    origin: '*',
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Prefix REST routes with /api (only the public Shopify webhook endpoint is excluded for direct URL)
  app.setGlobalPrefix('api', {
    exclude: ['webhooks/shopify', 'health'],
  });

  await app.listen(port);
  logger.log(`Mini Order Management CRM Backend running on port ${port}`);
  logger.log(`API base URL: http://localhost:${port}/api`);
  logger.log(`Shopify Webhook endpoint: http://localhost:${port}/webhooks/shopify`);
}

bootstrap();
