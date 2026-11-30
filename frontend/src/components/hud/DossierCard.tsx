import React, { useState } from "react";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  EyeOff,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import {
  IS_CONTRACT_CONFIGURED,
  PRISMFLOW_CONTRACT_ADDRESS,
  PRISMFLOW_NETWORK,
  SPECTRUM_DIMENSIONS,
  formatShortAddress,
  type BountyRecord,
  type SpectrumDimensionMeta,
} from "../../config/prismflow";
import type { Locale, Messages } from "../../i18n/messages";
import type { TxFeedbackState } from "../../hooks/usePrismFlowChain";

interface DossierCardProps {
  bounty: BountyRecord | null;
  loading: boolean;
  locale: Locale;
  t: Messages;
  isConnected: boolean;
  isShowcaseMode: boolean;
  isAuditing: boolean;
  auditStage: number;
  selectedDimKey: SpectrumDimensionMeta["key"] | null;
  txFeedback: TxFeedbackState;
  onSelectDimension: (key: SpectrumDimensionMeta["key"] | null) => void;
  onTriggerAudit: (bountyId: string) => void;
  onOpenWallet: () => void;
  onEnterGalleryMode: () => void;
  onResetTx: () => void;
  onGlassMove: (e: React.PointerEvent<HTMLElement>) => void;
}

function getHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export const DossierCard: React.FC<DossierCardProps> = ({
  bounty,
  loading,
  locale,
  t,
  isConnected,
  isShowcaseMode,
  isAuditing,
  auditStage,
  selectedDimKey,
  txFeedback,
  onSelectDimension,
  onTriggerAudit,
  onOpenWallet,
  onEnterGalleryMode,
  onResetTx,
  onGlassMove,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [showFingerprint, setShowFingerprint] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [sealTilt, setSealTilt] = useState({ rx: 0, ry: 0, sheenX: 50 });

  const copyValue = async (key: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      // Ignore clipboard fallback
    }
  };

  if (!bounty) {
    return (
      <aside
        onPointerMove={onGlassMove}
        className="prism-glass prism-dossier fixed right-6 top-1/2 z-20 w-[372px] -translate-y-1/2 rounded-[28px] p-6"
      >
        <div className="flex items-center gap-3 text-stone-700">
          <Loader2 className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          <span className="text-sm font-medium">
            {loading ? t.networkSyncing : "No milestones match current filter."}
          </span>
        </div>
      </aside>
    );
  }

  const isThisBountyTx =
    txFeedback.targetBountyId === bounty.bounty_id && txFeedback.phase !== "IDLE";

  const sealClass =
    bounty.status === "RELEASED"
      ? "wax-seal-gold text-amber-950"
      : bounty.status === "REJECTED"
        ? "wax-seal-crimson text-rose-50"
        : "wax-seal-pearl text-stone-800";

  const txPhaseLabel =
    txFeedback.phase === "SWITCHING_NETWORK"
      ? t.txSwitching
      : txFeedback.phase === "AWAITING_SIGNATURE"
        ? t.txSignPrompt
        : txFeedback.phase === "SUBMITTED"
          ? t.txSubmitted
          : txFeedback.phase === "FETCHING_CODE"
            ? t.txFetchingCode
            : txFeedback.phase === "SPECTRUM_AUDIT"
              ? t.txSpectrumAudit
              : txFeedback.phase === "FINALIZED"
                ? t.txFinalized
                : txFeedback.error || t.txFailed;

  const canAuditDirectly = isConnected || isShowcaseMode;

  return (
    <aside
      onPointerMove={onGlassMove}
      className="prism-glass prism-dossier fixed right-6 top-1/2 z-20 flex max-h-[78vh] w-[382px] max-w-[calc(100vw-2.5rem)] -translate-y-1/2 flex-col rounded-[30px] p-5 transition-all duration-300"
    >
      {/* Top Dossier Header */}
      <div className="flex items-start justify-between gap-2 border-b border-stone-400/25 pb-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10.5px] font-bold tracking-[0.14em] text-stone-600">
              {t.dossierHeader}
            </span>
            <span className="rounded-full border border-white/80 bg-white/70 px-2 py-0.5 font-mono text-[9.5px] font-bold text-stone-800">
              {bounty.bounty_id}
            </span>
          </div>
          <p className="mt-1 truncate font-mono text-[11px] text-stone-600">
            {bounty.repo_label}
          </p>
        </div>

        <button
          type="button"
          onClick={onEnterGalleryMode}
          title={t.galleryMode}
          className="shrink-0 rounded-full p-1.5 text-stone-600 transition hover:bg-white/75 hover:text-stone-900"
        >
          <EyeOff className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="thin-scroll mt-3.5 flex-1 space-y-3.5 overflow-y-auto pr-1">
        {/* Title + Interactive 3D Liquid Gold Embossed Wax Seal */}
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-[15.5px] font-bold leading-snug text-stone-900">
              {bounty.title}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-amber-500/35 bg-amber-100/75 px-2.5 py-0.5 font-mono text-[10.5px] font-bold text-amber-950">
                {t.escrowAmount} · {bounty.amount_label}
              </span>
              <span className="font-mono text-[10px] text-stone-600">
                {t.recipientLabel}: {formatShortAddress(bounty.recipient)}
              </span>
            </div>
          </div>

          {/* 3D Tilting Liquid Gold / Crimson / Pearl Wax Seal */}
          <button
            type="button"
            onClick={() => setShowFingerprint((v) => !v)}
            onPointerMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const px = (e.clientX - rect.left) / rect.width;
              const py = (e.clientY - rect.top) / rect.height;
              setSealTilt({
                rx: (0.5 - py) * 26,
                ry: (px - 0.5) * 26,
                sheenX: px * 100,
              });
            }}
            onPointerLeave={() => setSealTilt({ rx: 0, ry: 0, sheenX: 50 })}
            style={{ perspective: "420px" }}
            title={t.sealFingerprintTitle}
            className="group relative shrink-0 focus:outline-none"
          >
            <div
              style={{
                transform: `rotateX(${sealTilt.rx}deg) rotateY(${sealTilt.ry}deg)`,
              }}
              className={`relative flex h-[88px] w-[88px] flex-col items-center justify-center overflow-hidden rounded-full p-1.5 transition-transform duration-150 ${sealClass}`}
            >
              {/* Sweeping metallic specular sheen */}
              <div
                className="gold-sheen pointer-events-none absolute inset-0 opacity-75 transition-opacity group-hover:opacity-100"
                style={{
                  transform: `translateX(${(sealTilt.sheenX - 50) * 0.5}%)`,
                }}
              />
              {/* Embossed inner wax stamp rim */}
              <div className="relative z-10 flex h-full w-full flex-col items-center justify-center rounded-full border border-white/45 shadow-inner">
                {isAuditing ? (
                  <Loader2 className="h-5 w-5 animate-spin opacity-90" />
                ) : (
                  <>
                    <span className="font-serif text-[12px] font-bold tracking-[0.12em] uppercase">
                      {t.sealLabels[bounty.status] ?? bounty.status}
                    </span>
                    {bounty.verifications > 0 && (
                      <span className="mt-0.5 font-mono text-[10px] font-bold opacity-85">
                        {bounty.overall_score}/100
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>
          </button>
        </div>

        {/* Wax Seal Fingerprint Popover */}
        {showFingerprint && (
          <div className="rounded-2xl border border-white/85 bg-white/75 p-3 text-[11px] shadow-sm backdrop-blur-md">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-bold text-stone-900">
                {t.sealFingerprintTitle}
              </span>
              <button
                type="button"
                onClick={() => setShowFingerprint(false)}
                className="text-stone-500 hover:text-stone-900"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-1.5 font-mono text-[10.5px] text-stone-700">
              <div className="flex items-center justify-between">
                <span className="text-stone-500">{t.contractLabel}</span>
                <button
                  type="button"
                  onClick={() =>
                    void copyValue("contract", PRISMFLOW_CONTRACT_ADDRESS)
                  }
                  className="inline-flex items-center gap-1 font-semibold text-amber-900 hover:underline"
                >
                  {copiedKey === "contract"
                    ? t.copyDone
                    : IS_CONTRACT_CONFIGURED
                      ? formatShortAddress(PRISMFLOW_CONTRACT_ADDRESS)
                      : "Pending Deploy"}
                  <Copy className="h-3 w-3" />
                </button>
              </div>
              {bounty.evidence_sha256 && <div>
                <span className="text-stone-500">Evidence SHA-256</span>
                <code className="block break-all">{bounty.evidence_sha256}</code>
              </div>}
              {bounty.reference_sha256 && <div>
                <span className="text-stone-500">Reference SHA-256</span>
                <code className="block break-all">{bounty.reference_sha256}</code>
              </div>}
              <div className="flex items-center justify-between">
                <span className="text-stone-500">{t.chainLabel}</span>
                <span>StudioNet ({PRISMFLOW_NETWORK.chainId})</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-stone-500">{t.sponsorLabel}</span>
                <span>{formatShortAddress(bounty.sponsor)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-stone-500">{t.verifierLabel}</span>
                <span>
                  {bounty.last_verifier
                    ? formatShortAddress(bounty.last_verifier)
                    : "—"}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Anti-Prompt-Injection Security Status Banner */}
        {bounty.injection_detected ? (
          <div className="rounded-2xl border border-rose-400/60 bg-rose-50/85 p-3 text-rose-900 shadow-sm">
            <div className="flex items-center gap-2 text-[11px] font-bold tracking-wide">
              <ShieldAlert className="h-4 w-4 shrink-0 text-rose-600" />
              <span>{t.injectionAlertTitle}</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-rose-800">
              {t.injectionAlertDesc}
            </p>
          </div>
        ) : bounty.verifications > 0 ? (
          <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-50/65 px-3 py-1.5 text-[10.5px] font-bold text-emerald-900">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              {t.injectionSafeBadge}
            </span>
            <span className="font-mono text-[10px] text-emerald-700">
              {t.statusLabels[bounty.status]}
            </span>
          </div>
        ) : null}

        {/* Acceptance Criteria */}
        <p className="text-[11.5px] leading-relaxed text-stone-700">
          {bounty.spec_summary}
        </p>

        {/* 5-Band Interactive Semantic Spectrum Bars */}
        <div className="space-y-2 border-t border-stone-400/25 pt-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold tracking-wider text-stone-600">
              {t.spectrumTitle}
            </span>
            <span className="font-mono text-[10.5px] font-bold text-stone-800">
              {t.overallScore}:{" "}
              {bounty.verifications > 0 ? `${bounty.overall_score}%` : "—"}
            </span>
          </div>

          <div className="space-y-1.5">
            {SPECTRUM_DIMENSIONS.map((dim, idx) => {
              const score = bounty[dim.key] ?? 0;
              const isSelected = selectedDimKey === dim.key;
              const isActiveAudit = isAuditing && idx < Math.max(1, auditStage);
              const label = locale === "zh" ? dim.labelZh : dim.labelEn;

              return (
                <button
                  key={dim.key}
                  type="button"
                  onClick={() =>
                    onSelectDimension(isSelected ? null : dim.key)
                  }
                  className={`w-full rounded-xl border px-2.5 py-1.5 text-left transition ${
                    isSelected
                      ? "border-amber-500/60 bg-white/85 shadow-sm"
                      : "border-white/70 bg-white/45 hover:bg-white/75"
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="flex items-center gap-1.5 font-semibold text-stone-800">
                      <span
                        className="h-2.5 w-2.5 rounded-full shadow-sm"
                        style={{ backgroundColor: dim.hex }}
                      />
                      <span className="font-mono text-[10px] text-stone-500">
                        {dim.code}
                      </span>
                      <span>{label}</span>
                    </span>
                    <span className="font-mono text-[10.5px] font-bold text-stone-700">
                      {isActiveAudit ? "…" : bounty.verifications === 0 ? "—" :
                        dim.key === "dim_consensus" ? (isShowcaseMode
                          ? (locale === "zh" ? "演示" : "Illustrative")
                          : (locale === "zh" ? "已确认" : "Finalized")) : score}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-stone-300/45">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isActiveAudit ? "animate-pulse" : ""
                      }`}
                      style={{
                        width: `${isActiveAudit ? 68 : score}%`,
                        backgroundColor: dim.hex,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {bounty.reference_excerpt && (
          <div className="border-t border-stone-400/25 pt-2 text-[11px] text-stone-700">
            {t.referenceLabel} · L{bounty.reference_line}
            <blockquote className="break-words">{bounty.reference_excerpt}</blockquote>
          </div>
        )}
        {/* Live Deliverable Source Link */}
        <div className="space-y-1.5 border-t border-stone-400/25 pt-3">
          <span className="font-mono text-[10px] font-bold tracking-wider text-stone-600">
            {t.deliverableLabel}
          </span>
          <a
            href={bounty.deliverable_url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between gap-2 rounded-xl border border-white/80 bg-white/55 px-2.5 py-2 text-[11px] transition hover:bg-white/85"
          >
            <div className="flex min-w-0 items-center gap-2">
              <Check
                className={`h-3.5 w-3.5 shrink-0 ${
                  bounty.deliverable_status === "REACHABLE"
                    ? "text-emerald-600"
                    : "text-amber-600"
                }`}
              />
              <span className="truncate font-mono font-medium text-stone-800">
                {getHostname(bounty.deliverable_url)}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <span className="font-mono text-[9.5px] font-bold text-stone-600">
                {t.sourceStates[bounty.deliverable_status] ??
                  bounty.deliverable_status}
              </span>
              <ExternalLink className="h-3 w-3 text-stone-500" />
            </div>
          </a>
        </div>

        {/* Collapsible AI Verdict & Source Quote */}
        <div>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="flex w-full items-center justify-between rounded-xl px-1 py-1 text-[11.5px] font-semibold text-amber-900 transition hover:text-stone-950"
          >
            <span>{expanded ? t.collapseProof : t.expandProof}</span>
            {expanded ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>

          {expanded && (
            <div className="mt-1.5 space-y-2 rounded-2xl border border-white/80 bg-white/60 p-3 text-[11.5px] leading-relaxed text-stone-800">
              <div>
                <div className="font-mono text-[9.5px] font-bold tracking-wider text-stone-500">
                  {t.verdictSummary}
                </div>
                <p className="mt-0.5">{bounty.summary}</p>
              </div>
              {bounty.evidence_excerpt && (
                <div className="border-t border-stone-300/50 pt-2">
                  <div className="font-mono text-[9.5px] font-bold tracking-wider text-stone-500">
                    {t.evidenceExcerpt}{bounty.evidence_line ? ` · L${bounty.evidence_line}` : ""}
                  </div>
                  <p className="mt-0.5 font-mono text-[10.5px] italic text-stone-700">
                    “{bounty.evidence_excerpt}”
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Live Tx Feedback Banner */}
        {isThisBountyTx && (
          <div
            className={`rounded-2xl border p-2.5 text-[11px] ${
              txFeedback.phase === "FAILED"
                ? "border-rose-300/80 bg-rose-50/85 text-rose-800"
                : txFeedback.phase === "FINALIZED"
                  ? "border-emerald-300/80 bg-emerald-50/85 text-emerald-900"
                  : "border-amber-300/80 bg-white/75 text-stone-800"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2">
                {txFeedback.phase === "FAILED" ? (
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                ) : txFeedback.phase === "FINALIZED" ? (
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                ) : (
                  <Loader2 className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-spin text-amber-600" />
                )}
                <span className="leading-snug">{txPhaseLabel}</span>
              </div>
              {(txFeedback.phase === "FAILED" ||
                txFeedback.phase === "FINALIZED") && (
                <button
                  type="button"
                  onClick={onResetTx}
                  className="text-stone-500 hover:text-stone-900"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            {txFeedback.txHash && (
              <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] opacity-85">
                <span>
                  {t.txHashLabel}: {formatShortAddress(txFeedback.txHash)}
                </span>
                <button
                  type="button"
                  onClick={() => void copyValue("tx", txFeedback.txHash!)}
                  className="inline-flex items-center gap-1 hover:underline"
                >
                  {copiedKey === "tx" ? t.copyDone : "Copy"}
                  <Copy className="h-2.5 w-2.5" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Primary Action CTA */}
      <div className="mt-3.5 border-t border-stone-400/25 pt-3">
        {!isShowcaseMode && bounty.verifications > 0 ? (
          <p className="text-center text-xs text-stone-600">
            {t.txFinalized}
          </p>
        ) : canAuditDirectly ? (
          <button
            type="button"
            disabled={isAuditing}
            onClick={() => onTriggerAudit(bounty.bounty_id)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-300/60 bg-gradient-to-r from-stone-900 via-stone-800 to-amber-950 px-4 py-2.5 text-[12.5px] font-semibold text-amber-50 shadow-[0_12px_26px_rgba(44,32,16,0.28)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-65"
          >
            {isAuditing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
                <span>{t.auditingBtn}</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 text-amber-300" />
                <span>
                  {isShowcaseMode
                    ? t.simulateAuditBtn
                    : bounty.verifications > 0
                      ? t.reAuditBtn
                      : t.triggerAuditBtn}
                </span>
              </>
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenWallet}
            className="prism-glass-pill flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-[12.5px] font-bold text-stone-900 transition hover:bg-white/95"
          >
            <span>{t.connectToAudit}</span>
          </button>
        )}
      </div>
    </aside>
  );
};
