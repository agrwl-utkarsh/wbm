import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import {
  ArrowRight,
  FileText,
  Smartphone,
  BarChart2,
  Zap,
  Shield,
  CheckCircle2,
  ExternalLink,
  ChevronRight,
  Loader2,
  Download,
} from 'lucide-react';

const DESKTOP_EXE_URL = import.meta.env.VITE_DESKTOP_EXE_URL?.trim();

const navLinks = [
  { href: '#features', label: 'Product' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#campaigns', label: 'Campaigns' },
  { href: '#pricing', label: 'Pricing' },
];

const metrics = [
  { value: '10k+', label: 'Messages queued daily', icon: Zap },
  { value: '98%', label: 'Delivery rate', icon: CheckCircle2 },
  { value: '2min', label: 'Avg. setup time', icon: BarChart2 },
  { value: '0%', label: 'Data leaked', icon: Shield },
];

const tabs = [
  {
    id: 'campaigns',
    label: 'Campaigns',
    title: 'Broadcasts that deliver.',
    subtitle: 'Conversations when needed.',
    desc: 'Create personalized campaigns in seconds. Use {name} and dynamic placeholders from your CSV. Schedule, pause, or retry failed messages with one click.',
    badge: 'New: A/B testing',
    icon: FileText,
    mock: (
      <div className="bg-white rounded-2xl border border-black/5 p-6 min-h-[280px] flex flex-col gap-3">
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded-full">LIVE</span>
          <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full">CAMPAIGN</span>
        </div>
        <div className="space-y-2 flex-1">
          {['Summer Sale 2024', 'Welcome Series', 'Abandoned Cart', 'VIP Exclusive'].map((c, i) => (
            <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-black/5">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">{c}</p>
                  <p className="text-xs text-gray-500">{[1247, 892, 456, 234][i]} sent · {[2, 5, 1, 0][i]} failed</p>
                </div>
              </div>
              <span className="text-sm font-semibold text-gray-900">{['99.8%', '99.4%', '99.8%', '100%'][i]}</span>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    id: 'contacts',
    label: 'Contacts',
    title: 'Import once. Message forever.',
    subtitle: 'Clean data, zero duplicates.',
    desc: 'Drag-and-drop CSV/XLSX with automatic column mapping. Deduplication by phone. Extra columns become dynamic placeholders. GDPR-ready deletion.',
    badge: 'Smart dedupe',
    icon: Users,
    mock: (
      <div className="bg-white rounded-2xl border border-black/5 p-6 min-h-[280px] flex flex-col">
        <div className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center flex-1 flex flex-col items-center justify-center">
          <FileText className="w-12 h-12 text-gray-300 mb-3" />
          <p className="text-gray-500 mb-1">Drag &amp; drop CSV or XLSX</p>
          <p className="text-xs text-gray-400">Max 5MB · Name, Phone required</p>
        </div>
        <div className="mt-4 overflow-hidden rounded-xl border border-black/5">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left text-xs text-gray-500">
                <th className="p-3">Name</th>
                <th className="p-3">Phone</th>
                <th className="p-3">Company</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {[
                { name: 'Sarah Chen', phone: '+1 555-0192', company: 'Acme Corp', status: 'Valid' },
                { name: 'Marcus Johnson', phone: '+1 555-0147', company: 'TechStart', status: 'Valid' },
                { name: 'Emily Rodriguez', phone: '+1 555-0183', company: 'DesignCo', status: 'Duplicate' },
                { name: 'James Park', phone: '+1 555-0156', company: 'FinanceHub', status: 'Valid' },
              ].map((c, i) => (
                <tr key={i} className="hover:bg-gray-50">
                  <td className="p-3 font-medium">{c.name}</td>
                  <td className="p-3 text-gray-600 font-mono">{c.phone}</td>
                  <td className="p-3 text-gray-500">{c.company}</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs ${c.status === 'Valid' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                      {c.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    ),
  },
  {
    id: 'live-tracking',
    label: 'Live Tracking',
    title: 'Real-time visibility.',
    subtitle: 'No guessing games.',
    desc: 'WebSocket-powered live progress. See every message sent, failed, or pending. Export CSV reports instantly. Webhook support for your analytics stack.',
    badge: 'Webhooks ready',
    icon: BarChart2,
    mock: (
      <div className="bg-white rounded-2xl border border-black/5 p-6 min-h-[280px] flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-sm font-medium text-gray-900">LIVE</span>
          </div>
          <div className="flex items-center gap-4 text-sm text-gray-500">
            <span>▲ 12% vs last campaign</span>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3 mb-4">
          {[
            { label: 'Sent', value: '8,234', color: 'text-green-600' },
            { label: 'Pending', value: '1,766', color: 'text-blue-600' },
            { label: 'Failed', value: '23', color: 'text-red-600' },
          ].map((m) => (
            <div key={m.label} className="p-4 bg-gray-50 rounded-xl">
              <p className="text-xs text-gray-500 uppercase tracking-wider">{m.label}</p>
              <p className={`text-2xl font-light ${m.color}`}>{m.value}</p>
            </div>
          ))}
        </div>
        <div className="h-32 bg-gray-50 rounded-xl flex items-end justify-around p-4">
          {[45, 52, 38, 61, 55, 67, 59, 72, 68, 75, 81, 78].map((h, i) => (
            <div key={i} className="w-full max-w-[24px] bg-green-500/80 rounded-t transition-all hover:bg-green-600" style={{ height: `${h}%` }} />
          ))}
        </div>
      </div>
    ),
  },
];

const steps = [
  {
    number: '01',
    title: 'Connect WhatsApp',
    desc: 'Scan the QR code once. Your session persists locally — no cloud, no re-scanning.',
    icon: Smartphone,
    dark: false,
  },
  {
    number: '02',
    title: 'Import & Launch',
    desc: 'Drop a CSV. Map columns. Write a template with {name}. Hit start.',
    icon: FileText,
    dark: true,
  },
  {
    number: '03',
    title: 'Track & Export',
    desc: 'Live progress. Webhook events. One-click CSV reports. Done.',
    icon: BarChart2,
    dark: false,
  },
];

function TabIcon({ icon, dark }) {
  if (!icon) return null;
  const Icon = icon;
  return <Icon className={`w-7 h-7 ${dark ? 'text-white' : 'text-green-600'}`} />;
}

function StepIcon({ icon, dark }) {
  const Icon = icon;
  return (
    <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-6 ${dark ? 'bg-white/10' : 'bg-green-50'}`}>
      <Icon className={`w-6 h-6 ${dark ? 'text-white' : 'text-green-600'}`} />
    </div>
  );
}

export default function Landing() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('campaigns');
  const [email, setEmail] = useState('');

  const handleGetStarted = () => {
    if (user) navigate('/dashboard');
    else navigate('/register');
  };

  const handleDownload = () => {
    if (DESKTOP_EXE_URL) {
      window.open(DESKTOP_EXE_URL, '_blank', 'noopener,noreferrer');
    }
  };

  const isDownloadAvailable = !!DESKTOP_EXE_URL;

  const handleEmailSubmit = (e) => {
    e.preventDefault();
    if (!email) return;
    if (user) navigate('/dashboard');
    else navigate(`/register?email=${encodeURIComponent(email)}`);
  };

  const activeTabData = tabs.find(t => t.id === activeTab) || tabs[0];

  return (
    <div className="min-h-screen bg-[#F4F5F6] text-gray-900 antialiased">
      {/* Subtle grid texture */}
      <div className="fixed inset-0 -z-10 bg-[url('data:image/svg+xml,%3Csvg width=%2240%22 height=%2240%22 viewBox=%220 0 40 40%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cpath d=%22M0 20L40 20M20 0L20 40%22 stroke=%22%23000%22 stroke-width=%220.2%22 opacity=%220.03%22/%3E%3C/svg%3E')] opacity-50" />

      {/* Navigation */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-black/5">
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" aria-label="Main navigation">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-black flex items-center justify-center">
                <Smartphone className="w-5 h-5 text-white" />
              </span>
              <span className="font-bold text-xl tracking-tight">WBM</span>
            </div>

            {/* Center: Floating pill nav */}
            <div className="hidden md:flex items-center gap-1 bg-white/80 backdrop-blur rounded-full border border-black/5 px-1 py-1">
              {navLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors rounded-full"
                >
                  {link.label}
                </a>
              ))}
            </div>

            {/* Right: Download + Get started */}
            <div className="hidden md:flex items-center gap-2">
              <button
                onClick={handleDownload}
                disabled={!isDownloadAvailable}
                className="flex items-center gap-2 bg-gray-100 text-gray-700 font-semibold px-4 py-2.5 rounded-full hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                title={isDownloadAvailable ? 'Download portable .exe' : 'Coming soon'}
              >
                <Download className="w-4 h-4" />
                Download
              </button>
              <button
                onClick={handleGetStarted}
                className="flex items-center gap-2 bg-black text-white font-semibold px-6 py-2.5 rounded-full hover:bg-gray-800 transition-colors"
              >
                Get started
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </nav>
      </header>

      <main className="pt-16">
        {/* HERO */}
        <section className="relative py-24 sm:py-32 lg:py-40 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            {/* Two-tone headline */}
            <div className="text-center max-w-4xl mx-auto mb-10">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-tight">
                <span className="block text-gray-950">Broadcasts that deliver.</span>
                <span className="block text-gray-500 font-normal mt-2">Conversations when needed.</span>
              </h1>
              <p className="mt-6 text-lg sm:text-xl text-gray-600 max-w-2xl mx-auto leading-relaxed">
                Send personalized WhatsApp messages at scale. Local sessions. Zero data leaves your machine.
              </p>

              {/* Email CTA Bar */}
              <div className="mt-10 max-w-md mx-auto flex flex-col sm:flex-row gap-3">
                <form onSubmit={handleEmailSubmit} className="flex-1 flex flex-col sm:flex-row gap-3">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your work email"
                    className="flex-1 px-5 py-3.5 bg-white border border-gray-200 rounded-full text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                    autoComplete="email"
                  />
                  <button
                    type="submit"
                    className="flex items-center gap-2 bg-black text-white font-semibold px-7 py-3.5 rounded-full hover:bg-gray-800 transition-colors whitespace-nowrap"
                  >
                    Get started
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={!isDownloadAvailable}
                  className="flex items-center gap-2 bg-gray-100 text-gray-700 font-semibold px-6 py-3.5 rounded-full hover:bg-gray-200 transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                  title={isDownloadAvailable ? 'Download portable .exe' : 'Coming soon'}
                >
                  <Download className="w-4 h-4" />
                  Download
                </button>
              </div>
              <p className="mt-4 text-sm text-gray-500">No credit card · 14-day free trial · Cancel anytime</p>
            </div>

            {/* BENTO GRID */}
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-4 max-w-7xl mx-auto mt-16">
              {/* Card 1: Integration */}
              <article className="lg:col-span-2 lg:row-span-2 bg-white rounded-3xl border border-black/5 p-8 relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 to-lime-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative z-10 flex flex-col h-full">
                  <div className="flex items-center gap-2 mb-4">
                    <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-medium rounded-full">Integrations</span>
                    <span className="px-3 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded-full">Live</span>
                  </div>
                  <h3 className="text-2xl font-bold tracking-tight mb-6">Everything connected. Nothing complicated.</h3>
                  <div className="flex flex-wrap gap-3 mb-8">
                    {['CSV Import', 'WhatsApp Web', 'Live Logs', 'Webhooks', 'CSV Export', 'Dedupe'].map((t) => (
                      <span key={t} className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full border border-black/5">
                        {t}
                      </span>
                    ))}
                  </div>
                  <div className="mt-auto pt-6 border-t border-black/5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-4xl font-light text-gray-900">10k+</p>
                        <p className="text-gray-500">Messages queued daily</p>
                      </div>
                      <ExternalLink className="w-6 h-6 text-gray-400 hover:text-gray-600" />
                    </div>
                  </div>
                </div>
              </article>

              {/* Card 2: Stat - Gradient */}
              <article className="bg-gradient-to-br from-green-600 via-emerald-500 to-lime-500 rounded-3xl p-8 relative overflow-hidden">
                <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg width=%2260%22 height=%2260%22 viewBox=%220 0 60 60%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cpath d=%22M30 0L60 30L30 60L0 30Z%22 fill=%22none%22 stroke=%22white%22 stroke-width=%220.5%22 opacity=%220.1%22/%3E%3C/svg%3E')] opacity-50" />
                <div className="relative z-10 text-white">
                  <span className="px-3 py-1 bg-white/20 text-xs font-medium rounded-full mb-4 inline-block backdrop-blur">Live Metrics</span>
                  <p className="text-5xl font-light tracking-tight mb-2">98%</p>
                  <p className="text-white/80 text-lg">Delivery rate</p>
                  <div className="mt-8 flex items-center gap-4 text-white/70 text-sm">
                    <span>▲ 2.1% vs last month</span>
                    <span className="px-2 py-0.5 bg-white/20 rounded-full">Updated 2m ago</span>
                  </div>
                </div>
              </article>

              {/* Card 3: Activity Feed */}
              <article className="bg-white rounded-3xl border border-black/5 p-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-medium rounded-full">LIVE</span>
                  <span className="text-xs text-gray-500">Updated 30s ago</span>
                </div>
                <h3 className="font-semibold text-gray-900 mb-4">Activity Feed</h3>
                <div className="space-y-3">
                  {[
                    { action: 'Message sent', contact: 'Sarah Chen', time: '2s ago', status: 'success' },
                    { action: 'Message sent', contact: 'Marcus J.', time: '5s ago', status: 'success' },
                    { action: 'Failed', contact: 'Emily R.', time: '12s ago', status: 'failed', reason: 'Invalid number' },
                    { action: 'Message sent', contact: 'James P.', time: '18s ago', status: 'success' },
                    { action: 'Campaign paused', contact: 'Summer Sale 2024', time: '1m ago', status: 'warning' },
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-black/5">
                      <div className={`w-2 h-2 rounded-full ${item.status === 'success' ? 'bg-green-500' : item.status === 'failed' ? 'bg-red-500' : 'bg-amber-500'}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{item.action} · {item.contact}</p>
                        <p className="text-xs text-gray-500">{item.reason || ''}</p>
                      </div>
                      <span className="text-xs text-gray-400">{item.time}</span>
                    </div>
                  ))}
                </div>
              </article>

              {/* Card 4: Metric */}
              <article className="bg-white rounded-3xl border border-black/5 p-6 flex flex-col justify-between">
                <div>
                  <span className="px-3 py-1 bg-purple-100 text-purple-700 text-xs font-medium rounded-full mb-4 inline-block">Benchmark</span>
                  <p className="text-4xl font-light text-gray-900">2 min</p>
                  <p className="text-gray-500">Average setup time</p>
                </div>
                <div className="pt-4 border-t border-black/5">
                  <p className="text-sm text-gray-500">Faster than 94% of teams</p>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* METRICS ROW */}
        <section className="py-20 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {metrics.map((metric, i) => (
                <article key={i} className="bg-white rounded-2xl border border-black/5 p-6 hover:border-green-200 transition-colors">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-11 h-11 rounded-xl bg-green-50 flex items-center justify-center">
                      <metric.icon className="w-6 h-6 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 uppercase tracking-wider">KPI</p>
                      <p className="text-xs text-gray-400">Last 30 days</p>
                    </div>
                  </div>
                  <p className="text-4xl font-light text-gray-900 tracking-tight">{metric.value}</p>
                  <p className="text-gray-500 mt-1">{metric.label}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* TABBED FEATURE SHOWCASE */}
        <section id="features" className="py-24 px-4 sm:px-6 lg:px-8 bg-white">
          <div className="max-w-7xl mx-auto">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-medium rounded-full mb-4 inline-block">Features</span>
              <h2 className="text-4xl sm:text-5xl font-bold tracking-tight leading-tight">
                <span className="block text-gray-950">Built for teams</span>
                <span className="block text-gray-500 font-normal mt-2">who move fast</span>
              </h2>
            </div>

            {/* Tab Switcher */}
            <div className="flex justify-center gap-1 bg-gray-100 rounded-xl p-1 w-fit mx-auto mb-12">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-6 py-2.5 text-sm font-medium rounded-lg transition-all ${
                    activeTab === tab.id
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="grid lg:grid-cols-2 gap-12 items-start">
              {/* Left: Copy */}
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-medium rounded-full">
                    {activeTabData.badge}
                  </span>
                </div>
                <h3 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
                  <span className="block text-gray-950">{activeTabData.title.split('.')[0]}.</span>
                  <span className="block text-gray-500 font-normal">{activeTabData.subtitle}</span>
                </h3>
                <p className="text-lg text-gray-600 leading-relaxed">
                  {activeTabData.desc}
                </p>
                <div className="flex items-center gap-4 pt-4">
                  <TabIcon icon={activeTabData.icon} dark={false} />
                  <div>
                    <p className="font-semibold text-gray-900">Zero lock-in</p>
                    <p className="text-sm text-gray-500">Export data anytime</p>
                  </div>
                </div>
              </div>

              {/* Right: Mock UI */}
              <div className="relative">
                {activeTabData.mock}
              </div>
            </div>
          </div>
        </section>

        {/* 3-STEP ROLLOUT */}
        <section id="how-it-works" className="py-24 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-medium rounded-full mb-4 inline-block">Get started</span>
              <h2 className="text-4xl sm:text-5xl font-bold tracking-tight leading-tight">
                <span className="block text-gray-950">Live in minutes,</span>
                <span className="block text-gray-500 font-normal mt-2">not days</span>
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {steps.map((step, i) => (
                <article
                  key={i}
                  className={`rounded-3xl p-8 relative overflow-hidden ${step.dark ? 'bg-[#0D0D0D] text-white' : 'bg-white text-gray-900 border border-black/5'}`}
                >
                  <div className="absolute top-6 right-6 text-gray-300/20 text-7xl font-light">{step.number}</div>
                  <div className="relative z-10 flex flex-col h-full">
                    <StepIcon icon={step.icon} dark={step.dark} />
                    <h3 className="text-xl font-semibold tracking-tight mb-3">{step.title}</h3>
                    <p className={`leading-relaxed flex-1 ${step.dark ? 'text-gray-400' : 'text-gray-500'}`}>{step.desc}</p>
                    <div className="mt-6 pt-6 border-t {step.dark ? 'border-white/10' : 'border-black/5'}">
                      <span className={`text-sm font-medium ${step.dark ? 'text-white/70' : 'text-gray-600'}`}>Step {i + 1} of 3</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* CAMPAIGNS SECTION */}
        <section id="campaigns" className="py-24 px-4 sm:px-6 lg:px-8 bg-white">
          <div className="max-w-7xl mx-auto text-center">
            <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-medium rounded-full mb-4 inline-block">Campaigns</span>
            <h2 className="text-4xl sm:text-5xl font-bold tracking-tight leading-tight mb-6">
              <span className="block text-gray-950">Your campaigns.</span>
              <span className="block text-gray-500 font-normal mt-2">One dashboard.</span>
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto mb-12">
              Create, launch, and track every WhatsApp broadcast from a single interface. No context switching.
            </p>
            <button onClick={handleGetStarted} className="inline-flex items-center gap-2 bg-black text-white font-semibold px-8 py-3.5 rounded-full hover:bg-gray-800 transition-colors">
              Start your first campaign
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </section>

        {/* PRICING SECTION */}
        <section id="pricing" className="py-24 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto text-center">
            <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-medium rounded-full mb-4 inline-block">Pricing</span>
            <h2 className="text-4xl sm:text-5xl font-bold tracking-tight leading-tight mb-6">
              <span className="block text-gray-950">Simple, transparent.</span>
              <span className="block text-gray-500 font-normal mt-2">No per-message fees.</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
              {[
                { name: 'Starter', price: 'Free', features: ['Up to 1,000 messages/mo', 'CSV import', 'Live logs', 'CSV export'], cta: 'Start free' },
                { name: 'Pro', price: '$29/mo', features: ['Up to 50,000 messages/mo', 'Webhooks', 'A/B testing', 'Priority support', 'Everything in Starter'], cta: 'Get Pro', highlight: true },
                { name: 'Team', price: '$99/mo', features: ['Unlimited messages', 'SSO', 'Audit logs', 'Dedicated support', 'Everything in Pro'], cta: 'Contact sales' },
              ].map((plan, i) => (
                <article
                  key={i}
                  className={`rounded-2xl p-8 ${plan.highlight ? 'bg-black text-white' : 'bg-white border border-black/5'}`}
                >
                  <p className={`text-sm font-medium mb-1 ${plan.highlight ? 'text-green-400' : 'text-gray-500'}`}>{plan.name}</p>
                  <p className={`text-5xl font-light tracking-tight mb-2 ${plan.highlight ? 'text-white' : 'text-gray-900'}`}>{plan.price}</p>
                  <ul className="space-y-3 mb-8">
                    {plan.features.map((f, j) => (
                      <li key={j} className={`flex items-center gap-2 text-sm ${plan.highlight ? 'text-gray-300' : 'text-gray-600'}`}>
                        <CheckCircle2 className={`w-4 h-4 flex-shrink-0 ${plan.highlight ? 'text-green-400' : 'text-green-600'}`} />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <button className={`w-full py-3 rounded-full font-semibold transition-colors ${
                    plan.highlight
                      ? 'bg-white text-black hover:bg-gray-100'
                      : 'bg-black text-white hover:bg-gray-800'
                  }`}>
                    {plan.cta}
                  </button>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="relative bg-gray-950 text-white">
        {/* Gradient strip */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-r from-green-600 via-emerald-500 to-lime-500 opacity-20" />
        {/* Giant WBM wordmark */}
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 -translate-y-1/2 text-8xl lg:text-12xl font-black text-white/5 tracking-tight pointer-events-none">
          WBM
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
            <div className="lg:col-span-2">
              <div className="flex items-center gap-2 mb-4">
                <span className="w-8 h-8 rounded-xl bg-white flex items-center justify-center">
                  <Smartphone className="w-5 h-5 text-gray-900" />
                </span>
                <span className="font-bold text-xl tracking-tight">WBM</span>
              </div>
              <p className="text-gray-400 max-w-xs">
                WhatsApp Bulk Messenger. Local sessions. Zero cloud. Total control.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Product</h4>
              <ul className="space-y-2 text-gray-400 text-sm">
                {['Campaigns', 'Contacts', 'Live Tracking', 'Webhooks', 'API'].map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-gray-400 text-sm">
                {['About', 'Blog', 'Careers', 'Press', 'Contact'].map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Legal</h4>
              <ul className="space-y-2 text-gray-400 text-sm">
                {['Privacy', 'Terms', 'Security', 'Cookies'].map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-gray-500 text-sm">© 2025 WBM. MIT Licensed. Built by developers, for developers.</p>
            <a
              href="https://github.com/agrwl-utkarsh/wbm"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              View on GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}