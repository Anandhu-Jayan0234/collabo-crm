# Mini Order Management CRM

A production-grade **Mini Order Management CRM** integrating with the **Shopify Admin API**, featuring server-side search, filtering, pagination, order creation, and robust HMAC-verified idempotent webhook synchronization.

Built for the **Collabo Digital Network Engineering Developer Interview Assignment**.

---

## 🌟 Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Backend** | NestJS (Node.js / TypeScript) |
| **Frontend** | React.js (Vite / TypeScript / Tailwind CSS) |
| **Database** | PostgreSQL |
| **ORM** | Prisma |
| **Integration** | Shopify Admin REST API (`2024-01`) |
| **Authentication** | JWT & Bcrypt |

---

## 🏗️ Architecture & Project Structure

```
.
├── backend/                        # NestJS TypeScript API
│   ├── prisma/
│   │   ├── schema.prisma           # Relational PostgreSQL models & indexes
│   │   └── seed.ts                 # Database seeder (Admin user, Store, Orders)
│   ├── src/
│   │   ├── auth/                   # JWT Auth, Bcrypt, Guards & Strategies
│   │   │   ├── auth.service.ts
│   │   │   ├── auth.controller.ts
│   │   │   ├── jwt.strategy.ts
│   │   │   └── jwt-auth.guard.ts
│   │   ├── shopify/                # Shopify Admin API Client, Sync & 429 Retry
│   │   │   ├── shopify.service.ts
│   │   │   └── shopify.module.ts
│   │   ├── orders/                 # Server-side pagination, search, filter, creation
│   │   │   ├── orders.service.ts
│   │   │   ├── orders.controller.ts
│   │   │   └── orders.service.spec.ts
│   │   ├── webhooks/               # HMAC verification, Idempotent deduplication & logs
│   │   │   ├── webhooks.service.ts
│   │   │   ├── webhooks.controller.ts
│   │   │   └── webhooks.service.spec.ts
│   │   ├── prisma/
│   │   │   ├── prisma.service.ts
│   │   │   └── prisma.module.ts
│   │   ├── app.module.ts
│   │   └── main.ts                 # Express raw-body buffer configuration
│   ├── .env.example
│   └── package.json
├── frontend/                       # React (Vite & Tailwind CSS)
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.tsx          # Top navigation & Shopify connection status
│   │   │   ├── StatsOverview.tsx   # KPI cards (Revenue, orders, settlement)
│   │   │   ├── OrdersTable.tsx     # Server-side pagination, search & filters
│   │   │   ├── OrderDetailsModal.tsx # Line items, customer & raw JSON payload
│   │   │   ├── CreateOrderModal.tsx # CRM order creation form into Shopify
│   │   │   ├── WebhookLogsView.tsx # Webhooks & idempotency monitor
│   │   │   ├── DocumentationView.tsx # In-app architecture & setup guide
│   │   │   └── AuthModal.tsx       # Login & Registration modal
│   │   ├── services/
│   │   │   └── api.ts              # Axios client with JWT interceptor
│   │   ├── types/
│   │   │   └── index.ts            # TypeScript interfaces
│   │   ├── App.tsx                 # Core application shell & view switcher
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
├── render.yaml                     # Render infrastructure-as-code configuration
└── README.md                       # Comprehensive documentation
```

---

## 🚀 Local Setup Instructions

