export type CityId =
  | 'nablus'
  | 'ramallah'
  | 'jenin'
  | 'tulkarm'
  | 'qalqilya'
  | 'tubas'
  | 'bethlehem'
  | 'hebron';

export type TimeOfDay = 'morning' | 'midday' | 'sunset' | 'night';

export type WeatherMode = 'clear' | 'rain' | 'fog';

export type VehicleId =
  | 'classic_sedan'
  | 'peugeot_301'
  | 'skoda_octavia'
  | 'vw_caddy'
  | 'service_van'
  | 'peugeot_508'
  | 'skoda_superb'
  | 'mountain_turbo'
  | 'mercedes_sprinter'
  | 'electric_ev'
  | 'armored_suv';

export type EngineSoundProfile = 'peugeot' | 'skoda_tdi' | 'van_diesel' | 'sport_turbo' | 'electric';

export type TransmissionMode = 'manual' | 'auto';

export const AUTO_TRANSMISSION_PREMIUM = 450;

export type UpgradeKey = 'engine' | 'turbo' | 'gearbox' | 'brakes' | 'fuel' | 'armor';

export type CameraMode = 'chase' | 'interior' | 'hood' | 'far';

export type GamePhase =
  | 'title'
  | 'playing'
  | 'paused'
  | 'summary'
  | 'out_of_fuel'
  | 'wrecked';

export type TerrainTheme = 'mountains' | 'hills' | 'valley' | 'orchards';

export interface CityInfo {
  id: CityId;
  name: string;
  heName: string;
  enName: string;
  landmark: string;
  regionDesc: string;
  theme: TerrainTheme;
  elevation: number;
  mapX: number;
  mapY: number;
  accentColor: string;
  skyTint: string;
  unlockCost: number;
  unlockTripsReq: number;
}

export interface RouteDef {
  id: string;
  from: CityId;
  to: CityId;
  lengthMeters: number;
  displayKm: number;
  baseFare: number;
  checkpoints: number;
  checkpointNames: string[];
  sideRoads: string[];
  speedBumps: number;
  fuelStations: number;
  trafficLights: number;
  roundabouts: number;
  difficulty: 1 | 2 | 3;
  theme: TerrainTheme;
  roadTitle: string;
  curveFactor: number;
  hillFactor: number;
  seed: number;
}

export interface VehicleSpec {
  id: VehicleId;
  brand: string;
  name: string;
  subtitle: string;
  price: number;
  seats: number;
  fareMultiplier: number;
  maxSpeedKmh: number;
  acceleration: number;
  brakeForce: number;
  handling: number;
  fuelCapacity: number;
  fuelBurnRate: number;
  maxHealth: number;
  bodyStyle: 'sedan' | 'van' | 'sport' | 'ev' | 'suv';
  engineProfile: EngineSoundProfile;
  transmission: TransmissionMode;
  primaryColor: number;
  isElectric: boolean;
}

export interface VehicleLoan {
  vehicleId: VehicleId;
  downPayment: number;
  totalPrice: number;
  remainingBalance: number;
  installmentAmount: number;
  tripsRemaining: number;
  totalInstallments: number;
}

export interface UpgradeSpec {
  key: UpgradeKey;
  name: string;
  desc: string;
  maxLevel: number;
  baseCost: number;
  stepCost: number;
}

export interface SaveState {
  cash: number;
  debt: number;
  currentCity: CityId;
  unlockedCities: CityId[];
  selectedVehicle: VehicleId;
  ownedVehicles: VehicleId[];
  vehicleTransmissions: Partial<Record<VehicleId, TransmissionMode>>;
  vehicleLoans: VehicleLoan[];
  upgrades: Record<UpgradeKey, number>;
  fuelPct: number;
  healthPct: number;
  completedTrips: number;
  totalEarned: number;
  totalKm: number;
  bestTip: number;
  ratingSum: number;
  ratingCount: number;
  soundEnabled: boolean;
  radioEnabled: boolean;
  radioStation: RadioStationId;
  radioVolume: number;
  touchControls: 'auto' | 'on' | 'off';
  timeOfDay: TimeOfDay;
  weather: WeatherMode;
  licensePlateText: string;
  licensePlateStyle: LicensePlateStyle;
  windshieldCharm: WindshieldCharmId;
  deviceMode: DeviceMode;
}

export type DeviceMode = 'desktop' | 'mobile';

export type LicensePlateStyle = 'pal_green' | 'pal_taxi' | 'pal_ev' | 'vip_black';

export type WindshieldCharmId =
  | 'none'
  | 'olive_tasbih'
  | 'kuffiyeh_charm'
  | 'evil_eye'
  | 'crescent_star'
  | 'pine_fresh'
  | 'gold_medal';

export const PLATE_STYLE_OPTIONS: {
  id: LicensePlateStyle;
  label: string;
  badge: string;
  bgClass: string;
  stripClass: string;
  textClass: string;
  borderClass: string;
}[] = [
  {
    id: 'pal_green',
    label: 'فلسطينية خضراء',
    badge: 'P',
    bgClass: 'bg-[#15803d]',
    stripClass: 'bg-[#14532d]',
    textClass: 'text-white',
    borderClass: 'border-[#dcfce7]',
  },
  {
    id: 'pal_taxi',
    label: 'عمومي / تاكسي',
    badge: 'P',
    bgClass: 'bg-[#15803d]',
    stripClass: 'bg-[#0a0a0a]',
    textClass: 'text-white',
    borderClass: 'border-[#dcfce7]',
  },
  {
    id: 'pal_ev',
    label: 'مركبة كهربائية',
    badge: 'EV',
    bgClass: 'bg-[#e0f2fe]',
    stripClass: 'bg-[#0284c7]',
    textClass: 'text-[#0c4a6e]',
    borderClass: 'border-[#0369a1]',
  },
  {
    id: 'vip_black',
    label: 'VIP سوداء ذهبية',
    badge: 'VIP',
    bgClass: 'bg-[#111318]',
    stripClass: 'bg-[#d97706]',
    textClass: 'text-[#fde047]',
    borderClass: 'border-[#f59e0b]',
  },
];

export const WINDSHIELD_CHARMS: {
  id: WindshieldCharmId;
  label: string;
  desc: string;
  icon: string;
  accentClass: string;
}[] = [
  { id: 'none', label: 'بدون تعليقة', desc: 'زجاج صافي وبسيط', icon: '✕', accentClass: 'text-[#9ca3af]' },
  { id: 'olive_tasbih', label: 'مسبحة زيتون', desc: 'خشب زيتون فلسطيني أصيل', icon: '📿', accentClass: 'text-emerald-300' },
  { id: 'kuffiyeh_charm', label: 'ميدالية كوفية', desc: 'شال تراثي أبيض وأسود', icon: '🧣', accentClass: 'text-white' },
  { id: 'evil_eye', label: 'خرزة زرقاء', desc: 'خرزة الحماية الكلاسيكية', icon: '🧿', accentClass: 'text-sky-300' },
  { id: 'crescent_star', label: 'هلال ذهبي', desc: 'ميدالية معدنية لامعة', icon: '🌙', accentClass: 'text-amber-300' },
  { id: 'pine_fresh', label: 'معطّر جبل الأخضر', desc: 'رائحة الصنوبر المنعشة', icon: '🌲', accentClass: 'text-emerald-400' },
  { id: 'gold_medal', label: 'ميدالية الكابتن', desc: 'شعار سائق الخط المميّز', icon: '🏅', accentClass: 'text-yellow-300' },
];

export type RadioStationId = 'off' | 'turath' | 'tarab' | 'akhbar' | 'hawar' | 'dispatch';

export interface RadioSegment {
  title: string;
  subtitle: string;
  kind: 'song' | 'news' | 'interview' | 'dispatch';
}

export interface RadioStationSpec {
  id: RadioStationId;
  freq: string;
  shortName: string;
  name: string;
  genre: string;
  mood: 'off' | 'folk' | 'tarab' | 'news' | 'talk' | 'dispatch';
  accentClass: string;
  textClass: string;
  barColorClass: string;
  segments: RadioSegment[];
}

