import React, { useState, useEffect, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { StatsOverview } from './components/StatsOverview';
import { OrdersTable } from './components/OrdersTable';
import { OrderDetailsModal } from './components/OrderDetailsModal';
import { CreateOrderModal } from './components/CreateOrderModal';
import { WebhookLogsView } from './components/WebhookLogsView';
import { AuthModal } from './components/AuthModal';
import { ordersApi, authApi } from './services/api';
import { Order, OrderStats, User } from './types';
import { CheckCircle, AlertCircle } from 'lucide-react';

export function App() {
  const [activeTab, setActiveTab] = useState<'orders' | 'webhooks'>('orders');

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

  // Statistics State
  const [stats, setStats] = useState<OrderStats | null>(null);
  const [isLoadingStats, setIsLoadingStats] = useState(false);

  // Modals & UI State
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // User Auth State - null by default when token is missing
  const [user, setUser] = useState<User | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Fetch Orders
  const fetchOrders = useCallback(async () => {
    setIsLoadingOrders(true);
    try {
      // Convert local date inputs (YYYY-MM-DD) into full UTC ISO boundaries matching the user's local timezone
      let startIso: string | undefined;
      let endIso: string | undefined;

      if (startDate) {
        const d = new Date(`${startDate}T00:00:00`);
        if (!isNaN(d.getTime())) {
          startIso = d.toISOString();
        }
      }
      if (endDate) {
        const d = new Date(`${endDate}T23:59:59.999`);
        if (!isNaN(d.getTime())) {
          endIso = d.toISOString();
        }
      }

      const res = await ordersApi.getOrders({
        page,
        limit,
        search: search.trim() || undefined,
        financialStatus: financialStatus !== 'ALL' ? financialStatus : undefined,
        fulfillmentStatus: fulfillmentStatus !== 'ALL' ? fulfillmentStatus : undefined,
        startDate: startIso,
        endDate: endIso,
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

  // Fetch Statistics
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

  // Check Current User Auth Token
  useEffect(() => {
    const token = localStorage.getItem('crm_token');
    if (!token) {
      setUser(null);
      return;
    }

    authApi.getMe()
      .then((u) => setUser(u))
      .catch(() => {
        setUser(null);
        localStorage.removeItem('crm_token');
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
        <div className="fixed bottom-4 sm:bottom-6 right-4 sm:right-6 left-4 sm:left-auto z-50 animate-in slide-in-from-bottom-5 duration-200">
          <div
            className={`flex items-center justify-center sm:justify-start gap-2.5 px-4 py-3 rounded-xl shadow-xl border text-xs font-semibold ${toast.type === 'success'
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

      {/* Mobile Drawer Overlay Backdrop */}
      {isMobileNavOpen && (
        <div
          onClick={() => setIsMobileNavOpen(false)}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-40 lg:hidden animate-in fade-in duration-200"
        />
      )}

      {/* Side Menu Bar (Desktop permanent, Mobile slide-over drawer) */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={(tab) => {
          setActiveTab(tab);
          setIsMobileNavOpen(false);
        }}
        user={user}
        onLogout={handleLogout}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        isOpenMobile={isMobileNavOpen}
        onCloseMobile={() => setIsMobileNavOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Top Header */}
        <Header
          activeTab={activeTab}
          openCreateModal={() => setIsCreateModalOpen(true)}
          triggerSync={handleSyncShopify}
          isSyncing={isSyncing}
          onOpenMobileNav={() => setIsMobileNavOpen(true)}
        />

        {/* Dynamic Views */}
        <main className="flex-1 p-3.5 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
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

          {/* TAB 2: Webhooks & Idempotency Monitor */}
          {activeTab === 'webhooks' && <WebhookLogsView />}
        </main>
      </div>

      {/* Modals */}
      <OrderDetailsModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onOrderUpdated={(updated) => {
          setSelectedOrder(updated);
          fetchOrders();
          fetchStats();
          const statusText = (updated.fulfillmentStatus || 'UNFULFILLED').toLowerCase();
          // showToast(`Order #${updated.orderNumber} marked as ${statusText}!`);
        }}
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
