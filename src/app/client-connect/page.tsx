"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Mail,
  MessageCircle,
  Copy,
  Check,
  ExternalLink,
  RotateCcw,
  ArrowRight,
  CheckSquare,
  Square,
  Send,
} from "lucide-react";
import { useWorkspace } from "@/components/WorkspaceProvider";
import {
  EmptyProjectState,
  PageHeader,
  PriorityBadge,
  StatusBadge,
} from "@/components/ui";
import { ClarificationItem, PriorityLevel } from "@/lib/types";

const PRIORITY_RANK: Record<PriorityLevel, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

function composeMessage(
  projectName: string,
  clientName: string,
  questions: ClarificationItem[],
  includeWhy: boolean
): string {
  const greeting = clientName.trim() ? `Hi ${clientName.trim()},` : "Hi there,";
  if (questions.length === 0) {
    return `${greeting}\n\nThank you for sharing the details for ${projectName}. We will follow up shortly if any questions come up.\n\nBest regards,`;
  }

  const lines = questions.map((q, idx) => {
    const why = includeWhy && q.whyItMatters ? `\n   Context: ${q.whyItMatters}` : "";
    return `${idx + 1}. ${q.question}${why}`;
  });

  return `${greeting}

Thank you for sharing your request for ${projectName}. Before we lock in the final scope and project brief, could you please confirm a few quick points so everything matches what you have in mind?

${lines.join("\n\n")}

Even short replies are completely fine. Once we have your answers, we will update the project scope and share the consolidated brief for your sign-off.

Best regards,`;
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function cleanWhatsAppNumber(value: string): string {
  return value.replace(/[^\d]/g, "");
}

export default function ClientConnectPage() {
  const { activeProject, updateProject, notify, loading } = useWorkspace();

  const [filterMode, setFilterMode] = useState<"pending" | "all">("pending");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [includeWhy, setIncludeWhy] = useState(true);
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [subject, setSubject] = useState("");
  const [messageBody, setMessageBody] = useState("");
  const [messageDirty, setMessageDirty] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [markingSent, setMarkingSent] = useState(false);
  const [lastCopied, setLastCopied] = useState(false);

  const sortedQuestions = useMemo(() => {
    if (!activeProject) return [];
    const list =
      filterMode === "pending"
        ? activeProject.clarifications.filter((c) => c.status !== "Resolved")
        : activeProject.clarifications;
    return [...list].sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
  }, [activeProject, filterMode]);

  // Pre-select all pending questions when project changes
  useEffect(() => {
    if (!activeProject) {
      setSelectedIds([]);
      setSubject("");
      setMessageBody("");
      setMessageDirty(false);
      return;
    }
    const pendingIds = activeProject.clarifications
      .filter((c) => c.status !== "Resolved")
      .sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority])
      .map((c) => c.id);
    setSelectedIds(pendingIds);
    setSubject(`Quick questions to finalize scope — ${activeProject.name}`);
    setMessageDirty(false);
    setShareError(null);
  }, [activeProject?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectedQuestions = useMemo(() => {
    if (!activeProject) return [];
    const idSet = new Set(selectedIds);
    return [...activeProject.clarifications]
      .filter((c) => idSet.has(c.id))
      .sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
  }, [activeProject, selectedIds]);

  // Keep draft message synchronized until user manually edits it
  useEffect(() => {
    if (!activeProject || messageDirty) return;
    setMessageBody(composeMessage(activeProject.name, clientName, selectedQuestions, includeWhy));
  }, [activeProject, clientName, selectedQuestions, includeWhy, messageDirty]);

  if (loading) {
    return <div className="h-64 rounded-md bg-surface-muted animate-pulse" />;
  }

  if (!activeProject) {
    return (
      <>
        <PageHeader
          title="Client Connect"
          description="Share clarification questions directly with your client via Gmail, Outlook, WhatsApp, or clipboard."
        />
        <EmptyProjectState />
      </>
    );
  }

  const toggleQuestion = (id: string) => {
    setShareError(null);
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectAllPending = () => {
    const pendingIds = activeProject.clarifications
      .filter((c) => c.status !== "Resolved")
      .map((c) => c.id);
    setSelectedIds(pendingIds);
    setMessageDirty(false);
    setShareError(null);
  };

  const regenerateDraft = () => {
    setMessageBody(composeMessage(activeProject.name, clientName, selectedQuestions, includeWhy));
    setMessageDirty(false);
    notify("Message preview refreshed from selected questions.", "info");
  };

  const validateSelection = (): boolean => {
    setShareError(null);
    if (selectedQuestions.length === 0) {
      setShareError("Select at least one clarification question before sharing.");
      return false;
    }
    if (!messageBody.trim()) {
      setShareError("The message body cannot be empty.");
      return false;
    }
    return true;
  };

  const handleOpenGmail = () => {
    if (!validateSelection()) return;
    const trimmedEmail = clientEmail.trim();
    if (trimmedEmail && !isValidEmail(trimmedEmail)) {
      setShareError("Please enter a valid client email address (or leave it blank to pick in Gmail).");
      return;
    }
    const url = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
      trimmedEmail
    )}&su=${encodeURIComponent(subject.trim() || activeProject.name)}&body=${encodeURIComponent(
      messageBody
    )}`;
    window.open(url, "_blank", "noopener,noreferrer");
    notify("Opened Gmail compose for your review. Send manually when ready.", "info");
  };

  const handleOpenOutlook = () => {
    if (!validateSelection()) return;
    const trimmedEmail = clientEmail.trim();
    if (trimmedEmail && !isValidEmail(trimmedEmail)) {
      setShareError("Please enter a valid client email address (or leave it blank to pick in Outlook).");
      return;
    }
    const url = `https://outlook.office.com/mail/deeplink/compose?to=${encodeURIComponent(
      trimmedEmail
    )}&subject=${encodeURIComponent(subject.trim() || activeProject.name)}&body=${encodeURIComponent(
      messageBody
    )}`;
    window.open(url, "_blank", "noopener,noreferrer");
    notify("Opened Outlook compose for your review. Send manually when ready.", "info");
  };

  const handleOpenWhatsApp = () => {
    if (!validateSelection()) return;
    const digits = cleanWhatsAppNumber(whatsappNumber);
    if (whatsappNumber.trim() && (digits.length < 7 || digits.length > 15)) {
      setShareError(
        "Please enter a valid WhatsApp number with country code (7–15 digits), or leave it blank to choose a contact in WhatsApp."
      );
      return;
    }
    const url = digits
      ? `https://wa.me/${digits}?text=${encodeURIComponent(messageBody)}`
      : `https://wa.me/?text=${encodeURIComponent(messageBody)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    notify("Opened WhatsApp with your drafted message. Review and send manually.", "info");
  };

  const handleCopyMessage = async () => {
    if (!validateSelection()) return;
    const fullText = subject.trim() ? `Subject: ${subject.trim()}\n\n${messageBody}` : messageBody;
    try {
      await navigator.clipboard.writeText(fullText);
      setLastCopied(true);
      setTimeout(() => setLastCopied(false), 2500);
      notify("Complete message copied to clipboard.");
    } catch {
      setShareError("Clipboard access was blocked by your browser. Please select and copy the text manually.");
    }
  };

  const handleMarkSelectedSent = async () => {
    if (!validateSelection()) return;
    setMarkingSent(true);
    const now = new Date().toISOString();
    const idSet = new Set(selectedIds);
    const nextClarifications = activeProject.clarifications.map((c) => {
      if (!idSet.has(c.id)) return c;
      if (c.status === "Resolved") return c;
      return {
        ...c,
        status: "Sent" as const,
        sentAt: c.sentAt ?? now,
        history: [
          ...c.history,
          {
            timestamp: now,
            note: "Marked as sent via Client Connect.",
            actor: "User" as const,
          },
        ],
      };
    });

    await updateProject(activeProject.id, {
      clarifications: nextClarifications,
      activity: [
        {
          id: `act-${Date.now()}`,
          projectId: activeProject.id,
          timestamp: now,
          action: "Questions marked sent",
          detail: `Shared ${selectedQuestions.length} clarification question(s) via Client Connect.`,
          category: "clarification" as const,
        },
        ...activeProject.activity,
      ].slice(0, 30),
    });
    setMarkingSent(false);
    notify(`Marked ${selectedQuestions.length} question(s) as Sent.`);
  };

  const pendingTotal = activeProject.clarifications.filter((c) => c.status !== "Resolved").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Client Connect"
        description={`${activeProject.name} — Select clarification questions, edit the drafted message, and open your preferred app to review and send manually.`}
        actions={
          <Link
            href="/clarify"
            className="inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-ink hover:bg-surface-muted"
          >
            Record client responses
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      {/* Top quick-share bar with app labels & colors */}
      <section className="rounded-md border border-border bg-surface p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Send questions directly via
            </h2>
            <p className="text-xs text-ink-secondary mt-0.5">
              Opens your chosen app with {selectedQuestions.length} selected question{selectedQuestions.length === 1 ? "" : "s"} prefilled — you always review and send manually.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={handleOpenGmail}
            className="inline-flex items-center justify-center gap-2 rounded-md border border-[#E5B8B6] bg-[#FDF3F2] px-4 py-2.5 text-[13.5px] font-semibold text-[#B3261E] hover:bg-[#B3261E] hover:text-white transition-colors"
          >
            <Mail className="h-4 w-4" />
            Gmail
            <ExternalLink className="h-3.5 w-3.5 opacity-75" />
          </button>
          <button
            type="button"
            onClick={handleOpenOutlook}
            className="inline-flex items-center justify-center gap-2 rounded-md border border-[#B7D3EE] bg-[#F0F6FC] px-4 py-2.5 text-[13.5px] font-semibold text-[#0F6CBD] hover:bg-[#0F6CBD] hover:text-white transition-colors"
          >
            <Mail className="h-4 w-4" />
            Outlook
            <ExternalLink className="h-3.5 w-3.5 opacity-75" />
          </button>
          <button
            type="button"
            onClick={handleOpenWhatsApp}
            className="inline-flex items-center justify-center gap-2 rounded-md border border-[#B5E0C7] bg-[#F0FAF4] px-4 py-2.5 text-[13.5px] font-semibold text-[#1E7E45] hover:bg-[#1E7E45] hover:text-white transition-colors"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp
            <ExternalLink className="h-3.5 w-3.5 opacity-75" />
          </button>
          <button
            type="button"
            onClick={handleCopyMessage}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-ink px-4 py-2.5 text-[13.5px] font-semibold text-surface hover:opacity-90 transition-opacity"
          >
            {lastCopied ? (
              <>
                <Check className="h-4 w-4" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy Message
              </>
            )}
          </button>
        </div>
        {shareError && (
          <div className="rounded border border-status-critical-border bg-status-critical-bg px-3.5 py-2.5 text-xs font-medium text-status-critical">
            {shareError}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left column: Clarification question picker */}
        <section className="lg:col-span-5 rounded-md border border-border bg-surface overflow-hidden flex flex-col">
          <div className="border-b border-border px-4 py-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-ink">
                Clarification Questions
              </h2>
              <span className="text-xs tabular-nums text-ink-muted">
                {selectedQuestions.length} selected
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-md border border-border bg-canvas p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setFilterMode("pending")}
                  className={`rounded px-2.5 py-1 font-medium transition-colors ${
                    filterMode === "pending"
                      ? "bg-surface text-ink shadow-sm"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  Pending ({pendingTotal})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode("all")}
                  className={`rounded px-2.5 py-1 font-medium transition-colors ${
                    filterMode === "all"
                      ? "bg-surface text-ink shadow-sm"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  All ({activeProject.clarifications.length})
                </button>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={selectAllPending}
                  className="font-medium text-accent hover:underline"
                >
                  Select pending
                </button>
                <span className="text-border-strong">·</span>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="text-ink-muted hover:text-ink"
                >
                  Clear
                </button>
              </div>
            </div>
          </div>

          {sortedQuestions.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-sm font-medium text-ink">No pending clarification questions</p>
              <p className="text-xs text-ink-secondary">
                Add or review questions in the Clarify workspace whenever new uncertainties appear.
              </p>
              <Link
                href="/clarify"
                className="inline-flex items-center gap-1 mt-2 text-xs font-medium text-accent hover:underline"
              >
                Open Clarify workspace <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-border overflow-y-auto max-h-[600px]">
              {sortedQuestions.map((q) => {
                const checked = selectedIds.includes(q.id);
                const linkedReq = activeProject.requirements.find((r) => r.id === q.requirementId);
                return (
                  <li key={q.id}>
                    <button
                      type="button"
                      onClick={() => toggleQuestion(q.id)}
                      className={`w-full text-left px-4 py-3.5 flex items-start gap-3 transition-colors ${
                        checked ? "bg-accent-soft/40 hover:bg-accent-soft/60" : "hover:bg-canvas/70"
                      }`}
                    >
                      {checked ? (
                        <CheckSquare className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                      ) : (
                        <Square className="h-4 w-4 text-ink-muted shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <PriorityBadge priority={q.priority} />
                          <StatusBadge status={q.status} />
                          {linkedReq && (
                            <span className="rounded border border-border bg-canvas px-1.5 py-0.5 font-mono text-[10.5px] text-ink-muted">
                              {linkedReq.code}
                            </span>
                          )}
                        </div>
                        <p className="text-[13px] font-medium text-ink leading-snug">
                          {q.question}
                        </p>
                        {q.whyItMatters && (
                          <p className="text-[11.5px] text-ink-muted leading-snug line-clamp-2">
                            {q.whyItMatters}
                          </p>
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="border-t border-border bg-canvas/60 px-4 py-3 flex items-center justify-between text-xs">
            <label className="inline-flex items-center gap-2 text-ink-secondary cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeWhy}
                onChange={(e) => setIncludeWhy(e.target.checked)}
                className="rounded border-border-strong text-accent focus:ring-accent"
              />
              Include &ldquo;why it matters&rdquo; context
            </label>
          </div>
        </section>

        {/* Right column: Editable message preview and status action */}
        <section className="lg:col-span-7 space-y-5">
          {/* Editable message preview */}
          <div className="rounded-md border border-border bg-surface p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-ink">Message Preview</h2>
                <p className="text-xs text-ink-muted">
                  Review and edit before sharing. BriefReady never sends messages automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={regenerateDraft}
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset draft
              </button>
            </div>

            <div>
              <label htmlFor="cc-subject" className="block text-xs font-medium text-ink-secondary mb-1">
                Email subject line
              </label>
              <input
                id="cc-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-md border border-border-strong bg-canvas text-[13px] text-ink focus:bg-surface"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="cc-body" className="block text-xs font-medium text-ink-secondary">
                  Message body
                </label>
                <span className="text-[11px] text-ink-muted tabular-nums">
                  {messageBody.length} chars{messageDirty ? " · edited" : ""}
                </span>
              </div>
              <textarea
                id="cc-body"
                rows={11}
                value={messageBody}
                onChange={(e) => {
                  setMessageBody(e.target.value);
                  setMessageDirty(true);
                  setShareError(null);
                }}
                className="w-full rounded-md border border-border-strong bg-canvas text-[13.5px] leading-relaxed text-ink focus:bg-surface"
              />
              {messageBody.length > 1800 && (
                <p className="mt-1 text-[11.5px] text-status-warning">
                  Note: Very long messages may be truncated by some email/WhatsApp URL handlers. Using <strong>Copy Message</strong> guarantees the full text is preserved.
                </p>
              )}
            </div>

            <div className="pt-2 border-t border-border flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
              <span>
                After you send the message, track status and log replies in Clarify.
              </span>
              <button
                type="button"
                disabled={markingSent || selectedQuestions.length === 0}
                onClick={handleMarkSelectedSent}
                className="inline-flex items-center gap-1.5 rounded border border-accent-border bg-accent-soft px-3 py-1.5 text-xs font-medium text-accent hover:bg-accent hover:text-surface transition-colors disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {markingSent ? "Updating…" : "Mark selected as Sent"}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
