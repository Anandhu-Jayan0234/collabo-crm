import React, { useState, useEffect, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { StatsOverview } from './components/StatsOverview';
import { OrdersTable } from './components/OrdersTable';
import { OrderDetailsModal } from './components/OrderDetailsModal';
import { CreateOrderModal } from './components/CreateOrderModal';
import { WebhookLogsView } from './components/WebhookLogsView';
import { DocumentationView } from './components/DocumentationView';
import { AuthModal } from './components/AuthModal';
import { ordersApi, authApi } from './services/api';
import { Order, OrderStats, User } from './types';
import { CheckCircle, AlertCircle } from 'lucide-react';

export function App() {
  const [activeTab, setActiveTab] = useState<'orders' | 'stats' | 'webhooks' | 'docs'>('orders');

  // Orders State
  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);

  // Filters State
  const [search, setSearch] = useState('');
  const [financialStatus, setFinancialStatus] = useState('ALL');
  const [fulfillmentStatus, setFulfillmentStatus] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortBy, setSortBy] = useState('processedAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Stats State
  const [stats, setStats] = useState<OrderStats | null>(null);
  const [isLoadingStats, setIsLoadingStats] = useState(false);

  // Modals & UI State
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // User Auth State
  const [user, setUser] = useState<User | null>({
    id: 'user-admin',
    name: 'Collabo Admin',
    email: 'admin@collabo.crm',
    role: 'ADMIN',
  });

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Fetch Orders
  const fetchOrders = useCallback(async () => {
    setIsLoadingOrders(true);
    try {
      const res = await ordersApi.getOrders({
        page,
        limit,
        search: search.trim() || undefined,
        financialStatus: financialStatus !== 'ALL' ? financialStatus : undefined,
        fulfillmentStatus: fulfillmentStatus !== 'ALL' ? fulfillmentStatus : undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        sortBy,
        sortOrder,
      });
      setOrders(res.data);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
    } catch (err) {
      console.error('Failed to fetch orders:', err);
    } finally {
      setIsLoadingOrders(false);
    }
  }, [page, limit, search, financialStatus, fulfillmentStatus, startDate, endDate, sortBy, sortOrder]);

  // Fetch Stats
  const fetchStats = useCallback(async () => {
    setIsLoadingStats(true);
    try {
      const data = await ordersApi.getStats();
      setStats(data);
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    } finally {
      setIsLoadingStats(false);
    }
  }, []);

  // Initial Data Load
  useEffect(() => {
    fetchOrders();
    fetchStats();
  }, [fetchOrders, fetchStats]);

  // Check Current User
  useEffect(() => {
    authApi.getMe()
      .then((u) => setUser(u))
      .catch(() => {
        // Fallback demo user
      });
  }, []);

  // Handle Shopify Sync
  const handleSyncShopify = async () => {
    setIsSyncing(true);
    try {
      const res = await ordersApi.syncShopify();
      showToast(res.message || 'Orders synchronized from Shopify!');
      fetchOrders();
      fetchStats();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Sync failed', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  // Reset Filters
  const handleResetFilters = () => {
    setSearch('');
    setFinancialStatus('ALL');
    setFulfillmentStatus('ALL');
    setStartDate('');
    setEndDate('');
    setSortBy('processedAt');
    setSortOrder('desc');
    setPage(1);
  };

  const handleLogout = () => {
    authApi.logout();
    setUser(null);
    showToast('Signed out successfully');
  };

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 font-sans overflow-hidden">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 duration-200">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold ${
              toast.type === 'success'
                ? 'bg-slate-900 text-white border-emerald-500/50'
                : 'bg-rose-900 text-white border-rose-500/50'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Side Menu Bar */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        user={user}
        onLogout={handleLogout}
        onOpenAuth={() => setIsAuthModalOpen(true)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Top Header */}
        <Header
          activeTab={activeTab}
          openCreateModal={() => setIsCreateModalOpen(true)}
          triggerSync={handleSyncShopify}
          isSyncing={isSyncing}
        />

        {/* Dynamic Views */}
        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* TAB 1: Orders CRM */}
          {activeTab === 'orders' && (
            <div className="space-y-6">
              <StatsOverview stats={stats} isLoading={isLoadingStats} />
              <OrdersTable
                orders={orders}
                total={total}
                page={page}
                limit={limit}
                totalPages={totalPages}
                isLoading={isLoadingOrders}
                search={search}
                setSearch={(val) => {
                  setSearch(val);
                  setPage(1);
                }}
                financialStatus={financialStatus}
                setFinancialStatus={(val) => {
                  setFinancialStatus(val);
                  setPage(1);
                }}
                fulfillmentStatus={fulfillmentStatus}
                setFulfillmentStatus={(val) => {
                  setFulfillmentStatus(val);
                  setPage(1);
                }}
                startDate={startDate}
                setStartDate={(val) => {
                  setStartDate(val);
                  setPage(1);
                }}
                endDate={endDate}
                setEndDate={(val) => {
                  setEndDate(val);
                  setPage(1);
                }}
                sortBy={sortBy}
                setSortBy={setSortBy}
                sortOrder={sortOrder}
                setSortOrder={setSortOrder}
                onPageChange={setPage}
                onLimitChange={(l) => {
                  setLimit(l);
                  setPage(1);
                }}
                onSelectOrder={setSelectedOrder}
                onResetFilters={handleResetFilters}
              />
            </div>
          )}

          {/* TAB 2: Full Analytics Dashboard */}
          {activeTab === 'stats' && (
            <div className="space-y-6">
              <StatsOverview stats={stats} isLoading={isLoadingStats} />

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Payment Status Breakdown
                  </h4>
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-slate-600">Paid</span>
                      <span className="text-emerald-600 font-bold">{stats?.financialStatusBreakdown.paid || 0}</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2">
                      <div
                        className="bg-emerald-500 h-2 rounded-full"
                        style={{
                          width: `${stats?.totalOrders ? ((stats.financialStatusBreakdown.paid / stats.totalOrders) * 100).toFixed(0) : 0}%`,
                        }}
                      ></div>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-slate-600">Pending</span>
                      <span className="text-amber-600 font-bold">{stats?.financialStatusBreakdown.pending || 0}</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2">
                      <div
                        className="bg-amber-500 h-2 rounded-full"
                        style={{
                          width: `${stats?.totalOrders ? ((stats.financialStatusBreakdown.pending / stats.totalOrders) * 100).toFixed(0) : 0}%`,
                        }}
                      ></div>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-slate-600">Refunded</span>
                      <span className="text-rose-600 font-bold">{stats?.financialStatusBreakdown.refunded || 0}</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2">
                      <div
                        className="bg-rose-500 h-2 rounded-full"
                        style={{
                          width: `${stats?.totalOrders ? ((stats.financialStatusBreakdown.refunded / stats.totalOrders) * 100).toFixed(0) : 0}%`,
                        }}
                      ></div>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Connected Store
                  </h4>
                  <div className="space-y-2 text-xs text-slate-600">
                    <p><span className="font-semibold text-slate-700">Domain:</span> demo.myshopify.com</p>
                    <p><span className="font-semibold text-slate-700">API Version:</span> 2024-01</p>
                    <p><span className="font-semibold text-slate-700">Status:</span> <span className="text-emerald-600 font-bold">Active & Synced</span></p>
                    <p><span className="font-semibold text-slate-700">Currency:</span> INR (₹)</p>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Quick Operations
                  </h4>
                  <div className="space-y-2">
                    <button
                      onClick={() => setIsCreateModalOpen(true)}
                      className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-colors shadow-xs"
                    >
                      + Create New Order
                    </button>
                    <button
                      onClick={handleSyncShopify}
                      disabled={isSyncing}
                      className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-semibold rounded-xl transition-colors disabled:opacity-50"
                    >
                      Sync All Shopify Orders
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Webhooks & Idempotency Monitor */}
          {activeTab === 'webhooks' && <WebhookLogsView />}

          {/* TAB 4: API Scopes & Documentation */}
          {activeTab === 'docs' && <DocumentationView />}
        </main>
      </div>

      {/* Modals */}
      <OrderDetailsModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
      />

      <CreateOrderModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onOrderCreated={() => {
          showToast('Order created and synchronized with Shopify!');
          fetchOrders();
          fetchStats();
        }}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={(u) => {
          setUser(u);
          showToast(`Welcome back, ${u.name}!`);
        }}
      />
    </div>
  );
}

export default App;
