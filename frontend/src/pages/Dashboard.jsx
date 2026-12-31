import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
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
} from 'lucide-react';

const statusIcons = {
  connected: { icon: Wifi, className: 'text-wa-green' },
  disconnected: { icon: WifiOff, className: 'text-text-muted' },
  connecting: { icon: Loader2, className: 'text-wa-green animate-spin' },
};

function StatusIcon({ status, size = 5 }) {
  const config = statusIcons[status] || statusIcons.disconnected;
  const Icon = config.icon;
  return <Icon className={`w-${size} h-${size} ${config.className}`} />;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrCode, setQrCode] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  const wsRef = useRef(null);

  const connectWhatsApp = () => {
    setQrModalOpen(true);
    setQrCode(null);
    setConnectionStatus('connecting');

    if (wsRef.current) wsRef.current.close();
    wsRef.current = createWS('/whatsapp/qr');

    wsRef.current.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.type === 'qr' && msg.data) {
        setQrCode(`data:image/png;base64,${msg.data}`);
      } else if (msg.type === 'connected') {
        setConnectionStatus('connected');
        setTimeout(() => setQrModalOpen(false), 2000);
      } else if (msg.type === 'error') {
        setConnectionStatus('disconnected');
      }
    };

    wsRef.current.onclose = () => {
      if (connectionStatus !== 'connected') {
        setConnectionStatus('disconnected');
      }
    };
  };

  useEffect(() => {
    return () => {
      if (wsRef.current) wsRef.current.close();
    };
  }, []);

  const stats = [
    { label: 'Total Campaigns', value: '—', icon: Smartphone, color: 'text-blue-600', bg: 'bg-blue-100' },
    { label: 'Messages Sent', value: '—', icon: CheckCircle2, color: 'text-wa-green', bg: 'bg-wa-green-light' },
    { label: 'Failed', value: '—', icon: XCircle, color: 'text-red', bg: 'bg-red/10' },
    { label: 'Pending', value: '—', icon: Clock, color: 'text-yellow-600', bg: 'bg-yellow-100' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Dashboard</h1>
          <p className="text-text-secondary">Overview of your WhatsApp campaigns</p>
        </div>
        <button onClick={connectWhatsApp} className="btn-primary flex items-center gap-2">
          <Smartphone className="w-5 h-5" />
          Connect WhatsApp
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <div key={i} className="stat-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-text-secondary">{stat.label}</p>
                <p className="text-2xl font-bold text-text-primary mt-1">{stat.value}</p>
              </div>
              <div className={`p-3 rounded-xl ${stat.bg}`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="p-6 border-b border-border">
          <h2 className="text-lg font-semibold text-text-primary">Quick Actions</h2>
        </div>
        <div className="p-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <a href="/contacts" className="btn-secondary flex items-center justify-center gap-2 h-full py-4">
            <Users className="w-5 h-5" />
            Manage Contacts
          </a>
          <a href="/campaigns" className="btn-secondary flex items-center justify-center gap-2 h-full py-4">
            <Send className="w-5 h-5" />
            Create Campaign
          </a>
          <a href="/logs" className="btn-secondary flex items-center justify-center gap-2 h-full py-4">
            <FileText className="w-5 h-5" />
            View Logs
          </a>
        </div>
      </div>

      <div className="card">
        <div className="p-6 border-b border-border flex items-center justify-between">
          <h2 className="text-lg font-semibold text-text-primary">WhatsApp Connection</h2>
          <div className="flex items-center gap-2">
            <StatusIcon status={connectionStatus} size={5} />
            <span className="text-sm font-medium capitalize text-text-secondary">
              {connectionStatus}
            </span>
          </div>
        </div>
        <div className="p-6 text-center">
          {connectionStatus === 'connected' ? (
            <div className="text-wa-green">
              <CheckCircle2 className="w-12 h-12 mx-auto mb-3" />
              <p className="font-medium">WhatsApp Connected</p>
              <p className="text-sm text-text-secondary mt-1">Ready to send campaigns</p>
            </div>
          ) : (
            <div>
              <Smartphone className="w-12 h-12 mx-auto mb-3 text-text-muted" />
              <p className="font-medium text-text-primary">Not Connected</p>
              <p className="text-sm text-text-secondary mt-1">Click "Connect WhatsApp" to scan QR code</p>
              <button onClick={connectWhatsApp} className="btn-primary mt-4 w-full sm:w-auto">
                <Smartphone className="w-5 h-5" />
                Connect Now
              </button>
            </div>
          )}
        </div>
      </div>

      {qrModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setQrModalOpen(false)}>
          <div className="card w-full max-w-md p-6 relative" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setQrModalOpen(false)}
              className="absolute top-4 right-4 p-1 rounded-lg hover:bg-gray-100 text-text-secondary"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-semibold text-text-primary mb-4 text-center">Scan QR Code</h2>
            <p className="text-sm text-text-secondary text-center mb-6">
              Open WhatsApp on your phone &gt; Settings &gt; Linked Devices &gt; Link a Device
            </p>
            <div className="flex justify-center mb-6">
              {qrCode ? (
                <img src={qrCode} alt="WhatsApp QR Code" className="w-64 h-64 rounded-lg border border-border" />
              ) : (
                <div className="w-64 h-64 rounded-lg border border-border flex items-center justify-center bg-gray-50">
                  <Loader2 className="w-8 h-8 text-wa-green animate-spin" />
                </div>
              )}
            </div>
            <div className="text-center text-sm text-text-secondary">
              <div className="flex items-center justify-center gap-2 mb-2">
                <StatusIcon status={connectionStatus} size={4} />
                <span className="capitalize">{connectionStatus}</span>
              </div>
              {connectionStatus === 'connecting' && (
                <p>Waiting for QR scan... (times out in 2 minutes)</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}