export type PassengerType = 'tourist' | 'student' | 'business' | 'family' | 'medical';

export interface PassengerTypeSpec {
  id: PassengerType;
  label: string;
  icon: string;
  accentClass: string;
  badgeTextClass: string;
  fareMult: number;
  patienceDrainMult: number;
  specialBonusTitle: string;
  specialBonusCondition: string;
  specialBonusPct: number;
  names: string[];
  notes: string[];
}

export const PASSENGER_TYPES: Record<PassengerType, PassengerTypeSpec> = {
  tourist: {
    id: 'tourist',
    label: 'سياح',
    icon: '📸',
    accentClass: 'bg-sky-500/18 border-sky-400/40',
    badgeTextClass: 'text-sky-300',
    fareMult: 1.32,
    patienceDrainMult: 0.85,
    specialBonusTitle: 'جولة سياحية ممتعة',
    specialBonusCondition: 'قيادة هادئة دون حوادث للاستمتاع بالمناظر',
    specialBonusPct: 0.42,
    names: ['مجموعة سياح أجانب', 'رحلة تصوير سياحية', 'عائلة سياح من الداخل', 'وفد زوار للبلدة القديمة'],
    notes: ['يريدون الاستمتاع بمناظر الجبال والتصوير بهدوء', 'جولة استكشافية للمعالم — إكرامية للقيادة الناعمة'],
  },
  student: {
    id: 'student',
    label: 'طلاب جامعة',
    icon: '🎓',
    accentClass: 'bg-violet-500/18 border-violet-400/40',
    badgeTextClass: 'text-violet-300',
    fareMult: 0.96,
    patienceDrainMult: 1.15,
    specialBonusTitle: 'لحقت المحاضرة!',
    specialBonusCondition: 'وصول سريع قبل بدء المحاضرة أو الامتحان',
    specialBonusPct: 0.4,
    names: ['طلاب جامعة النجاح', 'طالبات جامعة بيرزيت', 'شباب الكلية التقنية', 'مجموعة طلاب لامتحان'],
    notes: ['موعد امتحان مستعجل — لا تتأخر عليهم!', 'محاضرة الساعة الثامنة — مكافأة لو وصلت سريعاً'],
  },
  business: {
    id: 'business',
    label: 'رجال أعمال',
    icon: '💼',
    accentClass: 'bg-amber-500/18 border-amber-400/45',
    badgeTextClass: 'text-amber-300',
    fareMult: 1.48,
    patienceDrainMult: 1.35,
    specialBonusTitle: 'صفقة VIP مثالية',
    specialBonusCondition: 'وصول سريع بلا حوادث ولا تجاوز إشارة حمراء',
    specialBonusPct: 0.55,
    names: ['رجل الأعمال سامي حداد', 'المدير التنفيذي طارق عابد', 'وفد تجاري للشركة', 'المستشار ناصر خليل'],
    notes: ['اجتماع VIP حاسم — أعلى أجرة وإكرامية للالتزام', 'يكره المطبات والمخالفات — يطلب دقة وسرعة'],
  },
  family: {
    id: 'family',
    label: 'عائلة',
    icon: '👨‍👩‍👧',
    accentClass: 'bg-emerald-500/18 border-emerald-400/40',
    badgeTextClass: 'text-emerald-300',
    fareMult: 1.15,
    patienceDrainMult: 0.92,
    specialBonusTitle: 'رحلة عائلية آمنة',
    specialBonusCondition: 'رضا ركاب 80% أو أكثر عند الوصول',
    specialBonusPct: 0.36,
    names: ['عائلة أبو يوسف', 'أم خالد والأولاد', 'عائلة أبو محمد', 'أقارب لزيارة عائلية'],
    notes: ['معهم أطفال وحقائب — يفضلون القيادة الآمنة', 'توصيلة عائلية مريحة لمجمع السرفيس الرئيسي'],
  },
  medical: {
    id: 'medical',
    label: 'طاقم طبي',
    icon: '🩺',
    accentClass: 'bg-rose-500/18 border-rose-400/40',
    badgeTextClass: 'text-rose-300',
    fareMult: 1.28,
    patienceDrainMult: 1.22,
    specialBonusTitle: 'إنقاذ النوبة الطبية',
    specialBonusCondition: 'وصول سريع دون تجاوز إشارة حمراء',
    specialBonusPct: 0.48,
    names: ['د. رامي عودة', 'ممرضو الطوارئ', 'الدكتورة لينا صلاح', 'فريق إسعاف مناوب'],
    notes: ['نوبة مستشفى عاجلة — السرعة والأمان ضروريان', 'بانتظارهم في قسم الطوارئ قبل تبديل الوردية'],
  },
};

export const PASSENGER_TYPE_LIST: PassengerType[] = ['tourist', 'student', 'business', 'family', 'medical'];

export interface MissionBonus {
  title: string;
  conditionText: string;
  reward: number;
  kind: 'smooth' | 'fast' | 'night' | 'full_car';
}

export interface RideRequest {
  id: string;
  passengerType: PassengerType;
  passengerName: string;
  from: CityId;
  to: CityId;
  passengers: number;
  fare: number;
  note: string;
  bonus: MissionBonus;
  specialBonusTitle: string;
  specialBonusCondition: string;
  specialBonusReward: number;
  urgent: boolean;
}

export interface ActiveTrip {
  route: RouteDef;
  timeOfDay: TimeOfDay;
  weather: WeatherMode;
  passengers: number;
  passengerType: PassengerType;
  passengerName: string;
  fareOverride?: number;
  bonus: MissionBonus;
  specialBonusTitle: string;
  specialBonusReward: number;
  isEndless: boolean;
}

export interface CheckpointStatus {
  active: boolean;
  state: 'approaching' | 'waiting' | 'cleared' | 'skipped' | 'open' | 'none';
  progress: number;
  distanceAhead: number;
  waitSecondsLeft: number;
  fineRisk: boolean;
  hasDetour: boolean;
  name: string;
}

export interface TrafficLightStatus {
  active: boolean;
  color: 'red' | 'yellow' | 'green';
  distanceAhead: number;
  secondsLeft: number;
}

export interface ActiveAccident {
  active: boolean;
  severity: 'minor' | 'major';
  playerAtFault: boolean;
  reportedPolice: boolean;
  calledAmbulance: boolean;
  description: string;
  compensation: number;
  fineAmount: number;
}

export interface LiveMapPoint {
  x: number;
  z: number;
  s: number;
}

export interface LiveMapData {
  routeTitle: string;
  fromName: string;
  toName: string;
  length: number;
  dropoffS: number;
  points: LiveMapPoint[];
  player: { x: number; z: number; heading: number; s: number; lateral: number };
  checkpoints: { x: number; z: number; s: number; name: string; cleared: boolean }[];
  sideRoads: { x: number; z: number; dirX: number; dirZ: number; name: string; isCityStreet: boolean; isClosed?: boolean }[];
  roundabouts: { x: number; z: number }[];
  trafficLights: { x: number; z: number; color: 'red' | 'yellow' | 'green' }[];
  fuelStations: { x: number; z: number; isElectric: boolean }[];
  pickupStops: { x: number; z: number; waitingCount: number; picked: boolean }[];
  police: { x: number; z: number }[];
}

