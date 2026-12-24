import React from 'react';
import { ChevronDown, ChevronUp, Power } from 'lucide-react';
import { TransmissionMode } from '../game/types';

interface Props {
  transmissionMode: TransmissionMode;
  manualGear: number; // -1 = R, 0 = N, 1..5 = gears 1..5
  displayGear: string;
  clutchEngaged: boolean;
  engineStalled: boolean;
  isTouch: boolean;
  onShiftGear: (gear: number) => void;
  onShiftUp: () => void;
  onShiftDown: () => void;
  onClutchHold: (held: boolean) => void;
  onClutchTapPulse: () => void;
  onRestartEngine: () => void;
}

const KNOB_POSITIONS: Record<number, { left: string; top: string }> = {
  1: { left: '20%', top: '20%' },
  3: { left: '50%', top: '20%' },
  5: { left: '80%', top: '20%' },
  0: { left: '50%', top: '50%' },
  2: { left: '20%', top: '80%' },
  4: { left: '50%', top: '80%' },
  [-1]: { left: '80%', top: '80%' },
};

const SLOTS: Array<{ gear: number; label: string; keyHint: string; left: string; top: string }> = [
  { gear: 1, label: '1', keyHint: '1', left: '20%', top: '20%' },
  { gear: 3, label: '3', keyHint: '3', left: '50%', top: '20%' },
  { gear: 5, label: '5', keyHint: '5', left: '80%', top: '20%' },
  { gear: 0, label: 'N', keyHint: '0', left: '50%', top: '50%' },
  { gear: 2, label: '2', keyHint: '2', left: '20%', top: '80%' },
  { gear: 4, label: '4', keyHint: '4', left: '50%', top: '80%' },
  { gear: -1, label: 'R', keyHint: 'X', left: '80%', top: '80%' },
];

