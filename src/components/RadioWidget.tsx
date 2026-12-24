import React, { useEffect, useState } from 'react';
import {
  Radio,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Volume2,
  Volume1,
  VolumeX,
  Music,
  Newspaper,
  Mic,
  Headphones,
  SkipForward,
  Power,
} from 'lucide-react';
import {
  RADIO_STATIONS,
  RADIO_STATION_LIST,
  RadioSegment,
  RadioStationId,
  getNextRadioStation,
  getPrevRadioStation,
} from '../game/types';

interface RadioWidgetProps {
  station: RadioStationId;
  volume: number; // 0..1
  soundEnabled: boolean;
  isPlayingPhase: boolean;
  onChangeStation: (station: RadioStationId) => void;
  onChangeVolume: (volume: number) => void;
}

function SegmentIcon({ kind }: { kind: RadioSegment['kind'] }) {
  if (kind === 'news') return <Newspaper className="w-3.5 h-3.5 text-sky-300 shrink-0" />;
  if (kind === 'interview') return <Mic className="w-3.5 h-3.5 text-rose-300 shrink-0" />;
  if (kind === 'dispatch') return <Headphones className="w-3.5 h-3.5 text-teal-300 shrink-0" />;
  return <Music className="w-3.5 h-3.5 text-emerald-300 shrink-0" />;
}

