import { useState } from "react";
import { MessageSquare, Send, Loader2, ExternalLink, Lock, ShieldAlert, Download, FileText } from "lucide-react";
import { postDisputeMessage, type DisputeDetail, type DisputeMessage } from "@/lib/disputes";
import { RED_FLAG_CATEGORY_LABELS } from "@/lib/redFlags";
import { exportTranscriptCsv, exportTranscriptPdf } from "@/lib/exports";
import { logAdminAction } from "@/lib/audit";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { useToast } from "@/contexts/ToastContext";

interface DisputeConversationCardProps {
  dispute: DisputeDetail;
  onMessageAdded: (message: DisputeMessage) => void;
}

const ROLE_STYLES: Record<DisputeMessage["senderRole"], { badge: string; box: string; label: string }> = {
  seeker: {
    badge: "bg-blue-100 text-blue-800 border-blue-200",
    box: "bg-blue-50/50 border-blue-200/70",
    label: "Seeker",
  },
  healer: {
    badge: "bg-teal-100 text-teal-800 border-teal-200",
    box: "bg-teal-50/50 border-teal-200/70",
    label: "Healer",
  },
  admin: {
    badge: "bg-amber-100 text-amber-800 border-amber-200",
    box: "bg-amber-50/60 border-amber-200/80",
    label: "Admin",
  },
};

export default function DisputeConversationCard({ dispute, onMessageAdded }: DisputeConversationCardProps) {
  const { user } = useAdminAuth();
  const { showToast } = useToast();
  const [text, setText] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [sending, setSending] = useState(false);

  const isClosed = dispute.status === "resolved" || dispute.status.startsWith("resolved_") || dispute.status === "denied";
  const messages = dispute.messages || [];

  const handleExport = (formatType: "csv" | "pdf") => {
    if (messages.length === 0) return;
    const payload = {
      title: "Dispute Conversation Transcript",
      subtitle: `Dispute #${dispute.id} • Booking #${dispute.bookingId}`,
      filenameBase: `dispute-conversation-${dispute.id}`,
      messages: messages.map((m) => ({
        id: m.id,
        timestamp: m.createdAt,
        senderName: m.senderName,
        senderRole: m.senderRole,
        text: m.text,
        evidenceUrl: m.evidenceUrl || null,
        redFlagged: Boolean(m.redFlagged),
        redFlagCategories: m.redFlagCategories,
      })),
    };
    if (formatType === "csv") {
      exportTranscriptCsv(payload);
    } else {
      exportTranscriptPdf(payload);
    }
    logAdminAction({
      adminId: user?.uid || "unknown",
      adminEmail: user?.email || "unknown",
      action: `dispute_conversation_exported_${formatType}`,
      module: "Disputes",
      targetId: dispute.id,
      targetName: `Dispute #${dispute.id}`,
      metadata: { bookingId: dispute.bookingId, messageCount: messages.length, format: formatType },
    });
    showToast(`Dispute conversation exported as ${formatType.toUpperCase()}.`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || sending || isClosed) return;

    setSending(true);
    try {
      const created = await postDisputeMessage(dispute.id, {
        text: trimmed,
        evidenceUrl: evidenceUrl.trim() || undefined,
      });
      onMessageAdded(created);
      setText("");
      setEvidenceUrl("");
      showToast("Message posted to dispute timeline.");
    } catch (err: any) {
      console.error("Failed to post dispute message:", err);
      showToast(err?.response?.data?.error || err?.message || "Failed to post message.", "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 tracking-tight">Dispute Conversation</h3>
            <p className="text-xs text-slate-500">
              Moderated timeline visible to Seeker, Healer, and Support ({messages.length} {messages.length === 1 ? "message" : "messages"})
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {messages.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => handleExport("csv")}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition-colors"
                title="Download dispute conversation as CSV"
              >
                <Download className="w-3.5 h-3.5" />
                CSV
              </button>
              <button
                type="button"
                onClick={() => handleExport("pdf")}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition-colors"
                title="Download dispute conversation as PDF"
              >
                <FileText className="w-3.5 h-3.5" />
                PDF
              </button>
            </>
          )}
          {isClosed && (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-600">
              <Lock className="w-3 h-3" /> Closed
            </span>
          )}
        </div>
      </div>

      <div className="p-6 space-y-4">
        {messages.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center text-xs font-medium text-slate-500">
            No follow-up messages have been posted yet. You can post a request or clarification below.
          </div>
        ) : (
          <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
            {messages.map((msg) => {
              const style = ROLE_STYLES[msg.senderRole] || ROLE_STYLES.seeker;
              return (
                <div key={msg.id} className={`rounded-xl border p-4 ${style.box}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-slate-900">{msg.senderName}</span>
                      <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${style.badge}`}>
                        {style.label}
                      </span>
                      {msg.redFlagged && (() => {
                        const reasonText = msg.redFlagCategories?.length
                          ? msg.redFlagCategories.map((c) => RED_FLAG_CATEGORY_LABELS[c] || c).join(", ")
                          : "Potential contact info or off-platform payment";
                        return (
                          <span
                            tabIndex={0}
                            title={`Flagged for: ${reasonText}`}
                            className="relative group inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-800 cursor-help"
                          >
                            <ShieldAlert className="w-3 h-3" />
                            Flagged
                            <span
                              role="tooltip"
                              className="pointer-events-none invisible opacity-0 group-hover:visible group-hover:opacity-100 group-focus:visible group-focus:opacity-100 transition-opacity duration-150 absolute left-0 top-full mt-1.5 z-30 w-56 rounded-lg bg-slate-900 text-white text-[11px] font-normal normal-case tracking-normal leading-snug p-2.5 shadow-lg border border-slate-700 text-left whitespace-normal"
                            >
                              <span className="block font-semibold text-amber-300 mb-0.5">Flagged for safety review</span>
                              <span className="block text-slate-200">Detected: {reasonText}</span>
                            </span>
                          </span>
                        );
                      })()}
                    </div>
                    <span className="text-[11px] font-medium text-slate-500">
                      {msg.createdAt ? new Date(msg.createdAt).toLocaleString() : ""}
                    </span>
                  </div>
                  <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                  {msg.evidenceUrl && (
                    <a
                      href={msg.evidenceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 mt-2 text-xs font-semibold text-indigo-600 hover:text-indigo-800 underline break-all"
                    >
                      <ExternalLink className="w-3 h-3 shrink-0" />
                      View attached evidence
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {isClosed ? (
          <div className="rounded-lg bg-slate-50 border border-slate-200 px-4 py-3 text-xs font-medium text-slate-600">
            This dispute has been resolved or denied. The conversation thread is now read-only.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="pt-3 border-t border-slate-100 space-y-2.5">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Post an admin update or request additional information (visible to both seeker and healer)..."
              rows={3}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            />
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                value={evidenceUrl}
                onChange={(e) => setEvidenceUrl(e.target.value)}
                placeholder="Optional reference/evidence URL (https://...)"
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !text.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 px-4 py-2 text-xs font-bold text-white transition-colors"
              >
                {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                {sending ? "Posting..." : "Post as Admin"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