export const ManualShifter: React.FC<Props> = ({
  transmissionMode,
  manualGear,
  displayGear,
  clutchEngaged,
  engineStalled,
  isTouch,
  onShiftGear,
  onShiftUp,
  onShiftDown,
  onClutchHold,
  onClutchTapPulse,
  onRestartEngine,
}) => {
  if (transmissionMode === 'auto') {
    const activeSlot = displayGear === 'R' ? 'R' : displayGear === 'N' ? 'N' : 'D';
    return (
      <div
        dir="ltr"
        className="pointer-events-auto flex items-center gap-1.5 bg-[#12151b]/88 border border-white/15 rounded-xl px-2.5 py-2 shadow-lg"
      >
        <span className="text-[10px] font-bold text-sky-300 px-1">AUTO</span>
        {['P', 'R', 'N', 'D'].map((s) => (
          <div
            key={s}
            className={`w-7 h-7 rounded-md flex items-center justify-center font-display text-xs font-black transition-colors ${
              s === activeSlot
                ? s === 'R'
                  ? 'bg-red-500 text-white shadow'
                  : 'bg-sky-400 text-[#11151c] shadow'
                : 'bg-white/6 text-white/35'
            }`}
          >
            {s === 'D' && activeSlot === 'D' ? displayGear : s}
          </div>
        ))}
      </div>
    );
  }

  const knobPos = KNOB_POSITIONS[manualGear] ?? KNOB_POSITIONS[0];

  return (
    <div
      dir="ltr"
      className="pointer-events-auto flex items-stretch gap-2 bg-[#12151b]/92 border border-white/16 rounded-2xl p-2 shadow-2xl select-none"
    >
      {/* Clutch Pedal Button */}
      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          if (isTouch) onClutchTapPulse();
          else onClutchHold(true);
        }}
        onPointerUp={() => {
          if (!isTouch) onClutchHold(false);
        }}
        onPointerLeave={() => {
          if (!isTouch) onClutchHold(false);
        }}
        className={`relative flex flex-col items-center justify-between w-14 sm:w-16 rounded-xl border-2 py-2 px-1 transition-all active:scale-95 ${
          clutchEngaged
            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200 shadow-[0_0_16px_rgba(52,211,153,0.35)]'
            : 'bg-[#1c212b] border-white/18 text-[#e2e8f0] hover:border-amber-400/50'
        }`}
      >
        <span className="text-[10px] font-black tracking-wide leading-none">
          {clutchEngaged ? 'مفصول' : 'كلتش'}
        </span>
        {/* Pedal tread grooves */}
        <div className="flex flex-col gap-1 my-1 w-8">
          <div className={`h-1 rounded-full ${clutchEngaged ? 'bg-emerald-300' : 'bg-white/25'}`} />
          <div className={`h-1 rounded-full ${clutchEngaged ? 'bg-emerald-300' : 'bg-white/25'}`} />
          <div className={`h-1 rounded-full ${clutchEngaged ? 'bg-emerald-300' : 'bg-white/25'}`} />
        </div>
        <span className="text-[9px] font-bold text-white/60 leading-none">
          {isTouch ? 'اضغط' : 'Shift'}
        </span>
      </button>

      {/* Realistic H-Pattern Shift Gate */}
      <div className="relative flex flex-col items-center justify-between gap-1">
        <div className="flex items-center justify-between w-full px-1">
          <span className="text-[10px] font-bold text-amber-300">جير عادي</span>
          {engineStalled ? (
            <button
              type="button"
              onClick={onRestartEngine}
              className="flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-red-500 hover:bg-red-400 text-white text-[9px] font-black animate-pulse"
            >
              <Power className="w-2.5 h-2.5" />
              <span>شغّل</span>
            </button>
          ) : (
            <span className="text-[9px] font-bold text-white/55">Shift + W/S</span>
          )}
        </div>

        <div className="relative w-32 h-24 sm:w-36 sm:h-28 rounded-xl bg-gradient-to-b from-[#0b0e13] via-[#151922] to-[#0b0e13] border border-white/15 shadow-inner overflow-hidden">
          {/* Carved metallic H-pattern gate tracks */}
          <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none">
            <g stroke="#2a313e" strokeWidth="10" strokeLinecap="round">
              <line x1="20" y1="20" x2="20" y2="80" />
              <line x1="50" y1="20" x2="50" y2="80" />
              <line x1="80" y1="20" x2="80" y2="80" />
              <line x1="20" y1="50" x2="80" y2="50" />
            </g>
            <g stroke="#080a0d" strokeWidth="6" strokeLinecap="round">
              <line x1="20" y1="20" x2="20" y2="80" />
              <line x1="50" y1="20" x2="50" y2="80" />
              <line x1="80" y1="20" x2="80" y2="80" />
              <line x1="20" y1="50" x2="80" y2="50" />
            </g>
          </svg>

          {/* Clickable gear slot markers */}
          {SLOTS.map((slot) => {
            const active = manualGear === slot.gear;
            return (
              <button
                key={slot.gear}
                type="button"
                title={`غيار ${slot.label} (${slot.keyHint})`}
                onClick={() => onShiftGear(slot.gear)}
                style={{ left: slot.left, top: slot.top }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-black z-10 transition-opacity ${
                  active
                    ? 'opacity-0'
                    : slot.gear === -1
                      ? 'text-red-400/90 hover:text-red-300'
                      : slot.gear === 0
                        ? 'text-sky-300/75 hover:text-sky-200'
                        : 'text-white/75 hover:text-amber-300'
                }`}
              >
                {slot.label}
              </button>
            );
          })}

          {/* Sliding chrome + leather gear knob */}
          <div
            style={{ left: knobPos.left, top: knobPos.top }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 w-9 h-9 sm:w-10 sm:h-10 rounded-full border-2 flex flex-col items-center justify-center pointer-events-none z-20 transition-all duration-150 ease-out shadow-[0_6px_14px_rgba(0,0,0,0.65)] ${
              manualGear === -1
                ? 'bg-gradient-to-br from-red-500 via-red-700 to-[#1f0a0a] border-red-300 text-white'
                : manualGear === 0
                  ? 'bg-gradient-to-br from-slate-500 via-slate-700 to-[#14181f] border-sky-200 text-white'
                  : 'bg-gradient-to-br from-amber-300 via-amber-500 to-amber-800 border-amber-100 text-[#111418]'
            }`}
          >
            <span className="font-display text-sm font-black leading-none">
              {manualGear === -1 ? 'R' : manualGear === 0 ? 'N' : manualGear}
            </span>
          </div>
        </div>
      </div>

      {/* Fast sequential +/- paddles for thumb or mouse shifting */}
      <div className="flex flex-col gap-1.5 justify-between">
        <button
          type="button"
          onClick={onShiftUp}
          title="رفع غيار (Shift + W أو E)"
          className="flex-1 w-10 rounded-xl bg-[#1f2633] hover:bg-amber-400 hover:text-[#121418] border border-white/15 flex flex-col items-center justify-center text-amber-300 font-black transition-colors active:scale-95"
        >
          <ChevronUp className="w-5 h-5" />
          <span className="text-[9px] leading-none">W</span>
        </button>
        <button
          type="button"
          onClick={onShiftDown}
          title="تخفيض غيار (Shift + S أو Q)"
          className="flex-1 w-10 rounded-xl bg-[#1f2633] hover:bg-sky-400 hover:text-[#121418] border border-white/15 flex flex-col items-center justify-center text-sky-300 font-black transition-colors active:scale-95"
        >
          <ChevronDown className="w-5 h-5" />
          <span className="text-[9px] leading-none">S</span>
        </button>
      </div>
    </div>
  );
};
