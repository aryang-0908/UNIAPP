import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, Bell, Calendar, Clock, MessageCircle, Search, Sparkles, X } from "lucide-react";
import { apiRequest, type UserProfile } from "../api/client";
import { AnimatedEntrance, Floating3DCard, TextStagger } from "../components/MotionPrimitives";

function formatCountdown(totalSec: number) {
  const s = Math.max(0, totalSec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((n) => String(n).padStart(2, "0")).join(":");
}

export function HomePage({
  user,
  onNavigate,
}: {
  user: UserProfile;
  onNavigate: (dest: { tab: "community" | "confess" | "services" | "profile"; sub?: string }) => void;
}) {
  const [data, setData] = useState<any>(null);
  const [ffcs, setFfcs] = useState<any>(null);
  const [secondsLeft, setSecondsLeft] = useState(5076);
  const [notifOpen, setNotifOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [visibleTiles, setVisibleTiles] = useState({
    events: true,
    freeSlots: true,
    lostFound: true,
    messages: true,
  });

  useEffect(() => {
    apiRequest<any>("/dashboard")
      .then((res) => {
        setData(res);
        setSecondsLeft(res.nextClass?.secondsRemaining ?? 5076);
      })
      .catch(() => {});
    apiRequest<any>("/timetables/match")
      .then((res) => setFfcs(res))
      .catch(() => {});
  }, [user.id]);

  useEffect(() => {
    const t = setInterval(() => setSecondsLeft((p) => (p > 0 ? p - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);

  const firstName = user.name.split(" ")[0];
  const tiles = [
    {
      key: "events" as const,
      title: "Events",
      code: "EVT",
      subtitle: `${data?.counts?.events ?? 4} active`,
      bg: "bg-accent-soft",
      fg: "text-accent",
      Icon: Calendar,
      onClick: () => onNavigate({ tab: "community", sub: "events" }),
    },
    {
      key: "freeSlots" as const,
      title: "Free slots",
      code: "FFC",
      subtitle: `${data?.counts?.freeSlots ?? 8} windows`,
      bg: "bg-success-soft",
      fg: "text-success",
      Icon: Clock,
      onClick: () => onNavigate({ tab: "community", sub: "ffcs" }),
    },
    {
      key: "lostFound" as const,
      title: "Lost & found",
      code: "L&F",
      subtitle: `${data?.counts?.lostFound ?? 3} open`,
      bg: "bg-warning-soft",
      fg: "text-warning",
      Icon: Search,
      onClick: () => onNavigate({ tab: "services", sub: "lost" }),
    },
    {
      key: "messages" as const,
      title: "Messages",
      code: "MSG",
      subtitle: `${data?.counts?.messages ?? 5} unread`,
      bg: "bg-accent-soft",
      fg: "text-accent",
      Icon: MessageCircle,
      onClick: () => onNavigate({ tab: "services", sub: "chat" }),
    },
  ].filter((t) => visibleTiles[t.key]);

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="label-caps mb-2">{today.toUpperCase()} • WORKSPACE</p>
          <h1 className="font-display text-[34px] md:text-[42px] leading-[1.05] tracking-[-0.02em] text-ink">
            <TextStagger text={`Good morning, ${firstName}`} staggerSec={0.06} durationSec={0.5} distance={10} />
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setCustomizeOpen(true)} className="cmd-btn cmd-btn-ghost">
            Customize
          </button>
          <button
            onClick={() => setNotifOpen(true)}
            className="relative w-10 h-10 rounded-lg bg-surface border border-border flex items-center justify-center hover:border-border-strong transition"
            aria-label="Open notifications"
          >
            <Bell className="w-4 h-4 text-ink" />
            {(data?.announcements?.length ?? 0) > 0 && (
              <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-accent" />
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <Floating3DCard mode="settle" className="lg:col-span-7">
          <div className="h-full bento-hero p-6 flex flex-col justify-between gap-5">
            <div className="flex items-center justify-between">
              <span className="label-caps !text-ink-3">YOUR NEXT CLASS • TELEMETRY</span>
              <motion.span
                animate={{ scale: [1, 1.03, 1] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
                className="font-telemetry text-xs font-bold text-accent bg-surface-2/20 px-3 py-1 rounded-full border border-border"
              >
                {formatCountdown(secondsLeft)}
              </motion.span>
            </div>
            <div>
              <h2 className="font-display text-[32px] leading-tight tracking-[-0.01em] text-canvas">
                {data?.nextClass?.course || "Machine Learning"}
              </h2>
              <p className="font-telemetry text-xs text-ink-3 mt-1.5 tracking-[0.08em]">
                {data?.nextClass?.timeLabel || "10:00 AM – 11:30 AM"} •{" "}
                {data?.nextClass?.venue || "SJT 308"}
              </p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-border">
              <span className="slot-badge bg-success-soft text-success">
                {data?.nextClass?.friendsInClass ?? 3} FRIENDS IN CLASS
              </span>
              <button
                onClick={() => onNavigate({ tab: "community", sub: "ffcs" })}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-canvas hover:text-accent transition"
              >
                Open FFCS Matrix <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </Floating3DCard>

        <div className="lg:col-span-5 grid grid-cols-2 gap-3">
          {tiles.map((tile, idx) => {
            const IconComp = tile.Icon;
            return (
              <AnimatedEntrance key={tile.key} delay={0.08 + idx * 0.05} duration={0.45}>
                <button
                  onClick={tile.onClick}
                  className="w-full h-full text-left bento-card bento-card-interactive p-4 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-center justify-between w-full">
                    <div className={`w-9 h-9 rounded-lg ${tile.bg} ${tile.fg} flex items-center justify-center`}>
                      <IconComp className="w-4 h-4" />
                    </div>
                    <span className="font-telemetry text-[10px] font-bold text-ink-3">
                      {tile.code}
                    </span>
                  </div>
                  <div>
                    <p className="font-semibold text-[15px] text-ink">{tile.title}</p>
                    <p className="font-telemetry text-[11px] text-ink-3 mt-0.5">{tile.subtitle}</p>
                  </div>
                </button>
              </AnimatedEntrance>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bento-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="label-caps">FFCS TIME MATRIX • ACTIVE SLOTS</span>
            <button
              onClick={() => onNavigate({ tab: "community", sub: "ffcs" })}
              className="font-telemetry text-[11px] font-bold text-accent hover:underline"
            >
              COMPARE FRIENDS →
            </button>
          </div>
          <div className="divide-y divide-border">
            {(ffcs?.mySlots || []).slice(0, 4).map((slot: any, idx: number) => {
              const overlap = (ffcs?.overlaps || []).find((o: any) => o.slot === slot.slot);
              const pct = overlap ? Math.min(100, overlap.members.length * 30) : 35;
              return (
                <div key={slot.slot || idx} className="h-10 flex items-center gap-3 text-xs py-1">
                  <span className="font-telemetry font-bold text-ink w-16 shrink-0">
                    {slot.slot}
                  </span>
                  <span className="font-medium text-ink truncate flex-1">{slot.course}</span>
                  <span className="font-telemetry text-[11px] text-ink-3 w-20 shrink-0">
                    {slot.venue}
                  </span>
                  <div className="hidden sm:block w-20 h-1.5 bg-surface-2 rounded-full overflow-hidden shrink-0">
                    <div
                      className="h-1.5 bg-accent rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="slot-badge bg-success-soft text-success shrink-0">
                    {overlap ? `${overlap.members.length} MATCH` : "OK"}
                  </span>
                </div>
              );
            })}
            {!(ffcs?.mySlots?.length) && (
              <p className="py-6 text-center font-telemetry text-[11px] text-ink-3">
                No active slots — pick some in FFCS Match.
              </p>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-3">
          <AnimatedEntrance delay={0.2}>
            <button
              onClick={() => onNavigate({ tab: "community", sub: "hackathons" })}
              className="w-full text-left bento-card bento-card-interactive p-5 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="slot-badge bg-accent-soft text-accent">HACKATHON</span>
                <span className="font-telemetry text-[11px] font-bold text-warning">24 APR</span>
              </div>
              <p className="font-display text-[20px] leading-tight text-ink">
                {data?.featuredHackathon?.title || "Buildathon 6.0"}
              </p>
              <p className="font-telemetry text-[11px] text-ink-3">
                {data?.featuredHackathon?.venue || "Anna Auditorium"} •{" "}
                {data?.featuredHackathon?.goingCount ?? 248} GOING
              </p>
            </button>
          </AnimatedEntrance>
          <AnimatedEntrance delay={0.26}>
            <button
              onClick={() => onNavigate({ tab: "community", sub: "ffcs" })}
              className="w-full text-left bento-card bento-card-interactive p-5 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="slot-badge bg-success-soft text-success">COMMON FREE SLOT</span>
                <span className="font-telemetry text-[11px] font-bold text-success">SYNCED</span>
              </div>
              <p className="font-semibold text-[15px] text-ink">
                You,{" "}
                {(data?.commonFreeSlot?.members || ["Arjun", "Rahul", "Priya"])
                  .slice(1, 3)
                  .join(" & ")}
              </p>
              <p className="font-telemetry text-[11px] text-ink-3">
                {data?.commonFreeSlot?.label || "Tue • 2:00–4:00 PM"} • FREE WINDOW
              </p>
            </button>
          </AnimatedEntrance>
        </div>
      </div>

      {notifOpen && (
        <div
          className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setNotifOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bento-modal p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-[15px] text-ink">Live Campus Alerts</h3>
              <button
                onClick={() => setNotifOpen(false)}
                className="cmd-btn cmd-btn-ghost !p-1.5"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {(data?.announcements || []).map((a: any) => (
              <div key={a.id} className="bg-surface-2 border border-border p-3.5 rounded-lg space-y-1">
                <p className="font-telemetry text-[11px] font-bold text-accent">{a.club_name}</p>
                <p className="text-xs font-medium text-ink">{a.message}</p>
              </div>
            ))}
            {!(data?.announcements?.length) && (
              <p className="font-telemetry text-[11px] text-ink-3 py-4 text-center">
                No live alerts right now.
              </p>
            )}
          </div>
        </div>
      )}

      {customizeOpen && (
        <div
          className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setCustomizeOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bento-modal p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-accent" />
                <h3 className="font-semibold text-[15px] text-ink">Customize Quick Access</h3>
              </div>
              <button
                onClick={() => setCustomizeOpen(false)}
                className="cmd-btn cmd-btn-ghost !p-1.5"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {(
              [
                ["events", "Events & Registrations"],
                ["freeSlots", "FFCS Free Slots"],
                ["lostFound", "Lost & Found"],
                ["messages", "Campus Messages"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setVisibleTiles((p) => ({ ...p, [k]: !p[k] }))}
                className="w-full flex items-center justify-between py-2.5 border-b border-border last:border-0 text-xs font-semibold text-ink hover:bg-surface-2 -mx-2 px-2 rounded transition"
              >
                <span>{label}</span>
                <span
                  className={`slot-badge ${
                    visibleTiles[k]
                      ? "bg-success-soft text-success"
                      : "bg-surface-2 text-ink-3"
                  }`}
                >
                  {visibleTiles[k] ? "SHOWN" : "HIDDEN"}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
