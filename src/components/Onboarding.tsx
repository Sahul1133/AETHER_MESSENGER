import React, { useState } from 'react';
import { Mail, Phone, ShieldCheck, ArrowRight, Sparkles, AlertCircle, Eye, Globe, ChevronDown, Check, Smartphone, HelpCircle } from 'lucide-react';
import { User } from '../types';

interface OnboardingProps {
  onLoginSuccess: (user: User, token: string) => void;
  idPrefix: string;
}

const COUNTRIES = [
  { name: 'United States', code: '+1', flag: '🇺🇸' },
  { name: 'India', code: '+91', flag: '🇮🇳' },
  { name: 'United Kingdom', code: '+44', flag: '🇬🇧' },
  { name: 'Canada', code: '+1', flag: '🇨🇦' },
  { name: 'Germany', code: '+49', flag: '🇩🇪' },
  { name: 'Australia', code: '+61', flag: '🇦🇺' },
  { name: 'Singapore', code: '+65', flag: '🇸🇬' },
  { name: 'Japan', code: '+81', flag: '🇯🇵' },
  { name: 'Brazil', code: '+55', flag: '🇧🇷' },
];

export default function Onboarding({ onLoginSuccess, idPrefix }: OnboardingProps) {
  const [authMethod, setAuthMethod] = useState<'phone' | 'email'>('phone');
  const [selectedCountry, setSelectedCountry] = useState(COUNTRIES[0]);
  const [phoneBody, setPhoneBody] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [nameVal, setNameVal] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showCountryDropdown, setShowCountryDropdown] = useState(false);

  const getContactValue = () => {
    if (authMethod === 'phone') {
      return `${selectedCountry.code}${phoneBody.replace(/\D/g, '')}`;
    }
    return emailInput.trim();
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const contact = getContactValue();

    if (!contact) {
      setErrorMsg(authMethod === 'email' ? 'Please enter a valid email address' : 'Please enter a phone number');
      return;
    }

    if (authMethod === 'email' && !contact.includes('@')) {
      setErrorMsg('Emails must contain an @ symbol');
      return;
    }

    if (authMethod === 'phone' && phoneBody.length < 4) {
      setErrorMsg('Please enter a valid phone number length');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const res = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contact, type: authMethod })
      });

      if (!res.ok) {
        throw new Error('Failed to send verification code');
      }

      const data = await res.json();
      setOtpSent(true);
      setSuccessMsg(`Verification code sent to ${contact}.`);
    } catch (err: any) {
      setErrorMsg(err.message || 'Unable to connect to login gateway');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode.trim()) {
      setErrorMsg('Please input the 6-digit OTP code');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const contact = getContactValue();
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contact,
          code: otpCode,
          name: nameVal.trim() || undefined
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Incorrect OTP code');
      }

      onLoginSuccess(data.user, data.token);
    } catch (err: any) {
      setErrorMsg(err.message || 'OTP verification failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#111921] text-slate-100 flex flex-col justify-between p-4 font-sans selection:bg-[#2481cc]/30" id={`${idPrefix}-onboarding-wrapper`}>
      {/* Background decoration representing ambient telegram aesthetic */}
      <div className="absolute top-0 left-0 w-full h-[320px] bg-[#1d2733] -z-10 border-b border-white/5" />

      {/* Header bar */}
      <header className="max-w-4xl mx-auto w-full flex items-center justify-between py-3 px-2 z-10">
        <div className="flex items-center gap-2">
          {/* Telegram-blue logo with stylized nested paper plane */}
          <div className="w-10 h-10 bg-[#2481cc] rounded-full flex items-center justify-center shadow-md">
            <svg className="w-6 h-6 text-white transform -translate-x-0.5 translate-y-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13"></line>
              <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
            </svg>
          </div>
          <div>
            <span className="font-extrabold text-lg text-white tracking-tight">ÆTHER</span>
            <p className="text-[10px] text-sky-400 font-mono leading-none tracking-widest">MESSENGER</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] bg-[#182533] text-slate-400 border border-white/5 py-1 px-2.5 rounded-full font-mono">
            v2.5 WEB-K
          </span>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-xl mx-auto w-full flex-grow flex flex-col items-center justify-center my-6 z-10">
        <div className="w-full bg-[#17212b] rounded-[24px] p-6 sm:p-10 shadow-[0_12px_40px_rgba(0,0,0,0.5)] border border-[#24303f]">
          
          {/* Authentic Logo block */}
          <div className="flex flex-col items-center text-center mb-8">
            <div className="w-20 h-20 bg-[#2481cc] rounded-[24px] flex items-center justify-center shadow-lg shadow-[#2481cc]/20 mb-4 animate-bounce duration-1000">
              <svg className="w-12 h-12 text-white transform -translate-x-1 translate-y-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"></line>
                <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              {otpSent ? 'Enter Passcode' : 'Sign in to Nexus Collab'}
            </h1>
            <p className="text-xs text-slate-400 mt-2 max-w-sm leading-relaxed">
              {otpSent 
                ? `We have dispatched a verification passcode to ${getContactValue()}.`
                : 'Please choose email or phone number to register or synchronize your secure conversation loops.'}
            </p>
          </div>

          {errorMsg && (
            <div className="mb-6 p-4 bg-red-950/40 border border-red-500/30 text-red-300 rounded-xl flex items-start gap-2 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-6 p-4 bg-emerald-950/40 border border-emerald-500/20 text-emerald-300 rounded-xl flex items-start gap-2 text-xs">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {!otpSent ? (
            <div className="space-y-6">
              {/* Method choice tab */}
              <div className="flex bg-[#0e1621] p-1 rounded-xl border border-white/5">
                <button
                  type="button"
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                    authMethod === 'phone'
                      ? 'bg-[#2481cc] text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  onClick={() => {
                    setAuthMethod('phone');
                    setErrorMsg('');
                  }}
                >
                  Phone Number
                </button>
                <button
                  type="button"
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                    authMethod === 'email'
                      ? 'bg-[#2481cc] text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  onClick={() => {
                    setAuthMethod('email');
                    setErrorMsg('');
                  }}
                >
                  Email Address
                </button>
              </div>

              <form onSubmit={handleSendOtp} className="space-y-5">
                {authMethod === 'phone' ? (
                  <div className="space-y-4">
                    {/* Country Selector */}
                    <div className="relative">
                      <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-500 mb-1">
                        Country
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowCountryDropdown(!showCountryDropdown)}
                        className="w-full bg-[#202b36] border border-[#2f3e4e] hover:border-slate-600 rounded-xl px-4 py-3 text-xs flex justify-between items-center text-left text-white focus:outline-none transition-colors"
                      >
                        <span className="flex items-center gap-2">
                          <span className="text-sm">{selectedCountry.flag}</span>
                          <span>{selectedCountry.name}</span>
                        </span>
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                      </button>

                      {showCountryDropdown && (
                        <div className="absolute left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-[#202b36] border border-[#2f3e4e] rounded-xl shadow-2xl z-20 font-sans text-xs">
                          {COUNTRIES.map((country, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                setSelectedCountry(country);
                                setShowCountryDropdown(false);
                              }}
                              className="w-full px-4 py-2 text-left hover:bg-[#2b394a] text-white flex items-center justify-between"
                            >
                              <span className="flex items-center gap-2">
                                <span>{country.flag}</span>
                                <span>{country.name}</span>
                              </span>
                              <span className="font-mono text-slate-450 font-bold">{country.code}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Phone body */}
                    <div className="space-y-1">
                      <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-500" htmlFor="phone-body-input">
                        Phone Number
                      </label>
                      <div className="flex gap-2">
                        <div className="bg-[#182533] border border-[#2f3e4e] rounded-xl px-4 py-3 font-mono text-xs text-white select-none shrink-0 flex items-center justify-center">
                          {selectedCountry.code}
                        </div>
                        <input
                          id="phone-body-input"
                          type="tel"
                          placeholder="e.g. 555-0199"
                          className="flex-1 bg-[#202b36] border border-[#2f3e4e] text-white rounded-xl px-4 py-3 text-xs font-semibold focus:ring-1 focus:ring-[#2481cc] focus:outline-none focus:border-[#2481cc] placeholder:text-slate-500 transition-colors"
                          value={phoneBody}
                          onChange={(e) => setPhoneBody(e.target.value.replace(/\D/g, ''))}
                          required
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-500" htmlFor="email-input">
                      Email Address
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500 pointer-events-none">
                        <Mail className="w-4 h-4" />
                      </span>
                      <input
                        id="email-input"
                        type="email"
                        placeholder="name@nexus.com"
                        className="w-full bg-[#202b36] border border-[#2f3e4e] text-white rounded-xl pl-10 pr-4 py-3 text-xs font-semibold focus:ring-1 focus:ring-[#2481cc] focus:outline-none focus:border-[#2481cc] placeholder:text-slate-500 transition-colors"
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                )}

                {/* Optional Custom User Name */}
                <div className="space-y-1">
                  <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-500" htmlFor="name-input">
                    Display Name <span className="text-slate-550 font-normal lowercase">(optional)</span>
                  </label>
                  <input
                    id="name-input"
                    type="text"
                    placeholder="Enter nickname..."
                    className="w-full bg-[#202b36] border border-[#2f3e4e] text-white rounded-xl px-4 py-3 text-xs font-semibold focus:ring-1 focus:ring-[#2481cc] focus:outline-none focus:border-[#2481cc] placeholder:text-slate-550 transition-colors"
                    value={nameVal}
                    onChange={(e) => setNameVal(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 bg-[#2481cc] hover:bg-[#2076ba] active:scale-[0.99] disabled:bg-slate-800 disabled:text-slate-600 text-white font-bold rounded-xl text-xs transition-transform flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-[#2481cc]/15"
                >
                  {loading ? 'Transmitting request...' : 'NEXT'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          ) : (
            <div className="space-y-6">
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="space-y-1">
                  <label className="block text-[11px] uppercase tracking-wider font-bold text-slate-500 text-center" htmlFor="otp-input">
                    Enter verification code
                  </label>
                  <input
                    id="otp-input"
                    type="text"
                    maxLength={6}
                    placeholder="------"
                    className="w-full text-center py-3 bg-[#202b36] border border-[#2f3e4e] rounded-xl text-xl font-bold tracking-widest text-[#2481cc] focus:outline-none focus:ring-1 focus:ring-[#2481cc]"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    required
                  />
                </div>

                <div className="flex gap-2.5">
                  <button
                    type="button"
                    className="flex-1 py-3 px-4 border border-[#2f3e4e] text-slate-300 hover:bg-[#202b36] rounded-xl text-xs font-semibold cursor-pointer"
                    onClick={() => {
                      setOtpSent(false);
                      setOtpCode('');
                      setSuccessMsg('');
                      setErrorMsg('');
                    }}
                  >
                    Go Back
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 py-3 px-4 bg-[#2481cc] hover:bg-[#2076ba] text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    {loading ? 'Verifying...' : 'VERIFY'}
                  </button>
                </div>
              </form>
            </div>
          )}

        </div>

        {/* Description text */}
        <p className="text-center mt-6 text-xs text-slate-500 max-w-sm leading-relaxed">
          Secure, encrypted messaging and real-time collaboration platform
        </p>
      </main>

      {/* Footer copyright */}
      <footer className="text-center py-4 text-[11px] text-slate-600 border-t border-white/5 mt-8">
        © 2026 Nexus Collab. Secure end-to-end encrypted messaging and collaboration.
      </footer>
    </div>
  );
}