export interface HudSnapshot {
  phase: GamePhase;
  speedKmh: number;
  gear: string;
  transmissionMode: TransmissionMode;
  manualGear: number;
  clutchEngaged: boolean;
  engineStalled: boolean;
  rpmPct: number;
  fuelPct: number;
  isElectric: boolean;
  healthPct: number;
  patiencePct: number;
  progressPct: number;
  distanceLeftMeters: number;
  elapsedSeconds: number;
  cash: number;
  debt: number;
  passengers: number;
  maxSeats: number;
  passengerType: PassengerType;
  passengerName: string;
  passengerStage: PassengerStage;
  passengerStageProgress: number;
  pickupBayDistance: number;
  cameraMode: CameraMode;
  headlightsOn: boolean;
  driftMode: boolean;
  driftingNow: boolean;
  driftScore: number;
  hornActive: boolean;
  offRoad: boolean;
  nearFuelStation: boolean;
  nearPickupStop: boolean;
  pickupWaitingCount: number;
  nearDropoffBay: boolean;
  policeNearby: boolean;
  policeAheadMeters: number | null;
  currentSpeedLimit: number;
  collisions: number;
  finesTotal: number;
  redLightViolations: number;
  checkpoint: CheckpointStatus;
  trafficLight: TrafficLightStatus;
  accident: ActiveAccident | null;
  toast: { text: string; tone: 'info' | 'warn' | 'good' } | null;
  radioBanner: string | null;
  activeRouteLabel: string;
  bonusText: string;
  timeOfDay: TimeOfDay;
  weather: WeatherMode;
  terrainTheme: TerrainTheme;
  inTunnel: boolean;
  turboPct: number;
  turboActive: boolean;
  comboCount: number;
  comboBanner: string | null;
  roadTokensCollected: number;
  challenge: LiveChallenge | null;
  crashFlash: number;
  cameraFlash: number;
}

export interface LiveChallenge {
  id: number;
  kind: 'speed' | 'overtake' | 'drift' | 'smooth';
  title: string;
  progress: number;
  target: number;
  reward: number;
  secondsLeft: number;
}

export type PassengerStage =
  | 'waiting_origin'
  | 'boarding_origin'
  | 'carrying'
  | 'boarding_roadside'
  | 'alighting_dropoff';

export interface LoanPaymentRecord {
  vehicleId: VehicleId;
  vehicleName: string;
  amount: number;
  tripsRemaining: number;
}

export interface TripSummary {
  route: RouteDef;
  passengerType: PassengerType;
  passengerName: string;
  passengers: number;
  pickupsCount: number;
  pickupBonus: number;
  durationSec: number;
  collisions: number;
  redLightViolations: number;
  checkpointsWaited: number;
  checkpointsWeaved: number;
  driftBonus: number;
  baseFare: number;
  comfortTip: number;
  speedBonus: number;
  missionBonusPaid: number;
  missionBonusTitle: string;
  missionAchieved: boolean;
  specialBonusTitle: string;
  specialBonusPaid: number;
  specialBonusAchieved: boolean;
  ratingStars: number;
  ratingCashBonus: number;
  debtPaid: number;
  loanPaymentsTotal: number;
  loanPayments: LoanPaymentRecord[];
  finesDeducted: number;
  fuelSpentLiters: number;
  damageTakenPct: number;
  totalEarned: number;
  netCashAdded: number;
  nextSuggestedCity: CityId;
}

export const CITIES: Record<CityId, CityInfo> = {
  jenin: {
    id: 'jenin',
    name: 'جنين',
    heName: "ג'נין",
    enName: 'Jenin',
    landmark: 'مدخل مرج ابن عامر',
    regionDesc: 'سهول زراعية واسعة ومستقيمات سريعة',
    theme: 'valley',
    elevation: 180,
    mapX: 48,
    mapY: 12,
    accentColor: '#69a85b',
    skyTint: '#9ac5e3',
    unlockCost: 480,
    unlockTripsReq: 2,
  },
  tubas: {
    id: 'tubas',
    name: 'طوباس',
    heName: 'טובאס',
    enName: 'Tubas',
    landmark: 'بوابة وادي الباذان وتياسير',
    regionDesc: 'طرق جبلية متعرجة مطلة على الأغوار',
    theme: 'hills',
    elevation: 362,
    mapX: 62,
    mapY: 22,
    accentColor: '#84cc16',
    skyTint: '#96c4df',
    unlockCost: 340,
    unlockTripsReq: 1,
  },
  tulkarm: {
    id: 'tulkarm',
    name: 'طولكرم',
    heName: 'טולכרם',
    enName: 'Tulkarm',
    landmark: 'ميدان جمال عبد الناصر',
    regionDesc: 'بساتين الحمضيات وطريق الساحل الأخضر',
    theme: 'orchards',
    elevation: 110,
    mapX: 28,
    mapY: 26,
    accentColor: '#59a67d',
    skyTint: '#90c2e0',
    unlockCost: 260,
    unlockTripsReq: 1,
  },
  nablus: {
    id: 'nablus',
    name: 'نابلس',
    heName: 'שכם',
    enName: 'Nablus',
    landmark: 'دوار المنارة وساعة نابلس',
    regionDesc: 'جبال عيبال وجرزيم ومنعطفات حادة',
    theme: 'mountains',
    elevation: 550,
    mapX: 48,
    mapY: 34,
    accentColor: '#e8b931',
    skyTint: '#87b8de',
    unlockCost: 0,
    unlockTripsReq: 0,
  },
  qalqilya: {
    id: 'qalqilya',
    name: 'قلقيلية',
    heName: 'קלקיליה',
    enName: 'Qalqilya',
    landmark: 'بوابة بساتين قلقيلية',
    regionDesc: 'طريق البساتين والبيارات الخضراء',
    theme: 'orchards',
    elevation: 85,
    mapX: 25,
    mapY: 41,
    accentColor: '#4fa38e',
    skyTint: '#8ec2de',
    unlockCost: 380,
    unlockTripsReq: 1,
  },
  ramallah: {
    id: 'ramallah',
    name: 'رام الله',
    heName: 'רמאללה',
    enName: 'Ramallah',
    landmark: 'دوار الساعة والمنارة',
    regionDesc: 'هضاب جيرية وطرق رئيسية مزدحمة',
    theme: 'hills',
    elevation: 860,
    mapX: 49,
    mapY: 57,
    accentColor: '#d98a36',
    skyTint: '#7eb2dc',
    unlockCost: 0,
    unlockTripsReq: 0,
  },
  bethlehem: {
    id: 'bethlehem',
    name: 'بيت لحم',
    heName: 'בית לחם',
    enName: 'Bethlehem',
    landmark: 'ساحة المهد ودوار بيت جالا',
    regionDesc: 'نفق جبلي وهضاب حجرية عريقة',
    theme: 'mountains',
    elevation: 775,
    mapX: 51,
    mapY: 73,
    accentColor: '#f59e0b',
    skyTint: '#83b5da',
    unlockCost: 520,
    unlockTripsReq: 2,
  },
  hebron: {
    id: 'hebron',
    name: 'الخليل',
    heName: 'חברון',
    enName: 'Hebron',
    landmark: 'دوار ابن رشد والحرم الإبراهيمي',
    regionDesc: 'أعلى جبال الضفة وكروم العنب العريقة',
    theme: 'mountains',
    elevation: 930,
    mapX: 43,
    mapY: 88,
    accentColor: '#dc6b2f',
    skyTint: '#81b0d4',
    unlockCost: 690,
    unlockTripsReq: 3,
  },
};

export const CITY_LIST: CityInfo[] = [
  CITIES.jenin,
  CITIES.tubas,
  CITIES.tulkarm,
  CITIES.nablus,
  CITIES.qalqilya,
  CITIES.ramallah,
  CITIES.bethlehem,
  CITIES.hebron,
];

