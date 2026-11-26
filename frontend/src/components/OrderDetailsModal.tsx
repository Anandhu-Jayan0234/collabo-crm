import React, { useState, useEffect } from 'react';
import { X, ExternalLink, Package, User, CreditCard, Code, CheckCircle, Clock, Truck, Loader2, CheckCircle2 } from 'lucide-react';
import { Order } from '../types';
import { ordersApi } from '../services/api';

interface OrderDetailsModalProps {
  order: Order | null;
  onClose: () => void;
  onOrderUpdated?: (updatedOrder: Order) => void;
}

export const OrderDetailsModal: React.FC<OrderDetailsModalProps> = ({ order, onClose, onOrderUpdated }) => {
  const [currentOrder, setCurrentOrder] = useState<Order | null>(order);
  const [isFulfilling, setIsFulfilling] = useState(false);
  const [isUpdatingPayment, setIsUpdatingPayment] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    setCurrentOrder(order);
    setSuccessMessage(null);
  }, [order]);

  if (!currentOrder) return null;

  const customerName = currentOrder.customer
    ? `${currentOrder.customer.firstName || ''} ${currentOrder.customer.lastName || ''}`.trim() || currentOrder.customer.email || 'Guest'
    : currentOrder.email || 'Guest';

  const isFulfilled = currentOrder.fulfillmentStatus === 'FULFILLED';

  const handleUpdateStatus = async (newStatus: 'FULFILLED' | 'UNFULFILLED' | 'PARTIAL') => {
    if (newStatus === (currentOrder.fulfillmentStatus || 'UNFULFILLED')) return;
    setIsFulfilling(true);
    try {
      const res = await ordersApi.updateFulfillmentStatus(currentOrder.id, newStatus);
      setCurrentOrder(res.order);
      setSuccessMessage(`Order #${res.order.orderNumber} fulfillment updated to ${newStatus}!`);
      if (onOrderUpdated) {
        onOrderUpdated(res.order);
      }
    } catch (err: any) {
      console.error('Failed to update fulfillment:', err);
    } finally {
      setIsFulfilling(false);
    }
  };

  const handleUpdatePaymentStatus = async (newStatus: 'PAID' | 'PENDING' | 'REFUNDED') => {
    if (newStatus === currentOrder.financialStatus) return;
    setIsUpdatingPayment(true);
    try {
      const res = await ordersApi.updateFinancialStatus(currentOrder.id, newStatus);
      setCurrentOrder(res.order);
      setSuccessMessage(`Order #${res.order.orderNumber} payment updated to ${newStatus}!`);
      if (onOrderUpdated) {
        onOrderUpdated(res.order);
      }
    } catch (err: any) {
      console.error('Failed to update payment status:', err);
    } finally {
      setIsUpdatingPayment(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <h2 className="text-xl font-bold tracking-tight">
              Order {currentOrder.shopifyOrderName || `#${currentOrder.orderNumber}`}
            </h2>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                currentOrder.financialStatus === 'PAID'
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                  : currentOrder.financialStatus === 'REFUNDED'
                  ? 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                  : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
              }`}
            >
              {currentOrder.financialStatus}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                currentOrder.fulfillmentStatus === 'FULFILLED'
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                  : currentOrder.fulfillmentStatus === 'PARTIAL'
                  ? 'bg-sky-500/20 text-sky-400 border-sky-500/30'
                  : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
              }`}
            >
              {currentOrder.fulfillmentStatus || 'UNFULFILLED'}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {successMessage && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-semibold">{successMessage}</span>
            </div>
          )}

          {/* Metadata Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Customer Details */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-2 mb-2 text-slate-700 font-semibold text-xs uppercase tracking-wider">
                <User className="w-4 h-4 text-emerald-600" />
                Customer Information
              </div>
              <p className="font-bold text-slate-900 text-base">{customerName}</p>
              <p className="text-xs text-slate-600 mt-1">{currentOrder.email || currentOrder.customer?.email || 'No email provided'}</p>
              <p className="text-xs text-slate-600 mt-0.5">{currentOrder.customer?.phone || 'No phone provided'}</p>
              {currentOrder.customer?.shopifyCustomerId && (
                <p className="text-[11px] font-mono text-slate-400 mt-2">
                  Shopify Customer ID: {currentOrder.customer.shopifyCustomerId}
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
                  <code className="bg-slate-200 px-1 py-0.5 rounded text-[11px] font-mono text-slate-900">{currentOrder.shopifyOrderId}</code>
                </p>
                <p className="text-slate-600">
                  <span className="font-semibold text-slate-700">Origin Store:</span>{' '}
                  {currentOrder.store?.shopDomain || 'quickstart-example.myshopify.com'}
                </p>
                <p className="text-slate-600">
                  <span className="font-semibold text-slate-700">Source:</span>{' '}
                  <span className="font-medium text-emerald-700">{currentOrder.source}</span>
                </p>
                <p className="text-slate-600">
                  <span className="font-semibold text-slate-700">Processed At:</span>{' '}
                  {currentOrder.processedAt ? new Date(currentOrder.processedAt).toLocaleString() : 'N/A'}
                </p>
              </div>
            </div>
          </div>

          {/* Line Items Table */}
          <div>
            <div className="flex items-center gap-2 mb-3 text-slate-800 font-semibold text-sm">
              <Package className="w-4 h-4 text-emerald-600" />
              Order Items ({currentOrder.items?.length || 0})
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
                  {currentOrder.items && currentOrder.items.length > 0 ? (
                    currentOrder.items.map((item, idx) => (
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
            <div className="w-full sm:w-64 flex justify-between text-slate-600">
              <span>Subtotal:</span>
              <span className="font-medium text-slate-800">₹{Number(currentOrder.subtotalPrice).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="w-full sm:w-64 flex justify-between text-slate-600">
              <span>Shipping:</span>
              <span className="font-medium text-slate-800">₹{Number(currentOrder.totalShipping).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="w-full sm:w-64 flex justify-between text-slate-600">
              <span>Taxes:</span>
              <span className="font-medium text-slate-800">₹{Number(currentOrder.totalTax).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
            {Number(currentOrder.totalDiscounts) > 0 && (
              <div className="w-full sm:w-64 flex justify-between text-rose-600">
                <span>Discounts:</span>
                <span>-₹{Number(currentOrder.totalDiscounts).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
              </div>
            )}
            <div className="w-full sm:w-64 pt-2 border-t border-slate-300 flex justify-between text-sm font-bold text-slate-900">
              <span>Total Amount:</span>
              <span className="text-emerald-700 text-base">₹{Number(currentOrder.totalPrice).toLocaleString('en-IN', { minimumFractionDigits: 2 })} {currentOrder.currency || 'INR'}</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-4 bg-slate-100 border-t border-slate-200 flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row flex-wrap items-start sm:items-center gap-3 sm:gap-6">
            {/* Payment Status Switcher */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-600 flex items-center gap-1.5 shrink-0">
                <CreditCard className="w-3.5 h-3.5 text-slate-500" />
                Payment:
              </span>
              <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 shadow-2xs">
                <button
                  type="button"
                  onClick={() => handleUpdatePaymentStatus('PENDING')}
                  disabled={isUpdatingPayment}
                  className={`px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold rounded-md transition-all cursor-pointer ${
                    currentOrder.financialStatus === 'PENDING'
                      ? 'bg-amber-100 text-amber-800 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  Pending
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdatePaymentStatus('PAID')}
                  disabled={isUpdatingPayment}
                  className={`px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold rounded-md transition-all cursor-pointer ${
                    currentOrder.financialStatus === 'PAID'
                      ? 'bg-emerald-100 text-emerald-800 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  Paid
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdatePaymentStatus('REFUNDED')}
                  disabled={isUpdatingPayment}
                  className={`px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold rounded-md transition-all cursor-pointer ${
                    currentOrder.financialStatus === 'REFUNDED'
                      ? 'bg-rose-100 text-rose-800 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  Refunded
                </button>
              </div>
              {isUpdatingPayment && <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />}
            </div>

            {/* Fulfillment Status Switcher */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-600 flex items-center gap-1.5 shrink-0">
                <Truck className="w-3.5 h-3.5 text-slate-500" />
                Fulfillment:
              </span>
              <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 shadow-2xs">
                <button
                  type="button"
                  onClick={() => handleUpdateStatus('UNFULFILLED')}
                  disabled={isFulfilling}
                  className={`px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold rounded-md transition-all cursor-pointer ${
                    (currentOrder.fulfillmentStatus || 'UNFULFILLED') === 'UNFULFILLED'
                      ? 'bg-amber-100 text-amber-800 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  Unfulfilled
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdateStatus('PARTIAL')}
                  disabled={isFulfilling}
                  className={`px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold rounded-md transition-all cursor-pointer ${
                    currentOrder.fulfillmentStatus === 'PARTIAL'
                      ? 'bg-sky-100 text-sky-800 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  Partial
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdateStatus('FULFILLED')}
                  disabled={isFulfilling}
                  className={`px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold rounded-md transition-all cursor-pointer ${
                    currentOrder.fulfillmentStatus === 'FULFILLED'
                      ? 'bg-emerald-100 text-emerald-800 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  Fulfilled
                </button>
              </div>
              {isFulfilling && <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />}
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-full xl:w-auto px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer shrink-0"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
};
