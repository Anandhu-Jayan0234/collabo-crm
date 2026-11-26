import React from 'react';
import { BookOpen, Key, ShieldCheck, Database, Server, GitFork } from 'lucide-react';

export const DocumentationView: React.FC = () => {
  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Mini Order Management CRM Documentation</h1>
        <p className="text-sm text-slate-500 mt-1">
          Technical specifications, Shopify Admin API scopes, Webhook security, and PostgreSQL architecture.
        </p>
      </div>

      {/* Section 1: Required Shopify API Scopes */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5 text-slate-900 font-bold text-base">
          <Key className="w-5 h-5 text-emerald-600" />
          <span>1. Shopify Admin API Scopes & Configuration</span>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          To integrate the CRM with a Shopify store, configure a <strong>Shopify Custom App</strong> in the Shopify Partner Dashboard or Store Admin (<em>Settings &gt; Apps and sales channels &gt; Develop apps</em>) with the following Admin API access scopes:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <code className="font-mono font-bold text-emerald-700">read_orders</code>
            <p className="text-slate-500 mt-1">Allows the CRM to fetch order details, line items, and fulfillment statuses.</p>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <code className="font-mono font-bold text-emerald-700">write_orders</code>
            <p className="text-slate-500 mt-1">Allows creating new orders directly from the CRM form into Shopify.</p>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <code className="font-mono font-bold text-emerald-700">read_customers</code>
            <p className="text-slate-500 mt-1">Enables mapping customer records and retrieving contact details.</p>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <code className="font-mono font-bold text-emerald-700">write_customers</code>
            <p className="text-slate-500 mt-1">Enables automatic customer creation when placing CRM orders.</p>
          </div>
        </div>
      </div>

      {/* Section 2: Webhooks & HMAC Verification */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5 text-slate-900 font-bold text-base">
          <ShieldCheck className="w-5 h-5 text-emerald-600" />
          <span>2. Webhook Security & Idempotent Processing</span>
        </div>
        <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
          <p>
            <strong>HMAC Verification:</strong> Every webhook request arriving at <code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-slate-800">/webhooks/shopify</code> carries an <code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-slate-800">X-Shopify-Hmac-Sha256</code> header. The raw request body buffer is captured before JSON parsing and hashed using HMAC-SHA256 with the configured secret. Comparison is performed using <code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-slate-800">crypto.timingSafeEqual</code> to prevent timing attacks.
          </p>
          <p>
            <strong>Idempotency Strategy:</strong> To handle Shopify's at-least-once delivery semantics:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
            <li>We record incoming events in the <code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-slate-800">webhook_events</code> table indexed by <code className="font-mono">(shopifyWebhookId, topic)</code>.</li>
            <li>If a delivery with an already-processed event ID arrives, the CRM logs the event as <code className="font-mono text-blue-600">DUPLICATE</code> and immediately returns <code className="font-mono text-emerald-600">200 OK</code> to acknowledge Shopify without repeating database mutations.</li>
            <li>Order synchronization uses atomic Prisma transactions (<code className="font-mono text-slate-800">$transaction</code>) and upsert operations keyed on the unique <code className="font-mono text-slate-800">shopifyOrderId</code>.</li>
          </ul>
        </div>
      </div>

      {/* Section 3: Multi-store Ready PostgreSQL Architecture */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5 text-slate-900 font-bold text-base">
          <Database className="w-5 h-5 text-emerald-600" />
          <span>3. Database Schema & Multi-Store Extensibility</span>
        </div>
        <div className="space-y-2 text-xs text-slate-600 leading-relaxed">
          <p>
            The database schema is architected to be extended to multiple Shopify stores in the future:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-slate-600">
            <li><strong>stores:</strong> Stores individual Shopify domains, encrypted access tokens, currency, and active status.</li>
            <li><strong>customers:</strong> Unique compound index on <code className="font-mono">(storeId, shopifyCustomerId)</code> prevents cross-store customer collisions.</li>
            <li><strong>orders:</strong> Indexed on <code className="font-mono">(storeId, processedAt)</code>, <code className="font-mono">(storeId, totalPrice)</code>, and <code className="font-mono">(shopifyOrderId)</code> for high-performance server-side pagination, searching, and sorting.</li>
            <li><strong>order_items:</strong> Cascading delete on order updates ensures idempotent re-insertion of updated line items.</li>
          </ul>
        </div>
      </div>

      {/* Section 4: Order Creation Approach & Limitations */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5 text-slate-900 font-bold text-base">
          <GitFork className="w-5 h-5 text-emerald-600" />
          <span>4. Order Creation Implementation & Limitations</span>
        </div>
        <div className="space-y-2 text-xs text-slate-600 leading-relaxed">
          <p>
            <strong>Chosen Approach:</strong> The CRM uses the standard Shopify Admin REST API endpoint <code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-slate-800">POST /admin/api/2024-01/orders.json</code>.
          </p>
          <ul className="list-disc pl-5 space-y-1 text-slate-600">
            <li><strong>Draft Orders vs Orders API:</strong> Direct Order creation was selected because it immediately places orders with settlement status (e.g., <code className="font-mono">financial_status: 'paid'</code>) into Shopify without requiring customer invoice checkout steps.</li>
            <li><strong>Limitations:</strong> Creating orders directly via the Orders API requires custom line-item pricing and does not automatically calculate localized dynamic tax rates unless a tax line or Draft Order invoice calculation flow is used.</li>
          </ul>
        </div>
      </div>
    </div>
  );
};