export const VEHICLES: Record<VehicleId, VehicleSpec> = {
  classic_sedan: {
    id: 'classic_sedan',
    brand: 'بيجو',
    name: 'بيجو 406 تاكسي',
    subtitle: 'الأصلية بجير عادي 5 سرعات وصوت محرك بيجو المعروف على خطوط الضفة',
    price: 0,
    seats: 4,
    fareMultiplier: 1.0,
    maxSpeedKmh: 138,
    acceleration: 9.2,
    brakeForce: 29,
    handling: 2.5,
    fuelCapacity: 58,
    fuelBurnRate: 0.94,
    maxHealth: 105,
    bodyStyle: 'sedan',
    engineProfile: 'peugeot',
    transmission: 'manual',
    primaryColor: 0xf1b818,
    isElectric: false,
  },
  peugeot_301: {
    id: 'peugeot_301',
    brand: 'بيجو',
    name: 'بيجو 301 ديزل حديثة',
    subtitle: 'اقتصادية بجير عادي وعزم ممتاز على الطلعات الجبلية',
    price: 1950,
    seats: 4,
    fareMultiplier: 1.15,
    maxSpeedKmh: 152,
    acceleration: 10.0,
    brakeForce: 31,
    handling: 2.6,
    fuelCapacity: 60,
    fuelBurnRate: 0.78,
    maxHealth: 112,
    bodyStyle: 'sedan',
    engineProfile: 'peugeot',
    transmission: 'manual',
    primaryColor: 0xf6c424,
    isElectric: false,
  },
  skoda_octavia: {
    id: 'skoda_octavia',
    brand: 'سكودا',
    name: 'سكودا أوكتافيا TDI',
    subtitle: 'ملكة خطوط الضفة — سريعة وثابتة بجير عادي أو أوتوماتيك',
    price: 3400,
    seats: 4,
    fareMultiplier: 1.28,
    maxSpeedKmh: 176,
    acceleration: 12.0,
    brakeForce: 34,
    handling: 2.8,
    fuelCapacity: 62,
    fuelBurnRate: 0.86,
    maxHealth: 128,
    bodyStyle: 'sedan',
    engineProfile: 'skoda_tdi',
    transmission: 'manual',
    primaryColor: 0xebb110,
    isElectric: false,
  },
  vw_caddy: {
    id: 'vw_caddy',
    brand: 'فولكس فاجن',
    name: 'فولكس فاجن كادي سرفيس',
    subtitle: '5 ركاب · جير عادي عملي لخطوط القرى والحواجز وموفرة للوقود',
    price: 3900,
    seats: 5,
    fareMultiplier: 1.38,
    maxSpeedKmh: 146,
    acceleration: 8.8,
    brakeForce: 29,
    handling: 2.4,
    fuelCapacity: 66,
    fuelBurnRate: 0.92,
    maxHealth: 135,
    bodyStyle: 'van',
    engineProfile: 'van_diesel',
    transmission: 'manual',
    primaryColor: 0xf3ba1a,
    isElectric: false,
  },
  service_van: {
    id: 'service_van',
    brand: 'مرسيدس',
    name: 'مرسيدس فيتو سرفيس',
    subtitle: '7 ركاب · جير عادي قوي — حمّل ركاب من مواقف الطريق واربح أكثر!',
    price: 4800,
    seats: 7,
    fareMultiplier: 1.55,
    maxSpeedKmh: 136,
    acceleration: 8.0,
    brakeForce: 28,
    handling: 2.22,
    fuelCapacity: 78,
    fuelBurnRate: 1.12,
    maxHealth: 145,
    bodyStyle: 'van',
    engineProfile: 'van_diesel',
    transmission: 'manual',
    primaryColor: 0xf0aa10,
    isElectric: false,
  },
  peugeot_508: {
    id: 'peugeot_508',
    brand: 'بيجو',
    name: 'بيجو 508 تيربو VIP',
    subtitle: 'سيدان فرنسية فاخرة أوتوماتيك بسرعة عالية وصوت رياضي',
    price: 5900,
    seats: 4,
    fareMultiplier: 1.42,
    maxSpeedKmh: 188,
    acceleration: 13.0,
    brakeForce: 36,
    handling: 2.9,
    fuelCapacity: 64,
    fuelBurnRate: 0.98,
    maxHealth: 125,
    bodyStyle: 'sport',
    engineProfile: 'peugeot',
    transmission: 'auto',
    primaryColor: 0xf8c828,
    isElectric: false,
  },
  skoda_superb: {
    id: 'skoda_superb',
    brand: 'سكودا',
    name: 'سكودا سوبيرب 2.0 تيربو',
    subtitle: 'أسرع تاكسي في المعرض — أوتوماتيك ناعم وثبات خارق على الخط',
    price: 7800,
    seats: 5,
    fareMultiplier: 1.62,
    maxSpeedKmh: 205,
    acceleration: 14.0,
    brakeForce: 38,
    handling: 3.0,
    fuelCapacity: 70,
    fuelBurnRate: 1.02,
    maxHealth: 138,
    bodyStyle: 'sport',
    engineProfile: 'skoda_tdi',
    transmission: 'auto',
    primaryColor: 0xf5be18,
    isElectric: false,
  },
  mountain_turbo: {
    id: 'mountain_turbo',
    brand: 'مرسيدس',
    name: 'مرسيدس E-Class جبل تيربو',
    subtitle: 'أوتوماتيك بعزم جبار على طلعات نابلس والخليل وثبات وتفحيط ممتاز',
    price: 9200,
    seats: 4,
    fareMultiplier: 1.5,
    maxSpeedKmh: 196,
    acceleration: 13.4,
    brakeForce: 37,
    handling: 2.92,
    fuelCapacity: 68,
    fuelBurnRate: 1.08,
    maxHealth: 135,
    bodyStyle: 'sport',
    engineProfile: 'sport_turbo',
    transmission: 'auto',
    primaryColor: 0xffc61a,
    isElectric: false,
  },
  mercedes_sprinter: {
    id: 'mercedes_sprinter',
    brand: 'مرسيدس',
    name: 'سبرينتر VIP الخطوط الطويلة',
    subtitle: '9 ركاب · أوتوماتيك مريح وأعلى دخل لكل رحلة بين المدن البعيدة!',
    price: 11800,
    seats: 9,
    fareMultiplier: 1.85,
    maxSpeedKmh: 156,
    acceleration: 8.4,
    brakeForce: 30,
    handling: 2.26,
    fuelCapacity: 92,
    fuelBurnRate: 1.18,
    maxHealth: 170,
    bodyStyle: 'van',
    engineProfile: 'van_diesel',
    transmission: 'auto',
    primaryColor: 0xefa712,
    isElectric: false,
  },
  electric_ev: {
    id: 'electric_ev',
    brand: 'هيونداي',
    name: 'هيونداي أيونيك كهرباء EV',
    subtitle: 'أوتوماتيك كهربائي صامت وسريع جداً — يُشحن في محطات الكهرباء!',
    price: 13900,
    seats: 5,
    fareMultiplier: 1.68,
    maxSpeedKmh: 190,
    acceleration: 15.0,
    brakeForce: 39,
    handling: 3.02,
    fuelCapacity: 88,
    fuelBurnRate: 0.78,
    maxHealth: 140,
    bodyStyle: 'ev',
    engineProfile: 'electric',
    transmission: 'auto',
    primaryColor: 0xf7d02c,
    isElectric: true,
  },
  armored_suv: {
    id: 'armored_suv',
    brand: 'مصفح VIP',
    name: 'جيب مصفح أسود 4x4',
    subtitle: 'مجسم 3D واقعي · أوتوماتيك وتدريع فائق ضد الحوادث و6 مقاعد VIP!',
    price: 9600,
    seats: 6,
    fareMultiplier: 1.78,
    maxSpeedKmh: 176,
    acceleration: 11.4,
    brakeForce: 35,
    handling: 2.6,
    fuelCapacity: 88,
    fuelBurnRate: 1.06,
    maxHealth: 260,
    bodyStyle: 'suv',
    engineProfile: 'sport_turbo',
    transmission: 'auto',
    primaryColor: 0x161920,
    isElectric: false,
  },
};

export const VEHICLE_LIST: VehicleSpec[] = [
  VEHICLES.classic_sedan,
  VEHICLES.peugeot_301,
  VEHICLES.skoda_octavia,
  VEHICLES.vw_caddy,
  VEHICLES.service_van,
  VEHICLES.peugeot_508,
  VEHICLES.skoda_superb,
  VEHICLES.mountain_turbo,
  VEHICLES.armored_suv,
  VEHICLES.mercedes_sprinter,
  VEHICLES.electric_ev,
];

