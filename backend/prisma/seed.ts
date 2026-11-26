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

  // 3. Seed Sample Customers & Orders with Indian Rupee (INR) Pricing
  const sampleData = [
    {
      shopifyOrderId: '5678901234567',
      orderNumber: '1001',
      shopifyOrderName: '#1001',
      email: 'rohit.sharma@example.in',
      financialStatus: 'PAID',
      fulfillmentStatus: 'FULFILLED',
      currency: 'INR',
      subtotalPrice: 14999.00,
      totalTax: 2699.82,
      totalShipping: 0.00,
      totalDiscounts: 0.00,
      totalPrice: 17698.82,
      processedAt: new Date(Date.now() - 3600000 * 24 * 3),
      customer: {
        shopifyCustomerId: '7123456789001',
        firstName: 'Rohit',
        lastName: 'Sharma',
        email: 'rohit.sharma@example.in',
        phone: '+91 98765 43210',
      },
      items: [
        {
          shopifyLineItemId: '9012345678001',
          title: 'Mechanical Gaming Keyboard Pro',
          variantTitle: 'RGB Brown Switches',
          sku: 'KB-PRO-BRN',
          quantity: 1,
          price: 10999.00,
        },
        {
          shopifyLineItemId: '9012345678002',
          title: 'Wireless Ergonomic Mouse',
          variantTitle: 'Matte Black',
          sku: 'MS-ERG-BLK',
          quantity: 1,
          price: 4000.00,
        },
      ],
    },
    {
      shopifyOrderId: '5678901234568',
      orderNumber: '1002',
      shopifyOrderName: '#1002',
      email: 'priya.patel@example.in',
      financialStatus: 'PENDING',
      fulfillmentStatus: 'UNFULFILLED',
      currency: 'INR',
      subtotalPrice: 28999.00,
      totalTax: 5219.82,
      totalShipping: 0.00,
      totalDiscounts: 2000.00,
      totalPrice: 32218.82,
      processedAt: new Date(Date.now() - 3600000 * 24 * 2),
      customer: {
        shopifyCustomerId: '7123456789002',
        firstName: 'Priya',
        lastName: 'Patel',
        email: 'priya.patel@example.in',
        phone: '+91 98765 43211',
      },
      items: [
        {
          shopifyLineItemId: '9012345678003',
          title: 'Ultra-Wide 4K Gaming Monitor 34"',
          variantTitle: '144Hz IPS Curved',
          sku: 'MON-34-4K',
          quantity: 1,
          price: 28999.00,
        },
      ],
    },
    {
      shopifyOrderId: '5678901234569',
      orderNumber: '1003',
      shopifyOrderName: '#1003',
      email: 'ananya.iyer@example.in',
      financialStatus: 'PAID',
      fulfillmentStatus: 'PARTIAL',
      currency: 'INR',
      subtotalPrice: 6999.00,
      totalTax: 1259.82,
      totalShipping: 250.00,
      totalDiscounts: 0.00,
      totalPrice: 8508.82,
      processedAt: new Date(Date.now() - 3600000 * 14),
      customer: {
        shopifyCustomerId: '7123456789003',
        firstName: 'Ananya',
        lastName: 'Iyer',
        email: 'ananya.iyer@example.in',
        phone: '+91 98765 43212',
      },
      items: [
        {
          shopifyLineItemId: '9012345678004',
          title: 'USB-C Dual 4K Docking Station',
          variantTitle: 'Space Gray',
          sku: 'DCK-USBC-GRY',
          quantity: 1,
          price: 6999.00,
        },
      ],
    },
    {
      shopifyOrderId: '5678901234570',
      orderNumber: '1004',
      shopifyOrderName: '#1004',
      email: 'vikram.singh@example.in',
      financialStatus: 'REFUNDED',
      fulfillmentStatus: 'UNFULFILLED',
      currency: 'INR',
      subtotalPrice: 3499.00,
      totalTax: 629.82,
      totalShipping: 150.00,
      totalDiscounts: 0.00,
      totalPrice: 4278.82,
      processedAt: new Date(Date.now() - 3600000 * 4),
      customer: {
        shopifyCustomerId: '7123456789004',
        firstName: 'Vikram',
        lastName: 'Singh',
        email: 'vikram.singh@example.in',
        phone: '+91 98765 43213',
      },
      items: [
        {
          shopifyLineItemId: '9012345678005',
          title: 'Active Noise Cancelling Earbuds',
          variantTitle: 'White',
          sku: 'AUD-NC-WHT',
          quantity: 1,
          price: 3499.00,
        },
      ],
    },
  ];

  for (const item of sampleData) {
    const cust = await prisma.customer.upsert({
      where: {
        storeId_shopifyCustomerId: {
          storeId: store.id,
          shopifyCustomerId: item.customer.shopifyCustomerId,
        },
      },
      update: {},
      create: {
        storeId: store.id,
        shopifyCustomerId: item.customer.shopifyCustomerId,
        firstName: item.customer.firstName,
        lastName: item.customer.lastName,
        email: item.customer.email,
        phone: item.customer.phone,
      },
    });

    const order = await prisma.order.upsert({
      where: { shopifyOrderId: item.shopifyOrderId },
      update: {
        currency: 'INR',
        subtotalPrice: item.subtotalPrice,
        totalTax: item.totalTax,
        totalShipping: item.totalShipping,
        totalDiscounts: item.totalDiscounts,
        totalPrice: item.totalPrice,
      },
      create: {
        storeId: store.id,
        shopifyOrderId: item.shopifyOrderId,
        orderNumber: item.orderNumber,
        shopifyOrderName: item.shopifyOrderName,
        email: item.email,
        financialStatus: item.financialStatus,
        fulfillmentStatus: item.fulfillmentStatus,
        currency: 'INR',
        subtotalPrice: item.subtotalPrice,
        totalTax: item.totalTax,
        totalShipping: item.totalShipping,
        totalDiscounts: item.totalDiscounts,
        totalPrice: item.totalPrice,
        customerId: cust.id,
        processedAt: item.processedAt,
      },
    });

    await prisma.orderItem.deleteMany({ where: { orderId: order.id } });

    for (const line of item.items) {
      await prisma.orderItem.create({
        data: {
          orderId: order.id,
          shopifyLineItemId: line.shopifyLineItemId,
          title: line.title,
          variantTitle: line.variantTitle,
          sku: line.sku,
          quantity: line.quantity,
          price: line.price,
        },
      });
    }
  }

  // 4. Seed Webhook events logs for observability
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

  console.log('Seeding completed successfully with INR!');
}

main()
  .catch((e) => {
    console.error('Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
