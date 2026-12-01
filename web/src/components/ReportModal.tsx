import React, { useState } from 'react';
import { ShieldAlert, X } from 'lucide-react';
import { apiRequest } from '../api/client';

const REASONS = [
  'Obscene / NSFW Content',
  'Harassment / Bullying',
  'Doxxing / Privacy Violation',
  'Impersonation',
  'Spam',
];

export function ReportModal({
  open,
  target,
  onClose,
  onReported,
}: {
  open: boolean;
  target: { targetType: 'confession' | 'lost_found' | 'message' | 'user'; targetId: number; label: string } | null;
  onClose: () => void;
  onReported?: (res: { autoShielded: boolean; reportCount: number }) => void;
}) {
  const [reason, setReason] = useState(REASONS[1]);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open || !target) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiRequest<{ autoShielded: boolean; reportCount: number }>('/reports', {
        method: 'POST',
        body: { targetType: target.targetType, targetId: target.targetId, reason, details },
      });
      onReported?.(res);
      setDetails('');
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-xs flex items-center justify-center p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-md bg-white rounded-3xl border border-[#E5E7F0] p-6 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFE4E6] flex items-center justify-center text-[#F43F5E]">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#0F172A]">1-Tap Safety Report</h3>
              <p className="text-xs text-[#475569] truncate max-w-[240px]">{target.label}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-[#F6F7FB] text-[#475569]">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2">
          <p className="text-[10px] font-bold tracking-wider text-[#475569] uppercase">Select Violation Category</p>
          <div className="space-y-1.5">
            {REASONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setReason(r)}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-sm font-medium transition ${
                  reason === r
                    ? 'border-[#F43F5E] bg-[#FFE4E6] text-[#F43F5E] font-bold'
                    : 'border-[#E5E7F0] bg-[#F6F7FB] text-[#0F172A] hover:border-[#CBD5E1]'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-[10px] font-bold tracking-wider text-[#475569] uppercase mb-1.5">
            Additional Context (Optional)
          </p>
          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            rows={2}
            placeholder="Help campus moderators review quickly..."
            className="w-full rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] px-3.5 py-2.5 text-sm outline-none focus:border-[#6C5CE7]"
          />
        </div>

        <p className="text-xs text-[#475569]">
          Auto-Shield: Content receiving 3+ unique reports is automatically hidden pending moderator review.
        </p>

        {error && <p className="text-xs font-semibold text-[#F43F5E]">{error}</p>}

        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-[#E5E7F0] text-sm font-semibold text-[#475569] hover:bg-[#F6F7FB]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 py-2.5 rounded-xl bg-[#F43F5E] text-white text-sm font-bold hover:opacity-95 disabled:opacity-60"
          >
            {submitting ? 'Submitting...' : 'Submit Report'}
          </button>
        </div>
      </form>
    </div>
  );
}