export const UPGRADES: UpgradeSpec[] = [
  {
    key: 'engine',
    name: 'المحرك الأساسي',
    desc: 'يزيد السرعة القصوى (+12 كم/س لكل مستوى) والتسارع بشكل واضح',
    maxLevel: 5,
    baseCost: 140,
    stepCost: 130,
  },
  {
    key: 'turbo',
    name: 'شاحن التيربو والشكمان',
    desc: 'دفعة تيربو قوية (+7 كم/س) وعزم إضافي على الطلوع والجبال',
    maxLevel: 5,
    baseCost: 165,
    stepCost: 145,
  },
  {
    key: 'gearbox',
    name: 'الجير الرياضي',
    desc: 'نسب غيارات أطول (+5 كم/س) واستجابة أسرع للجير العادي والأوتو',
    maxLevel: 5,
    baseCost: 135,
    stepCost: 120,
  },
  {
    key: 'brakes',
    name: 'الفرامل والتعليق',
    desc: 'فرملة أدق وتماسك أقوى بالمطر والمنعطفات والتفحيط',
    maxLevel: 5,
    baseCost: 120,
    stepCost: 110,
  },
  {
    key: 'fuel',
    name: 'الخزان / البطارية',
    desc: 'سعة أكبر للبنزين أو الكهرباء واستهلاك أوفر',
    maxLevel: 5,
    baseCost: 110,
    stepCost: 105,
  },
  {
    key: 'armor',
    name: 'الصاج والأمان',
    desc: 'يتحمل الحوادث والحواجز ويقلل مخالفات التلف',
    maxLevel: 5,
    baseCost: 130,
    stepCost: 120,
  },
];

export function getUpgradeCost(spec: UpgradeSpec, currentLevel: number): number {
  return spec.baseCost + (currentLevel - 1) * spec.stepCost;
}

export function getEffectiveStats(vehicle: VehicleSpec, upgrades: Partial<Record<UpgradeKey, number>>) {
  const eng = Math.max(0, (upgrades.engine ?? 1) - 1);
  const trb = Math.max(0, (upgrades.turbo ?? 1) - 1);
  const gbx = Math.max(0, (upgrades.gearbox ?? 1) - 1);
  const brk = Math.max(0, (upgrades.brakes ?? 1) - 1);
  const fuel = Math.max(0, (upgrades.fuel ?? 1) - 1);
  const arm = Math.max(0, (upgrades.armor ?? 1) - 1);

  return {
    maxSpeedKmh: vehicle.maxSpeedKmh + eng * 10 + trb * 7 + gbx * 5,
    acceleration: vehicle.acceleration + eng * 1.4 + trb * 1.1 + gbx * 0.65,
    hillTorqueMult: 1 + trb * 0.14 + gbx * 0.08 + eng * 0.08,
    brakeForce: vehicle.brakeForce + brk * 4.0,
    handling: vehicle.handling + brk * 0.14 + gbx * 0.04,
    fuelCapacity: vehicle.fuelCapacity + fuel * 12,
    fuelBurnRate: Math.max(0.5, vehicle.fuelBurnRate * (1 - fuel * 0.095)),
    maxHealth: vehicle.maxHealth + arm * 28,
    damageMult: Math.max(0.45, 1 - arm * 0.12),
  };
}

interface RawRouteMeta {
  from: CityId;
  to: CityId;
  displayKm: number;
  lengthMeters: number;
  baseFare: number;
  checkpoints: number;
  checkpointNames: string[];
  sideRoads: string[];
  speedBumps: number;
  fuelStations: number;
  trafficLights: number;
  roundabouts: number;
  difficulty: 1 | 2 | 3;
  theme: TerrainTheme;
  roadTitle: string;
  curveFactor: number;
  hillFactor: number;
}

