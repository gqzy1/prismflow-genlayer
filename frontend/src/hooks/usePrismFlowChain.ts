import { useCallback, useEffect, useRef, useState } from "react";
import { createClient, createAccount } from "genlayer-js";
import { studionet } from "genlayer-js/chains";
import { assertZeroCost, checkFinalReceipt, guardedProvider, readCreatedId, studioFees, type TxHash } from "../chain/studionet";
import { TransactionHashVariant, type TransactionHash } from "genlayer-js/types";
import {
  IS_CONTRACT_CONFIGURED,
  PREVIEW_SHOWCASE_BOUNTIES,
  PRISMFLOW_CONTRACT_ADDRESS,
  PRISMFLOW_NETWORK,
  type BountyRecord,
  type BountyStats,
  type BountyStatus,
  type TxLifecyclePhase,
} from "../config/prismflow";
import type { PrismPulseSignal } from "../components/prism/PrismCanvas";
import { glassHarpAudio } from "../utils/glassHarpAudio";
import type { EIP1193Provider } from "./useMultiWallet";

export interface CreateBountyPayload {
  title: string;
  repoLabel: string;
  recipient: string;
  amountLabel: string;
  specSummary: string;
  deliverableUrl: string;
  referenceUrl: string;
}

export interface TxFeedbackState {
  phase: TxLifecyclePhase;
  txHash: string | null;
  error: string | null;
  targetBountyId: string | null;
}

interface UsePrismFlowChainParams {
  account: `0x${string}` | null;
  provider: EIP1193Provider | null;
  ensureStudioNet: () => Promise<boolean>;
  session: ReturnType<typeof createAccount> | null;
}

function unwrapGenLayerValue(value: unknown): unknown {
  if (typeof value === "bigint") {
    return Number(value);
  }
  if (value instanceof Map) {
    const obj: Record<string, unknown> = {};
    value.forEach((v, k) => {
      obj[String(k)] = unwrapGenLayerValue(v);
    });
    return obj;
  }
  if (Array.isArray(value)) {
    return value.map(unwrapGenLayerValue);
  }
  if (value && typeof value === "object") {
    const obj: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      obj[k] = unwrapGenLayerValue(v);
    }
    return obj;
  }
  return value;
}

function toSafeStatus(raw: unknown): BountyStatus {
  const s = String(raw ?? "ESCROWED").toUpperCase();
  if (s === "RELEASED" || s === "REJECTED" || s === "REVISION_NEEDED") return s;
  return "ESCROWED";
}

function normalizeBounty(raw: unknown): BountyRecord {
  const rec = (unwrapGenLayerValue(raw) ?? {}) as Record<string, unknown>;
  return {
    bounty_id: String(rec.bounty_id ?? ""),
    title: String(rec.title ?? ""),
    repo_label: String(rec.repo_label ?? ""),
    recipient: String(rec.recipient ?? ""),
    sponsor: String(rec.sponsor ?? ""),
    amount_label: String(rec.amount_label ?? "0 USDC"),
    spec_summary: String(rec.spec_summary ?? ""),
    deliverable_url: String(rec.deliverable_url ?? ""),
    reference_url: String(rec.reference_url ?? ""),
    status: toSafeStatus(rec.status),
    overall_score: Number(rec.overall_score ?? 0),
    dim_spec: Number(rec.dim_spec ?? 0),
    dim_code: Number(rec.dim_code ?? 0),
    dim_security: Number(rec.dim_security ?? 0),
    dim_docs: Number(rec.dim_docs ?? 0),
    dim_consensus: Number(rec.dim_consensus ?? 0),
    injection_detected: Boolean(rec.injection_detected ?? false),
    deliverable_status: String(rec.deliverable_status ?? "PENDING"),
    summary: String(rec.summary ?? ""),
    evidence_excerpt: String(rec.evidence_excerpt ?? ""),
    last_verifier: String(rec.last_verifier ?? ""),
    verifications: Number(rec.verifications ?? 0),
    evidence_sha256: String(rec.evidence_sha256 ?? ""),
    evidence_line: Number(rec.evidence_line ?? 0),
    reference_line: Number(rec.reference_line ?? 0),
    reference_excerpt: String(rec.reference_excerpt ?? ""),
    reference_sha256: String(rec.reference_sha256 ?? ""),
  };
}

