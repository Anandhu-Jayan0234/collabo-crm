import React from 'react';
import { 
  ShoppingBag, 
  BarChart3, 
  Activity, 
  BookOpen, 
  LogOut, 
  User as UserIcon, 
  Store,
  Layers,
  ChevronRight
} from 'lucide-react';
import { User } from '../types';

interface SidebarProps {
  activeTab: 'orders' | 'stats' | 'webhooks' | 'docs';
  setActiveTab: (tab: 'orders' | 'stats' | 'webhooks' | 'docs') => void;
  user: User | null;
  onLogout: () => void;
  onOpenAuth: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  user,
  onLogout,
  onOpenAuth,
}) => {
  const navItems = [
    {
      id: 'orders' as const,
      label: 'Orders',
      description: 'Manage & filter orders',
      icon: ShoppingBag,
    },
    {
      id: 'stats' as const,
      label: 'Analytics',
      description: 'Revenue & metrics',
      icon: BarChart3,
    },
    {
      id: 'webhooks' as const,
      label: 'Webhooks & Sync',
      description: 'HMAC & event monitor',
      icon: Activity,
    },
    {
      id: 'docs' as const,
      label: 'Documentation',
      description: 'API scopes & schema',
      icon: BookOpen,
    },
  ];

  return (
    <aside className="w-64 bg-slate-900 text-white flex flex-col flex-shrink-0 border-r border-slate-800 select-none">
      {/* Brand & Store Header */}
      <div className="p-5 border-b border-slate-800">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center text-slate-950 shadow-lg shadow-emerald-500/20 font-bold">
            <Layers className="w-5 h-5 text-slate-950" />
          </div>
          <div className="min-w-0">
            <h1 className="font-bold text-base tracking-tight text-white truncate">
              Collabo CRM
            </h1>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="text-[11px] text-slate-400 font-mono truncate max-w-[130px]">
                demo.myshopify.com
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Navigation Items */}
      <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
        <div className="px-3 pb-1 pt-2">
          <span className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
            Menu
          </span>
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all group ${
                isActive
                  ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20 font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center space-x-3 min-w-0">
                <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-slate-950' : 'text-slate-400 group-hover:text-white'}`} />
                <span className="truncate">{item.label}</span>
              </div>
              <ChevronRight
                className={`w-3.5 h-3.5 transition-transform ${
                  isActive ? 'text-slate-950 opacity-100' : 'text-slate-600 opacity-0 group-hover:opacity-100'
                }`}
              />
            </button>
          );
        })}
      </nav>

      {/* Shopify Integration Card */}
      <div className="p-3 mx-3 mb-3 rounded-xl bg-slate-800/60 border border-slate-700/60">
        <div className="flex items-center space-x-2 text-slate-300 text-xs font-medium mb-1">
          <Store className="w-3.5 h-3.5 text-emerald-400" />
          <span>Shopify Admin API</span>
        </div>
        <p className="text-[11px] text-slate-400 leading-relaxed">
          Admin API <code className="text-emerald-400 bg-slate-900 px-1 py-0.5 rounded font-mono text-[10px]">2024-01</code> connected with HMAC webhook verification.
        </p>
      </div>

      {/* User Profile / Auth Footer */}
      <div className="p-3 border-t border-slate-800 bg-slate-950/40">
        {user ? (
          <div className="flex items-center justify-between p-2 rounded-xl bg-slate-800/40 border border-slate-700/50">
            <div className="flex items-center space-x-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center font-bold text-xs flex-shrink-0">
                {user.name ? user.name.charAt(0).toUpperCase() : 'A'}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-200 truncate">{user.name}</p>
                <p className="text-[10px] text-slate-400 truncate">{user.email}</p>
              </div>
            </div>
            <button
              onClick={onLogout}
              title="Sign Out"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-700/50 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={onOpenAuth}
            className="w-full flex items-center justify-center space-x-2 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors"
          >
            <UserIcon className="w-4 h-4 text-emerald-400" />
            <span>Sign In to CRM</span>
          </button>
        )}
      </div>
    </aside>
  );
};
