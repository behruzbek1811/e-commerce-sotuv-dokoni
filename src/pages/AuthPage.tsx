import React, { useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext.tsx';
import { t } from '../shared/i18n.ts';

export const AuthPage: React.FC = () => {
  const { route, language, setSession, navigate, showToast } = useStore();
  const nextPath = useMemo(() => {
    const queryStr = route.includes('?') ? route.slice(route.indexOf('?')) : '';
    const raw = new URLSearchParams(queryStr).get('next') || '/account';
    // Prevent open redirect: only allow internal root-relative SPA paths
    return raw.startsWith('/') && !raw.startsWith('//') ? raw : '/account';
  }, [route]);

  const [method, setMethod] = useState<'email' | 'otp'>('email');
  const [emailMode, setEmailMode] = useState<'login' | 'register'>('login');

  // Email form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [optionalPhone, setOptionalPhone] = useState('');

  // OTP form state
  const [otpPhone, setOtpPhone] = useState('+998');
  const [otpName, setOtpName] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [sandboxOtpNotice, setSandboxOtpNotice] = useState<{
    notice: string;
    sandboxCode?: string;
  } | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const endpoint =
        emailMode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload =
        emailMode === 'register'
          ? { fullName, email, password, phone: optionalPhone || undefined }
          : { email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Authentication failed');
      setSession(data.token, data.user);
      showToast(`Welcome, ${data.user.fullName}`);
      navigate(nextPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication error');
    } finally {
      setBusy(false);
    }
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch('/api/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: otpPhone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not request code');
      setOtpSent(true);
      setSandboxOtpNotice({
        notice: data.notice,
        sandboxCode: data.sandboxCode,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP request error');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: otpPhone,
          code: otpCode,
          fullName: otpName || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Verification failed');
      setSession(data.token, data.user);
      showToast(`Welcome, ${data.user.fullName}`);
      navigate(nextPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-8 py-14">
      <div className="bg-white rounded-3xl border border-[#101114]/10 p-8 sm:p-10 space-y-7">
        <div className="space-y-2">
          <p className="font-display text-xs font-bold tracking-[0.22em] text-[#555961]">
            NEXORA
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#101114]">
            {t(language, 'authTitle')}
          </h1>
        </div>

        {/* Auth Method Segmented Switch */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#F5F5F2] rounded-xl">
          <button
            type="button"
            onClick={() => {
              setMethod('email');
              setError(null);
            }}
            className={`py-2.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              method === 'email'
                ? 'bg-[#101114] text-[#F5F5F2]'
                : 'text-[#555961] hover:text-[#101114]'
            }`}
          >
            {t(language, 'authTabEmail')}
          </button>
          <button
            type="button"
            onClick={() => {
              setMethod('otp');
              setError(null);
            }}
            className={`py-2.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              method === 'otp'
                ? 'bg-[#101114] text-[#F5F5F2]'
                : 'text-[#555961] hover:text-[#101114]'
            }`}
          >
            {t(language, 'authTabOtp')}
          </button>
        </div>

        {method === 'email' ? (
          <form onSubmit={handleEmailAuth} className="space-y-4">
            <div className="flex items-center gap-4 text-xs pb-1">
              <button
                type="button"
                onClick={() => setEmailMode('login')}
                className={`font-semibold cursor-pointer ${
                  emailMode === 'login'
                    ? 'text-[#101114] underline underline-offset-4'
                    : 'text-[#555961]'
                }`}
              >
                {t(language, 'signIn')}
              </button>
              <button
                type="button"
                onClick={() => setEmailMode('register')}
                className={`font-semibold cursor-pointer ${
                  emailMode === 'register'
                    ? 'text-[#101114] underline underline-offset-4'
                    : 'text-[#555961]'
                }`}
              >
                {t(language, 'register')}
              </button>
            </div>

            {emailMode === 'register' && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#555961] block">
                  {t(language, 'fullName')}
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-sm"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#555961] block">
                {t(language, 'emailLabel')}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#555961] block">
                {t(language, 'passwordLabel')}
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-sm"
              />
            </div>

            {emailMode === 'register' && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#555961] block">
                  {t(language, 'phoneLabel')} (optional)
                </label>
                <input
                  type="tel"
                  value={optionalPhone}
                  onChange={(e) => setOptionalPhone(e.target.value)}
                  placeholder="+998901234567"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-sm font-mono"
                />
              </div>
            )}

            {error && <p className="text-xs text-red-700">{error}</p>}

            <button
              type="submit"
              disabled={busy}
              className="w-full h-12 rounded-xl bg-[#101114] text-[#F5F5F2] text-sm font-semibold hover:bg-[#23262E] transition-colors cursor-pointer disabled:opacity-60"
            >
              {emailMode === 'register' ? t(language, 'register') : t(language, 'signIn')}
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            {!otpSent ? (
              <form onSubmit={handleRequestOtp} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#555961] block">
                    {t(language, 'phoneLabel')}
                  </label>
                  <input
                    type="tel"
                    required
                    value={otpPhone}
                    onChange={(e) => setOtpPhone(e.target.value)}
                    placeholder="+998901234567"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-sm font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#555961] block">
                    {t(language, 'fullName')} (new accounts)
                  </label>
                  <input
                    type="text"
                    value={otpName}
                    onChange={(e) => setOtpName(e.target.value)}
                    placeholder="Azizbek Karimov"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-sm"
                  />
                </div>
                {error && <p className="text-xs text-red-700">{error}</p>}
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-12 rounded-xl bg-[#101114] text-[#F5F5F2] text-sm font-semibold hover:bg-[#23262E] transition-colors cursor-pointer"
                >
                  {t(language, 'requestOtp')}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                {sandboxOtpNotice && (
                  <div className="p-4 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 space-y-1.5 text-xs">
                    <p className="text-[#555961]">{sandboxOtpNotice.notice}</p>
                    {sandboxOtpNotice.sandboxCode && (
                      <p className="font-mono text-sm font-semibold text-[#101114]">
                        Sandbox Test Code: {sandboxOtpNotice.sandboxCode}
                      </p>
                    )}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#555961] block">
                    {t(language, 'otpCodeLabel')}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="000000"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-base font-mono tracking-[0.25em] text-center"
                  />
                </div>
                {error && <p className="text-xs text-red-700">{error}</p>}
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-12 rounded-xl bg-[#101114] text-[#F5F5F2] text-sm font-semibold hover:bg-[#23262E] transition-colors cursor-pointer"
                >
                  {t(language, 'verifyOtp')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOtpSent(false);
                    setOtpCode('');
                  }}
                  className="w-full text-xs text-[#555961] hover:text-[#101114] cursor-pointer"
                >
                  Change phone number
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
