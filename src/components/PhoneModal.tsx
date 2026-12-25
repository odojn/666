import React, { useState } from 'react';
import { Ambulance, Fuel, Phone, ShieldAlert, Truck, X, Zap } from 'lucide-react';
import { ActiveAccident } from '../game/types';

interface Props {
  cash: number;
  debt: number;
  isElectric: boolean;
  accident: ActiveAccident | null;
  onClose: () => void;
  onCallPolice: () => { ok: boolean; message: string; atFault?: boolean };
  onCallAmbulance: () => { ok: boolean; message: string };
  onCallEmergencyFuel: () => { ok: boolean; message: string };
  onCallTowTruck: () => { ok: boolean; message: string };
}

export function PhoneModal({
  cash,
  debt,
  isElectric,
  accident,
  onClose,
  onCallPolice,
  onCallAmbulance,
  onCallEmergencyFuel,
  onCallTowTruck,
}: Props) {
  const [reply, setReply] = useState<{ text: string; tone: 'good' | 'warn' | 'info' } | null>(null);

  const handleAction = (res: { ok: boolean; message: string; atFault?: boolean }) => {
    setReply({
      text: res.message,
      tone: !res.ok ? 'info' : res.atFault ? 'warn' : 'good',
    });
  };

  const fuelPrice = isElectric ? 65 : 85;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-[330px] rounded-[28px] border-2 border-white/18 bg-[#12161e] p-4 shadow-2xl">
        {/* Top Notch & Status */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2 text-amber-400">
            <Phone className="w-4 h-4" />
            <span className="font-display font-bold text-sm">هاتف الطوارئ والخدمات</span>
          </div>
          <button
            onClick={onClose}
            aria-label="إغلاق الهاتف"
            className="p-1.5 rounded-full bg-white/8 hover:bg-white/15 text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Balance & Debt Readout */}
        <div className="flex items-center justify-between text-xs py-2.5 px-3 mt-3 rounded-xl bg-[#1a1f28] border border-white/8">
          <span className="text-[#c5cbd6]">
            الرصيد: <strong className="text-amber-400 tabular-nums">{cash} ₪</strong>
          </span>
          <span className={debt > 0 ? 'text-red-300 font-bold tabular-nums' : 'text-[#9ca3af]'}>
            {debt > 0 ? `دين عليك: ${debt} ₪` : 'لا يوجد دين'}
          </span>
        </div>

        {/* Active Accident Alert */}
        {accident && accident.active && (
          <div className="mt-3 p-3 rounded-xl bg-[#2a1717] border border-red-400/40 text-xs text-red-200">
            <div className="font-bold text-red-300 mb-0.5">
              حادث نشط ({accident.severity === 'major' ? 'خطير' : 'متوسط'})
            </div>
            <p className="text-[11px] leading-relaxed">{accident.description}</p>
            <p className="text-[11px] text-amber-200 mt-1">
              اتصل بالشرطة لتحديد الحق (مخالفة أو تعويض مالي) واطلب الإسعاف للاطمئنان.
            </p>
          </div>
        )}

        {/* Emergency & Roadside Services */}
        <div className="mt-3 space-y-2.5">
          <button
            onClick={() => handleAction(onCallPolice())}
            className="w-full flex items-center justify-between gap-3 p-3 rounded-xl bg-[#1a2233] hover:bg-[#232f47] border border-sky-400/25 text-right transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-sky-500/20 flex items-center justify-center text-sky-300">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-white">شرطة السير (100)</div>
                <div className="text-[11px] text-[#a1a9b8]">فحص الحادث وتحديد التعويض أو المخالفة</div>
              </div>
            </div>
          </button>

          <button
            onClick={() => handleAction(onCallAmbulance())}
            className="w-full flex items-center justify-between gap-3 p-3 rounded-xl bg-[#2a181a] hover:bg-[#382023] border border-red-400/25 text-right transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-red-500/20 flex items-center justify-center text-red-300">
                <Ambulance className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-white">الإسعاف (101)</div>
                <div className="text-[11px] text-[#a1a9b8]">إسعاف الركاب وتهدئتهم بعد الحادث</div>
              </div>
            </div>
          </button>

          <button
            onClick={() => handleAction(onCallEmergencyFuel())}
            className="w-full flex items-center justify-between gap-3 p-3 rounded-xl bg-[#14241e] hover:bg-[#1a3128] border border-emerald-400/25 text-right transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-300">
                {isElectric ? <Zap className="w-5 h-5" /> : <Fuel className="w-5 h-5" />}
              </div>
              <div>
                <div className="text-sm font-bold text-white">
                  {isElectric ? 'شحن كهرباء متنقل' : 'بنزين طوارئ'}
                </div>
                <div className="text-[11px] text-[#a1a9b8]">تعبئة سريعة 65% بموقعك (سعر أعلى)</div>
              </div>
            </div>
            <span className="text-xs font-bold text-amber-300 tabular-nums shrink-0">{fuelPrice} ₪</span>
          </button>

          <button
            onClick={() => handleAction(onCallTowTruck())}
            className="w-full flex items-center justify-between gap-3 p-3 rounded-xl bg-[#272115] hover:bg-[#352c1b] border border-amber-400/25 text-right transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-amber-500/20 flex items-center justify-center text-amber-300">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-white">شاحنة النقل والونش</div>
                <div className="text-[11px] text-[#a1a9b8]">تصليح كامل للسيارة بموقعك فوراً</div>
              </div>
            </div>
            <span className="text-xs font-bold text-amber-300 tabular-nums shrink-0">95 ₪</span>
          </button>
        </div>

        {/* Response screen */}
        {reply && (
          <div
            className={`mt-3 p-3 rounded-xl border text-xs font-semibold leading-relaxed space-y-2.5 ${
              reply.tone === 'good'
                ? 'bg-[#12271e] border-emerald-400/40 text-emerald-200'
                : reply.tone === 'warn'
                  ? 'bg-[#2a1919] border-red-400/40 text-red-200'
                  : 'bg-[#1a1f28] border-white/15 text-white'
            }`}
          >
            <div>{reply.text}</div>
            <button
              onClick={onClose}
              className="w-full py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#121418] font-bold text-xs transition-colors"
            >
              إكمال الرحلة الآن
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
