import React, { useState } from 'react';
import { X, ExternalLink, Package, User, CreditCard, Code, CheckCircle, Clock } from 'lucide-react';
import { Order } from '../types';

interface OrderDetailsModalProps {
  order: Order | null;
  onClose: () => void;
}

export const OrderDetailsModal: React.FC<OrderDetailsModalProps> = ({ order, onClose }) => {
  const [showRawPayload, setShowRawPayload] = useState(false);

  if (!order) return null;

  const customerName = order.customer
    ? `${order.customer.firstName || ''} ${order.customer.lastName || ''}`.trim() || order.customer.email || 'Guest'
    : order.email || 'Guest';

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <h2 className="text-xl font-bold tracking-tight">
              Order {order.shopifyOrderName || `#${order.orderNumber}`}
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              {order.financialStatus}
            </span>
            {order.fulfillmentStatus && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-400 border border-blue-500/30">
                {order.fulfillmentStatus}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {/* Metadata Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Customer Details */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-2 mb-2 text-slate-700 font-semibold text-xs uppercase tracking-wider">
                <User className="w-4 h-4 text-emerald-600" />
                Customer Information
              </div>
              <p className="font-bold text-slate-900 text-base">{customerName}</p>
              <p className="text-xs text-slate-600 mt-1">{order.email || order.customer?.email || 'No email provided'}</p>
              <p className="text-xs text-slate-600 mt-0.5">{order.customer?.phone || 'No phone provided'}</p>
              {order.customer?.shopifyCustomerId && (
                <p className="text-[11px] font-mono text-slate-400 mt-2">
                  Shopify Customer ID: {order.customer.shopifyCustomerId}
                </p>
              )}
            </div>

            {/* Shopify & Sync Identifiers */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-2 mb-2 text-slate-700 font-semibold text-xs uppercase tracking-wider">
                <CreditCard className="w-4 h-4 text-emerald-600" />
                Shopify Sync Details
              </div>
              <div className="space-y-1 text-xs">
                <p className="text-slate-600">
                  <span className="font-semibold text-slate-700">Shopify Order ID:</span>{' '}
                  <code className="bg-slate-200 px-1 py-0.5 rounded text-[11px] font-mono text-slate-900">{order.shopifyOrderId}</code>
                </p>
                <p className="text-slate-600">
                  <span className="font-semibold text-slate-700">Origin Store:</span>{' '}
                  {order.store?.shopDomain || 'quickstart-example.myshopify.com'}
                </p>
                <p className="text-slate-600">
                  <span className="font-semibold text-slate-700">Source:</span>{' '}
                  <span className="font-medium text-emerald-700">{order.source}</span>
                </p>
                <p className="text-slate-600">
                  <span className="font-semibold text-slate-700">Processed At:</span>{' '}
                  {order.processedAt ? new Date(order.processedAt).toLocaleString() : 'N/A'}
                </p>
              </div>
            </div>
          </div>

          {/* Line Items Table */}
          <div>
            <div className="flex items-center gap-2 mb-3 text-slate-800 font-semibold text-sm">
              <Package className="w-4 h-4 text-emerald-600" />
              Order Items ({order.items?.length || 0})
            </div>
            <div className="border border-slate-200 rounded-xl overflow-hidden shadow-xs">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-600 font-semibold border-b border-slate-200">
                    <th className="py-2.5 px-3">Item</th>
                    <th className="py-2.5 px-3">SKU</th>
                    <th className="py-2.5 px-3 text-right">Price</th>
                    <th className="py-2.5 px-3 text-center">Qty</th>
                    <th className="py-2.5 px-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {order.items && order.items.length > 0 ? (
                    order.items.map((item, idx) => (
                      <tr key={item.id || idx} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3">
                          <p className="font-semibold text-slate-900">{item.title}</p>
                          {item.variantTitle && (
                            <p className="text-[11px] text-slate-500">{item.variantTitle}</p>
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">
                          {item.sku || '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-medium text-slate-800">
                          ₹{Number(item.price).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-2.5 px-3 text-center font-medium text-slate-800">
                          {item.quantity}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                          ₹{(Number(item.price) * item.quantity).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-4 text-center text-slate-400">
                        No line items available
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Financial Breakdown */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col items-end text-xs space-y-1.5">
            <div className="w-64 flex justify-between text-slate-600">
              <span>Subtotal:</span>
              <span className="font-medium text-slate-800">₹{Number(order.subtotalPrice).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="w-64 flex justify-between text-slate-600">
              <span>Shipping:</span>
              <span className="font-medium text-slate-800">₹{Number(order.totalShipping).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="w-64 flex justify-between text-slate-600">
              <span>Taxes:</span>
              <span className="font-medium text-slate-800">₹{Number(order.totalTax).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
            {Number(order.totalDiscounts) > 0 && (
              <div className="w-64 flex justify-between text-rose-600">
                <span>Discounts:</span>
                <span>-₹{Number(order.totalDiscounts).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
              </div>
            )}
            <div className="w-64 pt-2 border-t border-slate-300 flex justify-between text-sm font-bold text-slate-900">
              <span>Total Amount:</span>
              <span className="text-emerald-700 text-base">₹{Number(order.totalPrice).toLocaleString('en-IN', { minimumFractionDigits: 2 })} {order.currency || 'INR'}</span>
            </div>
          </div>

          {/* Raw Payload Inspector Toggle */}
          <div>
            <button
              onClick={() => setShowRawPayload(!showRawPayload)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition-colors"
            >
              <Code className="w-3.5 h-3.5" />
              {showRawPayload ? 'Hide Raw Shopify Payload' : 'Inspect Raw Shopify Payload / Webhook Snapshot'}
            </button>

            {showRawPayload && (
              <pre className="mt-3 p-4 bg-slate-950 text-slate-300 rounded-xl text-xs font-mono overflow-x-auto max-h-60 border border-slate-800">
                {order.rawPayload ? JSON.stringify(order.rawPayload, null, 2) : '// No raw payload cached'}
              </pre>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-100 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg transition-colors"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
};
