import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Flame,
  Fuel,
  Lightbulb,
  Map as MapIcon,
  Megaphone,
  Monitor,
  Pause,
  Phone,
  Play,
  RotateCcw,
  Smartphone,
  Star,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
} from 'lucide-react';
import { DigitalGaugeCluster } from './components/DigitalGaugeCluster';
import { GarageMapModal } from './components/GarageMapModal';
import { FullRouteMapOverlay, LiveMinimap } from './components/LiveMinimap';
import { ManualShifter } from './components/ManualShifter';
import { PhoneModal } from './components/PhoneModal';
import { RadioWidget } from './components/RadioWidget';
import { SpeedMotionBlurOverlay } from './components/SpeedMotionBlurOverlay';
import { WindshieldWeatherOverlay } from './components/WindshieldWeatherOverlay';
import { TaxiGameEngine } from './game/engine';
import { loadSave, persistSave, resetSave } from './game/storage';
import {
  AUTO_TRANSMISSION_PREMIUM,
  calcInstallmentPlan,
  CITIES,
  CityId,
  DeviceMode,
  generateMissionBonus,
  generateRideRequests,
  getRouteBetween,
  getRoutesFrom,
  getUpgradeCost,
  HudSnapshot,
  LoanPaymentRecord,
  PASSENGER_TYPES,
  RadioStationId,
  RideRequest,
  SaveState,
  TimeOfDay,
  TransmissionMode,
  TripSummary,
  UpgradeKey,
  UPGRADES,
  VehicleId,
  VEHICLES,
  WeatherMode,
  getNextRadioStation,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  speedKmh: 0,
  gear: '1',
  transmissionMode: 'manual',
  manualGear: 1,
  clutchEngaged: false,
  engineStalled: false,
  rpmPct: 0.14,
  fuelPct: 100,
  isElectric: false,
  healthPct: 100,
  patiencePct: 100,
  progressPct: 0,
  distanceLeftMeters: 2100,
  elapsedSeconds: 0,
  cash: 260,
  debt: 0,
  passengers: 0,
  maxSeats: 4,
  passengerType: 'family',
  passengerName: '',
  passengerStage: 'waiting_origin',
  passengerStageProgress: 0,
  pickupBayDistance: 17,
  cameraMode: 'chase',
  headlightsOn: false,
  driftMode: false,
  driftingNow: false,
  driftScore: 0,
  hornActive: false,
  offRoad: false,
  nearFuelStation: false,
  nearPickupStop: false,
  pickupWaitingCount: 0,
  nearDropoffBay: false,
  policeNearby: false,
  policeAheadMeters: null,
  currentSpeedLimit: 60,
  collisions: 0,
  finesTotal: 0,
  redLightViolations: 0,
  checkpoint: {
    active: false,
    state: 'none',
    progress: 0,
    distanceAhead: 999,
    waitSecondsLeft: 0,
    fineRisk: false,
    hasDetour: false,
    name: '',
  },
  trafficLight: { active: false, color: 'green', distanceAhead: 999, secondsLeft: 0 },
  accident: null,
  toast: null,
  radioBanner: null,
  activeRouteLabel: '',
  bonusText: '',
  timeOfDay: 'morning',
  weather: 'clear',
  terrainTheme: 'mountains',
  inTunnel: false,
  turboPct: 100,
  turboActive: false,
  comboCount: 0,
  comboBanner: null,
  roadTokensCollected: 0,
  challenge: null,
  crashFlash: 0,
  cameraFlash: 0,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<TaxiGameEngine | null>(null);
  const saveRef = useRef<SaveState>(loadSave());

  const [save, setSave] = useState<SaveState>(() => saveRef.current);
  const [hud, setHud] = useState<HudSnapshot>({
    ...INITIAL_HUD,
    cash: saveRef.current.cash,
    debt: saveRef.current.debt,
  });
  const [modalOpen, setModalOpen] = useState<false | 'map' | 'fleet' | 'upgrades' | 'stats'>(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [fullMapOpen, setFullMapOpen] = useState(false);
  const [summary, setSummary] = useState<TripSummary | null>(null);
  const [failureInfo, setFailureInfo] = useState<{
    reason: 'out_of_fuel' | 'wrecked';
    distanceMeters: number;
    cashPenalty: number;
  } | null>(null);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  const updateSave = useCallback((updater: (prev: SaveState) => SaveState) => {
    setSave((prev) => {
      const next = updater(prev);
      saveRef.current = next;
      persistSave(next);
      engineRef.current?.syncEconomy(next.cash, next.debt);
      return next;
    });
  }, []);

  useEffect(() => {
    setIsTouchDevice(
      typeof window !== 'undefined' &&
        ('ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth < 860),
    );
  }, []);

  const lastRadioVolRef = useRef<number>(save.radioVolume > 0.05 ? save.radioVolume : 0.62);

  const handleChangeRadioStation = useCallback(
    (station: RadioStationId) => {
      engineRef.current?.audio.unlock();
      engineRef.current?.setRadioStation(station, true);
      updateSave((prev) => ({
        ...prev,
        radioStation: station,
        radioEnabled: station !== 'off',
      }));
    },
    [updateSave],
  );

  const handleChangeRadioVolume = useCallback(
    (volume: number) => {
      const clamped = Math.min(1, Math.max(0, volume));
      if (clamped > 0.05) lastRadioVolRef.current = clamped;
      engineRef.current?.audio.unlock();
      engineRef.current?.setRadioVolume(clamped);
      updateSave((prev) => ({ ...prev, radioVolume: clamped }));
    },
    [updateSave],
  );

  // Keyboard shortcuts [P] Phone, [M] Full Live Route Map, [N] Next Radio Station, [V] Mute Radio
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (e.repeat || modalOpen) return;
      if (k === 'p' && hud.phase === 'playing') {
        setFullMapOpen(false);
        setPhoneOpen((open) => !open);
      }
      if (k === 'm' && hud.phase === 'playing') {
        setPhoneOpen(false);
        setFullMapOpen((open) => !open);
      }
      if (k === 'n' && hud.phase === 'playing' && !phoneOpen) {
        const nextStation = getNextRadioStation(saveRef.current.radioStation);
        handleChangeRadioStation(nextStation);
      }
      if (k === 'v' && hud.phase === 'playing' && !phoneOpen) {
        const curVol = saveRef.current.radioVolume;
        handleChangeRadioVolume(curVol > 0.02 ? 0 : lastRadioVolRef.current);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hud.phase, modalOpen, phoneOpen, handleChangeRadioStation, handleChangeRadioVolume]);

  // Auto-save everything when user refreshes/switches tab/closes window
  useEffect(() => {
    const saveSnapshot = () => {
      if (engineRef.current && hud.phase === 'playing') {
        const next: SaveState = {
          ...saveRef.current,
          healthPct: Math.max(18, engineRef.current.getCurrentHealthPct()),
          fuelPct: 100,
        };
        saveRef.current = next;
        persistSave(next);
      } else {
        persistSave(saveRef.current);
      }
    };
    window.addEventListener('beforeunload', saveSnapshot);
    document.addEventListener('visibilitychange', saveSnapshot);
    return () => {
      window.removeEventListener('beforeunload', saveSnapshot);
      document.removeEventListener('visibilitychange', saveSnapshot);
    };
  }, [hud.phase]);

  useEffect(() => {
    if (!mountRef.current) return;
    const engine = new TaxiGameEngine(mountRef.current, {
      onHudUpdate: (snap) => setHud(snap),
      onTripComplete: (tripSummary) => {
        const fuelLeft = engine.getCurrentFuelPct();
        const healthLeft = engine.getCurrentHealthPct();
        setSummary(tripSummary);
        setPhoneOpen(false);
        updateSave((prev) => ({
          ...prev,
          cash: prev.cash + tripSummary.netCashAdded,
          debt: Math.max(0, prev.debt - tripSummary.debtPaid),
          currentCity: tripSummary.route.to,
          fuelPct: 100,
          healthPct: Math.max(18, healthLeft),
          completedTrips: prev.completedTrips + 1,
          totalEarned: prev.totalEarned + tripSummary.totalEarned,
          totalKm: prev.totalKm + tripSummary.route.displayKm,
          bestTip: Math.max(prev.bestTip, tripSummary.comfortTip),
          ratingSum: prev.ratingSum + tripSummary.ratingStars,
          ratingCount: prev.ratingCount + 1,
        }));
      },
      onTripFailed: (reason, stats) => {
        setFailureInfo({ reason, ...stats });
        updateSave((prev) => ({
          ...prev,
          cash: Math.max(0, prev.cash - stats.cashPenalty),
          fuelPct: reason === 'out_of_fuel' ? 35 : Math.max(20, engine.getCurrentFuelPct()),
          healthPct: reason === 'wrecked' ? 45 : Math.max(25, engine.getCurrentHealthPct()),
        }));
      },
      onRefuelPurchase: (cost) => {
        if (saveRef.current.cash < cost) return false;
        updateSave((prev) => ({ ...prev, cash: prev.cash - cost, fuelPct: 100 }));
        return true;
      },
      onFineIssued: (amount) => {
        const curCash = saveRef.current.cash;
        const paidFromCash = Math.min(curCash, amount);
        const addedToDebt = amount - paidFromCash;
        updateSave((prev) => ({
          ...prev,
          cash: Math.max(0, prev.cash - paidFromCash),
          debt: prev.debt + addedToDebt,
        }));
        return { paidFromCash, addedToDebt };
      },
      onCashCredit: (amount) => {
        updateSave((prev) => ({ ...prev, cash: prev.cash + amount }));
      },
      onCashDebit: (amount) => {
        if (saveRef.current.cash < amount) return false;
        updateSave((prev) => ({ ...prev, cash: prev.cash - amount }));
        return true;
      },
      onComputeLoanPayments: (maxAvailable) => {
        let remainingBudget = maxAvailable;
        let totalPaid = 0;
        const records: LoanPaymentRecord[] = [];
        const updatedLoans = saveRef.current.vehicleLoans
          .map((loan) => {
            if (remainingBudget <= 0 || loan.remainingBalance <= 0) return loan;
            const due = Math.min(loan.installmentAmount, loan.remainingBalance, remainingBudget);
            remainingBudget -= due;
            totalPaid += due;
            const nextBalance = Math.max(0, loan.remainingBalance - due);
            const nextTrips = nextBalance <= 0 ? 0 : Math.max(0, loan.tripsRemaining - 1);
            records.push({
              vehicleId: loan.vehicleId,
              vehicleName: VEHICLES[loan.vehicleId].name,
              amount: due,
              tripsRemaining: nextTrips,
            });
            return { ...loan, remainingBalance: nextBalance, tripsRemaining: nextTrips };
          })
          .filter((loan) => loan.remainingBalance > 0);
        updateSave((prev) => ({ ...prev, vehicleLoans: updatedLoans }));
        return { totalPaid, records };
      },
    });
    engineRef.current = engine;
    engine.setSoundEnabled(saveRef.current.soundEnabled);
    engine.setRadioStation(saveRef.current.radioStation, false);
    engine.setRadioVolume(saveRef.current.radioVolume);
    engine.applyCustomization(
      saveRef.current.licensePlateText,
      saveRef.current.licensePlateStyle,
      saveRef.current.windshieldCharm,
    );
    const initVehicle = VEHICLES[saveRef.current.selectedVehicle];
    const initTx: TransmissionMode = initVehicle.isElectric
      ? 'auto'
      : (saveRef.current.vehicleTransmissions[initVehicle.id] ?? initVehicle.transmission);
    engine.loadShowcase(
      initVehicle,
      saveRef.current.upgrades,
      saveRef.current.timeOfDay,
      saveRef.current.weather,
      initTx,
    );

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [updateSave]);

  const startRoute = useCallback(
    (
      toCity: CityId,
      timeOfDay: TimeOfDay = saveRef.current.timeOfDay,
      weather: WeatherMode = saveRef.current.weather,
      req?: RideRequest,
      fromCityOverride?: CityId,
    ) => {
      const s = saveRef.current;
      const origin = fromCityOverride ?? req?.from ?? s.currentCity;
      const route = getRouteBetween(origin, toCity) ?? getRoutesFrom(origin)[0];
      if (!route || !engineRef.current) return;
      const vehicle = VEHICLES[s.selectedVehicle];
      const bonus = req?.bonus ?? generateMissionBonus(route, timeOfDay, vehicle, s.completedTrips);

      setSummary(null);
      setFailureInfo(null);
      setModalOpen(false);
      setPhoneOpen(false);
      setFullMapOpen(false);
      updateSave((prev) => ({ ...prev, currentCity: origin, fuelPct: 100, timeOfDay, weather }));

      // Unlock audio & play dispatch squelch only when tuned to dispatch channel
      engineRef.current.audio.unlock();
      if (s.radioStation === 'dispatch') {
        engineRef.current.audio.playRadioChatter();
      }

      const txMode: TransmissionMode = vehicle.isElectric
        ? 'auto'
        : (s.vehicleTransmissions[vehicle.id] ?? vehicle.transmission);

      engineRef.current.startTrip(
        {
          route,
          timeOfDay,
          weather,
          passengers: req?.passengers ?? vehicle.seats,
          passengerType: req?.passengerType ?? 'family',
          passengerName: req?.passengerName ?? 'ركاب الخط',
          fareOverride: req?.fare,
          bonus,
          specialBonusTitle: req?.specialBonusTitle ?? PASSENGER_TYPES.family.specialBonusTitle,
          specialBonusReward: req?.specialBonusReward ?? Math.round((req?.fare ?? route.baseFare) * PASSENGER_TYPES.family.specialBonusPct),
          isEndless: true,
        },
        vehicle,
        s.upgrades,
        100,
        s.healthPct,
        s.cash,
        s.debt,
        txMode,
      );
    },
    [updateSave],
  );

  const quickStart = useCallback(() => {
    const target = saveRef.current.unlockedCities.find((c) => c !== saveRef.current.currentCity) ?? 'ramallah';
    startRoute(target, saveRef.current.timeOfDay, saveRef.current.weather);
  }, [startRoute]);

  const toggleSound = () => {
    const next = !saveRef.current.soundEnabled;
    engineRef.current?.setSoundEnabled(next);
    updateSave((prev) => ({ ...prev, soundEnabled: next }));
  };

  const openModal = (tab: 'map' | 'fleet' | 'upgrades' | 'stats') => {
    setPhoneOpen(false);
    if (hud.phase === 'playing') engineRef.current?.setPaused(true);
    setModalOpen(tab);
  };

  const closeModal = () => {
    setModalOpen(false);
    if (hud.phase === 'paused') engineRef.current?.setPaused(false);
  };

  const isMobileMode = save.deviceMode === 'mobile';

  const setDeviceMode = useCallback(
    (mode: DeviceMode) => {
      engineRef.current?.setMobilePerfProfile(mode === 'mobile');
      updateSave((prev) => ({
        ...prev,
        deviceMode: mode,
        touchControls: mode === 'mobile' ? 'on' : 'off',
      }));
    },
    [updateSave],
  );

  const makeTouchHandlers = (
    patchKey: 'left' | 'right' | 'brake' | 'throttle' | 'turbo' | 'horn',
  ) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore if unsupported
      }
      engineRef.current?.setTouchInput({ [patchKey]: true });
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      engineRef.current?.setTouchInput({ [patchKey]: false });
    },
    onPointerCancel: () => {
      engineRef.current?.setTouchInput({ [patchKey]: false });
    },
    onLostPointerCapture: () => {
      engineRef.current?.setTouchInput({ [patchKey]: false });
    },
    onContextMenu: (e: React.MouseEvent<HTMLButtonElement>) => {
      e.preventDefault();
    },
  });

  const showTouch =
    hud.phase === 'playing' &&
    !modalOpen &&
    !phoneOpen &&
    !fullMapOpen &&
    (isMobileMode || save.touchControls === 'on' || (save.touchControls === 'auto' && isTouchDevice));

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#121418] text-[#f5f2eb]" dir="rtl">
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Advanced Weather Screen VFX: windshield raindrops, wipers, mist wisps & mountain dust */}
      <WindshieldWeatherOverlay
        weather={hud.weather}
        timeOfDay={hud.timeOfDay}
        terrainTheme={hud.terrainTheme}
        cameraMode={hud.cameraMode}
        speedKmh={hud.speedKmh}
        inTunnel={hud.inTunnel}
        isPlaying={hud.phase === 'playing'}
      />
      <SpeedMotionBlurOverlay
        speedKmh={hud.speedKmh}
        turboActive={hud.turboActive}
        inTunnel={hud.inTunnel}
        isPlaying={hud.phase === 'playing'}
      />

      {/* Impact & Speed-Camera Screen Flashes */}
      {hud.crashFlash > 0.02 && (
        <div
          className="fixed inset-0 z-15 pointer-events-none bg-red-600"
          style={{ opacity: hud.crashFlash * 0.38 }}
        />
      )}
      {hud.cameraFlash > 0.02 && (
        <div
          className="fixed inset-0 z-15 pointer-events-none bg-white"
          style={{ opacity: hud.cameraFlash * 0.55 }}
        />
      )}

      {/* TITLE SCREEN OVERLAY */}
      {hud.phase === 'title' && !modalOpen && !phoneOpen && (
        <div className="absolute inset-0 z-20 flex flex-col justify-between p-6 sm:p-10 pointer-events-none bg-gradient-to-t from-black/80 via-black/22 to-black/38">
          <div className="flex items-center justify-between pointer-events-auto">
            <div className="text-sm font-bold text-white/95">
              جنين · طوباس · طولكرم · نابلس · قلقيلية · رام الله · بيت لحم · الخليل
            </div>
            <div className="flex items-center gap-3">
              {save.debt > 0 && (
                <span className="text-xs font-bold text-red-300 tabular-nums">دين: {save.debt} ₪</span>
              )}
              <span className="font-display text-base font-bold text-amber-400 tabular-nums">
                {save.cash} ₪
              </span>
              <button
                onClick={toggleSound}
                aria-label="الصوت"
                className="p-2 rounded-lg bg-[#121418]/85 border border-white/15 text-white hover:bg-[#1e222b]"
              >
                {save.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="max-w-xl pointer-events-auto">
            <h1 className="font-display text-5xl sm:text-6xl font-bold text-white leading-tight drop-shadow">
              على الخط
            </h1>
            <p className="mt-2.5 text-sm sm:text-lg text-[#ebe8e1] leading-relaxed">
              قُد التاكسي بين جبال الضفة، التزم بالإشارات ودوريات الشرطة، خذ طلبات الركاب وافتح المدن الجديدة، واشحن أو عبّئ بالمحطات.
            </p>

            {/* Pre-start Device Selector: Smartphone vs PC */}
            <div className="mt-4">
              <div className="text-xs font-bold text-white/80 mb-2">اختر نوع جهازك قبل البدء:</div>
              <div className="grid grid-cols-2 gap-2.5 max-w-md">
                <button
                  type="button"
                  onClick={() => setDeviceMode('mobile')}
                  className={`flex items-center gap-2.5 p-3 rounded-xl border text-right transition-all ${
                    isMobileMode
                      ? 'bg-amber-400/20 border-amber-400 text-white shadow-lg'
                      : 'bg-[#12161d]/85 border-white/15 text-white/75 hover:border-white/35'
                  }`}
                >
                  <Smartphone className={`w-6 h-6 shrink-0 ${isMobileMode ? 'text-amber-400' : 'text-white/60'}`} />
                  <div className="min-w-0">
                    <div className="text-sm font-bold leading-tight">هاتف ذكي</div>
                    <div className="text-[11px] text-white/70 truncate">لمس سلس وعدادات مبسّطة</div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setDeviceMode('desktop')}
                  className={`flex items-center gap-2.5 p-3 rounded-xl border text-right transition-all ${
                    !isMobileMode
                      ? 'bg-amber-400/20 border-amber-400 text-white shadow-lg'
                      : 'bg-[#12161d]/85 border-white/15 text-white/75 hover:border-white/35'
                  }`}
                >
                  <Monitor className={`w-6 h-6 shrink-0 ${!isMobileMode ? 'text-amber-400' : 'text-white/60'}`} />
                  <div className="min-w-0">
                    <div className="text-sm font-bold leading-tight">حاسوب</div>
                    <div className="text-[11px] text-white/70 truncate">كيبورد وواجهة كاملة</div>
                  </div>
                </button>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                onClick={quickStart}
                className="px-7 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.99] text-[#121418] font-display text-lg font-bold shadow-lg transition-all"
              >
                ابدأ القيادة الآن
              </button>
              <button
                onClick={() => openModal('map')}
                className="flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#161a22]/90 hover:bg-[#222834] border border-white/18 text-white font-semibold transition-colors"
              >
                <MapIcon className="w-4 h-4 text-amber-400" />
                <span>الطلبات والخريطة والمتجر</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ACTIVE DRIVING HUD */}
      {hud.phase === 'playing' && (
        <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
          {/* Top Bar */}
          <div className="flex items-start justify-between gap-3">
            <div
              className={`flex flex-col gap-1 bg-[#121418]/86 border border-white/12 rounded-xl pointer-events-auto ${
                isMobileMode ? 'px-2.5 py-1.5 min-w-[162px] max-w-[54vw]' : 'px-3.5 py-2 min-w-[210px] sm:min-w-[290px]'
              }`}
            >
              <div className={`flex items-center justify-between gap-2 font-bold text-white ${isMobileMode ? 'text-[11px]' : 'text-xs sm:text-sm'}`}>
                <span className="truncate">{hud.activeRouteLabel}</span>
                <span className="tabular-nums text-amber-400 whitespace-nowrap">{hud.distanceLeftMeters} م</span>
              </div>
              <div className="h-1.5 w-full bg-white/12 rounded-full overflow-hidden">
                <div className="h-full bg-amber-400 transition-all duration-150" style={{ width: `${hud.progressPct}%` }} />
              </div>
              {!isMobileMode ? (
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#aeb5c2]">
                  <span>الزمن: <span className="tabular-nums text-white">{formatTime(hud.elapsedSeconds)}</span></span>
                  <span className={`font-bold ${PASSENGER_TYPES[hud.passengerType].badgeTextClass} truncate`}>
                    {PASSENGER_TYPES[hud.passengerType].icon} {PASSENGER_TYPES[hud.passengerType].label}
                  </span>
                  <span className="text-amber-300 font-bold tabular-nums shrink-0">
                    {hud.passengers}/{hud.maxSeats}
                  </span>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2 text-[10px] text-[#aeb5c2]">
                  <span className="tabular-nums text-white">{formatTime(hud.elapsedSeconds)}</span>
                  <span className="text-amber-300 font-bold tabular-nums shrink-0">
                    ركاب: {hud.passengers}/{hud.maxSeats}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5 pointer-events-auto">
              {hud.debt > 0 && (
                <div className="hidden sm:block bg-[#2a1617]/92 border border-red-400/40 rounded-xl px-2.5 py-2 text-xs font-bold text-red-300 tabular-nums whitespace-nowrap">
                  دين: {hud.debt} ₪
                </div>
              )}
              <div className="bg-[#121418]/86 border border-white/12 rounded-xl px-3.5 py-2 font-display text-base font-bold text-amber-400 tabular-nums whitespace-nowrap">
                {hud.cash} ₪
              </div>
              <button
                onClick={() => setPhoneOpen(true)}
                aria-label="الهاتف"
                title="الهاتف للطوارئ والشرطة (P)"
                className={`p-2.5 rounded-xl border transition-colors ${
                  hud.accident && !hud.accident.reportedPolice
                    ? 'bg-red-500 text-white border-red-300'
                    : 'bg-[#121418]/86 border-white/12 text-white hover:bg-[#1e232c]'
                }`}
              >
                <Phone className="w-4 h-4" />
              </button>
              <button
                onClick={() => openModal('map')}
                aria-label="الخريطة"
                className="p-2.5 rounded-xl bg-[#121418]/86 border border-white/12 text-white hover:bg-[#1e232c]"
              >
                <MapIcon className="w-4 h-4" />
              </button>
              <button
                onClick={() => engineRef.current?.setPaused(true)}
                aria-label="إيقاف مؤقت"
                className="p-2.5 rounded-xl bg-[#121418]/86 border border-white/12 text-white hover:bg-[#1e232c]"
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Center-top contextual alerts: Traffic Light, Checkpoint, Police, Drop-off, Refuel, Toast */}
          <div className="flex flex-col items-center gap-2 mt-2">
            {hud.trafficLight.active && (
              <div className="flex items-center gap-3 bg-[#121418]/90 border border-white/15 rounded-xl px-4 py-1.5 text-xs font-bold shadow">
                <div className="flex items-center gap-1.5">
                  <span className={`w-3.5 h-3.5 rounded-full ${hud.trafficLight.color === 'red' ? 'bg-red-500' : 'bg-white/15'}`} />
                  <span className={`w-3.5 h-3.5 rounded-full ${hud.trafficLight.color === 'yellow' ? 'bg-amber-400' : 'bg-white/15'}`} />
                  <span className={`w-3.5 h-3.5 rounded-full ${hud.trafficLight.color === 'green' ? 'bg-emerald-400' : 'bg-white/15'}`} />
                </div>
                <span className={hud.trafficLight.color === 'red' ? 'text-red-300' : 'text-white'}>
                  إشارة مرور ({hud.trafficLight.distanceAhead} م) · {hud.trafficLight.secondsLeft} ث
                </span>
              </div>
            )}

            {hud.checkpoint.active && (
              <div
                className={`rounded-xl px-4 py-2.5 min-w-[240px] text-center shadow-lg border ${
                  hud.checkpoint.state === 'open'
                    ? 'bg-[#102418]/92 border-emerald-400/55'
                    : 'bg-[#1b1414]/92 border-red-400/50'
                }`}
              >
                <div className={`text-sm font-bold ${hud.checkpoint.state === 'open' ? 'text-emerald-300' : 'text-red-300'}`}>
                  {hud.checkpoint.name} · {hud.checkpoint.distanceAhead} م
                </div>
                {hud.checkpoint.state === 'open' ? (
                  <div className="text-xs text-emerald-100 mt-0.5">
                    حاجز مفتوح وخالي اليوم — عبور حر بدون انتظار!
                  </div>
                ) : hud.checkpoint.state === 'waiting' ? (
                  <div className="mt-1.5">
                    <div className="text-xs text-amber-200 mb-1">
                      جارٍ التفتيش... {hud.checkpoint.waitSecondsLeft.toFixed(1)} ث
                    </div>
                    <div className="h-2 bg-white/15 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-400 transition-all duration-100" style={{ width: `${Math.round(hud.checkpoint.progress * 100)}%` }} />
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-white/90 mt-0.5">
                    حركة السير نشطة على الحاجز — قف لدورك أو خذ التحويلة الترابية يميناً
                  </div>
                )}
              </div>
            )}

            {hud.passengerStage === 'waiting_origin' && (
              <div
                className={`px-4 py-2 rounded-xl font-bold text-xs sm:text-sm shadow-lg border ${
                  hud.pickupBayDistance < -12
                    ? 'bg-[#2a1919]/92 border-red-400/55 text-red-200'
                    : 'bg-[#0e241b]/92 border-emerald-400/60 text-emerald-200'
                }`}
              >
                {hud.pickupBayDistance < -12
                  ? 'تجاوزت المجمع — ارجع للخلف قليلاً لتحميل الركاب!'
                  : hud.pickupBayDistance > 5
                    ? `الركاب ينتظرون في المجمع (${hud.pickupBayDistance} م) — تقدّم وقف لتحميلهم!`
                    : 'قف هنا الآن لصعود الركاب إلى السيارة!'}
              </div>
            )}

            {(hud.passengerStage === 'boarding_origin' || hud.passengerStage === 'boarding_roadside') && (
              <div className="px-4 py-2.5 rounded-xl bg-[#0e241b]/94 border border-emerald-400/60 shadow-lg min-w-[235px]">
                <div className="flex items-center justify-between gap-3 text-xs font-bold text-emerald-200 mb-1.5">
                  <span>جارٍ صعود الركاب إلى السيارة...</span>
                  <span className="tabular-nums text-white">
                    {hud.passengers}/{hud.maxSeats}
                  </span>
                </div>
                <div className="h-2 bg-white/15 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-100"
                    style={{ width: `${Math.round(hud.passengerStageProgress * 100)}%` }}
                  />
                </div>
              </div>
            )}

            {hud.passengerStage === 'alighting_dropoff' && (
              <div className="px-4 py-2.5 rounded-xl bg-[#27200e]/94 border border-amber-400/65 shadow-lg min-w-[235px]">
                <div className="flex items-center justify-between gap-3 text-xs font-bold text-amber-200 mb-1.5">
                  <span>جارٍ نزول الركاب في المجمع...</span>
                  <span className="tabular-nums text-white">
                    {hud.passengers}
                  </span>
                </div>
                <div className="h-2 bg-white/15 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-all duration-100"
                    style={{ width: `${Math.round(hud.passengerStageProgress * 100)}%` }}
                  />
                </div>
              </div>
            )}

            {hud.nearDropoffBay && hud.passengerStage === 'carrying' && (
              <div className="px-4 py-2 rounded-xl bg-amber-400 text-[#121418] font-bold text-sm shadow-lg">
                مجمع تنزيل الركاب أمامك — خفف السرعة للتوقف!
              </div>
            )}

            {hud.nearFuelStation && (
              <button
                onClick={() => engineRef.current?.refuelAtStation()}
                className="pointer-events-auto flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#121418] font-bold text-sm shadow-lg transition-colors"
              >
                {hud.isElectric ? <Zap className="w-4 h-4" /> : <Fuel className="w-4 h-4" />}
                <span>{hud.isElectric ? 'اشحن البطارية هنا [R]' : 'عبّئ بنزين هنا [R]'}</span>
              </button>
            )}

            {hud.policeAheadMeters !== null ? (
              <div className="flex items-center gap-2 px-4 py-1.5 rounded-xl bg-[#101c3a]/95 border-2 border-blue-400/80 text-xs sm:text-sm font-bold text-white shadow-lg">
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
                <span>دورية شرطة أمامك — {hud.policeAheadMeters} م</span>
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-blue-400 animate-pulse" />
              </div>
            ) : hud.policeNearby && !hud.toast ? (
              <div className="px-3.5 py-1 rounded-lg bg-[#162038]/90 border border-sky-400/40 text-xs font-bold text-sky-200">
                دورية شرطة قريبة — انتبه للأضواء والسرعة
              </div>
            ) : null}

            {hud.comboBanner && (
              <div className="px-4 py-1.5 rounded-xl bg-amber-400 text-[#121418] font-display text-sm font-black shadow-lg border border-white/40">
                {hud.comboBanner}
              </div>
            )}

            {hud.challenge && (
              <div className="px-4 py-2 rounded-xl bg-[#0e1b2a]/92 border border-sky-400/60 shadow-lg min-w-[230px]">
                <div className="flex items-center justify-between gap-3 text-xs font-bold">
                  <span className="text-sky-300">{hud.challenge.title}</span>
                  <span className="tabular-nums text-amber-300">+{hud.challenge.reward} ₪</span>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="flex-1 h-1.5 bg-white/15 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-sky-400 transition-all duration-100"
                      style={{
                        width: `${Math.min(100, Math.round((hud.challenge.progress / Math.max(1, hud.challenge.target)) * 100))}%`,
                      }}
                    />
                  </div>
                  <span className="text-[11px] font-bold text-white/90 tabular-nums">
                    {Math.ceil(hud.challenge.secondsLeft)}ث
                  </span>
                </div>
              </div>
            )}

            {hud.driftingNow && (
              <div className="px-4 py-1 rounded-lg bg-amber-500/90 text-[#121418] font-display text-sm font-bold tabular-nums">
                تفحيط! نقاط: {hud.driftScore}
              </div>
            )}

            {hud.nearPickupStop && (
              <div className="px-3.5 py-1.5 rounded-xl bg-teal-400 text-[#0c1415] font-bold text-xs sm:text-sm shadow-lg animate-pulse">
                موقف ركاب أمامك ({hud.pickupWaitingCount}) — هدئ واقترب لليمين لتحميلهم!
              </div>
            )}

            {hud.radioBanner && (
              <div className="px-4 py-1.5 rounded-xl bg-[#101c1a]/92 border border-emerald-400/35 text-xs font-bold text-emerald-200 shadow">
                {hud.radioBanner}
              </div>
            )}

            {hud.toast && !hud.checkpoint.active && (
              <div
                className={`px-4 py-2 rounded-xl border text-xs sm:text-sm font-bold shadow ${
                  hud.toast.tone === 'warn'
                    ? 'bg-[#2a1919]/92 border-red-400/45 text-red-200'
                    : hud.toast.tone === 'good'
                      ? 'bg-[#12271e]/92 border-emerald-400/45 text-emerald-200'
                      : 'bg-[#121418]/88 border-white/15 text-white'
                }`}
              >
                {hud.toast.text}
              </div>
            )}
          </div>

          <div className="flex-1 flex items-end justify-between gap-3 mb-2">
            {!fullMapOpen && !modalOpen && !phoneOpen && (
              <>
                <div className={`flex flex-col items-start gap-1.5 ${isMobileMode ? 'scale-[0.82] origin-bottom-left' : ''}`}>
                  <LiveMinimap
                    getData={() => engineRef.current?.getLiveMapData() ?? null}
                    onExpand={() => setFullMapOpen(true)}
                  />
                  {!showTouch && (
                    <ManualShifter
                      transmissionMode={hud.transmissionMode}
                      manualGear={hud.manualGear}
                      displayGear={hud.gear}
                      clutchEngaged={hud.clutchEngaged}
                      engineStalled={hud.engineStalled}
                      isTouch={false}
                      onShiftGear={(g) => engineRef.current?.setManualGear(g)}
                      onShiftUp={() => engineRef.current?.shiftGearUp()}
                      onShiftDown={() => engineRef.current?.shiftGearDown()}
                      onClutchHold={(held) => engineRef.current?.setClutchHeld(held)}
                      onClutchTapPulse={() => engineRef.current?.tapClutchPulse()}
                      onRestartEngine={() => engineRef.current?.restartStalledEngine()}
                    />
                  )}
                </div>
                <div className={`flex flex-col items-end gap-1.5 ${isMobileMode ? 'scale-[0.86] origin-bottom-right' : ''}`}>
                  {!isMobileMode && (
                    <RadioWidget
                      station={save.radioStation}
                      volume={save.radioVolume}
                      soundEnabled={save.soundEnabled}
                      isPlayingPhase={hud.phase === 'playing'}
                      onChangeStation={handleChangeRadioStation}
                      onChangeVolume={handleChangeRadioVolume}
                    />
                  )}
                  {showTouch && (
                    <ManualShifter
                      transmissionMode={hud.transmissionMode}
                      manualGear={hud.manualGear}
                      displayGear={hud.gear}
                      clutchEngaged={hud.clutchEngaged}
                      engineStalled={hud.engineStalled}
                      isTouch={true}
                      onShiftGear={(g) => engineRef.current?.setManualGear(g)}
                      onShiftUp={() => engineRef.current?.shiftGearUp()}
                      onShiftDown={() => engineRef.current?.shiftGearDown()}
                      onClutchHold={(held) => engineRef.current?.setClutchHeld(held)}
                      onClutchTapPulse={() => engineRef.current?.tapClutchPulse()}
                      onRestartEngine={() => engineRef.current?.restartStalledEngine()}
                    />
                  )}
                </div>
              </>
            )}
          </div>

          {/* Ergonomic Smooth Multi-Touch Controls (zero-stick pointer capture) */}
          {showTouch && (
            <div className="flex items-end justify-between gap-3 mb-1.5 pointer-events-none select-none touch-none">
              <div className="flex items-center gap-2.5 pointer-events-auto">
                <button
                  type="button"
                  {...makeTouchHandlers('right')}
                  aria-label="يمين"
                  className="w-[68px] h-[68px] rounded-2xl bg-[#121418]/78 border-2 border-white/22 flex items-center justify-center text-white touch-none select-none active:scale-95 active:bg-amber-400 active:text-[#121418] transition-transform duration-75 shadow-lg"
                >
                  <ChevronRight className="w-9 h-9" />
                </button>
                <button
                  type="button"
                  {...makeTouchHandlers('left')}
                  aria-label="يسار"
                  className="w-[68px] h-[68px] rounded-2xl bg-[#121418]/78 border-2 border-white/22 flex items-center justify-center text-white touch-none select-none active:scale-95 active:bg-amber-400 active:text-[#121418] transition-transform duration-75 shadow-lg"
                >
                  <ChevronLeft className="w-9 h-9" />
                </button>
              </div>
              <div className="flex items-end gap-2.5 pointer-events-auto">
                <button
                  type="button"
                  {...makeTouchHandlers('brake')}
                  className="w-[62px] h-[66px] rounded-2xl bg-[#2a1717]/84 border-2 border-red-400/45 font-bold text-xs text-red-100 touch-none select-none active:scale-95 active:bg-red-500 active:text-white transition-transform duration-75 shadow-lg"
                >
                  فرامل
                </button>
                <button
                  type="button"
                  {...makeTouchHandlers('throttle')}
                  className="w-[78px] h-[82px] rounded-2xl bg-amber-400/92 border-2 border-amber-200/60 font-display font-bold text-base text-[#121418] touch-none select-none active:scale-95 active:bg-amber-300 transition-transform duration-75 shadow-lg"
                >
                  دعسة
                </button>
              </div>
            </div>
          )}

          {/* Bottom Cockpit HUD (compact & minimal on Smartphone mode!) */}
          <div
            className={`flex items-center justify-between gap-2 bg-[#0e1116]/90 border border-white/14 rounded-2xl pointer-events-auto shadow-2xl ${
              isMobileMode ? 'px-2.5 py-1.5 flex-nowrap' : 'flex-wrap px-3 sm:px-4 py-2 sm:gap-3'
            }`}
          >
            <DigitalGaugeCluster
              getLiveState={() => engineRef.current?.getLiveClusterState() ?? null}
              fallbackSpeedKmh={hud.speedKmh}
              fallbackSpeedLimit={hud.currentSpeedLimit}
              fallbackGear={hud.gear}
              fallbackRpmPct={hud.rpmPct}
              fallbackTurboPct={hud.turboPct}
              fallbackTurboActive={hud.turboActive}
              fallbackFuelPct={hud.fuelPct}
              fallbackHealthPct={hud.healthPct}
              fallbackPatiencePct={hud.patiencePct}
              isElectric={hud.isElectric}
              compact={isMobileMode}
            />

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                {...makeTouchHandlers('turbo')}
                title="تيربو / نيترو (N أو Ctrl)"
                className={`flex items-center gap-1 p-2 rounded-lg text-xs font-bold touch-none select-none transition-colors ${
                  hud.turboActive
                    ? 'bg-sky-400 text-[#121418]'
                    : hud.turboPct > 15
                      ? 'bg-sky-500/25 hover:bg-sky-500/40 text-sky-200 border border-sky-400/40'
                      : 'bg-white/8 text-white/40'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                {!isMobileMode && <span className="hidden md:inline">تيربو</span>}
              </button>
              {!isMobileMode && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.toggleDriftMode()}
                  title="وضع التفحيط (F)"
                  className={`flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                    hud.driftMode ? 'bg-orange-500 text-white' : 'bg-white/8 hover:bg-white/15 text-[#d1d5db]'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">تفحيط</span>
                </button>
              )}
              <button
                type="button"
                {...makeTouchHandlers('horn')}
                title="زامور (H)"
                className="p-2 rounded-lg bg-white/8 hover:bg-amber-400/25 text-white touch-none select-none transition-colors"
              >
                <Megaphone className="w-4 h-4 text-amber-300" />
              </button>
              <button
                onClick={() => engineRef.current?.toggleHeadlights()}
                title="الأضواء (L)"
                className={`p-2 rounded-lg transition-colors ${
                  hud.headlightsOn ? 'bg-amber-400 text-[#121418]' : 'bg-white/8 hover:bg-white/15 text-white'
                }`}
              >
                <Lightbulb className="w-4 h-4" />
              </button>
              <button
                onClick={() => engineRef.current?.cycleCamera()}
                title="تغيير الكاميرا / الداخلية (C)"
                className={`p-2 rounded-lg transition-colors ${
                  hud.cameraMode === 'interior' ? 'bg-sky-400 text-[#121418]' : 'bg-white/8 hover:bg-white/15 text-white'
                }`}
              >
                <Camera className="w-4 h-4" />
              </button>
              <button
                onClick={toggleSound}
                title="كتم/تشغيل الصوت"
                className="p-2 rounded-lg bg-white/8 hover:bg-white/15 text-white transition-colors"
              >
                {save.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PAUSED OVERLAY */}
      {hud.phase === 'paused' && !modalOpen && !phoneOpen && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/68 p-4">
          <div className="w-full max-w-sm bg-[#161a22] border border-white/12 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-white">استراحة مؤقتة</h2>
            <p className="text-xs text-[#a1a9b8]">
              {hud.activeRouteLabel} · تبقى {hud.distanceLeftMeters} م
            </p>
            <div className="flex flex-col gap-2.5 pt-2">
              <button
                onClick={() => engineRef.current?.setPaused(false)}
                className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#121418] font-bold"
              >
                <Play className="w-4 h-4" />
                <span>متابعة القيادة</span>
              </button>
              <button
                onClick={() => setPhoneOpen(true)}
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/35 text-sky-200 font-semibold text-sm"
              >
                <Phone className="w-4 h-4" />
                <span>فتح الهاتف للطوارئ والخدمات</span>
              </button>
              <button
                onClick={() => setModalOpen('map')}
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-sm"
              >
                <MapIcon className="w-4 h-4 text-amber-400" />
                <span>الخريطة والمتجر</span>
              </button>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setDeviceMode('mobile')}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-xl border text-xs font-bold transition-colors ${
                    isMobileMode
                      ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                      : 'bg-white/5 border-white/12 text-[#aeb5c2] hover:text-white'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>وضع الهاتف</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeviceMode('desktop')}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-xl border text-xs font-bold transition-colors ${
                    !isMobileMode
                      ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                      : 'bg-white/5 border-white/12 text-[#aeb5c2] hover:text-white'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>وضع الحاسوب</span>
                </button>
              </div>
              <button
                onClick={() => {
                  const v = VEHICLES[save.selectedVehicle];
                  const tx: TransmissionMode = v.isElectric
                    ? 'auto'
                    : (save.vehicleTransmissions[v.id] ?? v.transmission);
                  engineRef.current?.loadShowcase(v, save.upgrades, save.timeOfDay, save.weather, tx);
                }}
                className="w-full py-2 rounded-xl text-sm text-[#aeb5c2] hover:text-white hover:bg-white/5"
              >
                العودة للشاشة الرئيسية
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TRIP SUMMARY OVERLAY */}
      {hud.phase === 'summary' && summary && !modalOpen && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md bg-[#161a22] border border-white/12 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="text-center">
              <div className="text-xs font-bold text-emerald-400">تم تنزيل الركاب بالمحطة بنجاح</div>
              <h2 className="font-display text-2xl font-bold text-white mt-0.5">
                أهلاً بك في {CITIES[summary.route.to].name}
              </h2>
              <div className="mt-1.5 flex items-center justify-center gap-1.5 flex-wrap text-amber-400">
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold ${PASSENGER_TYPES[summary.passengerType].accentClass} ${PASSENGER_TYPES[summary.passengerType].badgeTextClass}`}>
                  <span>{PASSENGER_TYPES[summary.passengerType].icon}</span>
                  <span>{PASSENGER_TYPES[summary.passengerType].label}</span>
                </span>
                <Star className="w-4 h-4 fill-amber-400" />
                <span className="font-display font-bold tabular-nums">{summary.ratingStars.toFixed(1)} / 5.0</span>
                <span className="text-xs text-[#9ca3af]">
                  · {summary.route.displayKm} كم · {formatTime(summary.durationSec)}
                </span>
              </div>
            </div>

            <div className="bg-[#11141a] rounded-xl p-4 space-y-2 text-sm border border-white/8">
              <div className="flex justify-between">
                <span className="text-[#c5cbd6]">الأجرة الأساسية</span>
                <span className="font-bold text-white tabular-nums">+{summary.baseFare} ₪</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#c5cbd6]">إكرامية راحة الركاب</span>
                <span className="font-bold text-emerald-400 tabular-nums">+{summary.comfortTip} ₪</span>
              </div>
              {summary.ratingCashBonus > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#c5cbd6]">مكافأة التقييم العالي ★</span>
                  <span className="font-bold text-amber-300 tabular-nums">+{summary.ratingCashBonus} ₪</span>
                </div>
              )}
              {summary.driftBonus > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#c5cbd6]">مكافأة التفحيط</span>
                  <span className="font-bold text-orange-300 tabular-nums">+{summary.driftBonus} ₪</span>
                </div>
              )}
              {summary.speedBonus > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#c5cbd6]">مكافأة السرعة</span>
                  <span className="font-bold text-sky-400 tabular-nums">+{summary.speedBonus} ₪</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#c5cbd6]">مهمة: {summary.missionBonusTitle}</span>
                <span className={`font-bold tabular-nums ${summary.missionAchieved ? 'text-amber-400' : 'text-[#6b7280]'}`}>
                  {summary.missionAchieved ? `+${summary.missionBonusPaid} ₪` : 'لم تكتمل'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className={PASSENGER_TYPES[summary.passengerType].badgeTextClass}>
                  {PASSENGER_TYPES[summary.passengerType].icon} {summary.specialBonusTitle}
                </span>
                <span className={`font-bold tabular-nums ${summary.specialBonusAchieved ? 'text-emerald-400' : 'text-[#6b7280]'}`}>
                  {summary.specialBonusAchieved ? `+${summary.specialBonusPaid} ₪` : 'لم تكتمل'}
                </span>
              </div>
              {summary.pickupBonus > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#c5cbd6]">تحميل ركاب من الطريق (+{summary.pickupsCount})</span>
                  <span className="font-bold text-teal-300 tabular-nums">+{summary.pickupBonus} ₪</span>
                </div>
              )}
              {summary.debtPaid > 0 && (
                <div className="flex justify-between text-red-300 font-bold">
                  <span>تم خصم دين مخالفة من أرباحك</span>
                  <span className="tabular-nums">-{summary.debtPaid} ₪</span>
                </div>
              )}
              {summary.loanPayments.map((lp) => (
                <div key={lp.vehicleId} className="flex justify-between text-sky-300 font-bold">
                  <span>قسط {lp.vehicleName} (متبقي {lp.tripsRemaining} رحلات)</span>
                  <span className="tabular-nums">-{lp.amount} ₪</span>
                </div>
              ))}
              <div className="pt-2.5 mt-1 border-t border-white/10 flex justify-between items-baseline">
                <span className="font-bold text-white">الصافي المضاف للرصيد</span>
                <span className="font-display text-2xl font-bold text-amber-400 tabular-nums">
                  {summary.netCashAdded} ₪
                </span>
              </div>
            </div>

            {/* Incoming Ride Requests after dropping off passengers (no auto-teleport!) */}
            {(() => {
              const incoming = generateRideRequests(
                summary.route.to,
                save.unlockedCities,
                VEHICLES[save.selectedVehicle],
                save.timeOfDay,
                save.completedTrips + summary.durationSec,
              ).slice(0, 2);
              return (
                <div className="space-y-2 pt-1">
                  <div className="text-xs font-bold text-amber-300 text-center">
                    طلبات رحلات جديدة من {CITIES[summary.route.to].name} — اختر طلباً ثم توجّه لتحميل الركاب من الكراج:
                  </div>
                  <div className="space-y-1.5">
                    {incoming.map((req) => (
                      <button
                        key={req.id}
                        onClick={() => startRoute(req.to, save.timeOfDay, save.weather, req, req.from)}
                        className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[#1b222e] hover:bg-[#253042] border border-amber-400/35 text-right transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">
                            {PASSENGER_TYPES[req.passengerType].icon} {req.passengerName} ← {CITIES[req.to].name}
                          </div>
                          <div className="text-[11px] text-[#aeb5c2] truncate">
                            {req.passengers} ركاب · استلام من كراج {CITIES[req.from].name}
                          </div>
                        </div>
                        <span className="shrink-0 px-2.5 py-1 rounded-lg bg-amber-400 text-[#121418] font-bold text-xs tabular-nums">
                          قبول · {req.fare} ₪
                        </span>
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setModalOpen('map')}
                    className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-sm transition-colors"
                  >
                    عرض كل الطلبات والخريطة والمتجر
                  </button>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* FAILURE OVERLAY */}
      {(hud.phase === 'out_of_fuel' || hud.phase === 'wrecked') && failureInfo && !modalOpen && !phoneOpen && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-sm bg-[#1a1617] border border-red-400/35 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
            <div className="mx-auto w-12 h-12 rounded-full bg-red-500/20 flex items-center justify-center text-red-400">
              {failureInfo.reason === 'out_of_fuel' ? <Fuel className="w-6 h-6" /> : <Wrench className="w-6 h-6" />}
            </div>
            <h2 className="font-display text-2xl font-bold text-white">
              {failureInfo.reason === 'out_of_fuel' ? 'نفد الوقود/الشحن على الطريق!' : 'السيارة تعطلت من الحادث!'}
            </h2>
            <p className="text-sm text-[#c5cbd6]">
              اتصل بالإسعاف أو الشرطة أو الونش من الهاتف لإكمال الرحلة من موقعك فوراً، أو ابدأ من المحطة.
            </p>
            <div className="flex flex-col gap-2 pt-2">
              <button
                onClick={() => setPhoneOpen(true)}
                className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#121418] font-bold"
              >
                <Phone className="w-4 h-4" />
                <span>اتصل بالطوارئ من الهاتف</span>
              </button>
              <button
                onClick={quickStart}
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#121418] font-bold text-sm"
              >
                <RotateCcw className="w-4 h-4" />
                <span>إعادة الرحلة</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EMERGENCY PHONE MODAL */}
      {phoneOpen && (
        <PhoneModal
          cash={save.cash}
          debt={save.debt}
          isElectric={VEHICLES[save.selectedVehicle].isElectric}
          accident={hud.accident}
          onClose={() => setPhoneOpen(false)}
          onCallPolice={() => engineRef.current?.callPoliceForAccident() ?? { ok: false, message: 'غير متاح حالياً' }}
          onCallAmbulance={() => engineRef.current?.callAmbulance() ?? { ok: false, message: 'غير متاح حالياً' }}
          onCallEmergencyFuel={() => engineRef.current?.callEmergencyFuel() ?? { ok: false, message: 'غير متاح حالياً' }}
          onCallTowTruck={() => engineRef.current?.callTowTruck() ?? { ok: false, message: 'غير متاح حالياً' }}
        />
      )}

      {/* FULL-SCREEN LIVE GPS ROUTE MAP */}
      {fullMapOpen && (() => {
        const mapData = engineRef.current?.getLiveMapData();
        return mapData ? <FullRouteMapOverlay data={mapData} onClose={() => setFullMapOpen(false)} /> : null;
      })()}

      {/* DISPATCH MAP, RIDE REQUESTS, CAR SHOP & UPGRADES MODAL */}
      {modalOpen && (
        <GarageMapModal
          save={save}
          initialTab={modalOpen}
          onClose={closeModal}
          onStartRequest={(req, tod, weather) => startRoute(req.to, tod, weather, req, req.from)}
          onStartRoute={(from, to, tod, weather) => startRoute(to, tod, weather, undefined, from)}
          onUnlockCity={(id: CityId) => {
            const info = CITIES[id];
            if (saveRef.current.cash < info.unlockCost || saveRef.current.completedTrips < info.unlockTripsReq) return;
            if (saveRef.current.unlockedCities.includes(id)) return;
            updateSave((prev) => ({
              ...prev,
              cash: prev.cash - info.unlockCost,
              unlockedCities: [...prev.unlockedCities, id],
            }));
            engineRef.current?.audio.playChime('arrive');
          }}
          onSelectVehicle={(id: VehicleId) => {
            const v = VEHICLES[id];
            const tx: TransmissionMode = v.isElectric
              ? 'auto'
              : (saveRef.current.vehicleTransmissions[id] ?? v.transmission);
            updateSave((prev) => ({ ...prev, selectedVehicle: id, fuelPct: Math.max(prev.fuelPct, 55), healthPct: 100 }));
            if (hud.phase === 'title') {
              engineRef.current?.loadShowcase(
                v,
                saveRef.current.upgrades,
                saveRef.current.timeOfDay,
                saveRef.current.weather,
                tx,
              );
            }
          }}
          onSetVehicleTransmission={(id: VehicleId, mode: TransmissionMode) => {
            const v = VEHICLES[id];
            const finalMode: TransmissionMode = v.isElectric ? 'auto' : mode;
            updateSave((prev) => ({
              ...prev,
              vehicleTransmissions: { ...prev.vehicleTransmissions, [id]: finalMode },
            }));
            if (saveRef.current.selectedVehicle === id) {
              engineRef.current?.setTransmissionMode(finalMode);
            }
          }}
          onBuyVehicle={(id: VehicleId, mode: TransmissionMode) => {
            const v = VEHICLES[id];
            const finalMode: TransmissionMode = v.isElectric ? 'auto' : mode;
            const price = v.price + (!v.isElectric && v.transmission === 'manual' && finalMode === 'auto' ? AUTO_TRANSMISSION_PREMIUM : 0);
            if (saveRef.current.cash < price || saveRef.current.ownedVehicles.includes(id)) return;
            updateSave((prev) => ({
              ...prev,
              cash: prev.cash - price,
              ownedVehicles: [...prev.ownedVehicles, id],
              selectedVehicle: id,
              vehicleTransmissions: { ...prev.vehicleTransmissions, [id]: finalMode },
              fuelPct: 100,
              healthPct: 100,
            }));
            engineRef.current?.audio.playChime('arrive');
            if (hud.phase === 'title') {
              engineRef.current?.loadShowcase(
                v,
                saveRef.current.upgrades,
                saveRef.current.timeOfDay,
                saveRef.current.weather,
                finalMode,
              );
            }
          }}
          onBuyVehicleInstallment={(id: VehicleId, downPct: 0.25 | 0.4, installments: 4 | 8, mode: TransmissionMode) => {
            const v = VEHICLES[id];
            if (saveRef.current.ownedVehicles.includes(id)) return;
            const finalMode: TransmissionMode = v.isElectric ? 'auto' : mode;
            const price = v.price + (!v.isElectric && v.transmission === 'manual' && finalMode === 'auto' ? AUTO_TRANSMISSION_PREMIUM : 0);
            const plan = calcInstallmentPlan(price, downPct, installments);
            if (saveRef.current.cash < plan.downPayment) return;
            updateSave((prev) => ({
              ...prev,
              cash: prev.cash - plan.downPayment,
              ownedVehicles: [...prev.ownedVehicles, id],
              selectedVehicle: id,
              vehicleTransmissions: { ...prev.vehicleTransmissions, [id]: finalMode },
              vehicleLoans: [
                ...prev.vehicleLoans,
                {
                  vehicleId: id,
                  downPayment: plan.downPayment,
                  totalPrice: plan.financedPrice,
                  remainingBalance: plan.remainingBalance,
                  installmentAmount: plan.installmentAmount,
                  tripsRemaining: installments,
                  totalInstallments: installments,
                },
              ],
              fuelPct: 100,
              healthPct: 100,
            }));
            engineRef.current?.audio.playChime('arrive');
            if (hud.phase === 'title') {
              engineRef.current?.loadShowcase(
                v,
                saveRef.current.upgrades,
                saveRef.current.timeOfDay,
                saveRef.current.weather,
                finalMode,
              );
            }
          }}
          onBuyUpgrade={(key: UpgradeKey) => {
            const spec = UPGRADES.find((u) => u.key === key);
            if (!spec) return;
            const lvl = saveRef.current.upgrades[key];
            if (lvl >= spec.maxLevel) return;
            const cost = getUpgradeCost(spec, lvl);
            if (saveRef.current.cash < cost) return;
            const nextUpgrades = { ...saveRef.current.upgrades, [key]: lvl + 1 };
            updateSave((prev) => ({
              ...prev,
              cash: prev.cash - cost,
              upgrades: nextUpgrades,
            }));
            engineRef.current?.applyUpgrades(nextUpgrades);
            engineRef.current?.audio.playChime('clear');
          }}
          onRefuelFull={(cost) => {
            if (saveRef.current.cash < cost) return;
            updateSave((prev) => ({ ...prev, cash: prev.cash - cost, fuelPct: 100 }));
            engineRef.current?.audio.playChime('fuel');
          }}
          onRepairFull={(cost) => {
            if (saveRef.current.cash < cost) return;
            updateSave((prev) => ({ ...prev, cash: prev.cash - cost, healthPct: 100 }));
            engineRef.current?.audio.playChime('clear');
          }}
          onUpdateSettings={(patch) => {
            if (patch.soundEnabled !== undefined) {
              engineRef.current?.setSoundEnabled(patch.soundEnabled);
            }
            if (patch.radioStation !== undefined) {
              engineRef.current?.setRadioStation(patch.radioStation, false);
            } else if (patch.radioEnabled !== undefined) {
              engineRef.current?.setRadioEnabled(patch.radioEnabled);
            }
            if (patch.radioVolume !== undefined) {
              engineRef.current?.setRadioVolume(patch.radioVolume);
            }
            if (
              patch.licensePlateText !== undefined ||
              patch.licensePlateStyle !== undefined ||
              patch.windshieldCharm !== undefined
            ) {
              engineRef.current?.applyCustomization(
                patch.licensePlateText ?? saveRef.current.licensePlateText,
                patch.licensePlateStyle ?? saveRef.current.licensePlateStyle,
                patch.windshieldCharm ?? saveRef.current.windshieldCharm,
              );
              engineRef.current?.audio.playChime('click');
            }
            updateSave((prev) => ({ ...prev, ...patch }));
            if ((patch.timeOfDay || patch.weather) && hud.phase === 'title') {
              const v = VEHICLES[saveRef.current.selectedVehicle];
              const tx: TransmissionMode = v.isElectric
                ? 'auto'
                : (saveRef.current.vehicleTransmissions[v.id] ?? v.transmission);
              engineRef.current?.loadShowcase(
                v,
                saveRef.current.upgrades,
                patch.timeOfDay ?? saveRef.current.timeOfDay,
                patch.weather ?? saveRef.current.weather,
                tx,
              );
            }
          }}
          onResetSave={() => {
            const fresh = resetSave();
            saveRef.current = fresh;
            setSave(fresh);
            engineRef.current?.syncEconomy(fresh.cash, fresh.debt);
            engineRef.current?.applyCustomization(
              fresh.licensePlateText,
              fresh.licensePlateStyle,
              fresh.windshieldCharm,
            );
            const v = VEHICLES[fresh.selectedVehicle];
            const tx: TransmissionMode = v.isElectric
              ? 'auto'
              : (fresh.vehicleTransmissions[v.id] ?? v.transmission);
            engineRef.current?.loadShowcase(v, fresh.upgrades, fresh.timeOfDay, fresh.weather, tx);
            setModalOpen(false);
          }}
        />
      )}
    </div>
  );
}