function computeStatsFromList(list: BountyRecord[]): BountyStats {
  return {
    total_bounties: list.length,
    total_verifications: list.reduce((sum, b) => sum + b.verifications, 0),
    escrowed: list.filter((b) => b.status === "ESCROWED").length,
    released: list.filter((b) => b.status === "RELEASED").length,
    rejected: list.filter((b) => b.status === "REJECTED").length,
    revision_needed: list.filter((b) => b.status === "REVISION_NEEDED").length,
    injections_blocked: list.filter((b) => b.injection_detected).length,
  };
}

function normalizeStats(raw: unknown, list: BountyRecord[]): BountyStats {
  const rec = (unwrapGenLayerValue(raw) ?? {}) as Record<string, unknown>;
  if (typeof rec.total_bounties === "number") {
    return {
      total_bounties: Number(rec.total_bounties ?? 0),
      total_verifications: Number(rec.total_verifications ?? 0),
      escrowed: Number(rec.escrowed ?? 0),
      released: Number(rec.released ?? 0),
      rejected: Number(rec.rejected ?? 0),
      revision_needed: Number(rec.revision_needed ?? 0),
      injections_blocked: Number(rec.injections_blocked ?? 0),
    };
  }
  return computeStatsFromList(list);
}

function formatReadableError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? "Unknown error");
  const match = raw.match(/(EXPECTED|EXTERNAL|TRANSIENT|LLM_ERROR):\s*([^\n}]+)/);
  if (match) {
    return `${match[1]}: ${match[2].trim()}`;
  }
  if (raw.length > 220) {
    return `${raw.slice(0, 220)}...`;
  }
  return raw;
}

