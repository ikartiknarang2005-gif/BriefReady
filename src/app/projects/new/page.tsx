"use client";

import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Sparkles, FileText, ImagePlus, X, Loader2 } from "lucide-react";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { PageHeader, WorkflowStepper } from "@/components/ui";

const SAMPLE_SNIPPET = {
  name: "Northstar Clinic — Patient Booking Portal",
  domain: "Healthcare / Appointment Booking",
  audience: "Outpatients aged 18–75 booking specialist consultations",
  businessContext: "Private clinic replacing phone-based scheduling with self-service online booking.",
  market: "United Kingdom",
  request: `We want a clean, modern online booking portal so patients can book and reschedule appointments with our 8 specialists without calling reception. It should be super fast on mobile and really easy for our receptionists to block off holiday times.

Patients should get automated reminders and pay deposits using whatever payment methods are popular nowadays. We also need real-time sync with our legacy desktop clinic software (no API docs yet) and maybe a native iOS/Android app with video telehealth later or at launch if it doesn't add much cost.

Hard deadline to launch in 5 weeks ahead of our new clinic branch opening, and budget is lean—ideally around £12k. GDPR compliance matters a lot, though we haven't drafted our privacy notice yet.`,
};

export default function NewProjectPage() {
  const router = useRouter();
  const { createProject, providers, notify } = useWorkspace();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState("");
  const [originalRequest, setOriginalRequest] = useState("");
  const [optionalDomain, setOptionalDomain] = useState("");
  const [optionalAudience, setOptionalAudience] = useState("");
  const [optionalBusinessContext, setOptionalBusinessContext] = useState("");
  const [optionalMarket, setOptionalMarket] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);

  const handleSelectImage = (file: File | null) => {
    setImageError(null);
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/jpg", "image/webp", "image/gif"].includes(file.type.toLowerCase())) {
      setImageError("Unsupported format. Please upload a PNG, JPEG, WebP, or GIF image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setImageError("Image is too large. Maximum size is 5 MB.");
      return;
    }
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const clearImage = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(null);
    setImagePreview(null);
    setImageError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleExtractFromImage = async () => {
    if (!imageFile) return;
    setImageError(null);
    setExtracting(true);
    try {
      const fd = new FormData();
      fd.append("image", imageFile);
      const res = await fetch("/api/extract-image", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || data.error) {
        setImageError(data.error || "Could not extract text from image.");
        return;
      }
      const extracted: string = data.text || "";
      setOriginalRequest((prev) => (prev.trim() ? `${prev.trim()}\n\n${extracted}` : extracted));
      notify("Text extracted from image and added to the request box.");
    } catch {
      setImageError("Network error while extracting text. Please try again.");
    } finally {
      setExtracting(false);
    }
  };

  const loadExample = () => {
    setName(SAMPLE_SNIPPET.name);
    setOptionalDomain(SAMPLE_SNIPPET.domain);
    setOptionalAudience(SAMPLE_SNIPPET.audience);
    setOptionalBusinessContext(SAMPLE_SNIPPET.businessContext);
    setOptionalMarket(SAMPLE_SNIPPET.market);
    setOriginalRequest(SAMPLE_SNIPPET.request);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError("Please enter a project name.");
      return;
    }
    if (originalRequest.trim().length < 15) {
      setError("Please paste the client request (at least 15 characters).");
      return;
    }

    setSubmitting(true);
    const result = await createProject({
      name: name.trim(),
      originalRequest: originalRequest.trim(),
      optionalDomain: optionalDomain.trim() || undefined,
      optionalAudience: optionalAudience.trim() || undefined,
      optionalBusinessContext: optionalBusinessContext.trim() || undefined,
      optionalMarket: optionalMarket.trim() || undefined,
    });
    setSubmitting(false);

    if (result.error) {
      setError(result.error);
      return;
    }
    router.push("/understand");
  };

  return (
    <div>
      <PageHeader
        title="New Project Request"
        description="Paste an informal client email, call transcript, or message exactly as received. BriefReady preserves the verbatim text and extracts requirements, ambiguities, missing information, and contradictions."
        actions={
          <button
            type="button"
            onClick={loadExample}
            className="inline-flex items-center gap-2 rounded-md border border-accent-border bg-accent-soft px-4 py-2.5 text-sm font-semibold text-accent hover:bg-accent hover:text-surface transition-colors shadow-sm"
          >
            <FileText className="h-4 w-4" />
            Load example request
          </button>
        }
      />

      <WorkflowStepper current="paste" />

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3.5 rounded-md border border-border bg-surface p-4">
          {error && (
            <div className="rounded border border-status-critical-border bg-status-critical-bg px-3.5 py-2.5 text-xs font-medium text-status-critical">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="project-name" className="block text-xs font-semibold text-ink mb-1.5">
              Project name <span className="text-status-critical">*</span>
            </label>
            <input
              id="project-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Aurelia Botanicals — D2C Storefront"
              className="w-full rounded-md border border-border bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="client-request" className="block text-xs font-semibold text-ink">
                Original client request <span className="text-status-critical">*</span>
              </label>
              <span className="text-[11px] text-ink-muted tabular-nums">
                {originalRequest.length} characters
              </span>
            </div>
            <textarea
              id="client-request"
              rows={6}
              value={originalRequest}
              onChange={(e) => setOriginalRequest(e.target.value)}
              placeholder="Paste the client's raw email, Slack message, meeting notes, or informal request here..."
              className="w-full rounded-md border border-border-strong bg-canvas px-3.5 py-2.5 text-[14px] leading-relaxed text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface focus:outline-none"
            />
            <p className="mt-1 text-[11.5px] text-ink-muted">
              BriefReady stores this original text verbatim so every extracted requirement stays traceable to its source quotation.
            </p>
          </div>

          {/* Image Upload & AI Text Extraction */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink">Or upload an image (screenshot, whiteboard, document photo)</span>
              <span className="text-[11px] text-ink-muted">PNG, JPEG, WebP, GIF · max 5 MB</span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={(e) => handleSelectImage(e.target.files?.[0] ?? null)}
            />

            {!imageFile ? (
              <div
                role="button"
                tabIndex={0}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleSelectImage(e.dataTransfer.files?.[0] ?? null);
                }}
                className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-md border border-dashed border-border-strong bg-canvas/80 px-4 py-2.5 cursor-pointer hover:border-accent hover:bg-accent-soft/30 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-md border border-border bg-surface text-accent shrink-0">
                    <ImagePlus className="h-5 w-5" />
                  </div>
                  <div className="text-center sm:text-left">
                    <div className="text-[13px] font-medium text-ink">Click to upload an image or drag and drop</div>
                    <div className="text-[11.5px] text-ink-muted">
                      AI will extract visible text and requirements into the box above for review.
                    </div>
                  </div>
                </div>
                <span className="rounded-md border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-ink shrink-0">
                  Choose image
                </span>
              </div>
            ) : (
              <div className="rounded-md border border-border-strong bg-canvas p-3.5 flex flex-col sm:flex-row sm:items-center gap-3.5">
                {imagePreview && (
                  <img
                    src={imagePreview}
                    alt="Uploaded client request preview"
                    className="h-16 w-20 rounded border border-border object-cover bg-surface shrink-0"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-medium text-ink truncate">{imageFile.name}</div>
                  <div className="text-[11.5px] text-ink-muted">
                    {(imageFile.size / 1024).toFixed(0)} KB · Ready to extract text
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={extracting}
                    onClick={handleExtractFromImage}
                    className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3.5 py-2 text-xs font-semibold text-surface hover:bg-accent-hover disabled:opacity-60"
                  >
                    {extracting ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Extracting…
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3.5 w-3.5" />
                        Extract text
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={clearImage}
                    aria-label="Remove uploaded image"
                    className="rounded-md border border-border bg-surface p-2 text-ink-muted hover:text-status-critical hover:border-status-critical-border"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {imageError && (
              <div className="rounded border border-status-critical-border bg-status-critical-bg px-3 py-2 text-xs text-status-critical">
                {imageError}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <span className="text-xs text-ink-secondary">
              Engine:{" "}
              <strong className="font-medium text-ink">
                {providers?.aiConfigured ? `Live (${providers.aiProvider})` : "Deterministic local pipeline (Demo mode)"}
              </strong>
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-ink px-5 py-2.5 text-xs font-semibold text-surface hover:opacity-90 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Sparkles className="h-3.5 w-3.5 animate-pulse" />
                  Analysing request…
                </>
              ) : (
                <>
                  Analyse request
                  <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        </div>

        {/* Optional context rail */}
        <aside className="rounded-md border border-border bg-surface p-5 space-y-4 h-fit">
          <div>
            <h2 className="text-sm font-semibold text-ink">Optional Context</h2>
            <p className="mt-0.5 text-xs text-ink-muted leading-relaxed">
              Provide anything already known. Leave blank if the client has not shared it yet.
            </p>
          </div>

          <div>
            <label htmlFor="opt-domain" className="block text-xs font-medium text-ink-secondary mb-1">
              Project domain
            </label>
            <input
              id="opt-domain"
              type="text"
              value={optionalDomain}
              onChange={(e) => setOptionalDomain(e.target.value)}
              placeholder="e.g., E-commerce, B2B SaaS, Healthcare"
              className="w-full rounded-md border border-border bg-canvas px-3 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="opt-audience" className="block text-xs font-medium text-ink-secondary mb-1">
              Target audience
            </label>
            <input
              id="opt-audience"
              type="text"
              value={optionalAudience}
              onChange={(e) => setOptionalAudience(e.target.value)}
              placeholder="Who will use this product?"
              className="w-full rounded-md border border-border bg-canvas px-3 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="opt-business" className="block text-xs font-medium text-ink-secondary mb-1">
              Business context
            </label>
            <textarea
              id="opt-business"
              rows={3}
              value={optionalBusinessContext}
              onChange={(e) => setOptionalBusinessContext(e.target.value)}
              placeholder="Why is this project happening now?"
              className="w-full rounded-md border border-border bg-canvas px-3 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="opt-market" className="block text-xs font-medium text-ink-secondary mb-1">
              Geographical market
            </label>
            <input
              id="opt-market"
              type="text"
              value={optionalMarket}
              onChange={(e) => setOptionalMarket(e.target.value)}
              placeholder="e.g., UK & EU, North America"
              className="w-full rounded-md border border-border bg-canvas px-3 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface focus:outline-none"
            />
          </div>
        </aside>
      </form>
    </div>
  );
}
