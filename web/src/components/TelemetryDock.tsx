import { useEffect, useState } from "react";
import { Activity, ArrowUpRight, Radio, ShieldCheck } from "lucide-react";
import { apiRequest, type UserProfile } from "../api/client";
import type { TabKey } from "./SidebarNav";

function formatCountdown(totalSec: number) {
  const s = Math.max(0, totalSec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((n) => String(n).padStart(2, "0")).join(":");
}

export function TelemetryDock({
  user,
  onNavigate,
}: {
  user: UserProfile;
  onNavigate: (tab: TabKey, sub?: string) => void;
}) {
  const [dash, setDash] = useState<any>(null);
  const [confession, setConfession] = useState<any>(null);
  const [seconds, setSeconds] = useState(5076);

  useEffect(() => {
    apiRequest<any>("/dashboard")
      .then((res) => {
        setDash(res);
        setSeconds(res.nextClass?.secondsRemaining ?? 5076);
      })
      .catch(() => {});
    apiRequest<{ confessions: any[] }>("/confessions")
      .then((res) => setConfession(res.confessions?.[0] || null))
      .catch(() => {});
  }, [user.id]);

  useEffect(() => {
    const t = setInterval(() => setSeconds((p) => (p > 0 ? p - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <aside className="w-full xl:w-[340px] shrink-0 space-y-4">
      <div className="bento-card p-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-70" />
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-success m-auto" />
          </span>
          <span className="font-telemetry text-[11px] font-semibold text-ink tracking-[0.12em]">
            TELEMETRY • LIVE
          </span>
        </div>
        <span className="slot-badge bg-success-soft text-success">.EDU</span>
      </div>

      <div className="bento-hero p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="label-caps text-ink-3 !text-[10px]">NEXT LECTURE</span>
          <span className="font-telemetry text-xs font-bold text-accent bg-surface-2/20 px-2.5 py-0.5 rounded-full border border-border">
            {formatCountdown(seconds)}
          </span>
        </div>
        <div>
          <p className="font-display text-[22px] leading-tight text-canvas">
            {dash?.nextClass?.course || "Machine Learning"}
          </p>
          <p className="font-telemetry text-[11px] text-ink-3 mt-1">
            {dash?.nextClass?.slot || "A1"} • {dash?.nextClass?.venue || "SJT 308"}
          </p>
        </div>
        <div className="flex items-center justify-between pt-2 border-t border-border">
          <span className="font-telemetry text-[11px] text-accent">
            {dash?.nextClass?.friendsInClass ?? 3} OVERLAP
          </span>
          <button
            onClick={() => onNavigate("community", "ffcs")}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-canvas hover:text-accent transition"
          >
            MATRIX <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="bento-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="label-caps inline-flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-danger" /> LIVE BULLETINS
          </span>
          <button
            onClick={() => onNavigate("services", "polls")}
            className="font-telemetry text-[11px] font-semibold text-accent hover:underline"
          >
            OPEN
          </button>
        </div>
        <div className="space-y-2">
          {(dash?.announcements || []).slice(0, 2).map((a: any) => (
            <div key={a.id} className="p-2.5 rounded-lg bg-danger-soft border border-border space-y-1">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-danger" />
                <span className="font-telemetry text-[10px] font-bold text-danger truncate">
                  {a.club_name}
                </span>
              </div>
              <p className="text-xs font-medium text-ink leading-snug">{a.message}</p>
            </div>
          ))}
          {!(dash?.announcements?.length) && (
            <p className="font-telemetry text-[11px] text-ink-3">No live bulletins.</p>
          )}
        </div>
      </div>

      {confession && (
        <div className="bento-card p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="label-caps inline-flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-accent" /> ANON FEED PULSE
            </span>
            <button
              onClick={() => onNavigate("confess")}
              className="font-telemetry text-[11px] font-semibold text-accent hover:underline"
            >
              VIEW
            </button>
          </div>
          <p className="text-xs text-ink line-clamp-3 leading-relaxed">
            <span className="font-display-italic text-[15px] text-ink">“{confession.content}”</span>
          </p>
          <div className="flex items-center justify-between pt-1">
            <span className="slot-badge bg-accent-soft text-accent">
              {String(confession.tag || "campus").toUpperCase()}
            </span>
            <span className="font-telemetry text-[11px] text-ink-3">
              ♥ {confession.reactions?.heart ?? 0}
            </span>
          </div>
        </div>
      )}

      <div className="bento-card p-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <ShieldCheck className="w-4 h-4 text-success shrink-0" />
          <span className="font-telemetry text-[11px] text-ink-2 truncate">{user.eduEmail}</span>
        </div>
        <span className="font-telemetry text-[10px] font-bold text-ink">TLS / JWT</span>
      </div>
    </aside>
  );
}