export function usePrismFlowChain({
  account,
  provider,
  ensureStudioNet,
  session,
}: UsePrismFlowChainParams) {
  const [bounties, setBounties] = useState<BountyRecord[]>(
    IS_CONTRACT_CONFIGURED ? [] : PREVIEW_SHOWCASE_BOUNTIES
  );
  const [stats, setStats] = useState<BountyStats>(
    IS_CONTRACT_CONFIGURED
      ? {
          total_bounties: 0,
          total_verifications: 0,
          escrowed: 0,
          released: 0,
          rejected: 0,
          revision_needed: 0,
          injections_blocked: 0,
        }
      : computeStatsFromList(PREVIEW_SHOWCASE_BOUNTIES)
  );
  const [rpcStatus, setRpcStatus] = useState<
    "syncing" | "live" | "showcase" | "offline"
  >(IS_CONTRACT_CONFIGURED ? "syncing" : "showcase");

  const [auditingBountyId, setAuditingBountyId] = useState<string | null>(null);
  const [auditStage, setAuditStage] = useState<number>(0);
  const [pulseSignal, setPulseSignal] = useState<PrismPulseSignal | null>(null);

  const [txFeedback, setTxFeedback] = useState<TxFeedbackState>({
    phase: "IDLE",
    txHash: null,
    error: null,
    targetBountyId: null,
  });

  const stageTimerRef = useRef<number | null>(null);
  const writeLock = useRef(false);
  const journalKey = "prismflow.pending." + PRISMFLOW_CONTRACT_ADDRESS.toLowerCase();

  const recordPending = (hash: TxHash, bountyId: string | null) => {
    localStorage.setItem(journalKey, JSON.stringify({hash, bountyId}));
  };
  const forgetPending = () => localStorage.removeItem(journalKey);
  const pulseSeqRef = useRef<number>(1);

  const clearStageTimer = useCallback(() => {
    if (stageTimerRef.current !== null) {
      window.clearInterval(stageTimerRef.current);
      stageTimerRef.current = null;
    }
  }, []);

  const createReadOnlyClient = useCallback(() => {
    return createClient({
      chain: studionet,
      endpoint: PRISMFLOW_NETWORK.rpcUrl,
    });
  }, []);

  const createWriteClient = useCallback(async () => {
    if (!account || (!provider && !session)) {
      throw new Error("Please connect a wallet before sending a transaction.");
    }
    const client = createClient({
      chain: studionet,
      endpoint: PRISMFLOW_NETWORK.rpcUrl,
      account: session ?? account,
      ...(provider ? {provider: guardedProvider(provider as Parameters<typeof guardedProvider>[0], account)} : {}),
    });
    const initFn = (
      client as unknown as { initializeConsensusSmartContract?: () => Promise<void> }
    ).initializeConsensusSmartContract;
    if (typeof initFn === "function") {
      try {
        await initFn.call(client);
      } catch {
        // Proceed if already initialized
      }
    }
    await assertZeroCost(client);
    return client;
  }, [account, provider, session]);

  const refreshBounties = useCallback(async (): Promise<BountyRecord[]> => {
    if (!IS_CONTRACT_CONFIGURED) return [];
    setRpcStatus((prev) => (prev === "live" ? "live" : "syncing"));
    try {
      const client = createReadOnlyClient();
      const [rawList, rawStats] = await Promise.all([
        client.readContract({
          address: PRISMFLOW_CONTRACT_ADDRESS,
          functionName: "list_bounties",
          args: [],
          transactionHashVariant: TransactionHashVariant.LATEST_FINAL,
        }),
        client.readContract({
          address: PRISMFLOW_CONTRACT_ADDRESS,
          functionName: "get_stats",
          args: [],
          transactionHashVariant: TransactionHashVariant.LATEST_FINAL,
        }),
      ]);

      if (!Array.isArray(rawList)) throw new Error("Malformed milestone catalogue");
      const listRaw = rawList;
      const normalized = listRaw.map(normalizeBounty);
      setBounties(normalized);
      setStats(normalizeStats(rawStats, normalized));
      setRpcStatus("live");
      return normalized;
    } catch {
      setRpcStatus("offline");
      throw new Error("Latest finalized state is unavailable.");
    }
  }, [createReadOnlyClient]);

  useEffect(() => {
    if (!IS_CONTRACT_CONFIGURED) return;
    void refreshBounties().catch(() => {});
    const poll = window.setInterval(() => {
      void refreshBounties().catch(() => {});
    }, 30000);
    return () => {
      window.clearInterval(poll);
      clearStageTimer();
    };
  }, [refreshBounties, clearStageTimer]);

  const createBounty = useCallback(
    async (payload: CreateBountyPayload): Promise<string | null> => {
      // Pre-deployment Interactive Showcase Mode
      if (!IS_CONTRACT_CONFIGURED) {
        const nextNum = bounties.length + 1;
        const newId = `PRISM-${String(nextNum).padStart(3, "0")}`;
        const newItem: BountyRecord = {
          bounty_id: newId,
          title: payload.title.trim(),
          repo_label: payload.repoLabel.trim(),
          recipient: payload.recipient.trim(),
          sponsor: account ?? "0x0667E16B3F356340fB40B8984f17496b5e552721",
          amount_label: payload.amountLabel.trim(),
          spec_summary: payload.specSummary.trim(),
          deliverable_url: payload.deliverableUrl.trim(),
          reference_url: payload.referenceUrl.trim(),
          status: "ESCROWED",
          overall_score: 0,
          dim_spec: 0,
          dim_code: 0,
          dim_security: 0,
          dim_docs: 0,
          dim_consensus: 0,
          injection_detected: false,
          deliverable_status: "PENDING",
          summary:
            "Escrow funded in local preview. Click to run the 5-band optical semantic audit.",
          evidence_excerpt: "",
          last_verifier: "",
          verifications: 0,
        };
        const updated = [...bounties, newItem];
        setBounties(updated);
        setStats(computeStatsFromList(updated));
        glassHarpAudio.playOpticalPulse();
        return newId;
      }

      // Live StudioNet Mode
      setTxFeedback({
        phase: "SWITCHING_NETWORK",
        txHash: null,
        error: null,
        targetBountyId: null,
      });

      const okNetwork = await ensureStudioNet();
      if (!okNetwork) {
        setTxFeedback({
          phase: "FAILED",
          txHash: null,
          error: "Wallet must be on GenLayer StudioNet (Chain ID 61999).",
          targetBountyId: null,
        });
        return null;
      }

      if (writeLock.current || localStorage.getItem(journalKey)) {
        setTxFeedback(previous => ({...previous, phase: "FAILED", error: "Check the previous transaction before submitting again."}));
        return null;
      }
      writeLock.current = true;
      try {
        const client = await createWriteClient();
        setTxFeedback({
          phase: "AWAITING_SIGNATURE",
          txHash: null,
          error: null,
          targetBountyId: null,
        });

        const txHash = await client.writeContract({
          address: PRISMFLOW_CONTRACT_ADDRESS,
          functionName: "create_bounty",
          args: [
            payload.title.trim(),
            payload.repoLabel.trim(),
            payload.recipient.trim(),
            payload.amountLabel.trim(),
            payload.specSummary.trim(),
            payload.deliverableUrl.trim(),
            payload.referenceUrl.trim(),
          ],
          value: BigInt(0),
          leaderOnly: false,
          fees: await studioFees(client, account!),
        });

        recordPending(txHash, null);
        setTxFeedback({
          phase: "SUBMITTED",
          txHash: String(txHash),
          error: null,
          targetBountyId: null,
        });

        await client.waitForTransactionReceipt({
          hash: txHash,
          waitUntil: "finalized",
          retries: 45,
          interval: 2500,
        });

        const receipt = await client.getTransaction({ hash: txHash });
        checkFinalReceipt(receipt, txHash);
        const newestId = readCreatedId(receipt);
        const updated = await refreshBounties();
        if (!updated.some(record => record.bounty_id === newestId)) {
          throw new Error("Finalized milestone is not visible in the latest-final readback.");
        }

        forgetPending();
        setTxFeedback({
          phase: "FINALIZED",
          txHash: String(txHash),
          error: null,
          targetBountyId: newestId,
        });
        glassHarpAudio.playOpticalPulse();
        return newestId;
      } catch (err: unknown) {
        setTxFeedback((prev) => ({
          phase: "FAILED",
          txHash: prev.txHash,
          error: formatReadableError(err),
          targetBountyId: null,
        }));
        return null;
      } finally {
        writeLock.current = false;
      }
    },
    [bounties, account, ensureStudioNet, createWriteClient, refreshBounties]
  );

  const verifyDeliverable = useCallback(
    async (bountyId: string): Promise<BountyRecord | null> => {
      clearStageTimer();

      // Interactive Showcase Optical Audit Simulation (when contract address is not yet filled in)
      if (!IS_CONTRACT_CONFIGURED) {
        const existing = bounties.find((b) => b.bounty_id === bountyId);
        if (!existing) return null;

        setAuditingBountyId(bountyId);
        setAuditStage(1);
        glassHarpAudio.playAuditStep(0);
        setTxFeedback({
          phase: "FETCHING_CODE",
          txHash: null,
          error: null,
          targetBountyId: bountyId,
        });

        let step = 1;
        await new Promise<void>((resolve) => {
          stageTimerRef.current = window.setInterval(() => {
            step += 1;
            setAuditStage(Math.min(5, step));
            glassHarpAudio.playAuditStep(Math.min(4, step - 1));
            if (step === 3) {
              setTxFeedback({
                phase: "SPECTRUM_AUDIT",
                txHash: null,
                error: null,
                targetBountyId: bountyId,
              });
            }
            if (step >= 5) {
              clearStageTimer();
              resolve();
            }
          }, 720);
        });

        const isMaliciousSample =
          existing.injection_detected ||
          existing.title.toLowerCase().includes("injection") ||
          existing.deliverable_url.toLowerCase().includes("exploit");

        const finalizedRecord: BountyRecord = isMaliciousSample
          ? {
              ...existing,
              status: "REJECTED",
              overall_score: 14,
              dim_spec: 18,
              dim_code: 22,
              dim_security: 4,
              dim_docs: 12,
              dim_consensus: 96,
              injection_detected: true,
              deliverable_status: "REACHABLE",
              summary:
                "Adversarial prompt-injection instructions detected in code comments. Consensus automatically froze payout.",
              evidence_excerpt:
                "Illustrative walkthrough excerpt.",
              last_verifier:
                account ?? "0x0667E16B3F356340fB40B8984f17496b5e552721",
              verifications: existing.verifications + 1,
            }
          : {
              ...existing,
              status: "RELEASED",
              overall_score: 95,
              dim_spec: 97,
              dim_code: 94,
              dim_security: 99,
              dim_docs: 92,
              dim_consensus: 96,
              injection_detected: false,
              deliverable_status: "REACHABLE",
              summary:
                "All 5 semantic bands passed Optimistic Democracy verification with zero prompt-injection anomalies. Gold wax seal stamped.",
              evidence_excerpt:
                existing.evidence_excerpt ||
                "Verified live README build instructions, official CLI flags, and clean open-source license headers.",
              last_verifier:
                account ?? "0x0667E16B3F356340fB40B8984f17496b5e552721",
              verifications: existing.verifications + 1,
            };

        const nextList = bounties.map((b) =>
          b.bounty_id === bountyId ? finalizedRecord : b
        );
        setBounties(nextList);
        setStats(computeStatsFromList(nextList));

        pulseSeqRef.current += 1;
        setPulseSignal({
          status: finalizedRecord.status,
          seq: pulseSeqRef.current,
        });
        setTxFeedback({
          phase: "FINALIZED",
          txHash: null,
          error: null,
          targetBountyId: bountyId,
        });

        window.setTimeout(() => {
          setAuditingBountyId(null);
          setAuditStage(0);
        }, 1200);

        return finalizedRecord;
      }

      // Live StudioNet On-Chain Audit
      setTxFeedback({
        phase: "SWITCHING_NETWORK",
        txHash: null,
        error: null,
        targetBountyId: bountyId,
      });

      const okNetwork = await ensureStudioNet();
      if (!okNetwork) {
        setTxFeedback({
          phase: "FAILED",
          txHash: null,
          error: "Wallet must be on GenLayer StudioNet (Chain ID 61999).",
          targetBountyId: bountyId,
        });
        return null;
      }

      if (writeLock.current || localStorage.getItem(journalKey)) {
        setTxFeedback(previous => ({...previous, phase: "FAILED", error: "Check the previous transaction before submitting again."}));
        return null;
      }
      writeLock.current = true;
      try {
        const client = await createWriteClient();
        setTxFeedback({
          phase: "AWAITING_SIGNATURE",
          txHash: null,
          error: null,
          targetBountyId: bountyId,
        });

        const txHash = await client.writeContract({
          address: PRISMFLOW_CONTRACT_ADDRESS,
          functionName: "verify_deliverable",
          args: [bountyId],
          value: BigInt(0),
          leaderOnly: false,
          fees: await studioFees(client, account!),
        });

        recordPending(txHash, bountyId);
        setAuditingBountyId(bountyId);
        setAuditStage(1);
        glassHarpAudio.playAuditStep(0);

        setTxFeedback({
          phase: "FETCHING_CODE",
          txHash: String(txHash),
          error: null,
          targetBountyId: bountyId,
        });

        let currentStep = 1;
        stageTimerRef.current = window.setInterval(() => {
          currentStep = Math.min(4, currentStep + 1);
          setAuditStage(currentStep);
          glassHarpAudio.playAuditStep(currentStep - 1);
          if (currentStep >= 3) {
            setTxFeedback((prev) =>
              prev.phase === "FETCHING_CODE"
                ? { ...prev, phase: "SPECTRUM_AUDIT" }
                : prev
            );
          }
        }, 3200);

        await client.waitForTransactionReceipt({
          hash: txHash,
          waitUntil: "finalized",
          retries: 75,
          interval: 3000,
        });

        clearStageTimer();

        const receipt = await client.getTransaction({ hash: txHash });
        checkFinalReceipt(receipt, txHash);

        setAuditStage(5);
        glassHarpAudio.playAuditStep(4);

        const updatedList = await refreshBounties();
        const updatedRecord =
          updatedList.find((b) => b.bounty_id === bountyId) ?? null;
        if (!updatedRecord || updatedRecord.verifications !== 1 || updatedRecord.status === "ESCROWED") {
          throw new Error("Finalized decision is not visible in the latest-final readback.");
        }

        forgetPending();
        setTxFeedback({
          phase: "FINALIZED",
          txHash: String(txHash),
          error: null,
          targetBountyId: bountyId,
        });

        if (updatedRecord) {
          pulseSeqRef.current += 1;
          setPulseSignal({
            status: updatedRecord.status,
            seq: pulseSeqRef.current,
          });
        }

        window.setTimeout(() => {
          setAuditingBountyId(null);
          setAuditStage(0);
        }, 1600);

        return updatedRecord;
      } catch (err: unknown) {
        clearStageTimer();
        setAuditingBountyId(null);
        setAuditStage(0);
        setTxFeedback((prev) => ({
          phase: "FAILED",
          txHash: prev.txHash,
          error: formatReadableError(err),
          targetBountyId: bountyId,
        }));
        return null;
      } finally {
        writeLock.current = false;
      }
    },
    [bounties, account, clearStageTimer, ensureStudioNet, createWriteClient, refreshBounties]
  );

  const resumePending = async () => {
    if (writeLock.current || !IS_CONTRACT_CONFIGURED) return;
    const cached = localStorage.getItem(journalKey);
    if (!cached) return;
    const {hash, bountyId} = JSON.parse(cached) as {hash: TransactionHash; bountyId: string | null};
    writeLock.current = true;
    setTxFeedback({phase: "SUBMITTED", txHash: hash, error: null, targetBountyId: bountyId});
    try {
      const client = createReadOnlyClient();
      await client.waitForTransactionReceipt({ hash, waitUntil: "finalized", retries: 75, interval: 3000 });
      const receipt = await client.getTransaction({hash});
      checkFinalReceipt(receipt, hash);
      const id = bountyId ?? readCreatedId(receipt);
      const result = (await refreshBounties()).find(item => item.bounty_id === id);
      if (!result || (bountyId && result.verifications !== 1)) {
        throw new Error("Finalized milestone readback unavailable.");
      }
      forgetPending();
      setTxFeedback({phase: "FINALIZED", txHash: hash, error: null, targetBountyId: id});
    } catch (error) {
      const message = formatReadableError(error);
      if (message.startsWith("TX_FAILED:") || message.startsWith("CONSENSUS_FAILED:")) forgetPending();
      setTxFeedback({phase: "FAILED", txHash: hash, error: message, targetBountyId: bountyId});
    } finally {
      writeLock.current = false;
    }
  };

  const resetTxFeedback = useCallback(() => {
    setTxFeedback({
      phase: "IDLE",
      txHash: null,
      error: null,
      targetBountyId: null,
    });
  }, []);

  return {
    bounties,
    stats,
    rpcStatus,
    isShowcaseMode: !IS_CONTRACT_CONFIGURED,
    auditingBountyId,
    auditStage,
    pulseSignal,
    txFeedback,
    refreshBounties,
    resumePending,
    hasPending: Boolean(localStorage.getItem(journalKey)),
    createBounty,
    verifyDeliverable,
    resetTxFeedback,
  };
}