const RAW_ROUTES: RawRouteMeta[] = [
  {
    from: 'nablus',
    to: 'ramallah',
    displayKm: 48,
    lengthMeters: 2850,
    baseFare: 155,
    checkpoints: 2,
    checkpointNames: ['حاجز حوارة', 'حاجز زعترة'],
    sideRoads: ['دخلة بورين', 'دخلة بيتا', 'دخلة اللبن الشرقية', 'دخلة ترمسعيا', 'دخلة بيرزيت'],
    speedBumps: 4,
    fuelStations: 2,
    trafficLights: 3,
    roundabouts: 2,
    difficulty: 3,
    theme: 'mountains',
    roadTitle: 'شارع 60 الجبلي — حوارة وزعترة وترمسعيا',
    curveFactor: 1.25,
    hillFactor: 1.35,
  },
  {
    from: 'nablus',
    to: 'jenin',
    displayKm: 41,
    lengthMeters: 2650,
    baseFare: 140,
    checkpoints: 2,
    checkpointNames: ['حاجز دير شرف', 'حاجز جنين'],
    sideRoads: ['دخلة سبسطية', 'دخلة بزاريا', 'دخلة سيلة الظهر', 'دخلة عرابة', 'دخلة قباطية'],
    speedBumps: 3,
    fuelStations: 2,
    trafficLights: 3,
    roundabouts: 2,
    difficulty: 2,
    theme: 'valley',
    roadTitle: 'طريق دير شرف — سيلة الظهر — جنين',
    curveFactor: 1.12,
    hillFactor: 1.0,
  },
  {
    from: 'nablus',
    to: 'tulkarm',
    displayKm: 29,
    lengthMeters: 2400,
    baseFare: 120,
    checkpoints: 2,
    checkpointNames: ['حاجز دير شرف', 'حاجز جبارة'],
    sideRoads: ['دخلة بيت إيبا', 'دخلة رامين', 'دخلة عنبتا', 'دخلة بلعا', 'دخلة نور شمس'],
    speedBumps: 3,
    fuelStations: 2,
    trafficLights: 2,
    roundabouts: 2,
    difficulty: 2,
    theme: 'orchards',
    roadTitle: 'طريق دير شرف — عنبتا — حاجز جبارة',
    curveFactor: 1.18,
    hillFactor: 0.9,
  },
  {
    from: 'nablus',
    to: 'qalqilya',
    displayKm: 34,
    lengthMeters: 2550,
    baseFare: 135,
    checkpoints: 2,
    checkpointNames: ['حاجز صرة', 'حاجز قلقيلية'],
    sideRoads: ['دخلة صرة', 'دخلة جيت', 'دخلة الفندق', 'دخلة عزون', 'دخلة النبي إلياس'],
    speedBumps: 3,
    fuelStations: 2,
    trafficLights: 3,
    roundabouts: 2,
    difficulty: 2,
    theme: 'hills',
    roadTitle: 'طريق حاجز صرة — جيت — عزون — قلقيلية',
    curveFactor: 0.42,
    hillFactor: 0.85,
  },
  {
    from: 'tulkarm',
    to: 'qalqilya',
    displayKm: 23,
    lengthMeters: 2200,
    baseFare: 105,
    checkpoints: 1,
    checkpointNames: ['حاجز جبارة'],
    sideRoads: ['دخلة فرعون', 'دخلة الراس', 'دخلة حبلة', 'دخلة كفر جمال', 'مدخل البساتين'],
    speedBumps: 2,
    fuelStations: 2,
    trafficLights: 2,
    roundabouts: 2,
    difficulty: 1,
    theme: 'orchards',
    roadTitle: 'طريق حاجز جبارة — بين بيارات طولكرم وقلقيلية',
    curveFactor: 0.92,
    hillFactor: 0.62,
  },
  {
    from: 'ramallah',
    to: 'qalqilya',
    displayKm: 45,
    lengthMeters: 2800,
    baseFare: 150,
    checkpoints: 2,
    checkpointNames: ['حاجز عطارة', 'حاجز قلقيلية'],
    sideRoads: ['دخلة بيرزيت', 'دخلة سلفيت', 'دخلة بديا', 'دخلة كفر ثلث', 'دخلة حبلة'],
    speedBumps: 3,
    fuelStations: 2,
    trafficLights: 3,
    roundabouts: 2,
    difficulty: 3,
    theme: 'hills',
    roadTitle: 'طريق سلفيت — كفر لاقف — قلقيلية',
    curveFactor: 1.2,
    hillFactor: 1.12,
  },
  {
    from: 'ramallah',
    to: 'tulkarm',
    displayKm: 56,
    lengthMeters: 2950,
    baseFare: 175,
    checkpoints: 2,
    checkpointNames: ['حاجز عطارة', 'حاجز جبارة'],
    sideRoads: ['دخلة روابي', 'دخلة دير استيا', 'دخلة كفر قدوم', 'دخلة شوفة', 'دخلة فرعون'],
    speedBumps: 3,
    fuelStations: 2,
    trafficLights: 3,
    roundabouts: 2,
    difficulty: 3,
    theme: 'mountains',
    roadTitle: 'طريق عطارة — المفترق الغربي — جبارة',
    curveFactor: 1.18,
    hillFactor: 1.15,
  },
  {
    from: 'ramallah',
    to: 'jenin',
    displayKm: 78,
    lengthMeters: 3450,
    baseFare: 235,
    checkpoints: 3,
    checkpointNames: ['حاجز حوارة', 'حاجز دير شرف', 'حاجز جنين'],
    sideRoads: ['دخلة سنجل', 'دخلة حوارة', 'دخلة عصيرة', 'دخلة سيلة الظهر', 'دخلة عرابة', 'دخلة قباطية'],
    speedBumps: 4,
    fuelStations: 3,
    trafficLights: 3,
    roundabouts: 2,
    difficulty: 3,
    theme: 'mountains',
    roadTitle: 'الخط السريع الطويل — رام الله · نابلس · جنين',
    curveFactor: 1.16,
    hillFactor: 1.24,
  },
  {
    from: 'jenin',
    to: 'tulkarm',
    displayKm: 36,
    lengthMeters: 2550,
    baseFare: 130,
    checkpoints: 2,
    checkpointNames: ['حاجز جنين', 'حاجز جبارة'],
    sideRoads: ['دخلة يعبد', 'دخلة باقة الشرقية', 'دخلة علار', 'دخلة دير الغصون', 'دخلة شويكة'],
    speedBumps: 3,
    fuelStations: 2,
    trafficLights: 2,
    roundabouts: 2,
    difficulty: 2,
    theme: 'valley',
    roadTitle: 'طريق عرابة ويعبد — علار — طولكرم',
    curveFactor: 0.96,
    hillFactor: 0.72,
  },
  {
    from: 'jenin',
    to: 'qalqilya',
    displayKm: 52,
    lengthMeters: 3000,
    baseFare: 170,
    checkpoints: 3,
    checkpointNames: ['حاجز جنين', 'حاجز صرة', 'حاجز قلقيلية'],
    sideRoads: ['دخلة عرابة', 'دخلة دير شرف', 'دخلة صرة', 'دخلة جيت', 'دخلة عزون'],
    speedBumps: 3,
    fuelStations: 2,
    trafficLights: 3,
    roundabouts: 2,
    difficulty: 2,
    theme: 'orchards',
    roadTitle: 'طريق جنين — صرة — قلقيلية',
    curveFactor: 1.05,
    hillFactor: 0.82,
  },
  {
    from: 'nablus',
    to: 'tubas',
    displayKm: 24,
    lengthMeters: 2350,
    baseFare: 118,
    checkpoints: 1,
    checkpointNames: ['حاجز الباذان'],
    sideRoads: ['دخلة طلوزة', 'دخلة الباذان', 'دخلة طمون', 'دخلة الفارعة', 'دخلة تياسير', 'مدخل عقابا'],
    speedBumps: 3,
    fuelStations: 2,
    trafficLights: 3,
    roundabouts: 2,
    difficulty: 2,
    theme: 'hills',
    roadTitle: 'طريق وادي الباذان — الفارعة — طوباس',
    curveFactor: 1.24,
    hillFactor: 1.12,
  },
  {
    from: 'jenin',
    to: 'tubas',
    displayKm: 27,
    lengthMeters: 2450,
    baseFare: 125,
    checkpoints: 1,
    checkpointNames: ['حاجز تياسير'],
    sideRoads: ['دخلة قباطية', 'دخلة الزبابدة', 'دخلة عقابا', 'دخلة ميثلون', 'دخلة سيريس'],
    speedBumps: 3,
    fuelStations: 2,
    trafficLights: 3,
    roundabouts: 2,
    difficulty: 2,
    theme: 'valley',
    roadTitle: 'طريق الزبابدة — عقابا — طوباس',
    curveFactor: 1.08,
    hillFactor: 0.94,
  },
  {
    from: 'ramallah',
    to: 'bethlehem',
    displayKm: 32,
    lengthMeters: 2750,
    baseFare: 150,
    checkpoints: 2,
    checkpointNames: ['حاجز الكونتينر', 'حاجز قلنديا'],
    sideRoads: ['دخلة العيزرية', 'دخلة أبو ديس', 'دخلة العبيدية', 'دخلة بيت ساحور', 'دخلة بيت جالا', 'دخلة دار صلاح'],
    speedBumps: 4,
    fuelStations: 2,
    trafficLights: 4,
    roundabouts: 2,
    difficulty: 3,
    theme: 'mountains',
    roadTitle: 'طريق وادي النار — الكونتينر — بيت لحم',
    curveFactor: 1.32,
    hillFactor: 1.35,
  },
  {
    from: 'bethlehem',
    to: 'hebron',
    displayKm: 28,
    lengthMeters: 2600,
    baseFare: 138,
    checkpoints: 2,
    checkpointNames: ['حاجز النشاش', 'حاجز فرش الهوا'],
    sideRoads: ['دخلة الخضر', 'دخلة بيت فجار', 'دخلة بيت أمر', 'دخلة العروب', 'دخلة حلحول', 'دخلة سعير'],
    speedBumps: 4,
    fuelStations: 2,
    trafficLights: 3,
    roundabouts: 2,
    difficulty: 2,
    theme: 'mountains',
    roadTitle: 'شارع 60 — بيت أمر — العروب — حلحول — الخليل',
    curveFactor: 1.18,
    hillFactor: 1.28,
  },
  {
    from: 'ramallah',
    to: 'hebron',
    displayKm: 58,
    lengthMeters: 3250,
    baseFare: 220,
    checkpoints: 3,
    checkpointNames: ['حاجز الكونتينر', 'حاجز النشاش', 'حاجز فرش الهوا'],
    sideRoads: ['دخلة العيزرية', 'دخلة العبيدية', 'دخلة الخضر', 'دخلة بيت أمر', 'دخلة العروب', 'دخلة حلحول'],
    speedBumps: 4,
    fuelStations: 3,
    trafficLights: 4,
    roundabouts: 2,
    difficulty: 3,
    theme: 'mountains',
    roadTitle: 'الخط الجبلي الكبير — رام الله · بيت لحم · الخليل',
    curveFactor: 1.25,
    hillFactor: 1.36,
  },
  {
    from: 'nablus',
    to: 'bethlehem',
    displayKm: 74,
    lengthMeters: 3400,
    baseFare: 255,
    checkpoints: 3,
    checkpointNames: ['حاجز حوارة', 'حاجز زعترة', 'حاجز الكونتينر'],
    sideRoads: ['دخلة بيتا', 'دخلة ترمسعيا', 'دخلة سنجل', 'دخلة العيزرية', 'دخلة بيت ساحور', 'دخلة بيت جالا'],
    speedBumps: 4,
    fuelStations: 3,
    trafficLights: 4,
    roundabouts: 2,
    difficulty: 3,
    theme: 'mountains',
    roadTitle: 'الخط السريع المركزي — نابلس · رام الله · بيت لحم',
    curveFactor: 1.22,
    hillFactor: 1.32,
  },
  {
    from: 'nablus',
    to: 'hebron',
    displayKm: 102,
    lengthMeters: 3800,
    baseFare: 310,
    checkpoints: 3,
    checkpointNames: ['حاجز حوارة', 'حاجز الكونتينر', 'حاجز حلحول'],
    sideRoads: ['دخلة حوارة', 'دخلة ترمسعيا', 'دخلة بيت لحم', 'دخلة العروب', 'دخلة بيت أمر', 'دخلة حلحول'],
    speedBumps: 4,
    fuelStations: 3,
    trafficLights: 4,
    roundabouts: 3,
    difficulty: 3,
    theme: 'mountains',
    roadTitle: 'خط الضفة الكبير — نابلس · رام الله · الخليل',
    curveFactor: 1.2,
    hillFactor: 1.35,
  },
];

function hashSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function getRouteBetween(from: CityId, to: CityId): RouteDef | null {
  if (from === to) return null;
  const direct = RAW_ROUTES.find((r) => r.from === from && r.to === to);
  if (direct) {
    const id = `${from}_${to}`;
    return { ...direct, id, seed: hashSeed(id) };
  }
  const reverse = RAW_ROUTES.find((r) => r.from === to && r.to === from);
  if (reverse) {
    const id = `${from}_${to}`;
    return {
      ...reverse,
      id,
      from,
      to,
      checkpointNames: [...reverse.checkpointNames].reverse(),
      sideRoads: [...reverse.sideRoads].reverse(),
      seed: hashSeed(id),
    };
  }
  // Synthesize seamless West Bank corridor between any remaining city pair
  const cFrom = CITIES[from];
  const cTo = CITIES[to];
  const geoDist = Math.hypot(cFrom.mapX - cTo.mapX, cFrom.mapY - cTo.mapY);
  const displayKm = Math.max(22, Math.round(geoDist * 1.32));
  const lengthMeters = Math.min(3700, Math.max(2250, Math.round(1700 + displayKm * 22)));
  const id = `${from}_${to}`;
  return {
    id,
    from,
    to,
    lengthMeters,
    displayKm,
    baseFare: Math.round(90 + displayKm * 2.3),
    checkpoints: displayKm > 60 ? 3 : 2,
    checkpointNames:
      displayKm > 60
        ? ['حاجز حوارة', 'حاجز زعترة', 'حاجز الكونتينر']
        : ['حاجز دير شرف', 'حاجز زعترة'],
    sideRoads: ['دخلة سبسطية', 'دخلة ترمسعيا', 'دخلة بيرزيت', 'دخلة حلحول', 'دخلة طمون', 'دخلة عنبتا'],
    speedBumps: 3,
    fuelStations: displayKm > 55 ? 3 : 2,
    trafficLights: 3,
    roundabouts: 2,
    difficulty: displayKm > 65 ? 3 : 2,
    theme: cTo.theme,
    roadTitle: `خط الضفة الغربي — ${cFrom.name} إلى ${cTo.name}`,
    curveFactor: 1.18,
    hillFactor: 1.18,
    seed: hashSeed(id),
  };
}

export function getRoutesFrom(from: CityId): RouteDef[] {
  return CITY_LIST.filter((c) => c.id !== from)
    .map((c) => getRouteBetween(from, c.id))
    .filter((r): r is RouteDef => r !== null)
    .sort((a, b) => a.displayKm - b.displayKm);
}

export function generateMissionBonus(
  route: RouteDef,
  timeOfDay: TimeOfDay,
  vehicle: VehicleSpec,
  seedOffset = 0,
): MissionBonus {
  const pool: MissionBonus[] = [
    {
      title: 'سواقة حرير',
      conditionText: 'أكمل الرحلة بدون أي اصطدام أو مخالفة',
      reward: Math.round(route.baseFare * 0.35),
      kind: 'smooth',
    },
    {
      title: 'على الوقت بالثانية',
      conditionText: `الوصول بأقل من ${Math.round(route.lengthMeters / 22)} ثانية`,
      reward: Math.round(route.baseFare * 0.32),
      kind: 'fast',
    },
  ];
  if (timeOfDay === 'night' || timeOfDay === 'sunset') {
    pool.push({
      title: 'وردية المساء',
      conditionText: 'توصيلة آمنة في الأجواء المسائية',
      reward: Math.round(route.baseFare * 0.42),
      kind: 'night',
    });
  }
  if (vehicle.seats >= 4) {
    pool.push({
      title: 'السيارة فل',
      conditionText: 'رضا ركاب أعلى من 75% عند الوصول',
      reward: Math.round(route.baseFare * 0.3),
      kind: 'full_car',
    });
  }
  return pool[(route.seed + seedOffset) % pool.length];
}

export function generateRideRequests(
  from: CityId,
  unlockedCities: CityId[],
  vehicle: VehicleSpec,
  timeOfDay: TimeOfDay,
  seed: number,
): RideRequest[] {
  const candidates = unlockedCities.filter((c) => c !== from);
  if (candidates.length === 0) return [];
  const results: RideRequest[] = [];
  // Always offer a rich diverse mix of passenger types (tourist, student, business, family, medical)!
  const count = PASSENGER_TYPE_LIST.length;

  for (let i = 0; i < count; i++) {
    const pType = PASSENGER_TYPE_LIST[(seed + i) % PASSENGER_TYPE_LIST.length];
    const spec = PASSENGER_TYPES[pType];
    const to = candidates[i % candidates.length];
    const route = getRouteBetween(from, to);
    if (!route) continue;
    const urgent = pType === 'student' || pType === 'medical' || pType === 'business';
    // Start vans with partial seats so player can pick up extra passengers roadside!
    const basePax =
      pType === 'family'
        ? Math.min(vehicle.seats, Math.max(3, vehicle.seats - 1))
        : vehicle.seats >= 6
          ? Math.max(2, vehicle.seats - 3 - (i % 2))
          : Math.max(1, vehicle.seats - 1);
    const fare = Math.round(route.baseFare * vehicle.fareMultiplier * spec.fareMult);
    const specialBonusReward = Math.round(fare * spec.specialBonusPct);
    const passengerName = spec.names[(seed + i * 3) % spec.names.length];
    const baseNote = spec.notes[(seed + i * 2) % spec.notes.length];
    results.push({
      id: `req_${from}_${to}_${pType}_${seed}_${i}`,
      passengerType: pType,
      passengerName,
      from,
      to,
      passengers: basePax,
      fare,
      note: vehicle.seats >= 6 && pType !== 'business' ? `${baseNote} · حمّل ركاب إضافيين` : baseNote,
      bonus: generateMissionBonus(route, timeOfDay, vehicle, seed + i),
      specialBonusTitle: spec.specialBonusTitle,
      specialBonusCondition: spec.specialBonusCondition,
      specialBonusReward,
      urgent,
    });
  }
  return results;
}

export function calcInstallmentPlan(price: number, downPct: 0.25 | 0.4, installments: 4 | 8) {
  const financedPrice = Math.round(price * 1.1); // modest 10% dealership financing fee
  const downPayment = Math.round(price * downPct);
  const remainingBalance = financedPrice - downPayment;
  const installmentAmount = Math.ceil(remainingBalance / installments);
  return { financedPrice, downPayment, remainingBalance, installmentAmount };
}

export const RADIO_CHATTER_LINES: string[] = [
  '📻 المكتب: ألو يا شباب، طريق صرة سالكة الآن — بالتوفيق!',
  '📻 المكتب: اللي على خط طولكرم، انتبهوا عند حاجز جبارة في تفتيش خفيف.',
  '📻 زميل ع الخط: يعطيكم العافية، حاجز دير شرف مفتوح والجو رائق.',
  '📻 المكتب: راكب ينتظر عند الدخلة الجاية — اللي معه مقاعد فاضية يوقفله!',
  '📻 زميل ع الخط: يا إخوان ديروا بالكم من المطبات على مدخل المدينة.',
  '📻 المكتب: حاجز جنين فيه شوية أزمة، خذوا التحويلة أو اصبروا.',
  '📻 المكتب: شرطة السير منتشرة اليوم — شيكوا الأضواء وسلامة السيارة.',
  '📻 زميل ع الخط: محطة الكهرباء والبنزين ع اليمين قبل الدوار!',
  '📻 المكتب: خط نابلس - رام الله سالك، يسعد أوقاتكم وطريق السلامة.',
];

