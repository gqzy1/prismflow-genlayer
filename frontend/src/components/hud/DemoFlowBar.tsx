import React from "react";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Sparkles,
  X,
} from "lucide-react";
import type { Messages } from "../../i18n/messages";

interface DemoFlowBarProps {
  open: boolean;
  step: number; // 0..3
  playing: boolean;
  t: Messages;
  onSelectStep: (idx: number) => void;
  onTogglePlay: () => void;
  onClose: () => void;
  onGlassMove: (e: React.PointerEvent<HTMLElement>) => void;
}

export const DemoFlowBar: React.FC<DemoFlowBarProps> = ({
  open,
  step,
  playing,
  t,
  onSelectStep,
  onTogglePlay,
  onClose,
  onGlassMove,
}) => {
  if (!open) return null;
  const total = t.demoSteps.length;
  const current = t.demoSteps[step] ?? t.demoSteps[0];

  return (
    <div
      onPointerMove={onGlassMove}
      className="prism-glass fixed left-6 top-[84px] z-30 w-[396px] max-w-[calc(100vw-3rem)] rounded-[26px] p-4 shadow-xl"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-100/80 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-amber-950">
          <Sparkles className="h-3 w-3 text-amber-700" />
          <span>{t.demoBadge}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          title={t.demoExit}
          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium text-stone-600 transition hover:bg-white/80 hover:text-stone-900"
        >
          <span>{t.demoExit}</span>
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-2.5">
        <div
          className={`font-mono text-[10px] font-bold tracking-wider ${
            step === 2 ? "text-rose-700" : "text-amber-800"
          }`}
        >
          {current.tag}
        </div>
        <h3 className="mt-0.5 text-[14.5px] font-bold text-stone-900">
          {current.title}
        </h3>
        <p className="mt-1 text-[11.5px] leading-relaxed text-stone-700">
          {current.desc}
        </p>
      </div>

      <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-stone-400/25 pt-2.5">
        <div className="flex items-center gap-1.5">
          {t.demoSteps.map((s, idx) => (
            <button
              key={s.tag}
              type="button"
              onClick={() => onSelectStep(idx)}
              className={`h-2 rounded-full transition-all ${
                idx === step
                  ? idx === 2
                    ? "w-7 bg-rose-600 shadow-[0_0_8px_rgba(225,29,72,0.5)]"
                    : "w-7 bg-amber-600 shadow-[0_0_8px_rgba(217,119,6,0.5)]"
                  : idx < step
                    ? "w-2.5 bg-emerald-600/80"
                    : "w-2.5 bg-stone-400/45 hover:bg-stone-500/70"
              }`}
              aria-label={s.title}
            />
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSelectStep((step - 1 + total) % total)}
            className="prism-glass-pill flex h-7 w-7 items-center justify-center rounded-full text-stone-800 hover:bg-white"
            title={t.demoPrev}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onTogglePlay}
            className="prism-glass-pill inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold text-stone-900 hover:bg-white"
          >
            {playing ? (
              <>
                <Pause className="h-3 w-3" />
                <span>{t.demoPause}</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3" />
                <span>{t.demoPlay}</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => onSelectStep((step + 1) % total)}
            className="prism-glass-pill flex h-7 w-7 items-center justify-center rounded-full text-stone-800 hover:bg-white"
            title={t.demoNext}
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
