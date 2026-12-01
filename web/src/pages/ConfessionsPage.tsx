import { useEffect, useState } from 'react';
import { Heart, MessageSquare, Send, Shield, ShieldAlert, Sparkles } from 'lucide-react';
import { apiRequest } from '../api/client';
import { AnimatedEntrance, TextStagger } from '../components/MotionPrimitives';
import { ReportModal } from '../components/ReportModal';

interface ConfessionItem {
  id: number;
  content: string;
  tag: 'crush' | 'wholesome' | 'campus';
  reactions: { heart: number; relatable: number; wholesome: number };
  replies: Array<{ id: number; content: string }>;
}

const TAG_META = {
  crush: { label: 'CRUSH', pill: 'bg-[#FFE4E6] text-[#F43F5E]' },
  wholesome: { label: 'WHOLESOME', pill: 'bg-[#D1FAE5] text-[#10B981]' },
  campus: { label: 'CAMPUS THOUGHT', pill: 'bg-[#EDE9FE] text-[#6C5CE7]' },
};

export function ConfessionsPage() {
  const [confessions, setConfessions] = useState<ConfessionItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'crush' | 'wholesome' | 'campus'>('all');
  const [draft, setDraft] = useState('');
  const [tag, setTag] = useState<'crush' | 'wholesome' | 'campus'>('campus');
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [replyTargetId, setReplyTargetId] = useState<number | null>(null);
  const [replyText, setReplyText] = useState('');
  const [reportTarget, setReportTarget] = useState<{ targetType: 'confession'; targetId: number; label: string } | null>(null);

  const load = async () => {
    const res = await apiRequest<{ confessions: ConfessionItem[] }>('/confessions');
    setConfessions(res.confessions);
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const submitConfession = async () => {
    setBanner(null);
    try {
      await apiRequest('/confessions', { method: 'POST', body: { content: draft, tag } });
      setDraft('');
      setBanner({ type: 'ok', msg: 'Posted anonymously with accountable .edu protection.' });
      await load();
    } catch (e: any) {
      setBanner({ type: 'err', msg: e.message });
    }
  };

  const react = async (id: number, kind: 'heart' | 'relatable' | 'wholesome') => {
    const res = await apiRequest<{ id: number; reactions: ConfessionItem['reactions'] }>(
      `/confessions/${id}/react`,
      { method: 'POST', body: { kind } }
    );
    setConfessions((prev) => prev.map((c) => (c.id === id ? { ...c, reactions: res.reactions } : c)));
  };

  const sendReply = async (id: number) => {
    try {
      await apiRequest(`/confessions/${id}/replies`, { method: 'POST', body: { content: replyText } });
      setReplyText('');
      setReplyTargetId(null);
      await load();
    } catch (e: any) {
      setBanner({ type: 'err', msg: e.message });
    }
  };

  const shown = filter === 'all' ? confessions : confessions.filter((c) => c.tag === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold tracking-widest text-[#F43F5E] uppercase">ACCOUNTABLE ANONYMITY</p>
          <h1 className="text-2xl font-extrabold text-[#0F172A]">
            <TextStagger text="Campus Confessions" staggerSec={0.12} durationSec={0.26} />
          </h1>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#D1FAE5] text-[#10B981] text-xs font-bold">
          <Shield className="w-4 h-4" /> Auto-Shield Active
        </span>
      </div>

      {/* Composer */}
      <div className="bg-white rounded-2xl border border-[#E5E7F0] p-5 shadow-xs space-y-3">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={3}
          placeholder="Share a crush shoutout or wholesome campus moment... (phone numbers, room numbers & harassment blocked)"
          className="w-full rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] p-3.5 text-sm outline-none focus:border-[#6C5CE7]"
        />
        <div className="flex flex-wrap items-center gap-2">
          {(['campus', 'crush', 'wholesome'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTag(t)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                tag === t
                  ? `${TAG_META[t].pill} border-current`
                  : 'bg-[#F6F7FB] text-[#475569] border-[#E5E7F0]'
              }`}
            >
              {TAG_META[t].label}
            </button>
          ))}
          <button
            onClick={submitConfession}
            className="ml-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6C5CE7] text-white text-xs font-bold hover:bg-[#5B4BD5]"
          >
            <Send className="w-3.5 h-3.5" /> Post Anonymously
          </button>
        </div>
        {banner && (
          <div
            className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold ${
              banner.type === 'err' ? 'bg-[#FFE4E6] text-[#F43F5E]' : 'bg-[#D1FAE5] text-[#10B981]'
            }`}
          >
            {banner.msg}
          </div>
        )}
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {(['all', 'crush', 'wholesome', 'campus'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
              filter === f
                ? 'bg-[#0F172A] text-white border-[#0F172A]'
                : 'bg-white text-[#475569] border-[#E5E7F0]'
            }`}
          >
            {f === 'all' ? 'All Confessions' : TAG_META[f].label}
          </button>
        ))}
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {shown.map((item, idx) => {
          const meta = TAG_META[item.tag] || TAG_META.campus;
          return (
            <AnimatedEntrance key={item.id} delay={idx * 0.06}>
              <div className="bg-white rounded-2xl border border-[#E5E7F0] p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${meta.pill}`}>
                    {meta.label}
                  </span>
                  <button
                    onClick={() =>
                      setReportTarget({ targetType: 'confession', targetId: item.id, label: `Confession #${item.id}` })
                    }
                    className="inline-flex items-center gap-1 text-xs text-[#475569] hover:text-[#F43F5E]"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" /> Report
                  </button>
                </div>

                <p className="text-sm font-medium text-[#0F172A] leading-relaxed">{item.content}</p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    onClick={() => react(item.id, 'heart')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F6F7FB] text-xs font-bold hover:bg-[#FFE4E6]"
                  >
                    <Heart className="w-3.5 h-3.5 text-[#F43F5E]" /> {item.reactions.heart}
                  </button>
                  <button
                    onClick={() => react(item.id, 'relatable')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F6F7FB] text-xs font-bold"
                  >
                    🙌 {item.reactions.relatable}
                  </button>
                  <button
                    onClick={() => react(item.id, 'wholesome')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F6F7FB] text-xs font-bold hover:bg-[#D1FAE5]"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#10B981]" /> {item.reactions.wholesome}
                  </button>
                  <button
                    onClick={() => setReplyTargetId(replyTargetId === item.id ? null : item.id)}
                    className="ml-auto inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#EDE9FE] text-[#6C5CE7] text-xs font-bold"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> {item.replies.length} Replies
                  </button>
                </div>

                {item.replies.length > 0 && (
                  <div className="bg-[#F6F7FB] rounded-xl p-3 space-y-1">
                    {item.replies.map((r) => (
                      <p key={r.id} className="text-xs text-[#475569]">
                        • Anonymous: {r.content}
                      </p>
                    ))}
                  </div>
                )}

                {replyTargetId === item.id && (
                  <div className="flex gap-2">
                    <input
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write a kind anonymous reply..."
                      className="flex-1 rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] px-3 py-2 text-xs"
                    />
                    <button
                      onClick={() => sendReply(item.id)}
                      className="w-9 h-9 rounded-full bg-[#6C5CE7] text-white flex items-center justify-center"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </AnimatedEntrance>
          );
        })}
      </div>

      <ReportModal
        open={Boolean(reportTarget)}
        target={reportTarget}
        onClose={() => setReportTarget(null)}
        onReported={(res) => {
          setBanner({
            type: 'ok',
            msg: res.autoShielded
              ? 'Auto-Shield triggered (3+ reports): post hidden for moderator review.'
              : `Report logged (${res.reportCount}/3 toward Auto-Shield).`,
          });
          load();
        }}
      />
    </div>
  );
}
