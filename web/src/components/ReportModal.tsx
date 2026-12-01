import React, { useState } from "react";
import { Flag, X } from "lucide-react";
import { apiRequest } from "../api/client";

const REASONS = [
  "Obscene or NSFW content",
  "Harassment or bullying",
  "Privacy violation",
  "Impersonation",
  "Spam",
];

/**
 * Inline report form embedded inside the target card or thread.
 */
export function InlineReportPanel({
  target,
  onClose,
  onReported,
}: {
  target: {
    targetType: "confession" | "lost_found" | "message" | "user";
    targetId: number;
    label: string;
  };
  onClose: () => void;
  onReported?: (res: { autoShielded: boolean; reportCount: number }) => void;
}) {
  const [reason, setReason] = useState(REASONS[1]);
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    <form onSubmit={submit} className="inline-panel p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Flag className="w-4 h-4 text-danger shrink-0" strokeWidth={1.5} />
          <span className="text-xs font-medium text-ink truncate">Report {target.label}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 text-ink-3 hover:text-ink transition-colors"
          aria-label="Close report form"
        >
          <X className="w-4 h-4" strokeWidth={1.5} />
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {REASONS.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setReason(r)}
            className={`px-3 py-1.5 rounded-md border text-xs transition-colors ${
              reason === r
                ? "border-danger bg-danger-soft text-danger font-medium"
                : "border-border bg-surface text-ink-2 hover:text-ink"
            }`}
          >
            {r}
          </button>
        ))}
      </div>

      <textarea
        value={details}
        onChange={(e) => setDetails(e.target.value)}
        rows={2}
        placeholder="Notes for moderators"
        className="cmd-input w-full"
      />

      <p className="text-xs text-ink-2">
        Posts with three unique reports are hidden automatically for review.
      </p>

      {error && <p className="text-xs font-medium text-danger">{error}</p>}

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onClose} className="cmd-btn cmd-btn-ghost">
          Cancel
        </button>
        <button type="submit" disabled={submitting} className="cmd-btn cmd-btn-danger">
          {submitting ? "Submitting" : "Submit report"}
        </button>
      </div>
    </form>
  );
}
