import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Car,
  Clock,
  CloudFog,
  CloudRain,
  CreditCard,
  Flame,
  Fuel,
  Gauge,
  Lock,
  MapPin,
  Moon,
  RotateCcw,
  Settings2,
  Shield,
  Star,
  Sun,
  Sunrise,
  Sunset,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { getAverageRating } from '../game/storage';
import {
  AUTO_TRANSMISSION_PREMIUM,
  calcInstallmentPlan,
  CITIES,
  CITY_LIST,
  CityId,
  generateRideRequests,
  getEffectiveStats,
  getRouteBetween,
  getRoutesFrom,
  getUpgradeCost,
  PASSENGER_TYPE_LIST,
  PASSENGER_TYPES,
  PassengerType,
  PLATE_STYLE_OPTIONS,
  RideRequest,
  SaveState,
  TimeOfDay,
  TransmissionMode,
  UpgradeKey,
  UPGRADES,
  VEHICLE_LIST,
  VehicleId,
  VEHICLES,
  WeatherMode,
  WINDSHIELD_CHARMS,
} from '../game/types';

interface Props {
  save: SaveState;
  initialTab?: 'map' | 'fleet' | 'upgrades' | 'stats';
  onClose: () => void;
  onStartRequest: (req: RideRequest, timeOfDay: TimeOfDay, weather: WeatherMode) => void;
  onStartRoute: (fromCity: CityId, toCity: CityId, timeOfDay: TimeOfDay, weather: WeatherMode) => void;
  onUnlockCity: (id: CityId) => void;
  onSelectVehicle: (id: VehicleId) => void;
  onSetVehicleTransmission: (id: VehicleId, mode: TransmissionMode) => void;
  onBuyVehicle: (id: VehicleId, mode: TransmissionMode) => void;
  onBuyVehicleInstallment: (id: VehicleId, downPct: 0.25 | 0.4, installments: 4 | 8, mode: TransmissionMode) => void;
  onBuyUpgrade: (key: UpgradeKey) => void;
  onRefuelFull: (cost: number) => void;
  onRepairFull: (cost: number) => void;
  onUpdateSettings: (
    patch: Partial<
      Pick<
        SaveState,
        | 'soundEnabled'
        | 'radioEnabled'
        | 'radioStation'
        | 'radioVolume'
        | 'touchControls'
        | 'timeOfDay'
        | 'weather'
        | 'licensePlateText'
        | 'licensePlateStyle'
        | 'windshieldCharm'
      >
    >,
  ) => void;
  onResetSave: () => void;
}

const TIME_OPTIONS: { id: TimeOfDay; label: string; icon: React.ReactNode }[] = [
  { id: 'morning', label: 'صباح', icon: <Sunrise className="w-3.5 h-3.5" /> },
  { id: 'midday', label: 'ظهر', icon: <Sun className="w-3.5 h-3.5" /> },
  { id: 'sunset', label: 'غروب', icon: <Sunset className="w-3.5 h-3.5" /> },
  { id: 'night', label: 'ليل', icon: <Moon className="w-3.5 h-3.5" /> },
];

const WEATHER_OPTIONS: { id: WeatherMode; label: string; icon: React.ReactNode }[] = [
  { id: 'clear', label: 'صافي', icon: <Sun className="w-3.5 h-3.5" /> },
  { id: 'rain', label: 'ماطر', icon: <CloudRain className="w-3.5 h-3.5" /> },
  { id: 'fog', label: 'ضبابي', icon: <CloudFog className="w-3.5 h-3.5" /> },
];

const UPGRADE_ICONS: Record<UpgradeKey, React.ReactNode> = {
  engine: <Gauge className="w-4 h-4 text-amber-400" />,
  turbo: <Flame className="w-4 h-4 text-orange-400" />,
  gearbox: <Settings2 className="w-4 h-4 text-teal-400" />,
  brakes: <Car className="w-4 h-4 text-sky-400" />,
  fuel: <Fuel className="w-4 h-4 text-emerald-400" />,
  armor: <Shield className="w-4 h-4 text-rose-400" />,
};

// Realistic winding highway SVG paths & checkpoint markers forming the authentic West Bank map
const MAP_CORRIDORS: {
  a: CityId;
  b: CityId;
  d: string;
  checkpoints: { x: number; y: number; label: string }[];
  villages: { x: number; y: number; label: string }[];
}[] = [
  {
    a: 'jenin',
    b: 'tubas',
    d: 'M 48 12 C 55 15, 59 18, 62 22',
    checkpoints: [{ x: 56, y: 17.5, label: 'تياسير' }],
    villages: [{ x: 52, y: 16, label: 'الزبابدة' }],
  },
  {
    a: 'nablus',
    b: 'tubas',
    d: 'M 48 34 C 54 31, 59 27, 62 22',
    checkpoints: [{ x: 55.5, y: 28, label: 'الباذان' }],
    villages: [{ x: 58, y: 25.5, label: 'الفارعة' }],
  },
  {
    a: 'jenin',
    b: 'nablus',
    d: 'M 48 12 C 45 19, 51 26, 48 34',
    checkpoints: [{ x: 47.8, y: 22, label: 'دير شرف' }],
    villages: [{ x: 45, y: 17, label: 'عرابة' }],
  },
  {
    a: 'jenin',
    b: 'tulkarm',
    d: 'M 48 12 C 40 16, 34 21, 28 26',
    checkpoints: [],
    villages: [{ x: 38, y: 18, label: 'يعبد' }],
  },
  {
    a: 'nablus',
    b: 'tulkarm',
    d: 'M 48 34 C 41 31, 34 29, 28 26',
    checkpoints: [{ x: 39.5, y: 30.8, label: 'جبارة' }],
    villages: [{ x: 35, y: 28.5, label: 'عنبتا' }],
  },
  {
    a: 'tulkarm',
    b: 'qalqilya',
    d: 'M 28 26 C 25 32, 26 36, 25 41',
    checkpoints: [{ x: 26, y: 33.5, label: 'جبارة' }],
    villages: [],
  },
  {
    a: 'nablus',
    b: 'qalqilya',
    d: 'M 48 34 C 41 37, 32 39, 25 41',
    checkpoints: [{ x: 38, y: 37.5, label: 'صرة' }],
    villages: [{ x: 32, y: 39.5, label: 'عزون' }],
  },
  {
    a: 'nablus',
    b: 'ramallah',
    d: 'M 48 34 C 51 42, 46 49, 49 57',
    checkpoints: [
      { x: 49, y: 40, label: 'حوارة' },
      { x: 47.6, y: 47.5, label: 'زعترة' },
    ],
    villages: [{ x: 52.5, y: 50.5, label: 'ترمسعيا' }],
  },
  {
    a: 'ramallah',
    b: 'qalqilya',
    d: 'M 49 57 C 40 53, 33 47, 25 41',
    checkpoints: [{ x: 37.5, y: 50.5, label: 'عطارة' }],
    villages: [{ x: 33, y: 47.5, label: 'سلفيت' }],
  },
  {
    a: 'ramallah',
    b: 'bethlehem',
    d: 'M 49 57 C 56 62, 55 68, 51 73',
    checkpoints: [{ x: 54.6, y: 65, label: 'الكونتينر' }],
    villages: [{ x: 56.5, y: 69, label: 'بيت ساحور' }],
  },
  {
    a: 'bethlehem',
    b: 'hebron',
    d: 'M 51 73 C 47 78, 45 83, 43 88',
    checkpoints: [
      { x: 48.2, y: 77.5, label: 'النشاش' },
      { x: 45, y: 84, label: 'فرش الهوا' },
    ],
    villages: [{ x: 43, y: 81.5, label: 'حلحول' }],
  },
];