export const RadioWidget: React.FC<RadioWidgetProps> = ({
  station,
  volume,
  soundEnabled,
  isPlayingPhase,
  onChangeStation,
  onChangeVolume,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [segIdx, setSegIdx] = useState(0);
  const [lastNonZeroVol, setLastNonZeroVol] = useState(volume > 0 ? volume : 0.62);

  const spec = RADIO_STATIONS[station] ?? RADIO_STATIONS.turath;
  const activeAudio = isPlayingPhase && soundEnabled && station !== 'off' && volume > 0.01;
  const currentSeg = spec.segments[segIdx % spec.segments.length] ?? spec.segments[0];

  useEffect(() => {
    setSegIdx(0);
  }, [station]);

  useEffect(() => {
    if (volume > 0.02) {
      setLastNonZeroVol(volume);
    }
  }, [volume]);

  // Rotate songs, local news headlines, and interview topics periodically
  useEffect(() => {
    if (!isPlayingPhase || station === 'off' || spec.segments.length <= 1) return;
    const id = window.setInterval(() => {
      setSegIdx((prev) => (prev + 1) % spec.segments.length);
    }, 11500);
    return () => window.clearInterval(id);
  }, [isPlayingPhase, station, spec.segments.length]);

  const toggleMute = () => {
    if (volume > 0.02) {
      onChangeVolume(0);
    } else {
      onChangeVolume(lastNonZeroVol > 0.05 ? lastNonZeroVol : 0.62);
    }
  };

  const volPct = Math.round(volume * 100);

  return (
    <div className="pointer-events-auto relative flex flex-col items-end gap-2 select-none" dir="rtl">
      {expanded && (
        <div className="w-[300px] sm:w-[330px] rounded-2xl bg-[#101318]/94 border border-white/15 shadow-2xl overflow-hidden backdrop-blur-md">
          {/* Stereo Header / LCD Display */}
          <div className="px-3.5 py-2.5 bg-gradient-to-l from-[#171c24] to-[#11151b] border-b border-white/10">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className={`p-1.5 rounded-lg border ${spec.accentClass}`}>
                  <Radio className={`w-4 h-4 ${spec.textClass}`} />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-sm font-bold text-amber-400 tabular-nums leading-none">
                      {spec.freq}
                    </span>
                    <span className="text-[11px] font-bold text-white truncate">{spec.name}</span>
                  </div>
                  <div className="text-[10px] text-[#9aa3b2] truncate">{spec.genre}</div>
                </div>
              </div>
              <button
                onClick={() => setExpanded(false)}
                aria-label="طي الراديو"
                className="p-1.5 rounded-lg bg-white/8 hover:bg-white/15 text-[#c5cbd6] hover:text-white transition-colors"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>

            {/* Now Playing / Broadcast Ticker */}
            <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl bg-[#0b0e13] border border-white/10 px-2.5 py-2">
              <div className="flex items-start gap-2 min-w-0">
                <div className="mt-0.5">
                  <SegmentIcon kind={currentSeg.kind} />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-white truncate">{currentSeg.title}</div>
                  <div className="text-[10px] text-[#8f98a8] truncate">{currentSeg.subtitle}</div>
                </div>
              </div>
              {spec.segments.length > 1 && (
                <button
                  onClick={() => setSegIdx((prev) => (prev + 1) % spec.segments.length)}
                  title="الفقرة التالية"
                  className="p-1.5 rounded-lg bg-white/8 hover:bg-amber-400/20 text-[#c5cbd6] hover:text-amber-300 transition-colors shrink-0"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Station Selector Grid */}
          <div className="p-2.5 grid grid-cols-2 gap-1.5">
            {RADIO_STATION_LIST.map((st) => {
              const selected = st.id === station;
              return (
                <button
                  key={st.id}
                  onClick={() => onChangeStation(st.id)}
                  className={`flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-xl border text-right transition-all ${
                    selected
                      ? `${st.accentClass} text-white shadow`
                      : 'bg-white/[0.04] border-white/8 text-[#c5cbd6] hover:bg-white/[0.09] hover:text-white'
                  }`}
                >
                  <div className="min-w-0">
                    <div className={`text-[11px] font-bold truncate ${selected ? st.textClass : 'text-white'}`}>
                      {st.shortName}
                    </div>
                    <div className="text-[9px] text-[#8d96a6] tabular-nums">{st.freq}</div>
                  </div>
                  {st.id === 'off' ? (
                    <Power className={`w-3.5 h-3.5 shrink-0 ${selected ? 'text-white' : 'text-[#7c8596]'}`} />
                  ) : (
                    selected && (
                      <span className={`w-2 h-2 rounded-full shrink-0 ${st.barColorClass} ${activeAudio ? 'animate-pulse' : ''}`} />
                    )
                  )}
                </button>
              );
            })}
          </div>

          {/* Volume Control Slider */}
          <div className="px-3.5 py-2.5 bg-[#0c0f14] border-t border-white/10 space-y-1.5">
            <div className="flex items-center gap-2.5">
              <button
                onClick={toggleMute}
                aria-label={volPct === 0 ? 'رفع كتم الراديو' : 'كتم الراديو'}
                className="p-1.5 rounded-lg bg-white/8 hover:bg-white/15 text-amber-300 transition-colors shrink-0"
              >
                {volPct === 0 ? (
                  <VolumeX className="w-4 h-4 text-red-300" />
                ) : volPct < 45 ? (
                  <Volume1 className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>

              <div className="flex-1 flex items-center">
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={volPct}
                  aria-label="مستوى صوت الراديو"
                  onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
                  className="w-full h-1.5 accent-amber-400 cursor-pointer bg-white/15 rounded-full"
                />
              </div>

              <span className="w-9 text-left font-display text-xs font-bold text-amber-400 tabular-nums shrink-0">
                {volPct}%
              </span>
            </div>

            <div className="flex items-center justify-between text-[9px] text-[#7e8797]">
              <span>تغيير المحطة: [N] · كتم الراديو: [V]</span>
              {!soundEnabled && <span className="text-red-300 font-bold">الصوت العام مكتوم</span>}
            </div>
          </div>
        </div>
      )}

      {/* Compact Always-Accessible Radio Strip */}
      <div className="flex items-center gap-1 rounded-xl bg-[#121418]/88 border border-white/15 px-1.5 py-1 shadow-lg backdrop-blur-sm">
        <button
          onClick={() => onChangeStation(getPrevRadioStation(station))}
          title="المحطة السابقة"
          aria-label="المحطة السابقة"
          className="p-1.5 rounded-lg hover:bg-white/12 text-[#c5cbd6] hover:text-white transition-colors"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={() => setExpanded((prev) => !prev)}
          title="فتح لوحة الراديو والتحكم بالصوت"
          className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-white/10 transition-colors min-w-[128px] max-w-[195px]"
        >
          <div className="flex items-end gap-[2px] h-3.5 w-3.5 shrink-0 justify-center">
            {activeAudio ? (
              <>
                <span className={`w-[3px] h-2 rounded-sm ${spec.barColorClass} animate-pulse`} />
                <span className={`w-[3px] h-3.5 rounded-sm ${spec.barColorClass} animate-bounce`} />
                <span className={`w-[3px] h-2.5 rounded-sm ${spec.barColorClass} animate-pulse`} />
              </>
            ) : (
              <Radio className="w-3.5 h-3.5 text-[#8f98a8]" />
            )}
          </div>
          <div className="text-right min-w-0 flex-1">
            <div className="flex items-center gap-1.5 leading-none">
              <span className="font-display text-[11px] font-bold text-amber-400 tabular-nums shrink-0">
                {spec.freq}
              </span>
              <span className="text-[11px] font-bold text-white truncate">{spec.shortName}</span>
            </div>
            {!expanded && (
              <div className="text-[9px] text-[#9aa3b2] truncate mt-0.5 leading-tight">
                {currentSeg.title}
              </div>
            )}
          </div>
          {expanded ? (
            <ChevronDown className="w-3.5 h-3.5 text-[#9aa3b2] shrink-0" />
          ) : (
            <ChevronUp className="w-3.5 h-3.5 text-[#9aa3b2] shrink-0" />
          )}
        </button>

        <button
          onClick={() => onChangeStation(getNextRadioStation(station))}
          title="المحطة التالية (N)"
          aria-label="المحطة التالية"
          className="p-1.5 rounded-lg hover:bg-white/12 text-[#c5cbd6] hover:text-white transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={toggleMute}
          title={volPct === 0 ? 'تشغيل صوت الراديو (V)' : 'كتم الراديو (V)'}
          aria-label="كتم أو تشغيل صوت الراديو"
          className={`p-1.5 rounded-lg transition-colors ${
            volPct === 0 || station === 'off'
              ? 'bg-red-500/15 text-red-300 hover:bg-red-500/25'
              : 'bg-white/8 text-amber-300 hover:bg-white/15'
          }`}
        >
          {volPct === 0 || station === 'off' ? (
            <VolumeX className="w-3.5 h-3.5" />
          ) : (
            <Volume2 className="w-3.5 h-3.5" />
          )}
        </button>
      </div>
    </div>
  );
};
