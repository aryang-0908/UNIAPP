import React, { useRef, useState } from "react";
import { ArrowRight, GraduationCap, Lock, Moon, Sun } from "lucide-react";
import { apiRequest, type UserProfile } from "../api/client";
import { AnimatedEntrance, AsciiPulse } from "../components/MotionPrimitives";
import { useTheme } from "../components/ThemeProvider";

const DEMO_ROLES: Array<{ key: UserProfile["role"]; label: string; desc: string }> = [
  { key: "student", label: "Student", desc: "Arjun Sharma · 24BCE1042" },
  { key: "club_admin", label: "Club Lead", desc: "Ananya · IEEE CS" },
  { key: "gym_admin", label: "Gym Staff", desc: "Coach Vikram" },
  { key: "moderator", label: "Moderator", desc: "Meera · 23BCE0419" },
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
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);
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
    if (clean && index < 5) otpRefs.current[index + 1]?.focus();
  };

  const handleDigitKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-[440px] space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-accent" strokeWidth={1.5} />
            <span className="text-base font-medium text-ink">Pulse</span>
          </div>
          <button
            onClick={toggle}
            className="cmd-btn cmd-btn-ghost !min-h-9 !px-3"
            aria-label="Toggle theme"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4 text-ink-2" strokeWidth={1.5} />
            ) : (
              <Moon className="w-4 h-4 text-ink-2" strokeWidth={1.5} />
            )}
            <span className="text-xs">{theme === "dark" ? "Light" : "Dark"}</span>
          </button>
        </div>

        <AnimatedEntrance distance={6}>
          <div className="bento-hero p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-telemetry text-[11px] text-hero-accent">
                ┌─ .EDU CAMPUS NETWORK ─┐
              </span>
              <AsciiPulse className="text-xs text-hero-accent" />
            </div>
            <h1 className="font-display text-[36px] leading-[1.06] text-hero-ink">
              Class timetables, club events and campus updates
            </h1>
            <p className="text-sm text-hero-muted leading-relaxed">
              Verified access for students with institutional .edu and .ac.in email addresses.
            </p>
          </div>
        </AnimatedEntrance>

        <AnimatedEntrance delay={0.05} distance={6}>
          <form
            onSubmit={otpRequested ? handleVerifyOtp : handleRequestOtp}
            className="bento-card p-5 space-y-4"
          >
            <div>
              <p className="label-meta mb-1">
                {otpRequested ? "Step 2 of 2" : "Step 1 of 2"}
              </p>
              <h2 className="text-lg font-medium text-ink">
                {otpRequested ? "Enter verification code" : "Sign in with university email"}
              </h2>
            </div>

            <div>
              <label className="block label-meta mb-1.5">Email address</label>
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
              <p className="mt-2 flex items-center gap-2 text-xs text-ink-2">
                <Lock className="w-4 h-4 shrink-0 text-ink-3" strokeWidth={1.5} />
                Only institutional domains are accepted
              </p>
            </div>

            {otpRequested && isNewUser && (
              <div className="grid grid-cols-2 gap-3">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  className="cmd-input w-full"
                />
                <input
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  placeholder="Branch"
                  className="cmd-input w-full"
                />
              </div>
            )}

            {otpRequested && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="label-meta">Six-digit code</span>
                  {devOtpHint && (
                    <span className="font-telemetry text-xs text-success">
                      Code {devOtpHint}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-6 gap-2">
                  {otpDigits.map((d, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        otpRefs.current[idx] = el;
                      }}
                      value={d}
                      onChange={(e) => updateDigit(idx, e.target.value)}
                      onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                      maxLength={1}
                      inputMode="numeric"
                      aria-label={`Verification digit ${idx + 1}`}
                      className={`h-11 text-center font-telemetry text-base font-medium rounded-lg border outline-none transition-colors ${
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
              <div className="rounded-lg bg-danger-soft border border-danger/25 px-3 py-2 text-xs text-danger">
                {error}
              </div>
            )}

            <button type="submit" disabled={loading} className="cmd-btn cmd-btn-primary w-full">
              <span>
                {loading
                  ? "Verifying"
                  : otpRequested
                    ? "Continue to Pulse"
                    : "Send verification code"}
              </span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
            </button>

            <div className="flex items-center gap-3 pt-1">
              <div className="h-px flex-1 bg-border" />
              <span className="label-meta">Demo accounts</span>
              <div className="h-px flex-1 bg-border" />
            </div>

            <div className="grid grid-cols-2 gap-2">
              {DEMO_ROLES.map((r) => (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => handleDemoRole(r.key)}
                  className="text-left p-3 rounded-lg bg-surface-2 border border-border hover:border-border-strong transition-colors"
                >
                  <p className="text-xs font-medium text-ink">{r.label}</p>
                  <p className="text-xs text-ink-2 mt-0.5 truncate">{r.desc}</p>
                </button>
              ))}
            </div>
          </form>
        </AnimatedEntrance>
      </div>
    </div>
  );
}
