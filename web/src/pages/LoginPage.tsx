import React, { useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, GraduationCap, Lock, ShieldCheck, Sparkles } from "lucide-react";
import { apiRequest, type UserProfile } from "../api/client";
import { AnimatedEntrance, Floating3DCard, TextStagger } from "../components/MotionPrimitives";
import { useTheme } from "../components/ThemeProvider";

const DEMO_ROLES: Array<{ key: UserProfile["role"]; label: string; code: string; desc: string }> = [
  { key: "student", label: "Student", code: "STU", desc: "Arjun • 24BCE1042" },
  { key: "club_admin", label: "Club Admin", code: "CLB", desc: "Ananya • IEEE CS" },
  { key: "gym_admin", label: "Gym Admin", code: "FAC", desc: "Coach Vikram" },
  { key: "moderator", label: "Moderator", code: "MOD", desc: "Meera • 23BCE0419" },
];

export function LoginPage({
  onAuthenticated,
}: {
  onAuthenticated: (token: string, user: UserProfile) => void;
}) {
  const { theme, toggle } = useTheme();
  const [email, setEmail] = useState("arjun.sharma2024@vitstudent.ac.in");
  const [name, setName] = useState("");
  const [branch, setBranch] = useState("CSE Core");
  const [otpRequested, setOtpRequested] = useState(false);
  const [isNewUser, setIsNewUser] = useState(false);
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", "", ""]);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const otpString = otpDigits.join("");

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ existingUser: boolean; devOtpHint: string }>(
        "/auth/request-otp",
        { method: "POST", body: { email } }
      );
      setOtpRequested(true);
      setIsNewUser(!res.existingUser);
      setDevOtpHint(res.devOtpHint);
      setOtpDigits(res.devOtpHint.split(""));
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
      const res = await apiRequest<{ token: string; user: UserProfile }>("/auth/verify-otp", {
        method: "POST",
        body: { email, code: otpString, name, branch },
      });
      onAuthenticated(res.token, res.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoRole = async (role: UserProfile["role"]) => {
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: UserProfile }>("/auth/demo-login", {
        method: "POST",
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
    const clean = value.replace(/[^0-9]/g, "").slice(-1);
    const next = [...otpDigits];
    next[index] = clean;
    setOtpDigits(next);
  };

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center p-5 md:p-10">
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-ink flex items-center justify-center border border-border">
                <GraduationCap className="w-5 h-5 text-accent" />
              </div>
              <div>
                <p className="font-display text-[22px] leading-tight text-ink">
                  Pulse<span className="text-accent">.</span>
                </p>
                <p className="font-telemetry text-[10px] text-ink-3 tracking-[0.18em]">
                  UNIVERSITY COMMAND OS
                </p>
              </div>
            </div>
            <button
              onClick={toggle}
              className="cmd-btn cmd-btn-ghost !px-3 !py-2"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? "Light" : "Dark"}
            </button>
          </div>

          <div>
            <p className="label-caps mb-3">EST. 2026 • ACADEMIC INTELLIGENCE</p>
            <h1 className="font-display text-[44px] md:text-[56px] leading-[1.02] tracking-[-0.02em] text-ink">
              <TextStagger text="The campus," staggerSec={0.06} durationSec={0.55} distance={12} />
              <br />
              <span className="font-display-italic text-accent">
                <TextStagger text="finally coherent." staggerSec={0.06} durationSec={0.55} distance={12} />
              </span>
            </h1>
            <p className="text-[15px] text-ink-2 mt-5 max-w-md leading-relaxed">
              One verified identity. One timetable matrix. One feed for clubs, confessions,
              lost & found, and live campus bulletins — built for .edu students only.
            </p>
          </div>

          <Floating3DCard mode="sway">
            <div className="bento-hero p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 label-caps !text-accent">
                  <ShieldCheck className="w-4 h-4" />
                  IDENTITY VERIFIED
                </span>
                <span className="slot-badge bg-surface-2/20 text-canvas border border-border">
                  .EDU / AC.IN ONLY
                </span>
              </div>
              <div>
                <p className="font-display text-[26px] leading-tight text-canvas">
                  Arjun Sharma <span className="text-accent">•</span> CSE '27
                </p>
                <p className="font-telemetry text-[11px] text-ink-3 mt-1.5 tracking-[0.08em]">
                  FFCS MATRIX • QR TICKETS • LOST & FOUND • REAL-TIME CHAT • CONFESSIONS
                </p>
              </div>
            </div>
          </Floating3DCard>

          <div className="grid grid-cols-2 gap-3">
            {[
              ["FFCS Free-Slot Matrix", "Compare friends & find overlapping classes", "bg-success-soft text-success", "FFCS"],
              ["Accountable Confessions", "Zero public ID + automated doxxing guardrails", "bg-danger-soft text-danger", "SHIELD"],
            ].map(([title, desc, pill, code]) => (
              <div key={title as string} className="bento-card p-4 space-y-2">
                <span className={`slot-badge ${pill}`}>{code}</span>
                <p className="text-[14px] font-semibold text-ink">{title}</p>
                <p className="text-xs text-ink-2 leading-snug">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        <AnimatedEntrance delay={0.1} duration={0.55} distance={18} className="lg:col-span-6">
          <form
            onSubmit={otpRequested ? handleVerifyOtp : handleRequestOtp}
            className="bento-card p-7 md:p-8 space-y-5"
          >
            <div>
              <p className="label-caps mb-1.5">
                {otpRequested ? "Step 2 of 2 • Verification" : "Step 1 of 2 • Identity"}
              </p>
              <h2 className="font-display text-[26px] leading-tight text-ink">
                {otpRequested ? "Enter the code we sent." : "Sign in with your .edu"}
              </h2>
            </div>

            <div>
              <label className="block label-caps mb-1.5">University email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setOtpRequested(false);
                }}
                placeholder="name@university.edu"
                className="cmd-input w-full"
                required
              />
              <p className="mt-2 flex items-center gap-1.5 text-[11px] text-ink-3">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                Public webmail (Gmail / Yahoo / Outlook) is blocked by server policy.
              </p>
            </div>

            {otpRequested && isNewUser && (
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block label-caps mb-1.5">Full name</label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Arjun Sharma"
                    className="cmd-input w-full"
                  />
                </div>
                <div>
                  <label className="block label-caps mb-1.5">Branch</label>
                  <input
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    placeholder="CSE Core"
                    className="cmd-input w-full"
                  />
                </div>
              </div>
            )}

            {otpRequested && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="label-caps">6-digit code</span>
                  {devOtpHint && (
                    <span className="slot-badge bg-success-soft text-success">
                      DEV: {devOtpHint}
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
                      className={`h-12 text-center font-telemetry text-base font-bold rounded-lg border outline-none transition ${
                        d
                          ? "border-accent bg-accent-soft text-ink"
                          : "border-border bg-surface text-ink"
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-lg bg-danger-soft border border-danger/20 px-3 py-2.5 text-xs font-semibold text-danger">
                {error}
              </div>
            )}

            <motion.button
              type="submit"
              disabled={loading}
              whileTap={{ scale: 0.99 }}
              className="cmd-btn cmd-btn-primary w-full !py-3"
            >
              <span>
                {loading
                  ? "Verifying..."
                  : otpRequested
                    ? "Enter Command OS"
                    : "Send .edu code"}
              </span>
              <ArrowRight className="w-4 h-4" />
            </motion.button>

            <div className="flex items-center gap-3 pt-1">
              <div className="h-px flex-1 bg-border" />
              <span className="inline-flex items-center gap-1.5 label-caps">
                <Sparkles className="w-3.5 h-3.5 text-accent" /> Instant role access
              </span>
              <div className="h-px flex-1 bg-border" />
            </div>

            <div className="grid grid-cols-2 gap-2">
              {DEMO_ROLES.map((r) => (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => handleDemoRole(r.key)}
                  className="text-left p-3 rounded-lg bg-surface-2 border border-border hover:border-border-strong hover:bg-surface transition group"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-ink">{r.label}</p>
                    <span className="font-telemetry text-[10px] font-bold text-accent">
                      {r.code}
                    </span>
                  </div>
                  <p className="font-telemetry text-[11px] text-ink-3 mt-0.5">{r.desc}</p>
                </button>
              ))}
            </div>
          </form>
        </AnimatedEntrance>
      </div>
    </div>
  );
}
