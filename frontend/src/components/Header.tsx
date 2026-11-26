import React from 'react';
import { RefreshCw, PlusCircle, Menu } from 'lucide-react';

interface HeaderProps {
  activeTab: 'orders' | 'webhooks';
  openCreateModal: () => void;
  triggerSync: () => void;
  isSyncing: boolean;
  onOpenMobileNav?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  openCreateModal,
  triggerSync,
  isSyncing,
  onOpenMobileNav,
}) => {
  const getTabInfo = () => {
    switch (activeTab) {
      case 'orders':
        return {
          title: 'Order Management',
          subtitle: 'View, search, filter, and synchronize Shopify orders',
        };
      case 'webhooks':
        return {
          title: 'Webhooks & Event Monitor',
          subtitle: 'Verify HMAC signatures, inspect logs, and test idempotent delivery',
        };
      default:
        return { title: 'Order Management', subtitle: '' };
    }
  };

  const { title, subtitle } = getTabInfo();

  return (
    <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 sm:py-4 sticky top-0 z-20 shadow-xs">
      <div className="flex items-center justify-between gap-3">
        {/* Title, Subtitle, & Mobile Menu Toggle */}
        <div className="flex items-center gap-2.5 min-w-0">
          {onOpenMobileNav && (
            <button
              type="button"
              onClick={onOpenMobileNav}
              className="lg:hidden p-2 -ml-1 rounded-xl text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors shrink-0"
              title="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
          <div className="min-w-0">
            <h2 className="text-base sm:text-xl font-bold text-slate-900 tracking-tight truncate">{title}</h2>
            <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 truncate hidden xs:block">{subtitle}</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-1.5 sm:space-x-3 shrink-0">
          <button
            onClick={triggerSync}
            disabled={isSyncing}
            className="inline-flex items-center p-2 sm:px-3.5 sm:py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 transition-colors disabled:opacity-50"
            title="Import recent orders from Shopify Admin API"
          >
            <RefreshCw className={`w-3.5 h-3.5 sm:mr-1.5 text-emerald-600 ${isSyncing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">{isSyncing ? 'Syncing...' : 'Sync Shopify'}</span>
          </button>

          <button
            onClick={openCreateModal}
            className="inline-flex items-center px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm shadow-emerald-600/20 transition-all active:scale-95 shrink-0"
          >
            <PlusCircle className="w-4 h-4 sm:mr-1.5 text-white" />
            <span className="hidden xs:inline">Create Order</span>
            <span className="xs:hidden">New</span>
          </button>
        </div>
      </div>
    </header>
  );
};
