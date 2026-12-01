import React, { useState } from "react";
import { ShieldAlert, X } from "lucide-react";
import { apiRequest } from "../api/client";

const REASONS = [
  "Obscene / NSFW Content",
  "Harassment / Bullying",
  "Doxxing / Privacy Violation",
  "Impersonation",
  "Spam",
];

export function ReportModal({
  open,
  target,
  onClose,
  onReported,
}: {
  open: boolean;
  target:
    | {
        targetType: "confession" | "lost_found" | "message" | "user";
        targetId: number;
        label: string;
      }
    | null;
  onClose: () => void;
  onReported?: (res: { autoShielded: boolean; reportCount: number }) => void;
}) {
  const [reason, setReason] = useState(REASONS[1]);
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open || !target) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiRequest<{ autoShielded: boolean; reportCount: number }>("/reports", {
        method: "POST",
        body: { targetType: target.targetType, targetId: target.targetId, reason, details },
      });
      onReported?.(res);
      setDetails("");
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bento-modal p-6 space-y-5"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-danger-soft flex items-center justify-center text-danger">
              <ShieldAlert className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="font-semibold text-[15px] text-ink">Safety Report</h3>
              <p className="font-telemetry text-[11px] text-ink-3 truncate max-w-[240px]">
                {target.label}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cmd-btn cmd-btn-ghost !p-1.5"
            aria-label="Close report modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          <p className="label-caps">Violation category</p>
          <div className="space-y-1.5">
            {REASONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setReason(r)}
                className={`w-full text-left px-3 py-2 rounded-lg border text-xs font-medium transition ${
                  reason === r
                    ? "border-danger bg-danger-soft text-danger font-semibold"
                    : "border-border bg-surface-2 text-ink hover:border-border-strong"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="label-caps mb-1.5">Additional context (optional)</p>
          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            rows={2}
            placeholder="Help moderators review quickly..."
            className="cmd-input w-full"
          />
        </div>

        <div className="bg-surface-2 border border-border rounded-lg p-3">
          <p className="font-telemetry text-[11px] text-ink-2 leading-relaxed">
            <span className="font-bold text-ink">AUTO-SHIELD:</span> Content receiving 3+ unique
            reports is hidden pending moderator review.
          </p>
        </div>

        {error && (
          <p className="font-telemetry text-xs font-semibold text-danger">{error}</p>
        )}

        <div className="flex gap-2.5 pt-1">
          <button type="button" onClick={onClose} className="cmd-btn cmd-btn-ghost flex-1">
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="cmd-btn cmd-btn-danger flex-1"
          >
            {submitting ? "Submitting..." : "Submit Report"}
          </button>
        </div>
      </form>
    </div>
  );
}
