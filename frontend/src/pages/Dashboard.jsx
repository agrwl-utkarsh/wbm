import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { api, createWS } from '../lib/api';
import {
  Smartphone,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  Loader2,
  Wifi,
  WifiOff,
  Users,
  Send,
  FileText,
  X,
  Menu,
  LogOut,
  BarChart2,
  Settings,
  QrCode,
  ChevronRight,
  ArrowRight,
  Monitor,
} from 'lucide-react';

const statusIcons = {
  connected: { icon: Wifi, className: 'w-2.5 h-2.5 rounded-full bg-[#10B981]' },
  disconnected: { icon: WifiOff, className: 'w-2.5 h-2.5 rounded-full bg-gray-400' },
  connecting: { icon: Loader2, className: 'w-2.5 h-2.5 rounded-full bg-[#10B981] animate-pulse' },
};

function StatusIcon({ status, size = 5 }) {
  const config = statusIcons[status] || statusIcons.disconnected;
  const Icon = config.icon;
  return <Icon className={`${config.className} w-${size} h-${size}`} />;
}

const tabs = [
  { id: 'overview', label: 'Overview', icon: BarChart2, exact: true },
  { id: 'campaigns', label: 'Campaigns', icon: Send },
  { id: 'contacts', label: 'Contacts', icon: Users },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrCode, setQrCode] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  const wsRef = useRef(null);
  const isMountedRef = useRef(true);
  const connectingRef = useRef(false);

  const connectWhatsApp = useCallback(() => {
    // Prevent multiple simultaneous connections
    if (connectingRef.current) return;
    connectingRef.current = true;

    if (!isMountedRef.current) return;

    setQrModalOpen(true);
    setQrCode(null);
    setConnectionStatus('connecting');

    if (wsRef.current) {
      wsRef.current.close();
    }
    wsRef.current = createWS('/whatsapp/qr');

    wsRef.current.onmessage = (event) => {
      if (!isMountedRef.current) return;
      const msg = JSON.parse(event.data);
      if (msg.type === 'qr' && msg.data) {
        setQrCode(`data:image/png;base64,${msg.data}`);
      } else if (msg.type === 'connected') {
        setConnectionStatus('connected');
        setTimeout(() => {
          if (isMountedRef.current) {
            setQrModalOpen(false);
          }
        }, 2000);
      } else if (msg.type === 'error') {
        setConnectionStatus('disconnected');
        connectingRef.current = false;
      } else if (msg.type === 'status') {
        // Status updates from backend
      }
    };

    wsRef.current.onclose = () => {
      if (isMountedRef.current && connectionStatus !== 'connected') {
        setConnectionStatus('disconnected');
      }
      connectingRef.current = false;
    };
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#F4F5F6]">
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-[#111111]">Workspace.</h1>
            <p className="text-[#9CA3AF] mt-1 text-lg">Manage your broadcasts.</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-white border border-black/[0.06] rounded-full">
              <StatusIcon status={connectionStatus} size={3} />
              <span className="text-xs font-medium text-[#6B7280] capitalize">{connectionStatus}</span>
            </div>
          </div>
        </div>

        {/* Connect WhatsApp Card - Dark Contrast Card */}
        <section className="mb-8">
          <article className="bg-[#0D0D0D] text-white rounded-3xl p-7 sm:p-9 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-[#10B981]/10 to-[#65E334]/5" />
            <div className="relative z-10 max-w-lg mx-auto text-center">
              <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center mx-auto mb-5">
                <QrCode className="w-7 h-7" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-3">Connect to WhatsApp</h2>
              <p className="text-white/70 text-lg mb-7 max-w-md mx-auto">
                Scan the QR code with WhatsApp on your phone to connect. Your session is saved locally — no cloud, no re-scanning needed.
              </p>
              {connectionStatus === 'connected' ? (
                <div className="inline-flex items-center gap-3 px-6 py-3 bg-white/10 rounded-full">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]"></span>
                  <span className="font-medium">WhatsApp Connected</span>
                </div>
              ) : (
                <button
                  onClick={connectWhatsApp}
                  disabled={connectingRef.current}
                  className="inline-flex items-center gap-2 px-8 py-3.5 bg-white text-[#0D0D0D] font-semibold rounded-full hover:bg-white/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Smartphone className="w-5 h-5" />
                  Connect WhatsApp
                </button>
              )}
            </div>
          </article>
        </section>

        {/* Content Tabs */}
        <section>
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Quick Actions Bento Grid */}
              <article className="bg-white rounded-3xl border border-black/[0.06] p-6 sm:p-8 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-semibold text-[#111111]">Quick Actions</h3>
                    <p className="text-[#6B7280] text-sm mt-1">Jump to common tasks</p>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-[#F4F5F6] border border-black/[0.05] flex items-center justify-center">
                    <BarChart2 className="w-5 h-5 text-[#10B981]" />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Link
                    to="/contacts"
                    className="group flex flex-col items-center justify-center gap-3 px-6 py-8 bg-white border border-black/[0.06] rounded-2xl hover:border-[#10B981] hover:bg-[#F9FAFB] transition-all"
                  >
                    <div className="w-12 h-12 rounded-xl bg-[#10B981]/10 flex items-center justify-center group-hover:bg-[#10B981]/20 transition-colors">
                      <Users className="w-6 h-6 text-[#10B981]" />
                    </div>
                    <span className="font-medium text-[#111111]">Manage Contacts</span>
                    <p className="text-sm text-[#9CA3AF]">Import CSV, manage lists</p>
                  </Link>
                  <Link
                    to="/campaigns"
                    className="group flex flex-col items-center justify-center gap-3 px-6 py-8 bg-white border border-black/[0.06] rounded-2xl hover:border-[#10B981] hover:bg-[#F9FAFB] transition-all"
                  >
                    <div className="w-12 h-12 rounded-xl bg-[#10B981]/10 flex items-center justify-center group-hover:bg-[#10B981]/20 transition-colors">
                      <Send className="w-6 h-6 text-[#10B981]" />
                    </div>
                    <span className="font-medium text-[#111111]">Create Campaign</span>
                    <p className="text-sm text-[#9CA3AF]">Compose &amp; send broadcasts</p>
                  </Link>
                  <Link
                    to="/logs"
                    className="group flex flex-col items-center justify-center gap-3 px-6 py-8 bg-white border border-black/[0.06] rounded-2xl hover:border-[#10B981] hover:bg-[#F9FAFB] transition-all"
                  >
                    <div className="w-12 h-12 rounded-xl bg-[#10B981]/10 flex items-center justify-center group-hover:bg-[#10B981]/20 transition-colors">
                      <FileText className="w-6 h-6 text-[#10B981]" />
                    </div>
                    <span className="font-medium text-[#111111]">View Logs</span>
                    <p className="text-sm text-[#9CA3AF]">Track delivery status</p>
                  </Link>
                </div>
              </article>

              {/* Empty State for Campaigns */}
              <article className="bg-white rounded-3xl border border-black/[0.06] p-6 sm:p-8">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-[#111111]">Recent Campaigns</h3>
                  <Link
                    to="/campaigns"
                    className="text-sm font-medium text-[#10B981] hover:text-[#059669] flex items-center gap-1"
                  >
                    View all
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
                <div className="text-center py-12">
                  <div className="w-16 h-16 rounded-2xl bg-[#F4F5F6] flex items-center justify-center mx-auto mb-4">
                    <Send className="w-8 h-8 text-[#9CA3AF]" />
                  </div>
                  <p className="text-[#111111] font-medium mb-2">No campaigns yet</p>
                  <p className="text-[#9CA3AF] text-sm mb-6">Create your first WhatsApp broadcast campaign</p>
                  <Link
                    to="/campaigns"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#0A0A0A] text-white font-semibold rounded-full hover:bg-[#1F1F1F] transition-all"
                  >
                    Create Campaign
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </article>
            </div>
          )}

          {activeTab === 'campaigns' && (
            <Link to="/campaigns" className="block">
              <article className="bg-white rounded-3xl border border-black/[0.06] p-6 sm:p-8 text-center py-16">
                <div className="w-16 h-16 rounded-2xl bg-[#F4F5F6] flex items-center justify-center mx-auto mb-4">
                  <Send className="w-8 h-8 text-[#9CA3AF]" />
                </div>
                <p className="text-[#111111] font-medium mb-2">Campaigns</p>
                <p className="text-[#9CA3AF] text-sm mb-6">Create and manage WhatsApp broadcast campaigns</p>
                <span className="inline-flex items-center gap-1 text-sm font-medium text-[#10B981] hover:text-[#059669]">
                  Open Campaigns
                  <ChevronRight className="w-4 h-4" />
                </span>
              </article>
            </Link>
          )}

          {activeTab === 'contacts' && (
            <Link to="/contacts" className="block">
              <article className="bg-white rounded-3xl border border-black/[0.06] p-6 sm:p-8 text-center py-16">
                <div className="w-16 h-16 rounded-2xl bg-[#F4F5F6] flex items-center justify-center mx-auto mb-4">
                  <Users className="w-8 h-8 text-[#9CA3AF]" />
                </div>
                <p className="text-[#111111] font-medium mb-2">Contacts</p>
                <p className="text-[#9CA3AF] text-sm mb-6">Manage your contact lists and imports</p>
                <span className="inline-flex items-center gap-1 text-sm font-medium text-[#10B981] hover:text-[#059669]">
                  Open Contacts
                  <ChevronRight className="w-4 h-4" />
                </span>
              </article>
            </Link>
          )}

          {activeTab === 'settings' && (
            <article className="bg-white rounded-3xl border border-black/[0.06] p-6 sm:p-8">
              <h3 className="text-lg font-semibold text-[#111111] mb-6">Settings</h3>
              <div className="space-y-6">
                <div className="flex items-center justify-between p-4 bg-[#F9FAFB] rounded-2xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#10B981]/10 flex items-center justify-center">
                      <Smartphone className="w-5 h-5 text-[#10B981]" />
                    </div>
                    <div>
                      <p className="font-medium text-[#111111]">WhatsApp Connection</p>
                      <p className="text-sm text-[#9CA3AF]">Manage your WhatsApp Web session</p>
                    </div>
                  </div>
                  <button
                    onClick={connectWhatsApp}
                    disabled={connectingRef.current}
                    className="px-4 py-2 text-sm font-medium text-[#10B981] hover:text-[#059669] flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {connectionStatus === 'connected' ? 'Reconnect' : 'Connect'}
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex items-center justify-between p-4 bg-[#F9FAFB] rounded-2xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center">
                      <svg className="w-5 h-5 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                        <polyline points="16 17 21 12 16 7"></polyline>
                        <line x1="21" y1="12" x2="9" y2="12"></line>
                      </svg>
                    </div>
                    <div>
                      <p className="font-medium text-[#111111]">Account</p>
                      <p className="text-sm text-[#9CA3AF]">Sign out of your account</p>
                    </div>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="px-4 py-2 text-sm font-medium text-rose-600 hover:text-rose-700 flex items-center gap-1"
                  >
                    Logout
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </article>
          )}
        </section>
      </main>

      {/* QR Modal */}
      {qrModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setQrModalOpen(false)}>
          <article className="bg-white rounded-3xl border border-black/[0.06] p-6 sm:p-8 max-w-md w-full relative" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setQrModalOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-xl text-[#9CA3AF] hover:text-[#111111] hover:bg-black/[0.03] transition-colors"
              aria-label="Close QR modal"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-semibold text-[#111111] mb-4 text-center">Scan QR Code</h2>
            <p className="text-sm text-[#6B7280] text-center mb-6">
              Open WhatsApp on your phone &gt; Settings &gt; Linked Devices &gt; Link a Device
            </p>
            <div className="flex justify-center mb-6">
              {qrCode ? (
                <img src={qrCode} alt="WhatsApp QR Code" className="w-64 h-64 rounded-xl border border-black/[0.06]" />
              ) : (
                <div className="w-64 h-64 rounded-xl border border-black/[0.06] flex items-center justify-center bg-[#F4F5F6]">
                  <Loader2 className="w-8 h-8 text-[#10B981] animate-spin" />
                </div>
              )}
            </div>
            <div className="text-center text-sm text-[#6B7280]">
              <div className="flex items-center justify-center gap-2 mb-2">
                <StatusIcon status={connectionStatus} size={4} />
                <span className="capitalize">{connectionStatus}</span>
              </div>
              {connectionStatus === 'connecting' && (
                <p>Waiting for QR scan... (times out in 2 minutes)</p>
              )}
            </div>
          </article>
        </div>
      )}
    </div>
  );
}