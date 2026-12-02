import { useEffect, useState } from "react";
import { Flag, Heart, MessageSquare, Send, Shield, Smile, ThumbsUp } from "lucide-react";
import { apiRequest } from "../api/client";
import { AnimatedEntrance, InlineDrawer } from "../components/MotionPrimitives";
import { InlineReportPanel } from "../components/ReportModal";

interface ConfessionItem {
  id: number;
  content: string;
  tag: "crush" | "wholesome" | "campus";
  reactions: { heart: number; relatable: number; wholesome: number };
  replies: Array<{ id: number; content: string }>;
}

const TAG_META = {
  crush: { label: "Crush", pill: "bg-danger-soft text-danger" },
  wholesome: { label: "Wholesome", pill: "bg-success-soft text-success" },
  campus: { label: "Campus thought", pill: "bg-accent-soft text-accent" },
};

export function ConfessionsPage() {
  const [confessions, setConfessions] = useState<ConfessionItem[]>([]);
  const [filter, setFilter] = useState<"all" | "crush" | "wholesome" | "campus">("all");
  const [draft, setDraft] = useState("");
  const [tag, setTag] = useState<"crush" | "wholesome" | "campus">("campus");
  const [banner, setBanner] = useState<{ type: "ok" | "err"; msg: string } | null>(null);
  const [replyTargetId, setReplyTargetId] = useState<number | null>(null);
  const [replyText, setReplyText] = useState("");
  const [reportTargetId, setReportTargetId] = useState<number | null>(null);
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
      setBanner({ type: "ok", msg: "Posted anonymously without public identity" });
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
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-telemetry text-[11px] text-ink-3 mb-1">
            ┌─ anonymous · .edu verified ─┐
          </p>
          <h1 className="font-display text-[32px] leading-[1.1] text-ink">Confessions</h1>
        </div>
        <span className="tag-chip bg-success-soft text-success">
          <Shield className="w-3.5 h-3.5" strokeWidth={1.5} /> Auto-shield active
        </span>
      </div>

      {/* Composer */}
      <div className="bento-card p-4 space-y-3">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={3}
          placeholder="Write an anonymous campus post (phone numbers and personal details are blocked)"
          className="cmd-input w-full"
        />
        <div className="flex flex-wrap items-center gap-2">
          {(["campus", "crush", "wholesome"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTag(t)}
              className={`tag-chip border transition-colors cursor-pointer ${
                tag === t
                  ? `${TAG_META[t].pill} border-current`
                  : "bg-surface-2 text-ink-2 border-border hover:text-ink"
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
            <Send className="w-4 h-4" strokeWidth={1.5} />
            <span>{submitting ? "Posting" : "Post"}</span>
          </button>
        </div>
        {banner && (
          <div
            className={`px-3 py-2.5 rounded-lg border text-xs ${
              banner.type === "err"
                ? "bg-danger-soft border-danger/25 text-danger"
                : "bg-success-soft border-success/25 text-success"
            }`}
          >
            {banner.msg}
          </div>
        )}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {(["all", "crush", "wholesome", "campus"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`tag-chip border transition-colors cursor-pointer shrink-0 ${
              f === filter
                ? "bg-ink text-canvas border-ink"
                : "bg-surface text-ink-2 border-border hover:text-ink"
            }`}
          >
            {f === "all" ? "All posts" : TAG_META[f].label}
          </button>
        ))}
        <span className="ml-auto font-telemetry text-xs text-ink-3 shrink-0">
          {shown.length} {shown.length === 1 ? "post" : "posts"}
        </span>
      </div>

      {/* Feed */}
      <div className="space-y-4">
        {shown.map((item, idx) => {
          const meta = TAG_META[item.tag] || TAG_META.campus;
          const isReporting = reportTargetId === item.id;
          return (
            <AnimatedEntrance key={item.id} delay={idx * 0.03} distance={6}>
              <div className="bento-card p-4 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`tag-chip ${meta.pill}`}>{meta.label}</span>
                    <span className="font-telemetry text-xs text-ink-3">#{item.id}</span>
                  </div>
                  <button
                    onClick={() => setReportTargetId(isReporting ? null : item.id)}
                    className={`inline-flex items-center gap-1.5 text-xs transition-colors ${
                      isReporting ? "text-danger" : "text-ink-3 hover:text-danger"
                    }`}
                  >
                    <Flag className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>{isReporting ? "Close" : "Report"}</span>
                  </button>
                </div>

                <p className="text-[15px] text-ink leading-relaxed">{item.content}</p>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-border">
                  <button
                    onClick={() => react(item.id, "heart")}
                    className="tag-chip bg-surface-2 border border-border text-ink hover:text-danger transition-colors font-telemetry"
                    aria-label="Like post"
                  >
                    <Heart className="w-3.5 h-3.5 text-ink-2" strokeWidth={1.5} />
                    <span>{item.reactions.heart}</span>
                  </button>
                  <button
                    onClick={() => react(item.id, "relatable")}
                    className="tag-chip bg-surface-2 border border-border text-ink transition-colors font-telemetry"
                    aria-label="Relatable"
                  >
                    <Smile className="w-3.5 h-3.5 text-ink-2" strokeWidth={1.5} />
                    <span>{item.reactions.relatable}</span>
                  </button>
                  <button
                    onClick={() => react(item.id, "wholesome")}
                    className="tag-chip bg-surface-2 border border-border text-ink hover:text-success transition-colors font-telemetry"
                    aria-label="Wholesome"
                  >
                    <ThumbsUp className="w-3.5 h-3.5 text-ink-2" strokeWidth={1.5} />
                    <span>{item.reactions.wholesome}</span>
                  </button>
                  <button
                    onClick={() => setReplyTargetId(replyTargetId === item.id ? null : item.id)}
                    className="ml-auto tag-chip bg-accent-soft text-accent transition-colors font-telemetry"
                  >
                    <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>{item.replies.length}</span>
                  </button>
                </div>

                {item.replies.length > 0 && (
                  <div className="bg-surface-2 border border-border rounded-xl p-3 space-y-2">
                    {item.replies.map((r) => (
                      <p key={r.id} className="text-xs text-ink-2 leading-relaxed">
                        <span className="font-medium text-ink">Student:</span> {r.content}
                      </p>
                    ))}
                  </div>
                )}

                <InlineDrawer open={replyTargetId === item.id}>
                  <div className="flex gap-2 pt-1">
                    <input
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && sendReply(item.id)}
                      placeholder="Reply anonymously"
                      className="cmd-input flex-1"
                    />
                    <button
                      onClick={() => sendReply(item.id)}
                      className="cmd-btn cmd-btn-accent"
                      aria-label="Send reply"
                    >
                      <Send className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                  </div>
                </InlineDrawer>

                <InlineDrawer open={isReporting}>
                  <InlineReportPanel
                    target={{
                      targetType: "confession",
                      targetId: item.id,
                      label: `post #${item.id}`,
                    }}
                    onClose={() => setReportTargetId(null)}
                    onReported={(res) => {
                      setBanner({
                        type: "ok",
                        msg: res.autoShielded
                          ? "Hidden after three reports for moderator review"
                          : `Report logged (${res.reportCount} of 3)`,
                      });
                      load();
                    }}
                  />
                </InlineDrawer>
              </div>
            </AnimatedEntrance>
          );
        })}
        {!shown.length && (
          <div className="bento-card p-8 text-center">
            <p className="text-sm text-ink-2">No confessions in this category yet</p>
          </div>
        )}
      </div>
    </div>
  );
}