### Prerequisites
- **Node.js**: v18+ or v20+
- **PostgreSQL**: A running PostgreSQL instance (local PostgreSQL or a hosted cloud PostgreSQL such as [Neon.tech](https://neon.tech) / [Supabase](https://supabase.com))

---

### Step 1: Backend Setup (NestJS + Prisma)

1. Open a terminal and navigate to the `backend` directory:
   ```bash
   cd backend
   npm install
   ```

2. Copy the sample environment file:
   ```bash
   cp .env.example .env
   ```

3. Update `.env` with your PostgreSQL database connection string and Shopify credentials:
   ```env
   PORT=4000
   NODE_ENV=development
   DATABASE_URL="postgresql://postgres:postgrespassword@localhost:5432/mini_crm?schema=public"

   JWT_SECRET="collabo-crm-super-secret-jwt-key-2025"
   JWT_EXPIRES_IN="7d"

   # Shopify Integration (Admin API)
   SHOPIFY_SHOP_DOMAIN="your-store.myshopify.com"
   SHOPIFY_ACCESS_TOKEN="shpat_your_shopify_access_token_here"
   SHOPIFY_API_VERSION="2024-01"
   SHOPIFY_WEBHOOK_SECRET="your_shopify_webhook_secret_here"
   ```

4. Initialize the Prisma database schema and run seed data:
   ```bash
   npx prisma generate
   npx prisma migrate dev --name init
   npm run prisma:seed
   ```

5. Start the NestJS backend in development mode:
   ```bash
   npm run start:dev
   ```
   The backend API will run at **`http://localhost:4000/api`**.  
   The Shopify webhook endpoint will listen at **`http://localhost:4000/webhooks/shopify`**.

---

### Step 2: Frontend Setup (React + Vite)

1. Open a second terminal and navigate to the `frontend` directory:
   ```bash
   cd frontend
   npm install
   ```

2. Start the Vite development server:
   ```bash
   npm run dev
   ```
   The frontend will open at **`http://localhost:5173`**.

---

## 🔑 Shopify App Configuration & API Scopes

To connect the CRM to a Shopify store:

1. Open your **Shopify Store Admin** > **Settings** > **Apps and sales channels** > **Develop apps**.
2. Click **Create an app** and name it `Mini Order Management CRM`.
3. In **Configuration** > **Admin API integration**, configure the following scopes:

| Scope | Type | Purpose |
| :--- | :--- | :--- |
| `read_orders` | Required | Retrieve orders, line items, fulfillment status, and totals |
| `write_orders` | Required | Create new orders directly in Shopify from the CRM |
| `read_customers` | Required | Retrieve and map customer details |
| `write_customers` | Required | Save new customer records when submitting CRM orders |
| `read_products` | Optional | Retrieve product titles and SKUs |

4. Click **Install app** and copy the **Admin API Access Token** (`shpat_...`) into `SHOPIFY_ACCESS_TOKEN`.
5. Under **API credentials**, copy the **Webhook signature secret** into `SHOPIFY_WEBHOOK_SECRET`.

---

## 🔒 Webhook Integration, HMAC Security & Idempotency

### 1. Webhook Endpoint
- **URL**: `https://<YOUR_DOMAIN>/webhooks/shopify`
- **Subscribed Events**:
  - `orders/create`
  - `orders/updated`

### 2. HMAC-SHA256 Signature Verification
Every webhook request carries an `X-Shopify-Hmac-Sha256` header.

In `backend/src/main.ts`, the application captures the **raw byte buffer** (`req.rawBody`) before JSON parsing.

In `backend/src/webhooks/webhooks.service.ts`:
- The HMAC-SHA256 digest is calculated over the raw body buffer using the shared secret.
- The calculated signature and received signature are compared using constant-time comparison (`crypto.timingSafeEqual`) to prevent timing side-channel attacks.
- If the signature is invalid or tampered with, the request is rejected immediately with `401 Unauthorized`.

### 3. Idempotent Processing & Deduplication
Shopify delivers webhooks with **at-least-once** semantics, meaning network retries can send the same event multiple times.

To guarantee idempotency:
1. Every incoming webhook contains `X-Shopify-Webhook-Id` and `X-Shopify-Topic`.
2. A SHA-256 hash (`payloadHash`) of the raw body is computed.
3. The database checks if a record with `(shopifyWebhookId, topic)` has already been processed:
   - If found with status `PROCESSED`, the CRM logs the event as `DUPLICATE` and returns `200 OK`.
   - **No duplicate order creation or database write is performed.**
4. Order synchronization runs within an atomic Prisma transaction (`prisma.$transaction`), upserting the `Order` record keyed on unique `shopifyOrderId`.

### 4. Failure Handling & Recovery
- If an unexpected processing error occurs, the event status is marked as `FAILED` with the error message stored in `webhook_events`.
- Operators can inspect all webhook events in the **Webhooks & Sync Monitor** tab and click **Retry** to reprocess any failed event.

---

## 🛒 CRM Order Creation Flow & Technical Decisions

### Chosen Approach: Shopify Admin REST API (`POST /admin/api/2024-01/orders.json`)
The CRM creates orders using the standard Shopify Admin API Order Creation endpoint:
```json
{
  "order": {
    "line_items": [
      { "title": "Wireless Headphones", "price": "149.99", "quantity": 1, "sku": "HEAD-NC-01" }
    ],
    "customer": {
      "first_name": "Liam",
      "last_name": "Hemsworth",
      "email": "customer@example.com"
    },
    "financial_status": "paid",
    "note": "Created via Mini Order Management CRM"
  }
}
```

### Why this approach?
- **Immediate Settlement**: Allows placing settled or pre-authorized orders directly into Shopify without forcing the customer to complete an external checkout URL.
- **Immediate Bidirectional Sync**: Once Shopify returns the created order with its allocated `order_number` and `id`, the backend immediately saves the record to PostgreSQL and updates the CRM UI.

### Limitations
- Direct Order creation accepts line-item pricing as defined by the user and does not automatically calculate localized dynamic sales taxes unless explicitly provided in `tax_lines` or created via the Shopify Draft Orders invoicing flow.

---

## 📊 Database Schema & Multi-Store Extensibility

Defined in `backend/prisma/schema.prisma`:
- **`stores`**: Stores individual Shopify store domains, encrypted access tokens, currency, and active status. This architecture is designed to support multiple Shopify stores in the future.
- **`customers`**: Compound unique constraint on `(storeId, shopifyCustomerId)` prevents cross-store customer collisions.
- **`orders`**: Keyed on unique `shopifyOrderId`. Includes indexes on `(storeId, processedAt)`, `(storeId, totalPrice)`, `(storeId, financialStatus)`, and `(orderNumber)` for high-performance server-side pagination, searching, and sorting.
- **`order_items`**: Linked via foreign key cascade on `orderId`.
- **`webhook_events`**: Compound unique index on `(shopifyWebhookId, topic)` and index on `payloadHash` for deduplication and audit logging.

---

## 🧪 Testing

Automated unit and integration tests are included:
- **`webhooks.service.spec.ts`**:
  - Valid HMAC-SHA256 signature verification.
  - Invalid signature rejection.
  - First-time webhook processing.
  - Duplicate delivery deduplication without re-processing.
- **`orders.service.spec.ts`**:
  - Server-side pagination, search, and status filtering.
  - Order details retrieval and 404 error handling.
  - Order creation validation and local database synchronization.

Run the test suite:
```bash
cd backend
npm test
```

---

## 🌐 Deployment Requirements (Render / Railway)

### 1. Render Deployment (`render.yaml`)
1. Create an account on [Render.com](https://render.com).
2. Connect your GitHub repository.
3. Click **Blueprints** > **New Blueprint Instance** and select the repository.
4. Render automatically configures:
   - A hosted PostgreSQL Database (`mini-crm-db`).
   - The NestJS Backend service (`mini-crm-backend`) using `npm install && npx prisma generate && npm run build`.
   - The React Frontend static site (`mini-crm-frontend`) using `npm install && npm run build`.
5. Enter your production environment variables (`SHOPIFY_SHOP_DOMAIN`, `SHOPIFY_ACCESS_TOKEN`, `SHOPIFY_WEBHOOK_SECRET`).

### 2. Railway Deployment
1. Create a new project on [Railway.app](https://railway.app).
2. Add a **PostgreSQL** database service.
3. Deploy the backend from `/backend`:
   - Set `DATABASE_URL` to the Railway PostgreSQL connection URL.
   - Build command: `npm install && npx prisma generate && npm run build`
   - Start command: `npx prisma migrate deploy && node dist/main`
4. Deploy the frontend from `/frontend`:
   - Set `VITE_API_URL` to your deployed backend URL.

---

## 🎥 Walkthrough Video Outline

### 1. Application Walkthrough (User Perspective)
1. **Overview & Dashboard**: Walk through KPIs (Revenue, total orders, settlement breakdown).
2. **Orders Section**: Demonstrate server-side pagination, search by order number and customer name, filtering by financial status and date range, and sorting by amount and date.
3. **Order Details Modal**: Inspect order line items, customer details, fulfillment status, and the raw Shopify payload inspector.
4. **Order Creation**: Create a new order with multiple line items, calculate totals in real-time, submit to Shopify, and verify instant PostgreSQL sync.
5. **Shopify Webhooks**: Show incoming events, demonstrate HMAC verification, and demonstrate duplicate delivery handling (`DUPLICATE` status) preventing duplicate records.

### 2. Code Walkthrough (Architecture & Implementation)
1. **NestJS Modular Structure**: Walk through separation of `shopify`, `orders`, `webhooks`, and `auth`.
2. **PostgreSQL Schema**: Explain relationships, indexes, unique constraints, and multi-store extensibility.
3. **HMAC Verification**: Explain raw body buffer preservation and constant-time comparison.
4. **Idempotency Strategy**: Explain deduplication via `shopifyWebhookId` and `payloadHash`.
5. **Shopify Rate-Limit Handler**: Explain 429 backoff retry logic.
