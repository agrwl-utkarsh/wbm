import { useAuth } from '../context/AuthContext';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Smartphone,
  Download,
  ExternalLink,
  Users,
  Shield,
  Clock,
  ArrowRight,
  Check,
  Github,
} from 'lucide-react';

const features = [
  {
    icon: Users,
    title: 'Bulk Messaging',
    desc: 'Send personalized WhatsApp messages to thousands of contacts at once via WhatsApp Web.',
  },
  {
    icon: Smartphone,
    title: 'Personalization',
    desc: 'Use {name} and dynamic placeholders from your CSV/XLSX for custom greetings per contact.',
  },
  {
    icon: Shield,
    title: 'Local Session',
    desc: 'Scan QR once — session persists locally in wa_sessions/. No cloud, no data leaves your machine.',
  },
  {
    icon: Clock,
    title: 'Anti-Ban Delays',
    desc: 'Randomized human-like delays (8–14s) between messages to avoid rate limits.',
  },
];

const steps = [
  { number: '01', title: 'Connect', desc: 'Open the web app and scan the QR code with your WhatsApp mobile app.' },
  { number: '02', title: 'Upload', desc: 'Import contacts via CSV/XLSX (Name, Phone columns). Preview & validate.' },
  { number: '03', title: 'Send', desc: 'Write a template with {name}, start the campaign, and watch live progress.' },
];

export default function Landing() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const handleDownload = () => {
    if (user) {
      window.open('https://github.com/agrwl-utkarsh/wbm/releases/latest', '_blank');
    } else {
      navigate('/login?redirect=/download');
    }
  };

  const handleLaunch = () => {
    if (user) {
      navigate('/dashboard');
    } else {
      navigate('/login?redirect=/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-bg-app text-text-primary">
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-sm border-b border-border">
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" aria-label="Main navigation">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-wa-green flex items-center justify-center">
                <Smartphone className="w-5 h-5 text-white" />
              </span>
              <span className="font-bold text-xl text-text-primary">WBM</span>
            </div>
            <div className="flex items-center gap-4">
              <a href="https://github.com/agrwl-utkarsh/wbm" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-sm text-text-secondary hover:text-wa-green transition-colors">
                <Github className="w-5 h-5" />
                GitHub
              </a>
              <button onClick={handleLaunch} className="btn-secondary text-sm">
                {user ? 'Dashboard' : 'Launch Web App'}
              </button>
              <button onClick={handleDownload} className="btn-primary text-sm">
                <Download className="w-4 h-4" />
                Download
              </button>
            </div>
          </div>
        </nav>
      </header>

      <main className="pt-16">
        <section className="relative overflow-hidden bg-gradient-to-b from-white to-bg-app py-20 lg:py-32">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-text-primary tracking-tight">
              WhatsApp Bulk Messenger
            </h1>
            <p className="mt-6 text-lg sm:text-xl text-text-secondary max-w-3xl mx-auto">
              Send personalized WhatsApp messages at scale. Run locally, own your data, no monthly fees.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
              <button onClick={handleLaunch} className="btn-primary px-8 py-3 text-lg flex items-center gap-2">
                <Smartphone className="w-5 h-5" />
                Launch Web App
              </button>
              <button onClick={handleDownload} className="btn-secondary px-8 py-3 text-lg flex items-center gap-2">
                <Download className="w-5 h-5" />
                Download Portable .exe
              </button>
            </div>
            <p className="mt-6 text-sm text-text-muted">
              Open source • MIT licensed • <a href="https://github.com/agrwl-utkarsh/wbm" target="_blank" rel="noopener noreferrer" className="text-wa-green hover:underline">View on GitHub</a>
            </p>
          </div>
        </section>

        <section className="py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold text-text-primary">Why WBM?</h2>
              <p className="mt-4 text-text-secondary max-w-2xl mx-auto">Built for teams who need reliable WhatsApp outreach without SaaS lock-in.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {features.map((feature, i) => (
                <article key={i} className="card p-6 hover:border-wa-green/50 transition-colors">
                  <div className="w-12 h-12 rounded-xl bg-wa-green-light flex items-center justify-center mb-4">
                    <feature.icon className="w-6 h-6 text-wa-green" />
                  </div>
                  <h3 className="text-lg font-semibold text-text-primary mb-2">{feature.title}</h3>
                  <p className="text-text-secondary">{feature.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 bg-bg-app">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold text-text-primary">How It Works</h2>
              <p className="mt-4 text-text-secondary max-w-2xl mx-auto">Three steps to your first campaign.</p>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {steps.map((step, i) => (
                <div key={i} className="relative">
                  <div className="absolute -left-6 top-0 w-12 h-12 rounded-full bg-wa-green-light flex items-center justify-center text-wa-green font-bold text-xl">
                    {step.number}
                  </div>
                  <div className="card p-6 pl-14">
                    <h3 className="text-lg font-semibold text-text-primary mb-2">{step.title}</h3>
                    <p className="text-text-secondary">{step.desc}</p>
                  </div>
                  {i < steps.length - 1 && (
                    <div className="hidden lg:block absolute left-[calc(50%+6px)] top-6 w-full h-0.5 bg-dashed border-t border-border" style={{ borderDash: '8 8' }} />
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl font-bold text-text-primary">Ready to Start?</h2>
            <p className="mt-4 text-text-secondary max-w-2xl mx-auto mb-8">
              Join developers and teams using WBM for reliable WhatsApp outreach.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button onClick={handleLaunch} className="btn-primary px-8 py-3 text-lg flex items-center gap-2">
                <Smartphone className="w-5 h-5" />
                Launch Web App
              </button>
              <a href="https://github.com/agrwl-utkarsh/wbm" target="_blank" rel="noopener noreferrer" className="btn-secondary px-8 py-3 text-lg flex items-center gap-2">
                <Github className="w-5 h-5" />
                View Source on GitHub
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-text-primary text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-text-muted text-sm">
            WBM Web — Open source WhatsApp Bulk Messenger.
            <a href="https://github.com/agrwl-utkarsh/wbm" target="_blank" rel="noopener noreferrer" className="text-wa-green-light hover:underline ml-1">
              MIT License
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}