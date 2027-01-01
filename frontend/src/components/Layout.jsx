import { NavLink, Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useState, useEffect, useRef } from 'react';
import {
  LayoutDashboard,
  Users,
  Send,
  FileText,
  LogOut,
  Menu,
  X,
  Smartphone,
  Wifi,
  WifiOff,
  Loader2,
  Monitor,
  ChevronRight,
} from 'lucide-react';
import { api, createWS } from '../lib/api';

const navItems = [
  { path: '/dashboard', label: 'Overview', icon: LayoutDashboard, exact: true },
  { path: '/campaigns', label: 'Campaigns', icon: Send },
  { path: '/contacts', label: 'Contacts', icon: Users },
  { path: '/logs', label: 'Logs', icon: FileText },
];

const statusIcons = {
  connected: { icon: Wifi, className: 'w-2.5 h-2.5 rounded-full bg-[#10B981]' },
  disconnected: { icon: WifiOff, className: 'w-2.5 h-2.5 rounded-full bg-gray-400' },
  connecting: { icon: Loader2, className: 'w-2.5 h-2.5 rounded-full bg-[#10B981] animate-pulse' },
};

function StatusIcon({ status }) {
  const config = statusIcons[status] || statusIcons.disconnected;
  const Icon = config.icon;
  return <Icon className={config.className} />;
}

export default function Layout() {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  const wsRef = useRef(null);
  const location = useLocation();

  const isDashboard = location.pathname === '/dashboard' || location.pathname.startsWith('/dashboard/');

  const connectWhatsApp = () => {
    if (wsRef.current) wsRef.current.close();
    wsRef.current = createWS('/whatsapp/qr');

    wsRef.current.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.type === 'qr') {
        // QR modal would be handled by Dashboard or a context
        // For now, just update status
      } else if (msg.type === 'connected') {
        setConnectionStatus('connected');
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
    // Only attempt connection on dashboard
    if (isDashboard) {
      connectWhatsApp();
    }
    return () => {
      if (wsRef.current) wsRef.current.close();
    };
  }, [isDashboard]);

  const handleLogout = () => {
    logout();
  };

  // Determine active tab
  const activeTab = navItems.find(item => location.pathname === item.path || location.pathname.startsWith(item.path + '/'))?.path || '/dashboard';

  return (
    <div className="min-h-screen bg-[#F4F5F6]">
      {/* Top Floating Navigation Bar */}
      <header className="sticky top-4 z-50 mx-4 sm:mx-6 lg:mx-8 mt-4">
        <nav className="bg-white/90 backdrop-blur-md border border-black/[0.06] rounded-full px-4 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)]" aria-label="Main navigation">
          <div className="flex items-center justify-between h-14 max-w-6xl mx-auto px-4 sm:px-6">
            {/* Left: Logo + Connection Status */}
            <div className="flex items-center gap-4">
              <Link to="/" className="flex items-center gap-2" aria-label="WBM Home">
                <span className="w-8 h-8 rounded-xl bg-[#0A0A0A] flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect>
                    <path d="M12 18h.01"></path>
                  </svg>
                </span>
                <span className="font-bold text-xl tracking-tight">WBM</span>
              </Link>

              {/* Connection Status Pill */}
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-white border border-black/[0.06] rounded-full">
                <StatusIcon status={connectionStatus} />
                <span className="text-xs font-medium text-[#6B7280] capitalize">{connectionStatus}</span>
              </div>
            </div>

            {/* Center: Floating Pill Tab Switcher */}
            <div className="flex-1 flex justify-center max-w-2xl mx-4">
              <div className="flex items-center gap-1 bg-white border border-black/[0.06] rounded-full px-1 py-1">
                {navItems.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    exact={item.exact}
                    className={({ isActive }) => `flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-[#0A0A0A] text-white shadow-sm'
                        : 'text-[#6B7280] hover:text-[#111111] hover:bg-black/[0.03]'
                    }`}
                  >
                    <item.icon className="w-4 h-4" />
                    <span className="hidden sm:inline">{item.label}</span>
                  </NavLink>
                ))}
              </div>
            </div>

            {/* Right: User Menu */}
            <div className="flex items-center gap-3">
              {/* Connection status on mobile */}
              <div className="sm:hidden flex items-center gap-2 px-2 py-1.5 bg-white border border-black/[0.06] rounded-full">
                <span className="w-2.5 h-2.5 rounded-full bg-gray-400" />
              </div>

              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-[#10B981]/10 flex items-center justify-center">
                  <span className="text-[#10B981] font-medium text-sm">
                    {user?.full_name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}
                  </span>
                </div>
                <div className="hidden md:block text-right">
                  <p className="text-sm font-medium text-[#111111] truncate max-w-[160px]">
                    {user?.full_name || user?.email}
                  </p>
                  <p className="text-xs text-[#9CA3AF] truncate max-w-[160px]">{user?.email}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#6B7280] hover:text-[#111111] hover:bg-black/[0.03] rounded-full transition-all"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                    <polyline points="16 17 21 12 16 7"></polyline>
                    <line x1="21" y1="12" x2="9" y2="12"></line>
                  </svg>
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>
            </div>
          </div>
        </nav>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>
    </div>
  );
}