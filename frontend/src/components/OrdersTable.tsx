import React from 'react';
import { Search, Filter, ArrowUpDown, ChevronLeft, ChevronRight, Eye, Calendar, RotateCcw } from 'lucide-react';
import { Order } from '../types';

interface OrdersTableProps {
  orders: Order[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  isLoading: boolean;
  search: string;
  setSearch: (v: string) => void;
  financialStatus: string;
  setFinancialStatus: (v: string) => void;
  fulfillmentStatus: string;
  setFulfillmentStatus: (v: string) => void;
  startDate: string;
  setStartDate: (v: string) => void;
  endDate: string;
  setEndDate: (v: string) => void;
  sortBy: string;
  setSortBy: (v: string) => void;
  sortOrder: 'asc' | 'desc';
  setSortOrder: (v: 'asc' | 'desc') => void;
  onPageChange: (newPage: number) => void;
  onLimitChange: (newLimit: number) => void;
  onSelectOrder: (order: Order) => void;
  onResetFilters: () => void;
}

export const OrdersTable: React.FC<OrdersTableProps> = ({
  orders,
  total,
  page,
  limit,
  totalPages,
  isLoading,
  search,
  setSearch,
  financialStatus,
  setFinancialStatus,
  fulfillmentStatus,
  setFulfillmentStatus,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  sortBy,
  setSortBy,
  sortOrder,
  setSortOrder,
  onPageChange,
  onLimitChange,
  onSelectOrder,
  onResetFilters,
}) => {
  const getFinancialBadge = (status: string) => {
    switch (status?.toUpperCase()) {
      case 'PAID':
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 border border-emerald-200">Paid</span>;
      case 'PENDING':
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 border border-amber-200">Pending</span>;
      case 'REFUNDED':
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-100 text-rose-800 border border-rose-200">Refunded</span>;
      case 'PARTIALLY_PAID':
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200">Partially Paid</span>;
      default:
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800 border border-slate-200">{status || 'Unknown'}</span>;
    }
  };

  const getFulfillmentBadge = (status?: string | null) => {
    switch (status?.toUpperCase()) {
      case 'FULFILLED':
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-teal-100 text-teal-800 border border-teal-200">Fulfilled</span>;
      case 'PARTIAL':
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200">Partial</span>;
      case 'UNFULFILLED':
      default:
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">Unfulfilled</span>;
    }
  };

  const toggleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Search and Filters Header */}
      <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/50 space-y-4">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          {/* Search Input */}
          <div className="relative flex-1 max-w-lg">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by order #, customer name, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
            />
          </div>

