import { useEffect, useState } from "react";
import {
  ArrowRight,
  Bell,
  Calendar,
  Clock,
  MessageCircle,
  MessageSquare,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { apiRequest, type UserProfile } from "../api/client";
import { AnimatedEntrance, AsciiBar, AsciiPulse, InlineDrawer } from "../components/MotionPrimitives";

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
  const [latestConfession, setLatestConfession] = useState<any>(null);
  const [secondsLeft, setSecondsLeft] = useState(5076);
  const [activeTray, setActiveTray] = useState<"none" | "alerts" | "customize">("none");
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
    apiRequest<{ confessions: any[] }>("/confessions")
      .then((res) => setLatestConfession(res.confessions?.[0] || null))
      .catch(() => {});
  }, [user.id]);

  useEffect(() => {
    const t = setInterval(() => setSecondsLeft((p) => (p > 0 ? p - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);

  const tiles = [
    {
      key: "events" as const,
      title: "Club events",
      count: `${data?.counts?.events ?? 4} upcoming`,
      Icon: Calendar,
      onClick: () => onNavigate({ tab: "community", sub: "events" }),
    },
    {
      key: "freeSlots" as const,
      title: "Free breaks",
      count: `${data?.counts?.freeSlots ?? 8} shared`,
      Icon: Clock,
      onClick: () => onNavigate({ tab: "community", sub: "ffcs" }),
    },
    {
      key: "lostFound" as const,
      title: "Lost & found",
      count: `${data?.counts?.lostFound ?? 3} open`,
      Icon: Search,
      onClick: () => onNavigate({ tab: "services", sub: "lost" }),
    },
    {
      key: "messages" as const,
      title: "Messages",
      count: `${data?.counts?.messages ?? 5} unread`,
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
    <div className="space-y-5">
      {/* Context headline (no greeting, sentence case) */}
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="label-meta mb-1">{user.branch}</p>
          <h1 className="font-display text-[32px] leading-[1.1] text-ink">{today}</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTray(activeTray === "customize" ? "none" : "customize")}
            className={`cmd-btn !px-3 ${
              activeTray === "customize" ? "cmd-btn-primary" : "cmd-btn-ghost"
            }`}
            aria-label="Shortcuts"
          >
            <SlidersHorizontal className="w-4 h-4" strokeWidth={1.5} />
          </button>
          <button
            onClick={() => setActiveTray(activeTray === "alerts" ? "none" : "alerts")}
            className={`cmd-btn !px-3 ${
              activeTray === "alerts" ? "cmd-btn-primary" : "cmd-btn-ghost"
            }`}
            aria-label="Campus notices"
          >
            <Bell className="w-4 h-4" strokeWidth={1.5} />
            {(data?.announcements?.length ?? 0) > 0 && (
              <span className="font-telemetry text-xs">{data.announcements.length}</span>
            )}
          </button>
        </div>
      </div>

      {/* Inline Notices */}
      <InlineDrawer open={activeTray === "alerts"}>
        <div className="bento-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-ink">Campus notices</span>
            <button
              onClick={() => setActiveTray("none")}
              className="p-1 text-ink-3 hover:text-ink transition-colors"
              aria-label="Close notices"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
          {(data?.announcements || []).map((a: any) => (
            <div key={a.id} className="inline-panel p-3 space-y-1">
              <p className="text-xs font-medium text-danger">{a.club_name}</p>
              <p className="text-xs text-ink leading-relaxed">{a.message}</p>
            </div>
          ))}
          {!(data?.announcements?.length) && (
            <p className="text-xs text-ink-2 py-2">No active notices right now</p>
          )}
        </div>
      </InlineDrawer>

      {/* Inline Shortcuts */}
      <InlineDrawer open={activeTray === "customize"}>
        <div className="bento-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-ink">Visible shortcuts</span>
            <button
              onClick={() => setActiveTray("none")}
              className="p-1 text-ink-3 hover:text-ink transition-colors"
              aria-label="Close shortcuts"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["events", "Club events"],
                ["freeSlots", "Free breaks"],
                ["lostFound", "Lost & found"],
                ["messages", "Messages"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setVisibleTiles((p) => ({ ...p, [k]: !p[k] }))}
                className="flex items-center justify-between p-3 rounded-lg bg-surface-2 border border-border text-xs font-medium text-ink"
              >
                <span>{label}</span>
                <span
                  className={`font-telemetry text-xs ${
                    visibleTiles[k] ? "text-success" : "text-ink-3"
                  }`}
                >
                  {visibleTiles[k] ? "Shown" : "Hidden"}
                </span>
              </button>
            ))}
          </div>
        </div>
      </InlineDrawer>

      {/* Main Focal Element: Next Class */}
      <AnimatedEntrance distance={6}>
        <div className="bento-hero p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-hero-muted">Next class</span>
              <AsciiPulse className="text-[11px] text-hero-accent" />
            </div>
            <span className="font-telemetry text-xs font-medium text-hero-accent bg-hero-chip px-2.5 py-1 rounded-md border border-hero-border">
              {formatCountdown(secondsLeft)}
            </span>
          </div>

          <div>
            <h2 className="font-display text-[30px] leading-tight text-hero-ink">
              {data?.nextClass?.course || "Machine Learning"}
            </h2>
            <p className="font-telemetry text-xs text-hero-muted mt-1">
              {data?.nextClass?.slot || "A1"} · {data?.nextClass?.timeLabel || "10:00 AM – 11:30 AM"} ·{" "}
              {data?.nextClass?.venue || "SJT 308"}
            </p>
          </div>

          <div className="flex items-center justify-between gap-3 pt-3 border-t border-hero-border">
            <span className="text-xs text-hero-muted">
              {data?.nextClass?.friendsInClass ?? 0} classmates in this slot
            </span>
            <button
              onClick={() => onNavigate({ tab: "community", sub: "ffcs" })}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-hero-accent hover:opacity-85 transition-opacity"
            >
              <span>View schedule</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </AnimatedEntrance>

      {/* 2x2 Shortcuts */}
      <div className="grid grid-cols-2 gap-3">
        {tiles.map((tile) => {
          const IconComp = tile.Icon;
          return (
            <button
              key={tile.key}
              onClick={tile.onClick}
              className="w-full text-left bento-card bento-card-interactive p-4 flex flex-col justify-between gap-4"
            >
              <IconComp className="w-4 h-4 text-ink-2" strokeWidth={1.5} />
              <div>
                <p className="text-sm font-medium text-ink">{tile.title}</p>
                <p className="font-telemetry text-xs text-ink-3 mt-1">{tile.count}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* FFCS Slots List */}
      <div className="bento-card p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="label-meta">Enrolled slots</h2>
          <button
            onClick={() => onNavigate({ tab: "community", sub: "ffcs" })}
            className="text-xs font-medium text-accent hover:underline"
          >
            Compare friends
          </button>
        </div>
        <div className="divide-y divide-border">
          {(ffcs?.mySlots || []).slice(0, 4).map((slot: any, idx: number) => {
            const overlap = (ffcs?.overlaps || []).find((o: any) => o.slot === slot.slot);
            const ratio = overlap ? Math.min(1, overlap.members.length / 4) : 0.25;
            return (
              <div key={slot.slot || idx} className="h-11 flex items-center gap-3 text-xs">
                <span className="font-telemetry font-medium text-ink w-16 shrink-0">
                  {slot.slot}
                </span>
                <span className="font-normal text-ink truncate flex-1">{slot.course}</span>
                <span className="font-telemetry text-xs text-ink-3 shrink-0">{slot.venue}</span>
                <AsciiBar ratio={ratio} width={5} className="text-[11px] text-accent" />
                <span className="font-telemetry text-xs text-success shrink-0">
                  {overlap ? `${overlap.members.length} match` : "Active"}
                </span>
              </div>
            );
          })}
          {!(ffcs?.mySlots?.length) && (
            <p className="py-4 text-center text-xs text-ink-2">No slots selected yet</p>
          )}
        </div>
      </div>

      {/* Hackathon + Shared Break + Confession */}
      <div className="space-y-3">
        <button
          onClick={() => onNavigate({ tab: "community", sub: "hackathons" })}
          className="w-full text-left bento-card bento-card-interactive p-4 space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="tag-chip bg-accent-soft text-accent">Featured hackathon</span>
            <span className="font-telemetry text-xs text-ink-2">24 Apr</span>
          </div>
          <p className="font-display text-[22px] leading-tight text-ink">
            {data?.featuredHackathon?.title || "Buildathon 6.0"}
          </p>
          <p className="text-xs text-ink-2">
            {data?.featuredHackathon?.venue || "Anna Auditorium"} ·{" "}
            {data?.featuredHackathon?.goingCount ?? 0} registered
          </p>
        </button>

        <button
          onClick={() => onNavigate({ tab: "community", sub: "ffcs" })}
          className="w-full text-left bento-card bento-card-interactive p-4 space-y-1.5"
        >
          <div className="flex items-center justify-between">
            <span className="tag-chip bg-success-soft text-success">Shared free break</span>
            <span className="font-telemetry text-xs text-ink-2">
              {data?.commonFreeSlot?.label || "Tue · 2:00–4:00 PM"}
            </span>
          </div>
          <p className="text-sm font-medium text-ink">
            {data?.commonFreeSlot?.members?.length
              ? `With ${data.commonFreeSlot.members.slice(1, 3).join(" & ")}`
              : "Compare breaks with classmates"}
          </p>
        </button>

        {latestConfession && (
          <button
            onClick={() => onNavigate({ tab: "confess" })}
            className="w-full text-left bento-card bento-card-interactive p-4 space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="label-meta inline-flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-ink-3" strokeWidth={1.5} />
                Latest confession
              </span>
              <span className="font-telemetry text-xs text-ink-3">
                {latestConfession.reactions?.heart ?? 0} likes
              </span>
            </div>
            <p className="text-sm text-ink leading-relaxed line-clamp-2">
              {latestConfession.content}
            </p>
          </button>
        )}
      </div>
    </div>
  );
}
