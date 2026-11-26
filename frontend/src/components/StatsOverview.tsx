import React from 'react';
import { IndianRupee, ShoppingCart, CheckCircle, Clock } from 'lucide-react';
import { OrderStats } from '../types';

interface StatsOverviewProps {
  stats: OrderStats | null;
  isLoading: boolean;
}

export const StatsOverview: React.FC<StatsOverviewProps> = ({ stats, isLoading }) => {
  if (isLoading || !stats) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 bg-white rounded-xl shadow-xs border border-slate-200 animate-pulse p-5">
            <div className="h-4 bg-slate-200 rounded w-1/3 mb-3"></div>
            <div className="h-7 bg-slate-200 rounded w-2/3"></div>
          </div>
        ))}
      </div>
    );
  }

  const formatINR = (val: number) => {
    return `₹${Number(val || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const cards = [
    {
      title: 'Total Revenue',
      value: formatINR(stats.totalRevenue),
      subtitle: `Avg. Order ${formatINR(stats.averageOrderValue)}`,
      icon: IndianRupee,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
      border: 'border-emerald-200',
    },
    {
      title: 'Total Orders',
      value: stats.totalOrders.toLocaleString('en-IN'),
      subtitle: 'Synchronized with Shopify',
      icon: ShoppingCart,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
      border: 'border-blue-200',
    },
    {
      title: 'Paid Orders',
      value: stats.financialStatusBreakdown.paid.toLocaleString('en-IN'),
      subtitle: `${stats.totalOrders > 0 ? ((stats.financialStatusBreakdown.paid / stats.totalOrders) * 100).toFixed(0) : 0}% settlement rate`,
      icon: CheckCircle,
      color: 'text-teal-600',
      bg: 'bg-teal-50',
      border: 'border-teal-200',
    },
    {
      title: 'Pending & Refunded',
      value: `${stats.financialStatusBreakdown.pending} / ${stats.financialStatusBreakdown.refunded}`,
      subtitle: 'Pending / Refunded',
      icon: Clock,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
      border: 'border-amber-200',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <div
            key={idx}
            className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs hover:shadow-sm transition-shadow relative overflow-hidden"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{card.title}</p>
                <h3 className="text-2xl font-bold text-slate-900 mt-1">{card.value}</h3>
                <p className="text-xs text-slate-500 mt-1">{card.subtitle}</p>
              </div>
              <div className={`p-3 rounded-xl ${card.bg} ${card.color} border ${card.border}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

