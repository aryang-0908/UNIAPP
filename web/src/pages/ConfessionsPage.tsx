import { useEffect, useState } from "react";
import { Heart, MessageSquare, Send, Shield, ShieldAlert, Sparkles } from "lucide-react";
import { apiRequest } from "../api/client";
import { AnimatedEntrance, TextStagger } from "../components/MotionPrimitives";
import { ReportModal } from "../components/ReportModal";

interface ConfessionItem {
  id: number;
  content: string;
  tag: "crush" | "wholesome" | "campus";
  reactions: { heart: number; relatable: number; wholesome: number };
  replies: Array<{ id: number; content: string }>;
}

const TAG_META = {
  crush: { label: "CRUSH", pill: "bg-danger-soft text-danger" },
  wholesome: { label: "WHOLESOME", pill: "bg-success-soft text-success" },
  campus: { label: "CAMPUS THOUGHT", pill: "bg-accent-soft text-accent" },
};

export function ConfessionsPage() {
  const [confessions, setConfessions] = useState<ConfessionItem[]>([]);
  const [filter, setFilter] = useState<"all" | "crush" | "wholesome" | "campus">("all");
  const [draft, setDraft] = useState("");
  const [tag, setTag] = useState<"crush" | "wholesome" | "campus">("campus");
  const [banner, setBanner] = useState<{ type: "ok" | "err"; msg: string } | null>(null);
  const [replyTargetId, setReplyTargetId] = useState<number | null>(null);
  const [replyText, setReplyText] = useState("");
  const [reportTarget, setReportTarget] = useState<{
    targetType: "confession";
    targetId: number;
    label: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    const res = await apiRequest<{ confessions: ConfessionItem[] }>("/confessions");
    setConfessions(res.confessions);
  };
  useEffect(() => {
    load().catch(() => {});
  }, []);

  const submitConfession = async () => {
    if (!draft.trim()) return;
    setBanner(null);
    setSubmitting(true);
    try {
      await apiRequest("/confessions", { method: "POST", body: { content: draft, tag } });
      setDraft("");
      setBanner({ type: "ok", msg: "Posted anonymously with accountable .edu protection." });
      await load();
    } catch (e: any) {
      setBanner({ type: "err", msg: e.message });
    } finally {
      setSubmitting(false);
    }
  };

  const react = async (id: number, kind: "heart" | "relatable" | "wholesome") => {
    const res = await apiRequest<{ id: number; reactions: ConfessionItem["reactions"] }>(
      `/confessions/${id}/react`,
      { method: "POST", body: { kind } }
    );
    setConfessions((prev) => prev.map((c) => (c.id === id ? { ...c, reactions: res.reactions } : c)));
  };

  const sendReply = async (id: number) => {
    if (!replyText.trim()) return;
    try {
      await apiRequest(`/confessions/${id}/replies`, {
        method: "POST",
        body: { content: replyText },
      });
      setReplyText("");
      setReplyTargetId(null);
      await load();
    } catch (e: any) {
      setBanner({ type: "err", msg: e.message });
    }
  };

  const shown = filter === "all" ? confessions : confessions.filter((c) => c.tag === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <p className="label-caps mb-2">MOD-03 • ACCOUNTABLE ANONYMITY</p>
          <h1 className="font-display text-[34px] md:text-[40px] leading-[1.05] tracking-[-0.02em] text-ink">
            <TextStagger text="Campus Confessions" staggerSec={0.07} durationSec={0.5} />
          </h1>
        </div>
        <span className="slot-badge bg-success-soft text-success">
          <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
          <Shield className="w-3.5 h-3.5" /> AUTO-SHIELD ACTIVE
        </span>
      </div>

      <div className="bento-card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="label-caps">Anonymous relay composer</span>
          <span className="font-telemetry text-[11px] text-ink-3">PII FILTER: ENABLED</span>
        </div>
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={3}
          placeholder="Share a crush shoutout or wholesome campus moment... (phone numbers, room numbers & harassment blocked)"
          className="cmd-input w-full"
        />
        <div className="flex flex-wrap items-center gap-2">
          {(["campus", "crush", "wholesome"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTag(t)}
              className={`slot-badge border transition cursor-pointer ${
                tag === t
                  ? `${TAG_META[t].pill} border-current`
                  : "bg-surface-2 text-ink-2 border-border hover:border-border-strong"
              }`}
            >
              {TAG_META[t].label}
            </button>
          ))}
          <button
            onClick={submitConfession}
            disabled={submitting || !draft.trim()}
            className="cmd-btn cmd-btn-accent ml-auto"
          >
            <Send className="w-3.5 h-3.5" /> {submitting ? "Posting..." : "Post anonymously"}
          </button>
        </div>
        {banner && (
          <div
            className={`px-3.5 py-2.5 rounded-lg border font-telemetry text-xs font-semibold ${
              banner.type === "err"
                ? "bg-danger-soft border-danger/20 text-danger"
                : "bg-success-soft border-success/20 text-success"
            }`}
          >
            {banner.msg}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(["all", "crush", "wholesome", "campus"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`slot-badge border transition cursor-pointer ${
              f === filter
                ? "bg-ink text-canvas border-ink"
                : "bg-surface text-ink-2 border-border hover:border-border-strong"
            }`}
          >
            {f === "all" ? "ALL CONFESSIONS" : TAG_META[f].label}
          </button>
        ))}
        <span className="ml-auto font-telemetry text-[11px] text-ink-3">
          {shown.length} ITEMS IN FEED
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {shown.map((item, idx) => {
          const meta = TAG_META[item.tag] || TAG_META.campus;
          return (
            <AnimatedEntrance key={item.id} delay={idx * 0.04}>
              <div className="bento-card bento-card-interactive p-5 space-y-4 h-full flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`slot-badge ${meta.pill}`}>{meta.label}</span>
                      <span className="font-telemetry text-[10px] text-ink-3">#{item.id}</span>
                    </div>
                    <button
                      onClick={() =>
                        setReportTarget({
                          targetType: "confession",
                          targetId: item.id,
                          label: `Confession #${item.id}`,
                        })
                      }
                      className="inline-flex items-center gap-1 font-telemetry text-[11px] text-ink-3 hover:text-danger transition"
                      aria-label="Report confession"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" /> Report
                    </button>
                  </div>
                  <p className="font-display-italic text-[17px] text-ink leading-relaxed">
                    “{item.content}”
                  </p>
                </div>

                <div className="space-y-3 pt-3 border-t border-border">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => react(item.id, "heart")}
                      className="slot-badge bg-surface-2 border border-border text-ink hover:bg-danger-soft hover:border-danger/30 hover:text-danger transition font-telemetry"
                      aria-label="Heart"
                    >
                      <Heart className="w-3 h-3" /> {item.reactions.heart}
                    </button>
                    <button
                      onClick={() => react(item.id, "relatable")}
                      className="slot-badge bg-surface-2 border border-border text-ink hover:border-border-strong transition font-telemetry"
                      aria-label="Relatable"
                    >
                      🙌 {item.reactions.relatable}
                    </button>
                    <button
                      onClick={() => react(item.id, "wholesome")}
                      className="slot-badge bg-surface-2 border border-border text-ink hover:bg-success-soft hover:border-success/30 hover:text-success transition font-telemetry"
                      aria-label="Wholesome"
                    >
                      <Sparkles className="w-3 h-3" /> {item.reactions.wholesome}
                    </button>
                    <button
                      onClick={() => setReplyTargetId(replyTargetId === item.id ? null : item.id)}
                      className="ml-auto slot-badge bg-accent-soft text-accent hover:bg-accent hover:text-accent-fg transition font-telemetry"
                      aria-label="Replies"
                    >
                      <MessageSquare className="w-3 h-3" /> {item.replies.length} REPLIES
                    </button>
                  </div>

                  {item.replies.length > 0 && (
                    <div className="bg-surface-2 border border-border rounded-lg p-3 space-y-1.5">
                      {item.replies.map((r) => (
                        <p key={r.id} className="font-telemetry text-[11px] text-ink-2">
                          <span className="font-bold text-ink">ANON:</span> {r.content}
                        </p>
                      ))}
                    </div>
                  )}

                  {replyTargetId === item.id && (
                    <div className="flex gap-2">
                      <input
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && sendReply(item.id)}
                        placeholder="Write a kind anonymous reply..."
                        className="cmd-input flex-1"
                      />
                      <button
                        onClick={() => sendReply(item.id)}
                        className="cmd-btn cmd-btn-accent"
                        aria-label="Send reply"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </AnimatedEntrance>
          );
        })}
        {!shown.length && (
          <div className="md:col-span-2 bento-card p-10 text-center">
            <p className="font-telemetry text-xs text-ink-3">
              No confessions in this category yet.
            </p>
          </div>
        )}
      </div>

      <ReportModal
        open={Boolean(reportTarget)}
        target={reportTarget}
        onClose={() => setReportTarget(null)}
        onReported={(res) => {
          setBanner({
            type: "ok",
            msg: res.autoShielded
              ? "Auto-Shield triggered (3+ reports): post hidden for moderator review."
              : `Report logged (${res.reportCount}/3 toward Auto-Shield).`,
          });
          load();
        }}
      />
    </div>
  );
}
