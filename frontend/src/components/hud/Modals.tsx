import React, { useState } from "react";
import { AlertTriangle, Check, Loader2, Wallet, X } from "lucide-react";
import {
  PRISMFLOW_NETWORK,
  formatShortAddress,
} from "../../config/prismflow";
import type { Messages } from "../../i18n/messages";
import type { DiscoveredWallet } from "../../hooks/useMultiWallet";
import type {
  CreateBountyPayload,
  TxFeedbackState,
} from "../../hooks/usePrismFlowChain";

interface CreateBountyModalProps {
  open: boolean;
  t: Messages;
  isConnected: boolean;
  isShowcaseMode: boolean;
  txFeedback: TxFeedbackState;
  onClose: () => void;
  onOpenWallet: () => void;
  onSubmit: (payload: CreateBountyPayload) => Promise<void>;
  onGlassMove: (e: React.PointerEvent<HTMLElement>) => void;
}

export const CreateBountyModal: React.FC<CreateBountyModalProps> = ({
  open,
  t,
  isConnected,
  isShowcaseMode,
  txFeedback,
  onClose,
  onOpenWallet,
  onSubmit,
  onGlassMove,
}) => {
  const [title, setTitle] = useState("");
  const [repoLabel, setRepoLabel] = useState("genlayerlabs/genlayer-js");
  const [recipient, setRecipient] = useState(
    "0x7A4c91f2B38D04E6192aB8d1C4f7E903A2b58C14"
  );
  const [amountLabel, setAmountLabel] = useState("Budget noted externally");
  const [specSummary, setSpecSummary] = useState("");
  const [deliverableUrl, setDeliverableUrl] = useState(
    "https://raw.githubusercontent.com/"
  );
  const [referenceUrl, setReferenceUrl] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  if (!open) return null;

  const isBusy =
    txFeedback.targetBountyId === null &&
    txFeedback.phase !== "IDLE" &&
    txFeedback.phase !== "FINALIZED" &&
    txFeedback.phase !== "FAILED";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (!title.trim() || !repoLabel.trim() || !specSummary.trim()) {
      setLocalError("Please fill in title, repository label, and acceptance criteria.");
      return;
    }
    if (!/^0x[0-9a-fA-F]{40}$/.test(recipient.trim()) || /^0x0{40}$/.test(recipient.trim())) {
      setLocalError("Recipient must be a valid 0x wallet address.");
      return;
    }
    const pinnedRaw = /^https:\/\/raw\.githubusercontent\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/[a-f0-9]{40}\/[A-Za-z0-9_./-]+$/;
    if (!pinnedRaw.test(deliverableUrl.trim()) ||
        (referenceUrl.trim() && !pinnedRaw.test(referenceUrl.trim()))) {
      setLocalError("Use GitHub Raw URLs pinned to a full commit hash.");
      return;
    }
    await onSubmit({
      title,
      repoLabel,
      recipient,
      amountLabel,
      specSummary,
      deliverableUrl,
      referenceUrl,
    });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-stone-950/20 p-4 backdrop-blur-[6px]">
      <div
        onPointerMove={onGlassMove}
        className="prism-glass max-h-[calc(100dvh-2rem)] overflow-y-auto w-full max-w-[530px] rounded-[28px] p-6"
      >
        <div className="flex items-start justify-between gap-3 border-b border-stone-400/25 pb-3.5">
          <div>
            <h2 className="text-base font-bold text-stone-900">{t.modalTitle}</h2>
            <p className="mt-0.5 text-xs text-stone-600">{t.modalSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-stone-600 hover:bg-white/80 hover:text-stone-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {isShowcaseMode && (
            <div className="rounded-xl border border-amber-400/45 bg-amber-50/80 px-3 py-2 text-[11px] text-amber-950">
              {t.showcaseWriteHint}
            </div>
          )}

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-stone-700">
              {t.fieldTitle}
            </label>
            <input
              type="text"
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Zero-Dependency Receipt Validator Module"
              className="w-full rounded-xl border border-white/85 bg-white/70 px-3 py-2 text-xs text-stone-900 outline-none placeholder:text-stone-400 focus:border-amber-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-stone-700">
                {t.fieldRepo}
              </label>
              <input
                type="text"
                maxLength={80}
                value={repoLabel}
                onChange={(e) => setRepoLabel(e.target.value)}
                className="w-full rounded-xl border border-white/85 bg-white/70 px-3 py-2 font-mono text-[11px] text-stone-900 outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-stone-700">
                {t.fieldAmount}
              </label>
              <input
                type="text"
                maxLength={32}
                value={amountLabel}
                onChange={(e) => setAmountLabel(e.target.value)}
                className="w-full rounded-xl border border-white/85 bg-white/70 px-3 py-2 font-mono text-[11px] text-stone-900 outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-stone-700">
              {t.fieldRecipient}
            </label>
            <input
              type="text"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              className="w-full rounded-xl border border-white/85 bg-white/70 px-3 py-2 font-mono text-[11px] text-stone-900 outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-stone-700">
              {t.fieldSpec}
            </label>
            <textarea
              rows={2}
              maxLength={400}
              value={specSummary}
              onChange={(e) => setSpecSummary(e.target.value)}
              placeholder="Define clear technical criteria the AI validators must verify in the raw source..."
              className="w-full resize-none rounded-xl border border-white/85 bg-white/70 px-3 py-2 text-xs text-stone-900 outline-none placeholder:text-stone-400 focus:border-amber-500"
            />
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-stone-700">
                {t.fieldDeliverableUrl}
              </label>
              <input
                type="url"
                value={deliverableUrl}
                onChange={(e) => setDeliverableUrl(e.target.value)}
                className="w-full rounded-xl border border-white/85 bg-white/70 px-3 py-2 font-mono text-[11px] text-stone-900 outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-stone-700">
                {t.fieldReferenceUrl}
              </label>
              <input
                type="url"
                value={referenceUrl}
                onChange={(e) => setReferenceUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-white/85 bg-white/70 px-3 py-2 font-mono text-[11px] text-stone-900 outline-none placeholder:text-stone-400 focus:border-amber-500"
              />
            </div>
          </div>

          {txFeedback.txHash && txFeedback.targetBountyId === null && (
            <a className="block break-all text-[10px] text-amber-900 underline" target="_blank" rel="noreferrer"
              href={PRISMFLOW_NETWORK.explorerUrl + "/tx/" + txFeedback.txHash}>
              {t.txHashLabel} {txFeedback.txHash}
            </a>
          )}
          {(localError || (txFeedback.phase === "FAILED" && txFeedback.error)) && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50/85 px-3 py-2 text-[11px] text-rose-800">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{localError || txFeedback.error}</span>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <span className="font-mono text-[10.5px] text-stone-600">
              {t.gaslessHint}
            </span>
            {isConnected || isShowcaseMode ? (
              <button
                type="submit"
                disabled={isBusy}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-stone-900 to-amber-900 px-5 py-2 text-xs font-semibold text-amber-50 shadow-md transition hover:brightness-110 disabled:opacity-60"
              >
                {isBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{isBusy ? t.submittingBtn : t.submitBtn}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenWallet}
                className="prism-glass-pill rounded-full px-5 py-2 text-xs font-semibold text-stone-900 hover:bg-white/95"
              >
                {t.connectWallet}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

interface WalletModalProps {
  open: boolean;
  t: Messages;
  wallets: DiscoveredWallet[];
  activeWallet: DiscoveredWallet | null;
  account: string | null;
  isCorrectNetwork: boolean;
  connecting: boolean;
  walletError: string | null;
  onClose: () => void;
  onConnect: (wallet: DiscoveredWallet) => Promise<boolean>;
  onDisconnect: () => void;
  onCreateSession: () => Promise<void>;
  allowSession: boolean;
  onSwitchNetwork: () => Promise<boolean>;
  onGlassMove: (e: React.PointerEvent<HTMLElement>) => void;
}

export const WalletModal: React.FC<WalletModalProps> = ({
  open,
  t,
  wallets,
  activeWallet,
  account,
  isCorrectNetwork,
  connecting,
  walletError,
  onClose,
  onConnect,
  onDisconnect,
  onCreateSession,
  allowSession,
  onSwitchNetwork,
  onGlassMove,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/20 p-4 backdrop-blur-[6px]">
      <div
        onPointerMove={onGlassMove}
        className="prism-glass max-h-[calc(100dvh-2rem)] overflow-y-auto w-full max-w-[400px] rounded-[28px] p-6"
      >
        <div className="flex items-start justify-between border-b border-stone-400/25 pb-3.5">
          <div>
            <h2 className="text-base font-bold text-stone-900">
              {t.walletModalTitle}
            </h2>
            <p className="mt-0.5 text-[11.5px] text-stone-600">
              {t.walletModalSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-stone-600 hover:bg-white/80"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {account && (
          <div className="mt-4 rounded-2xl border border-white/85 bg-white/65 p-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                {activeWallet?.info.icon ? (
                  <img
                    src={activeWallet.info.icon}
                    alt={activeWallet?.info.name ?? t.sessionWalletName}
                    className="h-6 w-6 rounded-lg"
                  />
                ) : (
                  <Wallet className="h-5 w-5 text-amber-800" />
                )}
                <div>
                  <div className="text-xs font-semibold text-stone-900">
                    {activeWallet?.info.name ?? t.sessionWalletName}
                  </div>
                  <div className="font-mono text-[11px] text-stone-600">
                    {formatShortAddress(account)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onDisconnect}
                className="rounded-full border border-stone-300/70 bg-white/85 px-3 py-1 text-[11px] font-medium text-stone-700 hover:text-rose-700"
              >
                {t.walletDisconnect}
              </button>
            </div>

            {!isCorrectNetwork && (
              <button
                type="button"
                onClick={() => void onSwitchNetwork()}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-600 py-2 text-xs font-semibold text-white hover:bg-amber-700"
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                {t.walletSwitchNetwork}
              </button>
            )}
          </div>
        )}

        <div className="mt-4 space-y-2">
          <div className="font-mono text-[10px] font-bold tracking-wider text-stone-600">
            {t.walletDetected} ({wallets.length})
          </div>

          {allowSession && !account && <button type="button" disabled={connecting}
            className="prism-glass-pill w-full rounded-xl p-3 text-left text-xs"
            onClick={() => void onCreateSession()}>
            {t.sessionWallet}
          </button>}
          {wallets.length === 0 ? (
            <div className="rounded-2xl border border-white/80 bg-white/55 p-3.5 text-xs leading-relaxed text-stone-700">
              {t.walletNoneDetected}
            </div>
          ) : (
            wallets.map((w) => {
              const isActive =
                activeWallet?.info.rdns === w.info.rdns && Boolean(account);
              return (
                <button
                  key={w.info.uuid}
                  type="button"
                  disabled={connecting}
                  onClick={async () => {
                    const ok = await onConnect(w);
                    if (ok) onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-2xl border border-white/85 bg-white/60 px-3.5 py-2.5 text-left transition hover:bg-white/90 disabled:opacity-60"
                >
                  <div className="flex items-center gap-3">
                    {w.info.icon ? (
                      <img
                        src={w.info.icon}
                        alt={w.info.name}
                        className="h-7 w-7 rounded-lg"
                      />
                    ) : (
                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
                        <Wallet className="h-4 w-4" />
                      </div>
                    )}
                    <div>
                      <div className="text-xs font-semibold text-stone-900">
                        {w.info.name}
                      </div>
                      <div className="font-mono text-[10px] text-stone-500">
                        Chain {PRISMFLOW_NETWORK.chainId} · EIP-6963
                      </div>
                    </div>
                  </div>
                  {isActive ? (
                    <Check className="h-4 w-4 text-emerald-600" />
                  ) : connecting ? (
                    <Loader2 className="h-4 w-4 animate-spin text-amber-700" />
                  ) : null}
                </button>
              );
            })
          )}
        </div>

        {walletError && (
          <div className="mt-3 rounded-xl border border-rose-300 bg-rose-50/85 px-3 py-2 text-[11px] text-rose-800">
            {walletError}
          </div>
        )}
      </div>
    </div>
  );
};
