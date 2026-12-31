import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { api, createWS } from '../lib/api';
import {
  Plus,
  Play,
  Pause,
  RotateCcw,
  Square,
  Loader2,
  Trash2,
  Edit3,
  Eye,
  FileText,
  Send,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

const placeholderRegex = /\{(\w+)\}/g;

export default function Campaigns() {
  const { user } = useAuth();
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: '', message_template: '' });
  const [formErrors, setFormErrors] = useState({});
  const [creating, setCreating] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [progress, setProgress] = useState(null);
  const wsRef = useRef(null);
  const pageSize = 20;

  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.campaigns.list({ page, page_size: pageSize });
      setCampaigns(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  const extractPlaceholders = (template) => {
    const matches = template.match(placeholderRegex);
    return matches ? [...new Set(matches.map(m => m.slice(1, -1)))] : [];
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    const errors = {};
    if (!form.name.trim()) errors.name = 'Campaign name is required';
    if (!form.message_template.trim()) errors.message_template = 'Message template is required';
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setCreating(true);
    try {
      await api.campaigns.create(form);
      setShowCreate(false);
      setForm({ name: '', message_template: '' });
      await fetchCampaigns();
    } catch (err) {
      setFormErrors({ submit: err.message });
    } finally {
      setCreating(false);
    }
  };

  const handleAction = async (campaignId, action) => {
    try {
      switch (action) {
        case 'start': await api.campaigns.start(campaignId); break;
        case 'pause': await api.campaigns.pause(campaignId); break;
        case 'resume': await api.campaigns.resume(campaignId); break;
        case 'stop': await api.campaigns.stop(campaignId); break;
        case 'retry': await api.campaigns.retryFailed(campaignId); break;
      }
      await fetchCampaigns();
      if (selectedCampaign?.id === campaignId) {
        const updated = campaigns.find(c => c.id === campaignId);
        if (updated) setSelectedCampaign(updated);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const connectWS = useCallback((campaignId) => {
    if (wsRef.current) wsRef.current.close();
    wsRef.current = createWS(`/campaign/${campaignId}`);

    wsRef.current.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.type === 'progress') {
        setProgress(msg.data);
      } else if (msg.type === 'error') {
        console.error('WS error:', msg.data);
      }
    };
  }, []);

  const openDetails = (campaign) => {
    setSelectedCampaign(campaign);
    setProgress(null);
    connectWS(campaign.id);
  };

  useEffect(() => {
    return () => { if (wsRef.current) wsRef.current.close(); };
  }, []);

  const statusColors = {
    draft: 'badge-gray',
    running: 'badge-info',
    paused: 'badge-warning',
    completed: 'badge-success',
    stopped: 'badge-gray',
    failed: 'badge-error',
  };

  const canStart = ['draft', 'paused', 'completed', 'failed', 'stopped'];
  const canPause = ['running'];
  const canResume = ['paused'];
  const canStop = ['running', 'paused'];
  const canRetry = ['completed', 'failed', 'stopped'];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Campaigns</h1>
          <p className="text-text-secondary">Create and manage messaging campaigns</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-2">
          <Plus className="w-5 h-5" />
          New Campaign
        </button>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border text-left text-sm font-medium text-text-secondary bg-bg-app">
              <th className="p-4">Name</th>
              <th className="p-4">Status</th>
              <th className="p-4">Progress</th>
              <th className="p-4">Created</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-text-muted">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                  Loading...
                </td>
              </tr>
            ) : campaigns.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-text-secondary">
                  <Send className="w-12 h-12 mx-auto mb-3 text-text-muted" />
                  <p>No campaigns yet</p>
                  <p className="text-sm">Create your first campaign to start messaging</p>
                </td>
              </tr>
            ) : (
              campaigns.map((campaign) => (
                <tr key={campaign.id} className="hover:bg-bg-hover transition-colors cursor-pointer" onClick={() => openDetails(campaign)}>
                  <td className="p-4 font-medium text-text-primary">{campaign.name}</td>
                  <td className="p-4">
                    <span className={`badge ${statusColors[campaign.status] || 'badge-gray'}`}>
                      {campaign.status.charAt(0).toUpperCase() + campaign.status.slice(1)}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 bg-gray-100 rounded overflow-hidden">
                        <div
                          className="h-full bg-wa-green rounded"
                          style={{ width: `${campaign.total_contacts > 0 ? (campaign.sent_count / campaign.total_contacts) * 100 : 0}%` }}
                        />
                      </div>
                      <span className="text-sm text-text-secondary w-20 text-right">
                        {campaign.sent_count}/{campaign.total_contacts}
                      </span>
                    </div>
                  </td>
                  <td className="p-4 text-text-secondary text-sm">
                    {campaign.created_at ? new Date(campaign.created_at).toLocaleDateString() : '—'}
                  </td>
                  <td className="p-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={(e) => { e.stopPropagation(); handleAction(campaign.id, 'start'); }}
                        disabled={!canStart.includes(campaign.status)}
                        className="p-2 rounded-lg hover:bg-wa-green-light text-wa-green disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                        title="Start"
                      ><Play className="w-5 h-5" /></button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleAction(campaign.id, 'pause'); }}
                        disabled={!canPause.includes(campaign.status)}
                        className="p-2 rounded-lg hover:bg-yellow-100 text-yellow-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                        title="Pause"
                      ><Pause className="w-5 h-5" /></button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleAction(campaign.id, 'resume'); }}
                        disabled={!canResume.includes(campaign.status)}
                        className="p-2 rounded-lg hover:bg-blue-100 text-blue-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                        title="Resume"
                      ><RotateCcw className="w-5 h-5" /></button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleAction(campaign.id, 'stop'); }}
                        disabled={!canStop.includes(campaign.status)}
                        className="p-2 rounded-lg hover:bg-red/10 text-red disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                        title="Stop"
                      ><Square className="w-5 h-5" /></button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleAction(campaign.id, 'retry'); }}
                        disabled={!canRetry.includes(campaign.status)}
                        className="p-2 rounded-lg hover:bg-purple-100 text-purple-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                        title="Retry Failed"
                      ><RotateCcw className="w-5 h-5" /></button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {totalPages > 1 && (
          <div className="p-4 border-t border-border flex items-center justify-between">
            <p className="text-sm text-text-secondary">
              Showing {((page - 1) * pageSize) + 1} to {Math.min(page * pageSize, total)} of {total} campaigns
            </p>
            <div className="flex items-center gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary p-2"><ChevronLeft className="w-5 h-5" /></button>
              <span className="text-sm text-text-secondary px-2">Page {page} / {totalPages}</span>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="btn-secondary p-2"><ChevronRight className="w-5 h-5" /></button>
            </div>
          </div>
        )}
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowCreate(false)}>
          <div className="card w-full max-w-2xl max-h-[90vh] overflow-y-auto relative" onClick={e => e.stopPropagation()}>
            <button onClick={() => setShowCreate(false)} className="absolute top-4 right-4 p-1 rounded-lg hover:bg-bg-hover text-text-secondary"><X className="w-5 h-5" /></button>
            <div className="p-6">
              <h2 className="text-xl font-bold text-text-primary mb-6">Create Campaign</h2>
              <form onSubmit={handleCreate} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-1">Campaign Name</label>
                  <input type="text" name="name" value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="input-field" placeholder="Summer Sale 2024" />
                  {formErrors.name && <p className="mt-1 text-sm text-red">{formErrors.name}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-1">Message Template</label>
                  <textarea
                    name="message_template"
                    value={form.message_template}
                    onChange={e => setForm({...form, message_template: e.target.value})}
                    rows={6}
                    className="input-field font-mono text-sm"
                    placeholder="Hello {name},\n\nCheck out our new products!\n\nRegards,\nTeam"
                  />
                  {formErrors.message_template && <p className="mt-1 text-sm text-red">{formErrors.message_template}</p>}
                  {formErrors.submit && <p className="mt-1 text-sm text-red">{formErrors.submit}</p>}
                </div>
                <div className="border-t border-border pt-4">
                  <p className="text-sm font-medium text-text-primary mb-2">Available Placeholders</p>
                  <div className="flex flex-wrap gap-2">
                    {['name'].concat(extractPlaceholders(form.message_template).filter(p => p !== 'name')).map((ph) => (
                      <span key={ph} className="px-2 py-1 bg-wa-green-light text-wa-green text-sm rounded font-mono cursor-pointer hover:bg-wa-green hover:text-white transition-colors"
                        onClick={() => setForm({...form, message_template: form.message_template + `{${ph}}`})}
                      >
                        {'{'}{ph}{'}'}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="border-t border-border pt-4">
                  <p className="text-sm font-medium text-text-primary mb-2">Preview</p>
                  <div className="p-4 bg-gray-50 rounded-lg border border-border min-h-[80px] font-mono text-sm text-text-primary whitespace-pre-wrap">
                    {form.message_template.replace(placeholderRegex, (match, key) => `{{${key}}}`) || <span className="text-text-muted">Type your message...</span>}
                  </div>
                </div>
                <div className="flex justify-end gap-3 pt-4 border-t border-border">
                  <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary">Cancel</button>
                  <button type="submit" disabled={creating} className="btn-primary">
                    {creating ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Create Campaign'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {selectedCampaign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => { setSelectedCampaign(null); setProgress(null); }}>
          <div className="card w-full max-w-2xl max-h-[90vh] overflow-y-auto relative" onClick={e => e.stopPropagation()}>
            <button onClick={() => { setSelectedCampaign(null); setProgress(null); }} className="absolute top-4 right-4 p-1 rounded-lg hover:bg-bg-hover text-text-secondary"><X className="w-5 h-5" /></button>
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-bold text-text-primary">{selectedCampaign.name}</h2>
                  <span className={`badge ${statusColors[selectedCampaign.status] || 'badge-gray'} ml-2`}>
                    {selectedCampaign.status.charAt(0).toUpperCase() + selectedCampaign.status.slice(1)}
                  </span>
                </div>
              </div>

              {progress && (
                <div className="mb-6 p-4 bg-wa-green-light rounded-lg border border-wa-green/20">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium text-text-primary">Live Progress</span>
                    <span className="text-sm text-text-secondary">
                      {progress.current_index}/{progress.total}
                    </span>
                  </div>
                  <div className="h-3 bg-gray-200 rounded-full overflow-hidden mb-2">
                    <div className="h-full bg-wa-green rounded-full transition-all duration-300" style={{ width: `${progress.total > 0 ? (progress.sent / progress.total) * 100 : 0}%` }} />
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-sm">
                    <div className="text-center"><p className="font-bold text-wa-green">{progress.sent}</p><p className="text-text-muted">Sent</p></div>
                    <div className="text-center"><p className="font-bold text-red">{progress.failed}</p><p className="text-text-muted">Failed</p></div>
                    <div className="text-center"><p className="font-bold text-text-secondary">{progress.pending}</p><p className="text-text-muted">Pending</p></div>
                  </div>
                  {progress.current_contact && (
                    <div className="mt-3 p-3 bg-white rounded border border-border">
                      <p className="text-sm text-text-secondary">Current: <span className="font-medium text-text-primary">{progress.current_contact.name}</span> ({progress.current_contact.phone})</p>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="p-4 bg-gray-50 rounded-lg text-center">
                  <p className="text-2xl font-bold text-text-primary">{selectedCampaign.total_contacts}</p>
                  <p className="text-sm text-text-secondary">Total</p>
                </div>
                <div className="p-4 bg-wa-green-light rounded-lg text-center">
                  <p className="text-2xl font-bold text-wa-green">{selectedCampaign.sent_count}</p>
                  <p className="text-sm text-text-secondary">Sent</p>
                </div>
                <div className="p-4 bg-red/10 rounded-lg text-center">
                  <p className="text-2xl font-bold text-red">{selectedCampaign.failed_count}</p>
                  <p className="text-sm text-text-secondary">Failed</p>
                </div>
              </div>

              <div className="border-t border-border pt-4">
                <p className="text-sm font-medium text-text-primary mb-3">Message Template</p>
                <div className="p-4 bg-gray-50 rounded-lg border border-border font-mono text-sm text-text-primary whitespace-pre-wrap max-h-48 overflow-y-auto">
                  {selectedCampaign.message_template}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-border">
                <button onClick={() => { setSelectedCampaign(null); setProgress(null); }} className="btn-secondary">Close</button>
                <a href={`/logs?campaign=${selectedCampaign.id}`} className="btn-secondary flex items-center gap-2"><FileText className="w-4 h-4" /> View Logs</a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}