export const RADIO_STATIONS: Record<RadioStationId, RadioStationSpec> = {
  turath: {
    id: 'turath',
    freq: '96.5 FM',
    shortName: 'التراث',
    name: 'راديو التراث الفلسطيني',
    genre: 'أغاني ودبكات تراثية',
    mood: 'folk',
    accentClass: 'bg-emerald-500/20 border-emerald-400/45',
    textClass: 'text-emerald-300',
    barColorClass: 'bg-emerald-400',
    segments: [
      { title: 'على دلعونا — توزيع عود وطبلة', subtitle: 'فلكلور فلسطيني أصيل', kind: 'song' },
      { title: 'يا ظريف الطول — فرقة جبال نابلس', subtitle: 'مقام بيات · دبكة شعبية', kind: 'song' },
      { title: 'ميجنا وعتابا — ليالي الجليل', subtitle: 'عزف شبابة ومجوز تراثي', kind: 'song' },
      { title: 'يا طير الطاير — تراث الخليل', subtitle: 'أنغام العود والدربكة', kind: 'song' },
      { title: 'دبكة السهل والجبل — كوكتيل الأفراح', subtitle: 'إيقاع حماسي للطريق', kind: 'song' },
    ],
  },
  tarab: {
    id: 'tarab',
    freq: '104.1 FM',
    shortName: 'طرب الجبل',
    name: 'طرب الجبل',
    genre: 'تقاسيم عود وموسيقى هادئة',
    mood: 'tarab',
    accentClass: 'bg-amber-500/20 border-amber-400/45',
    textClass: 'text-amber-300',
    barColorClass: 'bg-amber-400',
    segments: [
      { title: 'تقاسيم مقام بيات — عود منفرد', subtitle: 'رفيق القيادة الليلية الهادئة', kind: 'song' },
      { title: 'نسيم بيسان — سهرة وتر وناي', subtitle: 'معزوفة مسائية دافئة', kind: 'song' },
      { title: 'ليالي القدس — مقام كرد', subtitle: 'ألحان كلاسيكية عربية', kind: 'song' },
      { title: 'على شاطئ يافا — لحن هادئ', subtitle: 'تقاسيم ليلية على الطريق', kind: 'song' },
      { title: 'سهرة رام الله — عود وقانون', subtitle: 'طرب أصيل للمسافات الطويلة', kind: 'song' },
    ],
  },
  akhbar: {
    id: 'akhbar',
    freq: '101.3 FM',
    shortName: 'صوت القدس',
    name: 'صوت القدس الإخبارية',
    genre: 'أخبار محلية وحالة الطرق',
    mood: 'news',
    accentClass: 'bg-sky-500/20 border-sky-400/45',
    textClass: 'text-sky-300',
    barColorClass: 'bg-sky-400',
    segments: [
      { title: 'نشرة الطرق: طريق نابلس - رام الله سالكة', subtitle: 'حركة مرورية طبيعية عند مداخل المدن', kind: 'news' },
      { title: 'الأرصاد: أجواء معتدلة ونسيم جبلي لطيف', subtitle: 'فرصة ضباب خفيف ساعات المساء فوق المرتفعات', kind: 'news' },
      { title: 'أخبار البلديات: صيانة إشارات وسط المدينة', subtitle: 'يُنصح بتخفيف السرعة قرب الدواوير الرئيسية', kind: 'news' },
      { title: 'تحديث الحواجز: تفتيش متقطع على دير شرف', subtitle: 'احتسبوا بضع دقائق إضافية في رحلات الخط', kind: 'news' },
      { title: 'محليات: انطلاق موسم قطف الزيتون في القرى', subtitle: 'ازدحام خفيف للمركبات الزراعية قرب المفارق', kind: 'news' },
    ],
  },
  hawar: {
    id: 'hawar',
    freq: '98.9 FM',
    shortName: 'إذاعة البلد',
    name: 'إذاعة البلد للمقابلات',
    genre: 'مقابلات محلية وقصص الناس',
    mood: 'talk',
    accentClass: 'bg-rose-500/20 border-rose-400/45',
    textClass: 'text-rose-300',
    barColorClass: 'bg-rose-400',
    segments: [
      { title: 'حكاية سائق: 25 عاماً على خط نابلس - القدس', subtitle: 'لقاء مع أبو سامي حول ذكريات السرفيس', kind: 'interview' },
      { title: 'أسرار الكنافة النابلسية من قلب البلدة القديمة', subtitle: 'جولة صباحية مع أصحاب أقدم المحلات', kind: 'interview' },
      { title: 'فخار الخليل وزجاجه الملون: حرفة تقاوم الزمن', subtitle: 'حوار مع حرفيين شباب من المدينة', kind: 'interview' },
      { title: 'يوميات طلاب الجامعة في رحلات الصباح الباكر', subtitle: 'كيف يبدأ الطلاب يومهم في سيارات الخطوط', kind: 'interview' },
      { title: 'مزارعو التلال: قصص الأرض وحكايا الموسم', subtitle: 'برنامج مشوار البلد — حلقة مسجلة', kind: 'interview' },
    ],
  },
  dispatch: {
    id: 'dispatch',
    freq: 'CB 19',
    shortName: 'مخشير المكتب',
    name: 'مخشير مكتب التكاسي',
    genre: 'بلاغات السائقين واللاسلكي',
    mood: 'dispatch',
    accentClass: 'bg-teal-500/20 border-teal-400/45',
    textClass: 'text-teal-300',
    barColorClass: 'bg-teal-400',
    segments: [
      { title: 'القناة 19: تواصل مباشر مع المكتب', subtitle: 'تنبيهات الحواجز، الأزمات، وطلبات الركاب', kind: 'dispatch' },
      { title: 'بلاغات السير والشرطة على الخطوط', subtitle: 'تحديثات فورية من زملاء الخط', kind: 'dispatch' },
      { title: 'تنبيهات محطات الوقود والصيانة', subtitle: 'إرشادات السلامة والطرق البديلة', kind: 'dispatch' },
    ],
  },
  off: {
    id: 'off',
    freq: '---',
    shortName: 'مغلق',
    name: 'إيقاف الإذاعة',
    genre: 'صمت تام — صوت المحرك فقط',
    mood: 'off',
    accentClass: 'bg-white/10 border-white/20',
    textClass: 'text-[#aeb5c2]',
    barColorClass: 'bg-white/40',
    segments: [
      { title: 'الراديو مطفأ', subtitle: 'اضغط للتنقل بين المحطات الفلسطينية', kind: 'dispatch' },
    ],
  },
};

export const RADIO_STATION_LIST: RadioStationSpec[] = [
  RADIO_STATIONS.turath,
  RADIO_STATIONS.tarab,
  RADIO_STATIONS.akhbar,
  RADIO_STATIONS.hawar,
  RADIO_STATIONS.dispatch,
  RADIO_STATIONS.off,
];

export function getNextRadioStation(current: RadioStationId): RadioStationId {
  const idx = RADIO_STATION_LIST.findIndex((s) => s.id === current);
  if (idx < 0) return 'turath';
  return RADIO_STATION_LIST[(idx + 1) % RADIO_STATION_LIST.length].id;
}

export function getPrevRadioStation(current: RadioStationId): RadioStationId {
  const idx = RADIO_STATION_LIST.findIndex((s) => s.id === current);
  if (idx < 0) return 'turath';
  return RADIO_STATION_LIST[(idx - 1 + RADIO_STATION_LIST.length) % RADIO_STATION_LIST.length].id;
}
