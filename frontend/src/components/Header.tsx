import React from 'react';
import { RefreshCw, PlusCircle } from 'lucide-react';

interface HeaderProps {
  activeTab: 'orders' | 'stats' | 'webhooks' | 'docs';
  openCreateModal: () => void;
  triggerSync: () => void;
  isSyncing: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  openCreateModal,
  triggerSync,
  isSyncing,
}) => {
  const getTabInfo = () => {
    switch (activeTab) {
      case 'orders':
        return {
          title: 'Order Management',
          subtitle: 'View, search, filter, and synchronize Shopify orders',
        };
      case 'stats':
        return {
          title: 'Analytics & Insights',
          subtitle: 'Real-time order performance, settlement metrics, and revenue',
        };
      case 'webhooks':
        return {
          title: 'Webhooks & Event Monitor',
          subtitle: 'Verify HMAC signatures, inspect logs, and test idempotent delivery',
        };
      case 'docs':
        return {
          title: 'API Scopes & Architecture',
          subtitle: 'Shopify Admin API scopes, database schema, and deployment reference',
        };
      default:
        return { title: 'Dashboard', subtitle: '' };
    }
  };

  const { title, subtitle } = getTabInfo();

  return (
    <header className="bg-white border-b border-slate-200 px-6 py-4 sticky top-0 z-20 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Title & Subtitle */}
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">{title}</h2>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-3">
          <button
            onClick={triggerSync}
            disabled={isSyncing}
            className="inline-flex items-center px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 transition-colors disabled:opacity-50"
            title="Import recent orders from Shopify Admin API"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 text-emerald-600 ${isSyncing ? 'animate-spin' : ''}`} />
            {isSyncing ? 'Syncing...' : 'Sync Shopify'}
          </button>

          <button
            onClick={openCreateModal}
            className="inline-flex items-center px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm shadow-emerald-600/20 transition-all active:scale-95"
          >
            <PlusCircle className="w-4 h-4 mr-1.5 text-white" />
            Create Order
          </button>
        </div>
      </div>
    </header>
  );
};