export function GarageMapModal({
  save,
  initialTab = 'map',
  onClose,
  onStartRequest,
  onStartRoute,
  onUnlockCity,
  onSelectVehicle,
  onSetVehicleTransmission,
  onBuyVehicle,
  onBuyVehicleInstallment,
  onBuyUpgrade,
  onRefuelFull,
  onRepairFull,
  onUpdateSettings,
  onResetSave,
}: Props) {
  const [tab, setTab] = useState<'map' | 'fleet' | 'upgrades' | 'stats'>(initialTab);
  const [selectedFrom, setSelectedFrom] = useState<CityId>(save.currentCity);
  const routesFromOrigin = useMemo(() => getRoutesFrom(selectedFrom), [selectedFrom]);
  const defaultUnlockedTarget =
    save.unlockedCities.find((c) => c !== selectedFrom) ?? routesFromOrigin[0]?.to ?? 'ramallah';
  const [selectedTo, setSelectedTo] = useState<CityId>(defaultUnlockedTarget);
  const [confirmReset, setConfirmReset] = useState(false);

  // Dealership installment & transmission UI state
  const [financeMode, setFinanceMode] = useState<Record<string, boolean>>({});
  const [txChoice, setTxChoice] = useState<Partial<Record<VehicleId, TransmissionMode>>>({});
  const [brandFilter, setBrandFilter] = useState<string>('الكل');
  const [paxFilter, setPaxFilter] = useState<'all' | PassengerType>('all');
  const [downChoice, setDownChoice] = useState<0.25 | 0.4>(0.25);
  const [termChoice, setTermChoice] = useState<4 | 8>(4);

  const vehicle = VEHICLES[save.selectedVehicle];
  const stats = getEffectiveStats(vehicle, save.upgrades);
  const effectiveTo: CityId =
    selectedTo === selectedFrom
      ? (save.unlockedCities.find((c) => c !== selectedFrom) ?? routesFromOrigin[0]?.to ?? 'ramallah')
      : selectedTo;
  const selectedCityInfo = CITIES[effectiveTo];
  const isOriginUnlocked = save.unlockedCities.includes(selectedFrom);
  const isTargetUnlocked = save.unlockedCities.includes(effectiveTo);
  const selectedRoute = getRouteBetween(selectedFrom, effectiveTo) ?? routesFromOrigin[0];
  const expectedFare = Math.round(selectedRoute.baseFare * vehicle.fareMultiplier);
  const estMinutes = Math.max(2, Math.round(selectedRoute.displayKm * 1.45));
  const avgSpeedLimit = selectedRoute.curveFactor > 1.08 ? 90 : 110;
  const avgRating = getAverageRating(save);

  const handleSwapCities = () => {
    const prevFrom = selectedFrom;
    const prevTo = effectiveTo;
    setSelectedFrom(prevTo);
    setSelectedTo(prevFrom);
  };

  const rideRequests = useMemo(
    () =>
      generateRideRequests(
        selectedFrom,
        save.unlockedCities,
        vehicle,
        save.timeOfDay,
        save.completedTrips + save.cash,
      ),
    [selectedFrom, save.unlockedCities, vehicle, save.timeOfDay, save.completedTrips, save.cash],
  );

  const fuelNeeded = Math.max(0, 100 - save.fuelPct);
  const fuelCost = fuelNeeded < 3 ? 0 : Math.max(8, Math.round(fuelNeeded * (vehicle.isElectric ? 0.38 : 0.68)));
  const repairNeeded = Math.max(0, 100 - save.healthPct);
  const repairCost = repairNeeded < 3 ? 0 : Math.max(12, Math.round(repairNeeded * 0.85));

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-2 sm:p-4">
      <div className="relative flex flex-col w-full max-w-6xl max-h-[95vh] bg-[#15181e] border border-white/12 rounded-xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-white/10 bg-[#191d25]">
          <div className="flex items-center gap-4 min-w-0">
            <h2 className="font-display text-lg font-bold text-[#f5f2eb] whitespace-nowrap">
              مكتب السفريات وخريطة الضفة ومتجر التقسيط
            </h2>
            <span className="hidden sm:flex items-center gap-1 text-xs text-amber-300 font-bold whitespace-nowrap">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span className="tabular-nums">{avgRating.toFixed(1)}</span>
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {save.vehicleLoans.length > 0 && (
              <span className="hidden md:inline-block text-xs font-bold text-sky-300 tabular-nums whitespace-nowrap">
                أقساط: {save.vehicleLoans.reduce((sum, l) => sum + l.remainingBalance, 0)} ₪
              </span>
            )}
            {save.debt > 0 && (
              <span className="text-xs font-bold text-red-300 tabular-nums whitespace-nowrap">
                دين: {save.debt} ₪
              </span>
            )}
            <div className="font-display text-base font-bold text-amber-400 tabular-nums whitespace-nowrap">
              {save.cash} ₪
            </div>
            <button
              onClick={onClose}
              aria-label="إغلاق"
              className="p-2 rounded-lg text-[#b7becb] hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation tabs */}
        <div className="flex items-center gap-1 px-5 py-2 border-b border-white/10 bg-[#14171d] overflow-x-auto">
          {[
            { id: 'map', label: 'الخريطة الكبيرة والطلبات' },
            { id: 'fleet', label: 'متجر السيارات والتقسيط' },
            { id: 'upgrades', label: 'التطوير' },
            { id: 'stats', label: 'السجل والإعدادات' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id as typeof tab)}
              className={`px-4 py-2 text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                tab === item.id
                  ? 'bg-amber-400 text-[#121418]'
                  : 'text-[#aeb5c2] hover:text-white hover:bg-white/5'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto hud-scroll p-4 sm:p-5">
          {tab === 'map' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* BIG Realistic Topographic West Bank Map */}
              <div className="lg:col-span-7 bg-[#1a1f28] border border-white/10 rounded-xl p-4 flex flex-col">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-bold text-[#f5f2eb]">
                    خريطة الضفة الغربية (المدن المفتوحة: {save.unlockedCities.length}/{CITY_LIST.length})
                  </span>
                  <span className="text-xs text-emerald-300 font-bold">
                    موقعك الحالي: {CITIES[save.currentCity].name}
                  </span>
                </div>

                <div className="relative w-full aspect-[4/3.8] bg-[#0e151a] rounded-lg border border-white/10 overflow-hidden">
                  <svg viewBox="0 0 100 100" className="w-full h-full">
                    <defs>
                      <radialGradient id="mountainGlow" cx="50%" cy="50%" r="48%">
                        <stop offset="0%" stopColor="rgba(166, 152, 108, 0.28)" />
                        <stop offset="65%" stopColor="rgba(78, 118, 76, 0.16)" />
                        <stop offset="100%" stopColor="rgba(14, 21, 26, 0)" />
                      </radialGradient>
                      <linearGradient id="wbFill" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#1e2d24" />
                        <stop offset="55%" stopColor="#262e23" />
                        <stop offset="100%" stopColor="#2b261d" />
                      </linearGradient>
                    </defs>

                    <rect width="100" height="100" fill="url(#mountainGlow)" />

                    {/* Authentic West Bank geographic silhouette */}
                    <path
                      d="M 46 6 L 56 8 L 63 14 L 72 22 L 73 36 L 75 50 L 72 64 L 68 78 L 62 93 L 49 95 L 36 93 L 28 84 L 27 72 L 32 62 L 26 52 L 19 42 L 21 31 L 26 21 L 36 12 Z"
                      fill="url(#wbFill)"
                      stroke="#6ea072"
                      strokeWidth="0.9"
                      strokeOpacity="0.68"
                    />
                    {/* Dead Sea hint along lower-eastern border */}
                    <path
                      d="M 73 66 C 78 68, 80 78, 79 90 C 77 94, 71 95, 69 91 C 70 80, 71 72, 73 66 Z"
                      fill="rgba(56, 130, 178, 0.35)"
                      stroke="rgba(125, 211, 252, 0.4)"
                      strokeWidth="0.5"
                    />
                    <text x="75.5" y="82" textAnchor="middle" fill="rgba(125,211,252,0.65)" fontSize="2.4" fontWeight="700" style={{ fontFamily: 'Cairo, sans-serif' }}>
                      البحر الميت
                    </text>

                    {/* Topographic ridge rings following West Bank mountain spine */}
                    <ellipse cx="48" cy="48" rx="18" ry="34" fill="none" stroke="rgba(195,205,160,0.14)" strokeWidth="0.4" />
                    <ellipse cx="48" cy="50" rx="11" ry="26" fill="none" stroke="rgba(220,198,136,0.16)" strokeWidth="0.45" />

                    {/* Geographic hints */}
                    <text x="9" y="48" fill="rgba(120,180,220,0.34)" fontSize="3.1" fontWeight="700" style={{ fontFamily: 'Cairo, sans-serif' }}>
                      الساحل
                    </text>
                    <text x="80" y="38" fill="rgba(210,175,120,0.38)" fontSize="3.0" fontWeight="700" style={{ fontFamily: 'Cairo, sans-serif' }}>
                      الأغوار
                    </text>
                    <text x="78" y="43" fill="rgba(148,163,184,0.35)" fontSize="2.2" fontWeight="600" style={{ fontFamily: 'Cairo, sans-serif' }}>
                      نهر الأردن
                    </text>

                    {/* Realistic Winding Highway Corridors */}
                    {MAP_CORRIDORS.map((cor) => {
                      const isSel =
                        (cor.a === selectedFrom && cor.b === effectiveTo) ||
                        (cor.b === selectedFrom && cor.a === effectiveTo);
                      return (
                        <g key={`${cor.a}_${cor.b}`}>
                          <path
                            d={cor.d}
                            fill="none"
                            stroke={isSel ? 'rgba(250,204,21,0.3)' : 'rgba(255,255,255,0.06)'}
                            strokeWidth={isSel ? '4.2' : '2.2'}
                            strokeLinecap="round"
                          />
                          <path
                            d={cor.d}
                            fill="none"
                            stroke={isSel ? '#facc15' : 'rgba(203,213,225,0.35)'}
                            strokeWidth={isSel ? '1.5' : '0.75'}
                            strokeDasharray={isSel ? 'none' : '1.8 1.5'}
                          />

                          {/* Village turn-offs ("دخلات") */}
                          {cor.villages.map((v) => (
                            <g key={v.label}>
                              <circle cx={v.x} cy={v.y} r="1.1" fill="#94a3b8" />
                              <text
                                x={v.x + 1.8}
                                y={v.y + 0.8}
                                fill="#94a3b8"
                                fontSize="2.7"
                                style={{ fontFamily: 'Cairo, sans-serif' }}
                              >
                                {v.label}
                              </text>
                            </g>
                          ))}

                          {/* Named Military Checkpoints directly on the highway! */}
                          {cor.checkpoints.map((cp, idx) => (
                            <g key={`${cp.label}_${idx}`}>
                              <polygon
                                points={`${cp.x},${cp.y - 2} ${cp.x + 2},${cp.y} ${cp.x},${cp.y + 2} ${cp.x - 2},${cp.y}`}
                                fill={isSel ? '#ef4444' : '#991b1b'}
                                stroke="#fff"
                                strokeWidth="0.35"
                              />
                              <text
                                x={cp.x - 2.6}
                                y={cp.y + 0.7}
                                textAnchor="end"
                                fill={isSel ? '#fca5a5' : 'rgba(252,165,165,0.82)'}
                                fontSize="2.8"
                                fontWeight="700"
                                style={{ fontFamily: 'Cairo, sans-serif' }}
                              >
                                {cp.label}
                              </text>
                            </g>
                          ))}
                        </g>
                      );
                    })}

                    {/* City Nodes */}
                    {CITY_LIST.map((city) => {
                      const isCurrent = city.id === selectedFrom;
                      const isTarget = city.id === effectiveTo;
                      const unlocked = save.unlockedCities.includes(city.id);
                      return (
                        <g
                          key={city.id}
                          className="cursor-pointer"
                          onClick={() => {
                            if (city.id !== selectedFrom) setSelectedTo(city.id);
                          }}
                        >
                          {isTarget && (
                            <circle
                              cx={city.mapX}
                              cy={city.mapY}
                              r="6.8"
                              fill="rgba(250,204,21,0.18)"
                              stroke="#facc15"
                              strokeWidth="0.5"
                            />
                          )}
                          <circle
                            cx={city.mapX}
                            cy={city.mapY}
                            r={isTarget ? 4.4 : isCurrent ? 4.2 : 3.4}
                            fill={
                              isCurrent
                                ? '#22c55e'
                                : !unlocked
                                  ? '#1f242e'
                                  : isTarget
                                    ? '#f4c542'
                                    : '#2e3848'
                            }
                            stroke={
                              isCurrent
                                ? '#86efac'
                                : !unlocked
                                  ? '#64748b'
                                  : isTarget
                                    ? '#fef08a'
                                    : '#cbd5e1'
                            }
                            strokeWidth="0.9"
                          />
                          <text
                            x={city.mapX + (city.mapX < 35 ? 5.6 : 5.6)}
                            y={city.mapY - 0.2}
                            textAnchor="start"
                            fill={isCurrent || isTarget ? '#ffffff' : unlocked ? '#e2e8f0' : '#7b8494'}
                            fontSize="4.6"
                            fontWeight="800"
                            style={{ fontFamily: 'Cairo, sans-serif' }}
                          >
                            {city.name} {!unlocked ? '🔒' : ''}
                          </text>
                          <text
                            x={city.mapX + 5.6}
                            y={city.mapY + 3.2}
                            textAnchor="start"
                            fill="#94a3b8"
                            fontSize="2.3"
                            style={{ fontFamily: 'Changa, sans-serif' }}
                          >
                            {city.enName} · {city.elevation}m
                          </text>
                        </g>
                      );
                    })}
                  </svg>

                  {/* Map Legend */}
                  <div className="absolute bottom-2 right-2 flex items-center gap-3 px-2.5 py-1 rounded-md bg-black/70 text-[10px] text-[#cbd5e1]">
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-red-500 rotate-45 inline-block" /> حاجز عسكري</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-slate-400 inline-block" /> دخلة قرية</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" /> موقعك</span>
                  </div>
                </div>

                {/* Time & Weather Controls */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 p-1 bg-[#12151a] rounded-lg">
                    {TIME_OPTIONS.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => onUpdateSettings({ timeOfDay: t.id })}
                        className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                          save.timeOfDay === t.id ? 'bg-amber-400 text-[#121418]' : 'text-[#aeb5c2] hover:text-white'
                        }`}
                      >
                        {t.icon}
                        <span>{t.label}</span>
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1 p-1 bg-[#12151a] rounded-lg">
                    {WEATHER_OPTIONS.map((w) => (
                      <button
                        key={w.id}
                        onClick={() => onUpdateSettings({ weather: w.id })}
                        className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                          save.weather === w.id ? 'bg-sky-400 text-[#121418]' : 'text-[#aeb5c2] hover:text-white'
                        }`}
                      >
                        {w.icon}
                        <span>{w.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column: Selected Route Detail (Named Checkpoints & Turn-offs) + Requests */}
              <div className="lg:col-span-5 flex flex-col gap-4">
                <div className="bg-[#1a1f28] border border-white/10 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs text-amber-400 font-bold">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>احجز رحلتك بين أي مدينتين</span>
                    </div>
                    <span className="text-[11px] text-[#9ca3af]">{selectedRoute.roadTitle}</span>
                  </div>

                  {/* Ride-hailing style From / Swap / To picker */}
                  <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2 bg-[#12161d] border border-white/8 rounded-xl p-2.5">
                    <div>
                      <label className="block text-[10px] font-bold text-emerald-300 mb-1">من مدينة</label>
                      <select
                        value={selectedFrom}
                        onChange={(e) => {
                          const nextFrom = e.target.value as CityId;
                          setSelectedFrom(nextFrom);
                          if (nextFrom === selectedTo) {
                            const alt = save.unlockedCities.find((c) => c !== nextFrom) ?? CITY_LIST.find((c) => c.id !== nextFrom)!.id;
                            setSelectedTo(alt);
                          }
                        }}
                        className="w-full bg-[#1a1f28] border border-white/15 rounded-lg px-2 py-1.5 text-xs font-bold text-white outline-none focus:border-emerald-400"
                      >
                        {CITY_LIST.map((city) => {
                          const un = save.unlockedCities.includes(city.id);
                          return (
                            <option key={city.id} value={city.id} disabled={!un}>
                              {city.name} {!un ? '🔒' : ''}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                    <button
                      onClick={handleSwapCities}
                      disabled={!isTargetUnlocked}
                      title="عكس المسار"
                      className="p-2 rounded-lg bg-white/8 hover:bg-amber-400/20 disabled:opacity-35 text-amber-300 transition-colors"
                    >
                      <ArrowLeftRight className="w-4 h-4" />
                    </button>
                    <div>
                      <label className="block text-[10px] font-bold text-amber-300 mb-1">إلى مدينة</label>
                      <select
                        value={effectiveTo}
                        onChange={(e) => setSelectedTo(e.target.value as CityId)}
                        className="w-full bg-[#1a1f28] border border-white/15 rounded-lg px-2 py-1.5 text-xs font-bold text-white outline-none focus:border-amber-400"
                      >
                        {CITY_LIST.filter((c) => c.id !== selectedFrom).map((city) => {
                          const un = save.unlockedCities.includes(city.id);
                          return (
                            <option key={city.id} value={city.id}>
                              {city.name} {!un ? `🔒 (${city.unlockCost} ₪)` : ''}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  </div>

                  {/* Live ride-hailing fare, distance, ETA & speed-limit strip */}
                  <div className="grid grid-cols-3 gap-2 text-center bg-[#12161d] border border-white/8 rounded-lg p-2.5">
                    <div>
                      <div className="text-[10px] text-[#9ca3af]">سعر الرحلة</div>
                      <div className="font-display text-lg font-bold text-emerald-400 tabular-nums">{expectedFare} ₪</div>
                    </div>
                    <div className="border-x border-white/10">
                      <div className="text-[10px] text-[#9ca3af]">المسافة</div>
                      <div className="font-display text-lg font-bold text-white tabular-nums">{selectedRoute.displayKm} كم</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#9ca3af] flex items-center justify-center gap-0.5">
                        <Clock className="w-2.5 h-2.5" />
                        <span>الوقت</span>
                      </div>
                      <div className="font-display text-lg font-bold text-amber-300 tabular-nums">~{estMinutes} د</div>
                    </div>
                  </div>

                  {/* Owned vehicle quick selector */}
                  {save.ownedVehicles.length > 1 && (
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                      {save.ownedVehicles.map((vid) => {
                        const vInfo = VEHICLES[vid];
                        const isActive = save.selectedVehicle === vid;
                        return (
                          <button
                            key={vid}
                            onClick={() => onSelectVehicle(vid)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 border transition-colors ${
                              isActive
                                ? 'bg-amber-400 text-[#121418] border-amber-300'
                                : 'bg-[#12161d] text-[#cbd5e1] border-white/10 hover:border-white/25'
                            }`}
                          >
                            {vInfo.name} · ×{vInfo.fareMultiplier.toFixed(1)}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Named Checkpoints, Side-Roads & Speed Limits */}
                  <div className="bg-[#12161d] border border-white/8 rounded-lg p-2.5 space-y-1 text-xs">
                    <div className="text-[#fca5a5] font-bold">
                      الحواجز: {selectedRoute.checkpointNames.join(' · ')}
                    </div>
                    <div className="text-[#cbd5e1]">
                      حدود السرعة: 60 بالمدن والحواجز · {avgSpeedLimit} كم/س عالخط المفتوح
                    </div>
                  </div>

                  {!isTargetUnlocked ? (
                    <div className="pt-1 flex flex-col gap-2">
                      <div className="flex items-center gap-2 text-xs text-amber-300 font-bold">
                        <Lock className="w-4 h-4" />
                        <span>
                          المدينة مقفولة — تتطلب {selectedCityInfo.unlockCost} ₪
                          {save.completedTrips < selectedCityInfo.unlockTripsReq
                            ? ` و ${selectedCityInfo.unlockTripsReq} رحلات مكتملة`
                            : ''}
                        </span>
                      </div>
                      <button
                        disabled={
                          save.cash < selectedCityInfo.unlockCost ||
                          save.completedTrips < selectedCityInfo.unlockTripsReq
                        }
                        onClick={() => onUnlockCity(effectiveTo)}
                        className="w-full py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-[#121418] text-sm font-bold transition-colors"
                      >
                        فتح خط {selectedCityInfo.name} ({selectedCityInfo.unlockCost} ₪)
                      </button>
                    </div>
                  ) : (
                    <button
                      disabled={!isOriginUnlocked}
                      onClick={() => onStartRoute(selectedFrom, effectiveTo, save.timeOfDay, save.weather)}
                      className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-[#121418] font-display text-base font-bold transition-colors"
                    >
                      اطلب الرحلة: {CITIES[selectedFrom].name} ← {selectedCityInfo.name} ({expectedFare} ₪)
                    </button>
                  )}
                </div>

                {/* Incoming Passenger Ride Requests */}
                <div className="bg-[#1a1f28] border border-white/10 rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-white">طلبات الركاب الواردة</h4>
                    <span className="text-xs text-[#9ca3af]">اختر نوع الركاب</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    <button
                      onClick={() => setPaxFilter('all')}
                      className={`px-2 py-1 rounded-md text-[11px] font-bold transition-colors ${
                        paxFilter === 'all'
                          ? 'bg-amber-400 text-[#121418]'
                          : 'bg-[#13171e] text-[#cbd5e1] border border-white/8 hover:bg-white/10'
                      }`}
                    >
                      الكل
                    </button>
                    {PASSENGER_TYPE_LIST.map((pt) => {
                      const spec = PASSENGER_TYPES[pt];
                      const active = paxFilter === pt;
                      return (
                        <button
                          key={pt}
                          onClick={() => setPaxFilter(pt)}
                          className={`px-2 py-1 rounded-md text-[11px] font-bold border transition-colors ${
                            active
                              ? `${spec.accentClass} ${spec.badgeTextClass}`
                              : 'bg-[#13171e] text-[#aeb5c2] border-white/8 hover:bg-white/10'
                          }`}
                        >
                          {spec.icon} {spec.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="space-y-2 max-h-[210px] overflow-y-auto hud-scroll pr-1">
                    {rideRequests
                      .filter((r) => paxFilter === 'all' || r.passengerType === paxFilter)
                      .map((req) => {
                        const spec = PASSENGER_TYPES[req.passengerType];
                        return (
                          <button
                            key={req.id}
                            onClick={() => onStartRequest(req, save.timeOfDay, save.weather)}
                            className="w-full flex items-start justify-between gap-3 p-2.5 rounded-lg bg-[#13171e] hover:bg-[#222936] border border-white/8 text-right transition-colors"
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-white">
                                <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] ${spec.accentClass} ${spec.badgeTextClass}`}>
                                  {spec.icon} {spec.label}
                                </span>
                                <span className="truncate">{req.passengerName}</span>
                                <span className="text-amber-300">← {CITIES[req.to].name}</span>
                                {req.urgent && <span className="text-red-300 text-[10px]">مستعجل</span>}
                              </div>
                              <div className="text-[11px] text-[#9ca3af] truncate">
                                {req.passengers} ركاب · {req.note}
                              </div>
                              <div className={`text-[10px] font-bold ${spec.badgeTextClass} truncate`}>
                                🎁 مكافأة خاصة: {req.specialBonusTitle} (+{req.specialBonusReward} ₪)
                              </div>
                            </div>
                            <span className="font-display text-sm font-bold text-emerald-400 tabular-nums shrink-0 mt-0.5">
                              {req.fare} ₪
                            </span>
                          </button>
                        );
                      })}
                  </div>
                </div>

                {/* Refuel / EV Charge & Repair */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    disabled={fuelCost === 0 || save.cash < fuelCost}
                    onClick={() => onRefuelFull(fuelCost)}
                    className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-[#1a222c] hover:bg-[#232d3b] border border-white/10 disabled:opacity-45 text-xs font-bold text-white transition-colors"
                  >
                    {vehicle.isElectric ? <Zap className="w-4 h-4 text-sky-400" /> : <Fuel className="w-4 h-4 text-emerald-400" />}
                    <span>
                      {fuelCost === 0
                        ? vehicle.isElectric ? 'البطارية فل' : 'البنزين فل'
                        : `${vehicle.isElectric ? 'شحن كهرباء' : 'فل بنزين'} (${fuelCost} ₪)`}
                    </span>
                  </button>
                  <button
                    disabled={repairCost === 0 || save.cash < repairCost}
                    onClick={() => onRepairFull(repairCost)}
                    className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-[#1a222c] hover:bg-[#232d3b] border border-white/10 disabled:opacity-45 text-xs font-bold text-white transition-colors"
                  >
                    <Wrench className="w-4 h-4 text-amber-400" />
                    <span>{repairCost === 0 ? 'السيارة سليمة' : `تصليح (${repairCost} ₪)`}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'fleet' && (
            <div className="space-y-4">
              {save.vehicleLoans.length > 0 && (
                <div className="bg-[#16212e] border border-sky-400/35 rounded-xl p-3.5 text-xs space-y-1.5">
                  <div className="font-bold text-sky-300 flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4" />
                    <span>أقساط السيارات النشطة (تُخصم تلقائياً بعد كل رحلة):</span>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {save.vehicleLoans.map((loan) => (
                      <div key={loan.vehicleId} className="bg-black/30 rounded-lg px-3 py-1.5 text-white">
                        <strong>{VEHICLES[loan.vehicleId].name}</strong>: متبقي{' '}
                        <span className="text-amber-300 tabular-nums">{loan.remainingBalance} ₪</span> ({loan.tripsRemaining} رحلات ×{' '}
                        {loan.installmentAmount} ₪)
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Brand filter pills for huge dealership */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {['الكل', 'مصفح VIP', 'بيجو', 'سكودا', 'مرسيدس', 'فولكس فاجن', 'هيونداي'].map((b) => (
                    <button
                      key={b}
                      onClick={() => setBrandFilter(b)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        brandFilter === b
                          ? 'bg-amber-400 text-[#121418]'
                          : 'bg-[#1a1f28] text-[#cbd5e1] border border-white/10 hover:bg-white/10'
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
                <span className="text-xs text-[#9ca3af] tabular-nums">
                  {VEHICLE_LIST.filter((v) => brandFilter === 'الكل' || v.brand === brandFilter).length} سيارات متوفرة
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {VEHICLE_LIST.filter((v) => brandFilter === 'الكل' || v.brand === brandFilter).map((v) => {
                  const owned = save.ownedVehicles.includes(v.id);
                  const selected = save.selectedVehicle === v.id;
                  const vStats = getEffectiveStats(v, save.upgrades);
                  const isFinance = financeMode[v.id] ?? false;
                  const savedTx: TransmissionMode = v.isElectric
                    ? 'auto'
                    : (save.vehicleTransmissions[v.id] ?? v.transmission);
                  const chosenTx: TransmissionMode = v.isElectric
                    ? 'auto'
                    : (txChoice[v.id] ?? v.transmission);
                  const autoSurcharge =
                    !owned && !v.isElectric && v.transmission === 'manual' && chosenTx === 'auto'
                      ? AUTO_TRANSMISSION_PREMIUM
                      : 0;
                  const effectivePrice = v.price + autoSurcharge;
                  const plan = calcInstallmentPlan(effectivePrice, downChoice, termChoice);
                  const soundLabel =
                    v.engineProfile === 'peugeot'
                      ? 'صوت بيجو'
                      : v.engineProfile === 'skoda_tdi'
                        ? 'صوت TDI'
                        : v.engineProfile === 'van_diesel'
                          ? 'ديزل سرفيس'
                          : v.engineProfile === 'electric'
                            ? 'صامت EV'
                            : 'تيربو';

                  return (
                    <div
                      key={v.id}
                      className={`flex flex-col justify-between p-4 rounded-xl border transition-colors ${
                        selected ? 'bg-[#202631] border-amber-400/75' : 'bg-[#1a1f28] border-white/10'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5 text-xs">
                          <span className={v.isElectric ? 'text-sky-300 font-bold' : 'text-amber-200/90 font-bold'}>
                            {v.brand} · {soundLabel}
                          </span>
                          {selected ? (
                            <span className="font-bold text-amber-400">مفعّلة</span>
                          ) : (
                            <span className="text-[#9ca3af] tabular-nums">×{v.fareMultiplier.toFixed(2)}</span>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display text-lg font-bold text-white">{v.name}</h3>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                              (owned ? savedTx : chosenTx) === 'manual'
                                ? 'bg-amber-400/20 text-amber-300 border border-amber-400/35'
                                : 'bg-sky-400/20 text-sky-300 border border-sky-400/35'
                            }`}
                          >
                            {(owned ? savedTx : chosenTx) === 'manual' ? 'جير عادي' : 'أوتوماتيك'}
                          </span>
                        </div>
                        <p className="text-xs text-[#a1a9b8] mt-1 min-h-[34px]">{v.subtitle}</p>
                        <div className="mt-3 space-y-1 text-xs">
                          <div className="flex justify-between">
                            <span className="text-[#9ca3af]">السرعة القصوى</span>
                            <span className="font-bold text-white tabular-nums">{Math.round(vStats.maxSpeedKmh)} كم/س</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#9ca3af]">{v.isElectric ? 'البطارية' : 'الخزان'}</span>
                            <span className="font-bold text-white tabular-nums">
                              {vStats.fuelCapacity} {v.isElectric ? 'kWh' : 'لتر'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#9ca3af]">المقاعد</span>
                            <span className="font-bold text-amber-300 tabular-nums">{v.seats} ركاب</span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 space-y-2">
                        {owned ? (
                          <>
                            {!v.isElectric && (
                              <div className="grid grid-cols-2 gap-1 p-0.5 bg-[#12151a] rounded-lg text-[11px] font-bold">
                                <button
                                  onClick={() => onSetVehicleTransmission(v.id, 'manual')}
                                  className={`py-1 rounded transition-colors ${
                                    savedTx === 'manual' ? 'bg-amber-400 text-[#121418]' : 'text-[#9ca3af] hover:text-white'
                                  }`}
                                >
                                  جير عادي
                                </button>
                                <button
                                  onClick={() => onSetVehicleTransmission(v.id, 'auto')}
                                  className={`py-1 rounded transition-colors ${
                                    savedTx === 'auto' ? 'bg-sky-400 text-[#121418]' : 'text-[#9ca3af] hover:text-white'
                                  }`}
                                >
                                  أوتوماتيك
                                </button>
                              </div>
                            )}
                            <button
                              onClick={() => onSelectVehicle(v.id)}
                              disabled={selected}
                              className={`w-full py-2.5 rounded-lg text-sm font-bold transition-colors ${
                                selected ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 hover:bg-white/15 text-white'
                              }`}
                            >
                              {selected ? 'السيارة المختارة' : 'اختر للقيادة'}
                            </button>
                          </>
                        ) : (
                          <>
                            {!v.isElectric && (
                              <div className="grid grid-cols-2 gap-1 p-0.5 bg-[#12151a] rounded-lg text-[11px] font-bold">
                                <button
                                  onClick={() => setTxChoice((p) => ({ ...p, [v.id]: 'manual' }))}
                                  className={`py-1 rounded transition-colors ${
                                    chosenTx === 'manual' ? 'bg-amber-400 text-[#121418]' : 'text-[#9ca3af] hover:text-white'
                                  }`}
                                >
                                  جير عادي
                                </button>
                                <button
                                  onClick={() => setTxChoice((p) => ({ ...p, [v.id]: 'auto' }))}
                                  className={`py-1 rounded transition-colors ${
                                    chosenTx === 'auto' ? 'bg-sky-400 text-[#121418]' : 'text-[#9ca3af] hover:text-white'
                                  }`}
                                >
                                  {v.transmission === 'manual' ? `أوتو (+${AUTO_TRANSMISSION_PREMIUM})` : 'أوتوماتيك'}
                                </button>
                              </div>
                            )}

                            <div className="grid grid-cols-2 gap-1 p-0.5 bg-[#12151a] rounded-lg text-[11px] font-bold">
                              <button
                                onClick={() => setFinanceMode((p) => ({ ...p, [v.id]: false }))}
                                className={`py-1 rounded ${!isFinance ? 'bg-amber-400 text-[#121418]' : 'text-[#9ca3af]'}`}
                              >
                                شراء كاش
                              </button>
                              <button
                                onClick={() => setFinanceMode((p) => ({ ...p, [v.id]: true }))}
                                className={`py-1 rounded ${isFinance ? 'bg-sky-400 text-[#121418]' : 'text-[#9ca3af]'}`}
                              >
                                بالتقسيط
                              </button>
                            </div>

                            {!isFinance ? (
                              <button
                                disabled={save.cash < effectivePrice}
                                onClick={() => onBuyVehicle(v.id, chosenTx)}
                                className="w-full py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-[#121418] text-sm font-bold tabular-nums transition-colors"
                              >
                                كاش — {effectivePrice} ₪
                              </button>
                            ) : (
                              <div className="bg-[#12161d] border border-sky-400/25 rounded-lg p-2.5 space-y-2 text-[11px]">
                                <div className="flex items-center justify-between">
                                  <span className="text-[#9ca3af]">دفعة أولى:</span>
                                  <div className="flex gap-1">
                                    {([0.25, 0.4] as const).map((pct) => (
                                      <button
                                        key={pct}
                                        onClick={() => setDownChoice(pct)}
                                        className={`px-2 py-0.5 rounded font-bold ${
                                          downChoice === pct ? 'bg-sky-400 text-[#121418]' : 'bg-white/10 text-white'
                                        }`}
                                      >
                                        {pct * 100}%
                                      </button>
                                    ))}
                                  </div>
                                </div>
                                <div className="flex items-center justify-between">
                                  <span className="text-[#9ca3af]">الأقساط:</span>
                                  <div className="flex gap-1">
                                    {([4, 8] as const).map((t) => (
                                      <button
                                        key={t}
                                        onClick={() => setTermChoice(t)}
                                        className={`px-2 py-0.5 rounded font-bold ${
                                          termChoice === t ? 'bg-sky-400 text-[#121418]' : 'bg-white/10 text-white'
                                        }`}
                                      >
                                        {t} رحلات
                                      </button>
                                    ))}
                                  </div>
                                </div>
                                <div className="text-sky-200 flex justify-between font-bold">
                                  <span>الدفعة الأولى:</span>
                                  <span className="tabular-nums">{plan.downPayment} ₪</span>
                                </div>
                                <div className="text-[#cbd5e1] flex justify-between">
                                  <span>القسط / رحلة:</span>
                                  <span className="tabular-nums">{plan.installmentAmount} ₪</span>
                                </div>
                                <button
                                  disabled={save.cash < plan.downPayment}
                                  onClick={() => onBuyVehicleInstallment(v.id, downChoice, termChoice, chosenTx)}
                                  className="w-full py-2 rounded-lg bg-sky-400 hover:bg-sky-300 disabled:opacity-45 text-[#121418] text-xs font-bold transition-colors"
                                >
                                  استلم الآن بدفعة {plan.downPayment} ₪
                                </button>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'upgrades' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#1a1f28] border border-white/10 rounded-xl px-4 py-3 text-xs sm:text-sm">
                <div className="text-[#a1a9b8]">
                  التعديلات تُطبّق فوراً على سيارتك الحالية: <strong className="text-white">{vehicle.name}</strong>
                </div>
                <div className="flex flex-wrap items-center gap-4 tabular-nums">
                  <span className="text-amber-300 font-bold">
                    السرعة: {Math.round(stats.maxSpeedKmh)} كم/س
                  </span>
                  <span className="text-orange-300 font-bold">
                    التسارع: {stats.acceleration.toFixed(1)}
                  </span>
                  <span className="text-sky-300 font-bold">
                    التماسك: {stats.handling.toFixed(2)}
                  </span>
                  <span className="text-emerald-300 font-bold">
                    الهيكل: {Math.round(stats.maxHealth)}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {UPGRADES.map((spec) => {
                  const lvl = save.upgrades[spec.key];
                  const isMax = lvl >= spec.maxLevel;
                  const cost = getUpgradeCost(spec, lvl);
                  return (
                    <div
                      key={spec.key}
                      className="p-4 rounded-xl bg-[#1a1f28] border border-white/10 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            {UPGRADE_ICONS[spec.key]}
                            <h3 className="font-bold text-white">{spec.name}</h3>
                          </div>
                          <span className="text-xs font-bold text-amber-400 tabular-nums">
                            مستوى {lvl} / {spec.maxLevel}
                          </span>
                        </div>
                        <p className="text-xs text-[#a1a9b8] mt-1.5">{spec.desc}</p>
                        <div className="flex gap-1.5 mt-3">
                          {Array.from({ length: spec.maxLevel }).map((_, i) => (
                            <div key={i} className={`h-2 flex-1 rounded-sm ${i < lvl ? 'bg-amber-400' : 'bg-white/10'}`} />
                          ))}
                        </div>
                      </div>
                      <button
                        disabled={isMax || save.cash < cost}
                        onClick={() => onBuyUpgrade(spec.key)}
                        className="w-full py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-[#121418] text-sm font-bold tabular-nums transition-colors"
                      >
                        {isMax ? 'وصلت للحد الأقصى' : `تطوير — ${cost} ₪`}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Custom License Plate & Windshield Hanging Charm Studio */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* License Plate Customizer */}
                <div className="p-4 rounded-xl bg-[#1a1f28] border border-white/10 space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-white text-sm sm:text-base">تخصيص لوحة الأرقام</h3>
                      <p className="text-[11px] text-[#9ca3af]">تظهر فوراً على مقدمة ومؤخرة السيارة</p>
                    </div>
                    {(() => {
                      const st = PLATE_STYLE_OPTIONS.find((o) => o.id === save.licensePlateStyle) ?? PLATE_STYLE_OPTIONS[0];
                      return (
                        <div
                          dir="ltr"
                          className={`flex items-center overflow-hidden rounded-md border-2 ${st.borderClass} ${st.bgClass} shadow-md h-9 min-w-[146px]`}
                        >
                          <div className={`${st.stripClass} h-full ${st.id === 'pal_taxi' ? 'w-10 border-r border-[#dcfce7]' : 'w-8'} flex items-center justify-center text-[11px] font-black text-white shrink-0`}>
                            {st.id === 'pal_taxi' ? (
                              <svg viewBox="0 0 36 24" preserveAspectRatio="none" className="w-full h-full">
                                <rect width="36" height="8" y="0" fill="#0a0a0a" />
                                <rect width="36" height="8" y="8" fill="#ffffff" />
                                <rect width="36" height="8" y="16" fill="#16a34a" />
                                <polygon points="0,0 16,12 0,24" fill="#dc2626" />
                              </svg>
                            ) : (
                              st.badge
                            )}
                          </div>
                          <div className={`flex-1 text-center px-2 font-display text-sm font-black tracking-wider ${st.textClass}`}>
                            {(save.licensePlateText || '6-1234-P').toUpperCase()}
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      maxLength={10}
                      dir="ltr"
                      value={save.licensePlateText}
                      onChange={(e) =>
                        onUpdateSettings({
                          licensePlateText: e.target.value.replace(/[^a-zA-Z0-9\-\s]/g, '').slice(0, 10),
                        })
                      }
                      placeholder="6-1234-P"
                      className="flex-1 min-w-[140px] px-3 py-2 rounded-lg bg-[#101319] border border-white/15 text-white font-display text-sm tracking-widest text-center uppercase focus:outline-none focus:border-amber-400"
                    />
                    {['6-1234-P', '05-999-A', 'VIP-777', 'NABLUS'].map((preset) => (
                      <button
                        key={preset}
                        onClick={() => onUpdateSettings({ licensePlateText: preset })}
                        className="px-2.5 py-2 rounded-lg bg-white/8 hover:bg-white/15 text-[11px] font-bold text-[#e5e7eb] tabular-nums transition-colors"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {PLATE_STYLE_OPTIONS.map((opt) => {
                      const active = save.licensePlateStyle === opt.id;
                      return (
                        <button
                          key={opt.id}
                          onClick={() => onUpdateSettings({ licensePlateStyle: opt.id })}
                          className={`p-2 rounded-lg border text-right transition-colors ${
                            active
                              ? 'bg-amber-400/15 border-amber-400 text-amber-200'
                              : 'bg-[#12161d] border-white/10 text-[#cbd5e1] hover:border-white/25'
                          }`}
                        >
                          <div
                            dir="ltr"
                            className={`flex items-center overflow-hidden rounded border ${opt.borderClass} ${opt.bgClass} h-5 mb-1.5`}
                          >
                            <div className={`${opt.stripClass} h-full ${opt.id === 'pal_taxi' ? 'w-6 border-r border-[#dcfce7]' : 'w-4'} flex items-center justify-center text-[7px] font-black text-white shrink-0`}>
                              {opt.id === 'pal_taxi' ? (
                                <svg viewBox="0 0 36 24" preserveAspectRatio="none" className="w-full h-full">
                                  <rect width="36" height="8" y="0" fill="#0a0a0a" />
                                  <rect width="36" height="8" y="8" fill="#ffffff" />
                                  <rect width="36" height="8" y="16" fill="#16a34a" />
                                  <polygon points="0,0 16,12 0,24" fill="#dc2626" />
                                </svg>
                              ) : (
                                opt.badge
                              )}
                            </div>
                            <span className={`flex-1 text-center text-[8px] font-black ${opt.textClass}`}>888</span>
                          </div>
                          <div className="text-[11px] font-bold truncate">{opt.label}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Windshield Hanging Charms & Medallions */}
                <div className="p-4 rounded-xl bg-[#1a1f28] border border-white/10 space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-white text-sm sm:text-base">تعليقات وميداليات الزجاج الأمامي</h3>
                      <p className="text-[11px] text-[#9ca3af]">تتأرجح بفيزياء واقعية أسفل المرآة في الكاميرا الداخلية [C]</p>
                    </div>
                    <div className="flex flex-col items-center shrink-0">
                      <div className="w-10 h-2 rounded-sm bg-[#2b313c] border border-white/15" />
                      <div className="w-px h-3 bg-amber-300/70" />
                      <span className="text-xl leading-none">
                        {(WINDSHIELD_CHARMS.find((c) => c.id === save.windshieldCharm) ?? WINDSHIELD_CHARMS[0]).icon}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                    {WINDSHIELD_CHARMS.map((charm) => {
                      const active = save.windshieldCharm === charm.id;
                      return (
                        <button
                          key={charm.id}
                          onClick={() => onUpdateSettings({ windshieldCharm: charm.id })}
                          className={`p-2.5 rounded-lg border text-right transition-colors ${
                            active
                              ? 'bg-emerald-500/18 border-emerald-400 text-emerald-200'
                              : 'bg-[#12161d] border-white/10 text-[#cbd5e1] hover:border-white/25'
                          }`}
                        >
                          <div className={`text-lg leading-none mb-1 ${charm.accentClass}`}>{charm.icon}</div>
                          <div className="text-[11px] font-bold truncate">{charm.label}</div>
                          <div className="text-[9.5px] text-[#9ca3af] truncate mt-0.5">{charm.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'stats' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="p-3.5 rounded-xl bg-[#1a1f28] border border-white/10 text-center">
                  <div className="font-display text-2xl font-bold text-amber-400 tabular-nums">{avgRating.toFixed(1)} ★</div>
                  <div className="text-xs text-[#9ca3af] mt-0.5">التقييم العام</div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#1a1f28] border border-white/10 text-center">
                  <div className="font-display text-2xl font-bold text-white tabular-nums">{save.completedTrips}</div>
                  <div className="text-xs text-[#9ca3af] mt-0.5">رحلة مكتملة</div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#1a1f28] border border-white/10 text-center">
                  <div className="font-display text-2xl font-bold text-emerald-400 tabular-nums">{save.totalEarned} ₪</div>
                  <div className="text-xs text-[#9ca3af] mt-0.5">إجمالي الأرباح</div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#1a1f28] border border-white/10 text-center">
                  <div className="font-display text-2xl font-bold text-white tabular-nums">{save.totalKm} كم</div>
                  <div className="text-xs text-[#9ca3af] mt-0.5">المسافة المقطوعة</div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#1a1f28] border border-white/10 text-center">
                  <div className={`font-display text-2xl font-bold tabular-nums ${save.debt > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                    {save.debt} ₪
                  </div>
                  <div className="text-xs text-[#9ca3af] mt-0.5">ديون المخالفات</div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#1a1f28] border border-white/10 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-white">المؤثرات الصوتية</span>
                  <button
                    onClick={() => onUpdateSettings({ soundEnabled: !save.soundEnabled })}
                    className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      save.soundEnabled ? 'bg-emerald-500 text-[#121418]' : 'bg-white/10 text-white'
                    }`}
                  >
                    {save.soundEnabled ? 'مفعّل' : 'مكتوم'}
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-white">مخشير (لاسلكي) التكاسي الدوري</span>
                  <button
                    onClick={() =>
                      onUpdateSettings({
                        radioEnabled: !save.radioEnabled,
                        radioStation: !save.radioEnabled
                          ? save.radioStation === 'off'
                            ? 'turath'
                            : save.radioStation
                          : 'off',
                      })
                    }
                    className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      save.radioEnabled ? 'bg-amber-400 text-[#121418]' : 'bg-white/10 text-white'
                    }`}
                  >
                    {save.radioEnabled ? 'مفعّل' : 'موقوف'}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm font-semibold text-white">أزرار اللمس على الشاشة</span>
                  <div className="flex items-center gap-1 p-1 bg-[#12151a] rounded-lg">
                    {[
                      { id: 'auto', label: 'تلقائي' },
                      { id: 'on', label: 'إظهار' },
                      { id: 'off', label: 'إخفاء' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => onUpdateSettings({ touchControls: opt.id as SaveState['touchControls'] })}
                        className={`px-3 py-1 rounded text-xs font-bold transition-colors ${
                          save.touchControls === opt.id ? 'bg-amber-400 text-[#121418]' : 'text-[#aeb5c2]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-white/10 text-xs text-[#a1a9b8] leading-relaxed">
                  التحكم: <strong>W/S</strong> أو الأسهم للسرعة والفرامل · <strong>A/D</strong> للتوجيه · <strong>Space</strong> جلنط · <strong>F</strong> وضع التفحيط · <strong>H</strong> زامور · <strong>C</strong> الكاميرا الداخلية · <strong>M</strong> الخريطة الكاملة المباشرة · <strong>L</strong> الأضواء · <strong>P</strong> الهاتف · <strong>R</strong> تعبئة / شحن بالمحطة.
                </div>
              </div>

              <div className="flex justify-end">
                {!confirmReset ? (
                  <button
                    onClick={() => setConfirmReset(true)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-red-300 hover:bg-red-500/15 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>تصفير التقدم والبدء من جديد</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-red-300">متأكد من التصفير الكامل؟</span>
                    <button
                      onClick={() => {
                        onResetSave();
                        setConfirmReset(false);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold"
                    >
                      نعم، صفّر
                    </button>
                    <button
                      onClick={() => setConfirmReset(false)}
                      className="px-3 py-1.5 rounded-lg bg-white/10 text-white text-xs font-bold"
                    >
                      إلغاء
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
