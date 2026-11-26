# Mini Order Management CRM

A production-grade **Mini Order Management CRM** integrating with the **Shopify Admin API**, featuring server-side search, filtering, pagination, order creation, live fulfillment & payment status updates, and HMAC-verified idempotent webhook synchronization.

Built for the **Collabo Digital Network Engineering Developer Interview Assignment**.

---

## 🚀 Live Demo & Deployment Links

| Resource | URL | Description |
| :--- | :--- | :--- |
| **Live Frontend App** | [https://collabo-crm-frontend.onrender.com](https://collabo-crm-frontend.onrender.com) | Responsive React SPA deployed on Render |
| **Live Backend API** | [https://collabo-crm.onrender.com](https://collabo-crm.onrender.com) | NestJS REST API engine |
| **API Health & Base** | `https://collabo-crm.onrender.com/api` | API root endpoint |
| **Shopify Webhook URL** | `https://collabo-crm.onrender.com/webhooks/shopify` | HMAC-SHA256 verified webhook endpoint |

### 🔑 Demo Login Credentials
- **Email**: `admin@collabo.crm`
- **Password**: `Password123!`
- *(Or click **"Autofill Demo Admin Credentials"** on the login modal)*

---

## 🌟 Technology Stack

| Layer | Technology | Description |
| :--- | :--- | :--- |
| **Backend** | NestJS (Node.js / TypeScript) | Modular architecture with strict controllers, services, and DTOs |
| **Frontend** | React.js (Vite / TypeScript / Tailwind CSS) | Responsive SPA with server-side pagination, sorting, and modal workflows |
| **Database** | PostgreSQL (Neon Serverless PostgreSQL) | Relational database with foreign key cascades, compound unique keys, and indexes |
| **ORM** | Prisma | Schema migrations, transactions, and type-safe database queries |
| **Integration** | Shopify Admin REST API (`2024-01`) | Order import, order creation, and fulfillment management |
| **Authentication** | JWT & Bcrypt | Secure password hashing, route guards, and Bearer token verification |
| **Currency** | Indian Rupee (INR - ₹) | Standardized currency formatting across products, orders, and stats |

---

## 🏗️ Architecture & Project Structure

```
.
├── backend/                        # NestJS TypeScript API
│   ├── prisma/
│   │   ├── schema.prisma           # Relational PostgreSQL models & indexes
│   │   └── seed.ts                 # Database seeder (Admin user, Store, Webhook audit logs)
│   ├── src/
│   │   ├── auth/                   # JWT Auth, Bcrypt, Guards & Strategies
│   │   │   ├── auth.service.ts
│   │   │   ├── auth.controller.ts
│   │   │   ├── jwt.strategy.ts
│   │   │   └── jwt-auth.guard.ts
│   │   ├── shopify/                # Shopify Admin API Client, Sync & Rate-Limit Handling
│   │   │   ├── shopify.service.ts
│   │   │   └── shopify.module.ts
│   │   ├── orders/                 # Server-side pagination, search, filter, creation & stats
│   │   │   ├── orders.service.ts
│   │   │   ├── orders.controller.ts
│   │   │   └── orders.service.spec.ts
│   │   ├── webhooks/               # HMAC verification, Idempotent deduplication & recovery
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
│   │   │   ├── Header.tsx          # Top bar with mobile menu toggle & actions
│   │   │   ├── Sidebar.tsx         # Slide-over mobile drawer & desktop sidebar (Orders, Webhooks)
│   │   │   ├── StatsOverview.tsx   # KPI cards (Revenue, orders, settlement rate)
│   │   │   ├── OrdersTable.tsx     # Server-side pagination, search & filters
│   │   │   ├── OrderDetailsModal.tsx # Line items, payment switcher & fulfillment switcher
│   │   │   ├── CreateOrderModal.tsx # CRM order creation form into Shopify
│   │   │   ├── WebhookLogsView.tsx # Webhooks & idempotency monitor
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
- **PostgreSQL**: A running PostgreSQL instance (local PostgreSQL or a hosted cloud database such as [Neon.tech](https://neon.tech) / [Supabase](https://supabase.com))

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
   DATABASE_URL="postgresql://neondb_owner:YOUR_PASSWORD@ep-xxx-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require"

   JWT_SECRET="collabo-crm-super-secret-jwt-key-2025"
   JWT_EXPIRES_IN="7d"

   # Shopify Integration (Admin API)
   SHOPIFY_SHOP_DOMAIN="quickstart-example.myshopify.com"
   SHOPIFY_ACCESS_TOKEN="shpat_your_shopify_access_token_here"
   SHOPIFY_API_VERSION="2024-01"
   SHOPIFY_WEBHOOK_SECRET="your_shopify_webhook_verification_secret_here"
   ```

4. Push schema migrations to PostgreSQL and seed initial store/admin configuration:
   ```bash
   npx prisma db push
   npm run prisma:seed
   ```

5. Start the NestJS backend:
   ```bash
   npm run start:dev
   ```
   - API base URL: **`http://localhost:4000/api`**  
   - Shopify webhook endpoint: **`http://localhost:4000/webhooks/shopify`**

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
   The frontend CRM application will open at **`http://localhost:5173`**.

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
| `write_fulfillments` | Required | Update fulfillment status in Shopify |
| `read_products` | Optional | Retrieve product titles and SKUs |

4. Click **Install app** and copy the **Admin API Access Token** (`shpat_...`) into `SHOPIFY_ACCESS_TOKEN`.
5. Under **API credentials**, copy the **Webhook signature secret** into `SHOPIFY_WEBHOOK_SECRET`.

---

## 🔒 Webhook Integration, HMAC Security & Idempotency

### 1. Webhook Endpoint
- **URL**: `https://<YOUR_DEPLOYED_DOMAIN>/webhooks/shopify`
- **Subscribed Events**:
  - `orders/create`
  - `orders/updated`

### 2. HMAC-SHA256 Signature Verification
Every webhook request carries an `X-Shopify-Hmac-Sha256` header.

In `backend/src/main.ts`, the application captures the **raw byte buffer** (`req.rawBody`) before JSON parsing:
```typescript
app.use(
  express.json({
    verify: (req: any, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);
```

In `backend/src/webhooks/webhooks.service.ts`:
- The HMAC-SHA256 digest is calculated over the raw body buffer using `SHOPIFY_WEBHOOK_SECRET`.
- The calculated signature and received signature are compared using constant-time comparison (`crypto.timingSafeEqual`) to prevent timing side-channel attacks.
- If the signature is invalid or tampered with, the request is rejected immediately with `401 Unauthorized`.

### 3. Idempotent Processing & Deduplication
Shopify delivers webhooks with **at-least-once** semantics, meaning network retries can send the same event multiple times.

To guarantee idempotency:
1. Every incoming webhook carries `X-Shopify-Webhook-Id` and `X-Shopify-Topic`.
2. A SHA-256 hash (`payloadHash`) of the raw body is computed.
3. The database checks if a record with `(shopifyWebhookId, topic)` has already been processed:
   - If found with status `PROCESSED`, the CRM logs the event as `DUPLICATE` and returns HTTP `200 OK`.
   - **No duplicate order creation or database write is performed.**
4. Order synchronization runs within an atomic Prisma transaction (`prisma.$transaction`), upserting the `Order` record keyed on unique `shopifyOrderId`.

### 4. Failure Handling & Recovery (Retry)
- If an unexpected processing error occurs, the event status is marked as `FAILED` with the error message stored in `webhook_events`.
- Operators can inspect all webhook events in the **Webhooks & Sync Monitor** tab and click **Retry** (`POST /api/webhooks/retry/:id`) to re-process the preserved raw payload without waiting for Shopify's retry schedule.

---

## 🛒 CRM Order Creation Flow & Technical Decisions

### Chosen Approach: Shopify Admin REST API (`POST /admin/api/2024-01/orders.json`)
The CRM creates orders using the standard Shopify Admin API Order Creation endpoint:
```json
{
  "order": {
    "line_items": [
      { "title": "Wireless Headphones", "price": "5000.00", "quantity": 1, "sku": "HEAD-NC-01" }
    ],
    "customer": {
      "first_name": "Anandhu",
      "last_name": "Jayan",
      "email": "customer@example.in"
    },
    "financial_status": "pending",
    "currency": "INR",
    "note": "Created via Mini Order Management CRM"
  }
}
```

### Why this approach?
- **Immediate Settlement**: Allows placing settled or pending orders directly into Shopify without forcing the customer to complete an external checkout URL.
- **Immediate Bidirectional Sync**: Once Shopify returns the created order with its allocated `order_number` and `id`, the backend immediately saves the record to PostgreSQL and updates the CRM UI.
- **Data Integrity**: If Shopify returns an error (such as validation or rate limit), the CRM surfaces the error and does not create misleading local records.

### Limitations
- Direct Order creation accepts line-item pricing as defined by the user and does not automatically calculate localized dynamic sales taxes unless explicitly provided in `tax_lines` or created via the Shopify Draft Orders invoicing flow.

---

## 📊 Database Schema & Multi-Store Extensibility

Defined in `backend/prisma/schema.prisma`:
- **`stores`**: Stores individual Shopify store domains, encrypted access tokens, currency, and active status. Structured so multiple stores can be attached to the same CRM instance.
- **`customers`**: Compound unique constraint on `(storeId, shopifyCustomerId)` prevents cross-store customer collisions.
- **`orders`**: Keyed on unique `shopifyOrderId`. Includes indexes on `(storeId, processedAt)`, `(storeId, totalPrice)`, `(storeId, financialStatus)`, and `(orderNumber)` for high-performance server-side pagination, searching, and sorting.
- **`order_items`**: Linked via foreign key cascade on `orderId`.
- **`webhook_events`**: Compound unique index on `(shopifyWebhookId, topic)` and index on `payloadHash` for deduplication and audit logging.

---

## 🧪 Testing

Automated unit tests covering critical business logic, HMAC verification, duplicate delivery, and order operations:
- **`webhooks.service.spec.ts`**:
  - Valid HMAC-SHA256 signature verification.
  - Invalid signature rejection (`401 Unauthorized`).
  - First-time webhook processing (`PROCESSED`).
  - Duplicate delivery deduplication without re-processing (`DUPLICATE`).
- **`orders.service.spec.ts`**:
  - Server-side pagination, search, and status filtering.
  - Order details retrieval and 404 error handling.
  - Order creation validation and local database synchronization.

Run the test suite:
```bash
npm test --prefix backend
```

---

## 🌐 Production Deployment Architecture (Render)

The application is deployed on **Render** across three interconnected services:

```
┌─────────────────────────────────┐       HTTPS       ┌─────────────────────────────────┐
│     collabo-crm-frontend        │ ────────────────> │          collabo-crm            │
│  (React / Vite Static Site)     │                   │     (NestJS Web Service)        │
│ https://collabo-crm-frontend... │                   │   https://collabo-crm.onrender...│
└─────────────────────────────────┘                   └────────────────┬────────────────┘
                                                                       │
                                                       Internal VPC    │ (PostgreSQL 18)
                                                                       ▼
                                                      ┌─────────────────────────────────┐
                                                      │           mini-crm-db           │
                                                      │   (Managed PostgreSQL Server)   │
                                                      └─────────────────────────────────┘
```

### 1. Database Configuration (`mini-crm-db`)
- **Type**: Render Managed PostgreSQL (Version 18)
- **Region**: Oregon (US West)
- **Access**: Connected internally via Render private network `Internal Database URL` with zero public latency or exposure.

### 2. Backend Web Service Configuration (`collabo-crm`)
- **Runtime**: Node.js (v24+)
- **Root Directory**: `backend`
- **Build Command**:
  ```bash
  npm install --include=dev && npx prisma generate && npm run build
  ```
  *(Note: `--include=dev` ensures `@nestjs/cli` and TypeScript compiler are installed during production builds).*
- **Start Command**:
  ```bash
  npx prisma db push && npm run start:prod
  ```
  *(Automatically synchronizes database tables and triggers schema generation on every deploy).*
- **Environment Variables**:
  | Key | Value / Source | Description |
  | :--- | :--- | :--- |
  | `NODE_ENV` | `production` | Enables production mode optimizations |
  | `PORT` | `10000` | Render standard port assignment |
  | `DATABASE_URL` | `postgres://mini_crm_user:...@dpg-xxxx/mini_crm` | Render Internal Database connection URL |
  | `JWT_SECRET` | *(Secure random 32-char string)* | Signs JWT session tokens |
  | `JWT_EXPIRES_IN` | `7d` | Token expiration duration |
  | `SHOPIFY_SHOP_DOMAIN` | `quickstart-example.myshopify.com` | Shopify Store Domain |
  | `SHOPIFY_ACCESS_TOKEN` | `shpat_mock_access_token_for_testing` | Admin API Access Token |
  | `SHOPIFY_API_VERSION` | `2024-01` | Shopify API Version |
  | `SHOPIFY_WEBHOOK_SECRET`| `your_shopify_webhook_verification_secret_here`| HMAC signature secret |

### 3. Frontend Static Site Configuration (`collabo-crm-frontend`)
- **Type**: Render Static Site (Global CDN)
- **Root Directory**: `frontend`
- **Build Command**: `npm install && npm run build`
- **Publish Directory**: `dist`
- **Environment Variables**:
  | Key | Value | Description |
  | :--- | :--- | :--- |
  | `VITE_API_URL` | `https://collabo-crm.onrender.com/api` | Base API URL baked into client bundle at build time |

### 4. Database Seeding & Setup
To initialize the admin account (`admin@collabo.crm`) and populate sample INR orders:
1. Open the **`collabo-crm`** Web Service in the Render Dashboard.
2. Navigate to the **Shell** tab and click **Connect**.
3. Execute the seed runner:
   ```bash
   npx prisma db seed
   ```

---

## 📱 Mobile Responsiveness

The application is fully mobile-responsive across all screen sizes:
- Slide-over navigation drawer with backdrop overlay on mobile devices.
- 2-column filter grids for Payment and Fulfillment on smartphones.
- Wrapped action toolbars and modals that scale gracefully on small displays without horizontal overflow.
