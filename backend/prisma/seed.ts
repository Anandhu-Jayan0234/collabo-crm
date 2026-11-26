import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Mini Order Management CRM database (INR Currency)...');

  // 1. Seed Admin User
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash('Password123!', salt);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@collabo.crm' },
    update: { passwordHash },
    create: {
      email: 'admin@collabo.crm',
      name: 'Collabo Admin',
      passwordHash,
      role: 'ADMIN',
    },
  });
  console.log(`Created admin user: ${admin.email}`);

  // 2. Seed Store
  const store = await prisma.store.upsert({
    where: { shopDomain: 'quickstart-example.myshopify.com' },
    update: { currency: 'INR' },
    create: {
      shopDomain: 'quickstart-example.myshopify.com',
      shopName: 'Quickstart Demo Store (India)',
      accessToken: 'shpat_demo_sample_token',
      currency: 'INR',
      isActive: true,
    },
  });
  console.log(`Configured store: ${store.shopDomain} (${store.currency})`);

  // 3. Seed Webhook events logs for observability
  await prisma.webhookEvent.createMany({
    data: [
      {
        storeId: store.id,
        shopifyWebhookId: 'wh_evt_8941038591823',
        topic: 'orders/create',
        payloadHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        status: 'PROCESSED',
        receivedAt: new Date(Date.now() - 3600000 * 24 * 3),
        processedAt: new Date(Date.now() - 3600000 * 24 * 3 + 120),
      },
      {
        storeId: store.id,
        shopifyWebhookId: 'wh_evt_8941038591824',
        topic: 'orders/updated',
        payloadHash: '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
        status: 'PROCESSED',
        receivedAt: new Date(Date.now() - 3600000 * 14),
        processedAt: new Date(Date.now() - 3600000 * 14 + 150),
      },
      {
        storeId: store.id,
        shopifyWebhookId: 'wh_evt_8941038591824',
        topic: 'orders/updated',
        payloadHash: '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
        status: 'DUPLICATE',
        receivedAt: new Date(Date.now() - 3600000 * 14 + 500),
        processedAt: new Date(Date.now() - 3600000 * 14 + 520),
      },
    ],
    skipDuplicates: true,
  });

  console.log('Seeding completed successfully (clean state, no dummy orders)!');
}

main()
  .catch((e) => {
    console.error('Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
