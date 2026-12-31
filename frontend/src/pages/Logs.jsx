import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import {
  Download,
  Filter,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Clock,
} from 'lucide-react';

const statusColors = {
  sent: 'badge-success',
  failed: 'badge-error',
  pending: 'badge-warning',
  skipped: 'badge-gray',
};

const statusIcons = {
  sent: CheckCircle2,
  failed: XCircle,
  pending: Clock,
  skipped: AlertCircle,
};

function StatusIcon({ status, size = 4 }) {
  const Icon = statusIcons[status] || AlertCircle;
  return <Icon className={`w-${size} h-${size}`} />;
}

export default function Logs() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [campaigns, setCampaigns] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedCampaignId, setSelectedCampaignId] = useState(searchParams.get('campaign') || '');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'ALL');
  const pageSize = 100;

  const fetchCampaigns = useCallback(async () => {
    try {
      const data = await api.campaigns.list({ page: 1, page_size: 100 });
      setCampaigns(data.items);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const fetchLogs = useCallback(async () => {
    if (!selectedCampaignId) {
      setLogs([]);
      setTotal(0);
      setTotalPages(1);
      return;
    }
    setLoading(true);
    try {
      const params = { page, page_size: pageSize };
      if (statusFilter !== 'ALL') params.status = statusFilter;
      const data = await api.campaigns.logs(selectedCampaignId, params);
      setLogs(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [selectedCampaignId, statusFilter, page]);

  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  useEffect(() => {
    if (selectedCampaignId) {
      setSearchParams({ campaign: selectedCampaignId, status: statusFilter });
    } else {
      setSearchParams({});
    }
  }, [selectedCampaignId, statusFilter, setSearchParams]);

  const handleExport = async () => {
    if (!selectedCampaignId) return;
    setExporting(true);
    try {
      const blob = await api.campaigns.export(selectedCampaignId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `campaign_${selectedCampaignId}_logs.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      alert(err.message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Logs</h1>
          <p className="text-text-secondary">View and export campaign delivery logs</p>
        </div>
        <button onClick={handleExport} disabled={!selectedCampaignId || exporting} className="btn-primary flex items-center gap-2">
          <Download className="w-5 h-5" />
          {exporting ? 'Exporting...' : 'Export CSV'}
        </button>
      </div>

      <div className="card">
        <div className="p-4 border-b border-border flex flex-wrap gap-4 items-center">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-text-primary mb-1">Campaign</label>
            <select
              value={selectedCampaignId}
              onChange={(e) => {
                setSelectedCampaignId(e.target.value);
                setPage(1);
              }}
              className="input-field"
            >
              <option value="">All Campaigns</option>
              {campaigns.map(c => (
                <option key={c.id} value={c.id}>{c.name} ({c.status})</option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[150px]">
            <label className="block text-sm font-medium text-text-primary mb-1">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="input-field"
            >
              <option value="ALL">All Statuses</option>
              <option value="sent">Sent</option>
              <option value="failed">Failed</option>
              <option value="pending">Pending</option>
              <option value="skipped">Skipped</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border text-left text-sm font-medium text-text-secondary bg-bg-app">
                <th className="p-4">#</th>
                <th className="p-4">Name</th>
                <th className="p-4">Phone</th>
                <th className="p-4">Status</th>
                <th className="p-4">Error</th>
                <th className="p-4">Sent At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-text-muted">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                    Loading...
                  </td>
                </tr>
              ) : !selectedCampaignId ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-text-secondary">
                    <Filter className="w-12 h-12 mx-auto mb-3 text-text-muted" />
                    <p>Select a campaign to view logs</p>
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-text-secondary">
                    <AlertCircle className="w-12 h-12 mx-auto mb-3 text-text-muted" />
                    <p>No logs found</p>
                  </td>
                </tr>
              ) : (
                logs.map((log, idx) => (
                  <tr key={log.id} className="hover:bg-bg-hover transition-colors">
                    <td className="p-4 text-text-secondary text-sm">{((page - 1) * pageSize) + idx + 1}</td>
                    <td className="p-4 font-medium text-text-primary">{log.name}</td>
                    <td className="p-4 text-text-secondary font-mono text-sm">{log.phone}</td>
                    <td className="p-4">
                      <span className={`badge ${statusColors[log.status] || 'badge-gray'} flex items-center gap-1`}>
                        <StatusIcon status={log.status} size={4} />
                        {log.status.charAt(0).toUpperCase() + log.status.slice(1)}
                      </span>
                    </td>
                    <td className="p-4 text-text-secondary text-sm max-w-xs truncate">{log.error_message || '—'}</td>
                    <td className="p-4 text-text-secondary text-sm">
                      {log.sent_at ? new Date(log.sent_at).toLocaleString() : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="p-4 border-t border-border flex items-center justify-between">
            <p className="text-sm text-text-secondary">
              Showing {((page - 1) * pageSize) + 1} to {Math.min(page * pageSize, total)} of {total} logs
            </p>
            <div className="flex items-center gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary p-2"><ChevronLeft className="w-5 h-5" /></button>
              <span className="text-sm text-text-secondary px-2">Page {page} / {totalPages}</span>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="btn-secondary p-2"><ChevronRight className="w-5 h-5" /></button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}