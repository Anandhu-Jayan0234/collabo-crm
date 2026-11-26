import React, { useState, useEffect } from 'react';
import { Activity, ShieldCheck, RefreshCw, CheckCircle, AlertTriangle, Copy, Check } from 'lucide-react';
import { webhooksApi } from '../services/api';
import { WebhookEvent } from '../types';

export const WebhookLogsView: React.FC = () => {
  const [logs, setLogs] = useState<WebhookEvent[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchLogs = async () => {
    setIsLoading(true);
    try {
      const res = await webhooksApi.getLogs(page, 15, statusFilter);
      setLogs(res.data);
      setTotal(res.meta.total);
    } catch (e) {
      console.error('Error fetching webhook logs', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [page, statusFilter]);

  const handleRetry = async (id: string) => {
    try {
      await webhooksApi.retry(id);
      fetchLogs();
    } catch (e) {
      alert('Retry failed');
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PROCESSED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle className="w-3 h-3 text-emerald-600" /> Processed
          </span>
        );
      case 'DUPLICATE':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200">
            <ShieldCheck className="w-3 h-3 text-blue-600" /> Idempotent Skip (Duplicate)
          </span>
        );
      case 'FAILED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-100 text-rose-800 border border-rose-200">
            <AlertTriangle className="w-3 h-3 text-rose-600" /> Failed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Explanatory Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-4 sm:p-6 text-white border border-slate-700 shadow-md">
        <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                <ShieldCheck className="w-5 h-5" />
              </span>
              <h2 className="text-lg font-bold">Shopify Webhooks & Idempotency Monitor</h2>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Every incoming Shopify webhook event is verified via HMAC-SHA256 signature verification (<code className="bg-slate-800 px-1 py-0.5 rounded text-emerald-400">X-Shopify-Hmac-Sha256</code>) and processed idempotently using database constraints on <code className="bg-slate-800 px-1 py-0.5 rounded text-emerald-400">shopifyWebhookId</code> and <code className="bg-slate-800 px-1 py-0.5 rounded text-emerald-400">payloadHash</code>. Duplicate deliveries are safely acknowledged without creating duplicate records.
            </p>
          </div>
          <button
            onClick={fetchLogs}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh Logs
          </button>
        </div>
      </div>

      {/* Filter and Table Container */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-600">Filter Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs rounded-lg border border-slate-300 py-1.5 px-2.5 bg-white text-slate-700 focus:outline-none"
            >
              <option value="ALL">All Events</option>
              <option value="PROCESSED">Processed</option>
              <option value="DUPLICATE">Duplicate (Idempotent)</option>
              <option value="FAILED">Failed</option>
            </select>
          </div>
          <span className="text-xs text-slate-500">
            Total recorded events: <strong>{total}</strong>
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 text-[11px] font-bold text-slate-600 uppercase tracking-wider border-b border-slate-200">
                <th className="py-3 px-4">Topic</th>
                <th className="py-3 px-4">Shopify Webhook ID</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Payload SHA-256</th>
                <th className="py-3 px-4">Received At</th>
                <th className="py-3 px-4">Error / Notes</th>
                <th className="py-3 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                [1, 2, 3, 4].map((i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-3 px-4"><div className="h-4 bg-slate-200 rounded w-20"></div></td>
                    <td className="py-3 px-4"><div className="h-4 bg-slate-200 rounded w-32"></div></td>
                    <td className="py-3 px-4"><div className="h-4 bg-slate-200 rounded w-16"></div></td>
                    <td className="py-3 px-4"><div className="h-4 bg-slate-200 rounded w-24"></div></td>
                    <td className="py-3 px-4"><div className="h-4 bg-slate-200 rounded w-24"></div></td>
                    <td className="py-3 px-4"><div className="h-4 bg-slate-200 rounded w-20"></div></td>
                    <td className="py-3 px-4"><div className="h-6 bg-slate-200 rounded w-12 mx-auto"></div></td>
                  </tr>
                ))
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    No webhook events recorded yet. Send a test webhook to <code className="bg-slate-100 px-1 py-0.5 rounded">/webhooks/shopify</code>.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono font-bold text-slate-800">
                      {log.topic}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                      {log.shopifyWebhookId || 'N/A'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {getStatusBadge(log.status)}
                    </td>
                    <td className="py-3 px-4 font-mono text-[10px] text-slate-500">
                      <span className="flex items-center gap-1">
                        {log.payloadHash ? log.payloadHash.substring(0, 16) + '...' : '—'}
                        {log.payloadHash && (
                          <button
                            onClick={() => copyToClipboard(log.payloadHash, log.id)}
                            title="Copy full hash"
                            className="text-slate-400 hover:text-slate-700"
                          >
                            {copiedId === log.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                          </button>
                        )}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                      {new Date(log.receivedAt).toLocaleTimeString()} {new Date(log.receivedAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-rose-600 font-mono text-[11px] max-w-xs truncate">
                      {log.errorMessage || (log.status === 'DUPLICATE' ? 'Deduplicated: skipped repeat execution' : '—')}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {log.status === 'FAILED' && (
                        <button
                          onClick={() => handleRetry(log.id)}
                          className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded text-[11px] font-semibold transition-colors"
                        >
                          Retry
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
