import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, GraduationCap, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { apiRequest, UserProfile } from '../api/client';
import { AnimatedEntrance, Floating3DCard, TextStagger } from '../components/MotionPrimitives';

const DEMO_ROLES: Array<{ key: UserProfile['role']; label: string; desc: string }> = [
  { key: 'student', label: 'Student', desc: 'Arjun • 24BCE1042' },
  { key: 'club_admin', label: 'Club Admin', desc: 'Ananya • IEEE CS' },
  { key: 'gym_admin', label: 'Gym Admin', desc: 'Coach Vikram' },
  { key: 'moderator', label: 'Moderator', desc: 'Meera • 23BCE0419' },
];

export function LoginPage({
  onAuthenticated,
}: {
  onAuthenticated: (token: string, user: UserProfile) => void;
}) {
  const [email, setEmail] = useState('arjun.sharma2024@vitstudent.ac.in');
  const [name, setName] = useState('');
  const [branch, setBranch] = useState('CSE Core');
  const [otpRequested, setOtpRequested] = useState(false);
  const [isNewUser, setIsNewUser] = useState(false);
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const otpString = otpDigits.join('');

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ existingUser: boolean; devOtpHint: string }>('/auth/request-otp', {
        method: 'POST',
        body: { email },
      });
      setOtpRequested(true);
      setIsNewUser(!res.existingUser);
      setDevOtpHint(res.devOtpHint);
      setOtpDigits(res.devOtpHint.split(''));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: UserProfile }>('/auth/verify-otp', {
        method: 'POST',
        body: { email, code: otpString, name, branch },
      });
      onAuthenticated(res.token, res.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoRole = async (role: UserProfile['role']) => {
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: UserProfile }>('/auth/demo-login', {
        method: 'POST',
        body: { role },
      });
      onAuthenticated(res.token, res.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const updateDigit = (index: number, value: string) => {
    const clean = value.replace(/[^0-9]/g, '').slice(-1);
    const next = [...otpDigits];
    next[index] = clean;
    setOtpDigits(next);
  };

  return (
    <div className="min-h-screen bg-[#F6F7FB] flex items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Showcase Column */}
        <div className="lg:col-span-6 space-y-6">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#6C5CE7] flex items-center justify-center text-white shadow-md">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-[#0F172A]">
                <TextStagger text="PULSE • Campus OS" staggerSec={0.14} durationSec={0.38} distance={14} withBlur />
              </h1>
              <p className="text-sm font-medium text-[#475569]">
                Private .edu-verified university network & campus utilities
              </p>
            </div>
          </div>

          <Floating3DCard mode="sway">
            <div className="bg-[#0F172A] rounded-3xl p-6 text-white shadow-[0_18px_36px_rgba(15,23,42,0.22)] space-y-3 border border-[#1E293B]">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-widest text-[#10B981]">
                  <ShieldCheck className="w-4 h-4" />
                  CAMPUS VERIFICATION
                </span>
                <span className="font-mono-timer text-xs font-bold bg-[#1E293B] px-3 py-1 rounded-full">
                  .EDU / AC.IN ONLY
                </span>
              </div>
              <p className="text-2xl font-bold tracking-tight">Arjun Sharma • CSE '27</p>
              <p className="text-xs text-[#94A3B8]">
                FFCS Timetable Match • Club Events & QR Tickets • Hackathons • Lost & Found • Real-Time Chat • Confessions • Gym Pass
              </p>
            </div>
          </Floating3DCard>

          <div className="grid grid-cols-2 gap-3">
            {[
              ['FFCS Free-Slot Match', 'Compare friends & find overlapping classes', 'bg-[#D1FAE5] text-[#10B981]'],
              ['Accountable Confessions', 'Zero public ID + automated doxxing guardrails', 'bg-[#FFE4E6] text-[#F43F5E]'],
            ].map(([title, desc, pill]) => (
              <div key={title} className="bg-white rounded-2xl border border-[#E5E7F0] p-4 shadow-xs">
                <span className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full mb-2 ${pill}`}>
                  VERIFIED MODULE
                </span>
                <p className="text-sm font-bold text-[#0F172A]">{title}</p>
                <p className="text-xs text-[#475569] mt-0.5">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Right Auth Card */}
        <AnimatedEntrance delay={0.08} duration={0.45} distance={24} className="lg:col-span-6">
          <form
            onSubmit={otpRequested ? handleVerifyOtp : handleRequestOtp}
            className="bg-white rounded-3xl border border-[#E5E7F0] p-6 md:p-8 shadow-[0_8px_28px_rgba(15,23,42,0.06)] space-y-4"
          >
            <div>
              <label className="block text-[10px] font-bold tracking-widest text-[#475569] uppercase mb-1.5">
                University Email (.edu / .ac.in)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setOtpRequested(false);
                }}
                placeholder="name@university.edu"
                className="w-full rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] px-4 py-3 text-sm font-medium outline-none focus:border-[#6C5CE7]"
              />
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#475569]">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                Gmail / Yahoo / Outlook are blocked to keep campus feeds student-only.
              </p>
            </div>

            {otpRequested && isNewUser && (
              <div className="grid grid-cols-2 gap-3">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name"
                  className="rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] px-3.5 py-2.5 text-sm outline-none focus:border-[#6C5CE7]"
                />
                <input
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  placeholder="Branch (e.g. CSE Core)"
                  className="rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] px-3.5 py-2.5 text-sm outline-none focus:border-[#6C5CE7]"
                />
              </div>
            )}

            {otpRequested && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold tracking-widest text-[#475569] uppercase">
                    6-Digit Verification Code
                  </span>
                  {devOtpHint && (
                    <span className="font-mono-timer text-xs font-bold bg-[#D1FAE5] text-[#10B981] px-2.5 py-0.5 rounded-md">
                      Dev OTP: {devOtpHint}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-6 gap-2">
                  {otpDigits.map((d, idx) => (
                    <input
                      key={idx}
                      value={d}
                      onChange={(e) => updateDigit(idx, e.target.value)}
                      maxLength={1}
                      inputMode="numeric"
                      className={`h-12 text-center font-mono-timer text-lg font-bold rounded-xl border-2 outline-none transition ${
                        d
                          ? 'border-[#6C5CE7] bg-[#EDE9FE] text-[#0F172A]'
                          : 'border-[#E5E7F0] bg-[#F6F7FB] text-[#0F172A]'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-xl bg-[#FFE4E6] px-3.5 py-2.5 text-xs font-semibold text-[#F43F5E]">
                {error}
              </div>
            )}

            <motion.button
              type="submit"
              disabled={loading}
              animate={{ scale: [1, 1.015, 1] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              className="w-full py-3.5 rounded-2xl bg-[#6C5CE7] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md hover:bg-[#5B4BD5] transition disabled:opacity-60"
            >
              <span>{loading ? 'Please wait...' : otpRequested ? 'Verify & Enter Campus' : 'Send .edu OTP Code'}</span>
              <ArrowRight className="w-4 h-4" />
            </motion.button>

            <div className="flex items-center gap-3 pt-2">
              <div className="h-px flex-1 bg-[#E5E7F0]" />
              <span className="inline-flex items-center gap-1 text-[10px] font-bold tracking-wider text-[#475569] uppercase">
                <Sparkles className="w-3.5 h-3.5 text-[#6C5CE7]" /> Instant Role Preview
              </span>
              <div className="h-px flex-1 bg-[#E5E7F0]" />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {DEMO_ROLES.map((r) => (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => handleDemoRole(r.key)}
                  className="text-left p-3 rounded-xl bg-[#F6F7FB] border border-[#E5E7F0] hover:border-[#6C5CE7] hover:bg-[#EDE9FE]/50 transition"
                >
                  <p className="text-xs font-bold text-[#0F172A]">{r.label}</p>
                  <p className="text-[11px] text-[#475569]">{r.desc}</p>
                </button>
              ))}
            </div>
          </form>
        </AnimatedEntrance>
      </div>
    </div>
  );
}
