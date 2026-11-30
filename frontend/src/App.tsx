import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Diamond,
  Eye,
  EyeOff,
  Languages,
  Minus,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  Wallet,
} from "lucide-react";
import {
  formatShortAddress,
  IS_CONTRACT_CONFIGURED,
  type BountyStatus,
  type SpectrumDimensionMeta,
} from "./config/prismflow";
import { MESSAGES, type Locale } from "./i18n/messages";
import { glassHarpAudio } from "./utils/glassHarpAudio";
import {
  PrismCanvas,
  type HoveredBeamInfo,
  type PrismCommand,
  type PrismDemoState,
  type PrismPulseSignal,
} from "./components/prism/PrismCanvas";
import { DossierCard } from "./components/hud/DossierCard";
import { DemoFlowBar } from "./components/hud/DemoFlowBar";
import { CreateBountyModal, WalletModal } from "./components/hud/Modals";
import { useMultiWallet } from "./hooks/useMultiWallet";
import {
  usePrismFlowChain,
  type CreateBountyPayload,
} from "./hooks/usePrismFlowChain";

type FilterValue = "ALL" | BountyStatus;

export function App() {
  const [locale, setLocale] = useState<Locale>("en");
  const [filter, setFilter] = useState<FilterValue>("ALL");
  const [selectedBountyId, setSelectedBountyId] = useState<string | null>(null);
  const [selectedDimKey, setSelectedDimKey] = useState<
    SpectrumDimensionMeta["key"] | null
  >(null);
  const [hoveredBeam, setHoveredBeam] = useState<HoveredBeamInfo | null>(null);

  const [galleryMode, setGalleryMode] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [audioEnabled, setAudioEnabled] = useState(false);

  // Interactive 4-Step Optical Audit Demo Flow
  const [demoOpen, setDemoOpen] = useState(false);
  const [demoStep, setDemoStep] = useState(0);
  const [demoPlaying, setDemoPlaying] = useState(true);
  const [demoPulse, setDemoPulse] = useState<PrismPulseSignal | null>(null);

  const [prismCommand, setPrismCommand] = useState<PrismCommand | null>(null);
  const cmdSeqRef = useRef(1);
  const demoPulseSeqRef = useRef(1000);

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [walletModalOpen, setWalletModalOpen] = useState(false);

  const t = MESSAGES[locale];

  const wallet = useMultiWallet();
  const chain = usePrismFlowChain({
    account: wallet.account,
    provider: wallet.provider,
    session: wallet.session,
    ensureStudioNet: wallet.ensureStudioNet,
  });

  const issuePrismCommand = useCallback((type: PrismCommand["type"]) => {
    cmdSeqRef.current += 1;
    setPrismCommand({ type, seq: cmdSeqRef.current });
  }, []);

  useEffect(() => {
    if (!demoOpen || !demoPlaying) return;
    const timer = window.setInterval(() => {
      setDemoStep((prev) => (prev + 1) % 4);
    }, 4600);
    return () => window.clearInterval(timer);
  }, [demoOpen, demoPlaying]);

  useEffect(() => {
    if (!demoOpen) return;
    if (demoStep === 1) {
      glassHarpAudio.playAuditStep(2);
    } else if (demoStep === 2) {
      demoPulseSeqRef.current += 1;
      setDemoPulse({ status: "REJECTED", seq: demoPulseSeqRef.current });
    } else if (demoStep === 3) {
      demoPulseSeqRef.current += 1;
      setDemoPulse({ status: "RELEASED", seq: demoPulseSeqRef.current });
    }
  }, [demoOpen, demoStep]);

  const demoState: PrismDemoState | null = useMemo(() => {
    if (!demoOpen) return null;
    return { active: true, step: demoStep };
  }, [demoOpen, demoStep]);

  const filteredBounties = useMemo(() => {
    if (filter === "ALL") return chain.bounties;
    return chain.bounties.filter((b) => b.status === filter);
  }, [chain.bounties, filter]);

  useEffect(() => {
    if (filteredBounties.length === 0) {
      setSelectedBountyId(null);
      return;
    }
    const stillVisible = filteredBounties.some(
      (b) => b.bounty_id === selectedBountyId
    );
    if (!stillVisible) {
      setSelectedBountyId(filteredBounties[0].bounty_id);
    }
  }, [filteredBounties, selectedBountyId]);

  const selectedBounty = useMemo(
    () =>
      filteredBounties.find((b) => b.bounty_id === selectedBountyId) ??
      filteredBounties[0] ??
      null,
    [filteredBounties, selectedBountyId]
  );

  const stepMilestone = useCallback(
    (delta: number) => {
      if (filteredBounties.length === 0) return;
      const idx = filteredBounties.findIndex(
        (b) => b.bounty_id === selectedBountyId
      );
      const base = idx === -1 ? 0 : idx;
      const nextIdx =
        (base + delta + filteredBounties.length) % filteredBounties.length;
      glassHarpAudio.playBeamSelect(nextIdx % 5);
      setDemoOpen(false);
      setSelectedDimKey(null);
      setSelectedBountyId(filteredBounties[nextIdx].bounty_id);
      if (galleryMode) setGalleryMode(false);
    },
    [filteredBounties, selectedBountyId, galleryMode]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (createModalOpen || walletModalOpen) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowRight") stepMilestone(1);
      if (e.key === "ArrowLeft") stepMilestone(-1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stepMilestone, createModalOpen, walletModalOpen]);

  const handleGlassMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
  }, []);

  const toggleSound = () => {
    const next = !audioEnabled;
    setAudioEnabled(next);
    glassHarpAudio.setEnabled(next);
  };

  const toggleDemo = () => {
    if (demoOpen) {
      setDemoOpen(false);
    } else {
      setDemoStep(0);
      setDemoPlaying(true);
      setDemoOpen(true);
      glassHarpAudio.playOpticalPulse();
    }
  };

  const handleCreateBounty = async (payload: CreateBountyPayload) => {
    const createdId = await chain.createBounty(payload);
    if (createdId) {
      setCreateModalOpen(false);
      setFilter("ALL");
      setSelectedBountyId(createdId);
      setGalleryMode(false);
    }
  };

  const filterItems: Array<{ value: FilterValue; label: string; count: number }> = [
    { value: "ALL", label: t.filterAll, count: chain.stats.total_bounties },
    { value: "ESCROWED", label: t.filterEscrowed, count: chain.stats.escrowed },
    { value: "RELEASED", label: t.filterReleased, count: chain.stats.released },
    { value: "REJECTED", label: t.filterRejected, count: chain.stats.rejected },
    {
      value: "REVISION_NEEDED",
      label: t.filterRevision,
      count: chain.stats.revision_needed,
    },
  ];

  const activePulseSignal = demoOpen ? demoPulse : chain.pulseSignal;

  return (
    <div className="relative h-screen w-screen overflow-hidden">
      {/* L0 Architectural Warm Ivory Gallery Wall Lighting */}
      <div className="prism-gallery-wall pointer-events-none fixed inset-0 z-0" />

      {/* L1 + L2 Living 60fps 3D Cut Crystal Prism, 5-Band Spectral Dispersion & Gold Flow */}
      <PrismCanvas
        bounty={selectedBounty}
        auditing={
          Boolean(selectedBounty) &&
          chain.auditingBountyId === selectedBounty?.bounty_id
        }
        auditStage={demoOpen && demoStep === 1 ? 5 : chain.auditStage}
        selectedDimKey={selectedDimKey}
        galleryMode={galleryMode}
        autoRotate={autoRotate}
        demoState={demoState}
        command={prismCommand}
        pulseSignal={activePulseSignal}
        onSelectDimension={setSelectedDimKey}
        onHoverBeam={setHoveredBeam}
      />

      {/* L3 Full-Width Ultra-Thin Museum Floating Top Bar */}
      <header
        onPointerMove={handleGlassMove}
        className="prism-glass prism-topbar fixed inset-x-5 top-4 z-30 flex h-[54px] items-center justify-between rounded-full px-5"
      >
        {/* Left: Wordmark + Live StudioNet / Preview Pill */}
        <div className="flex items-center gap-3.5">
          <div className="flex items-center gap-2.5">
            <Diamond className="h-4 w-4 text-stone-800" strokeWidth={1.8} />
            <span className="text-[16.5px] font-bold tracking-[0.22em] text-stone-900">
              PRISMFLOW
            </span>
            <span className="hidden font-mono text-[10px] font-semibold tracking-[0.14em] text-stone-600 xl:inline">
              {t.brandSub}
            </span>
          </div>

          <div className="hidden items-center gap-2 rounded-full border border-white/80 bg-white/55 px-3 py-1 sm:flex">
            <span
              className={`h-2 w-2 rounded-full ${
                chain.rpcStatus === "live"
                  ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]"
                  : chain.rpcStatus === "showcase"
                    ? "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.75)]"
                    : chain.rpcStatus === "syncing"
                      ? "animate-pulse bg-sky-500"
                      : "bg-rose-500"
              }`}
            />
            <span className="font-mono text-[10px] font-bold tracking-wider text-stone-700">
              {chain.rpcStatus === "live"
                ? t.networkLive
                : chain.rpcStatus === "showcase"
                  ? t.networkShowcase
                  : chain.rpcStatus === "syncing"
                    ? t.networkSyncing
                    : t.networkOffline}
            </span>
            {chain.hasPending && chain.txFeedback.phase !== "SUBMITTED" && (
              <button type="button" className="text-[10px] underline"
                onClick={() => void chain.resumePending()}>
                {locale === "zh" ? "重查原交易" : "Recheck original transaction"}
              </button>
            )}
            {chain.rpcStatus !== "showcase" && (
              <button
                type="button"
                onClick={() => void chain.refreshBounties().catch(() => {})}
                title="Refresh On-Chain State"
                className="text-stone-500 transition hover:text-stone-900"
              >
                <RefreshCw
                  className={`h-3 w-3 ${
                    chain.rpcStatus === "syncing" ? "animate-spin" : ""
                  }`}
                />
              </button>
            )}
          </div>
        </div>

        {/* Right: Demo Flow, EN/中文, Glass Harp Audio, Gallery View, New Milestone, Multi-Wallet */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleDemo}
            className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[11px] font-bold tracking-wide transition ${
              demoOpen
                ? "bg-stone-900 text-amber-200 shadow-md"
                : "prism-glass-pill text-stone-900 hover:bg-white/95"
            }`}
          >
            <Play className="h-3 w-3 fill-current" />
            <span>{t.demoBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => setLocale((l) => (l === "en" ? "zh" : "en"))}
            className="prism-glass-pill inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold text-stone-800 transition hover:bg-white/95"
            title="Switch Language"
          >
            <Languages className="h-3.5 w-3.5 text-amber-800" />
            <span>{locale === "en" ? "EN / 中文" : "中文 / EN"}</span>
          </button>

          <button
            type="button"
            onClick={toggleSound}
            title={audioEnabled ? t.soundOn : t.soundOff}
            className={`prism-glass-pill inline-flex h-8 w-8 items-center justify-center rounded-full transition ${
              audioEnabled
                ? "text-amber-800 ring-1 ring-amber-500/70"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            {audioEnabled ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setGalleryMode((v) => !v)}
            title={galleryMode ? t.exitGalleryMode : t.galleryMode}
            className={`prism-glass-pill inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold transition ${
              galleryMode
                ? "text-amber-900 ring-1 ring-amber-500/70"
                : "text-stone-800 hover:bg-white/95"
            }`}
          >
            {galleryMode ? (
              <Eye className="h-3.5 w-3.5" />
            ) : (
              <EyeOff className="h-3.5 w-3.5" />
            )}
            <span className="hidden md:inline">{galleryMode ? t.exitGalleryMode : t.galleryMode}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              chain.resetTxFeedback();
              setCreateModalOpen(true);
            }}
            className="prism-glass-pill inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[11px] font-bold tracking-wide text-stone-900 transition hover:bg-white/95"
          >
            <Plus className="h-3.5 w-3.5 text-amber-800" />
            <span>{t.createBounty}</span>
          </button>

          <button
            type="button"
            onClick={() => setWalletModalOpen(true)}
            className={`prism-glass-pill inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[11px] font-semibold transition hover:bg-white/95 ${
              wallet.isConnected && !wallet.isCorrectNetwork
                ? "text-amber-900 ring-1 ring-amber-500"
                : "text-stone-900"
            }`}
          >
            <Wallet className="h-3.5 w-3.5 text-stone-600" />
            <span className="font-mono">
              {wallet.account
                ? formatShortAddress(wallet.account)
                : t.connectWallet}
            </span>
          </button>
        </div>
      </header>

      {/* 4-Step Interactive Optical Audit Walkthrough Card */}
      <DemoFlowBar
        open={demoOpen}
        step={demoStep}
        playing={demoPlaying}
        t={t}
        onSelectStep={(idx) => {
          setDemoPlaying(false);
          setDemoStep(idx);
        }}
        onTogglePlay={() => setDemoPlaying((p) => !p)}
        onClose={() => setDemoOpen(false)}
        onGlassMove={handleGlassMove}
      />

      {/* Live Hover Tooltip when pointer brushes any of the 5 rainbow spectral beams */}
      {hoveredBeam && (
        <div
          style={{
            left: `${Math.min(window.innerWidth - 260, Math.max(16, hoveredBeam.x + 18))}px`,
            top: `${Math.max(76, hoveredBeam.y - 74)}px`,
          }}
          className="pointer-events-none fixed z-30 w-[240px] rounded-2xl border border-white/85 bg-[#fffcf7]/92 p-3 shadow-lg backdrop-blur-xl"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold text-stone-800">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: hoveredBeam.dimension.hex }}
              />
              {hoveredBeam.dimension.code} ·{" "}
              {locale === "zh"
                ? hoveredBeam.dimension.labelZh
                : hoveredBeam.dimension.labelEn}
            </span>
            <span className="font-mono text-[11px] font-bold text-stone-900">
              {demoOpen || chain.isShowcaseMode ? (locale === "zh" ? "演示" : "Illustrative") : hoveredBeam.dimension.key === "dim_consensus"
                ? (hoveredBeam.score > 0 ? (locale === "zh" ? "已确认" : "Finalized") : "—")
                : (selectedBounty?.verifications ? `${hoveredBeam.score}/100` : "—")}
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-snug text-stone-600">
            {locale === "zh"
              ? hoveredBeam.dimension.descZh
              : hoveredBeam.dimension.descEn}
          </p>
        </div>
      )}

      {/* Bottom-Left Floating Milestone Cycle & Filter Capsule */}
      <div
        onPointerMove={handleGlassMove}
        className="prism-glass prism-filters fixed bottom-5 left-5 z-20 flex flex-wrap items-center gap-2 rounded-full px-3 py-2"
      >
        <div className="flex items-center gap-1 border-r border-stone-400/30 pr-2">
          <button
            type="button"
            onClick={() => stepMilestone(-1)}
            disabled={filteredBounties.length <= 1}
            title={t.cycleHint}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/75 text-stone-800 transition hover:bg-white disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => stepMilestone(1)}
            disabled={filteredBounties.length <= 1}
            title={t.cycleHint}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/75 text-stone-800 transition hover:bg-white disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-1">
          {filterItems.map((item) => {
            const active = filter === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => setFilter(item.value)}
                className={`rounded-full px-2.5 py-1 text-[10.5px] font-bold tracking-wide transition ${
                  active
                    ? "bg-stone-900 text-amber-50 shadow-sm"
                    : "text-stone-700 hover:bg-white/80 hover:text-stone-950"
                }`}
              >
                {item.label}
                <span className="ml-1 font-mono opacity-75">{item.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom-Right Optical Prism Controls Capsule */}
      <div
        onPointerMove={handleGlassMove}
        className="prism-glass fixed bottom-5 right-6 z-20 hidden items-center gap-1.5 rounded-full px-3 py-1.5 lg:flex"
      >
        <span className="max-w-[235px] truncate border-r border-stone-400/30 pr-2.5 text-[10px] font-medium text-stone-700">
          {t.prismTip}
        </span>

        <button
          type="button"
          onClick={() => setAutoRotate((s) => !s)}
          title={autoRotate ? t.prismControlsPause : t.prismControlsSpin}
          className="flex h-7 w-7 items-center justify-center rounded-full bg-white/75 text-stone-800 transition hover:bg-white"
        >
          {autoRotate ? (
            <Pause className="h-3.5 w-3.5" />
          ) : (
            <Play className="h-3.5 w-3.5" />
          )}
        </button>

        <button
          type="button"
          onClick={() => issuePrismCommand("PULSE")}
          title={t.prismControlsPulse}
          className="flex h-7 w-7 items-center justify-center rounded-full bg-white/75 text-amber-800 transition hover:bg-white"
        >
          <Sparkles className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => issuePrismCommand("ZOOM_OUT")}
          title="Zoom Out"
          className="flex h-7 w-7 items-center justify-center rounded-full bg-white/75 text-stone-800 transition hover:bg-white"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => issuePrismCommand("ZOOM_IN")}
          title="Zoom In"
          className="flex h-7 w-7 items-center justify-center rounded-full bg-white/75 text-stone-800 transition hover:bg-white"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => issuePrismCommand("RESET")}
          title={t.prismControlsReset}
          className="flex h-7 w-7 items-center justify-center rounded-full bg-white/75 text-stone-800 transition hover:bg-white"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Right Floating Museum Frosted Dossier Card */}
      {!galleryMode && (
        <DossierCard
          bounty={selectedBounty}
          loading={chain.rpcStatus === "syncing"}
          locale={locale}
          t={t}
          isConnected={wallet.isConnected}
          isShowcaseMode={chain.isShowcaseMode}
          isAuditing={
            Boolean(selectedBounty) &&
            chain.auditingBountyId === selectedBounty?.bounty_id
          }
          auditStage={demoOpen && demoStep === 1 ? 5 : chain.auditStage}
          selectedDimKey={selectedDimKey}
          txFeedback={chain.txFeedback}
          onSelectDimension={setSelectedDimKey}
          onTriggerAudit={(id) => void chain.verifyDeliverable(id)}
          onOpenWallet={() => setWalletModalOpen(true)}
          onEnterGalleryMode={() => setGalleryMode(true)}
          onResetTx={chain.resetTxFeedback}
          onGlassMove={handleGlassMove}
        />
      )}

      {/* Create Grant Milestone Modal */}
      <CreateBountyModal
        open={createModalOpen}
        t={t}
        isConnected={wallet.isConnected}
        isShowcaseMode={chain.isShowcaseMode}
        txFeedback={chain.txFeedback}
        onClose={() => setCreateModalOpen(false)}
        onOpenWallet={() => setWalletModalOpen(true)}
        onSubmit={handleCreateBounty}
        onGlassMove={handleGlassMove}
      />

      {/* EIP-6963 Multi-Wallet Modal */}
      <WalletModal
        open={walletModalOpen}
        t={t}
        wallets={wallet.wallets}
        activeWallet={wallet.activeWallet}
        account={wallet.account}
        isCorrectNetwork={wallet.isCorrectNetwork}
        connecting={wallet.connecting}
        walletError={wallet.walletError}
        onClose={() => {
          wallet.clearWalletError();
          setWalletModalOpen(false);
        }}
        onConnect={wallet.connectWallet}
        onCreateSession={wallet.createSession}
        allowSession={IS_CONTRACT_CONFIGURED}
        onDisconnect={wallet.disconnectWallet}
        onSwitchNetwork={() => wallet.ensureStudioNet()}
        onGlassMove={handleGlassMove}
      />
    </div>
  );
}

export default App;
