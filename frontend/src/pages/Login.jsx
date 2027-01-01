import { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Smartphone, Eye, EyeOff, Loader2, Mail, Lock, User, ArrowRight, Check } from 'lucide-react';

const features = [
  { icon: Smartphone, text: 'WhatsApp Web connection — local session, no cloud' },
  { icon: User, text: 'Contact management — CSV import with smart dedupe' },
  { icon: ArrowRight, text: 'Campaign sending — real-time progress, CSV export' },
];

export default function Login() {
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({
    email: '',
    password: '',
    fullName: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/dashboard';

  const validate = () => {
    const newErrors = {};
    if (!form.email) newErrors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) newErrors.email = 'Invalid email format';
    if (!form.password) newErrors.password = 'Password is required';
    else if (form.password.length < 6) newErrors.password = 'Password must be at least 6 characters';
    if (isRegister) {
      if (!form.fullName) newErrors.fullName = 'Full name is required';
      if (form.password !== form.confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      if (isRegister) {
        await register(form.email, form.password, form.fullName);
      } else {
        await login(form.email, form.password);
      }
      navigate(redirect);
    } catch (err) {
      setErrors({ submit: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const inputClassName = 'w-full px-4 py-3 rounded-xl bg-[#F9FAFB] border border-black/[0.08] text-[#111111] placeholder-[#9CA3AF] focus:outline-none focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 transition-all duration-200';

  return (
    <div className="min-h-screen bg-[#F4F5F6]">
      {/* Minimal top bar */}
      <header className="border-b border-black/[0.06] bg-white/80 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            <Link to="/" className="flex items-center gap-2" aria-label="WBM Home">
              <span className="w-7 h-7 rounded-xl bg-[#0A0A0A] flex items-center justify-center">
                <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect>
                  <path d="M12 18h.01"></path>
                </svg>
              </span>
              <span className="font-bold text-xl tracking-tight">WBM</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center py-12 sm:py-20 px-4">
        <div className="w-full max-w-4xl lg:grid lg:grid-cols-2 gap-8">
          {/* Left Panel - Dark Panel (Desktop only) */}
          <aside className="hidden lg:block relative">
            <div className="bg-[#0D0D0D] text-white rounded-3xl p-10 flex flex-col justify-between h-full min-h-[500px] overflow-hidden">
              {/* Accent glow */}
              <div className="absolute inset-0 bg-gradient-to-br from-[#10B981]/5 to-[#65E334]/5 pointer-events-none" />
              
              <div className="relative z-10 flex flex-col h-full">
                {/* Logo */}
                <div className="flex items-center gap-3 mb-12">
                  <span className="w-10 h-10 rounded-xl bg-white flex items-center justify-center">
                    <svg className="w-6 h-6 text-[#0D0D0D]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect>
                      <path d="M12 18h.01"></path>
                    </svg>
                  </span>
                  <span className="font-bold text-2xl tracking-tight">WBM</span>
                </div>

                {/* Two-tone headline */}
                <div className="mb-12">
                  <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight text-white">
                    Broadcasts that deliver.
                  </h2>
                  <p className="text-[#9CA3AF] font-normal mt-3 text-lg leading-relaxed">
                    Conversations when needed.
                  </p>
                </div>

                {/* Feature rows */}
                <div className="space-y-5 flex-1">
                  {features.map((feature, i) => (
                    <div key={i} className="flex items-start gap-4 p-4 rounded-2xl bg-white/5 border border-white/10 hover:border-white/20 transition-all">
                      <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center flex-shrink-0">
                        <feature.icon className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <p className="text-white font-medium text-sm">{feature.text}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Accent corner */}
                <div className="absolute bottom-0 right-0 w-48 h-48 bg-gradient-to-tl from-[#10B981]/20 to-transparent rounded-bl-3xl pointer-events-none" />
              </div>
            </div>
          </aside>

          {/* Right Panel - Form */}
          <div className="relative w-full">
            <div className="bg-white rounded-3xl border border-black/[0.06] p-8 sm:p-10">
              <div className="text-center mb-10">
                <h1 className="text-3xl font-bold tracking-tight text-[#111111]">
                  {isRegister ? 'Create your account' : 'Welcome back'}
                </h1>
                <p className="text-[#6B7280] mt-3 text-lg">
                  {isRegister ? 'Start sending personalized WhatsApp messages at scale' : 'Sign in to your WBM workspace'}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                {isRegister && (
                  <div>
                    <label className="block text-sm font-medium text-[#111111] mb-2">Full Name</label>
                    <div className="relative">
                      <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#9CA3AF]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                        <circle cx="12" cy="7" r="4"></circle>
                      </svg>
                      <input
                        type="text"
                        name="fullName"
                        value={form.fullName}
                        onChange={handleChange}
                        className={`w-full px-4 py-3 rounded-xl bg-[#F9FAFB] border border-black/[0.08] text-[#111111] placeholder-[#9CA3AF] focus:outline-none focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 transition-all duration-200 pl-10`}
                        placeholder="John Doe"
                        autoComplete="name"
                      />
                    <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#9CA3AF]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                      <circle cx="12" cy="7" r="4"></circle>
                    </svg>
                    {errors.fullName && <p className="mt-1.5 text-sm text-rose-600">{errors.fullName}</p>}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-[#111111] mb-2">Email</label>
                <div className="relative">
                  <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#9CA3AF]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="4" width="20" height="16" rx="2"></rect>
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path>
                  </svg>
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    className="w-full px-4 py-3 rounded-xl bg-[#F9FAFB] border border-black/[0.08] text-[#111111] placeholder-[#9CA3AF] focus:outline-none focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 transition-all duration-200 pl-10"
                    placeholder="you@example.com"
                    autoComplete="email"
                  />
                </div>
                {errors.email && <p className="mt-1.5 text-sm text-rose-600">{errors.email}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-[#111111] mb-2">Password</label>
                <div className="relative">
                  <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#9CA3AF]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2"></rect>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                  </svg>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    className="w-full px-4 py-3 rounded-xl bg-[#F9FAFB] border border-black/[0.08] text-[#111111] placeholder-[#9CA3AF] focus:outline-none focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 transition-all duration-200 pl-10 pr-12"
                    placeholder="••••••••"
                    autoComplete={isRegister ? 'new-password' : 'current-password'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#111111] transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"></path>
                        <path d="M1 1l22 22"></path>
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                        <circle cx="12" cy="12" r="3"></circle>
                      </svg>
                    )}
                  </button>
                </div>
                {errors.password && <p className="mt-1.5 text-sm text-rose-600">{errors.password}</p>}
              </div>

              {isRegister && (
                <div>
                  <label className="block text-sm font-medium text-[#111111] mb-2">Confirm Password</label>
                  <div className="relative">
                    <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#9CA3AF]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="11" width="18" height="11" rx="2"></rect>
                      <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                    </svg>
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      name="confirmPassword"
                      value={form.confirmPassword}
                      onChange={handleChange}
                      className="w-full px-4 py-3 rounded-xl bg-[#F9FAFB] border border-black/[0.08] text-[#111111] placeholder-[#9CA3AF] focus:outline-none focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 transition-all duration-200 pl-10 pr-12"
                      placeholder="••••••••"
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#111111] transition-colors"
                      aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                    >
                      {showConfirmPassword ? (
                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"></path>
                          <path d="M1 1l22 22"></path>
                        </svg>
                      ) : (
                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                          <circle cx="12" cy="12" r="3"></circle>
                        </svg>
                      )}
                    </button>
                  </div>
                  {errors.confirmPassword && <p className="mt-1.5 text-sm text-rose-600">{errors.confirmPassword}</p>}
                </div>
              )}

              {errors.submit && (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-100 text-rose-700 text-sm text-center">
                  {errors.submit}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-[#0A0A0A] hover:bg-[#1F1F1F] text-white font-semibold rounded-full transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="w-5 h-5 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" strokeOpacity="0.25"></circle>
                      <path d="M12 2a10 10 0 0 1 10 10" strokeOpacity="1"></path>
                    </svg>
                    Please wait...
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    {isRegister ? 'Create Account' : 'Sign In'}
                    <ArrowRight className="w-4 h-4" />
                  </span>
                )}
              </button>
            </form>

            <p className="mt-8 text-center text-[#6B7280] text-sm">
              {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
              <button
                type="button"
                onClick={() => {
                  setIsRegister(!isRegister);
                  setErrors({});
                  setForm({ email: '', password: '', fullName: '', confirmPassword: '' });
                }}
                className="font-medium text-[#10B981] hover:text-[#059669] transition-colors"
              >
                {isRegister ? 'Sign In' : 'Create Account'}
              </button>
            </p>

            <p className="mt-8 text-center text-xs text-[#9CA3AF]">
              By continuing, you agree to our{' '}
              <a href="#" className="underline hover:text-[#111111]">Terms of Service</a>{' '}
              and{' '}
              <a href="#" className="underline hover:text-[#111111]">Privacy Policy</a>
            </p>
          </div>
        </div>
        </div>
      </main>
    </div>
  );
}