          {/* Quick Filter Selects */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
            {/* Financial Status */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-1.5">
              <span className="text-[11px] sm:text-xs font-medium text-slate-500">Payment:</span>
              <select
                value={financialStatus}
                onChange={(e) => setFinancialStatus(e.target.value)}
                className="text-xs font-medium rounded-lg border border-slate-300 py-1.5 px-2 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 w-full sm:w-auto"
              >
                <option value="ALL">All Payments</option>
                <option value="PAID">Paid</option>
                <option value="PENDING">Pending</option>
                <option value="REFUNDED">Refunded</option>
              </select>
            </div>

            {/* Fulfillment Status */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-1.5">
              <span className="text-[11px] sm:text-xs font-medium text-slate-500">Fulfillment:</span>
              <select
                value={fulfillmentStatus}
                onChange={(e) => setFulfillmentStatus(e.target.value)}
                className="text-xs font-medium rounded-lg border border-slate-300 py-1.5 px-2 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 w-full sm:w-auto"
              >
                <option value="ALL">All Fulfillments</option>
                <option value="FULFILLED">Fulfilled</option>
                <option value="UNFULFILLED">Unfulfilled</option>
                <option value="PARTIAL">Partial</option>
              </select>
            </div>

            {/* Reset Filters */}
            {(search || financialStatus !== 'ALL' || fulfillmentStatus !== 'ALL' || startDate || endDate) && (
              <button
                onClick={onResetFilters}
                className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1 text-xs text-slate-500 hover:text-slate-800 px-2 py-1.5 rounded hover:bg-slate-200 transition-colors"
                title="Reset all filters"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Date Filter & Sort Controls Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-200/60 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="flex items-center gap-1 font-medium text-slate-500 shrink-0">
              <Calendar className="w-3.5 h-3.5 text-slate-400" /> Date Range:
            </span>
            <div className="flex items-center gap-1.5 flex-1 sm:flex-initial">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="border border-slate-300 rounded px-2 py-1 bg-white text-slate-700 focus:outline-none focus:border-emerald-500 flex-1 sm:flex-initial text-xs"
                placeholder="From"
              />
              <span className="text-slate-400 text-xs">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="border border-slate-300 rounded px-2 py-1 bg-white text-slate-700 focus:outline-none focus:border-emerald-500 flex-1 sm:flex-initial text-xs"
                placeholder="To"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-slate-500">Sort:</span>
            <button
              onClick={() => toggleSort('processedAt')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded border transition-colors ${
                sortBy === 'processedAt' ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-semibold' : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              Date {sortBy === 'processedAt' ? (sortOrder === 'asc' ? '↑' : '↓') : ''}
            </button>
            <button
              onClick={() => toggleSort('totalPrice')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded border transition-colors ${
                sortBy === 'totalPrice' ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-semibold' : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              Amount {sortBy === 'totalPrice' ? (sortOrder === 'asc' ? '↑' : '↓') : ''}
            </button>
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-100/75 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
              <th className="py-3 px-4">Order</th>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4">Payment</th>
              <th className="py-3 px-4">Fulfillment</th>
              <th className="py-3 px-4 text-right">Total Amount</th>
              <th className="py-3 px-4 text-center">Items</th>
              <th className="py-3 px-4 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {isLoading ? (
              [1, 2, 3, 4, 5].map((i) => (
                <tr key={i} className="animate-pulse">
                  <td className="py-4 px-4"><div className="h-4 bg-slate-200 rounded w-16"></div></td>
                  <td className="py-4 px-4"><div className="h-4 bg-slate-200 rounded w-24"></div></td>
                  <td className="py-4 px-4"><div className="h-4 bg-slate-200 rounded w-32"></div></td>
                  <td className="py-4 px-4"><div className="h-5 bg-slate-200 rounded-full w-14"></div></td>
                  <td className="py-4 px-4"><div className="h-5 bg-slate-200 rounded-full w-16"></div></td>
                  <td className="py-4 px-4 text-right"><div className="h-4 bg-slate-200 rounded w-16 ml-auto"></div></td>
                  <td className="py-4 px-4 text-center"><div className="h-4 bg-slate-200 rounded w-8 mx-auto"></div></td>
                  <td className="py-4 px-4 text-center"><div className="h-7 bg-slate-200 rounded w-16 mx-auto"></div></td>
                </tr>
              ))
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-slate-500">
                  <p className="text-base font-semibold text-slate-700">No orders found</p>
                  <p className="text-xs text-slate-400 mt-1">Try adjusting your search criteria or click 'Sync Shopify' to import orders.</p>
                </td>
              </tr>
            ) : (
              orders.map((order) => {
                const customerName = order.customer
                  ? `${order.customer.firstName || ''} ${order.customer.lastName || ''}`.trim() || order.customer.email || 'Guest'
                  : order.email || 'Guest';

                const formattedDate = order.processedAt
                  ? new Date(order.processedAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : new Date(order.createdAt).toLocaleDateString('en-US');

                return (
                  <tr
                    key={order.id}
                    className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
                    onClick={() => onSelectOrder(order)}
                  >
                    <td className="py-3.5 px-4 font-semibold text-slate-900 flex items-center gap-1.5">
                      <span className="text-emerald-700 font-mono">{order.shopifyOrderName || `#${order.orderNumber}`}</span>
                      {order.source === 'CRM_CREATED' && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-normal">
                          CRM
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {formattedDate}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-900 leading-tight">{customerName}</p>
                      {order.email && <p className="text-xs text-slate-400 truncate max-w-[180px]">{order.email}</p>}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {getFinancialBadge(order.financialStatus)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {getFulfillmentBadge(order.fulfillmentStatus)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-slate-900 whitespace-nowrap">
                      ₹{Number(order.totalPrice).toLocaleString('en-IN', { minimumFractionDigits: 2 })}{' '}
                      <span className="text-[10px] font-normal text-slate-400">{order.currency || 'INR'}</span>
                    </td>
                    <td className="py-3.5 px-4 text-center text-xs text-slate-500">
                      {order.items?.length || 1}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectOrder(order);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-md shadow-xs transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5 text-slate-500" />
                        View
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="p-4 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <span>Rows per page:</span>
          <select
            value={limit}
            onChange={(e) => onLimitChange(Number(e.target.value))}
            className="border border-slate-300 rounded px-2 py-1 bg-white focus:outline-none"
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
          <span className="text-slate-400">|</span>
          <span>
            Showing <strong className="text-slate-900">{total > 0 ? (page - 1) * limit + 1 : 0}</strong> to{' '}
            <strong className="text-slate-900">{Math.min(page * limit, total)}</strong> of{' '}
            <strong className="text-slate-900">{total}</strong> orders
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            className="p-1.5 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-2 font-medium">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            className="p-1.5 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
