import * as THREE from 'three';
import { GameAudio } from './audio';
import { attachGlbInto, configureGlbRenderer, preloadAllGlbModels } from './glbAssets';
import {
  AnimatedPassengerRig,
  buildAlFirdawsSupermarket,
  buildAlMurabiteenSchool,
  buildAnimatedLedScreen,
  buildAnimatedPassenger,
  buildBankBuilding,
  buildBillboard,
  buildCheckpoint,
  buildCitrusTree,
  buildCityArch,
  buildCityCafeSet,
  buildCityIconicInstitution,
  buildCityLandmark,
  buildClosedRoadblock,
  buildCypressTree,
  buildDropoffStation,
  buildFamilyDiwan,
  buildFarawlaDrinksShop,
  buildFuelStation,
  buildGiantSpeedSign,
  buildGoldenDomeUniversity,
  buildHighwaySign,
  buildHillsideSettlement,
  buildKmPost,
  buildLimestoneHouse,
  buildMedianSegment,
  buildOliveCafe,
  buildOliveTree,
  buildPickupStop,
  buildPlayerTaxi,
  buildPoliceCar,
  buildQalqilyaDirectionalGantry,
  buildQalqilyaStorefront,
  buildQalqilyaZoo,
  buildRoundabout,
  buildStoneTerraceWall,
  buildStreetLamp,
  buildTrafficCar,
  buildTrafficLight,
  buildVillageCluster,
  buildWindshieldCharm,
  CheckpointRig,
  PickupStopRig,
  PlayerTaxiRig,
  PoliceCarRig,
  TrafficKind,
  TrafficLightRig,
  updatePassengerPose,
} from './models';
import { LANE_OFFSET, ROAD_HALF_WIDTH, RoadSample, RouteGeometry } from './route';
import { createTexturePack, TexturePack } from './textures';
import {
  ActiveAccident,
  ActiveTrip,
  CameraMode,
  CheckpointStatus,
  CITIES,
  GamePhase,
  getEffectiveStats,
  getRoutesFrom,
  HudSnapshot,
  LicensePlateStyle,
  LiveChallenge,
  LiveMapData,
  LoanPaymentRecord,
  PASSENGER_TYPES,
  PassengerStage,
  PassengerType,
  RADIO_CHATTER_LINES,
  RADIO_STATIONS,
  RadioStationId,
  TimeOfDay,
  TrafficLightStatus,
  TransmissionMode,
  TripSummary,
  UpgradeKey,
  VehicleSpec,
  WeatherMode,
  WindshieldCharmId,
} from './types';

interface TransferActor {
  rig: AnimatedPassengerRig;
  startX: number;
  startY: number;
  startZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  delay: number;
  walkDur: number;
  doorDur: number;
  doorZ: number;
  mode: 'enter' | 'exit';
  done: boolean;
  counted: boolean;
  walkPhase: number;
  shirtColor: number;
  headStyle: 'kuffiyeh' | 'hijab' | 'hair_dark' | 'hair_brown' | 'cap';
  hasBag: boolean;
}

interface TrafficCar {
  mesh: THREE.Group;
  s: number;
  lateral: number;
  targetLateral: number;
  speed: number;
  baseSpeed: number;
  direction: 1 | -1;
  halfWidth: number;
  halfLength: number;
  hitCooldown: number;
  nearMissCooldown?: number;
  isQueueCar?: boolean;
  checkpointId?: number;
  queueIndex?: number;
  queuePassed?: boolean;
}

interface RoadToken {
  s: number;
  lateral: number;
  kind: 'cash' | 'turbo';
  collected: boolean;
  mesh: THREE.Group;
  phase: number;
}

// Single shared smooth raised-cosine speed-bump profile used by BOTH 3D geometry & wheel physics
const BUMP_HALF_LEN = 1.65;
const BUMP_HEIGHT = 0.19;
function sampleBumpProfile(ds: number): number {
  if (Math.abs(ds) >= BUMP_HALF_LEN) return 0;
  const u = ds / BUMP_HALF_LEN;
  return BUMP_HEIGHT * 0.5 * (1 + Math.cos(Math.PI * u));
}

interface PolicePatrol {
  rig: PoliceCarRig;
  s: number;
  lateral: number;
  speed: number;
  direction: 1 | -1;
  ticketCooldown: number;
  hitCooldown: number;
}

interface SolidParkedVehicle {
  s: number;
  lateral: number;
  halfWidth: number;
  halfLength: number;
  hitCooldown: number;
  label: string;
  policeRig?: PoliceCarRig;
}

interface DustParticle {
  sprite: THREE.Sprite;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  startScale: number;
  growScale: number;
  baseOpacity: number;
  rotSpeed: number;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface TimePalette {
  sky: number;
  fog: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  exposure: number;
  isNight: boolean;
}

const TIME_PALETTES: Record<TimeOfDay, TimePalette> = {
  morning: {
    sky: 0x96c4e6,
    fog: 0xb7d4e6,
    fogDensity: 0.0028,
    sunColor: 0xfff0cc,
    sunIntensity: 2.35,
    sunPos: [55, 68, 35],
    hemiSky: 0xaad4f5,
    hemiGround: 0x8f7d58,
    hemiIntensity: 1.02,
    exposure: 1.08,
    isNight: false,
  },
  midday: {
    sky: 0x7cb4e0,
    fog: 0xa8cde6,
    fogDensity: 0.0023,
    sunColor: 0xffffff,
    sunIntensity: 2.6,
    sunPos: [25, 110, 40],
    hemiSky: 0x9fd0f7,
    hemiGround: 0x9b8a66,
    hemiIntensity: 1.06,
    exposure: 1.04,
    isNight: false,
  },
  sunset: {
    sky: 0xd98a5b,
    fog: 0xc98a64,
    fogDensity: 0.0034,
    sunColor: 0xffa65c,
    sunIntensity: 2.1,
    sunPos: [-90, 26, 40],
    hemiSky: 0xe6a17a,
    hemiGround: 0x5c4738,
    hemiIntensity: 0.82,
    exposure: 1.02,
    isNight: true,
  },
  night: {
    sky: 0x0e1624,
    fog: 0x111a2b,
    fogDensity: 0.0044,
    sunColor: 0x8aa8d9,
    sunIntensity: 0.72,
    sunPos: [-40, 65, 30],
    hemiSky: 0x263859,
    hemiGround: 0x1a1c20,
    hemiIntensity: 0.65,
    exposure: 0.98,
    isNight: true,
  },
};

export interface InputState {
  throttle: boolean;
  brake: boolean;
  left: boolean;
  right: boolean;
  handbrake: boolean;
  horn: boolean;
  clutch?: boolean;
  turbo?: boolean;
}

export interface LiveClusterState {
  speedKmh: number;
  rpmPct: number;
  turboPct: number;
  turboActive: boolean;
  gear: string;
  fuelPct: number;
  healthPct: number;
  patiencePct: number;
  speedLimit: number;
  isElectric: boolean;
  throttleOn: boolean;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onTripComplete: (summary: TripSummary) => void;
  onTripFailed: (reason: 'out_of_fuel' | 'wrecked', stats: { distanceMeters: number; cashPenalty: number }) => void;
  onRefuelPurchase: (cost: number, isElectric: boolean) => boolean;
  onFineIssued: (amount: number, reason: string) => { paidFromCash: number; addedToDebt: number };
  onCashCredit: (amount: number, reason: string) => void;
  onCashDebit: (amount: number) => boolean;
  onComputeLoanPayments: (maxAvailable: number) => { totalPaid: number; records: LoanPaymentRecord[] };
}

const _tmpVec = new THREE.Vector3();
const _tmpCamPos = new THREE.Vector3();
const _tmpLookAt = new THREE.Vector3();
const _sample: RoadSample = { x: 0, y: 0, z: 0, heading: 0, pitch: 0, rightX: -1, rightZ: 0 };
const _tSample: RoadSample = { x: 0, y: 0, z: 0, heading: 0, pitch: 0, rightX: -1, rightZ: 0 };

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class TaxiGameEngine {
  private readonly container: HTMLElement;
  private readonly callbacks: EngineCallbacks;
  private readonly isSoftwareGl: boolean;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly pmrem: THREE.PMREMGenerator;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly textures: TexturePack;
  public readonly audio: GameAudio;

  private worldGroup = new THREE.Group();
  private dustGroup = new THREE.Group();
  private rainLines: THREE.LineSegments | null = null;
  private rainFarLines: THREE.LineSegments | null = null;
  private mountainDustPoints: THREE.Points | null = null;
  private mountainDustMat: THREE.PointsMaterial | null = null;
  private dustHazeSprites: Array<{
    sprite: THREE.Sprite;
    ox: number;
    oy: number;
    oz: number;
    driftSpeed: number;
    phase: number;
    baseScale: number;
  }> = [];
  private softPuffTex: THREE.CanvasTexture | null = null;
  private dustMoteTex: THREE.CanvasTexture | null = null;
  private sunRayGroup = new THREE.Group();
  private sunRayMats: THREE.MeshBasicMaterial[] = [];
  private sunMotesPoints: THREE.Points | null = null;
  private sunMotesMat: THREE.PointsMaterial | null = null;
  private hdriEnvCache = new Map<TimeOfDay, THREE.WebGLRenderTarget>();
  private currentDpr = 1;
  private maxDpr = 1.5;
  private perfFrameAccum = 0;
  private perfFrameCount = 0;
  private perfAdjustCooldown = 0;
  private roadMat: THREE.MeshStandardMaterial | null = null;
  private taxiRig: PlayerTaxiRig | null = null;
  private checkpointRigs: CheckpointRig[] = [];
  private pickupRigs: PickupStopRig[] = [];
  private trafficLightRigs: TrafficLightRig[] = [];
  private traffic: TrafficCar[] = [];
  private police: PolicePatrol[] = [];
  private solidParkedVehicles: SolidParkedVehicle[] = [];
  private roadTokens: RoadToken[] = [];
  private dustPool: DustParticle[] = [];
  private sparkPool: SparkParticle[] = [];
  private tunnelRanges: Array<{ startS: number; endS: number }> = [];

  private routeGeo: RouteGeometry | null = null;
  private activeTrip: ActiveTrip | null = null;
  private activeVehicle: VehicleSpec | null = null;
  private activeStats = getEffectiveStats(
    {
      id: 'classic_sedan',
      brand: 'بيجو',
      name: '',
      subtitle: '',
      price: 0,
      seats: 4,
      fareMultiplier: 1,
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
    { engine: 1, turbo: 1, gearbox: 1, brakes: 1, fuel: 1, armor: 1 },
  );

  // Live state
  private phase: GamePhase = 'title';
  private cameraMode: CameraMode = 'chase';
  private headlightsOn = false;
  private driftMode = false;
  private driftingNow = false;
  private driftScore = 0;
  private cash = 220;
  private debt = 0;
  private s = 24;
  private lateral = LANE_OFFSET;
  private speed = 0;
  private steerAngle = 0;
  private steerInput = 0;
  private yawVelocity = 0;
  private throttleDamped = 0;
  private lateralVel = 0;
  private worldYaw = 0;
  private headingOffset = 0;
  private driftSlip = 0;
  private transmissionMode: TransmissionMode = 'manual';
  private manualGear = 0; // -1=R, 0=N, 1..5=gears
  private clutchPulseTimer = 0;
  private engineStalled = false;
  private stallCheckTimer = 0;
  private manualRpmPct = 0.14;
  private gearWarnCooldown = 0;
  private wheelSpin = 0;
  private pitchBody = 0;
  private rollBody = 0;
  private bounceY = 0;
  private bounceVel = 0;
  private shakeIntensity = 0;
  private crashFlash = 0;
  private cameraFlash = 0;

  private fuelLiters = 54;
  private fuelStartLiters = 54;
  private health = 100;
  private healthStart = 100;
  private patience = 100;
  private elapsedSeconds = 0;
  private collisions = 0;
  private finesTotal = 0;
  private redLightViolations = 0;
  private offRoad = false;
  private nearFuelStation = false;
  private nearPickupStop = false;
  private pickupWaitingCount = 0;
  private currentPassengers = 0;
  private passengerStage: PassengerStage = 'waiting_origin';
  private originPickupS = 26;
  private originPickupPad: THREE.Mesh | null = null;
  private originPassengers: TransferActor[] = [];
  private transferActors: TransferActor[] = [];
  private transferElapsed = 0;
  private transferDuration = 2.4;
  private transferDoorClosed = false;
  private deliveredPassengersCount = 0;
  private transferSourceStopIdx = -1;
  private transferRoadsideBonus = 0;
  private transferCamBlend = 0;
  private warnedMissedOrigin = false;
  private lastPaxPalette: {
    shirtColor: number;
    headStyle: 'kuffiyeh' | 'hijab' | 'hair_dark' | 'hair_brown' | 'cap';
    hasBag: boolean;
  }[] = [];
  private cityPedestrians: {
    rig: AnimatedPassengerRig;
    s: number;
    off: number;
    dir: 1 | -1;
    speed: number;
    minS: number;
    maxS: number;
    phase: number;
  }[] = [];
  private pickupsCount = 0;
  private pickupBonus = 0;
  private nearDropoffBay = false;
  private policeNearby = false;
  private policeAheadMeters: number | null = null;
  private currentSpeedLimit = 60;
  private warnedRedLight = false;
  private warnedDamagedCar = false;
  private finedDamagedCar = false;
  private warnedLightsOff = false;
  private speedWarnCooldown = 0;
  private speedFineCooldown = 0;
  private activeAccident: ActiveAccident | null = null;
  private toast: { text: string; tone: 'info' | 'warn' | 'good'; ttl: number } | null = null;
  private radioEnabled = true;
  private radioStation: RadioStationId = 'turath';
  private radioVolume = 0.62;
  private radioTimer = 18;
  private radioBanner: string | null = null;
  private radioBannerTtl = 0;
  private titleOrbitAngle = 0.55;
  private worldTime = 0;
  private dustTimer = 0;
  private sprayTimer = 0;
  private hudEmitTimer = 0;
  private currentTimeOfDay: TimeOfDay = 'morning';
  private currentWeather: WeatherMode = 'clear';
  private inTunnel = false;
  private rainStrength = 0;

  // Live animated LED billboard screen state (Qalqilya city boulevard)
  private ledCanvas: HTMLCanvasElement | null = null;
  private ledCtx: CanvasRenderingContext2D | null = null;
  private ledTexture: THREE.CanvasTexture | null = null;
  private ledAnimTimer = 0;
  private ledActive = false;
  private ledWorldS = -9999;

  // Player customization (persisted in SaveState)
  private plateText = '6-1234-P';
  private plateStyle: LicensePlateStyle = 'pal_taxi';
  private windshieldCharm: WindshieldCharmId = 'olive_tasbih';
  private charmSwayX = 0;
  private charmSwayXVel = 0;
  private charmSwayZ = 0;
  private charmSwayZVel = 0;

  // Exciting arcade-sim gameplay loops: Turbo, Near-Miss Combos, Golden Tokens & Live Challenges
  private turboCharge = 100;
  private turboActive = false;
  private turboWasActive = false;
  private turboFlameTimer = 0;
  private comboCount = 0;
  private comboTimer = 0;
  private comboBanner: string | null = null;
  private comboBannerTtl = 0;
  private roadTokensCollected = 0;
  private activeChallenge: LiveChallenge | null = null;
  private challengeCooldown = 14;
  private challengeIdSeq = 0;
  private lastSmoothS = 0;
  private challengeDriftBase = 0;
  private challengeOvertakeProgress = 0;

  private camPos = new THREE.Vector3(0, 8, -12);
  private camLook = new THREE.Vector3(0, 2, 10);
  private camInitialized = false;

  private keys: InputState = {
    throttle: false,
    brake: false,
    left: false,
    right: false,
    handbrake: false,
    horn: false,
    clutch: false,
    turbo: false,
  };
  private touchInput: InputState = {
    throttle: false,
    brake: false,
    left: false,
    right: false,
    handbrake: false,
    horn: false,
    clutch: false,
    turbo: false,
  };
  private lastHornState = false;

  private frameId = 0;
  private lastTimestamp = 0;
  private disposed = false;
  private contextLost = false;
  private resizeObserver: ResizeObserver | null = null;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    const isCoarsePhone =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 768);
    const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
    const mem = typeof navigator !== 'undefined' ? (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 4 : 4;
    const isLowPowerDevice = isCoarsePhone && (cores <= 4 || mem <= 4);

    this.maxDpr = this.isSoftwareGl
      ? 1
      : isLowPowerDevice
        ? 1.0
        : isCoarsePhone
          ? Math.min(window.devicePixelRatio || 1, 1.25)
          : Math.min(window.devicePixelRatio || 1, 1.5);
    this.currentDpr = this.maxDpr;
    this.renderer.setPixelRatio(this.currentDpr);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    configureGlbRenderer(this.renderer);
    void preloadAllGlbModels();
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';

    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(58, 1, 0.15, isCoarsePhone ? 460 : 580);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmrem.compileEquirectangularShader();

    this.sunLight = new THREE.DirectionalLight(0xfff0cc, 2.35);
    this.sunLight.castShadow = !this.isSoftwareGl;
    const shadowSize = isLowPowerDevice ? 512 : 1024;
    this.sunLight.shadow.mapSize.width = shadowSize;
    this.sunLight.shadow.mapSize.height = shadowSize;
    this.sunLight.shadow.radius = isLowPowerDevice ? 2.5 : 3.5;
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 180;
    const d = 42;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.hemiLight = new THREE.HemisphereLight(0xaad4f5, 0x8f7d58, 1.0);
    this.scene.add(this.hemiLight);

    this.scene.add(this.worldGroup);
    this.scene.add(this.dustGroup);
    this.scene.add(this.sunRayGroup);

    this.textures = createTexturePack(this.renderer.capabilities.getMaxAnisotropy());
    this.audio = new GameAudio();

    // Soft volumetric dust/spray textures (procedural, zero 404s)
    this.softPuffTex = this.createSoftPuffTexture();
    this.dustMoteTex = this.createDustMoteTexture();

    // Volumetric soft dust & wet tire spray sprite pool (76 sprites)
    for (let i = 0; i < 76; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.softPuffTex,
        color: 0xd6c3a3,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      this.dustGroup.add(sprite);
      this.dustPool.push({
        sprite,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.75,
        startScale: 0.9,
        growScale: 2.6,
        baseOpacity: 0.42,
        rotSpeed: (Math.random() - 0.5) * 1.4,
      });
    }

    // Crisp impact spark pool (20 particles)
    const sparkGeo = new THREE.BoxGeometry(0.14, 0.14, 0.34);
    for (let i = 0; i < 20; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(sparkGeo, mat);
      mesh.visible = false;
      this.dustGroup.add(mesh);
      this.sparkPool.push({ mesh, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.42 });
    }

    // Rain, mountain dust, volumetric sun shafts & golden sunlit motes
    this.buildRainSystem();
    this.buildMountainDustSystem();
    this.buildVolumetricSunRays();
    this.buildSunMoteSystem();

    this.handleResize();
    this.bindEvents();
    this.applyAtmosphere('morning', 'clear');

    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored);

    this.lastTimestamp = performance.now();
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    this.tick();
  }

  private createSoftPuffTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const cx = 64;
    const cy = 64;
    // Layered organic radial puffs for billowy dust & water spray feel
    const lobes = [
      { x: 0, y: 0, r: 58, a: 0.55 },
      { x: -16, y: -8, r: 38, a: 0.36 },
      { x: 18, y: -6, r: 36, a: 0.34 },
      { x: -10, y: 14, r: 34, a: 0.28 },
      { x: 14, y: 12, r: 34, a: 0.28 },
    ];
    for (const l of lobes) {
      const g = ctx.createRadialGradient(cx + l.x, cy + l.y, 2, cx + l.x, cy + l.y, l.r);
      g.addColorStop(0, `rgba(255,255,255,${l.a})`);
      g.addColorStop(0.5, `rgba(255,255,255,${l.a * 0.42})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx + l.x, cy + l.y, l.r, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  private createDustMoteTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,248,232,0.95)');
    g.addColorStop(0.45, 'rgba(235,218,188,0.45)');
    g.addColorStop(1, 'rgba(235,218,188,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(32, 32, 30, 0, Math.PI * 2);
    ctx.fill();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  private buildRainSystem(): void {
    // Near dense rain streaks
    const nearDrops = 480;
    const nearPos = new Float32Array(nearDrops * 6);
    for (let i = 0; i < nearDrops; i++) {
      const x = (Math.random() - 0.5) * 40;
      const y = Math.random() * 22;
      const z = (Math.random() - 0.5) * 44;
      nearPos[i * 6] = x;
      nearPos[i * 6 + 1] = y;
      nearPos[i * 6 + 2] = z;
      nearPos[i * 6 + 3] = x - 0.14;
      nearPos[i * 6 + 4] = y - 1.55;
      nearPos[i * 6 + 5] = z;
    }
    const nearGeo = new THREE.BufferGeometry();
    nearGeo.setAttribute('position', new THREE.BufferAttribute(nearPos, 3));
    const nearMat = new THREE.LineBasicMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(nearGeo, nearMat);
    this.rainLines.visible = false;
    this.rainLines.frustumCulled = false;
    this.scene.add(this.rainLines);

    // Far ambient rain curtain
    const farDrops = 300;
    const farPos = new Float32Array(farDrops * 6);
    for (let i = 0; i < farDrops; i++) {
      const x = (Math.random() - 0.5) * 96;
      const y = Math.random() * 34;
      const z = (Math.random() - 0.5) * 96;
      farPos[i * 6] = x;
      farPos[i * 6 + 1] = y;
      farPos[i * 6 + 2] = z;
      farPos[i * 6 + 3] = x - 0.25;
      farPos[i * 6 + 4] = y - 2.4;
      farPos[i * 6 + 5] = z;
    }
    const farGeo = new THREE.BufferGeometry();
    farGeo.setAttribute('position', new THREE.BufferAttribute(farPos, 3));
    const farMat = new THREE.LineBasicMaterial({
      color: 0xbfd4e8,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    });
    this.rainFarLines = new THREE.LineSegments(farGeo, farMat);
    this.rainFarLines.visible = false;
    this.rainFarLines.frustumCulled = false;
    this.scene.add(this.rainFarLines);
  }

  private buildMountainDustSystem(): void {
    // Swirling atmospheric mountain dust & limestone sand motes
    const moteCount = 360;
    const positions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 86;
      positions[i * 3 + 1] = 0.25 + Math.random() * 9.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 96;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.mountainDustMat = new THREE.PointsMaterial({
      map: this.dustMoteTex,
      color: 0xd6c3a3,
      size: 0.65,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    this.mountainDustPoints = new THREE.Points(geo, this.mountainDustMat);
    this.mountainDustPoints.frustumCulled = false;
    this.scene.add(this.mountainDustPoints);

    // Low drifting ground dust haze ribbons sweeping across mountain highways
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.softPuffTex,
        color: 0xd4be9b,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      const baseScale = 12 + Math.random() * 14;
      sprite.scale.set(baseScale * 1.9, baseScale * 0.42, 1);
      sprite.visible = false;
      this.dustGroup.add(sprite);
      this.dustHazeSprites.push({
        sprite,
        ox: (Math.random() - 0.5) * 56,
        oy: 0.8 + Math.random() * 2.2,
        oz: (Math.random() - 0.5) * 88,
        driftSpeed: (Math.random() > 0.5 ? 1 : -1) * (2.6 + Math.random() * 2.8),
        phase: Math.random() * Math.PI * 2,
        baseScale,
      });
    }
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
  };

  private onContextRestored = () => {
    this.contextLost = false;
    this.lastTimestamp = performance.now();
  };

  private handleResize = () => {
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    const code = e.code;
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
      if (this.phase === 'playing') e.preventDefault();
    }
    this.audio.unlock();

    const isShift = k === 'shift' || code === 'ShiftLeft' || code === 'ShiftRight';
    if (isShift) {
      this.keys.clutch = true;
      // If user was already pressing W/S for driving, keep gas/brake responsive cleanly via arrows or release
      this.emitHud();
    }

    const isW = k === 'w' || code === 'KeyW';
    const isS = k === 's' || code === 'KeyS';
    const isA = k === 'a' || code === 'KeyA';
    const isD = k === 'd' || code === 'KeyD';
    const clutchHeld = Boolean(this.keys.clutch || e.shiftKey);

    // Manual gearbox: holding Shift (Clutch) + W/S shifts gears UP / DOWN cleanly!
    if (this.phase === 'playing' && this.transmissionMode === 'manual' && clutchHeld && (isW || isS)) {
      e.preventDefault();
      if (!e.repeat) {
        if (isW) this.shiftGearUp();
        else if (isS) this.shiftGearDown();
      }
      return;
    }

    if (isW || k === 'arrowup') this.keys.throttle = true;
    if (isS || k === 'arrowdown') this.keys.brake = true;
    if (isA || k === 'arrowleft') this.keys.left = true;
    if (isD || k === 'arrowright') this.keys.right = true;
    if (k === ' ' || code === 'Space') this.keys.handbrake = true;
    if (k === 'h' || code === 'KeyH') this.keys.horn = true;
    if (k === 'n' || code === 'KeyN' || k === 'b' || code === 'KeyB' || code === 'ControlLeft' || code === 'ControlRight') {
      this.keys.turbo = true;
    }
    if ((k === 'c' || code === 'KeyC') && !e.repeat) this.cycleCamera();
    if ((k === 'l' || code === 'KeyL') && !e.repeat) this.toggleHeadlights();
    if ((k === 'f' || code === 'KeyF') && !e.repeat) this.toggleDriftMode();
    if ((k === 'r' || code === 'KeyR') && !e.repeat && this.phase === 'playing' && this.nearFuelStation) {
      this.refuelAtStation();
    }
    if (this.phase === 'playing' && this.transmissionMode === 'manual' && !e.repeat) {
      if (k === 'e' || code === 'KeyE' || k === ']') this.shiftGearUp();
      else if (k === 'q' || code === 'KeyQ' || k === '[') this.shiftGearDown();
      else if (k === '0' || code === 'Digit0') this.setManualGear(0);
      else if (k === '1' || code === 'Digit1') this.setManualGear(1);
      else if (k === '2' || code === 'Digit2') this.setManualGear(2);
      else if (k === '3' || code === 'Digit3') this.setManualGear(3);
      else if (k === '4' || code === 'Digit4') this.setManualGear(4);
      else if (k === '5' || code === 'Digit5') this.setManualGear(5);
      else if (k === 'x' || code === 'KeyX') this.setManualGear(-1);
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    const code = e.code;
    const isW = k === 'w' || code === 'KeyW';
    const isS = k === 's' || code === 'KeyS';
    const isA = k === 'a' || code === 'KeyA';
    const isD = k === 'd' || code === 'KeyD';
    if (isW || k === 'arrowup') this.keys.throttle = false;
    if (isS || k === 'arrowdown') this.keys.brake = false;
    if (isA || k === 'arrowleft') this.keys.left = false;
    if (isD || k === 'arrowright') this.keys.right = false;
    if (k === ' ' || code === 'Space') this.keys.handbrake = false;
    if (k === 'shift' || code === 'ShiftLeft' || code === 'ShiftRight') {
      this.keys.clutch = false;
      this.emitHud();
    }
    if (k === 'n' || code === 'KeyN' || k === 'b' || code === 'KeyB' || code === 'ControlLeft' || code === 'ControlRight') {
      this.keys.turbo = false;
    }
    if (k === 'h' || code === 'KeyH') this.keys.horn = false;
  };

  private onBlur = () => {
    this.keys = {
      throttle: false,
      brake: false,
      left: false,
      right: false,
      handbrake: false,
      horn: false,
      clutch: false,
      turbo: false,
    };
    this.audio.setHorn(false);
    this.audio.setScreech(0);
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('resize', this.handleResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(this.handleResize);
      this.resizeObserver.observe(this.container);
    }
  }

  public setTouchInput(patch: Partial<InputState>): void {
    this.audio.unlock();
    this.touchInput = { ...this.touchInput, ...patch };
  }

  public setSoundEnabled(enabled: boolean): void {
    this.audio.setEnabled(enabled);
  }

  public setRadioEnabled(enabled: boolean): void {
    this.radioEnabled = enabled;
    if (!enabled) {
      this.radioBanner = null;
      this.radioBannerTtl = 0;
      this.radioStation = 'off';
    } else if (this.radioStation === 'off') {
      this.radioStation = 'turath';
    }
    this.syncRadioAudio(false);
  }

  public setRadioStation(station: RadioStationId, playTuneFx = true): void {
    this.radioStation = station;
    this.radioEnabled = station !== 'off';
    if (station === 'off') {
      this.radioBanner = null;
      this.radioBannerTtl = 0;
    } else if (playTuneFx && this.phase === 'playing') {
      const spec = RADIO_STATIONS[station];
      this.radioBanner = `📻 ${spec.freq} · ${spec.name} — ${spec.genre}`;
      this.radioBannerTtl = 3.8;
      this.radioTimer = station === 'akhbar' ? 14 : 20;
    }
    this.syncRadioAudio(playTuneFx);
  }

  public setRadioVolume(volume: number): void {
    this.radioVolume = Math.min(1, Math.max(0, volume));
    this.syncRadioAudio(false);
  }

  private syncRadioAudio(playTuneFx = false): void {
    this.audio.setRadioState(
      this.radioStation,
      this.radioVolume,
      this.phase === 'playing',
      playTuneFx,
    );
  }

  public syncEconomy(cash: number, debt: number): void {
    this.cash = cash;
    this.debt = debt;
  }

  public applyUpgrades(upgrades: Record<UpgradeKey, number>): void {
    if (!this.activeVehicle) return;
    const prevMaxHp = Math.max(1, this.activeStats.maxHealth);
    const prevCap = Math.max(1, this.activeStats.fuelCapacity);
    const hpRatio = this.health / prevMaxHp;
    const fuelRatio = this.fuelLiters / prevCap;
    this.activeStats = getEffectiveStats(this.activeVehicle, upgrades);
    this.health = Math.max(1, this.activeStats.maxHealth * hpRatio);
    this.fuelLiters = Math.max(0, this.activeStats.fuelCapacity * fuelRatio);
    this.showToast(`تم تركيب التعديل! السرعة القصوى الآن ${Math.round(this.activeStats.maxSpeedKmh)} كم/س`, 'good', 2.8);
    this.emitHud();
  }

  public getLiveMapData(): LiveMapData | null {
    if (!this.routeGeo || !this.activeTrip) return null;
    const samp = this.routeGeo.sampleAt(this.s, _tSample);
    return {
      routeTitle: this.activeTrip.route.roadTitle,
      fromName: CITIES[this.activeTrip.route.from].name,
      toName: CITIES[this.activeTrip.route.to].name,
      length: this.routeGeo.length,
      dropoffS: this.routeGeo.dropoffS,
      points: this.routeGeo.mapPoints,
      player: {
        x: samp.x + samp.rightX * this.lateral,
        z: samp.z + samp.rightZ * this.lateral,
        heading: samp.heading + this.headingOffset,
        s: this.s,
        lateral: this.lateral,
      },
      checkpoints: this.routeGeo.checkpoints.map((cp) => {
        const cs = this.routeGeo!.sampleAt(cp.s);
        return { x: cs.x, z: cs.z, s: cp.s, name: cp.name, cleared: cp.cleared };
      }),
      sideRoads: this.routeGeo.sideRoads.map((sr) => {
        const ss = this.routeGeo!.sampleAt(sr.s);
        return {
          x: ss.x,
          z: ss.z,
          dirX: ss.rightX * sr.side,
          dirZ: ss.rightZ * sr.side,
          name: sr.name,
          isCityStreet: sr.isCityStreet,
          isClosed: sr.isClosed,
        };
      }),
      roundabouts: this.routeGeo.roundabouts.map((rb) => {
        const rs = this.routeGeo!.sampleAt(rb.s);
        return { x: rs.x, z: rs.z };
      }),
      trafficLights: this.routeGeo.trafficLights.map((tl) => {
        const ts = this.routeGeo!.sampleAt(tl.s);
        return { x: ts.x, z: ts.z, color: tl.color };
      }),
      fuelStations: this.routeGeo.fuelStations.map((fs) => {
        const fss = this.routeGeo!.sampleAt(fs.s);
        return { x: fss.x, z: fss.z, isElectric: fs.isElectric };
      }),
      pickupStops: this.routeGeo.pickupStops.map((ps) => {
        const pss = this.routeGeo!.sampleAt(ps.s);
        return { x: pss.x, z: pss.z, waitingCount: ps.waitingCount, picked: ps.picked };
      }),
      police: this.police.map((p) => {
        const pss = this.routeGeo!.sampleAt(p.s);
        return { x: pss.x + pss.rightX * p.lateral, z: pss.z + pss.rightZ * p.lateral };
      }),
    };
  }

  public cycleCamera(): void {
    const order: CameraMode[] = ['chase', 'interior', 'hood', 'far'];
    const idx = order.indexOf(this.cameraMode);
    this.cameraMode = order[(idx + 1) % order.length];
    if (this.taxiRig) {
      const isInt = this.cameraMode === 'interior';
      this.taxiRig.cockpitGroup.visible = isInt;
      this.taxiRig.body.visible = !isInt;
    }
    const labels: Record<CameraMode, string> = {
      chase: 'كاميرا التتبع',
      interior: 'الكاميرا الداخلية (المقود والعدادات)',
      hood: 'كاميرا غطاء المحرك',
      far: 'كاميرا بانورامية بعيدة',
    };
    this.showToast(labels[this.cameraMode], 'info', 1.8);
    this.emitHud();
  }

  public toggleHeadlights(): void {
    this.headlightsOn = !this.headlightsOn;
    this.updateHeadlightVisuals();
    this.emitHud();
  }

  public toggleDriftMode(): void {
    this.driftMode = !this.driftMode;
    this.showToast(this.driftMode ? 'تم تفعيل وضع التفحيط! 🔥' : 'تم إيقاف وضع التفحيط', this.driftMode ? 'good' : 'info', 2.0);
    this.emitHud();
  }

  public setTransmissionMode(mode: TransmissionMode): void {
    this.transmissionMode = mode;
    this.engineStalled = false;
    this.stallCheckTimer = 0;
    if (mode === 'manual') {
      const spdKmh = Math.abs(this.speed) * 3.6;
      if (this.speed < -0.5) this.manualGear = -1;
      else if (spdKmh < 3) this.manualGear = 1;
      else if (spdKmh < 36) this.manualGear = 1;
      else if (spdKmh < 68) this.manualGear = 2;
      else if (spdKmh < 102) this.manualGear = 3;
      else if (spdKmh < 140) this.manualGear = 4;
      else this.manualGear = 5;
    }
    this.emitHud();
  }

  private isClutchActive(): boolean {
    return Boolean(this.keys.clutch || this.touchInput.clutch || this.clutchPulseTimer > 0);
  }

  public setClutchHeld(held: boolean): void {
    this.audio.unlock();
    this.touchInput.clutch = held;
    if (held && this.engineStalled) {
      this.restartStalledEngine();
    }
    this.emitHud();
  }

  public tapClutchPulse(): void {
    this.audio.unlock();
    this.clutchPulseTimer = 2.4;
    if (this.engineStalled) {
      this.restartStalledEngine();
    }
    this.emitHud();
  }

  public restartStalledEngine(): void {
    if (!this.engineStalled) return;
    this.engineStalled = false;
    this.stallCheckTimer = 0;
    this.audio.playStarter();
    this.showToast('تم تشغيل المحرك من جديد!', 'good', 1.8);
    this.emitHud();
  }

  public setManualGear(target: number): void {
    if (this.transmissionMode !== 'manual') return;
    const clamped = Math.max(-1, Math.min(5, Math.round(target)));
    if (clamped === this.manualGear) return;
    this.audio.unlock();

    const clutchOk = this.isClutchActive() || clamped === 0 || Math.abs(this.speed) < 1.1;
    if (!clutchOk) {
      this.audio.playGearGrind();
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.16);
      if (this.gearWarnCooldown <= 0) {
        this.gearWarnCooldown = 1.8;
        this.showToast('اضغط Shift (الكلتش) + W أو S لتبديل الغيار!', 'warn', 2.0);
      }
      return;
    }

    // Protect from slamming into Reverse at high forward speed
    if (clamped === -1 && this.speed > 5.0) {
      this.audio.playGearGrind();
      this.showToast('أوقف السيارة قبل التعشيق إلى R!', 'warn', 1.8);
      return;
    }

    this.manualGear = clamped;
    this.clutchPulseTimer = 0; // release tap pulse cleanly once shifted!
    this.audio.playGearShift();
    if (clamped === 0 && this.engineStalled) {
      this.restartStalledEngine();
    }
    this.emitHud();
  }

  public shiftGearUp(): void {
    if (this.transmissionMode !== 'manual') return;
    this.setManualGear(Math.min(5, this.manualGear + 1));
  }

  public shiftGearDown(): void {
    if (this.transmissionMode !== 'manual') return;
    this.setManualGear(Math.max(-1, this.manualGear - 1));
  }

  public setPaused(paused: boolean): void {
    if (paused && this.phase === 'playing') {
      this.phase = 'paused';
      this.audio.setHorn(false);
      this.audio.setScreech(0);
      this.syncRadioAudio(false);
      this.emitHud();
    } else if (!paused && this.phase === 'paused') {
      this.phase = 'playing';
      this.lastTimestamp = performance.now();
      this.syncRadioAudio(false);
      this.emitHud();
    }
  }

  public showToast(text: string, tone: 'info' | 'warn' | 'good' = 'info', duration = 2.8): void {
    this.toast = { text, tone, ttl: duration };
  }

  public refuelAtStation(): void {
    if (!this.routeGeo || this.phase !== 'playing' || !this.activeVehicle) return;
    const isEv = this.activeVehicle.isElectric;
    const neededPct = 100 - (this.fuelLiters / this.activeStats.fuelCapacity) * 100;
    if (neededPct < 4) {
      this.showToast(isEv ? 'البطارية مشحونة تقريباً' : 'الخزان ممتلئ تقريباً', 'info', 2.0);
      return;
    }
    const cost = Math.max(8, Math.round(neededPct * (isEv ? 0.38 : 0.68)));
    if (this.callbacks.onRefuelPurchase(cost, isEv)) {
      this.fuelLiters = this.activeStats.fuelCapacity;
      this.audio.playChime('fuel');
      this.showToast(isEv ? `تم شحن البطارية بالكامل (-${cost} ₪)` : `تم تعبئة البنزين بالكامل (-${cost} ₪)`, 'good', 2.6);
      this.emitHud();
    } else {
      this.showToast('الرصيد لا يكفي في المحطة', 'warn', 2.2);
    }
  }

  // Phone Services — calling police or ambulance dispatches real solid vehicles & lets you CONTINUE the trip!
  public callPoliceForAccident(): { ok: boolean; message: string; atFault?: boolean } {
    this.audio.playPhoneRing();
    this.audio.playSiren();

    // Always allow stabilizing a wrecked car after police report so player can keep driving!
    const wasWrecked = this.phase === 'wrecked';
    if (wasWrecked) {
      this.health = Math.max(this.health, this.activeStats.maxHealth * 0.55);
      this.phase = 'playing';
      this.lastTimestamp = performance.now();
    }

    // Spawn a real solid dispatched police cruiser arriving safely on the shoulder beside you!
    if (this.routeGeo) {
      const pS = Math.min(this.routeGeo.length - 12, this.s + 7.5);
      const pSamp = this.routeGeo.sampleAt(pS, _tSample);
      const pOff = this.lateral < 0 ? -Math.min(ROAD_HALF_WIDTH - 1.2, Math.abs(this.lateral) + 3.4) : Math.min(ROAD_HALF_WIDTH - 1.2, this.lateral + 3.5);
      const pRig = buildPoliceCar(this.textures);
      pRig.group.position.set(pSamp.x + pSamp.rightX * pOff, pSamp.y, pSamp.z + pSamp.rightZ * pOff);
      pRig.group.rotation.y = pSamp.heading - (pOff >= 0 ? 0.14 : -0.14);
      this.worldGroup.add(pRig.group);
      this.solidParkedVehicles.push({
        s: pS,
        lateral: pOff,
        halfWidth: 1.02,
        halfLength: 2.38,
        hitCooldown: 0.9,
        label: 'دورية الشرطة',
        policeRig: pRig,
      });
    }

    if (!this.activeAccident || !this.activeAccident.active) {
      const msg = wasWrecked
        ? 'حضرت دورية الشرطة وتم تأمين الطريق — يمكنك الآن إكمال الرحلة!'
        : 'وصلت دورية الشرطة بالقرب منك لتأمين الطريق — تقدر تكمل رحلتك بأمان.';
      this.showToast(msg, 'good', 3.8);
      this.emitHud();
      return { ok: true, message: msg };
    }
    if (this.activeAccident.reportedPolice) {
      const msg = 'الشرطة موجودة وسجلت الحادث — يمكنك إغلاق الهاتف وإكمال رحلتك.';
      this.showToast(msg, 'info', 3.2);
      this.emitHud();
      return { ok: true, message: msg };
    }
    this.activeAccident.reportedPolice = true;
    if (this.activeAccident.playerAtFault) {
      const fine = this.activeAccident.fineAmount;
      const res = this.callbacks.onFineIssued(fine, 'حادث سير — الحق عليك');
      this.finesTotal += fine;
      const msg =
        res.addedToDebt > 0
          ? `حضرت الشرطة: الحق عليك! مخالفة ${fine} ₪ (دين ${res.addedToDebt} ₪). تقدر تكمل رحلتك الآن!`
          : `حضرت الشرطة: الحق عليك! خُصمت مخالفة ${fine} ₪. تقدر تكمل رحلتك الآن!`;
      this.activeAccident = null;
      this.showToast(msg, 'warn', 4.2);
      this.emitHud();
      return { ok: true, message: msg, atFault: true };
    } else {
      const comp = this.activeAccident.compensation;
      this.callbacks.onCashCredit(comp, 'تعويض حادث سير');
      const msg = `حضرت الشرطة: الحق ليس عليك! تعويض +${comp} ₪ — يمكنك إكمال رحلتك الآن!`;
      this.activeAccident = null;
      this.showToast(msg, 'good', 4.2);
      this.audio.playChime('arrive');
      this.emitHud();
      return { ok: true, message: msg, atFault: false };
    }
  }

  public callAmbulance(): { ok: boolean; message: string } {
    this.audio.playPhoneRing();
    if (this.activeAccident?.calledAmbulance && this.phase === 'playing') {
      return { ok: true, message: 'الإسعاف موجود وتم الاطمئنان على الركاب — تقدر تكمل رحلتك الآن.' };
    }
    if (this.activeAccident) {
      this.activeAccident.calledAmbulance = true;
    }
    const wasWrecked = this.phase === 'wrecked';
    if (wasWrecked) {
      this.health = Math.max(this.health, this.activeStats.maxHealth * 0.6);
      this.phase = 'playing';
      this.lastTimestamp = performance.now();
    }
    this.patience = Math.min(100, this.patience + 28);
    this.audio.playSiren();
    if (this.routeGeo) {
      const ambS = Math.min(this.routeGeo.length - 12, this.s + 6.5);
      const ambSamp = this.routeGeo.sampleAt(ambS, _tSample);
      const ambMesh = buildTrafficCar('ambulance', 0xf8fafc, this.textures);
      const ambOff = Math.min(ROAD_HALF_WIDTH - 1.15, this.lateral + 3.45);
      ambMesh.position.set(
        ambSamp.x + ambSamp.rightX * ambOff,
        ambSamp.y,
        ambSamp.z + ambSamp.rightZ * ambOff,
      );
      ambMesh.rotation.y = ambSamp.heading - 0.1;
      this.worldGroup.add(ambMesh);
      this.solidParkedVehicles.push({
        s: ambS,
        lateral: ambOff,
        halfWidth: 1.12,
        halfLength: 3.1,
        hitCooldown: 0.9,
        label: 'سيارة الإسعاف',
      });
    }
    if (this.activeAccident && this.activeAccident.reportedPolice) {
      this.activeAccident = null;
    }
    const msg = wasWrecked
      ? 'وصل الإسعاف وأسعف الركاب وجهز السيارة — يمكنك الآن إكمال الرحلة!'
      : 'وصلت سيارة الإسعاف بجانبك (+28% رضا الركاب) — تقدر تكمل رحلتك بأمان.';
    this.showToast(msg, 'good', 4.0);
    this.emitHud();
    return { ok: true, message: msg };
  }

  public callEmergencyFuel(): { ok: boolean; message: string } {
    this.audio.playPhoneRing();
    const isEv = this.activeVehicle?.isElectric ?? false;
    const cost = isEv ? 65 : 85; // Expensive emergency price!
    if (!this.callbacks.onCashDebit(cost)) {
      return { ok: false, message: `رصيدك لا يكفي لخدمة الطوارئ (${cost} ₪).` };
    }
    this.fuelLiters = Math.min(this.activeStats.fuelCapacity, this.fuelLiters + this.activeStats.fuelCapacity * 0.65);
    this.audio.playChime('fuel');
    if (this.routeGeo && !isEv) {
      const tS = Math.min(this.routeGeo.length - 12, this.s + 8.5);
      const tSamp = this.routeGeo.sampleAt(tS, _tSample);
      const serviceTruck = buildTrafficCar('delivery_truck', 0xd97706, this.textures);
      const tOff = Math.min(ROAD_HALF_WIDTH + 1.0, this.lateral + 3.8);
      serviceTruck.position.set(
        tSamp.x + tSamp.rightX * tOff,
        tSamp.y,
        tSamp.z + tSamp.rightZ * tOff,
      );
      serviceTruck.rotation.y = tSamp.heading;
      this.worldGroup.add(serviceTruck);
      this.solidParkedVehicles.push({
        s: tS,
        lateral: tOff,
        halfWidth: 1.32,
        halfLength: 3.9,
        hitCooldown: 0.9,
        label: 'شاحنة الوقود',
      });
    }
    if (this.phase === 'out_of_fuel') {
      this.phase = 'playing';
      this.lastTimestamp = performance.now();
    }
    const msg = isEv
      ? `وصلت سيارة الشحن المتنقل (+65% بطارية) بتكلفة ${cost} ₪.`
      : `وصلت شاحنة الوقود بجانبك (+65% بنزين) بتكلفة ${cost} ₪.`;
    this.showToast(msg, 'good', 3.6);
    this.emitHud();
    return { ok: true, message: msg };
  }

  public callTowTruck(): { ok: boolean; message: string } {
    this.audio.playPhoneRing();
    const cost = 95;
    if (!this.callbacks.onCashDebit(cost)) {
      return { ok: false, message: `رصيدك لا يكفي لشاحنة النقل والصيانة (${cost} ₪).` };
    }
    this.health = this.activeStats.maxHealth;
    this.activeAccident = null;
    this.audio.playChime('clear');
    if (this.phase === 'wrecked') {
      this.phase = 'playing';
      this.lastTimestamp = performance.now();
    }
    const msg = `وصلت شاحنة النقل وتم تصليح السيارة بالكامل (-${cost} ₪).`;
    this.showToast(msg, 'good', 3.8);
    this.emitHud();
    return { ok: true, message: msg };
  }

  public loadShowcase(
    vehicle: VehicleSpec,
    upgrades: Record<'engine' | 'brakes' | 'fuel' | 'armor', number>,
    timeOfDay: TimeOfDay,
    weather: WeatherMode,
    transmissionOverride?: TransmissionMode,
  ): void {
    const routes = getRoutesFrom('nablus');
    const previewRoute = routes[0];
    this.transmissionMode = transmissionOverride ?? vehicle.transmission;
    this.buildTripScene(
      {
        route: previewRoute,
        timeOfDay,
        weather,
        passengers: vehicle.seats,
        passengerType: 'family',
        passengerName: 'رحلة تجريبية',
        bonus: { title: 'جولة تعريفية', conditionText: '', reward: 0, kind: 'smooth' },
        specialBonusTitle: 'رحلة عائلية آمنة',
        specialBonusReward: 0,
        isEndless: true,
      },
      vehicle,
      upgrades,
      100,
      100,
      false,
    );
    this.phase = 'title';
    this.s = 32;
    this.lateral = LANE_OFFSET;
    this.speed = 0;
    const initS = this.routeGeo?.sampleAt(this.s, _sample);
    this.worldYaw = initS?.heading ?? 0;
    this.headingOffset = 0;
    this.positionTaxiOnRoad();
    this.syncRadioAudio(false);
    this.emitHud();
  }

  public startTrip(
    trip: ActiveTrip,
    vehicle: VehicleSpec,
    upgrades: Record<'engine' | 'brakes' | 'fuel' | 'armor', number>,
    fuelPct: number,
    healthPct: number,
    cash: number,
    debt: number,
    transmissionOverride?: TransmissionMode,
  ): void {
    this.audio.unlock();
    this.cash = cash;
    this.debt = debt;
    this.transmissionMode = transmissionOverride ?? vehicle.transmission;
    this.manualGear = this.transmissionMode === 'manual' ? 1 : 0;
    this.engineStalled = false;
    this.stallCheckTimer = 0;
    this.clutchPulseTimer = 0;
    this.buildTripScene(trip, vehicle, upgrades, fuelPct, healthPct, true);
    this.phase = 'playing';
    this.lastTimestamp = performance.now();
    this.syncRadioAudio(false);
    const pSpec = PASSENGER_TYPES[trip.passengerType];
    const txLabel = this.transmissionMode === 'manual' ? ' · جير عادي (Shift كلتش)' : ' · أوتوماتيك';
    this.showToast(`${pSpec.icon} ${pSpec.label}: ${trip.passengerName}${txLabel}`, 'info', 4.0);
    this.emitHud();
  }

  private applyAtmosphere(timeOfDay: TimeOfDay, weather: WeatherMode): void {
    this.currentTimeOfDay = timeOfDay;
    this.currentWeather = weather;
    const p = TIME_PALETTES[timeOfDay];

    let skyColor = p.sky;
    let fogColor = p.fog;
    let fogDens = p.fogDensity;
    let sunInt = p.sunIntensity;

    if (weather === 'rain') {
      skyColor = p.isNight ? 0x0a1019 : 0x5c6d7d;
      fogColor = p.isNight ? 0x0e1522 : 0x6a7986;
      fogDens *= 1.55;
      sunInt *= 0.65;
    } else if (weather === 'fog') {
      skyColor = p.isNight ? 0x16202c : 0xb9c2c9;
      fogColor = p.isNight ? 0x182230 : 0xc0c9cf;
      fogDens = 0.0085;
      sunInt *= 0.72;
    }

    const skyTex = this.textures.makeHdriSkyTexture(timeOfDay);
    this.scene.background =
      weather === 'rain' || weather === 'fog' ? new THREE.Color(skyColor) : skyTex;

    // Cached HDRI PMREM reflections for glossy glass, metallic paint, gold domes & wet asphalt
    let envRt = this.hdriEnvCache.get(timeOfDay);
    if (!envRt) {
      envRt = this.pmrem.fromEquirectangular(skyTex);
      this.hdriEnvCache.set(timeOfDay, envRt);
    }
    this.scene.environment = envRt.texture;
    const envStrength =
      timeOfDay === 'night'
        ? 0.65
        : timeOfDay === 'sunset'
          ? weather === 'rain'
            ? 0.85
            : 1.28
          : weather === 'rain'
            ? 0.82
            : 1.18;
    this.scene.environmentIntensity = envStrength;

    this.scene.fog = new THREE.FogExp2(fogColor, fogDens);
    this.sunLight.color.setHex(p.sunColor);
    this.sunLight.intensity = sunInt;
    this.hemiLight.color.setHex(p.hemiSky);
    this.hemiLight.groundColor.setHex(p.hemiGround);
    this.hemiLight.intensity = p.hemiIntensity;
    this.renderer.toneMappingExposure = p.exposure;
    this.headlightsOn = p.isNight || weather !== 'clear';
    if (this.rainLines) this.rainLines.visible = weather === 'rain';
    if (this.rainFarLines) this.rainFarLines.visible = weather === 'rain';
    this.audio.setRain(weather === 'rain' && this.phase === 'playing' && !this.inTunnel);
    if (this.roadMat) {
      // Keep linear roughnessMap active permanently (avoids shader recompilation on weather switch)
      this.roadMat.roughness = weather === 'rain' ? 0.34 : 1.0;
      this.roadMat.metalness = weather === 'rain' ? 0.38 : 0.05;
      this.roadMat.envMapIntensity = weather === 'rain' ? 1.85 : 0.85;
    }
    // Tint volumetric sun rays & golden motes for morning / sunset / midday
    const rayTint =
      timeOfDay === 'sunset' ? 0xffb36c : timeOfDay === 'morning' ? 0xffe6b0 : 0xfff5db;
    for (const rm of this.sunRayMats) {
      rm.color.setHex(rayTint);
    }
    if (this.sunMotesMat) {
      this.sunMotesMat.color.setHex(timeOfDay === 'sunset' ? 0xffcb82 : 0xfff0c4);
    }
    // Tint mountain dust motes & haze to match terrain theme + time of day
    const theme = this.routeGeo?.route.theme ?? 'mountains';
    const dustColor =
      theme === 'valley'
        ? p.isNight ? 0x8a7456 : timeOfDay === 'sunset' ? 0xeab074 : 0xdfbe8f
        : theme === 'hills' || theme === 'orchards'
          ? p.isNight ? 0x7a705c : timeOfDay === 'sunset' ? 0xdca879 : 0xc9b48a
          : p.isNight ? 0x7d7a72 : timeOfDay === 'sunset' ? 0xdcb490 : 0xd6c3a3;
    if (this.mountainDustMat) {
      this.mountainDustMat.color.setHex(dustColor);
    }
    for (const h of this.dustHazeSprites) {
      (h.sprite.material as THREE.SpriteMaterial).color.setHex(dustColor);
    }
    this.updateHeadlightVisuals();
  }

  private updateHeadlightVisuals(): void {
    if (!this.taxiRig) return;
    const on = this.headlightsOn;
    this.taxiRig.headlightMats.forEach((m) => {
      m.emissiveIntensity = on ? 2.4 : 0.35;
    });
    this.taxiRig.roofSignMat.emissiveIntensity = on ? 1.25 : 0.45;
    this.taxiRig.headlightBeamLeft.visible = on && this.cameraMode !== 'interior';
    this.taxiRig.headlightBeamRight.visible = on && this.cameraMode !== 'interior';
  }

  private clearWorld(): void {
    this.worldGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        // Preserve cached shared GLB GPU buffers & PBR textures across trips
        if (mesh.userData?.isSharedGlb) return;
        mesh.geometry.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => m.dispose());
      }
    });
    this.scene.remove(this.worldGroup);
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);
    this.taxiRig = null;
    this.roadMat = null;
    this.checkpointRigs = [];
    this.pickupRigs = [];
    this.trafficLightRigs = [];
    this.traffic = [];
    this.police = [];
    this.solidParkedVehicles = [];
    this.tunnelRanges = [];
    this.originPickupPad = null;
    this.originPassengers = [];
    this.transferActors = [];
    this.lastPaxPalette = [];
    this.cityPedestrians = [];
    this.ledActive = false;
    this.ledWorldS = -9999;
    this.transferSourceStopIdx = -1;
    this.transferCamBlend = 0;
  }

  private buildTripScene(
    trip: ActiveTrip,
    vehicle: VehicleSpec,
    upgrades: Record<'engine' | 'brakes' | 'fuel' | 'armor', number>,
    fuelPct: number,
    healthPct: number,
    resetCamera: boolean,
  ): void {
    this.clearWorld();
    this.activeTrip = trip;
    this.activeVehicle = vehicle;
    this.activeStats = getEffectiveStats(vehicle, upgrades);
    this.routeGeo = new RouteGeometry(trip.route);

    this.s = 9;
    this.lateral = LANE_OFFSET;
    this.speed = 0;
    this.steerAngle = 0;
    this.steerInput = 0;
    this.yawVelocity = 0;
    this.throttleDamped = 0;
    this.lateralVel = 0;
    const startSamp = this.routeGeo.sampleAt(this.s, _sample);
    this.worldYaw = startSamp.heading;
    this.headingOffset = 0;
    this.driftSlip = 0;
    this.pitchBody = 0;
    this.rollBody = 0;
    this.bounceY = 0;
    this.bounceVel = 0;
    this.shakeIntensity = 0;
    this.crashFlash = 0;
    this.cameraFlash = 0;
    this.elapsedSeconds = 0;
    this.collisions = 0;
    this.finesTotal = 0;
    this.redLightViolations = 0;
    this.driftScore = 0;
    this.driftingNow = false;
    this.patience = 100;
    this.offRoad = false;
    this.nearFuelStation = false;
    this.nearPickupStop = false;
    this.pickupWaitingCount = 0;
    this.currentPassengers = 0;
    this.passengerStage = 'waiting_origin';
    this.originPickupS = 26;
    this.transferElapsed = 0;
    this.transferDuration = 2.4;
    this.transferDoorClosed = false;
    this.deliveredPassengersCount = 0;
    this.transferSourceStopIdx = -1;
    this.transferRoadsideBonus = 0;
    this.transferCamBlend = 0;
    this.warnedMissedOrigin = false;
    this.pickupsCount = 0;
    this.pickupBonus = 0;
    this.nearDropoffBay = false;
    this.policeNearby = false;
    this.policeAheadMeters = null;
    this.currentSpeedLimit = this.routeGeo.getSpeedLimitAt(this.s);
    this.warnedRedLight = false;
    this.warnedDamagedCar = false;
    this.finedDamagedCar = false;
    this.warnedLightsOff = false;
    this.speedWarnCooldown = 0;
    this.speedFineCooldown = 0;
    this.activeAccident = null;
    this.turboCharge = 100;
    this.turboActive = false;
    this.turboWasActive = false;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.comboBanner = null;
    this.comboBannerTtl = 0;
    this.roadTokensCollected = 0;
    this.activeChallenge = null;
    this.challengeCooldown = 12;
    this.lastSmoothS = this.s;
    this.challengeDriftBase = 0;
    this.challengeOvertakeProgress = 0;
    // Office dispatch radio greeting already plays immediately on click — next chatter in ~24s
    this.radioTimer = 22 + Math.random() * 12;
    const fromLabel =
      trip.route.from === 'qalqilya' ? 'كراج الحديقة — قلقيلية' : `مجمع ${CITIES[trip.route.from].name}`;
    this.radioBanner = `مخشير المكتب: أهلاً بك يا معلم في ${fromLabel} — تقدّم وقف عند الركاب لتحميلهم!`;
    this.radioBannerTtl = 5.5;

    // Always start with FULL tank/battery ready for the trip
    this.fuelLiters = this.activeStats.fuelCapacity;
    this.fuelStartLiters = this.fuelLiters;
    this.health = Math.max(this.activeStats.maxHealth * 0.22, (healthPct / 100) * this.activeStats.maxHealth);
    this.healthStart = this.health;

    const isNight = TIME_PALETTES[trip.timeOfDay].isNight;
    this.buildRoadAndTerrain(this.routeGeo, trip.route.theme, isNight);
    this.buildRouteFeatures(this.routeGeo, trip, isNight);

    // Trilingual departure sign
    const destCity = CITIES[trip.route.to];
    const startSample = this.routeGeo.sampleAt(52);
    const startSign = buildHighwaySign(
      this.textures.makeCitySign(destCity.name, destCity.heName, destCity.enName, trip.route.displayKm, false),
      5.2,
      2.2,
    );
    startSign.position.set(
      startSample.x + startSample.rightX * (ROAD_HALF_WIDTH + 3.2),
      startSample.y,
      startSample.z + startSample.rightZ * (ROAD_HALF_WIDTH + 3.2),
    );
    startSign.rotation.y = startSample.heading + Math.PI;
    this.worldGroup.add(startSign);

    // Departure Central Taxi Complex (shifted cleanly outside widened ROAD_HALF_WIDTH = 8.6!)
    const fromCity = CITIES[trip.route.from];
    const depComplexSample = this.routeGeo.sampleAt(this.originPickupS);
    const depComplex = buildDropoffStation(this.textures, fromCity.name);
    const bayShift = 2.2;
    depComplex.position.set(
      depComplexSample.x + depComplexSample.rightX * bayShift,
      depComplexSample.y,
      depComplexSample.z + depComplexSample.rightZ * bayShift,
    );
    depComplex.rotation.y = depComplexSample.heading;
    this.worldGroup.add(depComplex);

    // Emerald pickup bay glow pad marking exact boarding zone at departure terminal
    const pickupPad = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 17),
      new THREE.MeshBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    pickupPad.rotation.order = 'YXZ';
    pickupPad.rotation.set(-Math.PI / 2, depComplexSample.heading, 0);
    pickupPad.position.set(
      depComplexSample.x + depComplexSample.rightX * LANE_OFFSET,
      depComplexSample.y + 0.07,
      depComplexSample.z + depComplexSample.rightZ * LANE_OFFSET,
    );
    this.originPickupPad = pickupPad;
    this.worldGroup.add(pickupPad);

    // Spawn real articulated waiting passengers right on the departure terminal edge!
    const originWaitCount = Math.min(vehicle.seats, Math.max(1, trip.passengers));
    this.originPassengers = [];
    this.lastPaxPalette = [];
    for (let i = 0; i < originWaitCount; i++) {
      const style = this.buildPassengerAppearance(trip.passengerType, i);
      const rig = buildAnimatedPassenger({
        shirtColor: style.shirtColor,
        headStyle: style.headStyle,
        hasBag: style.hasBag,
        scale: 0.96 + (i % 2) * 0.05,
      });
      const ps = this.originPickupS - ((originWaitCount - 1) * 0.72) + i * 1.44;
      const pSamp = this.routeGeo.sampleAt(ps, _tSample);
      const pOff = 14.15; // Safely standing flush on top of raised stone terminal platform (zero curb clip!)
      const wx = pSamp.x + pSamp.rightX * pOff;
      const wz = pSamp.z + pSamp.rightZ * pOff;
      const wy = pSamp.y + 0.36;
      rig.root.position.set(wx, wy, wz);
      // Face toward the road / approaching taxi (-right direction)
      rig.root.rotation.y = Math.atan2(-pSamp.rightX, -pSamp.rightZ);
      updatePassengerPose(rig, 'idle_wave', i * 1.3);
      this.worldGroup.add(rig.root);
      this.lastPaxPalette.push(style);
      this.originPassengers.push({
        rig,
        startX: wx,
        startY: wy,
        startZ: wz,
        targetX: wx,
        targetY: wy,
        targetZ: wz,
        delay: i * 0.58,
        walkDur: 1.45,
        doorDur: 0.55,
        doorZ: i % 2 === 0 ? -0.35 : 0.28,
        mode: 'enter',
        done: false,
        counted: false,
        walkPhase: i * 0.9,
        shirtColor: style.shirtColor,
        headStyle: style.headStyle,
        hasBag: style.hasBag,
      });
    }

    // Bigger Departure City Cluster (with shops & multi-row blocks!)
    const depArchSample = this.routeGeo.sampleAt(68);
    const depArch = buildCityArch(fromCity.name, fromCity.heName, fromCity.enName, this.textures);
    depArch.position.set(depArchSample.x, depArchSample.y, depArchSample.z);
    depArch.rotation.y = depArchSample.heading;
    this.worldGroup.add(depArch);

    // Qalqilya iconic Departure Landmarks: National Zoo beside كراج الحديقة الكبير + Olive Café + corridor!
    if (trip.route.from === 'qalqilya') {
      this.placeQalqilyaCityLandmarks(this.routeGeo, 34, 216, 216);
      this.populateCitySkyline(this.routeGeo, 0, 495, 42, true);
    } else {
      // Signature 3D Landmark for the departure city!
      const depMarkSamp = this.routeGeo.sampleAt(88, _tSample);
      const depMark = buildCityLandmark(fromCity.id, this.textures);
      const depMarkOff = -(ROAD_HALF_WIDTH + 9.2);
      depMark.position.set(depMarkSamp.x + depMarkSamp.rightX * depMarkOff, depMarkSamp.y, depMarkSamp.z + depMarkSamp.rightZ * depMarkOff);
      depMark.rotation.y = depMarkSamp.heading;
      this.worldGroup.add(depMark);
      const depInst = buildCityIconicInstitution(fromCity.id, this.textures);
      if (depInst) {
        const instS = 142;
        if (!this.routeGeo.inTunnelZone(instS, 30) && !this.routeGeo.roundabouts.some((r) => Math.abs(instS - r.s) < 38)) {
          const iSamp = this.routeGeo.sampleAt(instS, _tSample);
          const iOff = -(ROAD_HALF_WIDTH + 4.8);
          depInst.position.set(iSamp.x + iSamp.rightX * iOff, iSamp.y, iSamp.z + iSamp.rightZ * iOff);
          depInst.rotation.y = iSamp.heading + Math.PI;
          this.worldGroup.add(depInst);
        }
      }
      this.populateCitySkyline(this.routeGeo, 0, 140, 20, true);
    }

    // Deeper Destination City Boulevard! City arch marks entrance, then wide streets lead to central station!
    const archSample = this.routeGeo.sampleAt(this.routeGeo.cityStartS);
    const arrivalArch = buildCityArch(destCity.name, destCity.heName, destCity.enName, this.textures);
    arrivalArch.position.set(archSample.x, archSample.y, archSample.z);
    arrivalArch.rotation.y = archSample.heading;
    this.worldGroup.add(arrivalArch);

    const dropoffSample = this.routeGeo.sampleAt(this.routeGeo.dropoffS);
    const dropoff = buildDropoffStation(this.textures, destCity.name);
    dropoff.position.set(
      dropoffSample.x + dropoffSample.rightX * bayShift,
      dropoffSample.y,
      dropoffSample.z + dropoffSample.rightZ * bayShift,
    );
    dropoff.rotation.y = dropoffSample.heading;
    this.worldGroup.add(dropoff);

    // Qalqilya iconic Arrival Landmarks vs signature landmark for EVERY destination city!
    if (trip.route.to === 'qalqilya') {
      this.placeQalqilyaCityLandmarks(
        this.routeGeo,
        this.routeGeo.dropoffS - 18,
        this.routeGeo.length - 180,
        this.routeGeo.length - 180,
      );
    } else {
      const destMarkSamp = this.routeGeo.sampleAt(this.routeGeo.cityStartS + 68, _tSample);
      const destMark = buildCityLandmark(destCity.id, this.textures);
      const destMarkOff = -(ROAD_HALF_WIDTH + 9.2);
      destMark.position.set(destMarkSamp.x + destMarkSamp.rightX * destMarkOff, destMarkSamp.y, destMarkSamp.z + destMarkSamp.rightZ * destMarkOff);
      destMark.rotation.y = destMarkSamp.heading;
      this.worldGroup.add(destMark);
      const destInst = buildCityIconicInstitution(destCity.id, this.textures);
      if (destInst) {
        const instS = Math.min(this.routeGeo.dropoffS - 72, this.routeGeo.cityStartS + 148);
        if (!this.routeGeo.inTunnelZone(instS, 30) && !this.routeGeo.roundabouts.some((r) => Math.abs(instS - r.s) < 38)) {
          const iSamp = this.routeGeo.sampleAt(instS, _tSample);
          const iOff = -(ROAD_HALF_WIDTH + 4.8);
          destInst.position.set(iSamp.x + iSamp.rightX * iOff, iSamp.y, iSamp.z + iSamp.rightZ * iOff);
          destInst.rotation.y = iSamp.heading + Math.PI;
          this.worldGroup.add(destInst);
        }
      }
    }

    // Place full authentic Qalqilya corridor sequence (Funduq -> Azzun -> Gas -> Nabi Ilyas -> Checkpoint+Settlement -> Olive Roundabout -> Olive Cafe -> Garage Signs -> Al-Firdaws past garage!)
    if (this.routeGeo.qalqilyaCorridor) {
      this.placeQalqilyaCorridorSequence(this.routeGeo);
    }

    // Standby real 3D ambulance parked near destination city entrance (NOW WITH SOLID COLLISION!)
    const cityAmbS = this.routeGeo.cityStartS + 26;
    const cityAmbOff = -(ROAD_HALF_WIDTH + 3.6);
    const cityAmbSamp = this.routeGeo.sampleAt(cityAmbS, _tSample);
    const cityAmb = buildTrafficCar('ambulance', 0xf8fafc, this.textures);
    cityAmb.position.set(
      cityAmbSamp.x + cityAmbSamp.rightX * cityAmbOff,
      cityAmbSamp.y,
      cityAmbSamp.z + cityAmbSamp.rightZ * cityAmbOff,
    );
    cityAmb.rotation.y = cityAmbSamp.heading;
    this.worldGroup.add(cityAmb);
    this.solidParkedVehicles.push({
      s: cityAmbS,
      lateral: cityAmbOff,
      halfWidth: 1.12,
      halfLength: 3.1,
      hitCooldown: 0,
      label: 'سيارة الإسعاف',
    });

    this.populateCitySkyline(this.routeGeo, this.routeGeo.cityStartS + 14, this.routeGeo.dropoffS + 100, 46, true);
    this.optimizeWorldPerformance();

    // Player taxi
    this.taxiRig = buildPlayerTaxi(vehicle, this.textures);
    this.syncRigCustomization();
    const isInt = this.cameraMode === 'interior';
    this.taxiRig.cockpitGroup.visible = isInt;
    this.taxiRig.body.visible = !isInt;
    this.worldGroup.add(this.taxiRig.root);

    this.applyAtmosphere(trip.timeOfDay, trip.weather);
    this.positionTaxiOnRoad();

    // Traffic, checkpoint queues & police patrols
    this.spawnTrafficAndPolice(this.routeGeo);

    if (resetCamera) {
      this.camInitialized = false;
      this.updateCamera(1);
    }
  }

  /** Shared continuous terrain elevation offset relative to road centerline at (s, off). */
  private terrainDy(s: number, off: number, geo: RouteGeometry): number {
    const absOff = Math.abs(off);
    const inFlatZone =
      s < 145 ||
      s > geo.cityStartS - 25 ||
      geo.checkpoints.some((c) => Math.abs(c.s - s) < 42) ||
      geo.roundabouts.some((r) => Math.abs(r.s - s) < 34) ||
      geo.fuelStations.some((f) => Math.abs(f.s - s) < 28) ||
      geo.sideRoads.some((sr) => Math.abs(sr.s - s) < 22) ||
      (geo.qalqilyaCorridor !== null &&
        (Math.abs(s - geo.qalqilyaCorridor.funduqS) < 38 ||
          Math.abs(s - geo.qalqilyaCorridor.nabiIlyasS) < 42 ||
          Math.abs(s - geo.qalqilyaCorridor.oliveCafeS) < 30 ||
          Math.abs(s - geo.qalqilyaCorridor.firdawsGarageS) < 32));
    const flatRadius = inFlatZone ? 40 : 13;
    if (absOff <= flatRadius) return -0.16;
    const dist = absOff - flatRadius;
    const blend = Math.min(1, dist / 28);
    const isMountainSide = off < 0;
    const rise = isMountainSide
      ? dist * 0.24 + Math.sin(s * 0.011 + off * 0.045) * 3.8
      : dist * 0.09 + Math.cos(s * 0.009 - off * 0.045) * 2.2;
    const ridge = Math.sin(s * 0.015 + off * 0.045) * (isMountainSide ? 4.2 : 2.1);
    return -0.16 + (rise + ridge) * blend;
  }

  private populateCitySkyline(geo: RouteGeometry, fromS: number, toS: number, count: number, withShops = false): void {
    // Paved stone sidewalks grounding city boulevards on both sides
    const sidewalkMat = new THREE.MeshStandardMaterial({
      color: 0xc8c0ae,
      roughness: 0.92,
      metalness: 0.02,
    });
    const segStep = 14;
    for (let s = Math.max(0, fromS); s < toS; s += segStep) {
      const samp = geo.sampleAt(s + segStep * 0.5, _tSample);
      if (geo.inTunnelZone(s + segStep * 0.5, 28)) continue;
      for (const side of [1, -1] as const) {
        const nearComplex = side === 1 && (s < 44 || Math.abs(s - geo.dropoffS) < 26);
        if (nearComplex || geo.hasSideRoadGap(s, side) || geo.roundabouts.some((r) => Math.abs(r.s - s) < 31)) {
          continue;
        }
        const sw = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.34, segStep + 0.6), sidewalkMat);
        const swOff = side * (ROAD_HALF_WIDTH + 3.4);
        sw.position.set(samp.x + samp.rightX * swOff, samp.y + 0.04, samp.z + samp.rightZ * swOff);
        sw.rotation.y = samp.heading;
        sw.receiveShadow = true;
        this.worldGroup.add(sw);
      }
    }

    const isQalqilyaCity =
      (fromS < 50 && geo.route.from === 'qalqilya') ||
      (fromS > 200 && geo.route.to === 'qalqilya');

    for (let i = 0; i < count; i++) {
      const s = fromS + (i / Math.max(1, count - 1)) * (toS - fromS);
      if (s < 0 || geo.inTunnelZone(s, 30)) continue;
      const side: 1 | -1 = i % 2 === 0 ? 1 : -1;
      const nearComplex = side === 1 && (s < 46 || Math.abs(s - geo.dropoffS) < 34);
      const nearZoo =
        isQalqilyaCity &&
        side === -1 &&
        ((geo.route.from === 'qalqilya' && s > 10 && s < 62) ||
          (geo.route.to === 'qalqilya' && Math.abs(s - (geo.dropoffS - 18)) < 28));
      const nearCityLandmark =
        !isQalqilyaCity &&
        side === -1 &&
        (Math.abs(s - 88) < 20 || Math.abs(s - (geo.cityStartS + 68)) < 20);
      const nearQalqilyaCorridorSpot =
        geo.qalqilyaCorridor !== null &&
        ((side === 1 &&
          (Math.abs(s - geo.qalqilyaCorridor.oliveCafeS) < 28 ||
            Math.abs(s - geo.qalqilyaCorridor.firdawsGarageS) < 30)) ||
          (isQalqilyaCity &&
            ((geo.route.from === 'qalqilya' &&
              ((side === 1 &&
                (Math.abs(s - 216) < 20 ||
                  Math.abs(s - 248) < 26 ||
                  (s > 272 && s < 366))) ||
                (side === -1 &&
                  (Math.abs(s - 158) < 18 ||
                    Math.abs(s - 216) < 20 ||
                    Math.abs(s - 248) < 28 ||
                    Math.abs(s - 308) < 24)))) ||
              (geo.route.to === 'qalqilya' &&
                ((side === 1 &&
                  (Math.abs(s - (geo.length - 180)) < 20 ||
                    Math.abs(s - (geo.length - 270)) < 26 ||
                    (s > geo.length - 396 && s < geo.length - 290))) ||
                  (side === -1 &&
                    (Math.abs(s - (geo.length - 180)) < 20 ||
                      Math.abs(s - (geo.length - 270)) < 18 ||
                      Math.abs(s - (geo.length - 344)) < 28 ||
                      Math.abs(s - (geo.length - 386)) < 24)))))));
      if (
        nearComplex ||
        nearZoo ||
        nearCityLandmark ||
        nearQalqilyaCorridorSpot ||
        geo.hasSideRoadGap(s, side) ||
        geo.roundabouts.some((r) => Math.abs(s - r.s) < 36) ||
        geo.checkpoints.some((c) => Math.abs(s - c.s) < 42)
      ) {
        continue;
      }
      const samp = geo.sampleAt(s, _tSample);
      const isBackRow = i % 4 >= 2;
      const off = side * (isBackRow ? 33.0 + (i % 2) * 5.5 : 18.6 + (i % 2) * 2.2);
      const w = 8.0 + (i % 4) * 2.6;
      const h = (isBackRow ? 14 : 9.5) + (i % 5) * 3.5;
      const d = 7.6 + ((i + 2) % 3) * 2.2;
      const building = buildLimestoneHouse(w, h, d, this.textures, true, withShops && !isBackRow);
      building.position.set(
        samp.x + samp.rightX * off,
        samp.y + this.terrainDy(s, off, geo),
        samp.z + samp.rightZ * off,
      );
      building.rotation.y = samp.heading + side * Math.PI * 0.5;
      this.worldGroup.add(building);

      // Vibrant city life: cafe umbrellas, lush citrus/olive sidewalk trees & strolling pedestrians!
      if (!isBackRow && i % 2 === 0 && Math.abs(s - geo.dropoffS) > 28 && s > 56) {
        const cafe = buildCityCafeSet(i % 4 === 0 ? 0xdc2626 : 0x059669);
        const cOff = side * (ROAD_HALF_WIDTH + 3.4);
        cafe.position.set(samp.x + samp.rightX * cOff, samp.y + 0.21, samp.z + samp.rightZ * cOff);
        this.worldGroup.add(cafe);
      }
      if (!isBackRow && i % 3 === 1) {
        const tree = isQalqilyaCity ? buildCitrusTree(0.9) : buildOliveTree(0.85);
        const tOff = side * (ROAD_HALF_WIDTH + 4.4);
        tree.position.set(samp.x + samp.rightX * tOff, samp.y + 0.2, samp.z + samp.rightZ * tOff);
        this.worldGroup.add(tree);
      }
    }

    // Spawn lively strolling pedestrians along wide city sidewalks (safe outside traffic lanes!)
    const pedCount = Math.min(8, Math.max(4, Math.floor((toS - fromS) / 48)));
    const pedShirts = [0x2563eb, 0xdc2626, 0x059669, 0x9333ea, 0xd97706, 0x0f172a];
    const pedHeads: ('kuffiyeh' | 'hijab' | 'hair_dark' | 'hair_brown' | 'cap')[] = [
      'hijab',
      'hair_dark',
      'cap',
      'hair_brown',
      'kuffiyeh',
    ];
    for (let i = 0; i < pedCount; i++) {
      const side: 1 | -1 = i % 2 === 0 ? 1 : -1;
      const ps = fromS + 26 + ((i + 0.5) / pedCount) * Math.max(40, toS - fromS - 52);
      if (geo.inTunnelZone(ps, 26) || geo.roundabouts.some((r) => Math.abs(ps - r.s) < 34)) continue;
      if (side === 1 && (ps < 46 || Math.abs(ps - geo.dropoffS) < 24)) continue;
      const samp = geo.sampleAt(ps, _tSample);
      const off = side * (ROAD_HALF_WIDTH + 3.25);
      const rig = buildAnimatedPassenger({
        shirtColor: pedShirts[(i + (fromS > 200 ? 2 : 0)) % pedShirts.length],
        headStyle: pedHeads[i % pedHeads.length],
        hasBag: i % 4 === 0,
        scale: 0.94 + (i % 3) * 0.04,
      });
      rig.root.position.set(samp.x + samp.rightX * off, samp.y + 0.21, samp.z + samp.rightZ * off);
      rig.root.rotation.y = samp.heading + (i % 2 === 0 ? 0 : Math.PI);
      this.worldGroup.add(rig.root);
      this.cityPedestrians.push({
        rig,
        s: ps,
        off,
        dir: i % 2 === 0 ? 1 : -1,
        speed: 1.15 + (i % 3) * 0.25,
        minS: Math.max(fromS + 14, ps - 22),
        maxS: Math.min(toS - 14, ps + 22),
        phase: i * 1.1,
      });
    }
  }

  private placeQalqilyaCityLandmarks(
    geo: RouteGeometry,
    zooS: number,
    abuJbaraS: number,
    kanaanS: number,
  ): void {
    // Local -X prefab convention:
    //   LEFT side (off < 0)  -> rotation.y = heading + Math.PI (body extends -right, front faces road)
    //   RIGHT side (off > 0) -> rotation.y = heading           (body extends +right, front faces road)

    // 1. National Zoo ("حديقة الحيوانات الوطنية") right beside كراج الحديقة!
    const zooSamp = geo.sampleAt(Math.max(24, zooS), _sample);
    const zoo = buildQalqilyaZoo(this.textures);
    const zooOff = -(ROAD_HALF_WIDTH + 4.2);
    zoo.position.set(
      zooSamp.x + zooSamp.rightX * zooOff,
      zooSamp.y,
      zooSamp.z + zooSamp.rightZ * zooOff,
    );
    zoo.rotation.y = zooSamp.heading + Math.PI;
    this.worldGroup.add(zoo);

    // 2. Iconic Abu Jbara Sweets ("حلويات أبو جبارة") storefront (RIGHT side)
    const ajTex = this.textures.makeCustomSign(
      'حلويات أبو جبارة',
      'كنافة نابلسية وبقلاوة فاخرة · قلقيلية',
      '#7f1d1d',
      '#fbbf24',
    );
    const ajShop = buildQalqilyaStorefront(ajTex, 0xf3ead8, 0x991b1b);
    const ajSamp = geo.sampleAt(Math.max(60, abuJbaraS), _tSample);
    const ajOff = ROAD_HALF_WIDTH + 5.4;
    ajShop.position.set(ajSamp.x + ajSamp.rightX * ajOff, ajSamp.y, ajSamp.z + ajSamp.rightZ * ajOff);
    ajShop.rotation.y = ajSamp.heading;
    this.worldGroup.add(ajShop);

    // 3. Iconic Kanaan Nylon & Plastics ("كنعان للنايلون والبلاستيك") storefront (LEFT side)
    const knTex = this.textures.makeCustomSign(
      'كنعان للنايلون والبلاستيك',
      'أكياس · تغليف · أدوات بلاستيكية · قلقيلية',
      '#1e3a8a',
      '#fb923c',
    );
    const knShop = buildQalqilyaStorefront(knTex, 0xe8edf3, 0x1d4ed8);
    const knSamp = geo.sampleAt(Math.max(60, kanaanS), _tSample);
    const knOff = -(ROAD_HALF_WIDTH + 5.4);
    knShop.position.set(knSamp.x + knSamp.rightX * knOff, knSamp.y, knSamp.z + knSamp.rightZ * knOff);
    knShop.rotation.y = knSamp.heading + Math.PI;
    this.worldGroup.add(knShop);

    // 4. Nablus Street ("شارع نابلس — قلقيلية") sign + Grand Family Diwans:
    //    - ديوان دار أبو عمشة (LEFT side)
    //    - ديوان دار قطقط وجاموس (RIGHT side)
    const isDeparture = zooS < 120;
    const nablusStS = isDeparture ? 292 : geo.length - 398;
    const abuAmshehS = isDeparture ? 308 : geo.length - 386;
    const qutqutJamousS = isDeparture ? 352 : geo.length - 380;

    const stSamp = geo.sampleAt(Math.max(80, nablusStS), _tSample);
    const stSign = buildHighwaySign(
      this.textures.makeCustomSign(
        'شارع نابلس · قلقيلية',
        'Nablus Street — ديوان دار أبو عمشة · ديوان دار قطقط وجاموس',
        '#0f2942',
        '#facc15',
      ),
      6.4,
      2.2,
    );
    stSign.position.set(
      stSamp.x + stSamp.rightX * -(ROAD_HALF_WIDTH + 4.8),
      stSamp.y,
      stSamp.z + stSamp.rightZ * -(ROAD_HALF_WIDTH + 4.8),
    );
    stSign.rotation.y = stSamp.heading + Math.PI;
    this.worldGroup.add(stSign);

    const aaSamp = geo.sampleAt(Math.max(80, abuAmshehS), _sample);
    const abuAmshehDiwan = buildFamilyDiwan(
      'ديوان دار أبو عمشة',
      'مجلس عائلي · ضيافة وكرم · شارع نابلس — قلقيلية',
      this.textures,
      '#0b3d2e',
    );
    const aaOff = -(ROAD_HALF_WIDTH + 5.2);
    abuAmshehDiwan.position.set(aaSamp.x + aaSamp.rightX * aaOff, aaSamp.y, aaSamp.z + aaSamp.rightZ * aaOff);
    abuAmshehDiwan.rotation.y = aaSamp.heading + Math.PI;
    this.worldGroup.add(abuAmshehDiwan);

    const qjSamp = geo.sampleAt(Math.max(80, qutqutJamousS), _sample);
    const qutqutJamousDiwan = buildFamilyDiwan(
      'ديوان دار قطقط وجاموس',
      'مجلس عائلي · ديوان عام · شارع نابلس — قلقيلية',
      this.textures,
      '#1e3a8a',
    );
    const qjOff = ROAD_HALF_WIDTH + 5.2;
    qutqutJamousDiwan.position.set(qjSamp.x + qjSamp.rightX * qjOff, qjSamp.y, qjSamp.z + qjSamp.rightZ * qjOff);
    qutqutJamousDiwan.rotation.y = qjSamp.heading;
    this.worldGroup.add(qutqutJamousDiwan);

    // 5. Qalqilya Neighborhood Directional Signs: "حي نزال", "كفر سابا", "حي النقار"
    const neighborhoodSigns = isDeparture
      ? [
          { s: 114, title: 'حي نزال', sub: 'قلقيلية · Nazzal District' },
          { s: 204, title: 'كفر سابا', sub: 'قلقيلية · Kafr Saba' },
          { s: 340, title: 'حي النقار', sub: 'قلقيلية · Al-Naqqar District' },
        ]
      : [
          { s: geo.length - 166, title: 'حي نزال', sub: 'قلقيلية · Nazzal District' },
          { s: geo.length - 304, title: 'كفر سابا', sub: 'قلقيلية · Kafr Saba' },
          { s: geo.length - 432, title: 'حي النقار', sub: 'قلقيلية · Al-Naqqar District' },
        ];
    for (const nh of neighborhoodSigns) {
      const nhSamp = geo.sampleAt(Math.max(40, nh.s), _tSample);
      const nhSign = buildHighwaySign(
        this.textures.makeCustomSign(nh.title, nh.sub, '#0b3d2e', '#facc15'),
        5.2,
        2.0,
      );
      nhSign.position.set(
        nhSamp.x + nhSamp.rightX * -(ROAD_HALF_WIDTH + 4.8),
        nhSamp.y,
        nhSamp.z + nhSamp.rightZ * -(ROAD_HALF_WIDTH + 4.8),
      );
      nhSign.rotation.y = nhSamp.heading + Math.PI;
      this.worldGroup.add(nhSign);
    }

    // 6. Financial & Refreshments Row (side by side!):
    //    البنك الإسلامي الفلسطيني -> البنك العربي -> فراولة للمشاريب (RIGHT side)
    const islamicBankS = isDeparture ? 286 : geo.length - 338;
    const arabBankS = isDeparture ? 304 : geo.length - 320;
    const farawlaS = isDeparture ? 320 : geo.length - 304;

    const pibSamp = geo.sampleAt(islamicBankS, _sample);
    const pib = buildBankBuilding(
      'البنك الإسلامي الفلسطيني',
      'معاملات مصرفية إسلامية · قلقيلية',
      '#065f46',
      '#facc15',
      0xf1ece1,
      this.textures,
    );
    const pibOff = ROAD_HALF_WIDTH + 5.0;
    pib.position.set(pibSamp.x + pibSamp.rightX * pibOff, pibSamp.y, pibSamp.z + pibSamp.rightZ * pibOff);
    pib.rotation.y = pibSamp.heading;
    this.worldGroup.add(pib);

    const abSamp = geo.sampleAt(arabBankS, _sample);
    const arabBank = buildBankBuilding(
      'البنك العربي',
      'معكم في كل خطوة · قلقيلية',
      '#1e3a8a',
      '#38bdf8',
      0xeef2f6,
      this.textures,
    );
    const abOff = ROAD_HALF_WIDTH + 5.0;
    arabBank.position.set(abSamp.x + abSamp.rightX * abOff, abSamp.y, abSamp.z + abSamp.rightZ * abOff);
    arabBank.rotation.y = abSamp.heading;
    this.worldGroup.add(arabBank);

    const frSamp = geo.sampleAt(farawlaS, _sample);
    const farawla = buildFarawlaDrinksShop(this.textures);
    const frOff = ROAD_HALF_WIDTH + 5.0;
    farawla.position.set(frSamp.x + frSamp.rightX * frOff, frSamp.y, frSamp.z + frSamp.rightZ * frOff);
    farawla.rotation.y = frSamp.heading;
    this.worldGroup.add(farawla);

    // 7. Al-Shatani Gas Station ("محطة وكازية الشطني") — RIGHT side pull-in
    const shataniS = isDeparture ? 248 : geo.length - 270;
    const shSamp = geo.sampleAt(shataniS, _sample);
    const shataniStation = buildFuelStation(this.textures, false, {
      title: 'كازية ومحطة الشطني',
      sub: 'بنزين 95 · سولار نقي · خدمة سريعة · قلقيلية',
      canopyColor: 0x991b1b,
      pumpColor: 0xfacc15,
      bgHex: '#7f1d1d',
      accentHex: '#fde047',
    });
    shataniStation.position.set(shSamp.x + shSamp.rightX * 2.2, shSamp.y, shSamp.z + shSamp.rightZ * 2.2);
    shataniStation.rotation.y = shSamp.heading;
    this.worldGroup.add(shataniStation);

    // 8. Al-Murabiteen School ("مدرسة المرابطين") — LEFT side
    const schoolS = isDeparture ? 248 : geo.length - 344;
    const scSamp = geo.sampleAt(schoolS, _sample);
    const school = buildAlMurabiteenSchool(this.textures);
    const scOff = -(ROAD_HALF_WIDTH + 5.2);
    school.position.set(scSamp.x + scSamp.rightX * scOff, scSamp.y, scSamp.z + scSamp.rightZ * scOff);
    school.rotation.y = scSamp.heading + Math.PI;
    this.worldGroup.add(school);

    // 9. Giant Animated Digital LED Advertising Screen ("شاشة إعلانات كبيرة متحركة") — LEFT side!
    this.ensureLedScreenTexture();
    if (this.ledTexture) {
      const ledS = isDeparture ? 158 : geo.length - 270;
      const ledSamp = geo.sampleAt(ledS, _tSample);
      const ledRig = buildAnimatedLedScreen(this.ledTexture);
      const ledOff = -(ROAD_HALF_WIDTH + 6.4);
      ledRig.position.set(ledSamp.x + ledSamp.rightX * ledOff, ledSamp.y, ledSamp.z + ledSamp.rightZ * ledOff);
      ledRig.rotation.y = ledSamp.heading + Math.PI;
      this.worldGroup.add(ledRig);
      this.ledActive = true;
      this.ledWorldS = ledS;
      this.renderAnimatedLedFrame(this.worldTime);
    }
  }

  private ensureLedScreenTexture(): void {
    if (this.ledTexture && this.ledCanvas && this.ledCtx) return;
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 384;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    this.ledCanvas = canvas;
    this.ledCtx = ctx;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    this.ledTexture = tex;
  }

  private renderAnimatedLedFrame(timeSec: number): void {
    const ctx = this.ledCtx;
    const canvas = this.ledCanvas;
    const tex = this.ledTexture;
    if (!ctx || !canvas || !tex) return;

    const slides = [
      { bgA: '#7f1d1d', bgB: '#450a0a', accent: '#facc15', title: 'حلويات أبو جبارة', sub: 'كنافة نابلسية وبقلاوة فاخرة يومياً في قلقيلية' },
      { bgA: '#065f46', bgB: '#022c22', accent: '#34d399', title: 'البنك الإسلامي الفلسطيني', sub: 'خدمات مصرفية إسلامية حديثة وموثوقة' },
      { bgA: '#1e3a8a', bgB: '#0f172a', accent: '#38bdf8', title: 'البنك العربي', sub: 'معكم في كل خطوة · صراف آلي 24 ساعة' },
      { bgA: '#be123c', bgB: '#4c0519', accent: '#fde047', title: 'فراولة للمشاريب', sub: 'عصائر طبيعية طازجة · كوكتيل · ميلك شيك' },
      { bgA: '#047857', bgB: '#064e3b', accent: '#facc15', title: 'سوبر ماركت الفردوس', sub: 'كل يوم عروض وأسعار منافسة بجانب الكراج' },
      { bgA: '#991b1b', bgB: '#1e293b', accent: '#fbbf24', title: 'كازية ومحطة الشطني', sub: 'وقود نقي 95 وسولار وخدمة سريعة على مدار الساعة' },
    ];
    const slideDur = 3.6;
    const idx = Math.floor(timeSec / slideDur) % slides.length;
    const localT = (timeSec % slideDur) / slideDur;
    const slide = slides[idx];

    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, slide.bgA);
    grad.addColorStop(1, slide.bgB);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Animated diagonal light sweep across screen
    const sweepX = -260 + ((timeSec * 220) % (canvas.width + 520));
    const sweepGrad = ctx.createLinearGradient(sweepX, 0, sweepX + 180, 0);
    sweepGrad.addColorStop(0, 'rgba(255,255,255,0)');
    sweepGrad.addColorStop(0.5, 'rgba(255,255,255,0.16)');
    sweepGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sweepGrad;
    ctx.fillRect(sweepX, 0, 180, canvas.height - 64);

    // Subtle LED border frame pulsing smoothly
    const pulse = 0.65 + 0.35 * Math.sin(timeSec * 6.0);
    ctx.strokeStyle = slide.accent;
    ctx.lineWidth = 10;
    ctx.globalAlpha = pulse;
    ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
    ctx.globalAlpha = 1;

    // Animated slide entrance bounce
    const enterEase = Math.min(1, localT / 0.16);
    const yShift = (1 - enterEase) * 24;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';

    ctx.fillStyle = slide.accent;
    ctx.font = '900 76px "Cairo", "Segoe UI", sans-serif';
    ctx.fillText(slide.title, canvas.width / 2, 132 - yShift);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 38px "Cairo", "Segoe UI", sans-serif';
    ctx.fillText(slide.sub, canvas.width / 2, 224 + yShift * 0.4);

    // Slide pagination dots
    for (let i = 0; i < slides.length; i++) {
      ctx.fillStyle = i === idx ? slide.accent : 'rgba(255,255,255,0.3)';
      ctx.beginPath();
      ctx.arc(canvas.width / 2 - (slides.length - 1) * 18 + i * 36, 282, i === idx ? 9 : 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Smoothly scrolling bottom ticker marquee strip
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(14, canvas.height - 72, canvas.width - 28, 56);
    ctx.fillStyle = slide.accent;
    ctx.font = '700 30px "Cairo", "Segoe UI", sans-serif';
    const tickerText =
      'أهلاً بكم في قلقيلية  •  حي نزال  •  كفر سابا  •  حي النقار  •  شارع نابلس  •  مدرسة المرابطين  •  حديقة الحيوانات الوطنية  •  دوار الكراج  •  دوار شاهين  •  سوبر ماركت الفردوس   ';
    const scrollX = ((timeSec * 145) % 2400) - 200;
    ctx.save();
    ctx.beginPath();
    ctx.rect(18, canvas.height - 72, canvas.width - 36, 56);
    ctx.clip();
    ctx.textAlign = 'left';
    ctx.fillText(tickerText, canvas.width - scrollX, canvas.height - 43);
    ctx.fillText(tickerText, canvas.width - scrollX + 2400, canvas.height - 43);
    ctx.restore();

    tex.needsUpdate = true;
  }

  private placeQalqilyaCorridorSequence(geo: RouteGeometry): void {
    const cor = geo.qalqilyaCorridor;
    if (!cor) return;

    // 1. Al-Funduq village ("الفندق") — LEFT side
    if (cor.funduqS > 120 && cor.funduqS < geo.length - 120 && !geo.inTunnelZone(cor.funduqS, 30)) {
      const s = geo.sampleAt(cor.funduqS, _tSample);
      const funduq = buildVillageCluster('الفندق', 'مدخل قرية الفندق · طريق قلقيلية', this.textures, false);
      const fOff = -(ROAD_HALF_WIDTH + 4.8);
      funduq.position.set(s.x + s.rightX * fOff, s.y, s.z + s.rightZ * fOff);
      funduq.rotation.y = s.heading + Math.PI;
      this.worldGroup.add(funduq);

      const signS = geo.sampleAt(cor.funduqS - 36, _sample);
      const fSign = buildHighwaySign(
        this.textures.makeCustomSign('الفندق', 'دخلة الفندق · AL-FUNDUQ', '#0b3d2e', '#facc15'),
        5.0,
        1.95,
      );
      fSign.position.set(signS.x + signS.rightX * (ROAD_HALF_WIDTH + 4.6), signS.y, signS.z + signS.rightZ * (ROAD_HALF_WIDTH + 4.6));
      fSign.rotation.y = signS.heading + Math.PI;
      this.worldGroup.add(fSign);
    }

    // 2. Small town of Al-Nabi Ilyas ("النبي إلياس") with mosque, shops, olive trees & lively pedestrians!
    if (cor.nabiIlyasS > 120 && cor.nabiIlyasS < geo.length - 120 && !geo.inTunnelZone(cor.nabiIlyasS, 30)) {
      const ns = geo.sampleAt(cor.nabiIlyasS, _tSample);
      const town = buildVillageCluster('النبي إلياس', 'أهلاً بكم في بلدة النبي إلياس', this.textures, true);
      const nOff = ROAD_HALF_WIDTH + 4.8;
      town.position.set(ns.x + ns.rightX * nOff, ns.y, ns.z + ns.rightZ * nOff);
      town.rotation.y = ns.heading;
      this.worldGroup.add(town);

      // Opposite roadside shops for rich small-town feel (LEFT side)
      const opp = buildVillageCluster('سوق النبي إلياس', 'مطاعم · خدمات المسافرين', this.textures, false);
      const oppOff = -(ROAD_HALF_WIDTH + 4.8);
      opp.position.set(ns.x + ns.rightX * oppOff, ns.y, ns.z + ns.rightZ * oppOff);
      opp.rotation.y = ns.heading + Math.PI;
      this.worldGroup.add(opp);

      // Small town strolling pedestrians safely on sidewalks
      for (let i = 0; i < 4; i++) {
        const ps = cor.nabiIlyasS - 16 + i * 11;
        if (geo.inTunnelZone(ps, 24)) continue;
        const pSamp = geo.sampleAt(ps, _sample);
        const side: 1 | -1 = i % 2 === 0 ? 1 : -1;
        const off = side * (ROAD_HALF_WIDTH + 3.25);
        const rig = buildAnimatedPassenger({
          shirtColor: [0x047857, 0xdc2626, 0x2563eb, 0xd97706][i],
          headStyle: i % 2 === 0 ? 'kuffiyeh' : 'hijab',
          hasBag: i % 2 === 1,
          scale: 0.96,
        });
        rig.root.position.set(pSamp.x + pSamp.rightX * off, pSamp.y + 0.16, pSamp.z + pSamp.rightZ * off);
        this.worldGroup.add(rig.root);
        this.cityPedestrians.push({
          rig,
          s: ps,
          off,
          dir: i % 2 === 0 ? 1 : -1,
          speed: 1.15,
          minS: ps - 14,
          maxS: ps + 14,
          phase: i * 1.2,
        });
      }
    }

    // 3. Olive Café ("أوليف كافيه") upscale restaurant & lounge + bustling crowds! (RIGHT side)
    if (cor.oliveCafeS > 80 && cor.oliveCafeS < geo.length - 80 && !geo.inTunnelZone(cor.oliveCafeS, 28)) {
      const cs = geo.sampleAt(cor.oliveCafeS, _tSample);
      const cafe = buildOliveCafe(this.textures);
      const cOff = ROAD_HALF_WIDTH + 4.8;
      cafe.position.set(cs.x + cs.rightX * cOff, cs.y, cs.z + cs.rightZ * cOff);
      cafe.rotation.y = cs.heading;
      this.worldGroup.add(cafe);

      // Extra bustling pedestrians outside Olive Café!
      for (let i = 0; i < 4; i++) {
        const ps = cor.oliveCafeS - 12 + i * 8;
        if (geo.inTunnelZone(ps, 24)) continue;
        const pSamp = geo.sampleAt(ps, _sample);
        const off = ROAD_HALF_WIDTH + 3.2;
        const rig = buildAnimatedPassenger({
          shirtColor: [0x15803d, 0x1e40af, 0xb91c1c, 0x7c3aed][i],
          headStyle: ['hair_dark', 'hijab', 'cap', 'hair_brown'][i] as 'hair_dark' | 'hijab' | 'cap' | 'hair_brown',
          hasBag: i === 2,
          scale: 0.96,
        });
        rig.root.position.set(pSamp.x + pSamp.rightX * off, pSamp.y + 0.21, pSamp.z + pSamp.rightZ * off);
        this.worldGroup.add(rig.root);
        this.cityPedestrians.push({
          rig,
          s: ps,
          off,
          dir: i % 2 === 0 ? 1 : -1,
          speed: 1.25,
          minS: cor.oliveCafeS - 18,
          maxS: cor.oliveCafeS + 18,
          phase: i * 0.9,
        });
      }
    }

    // 4. Overhead directional highway gantry ("لافتات كراج قلقيلية وكراج الحديقة")
    if (cor.gantrySignS > 60 && cor.gantrySignS < geo.length - 60 && !geo.inTunnelZone(cor.gantrySignS, 24)) {
      const gs = geo.sampleAt(cor.gantrySignS, _tSample);
      const gantry = buildQalqilyaDirectionalGantry(this.textures);
      gantry.position.set(gs.x, gs.y, gs.z);
      gantry.rotation.y = gs.heading;
      this.worldGroup.add(gantry);
    }

    // 5. Large Al-Firdaws Supermarket ("سوبر ماركت الفردوس") right past Al-Hadiqa Grand Garage! (RIGHT side)
    if (cor.firdawsGarageS > 40 && cor.firdawsGarageS < geo.length - 20 && !geo.inTunnelZone(cor.firdawsGarageS, 24)) {
      const fs = geo.sampleAt(cor.firdawsGarageS, _tSample);
      const firdaws = buildAlFirdawsSupermarket(this.textures);
      const mOff = ROAD_HALF_WIDTH + 10.5;
      firdaws.position.set(fs.x + fs.rightX * mOff, fs.y, fs.z + fs.rightZ * mOff);
      firdaws.rotation.y = fs.heading;
      this.worldGroup.add(firdaws);
    }
  }

  private buildRoadAndTerrain(geo: RouteGeometry, theme: string, isNight: boolean): void {
    const segLen = 8;
    const totalLen = geo.length + 145;
    const segCount = Math.ceil(totalLen / segLen);

    const roadPositions: number[] = [];
    const roadUvs: number[] = [];
    const roadIndices: number[] = [];

    const curbPositions: number[] = [];
    const curbUvs: number[] = [];
    const curbIndices: number[] = [];

    const terrainPositions: number[] = [];
    const terrainUvs: number[] = [];
    const terrainColors: number[] = [];
    const terrainIndices: number[] = [];

    const crossOffsets = [-170, -105, -50, -24, -ROAD_HALF_WIDTH - 1.1, ROAD_HALF_WIDTH + 1.1, 24, 50, 105, 170];
    const baseGrass = new THREE.Color(
      theme === 'orchards' ? 0x6b8249 : theme === 'valley' ? 0x868b52 : theme === 'hills' ? 0x8b835f : 0x938764,
    );
    const highRock = new THREE.Color(0xc2b698);
    const tempCol = new THREE.Color();

    for (let i = 0; i <= segCount; i++) {
      const s = i * segLen;
      const samp = geo.sampleAt(s, _sample);
      const vCoord = s / 16;

      // Asphalt road ribbon
      const lx = samp.x - samp.rightX * ROAD_HALF_WIDTH;
      const lz = samp.z - samp.rightZ * ROAD_HALF_WIDTH;
      const rx = samp.x + samp.rightX * ROAD_HALF_WIDTH;
      const rz = samp.z + samp.rightZ * ROAD_HALF_WIDTH;
      roadPositions.push(lx, samp.y + 0.02, lz, rx, samp.y + 0.02, rz);
      roadUvs.push(0, vCoord, 1, vCoord);

      // Sharp yellow/black raised curb separators — dropped flush inside roundabouts so roundabout road matches street level!
      const inRoundaboutCurb = geo.roundabouts.some((r) => Math.abs(s - r.s) < 23);
      const curbTopY = inRoundaboutCurb ? samp.y + 0.02 : samp.y + 0.24;
      const curbInY = inRoundaboutCurb ? samp.y + 0.02 : samp.y + 0.04;
      const clx = samp.x - samp.rightX * (ROAD_HALF_WIDTH + 0.72);
      const clz = samp.z - samp.rightZ * (ROAD_HALF_WIDTH + 0.72);
      const crx = samp.x + samp.rightX * (ROAD_HALF_WIDTH + 0.72);
      const crz = samp.z + samp.rightZ * (ROAD_HALF_WIDTH + 0.72);
      curbPositions.push(
        clx, curbTopY, clz, lx, curbInY, lz,
        rx, curbInY, rz, crx, curbTopY, crz,
      );
      curbUvs.push(0, vCoord * 2, 1, vCoord * 2, 0, vCoord * 2, 1, vCoord * 2);

      // Dramatic West Bank limestone mountain terrain using exact shared terrainDy()
      const rowWave = Math.sin(s * 0.022 + geo.route.seed) * 0.5 + 0.5;
      for (let j = 0; j < crossOffsets.length; j++) {
        const off = crossOffsets[j];
        const dy = this.terrainDy(s, off, geo);
        terrainPositions.push(samp.x + samp.rightX * off, samp.y + dy, samp.z + samp.rightZ * off);
        terrainUvs.push((off + 170) / 30, s / 30);
        tempCol.copy(baseGrass).lerp(highRock, Math.min(1, Math.max(0, dy / 34) * 0.78 + rowWave * 0.14));
        terrainColors.push(tempCol.r, tempCol.g, tempCol.b);
      }

      if (i < segCount) {
        const rb = i * 2;
        roadIndices.push(rb, rb + 1, rb + 2, rb + 1, rb + 3, rb + 2);

        const cb = i * 4;
        const midS = s + segLen * 0.5;
        const skipRb = geo.roundabouts.some((r) => Math.abs(midS - r.s) < 23);
        const skipLeft = skipRb || geo.hasSideRoadGap(midS, -1);
        const skipRight =
          skipRb ||
          geo.hasSideRoadGap(midS, 1) ||
          geo.fuelStations.some((fs) => Math.abs(midS - fs.s) < 21) ||
          geo.checkpoints.some((cp) => cp.hasDetour && Math.abs(midS - cp.s) < 44);
        if (!skipLeft) curbIndices.push(cb, cb + 1, cb + 4, cb + 1, cb + 5, cb + 4);
        if (!skipRight) curbIndices.push(cb + 2, cb + 3, cb + 6, cb + 3, cb + 7, cb + 6);

        const cols = crossOffsets.length;
        const tb = i * cols;
        for (let j = 0; j < cols - 1; j++) {
          const a = tb + j;
          const b = a + 1;
          const c = a + cols;
          const d = c + 1;
          terrainIndices.push(a, b, c, b, d, c);
        }
      }
    }

    const roadGeom = new THREE.BufferGeometry();
    roadGeom.setAttribute('position', new THREE.Float32BufferAttribute(roadPositions, 3));
    roadGeom.setAttribute('uv', new THREE.Float32BufferAttribute(roadUvs, 2));
    roadGeom.setIndex(roadIndices);
    roadGeom.computeVertexNormals();
    this.roadMat = new THREE.MeshStandardMaterial({
      map: this.textures.asphalt,
      bumpMap: this.textures.asphaltBump,
      bumpScale: 0.14,
      roughnessMap: this.textures.asphaltRoughness,
      roughness: 1.0,
      metalness: 0.05,
      envMapIntensity: 0.85,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const roadMesh = new THREE.Mesh(roadGeom, this.roadMat);
    roadMesh.receiveShadow = true;
    this.worldGroup.add(roadMesh);

    const curbGeom = new THREE.BufferGeometry();
    curbGeom.setAttribute('position', new THREE.Float32BufferAttribute(curbPositions, 3));
    curbGeom.setAttribute('uv', new THREE.Float32BufferAttribute(curbUvs, 2));
    curbGeom.setIndex(curbIndices);
    curbGeom.computeVertexNormals();
    const curbMesh = new THREE.Mesh(
      curbGeom,
      new THREE.MeshStandardMaterial({ map: this.textures.curbStripes, roughness: 0.72 }),
    );
    curbMesh.receiveShadow = true;
    this.worldGroup.add(curbMesh);

    const terrainGeom = new THREE.BufferGeometry();
    terrainGeom.setAttribute('position', new THREE.Float32BufferAttribute(terrainPositions, 3));
    terrainGeom.setAttribute('uv', new THREE.Float32BufferAttribute(terrainUvs, 2));
    terrainGeom.setAttribute('color', new THREE.Float32BufferAttribute(terrainColors, 3));
    terrainGeom.setIndex(terrainIndices);
    terrainGeom.computeVertexNormals();
    const terrainMesh = new THREE.Mesh(
      terrainGeom,
      new THREE.MeshStandardMaterial({
        map: this.textures.terrain,
        vertexColors: true,
        roughness: 0.96,
      }),
    );
    terrainMesh.receiveShadow = true;
    this.worldGroup.add(terrainMesh);

    // Steel roadside guardrails clearly separating road & wilderness
    const railPostGeo = new THREE.BoxGeometry(0.16, 0.78, 0.16);
    const railMat = new THREE.MeshStandardMaterial({ color: 0xc2c8d0, roughness: 0.5, metalness: 0.65 });
    const postMatrices: THREE.Matrix4[] = [];
    const dummy = new THREE.Object3D();

    for (let s = 20; s < geo.length + 20; s += 14) {
      const samp = geo.sampleAt(s, _sample);
      const nearGap =
        geo.checkpoints.some((cp) => cp.hasDetour && Math.abs(s - cp.s) < 46) ||
        geo.fuelStations.some((fs) => Math.abs(s - fs.s) < 22) ||
        geo.roundabouts.some((r) => Math.abs(s - r.s) < 22);
      for (const side of [-1, 1] as const) {
        if (side === 1 && nearGap) continue;
        if (geo.hasSideRoadGap(s, side)) continue;
        const off = side * (ROAD_HALF_WIDTH + 0.85);
        dummy.position.set(samp.x + samp.rightX * off, samp.y + 0.38, samp.z + samp.rightZ * off);
        dummy.rotation.set(0, samp.heading, 0);
        dummy.updateMatrix();
        postMatrices.push(dummy.matrix.clone());
      }
    }
    if (postMatrices.length > 0) {
      const inst = new THREE.InstancedMesh(railPostGeo, railMat, postMatrices.length);
      postMatrices.forEach((m, i) => inst.setMatrixAt(i, m));
      inst.computeBoundingSphere();
      this.worldGroup.add(inst);
    }

    // Olive trees, cypress trees, limestone houses, billboards, and streetlamps
    let rng = (geo.route.seed % 9973) + 17;
    const rand = () => {
      rng = (rng * 16807) % 2147483647;
      return (rng - 1) / 2147483646;
    };

    const treeCount = Math.floor(geo.length / 22);
    for (let i = 0; i < treeCount; i++) {
      const s = 48 + rand() * (geo.length - 80);
      const qCor = geo.qalqilyaCorridor;
      const inCityArea =
        (geo.route.from === 'qalqilya' && s < 465) ||
        (geo.route.from !== 'qalqilya' && s < 145) ||
        s > geo.cityStartS - 20;
      const nearQalqilyaFeature =
        qCor !== null &&
        (Math.abs(s - qCor.funduqS) < 42 ||
          Math.abs(s - qCor.nabiIlyasS) < 46 ||
          Math.abs(s - qCor.oliveCafeS) < 32 ||
          Math.abs(s - qCor.firdawsGarageS) < 34);
      const nearFeature =
        geo.checkpoints.some((cp) => Math.abs(s - cp.s) < 48) ||
        geo.fuelStations.some((fs) => Math.abs(s - fs.s) < 34) ||
        geo.roundabouts.some((r) => Math.abs(s - r.s) < 36) ||
        geo.sideRoads.some((sr) => Math.abs(s - sr.s) < 22) ||
        geo.pickupStops.some((ps) => Math.abs(s - ps.s) < 22) ||
        geo.inTunnelZone(s, 26) ||
        nearQalqilyaFeature;
      if (nearFeature) continue;

      const side = rand() > 0.45 ? 1 : -1;
      const distOff = ROAD_HALF_WIDTH + 5.2 + rand() * 38;
      const signedOff = side * distOff;
      const samp = geo.sampleAt(s, _sample);
      const tx = samp.x + samp.rightX * signedOff;
      const tz = samp.z + samp.rightZ * signedOff;
      const groundY = samp.y + this.terrainDy(s, signedOff, geo);

      const roll = rand();
      const isOrchard = geo.route.theme === 'orchards' || geo.route.from === 'qalqilya' || geo.route.to === 'qalqilya';
      if (roll < (isOrchard ? 0.34 : 0.0)) {
        const tree = buildCitrusTree(0.95 + rand() * 0.55);
        tree.position.set(tx, groundY, tz);
        tree.rotation.y = rand() * Math.PI * 2;
        this.worldGroup.add(tree);
      } else if (roll < 0.62) {
        const tree = buildOliveTree(0.9 + rand() * 0.6);
        tree.position.set(tx, groundY, tz);
        tree.rotation.y = rand() * Math.PI * 2;
        this.worldGroup.add(tree);
      } else if (roll < 0.84) {
        const tree = buildCypressTree(0.9 + rand() * 0.55);
        tree.position.set(tx, groundY, tz);
        this.worldGroup.add(tree);
      } else if (!inCityArea && distOff > ROAD_HALF_WIDTH + 14.5) {
        const house = buildLimestoneHouse(6 + rand() * 4.5, 5.5 + rand() * 5.2, 6 + rand() * 4.2, this.textures, true);
        house.position.set(tx, groundY, tz);
        house.rotation.y = samp.heading + (rand() - 0.5) * 0.35;
        this.worldGroup.add(house);
      }
    }

    // Highway Kilometer Marker Posts & Iconic Palestinian Hillside Stone Terrace Walls!
    for (let s = 140; s < geo.cityStartS - 30; s += 160) {
      if (geo.inTunnelZone(s, 22)) continue;
      const samp = geo.sampleAt(s, _sample);
      const skipRight =
        geo.fuelStations.some((fs) => Math.abs(s - fs.s) < 25) ||
        geo.roundabouts.some((r) => Math.abs(s - r.s) < 28) ||
        geo.hasSideRoadGap(s, 1);
      if (!skipRight) {
        const post = buildKmPost();
        post.position.set(
          samp.x + samp.rightX * (ROAD_HALF_WIDTH + 1.55),
          samp.y + this.terrainDy(s, ROAD_HALF_WIDTH + 1.55, geo),
          samp.z + samp.rightZ * (ROAD_HALF_WIDTH + 1.55),
        );
        post.rotation.y = samp.heading;
        this.worldGroup.add(post);
      }
      if (
        (geo.route.theme === 'mountains' || geo.route.theme === 'hills') &&
        !geo.roundabouts.some((r) => Math.abs(s - r.s) < 34) &&
        !geo.checkpoints.some((c) => Math.abs(s - c.s) < 44) &&
        !geo.hasSideRoadGap(s, -1)
      ) {
        const wallOff = -22;
        const wall = buildStoneTerraceWall(26, 2.2, this.textures);
        wall.position.set(
          samp.x + samp.rightX * wallOff,
          samp.y + this.terrainDy(s, wallOff, geo),
          samp.z + samp.rightZ * wallOff,
        );
        wall.rotation.y = samp.heading;
        this.worldGroup.add(wall);
      }
    }

    // City-specific commercial billboards:
    // - Qalqilya ads (Abu Jbara, Kanaan, Al-Firdaws, Zoo...) ONLY inside Qalqilya!
    // - Nablus company ads (An-Najah, Al-Aqsa Kunafa, Touqan Soap, Al-Safa...) ONLY inside Nablus!
    // - General neutral ads on open highways between cities & other cities.
    const bbCount = 8;
    for (let i = 0; i < bbCount; i++) {
      const s = 92 + i * Math.floor((geo.length - 180) / bbCount);
      if (geo.roundabouts.some((r) => Math.abs(s - r.s) < 34) || geo.inTunnelZone(s, 24)) continue;
      let bbCity: 'qalqilya' | 'nablus' | 'general' = 'general';
      const inDepCity = geo.route.from === 'qalqilya' ? s < 365 : s < 190;
      const inDestCity = s >= geo.cityStartS - 30;
      if (inDepCity) {
        if (geo.route.from === 'qalqilya') bbCity = 'qalqilya';
        else if (geo.route.from === 'nablus') bbCity = 'nablus';
      } else if (inDestCity) {
        if (geo.route.to === 'qalqilya') bbCity = 'qalqilya';
        else if (geo.route.to === 'nablus') bbCity = 'nablus';
      }
      const samp = geo.sampleAt(s, _sample);
      const side = i % 2 === 0 ? 1 : -1;
      const bb = buildBillboard(this.textures.makeBillboard(i, bbCity));
      const bbOff = side * (ROAD_HALF_WIDTH + 6.8);
      bb.position.set(samp.x + samp.rightX * bbOff, samp.y, samp.z + samp.rightZ * bbOff);
      bb.rotation.y = samp.heading + Math.PI;
      this.worldGroup.add(bb);
    }

    // Extra guaranteed city-zone billboards inside Qalqilya & Nablus so every requested company ad appears clearly!
    const addCityAdStrip = (city: 'qalqilya' | 'nablus', positions: number[]) => {
      positions.forEach((ps, idx) => {
        if (ps < 48 || ps > geo.length - 48) return;
        const side: 1 | -1 = idx % 2 === 0 ? -1 : 1;
        if (
          geo.roundabouts.some((r) => Math.abs(ps - r.s) < 30) ||
          geo.inTunnelZone(ps, 24) ||
          geo.hasSideRoadGap(ps, side)
        ) {
          return;
        }
        const samp = geo.sampleAt(ps, _sample);
        const bb = buildBillboard(this.textures.makeBillboard(idx, city));
        const bbOff = side * (ROAD_HALF_WIDTH + 7.2);
        bb.position.set(samp.x + samp.rightX * bbOff, samp.y, samp.z + samp.rightZ * bbOff);
        bb.rotation.y = samp.heading + Math.PI;
        this.worldGroup.add(bb);
      });
    };
    if (geo.route.from === 'qalqilya') addCityAdStrip('qalqilya', [62, 118, 224, 276]);
    if (geo.route.to === 'qalqilya') addCityAdStrip('qalqilya', [geo.cityStartS + 32, geo.cityStartS + 115, geo.dropoffS - 135, geo.dropoffS - 72]);
    if (geo.route.from === 'nablus') addCityAdStrip('nablus', [58, 108, 152]);
    if (geo.route.to === 'nablus') addCityAdStrip('nablus', [geo.cityStartS + 32, geo.cityStartS + 98, geo.cityStartS + 168, geo.dropoffS - 78]);

    // Streetlamps (skip outdoor lamps inside mountain tunnels)
    const lampEvery = isNight ? 58 : 88;
    for (let s = 40; s < geo.length + 60; s += lampEvery) {
      const nearGap =
        geo.checkpoints.some((cp) => cp.hasDetour && Math.abs(s - cp.s) < 40) || geo.inTunnelZone(s, 14);
      if (nearGap) continue;
      const samp = geo.sampleAt(s, _sample);
      const lamp = buildStreetLamp(isNight);
      lamp.position.set(
        samp.x + samp.rightX * (ROAD_HALF_WIDTH + 1.2),
        samp.y,
        samp.z + samp.rightZ * (ROAD_HALF_WIDTH + 1.2),
      );
      lamp.rotation.y = samp.heading;
      this.worldGroup.add(lamp);
    }
  }

  private buildMountainTunnel(
    geo: RouteGeometry,
    startS: number,
    endS: number,
    tunnelName: string,
    isNight: boolean,
  ): void {
    const innerHalfW = ROAD_HALF_WIDTH + 2.0; // Spacious 21.2m clear span inside mountain tunnel
    const wallH = 5.4;
    const ceilingY = 9.2; // Generous clearance for chase & far cameras!
    const segStep = 9;
    const segCount = Math.max(4, Math.ceil((endS - startS) / segStep));
    const exactStep = (endS - startS) / segCount;

    const concreteWallMat = new THREE.MeshStandardMaterial({
      color: 0x3b4048,
      roughness: 0.9,
      metalness: 0.08,
    });
    const ribMat = new THREE.MeshStandardMaterial({ color: 0x252a32, roughness: 0.85 });
    const portalMat = new THREE.MeshStandardMaterial({
      map: this.textures.limestone,
      color: 0xbcb3a1,
      roughness: 0.92,
    });
    const mountainRockMat = new THREE.MeshStandardMaterial({
      color: 0x8f826a,
      roughness: 0.97,
      metalness: 0.02,
    });
    const darkRockMat = new THREE.MeshStandardMaterial({
      color: 0x766953,
      roughness: 0.98,
    });
    const sodiumMat = new THREE.MeshBasicMaterial({ color: 0xffd07a });
    const reflectMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const tunnelSignTex = this.textures.makeTunnelSign(tunnelName, Math.round(endS - startS));

    for (let i = 0; i < segCount; i++) {
      const sMid = startS + (i + 0.5) * exactStep;
      const samp = geo.sampleAt(sMid, _sample);
      const segGroup = new THREE.Group();
      segGroup.position.set(samp.x, samp.y, samp.z);
      segGroup.rotation.order = 'YXZ';
      segGroup.rotation.y = samp.heading;
      segGroup.rotation.x = -samp.pitch;

      const sliceLen = exactStep + 1.1;

      // Left & right thick inner reinforced walls extending below grade
      for (const side of [-1, 1] as const) {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(1.1, wallH + 2.0, sliceLen), concreteWallMat);
        wall.position.set(side * (innerHalfW + 0.55), (wallH - 2.0) * 0.5, 0);
        wall.receiveShadow = true;
        segGroup.add(wall);

        // Reflective yellow chevron markers near driver eye height
        if (i % 2 === 0) {
          const strip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.36, 1.35), reflectMat);
          strip.position.set(side * (innerHalfW - 0.04), 1.55, 0);
          segGroup.add(strip);
        }

        // Sloped upper arch shoulder connecting wall seamlessly to ceiling
        const shoulder = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.2, sliceLen), concreteWallMat);
        shoulder.position.set(side * (innerHalfW - 1.0), wallH + 1.9, 0);
        shoulder.rotation.z = side * 0.72;
        segGroup.add(shoulder);
      }

      // Thick overhead ceiling deck
      const roof = new THREE.Mesh(new THREE.BoxGeometry(innerHalfW * 2 - 2.2, 1.4, sliceLen), concreteWallMat);
      roof.position.set(0, ceilingY + 0.45, 0);
      segGroup.add(roof);

      // Dark structural arch rib every segment
      const rib = new THREE.Mesh(new THREE.BoxGeometry(innerHalfW * 2 + 0.2, 0.45, 0.65), ribMat);
      rib.position.set(0, ceilingY - 0.1, -exactStep * 0.5);
      segGroup.add(rib);

      // Glowing warm orange sodium ceiling light strips every 2 segments
      if (i % 2 === 0) {
        const lampBar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 0.62), sodiumMat);
        lampBar.position.set(0, ceilingY - 0.22, 0);
        segGroup.add(lampBar);
      }

      // Massive sculpted rocky mountain massif arching right OVER & flanking the tunnel!
      const ridgeFrac = Math.sin(((i + 0.5) / segCount) * Math.PI);
      const ridgeH = 8.5 + ridgeFrac * 15.5 + Math.sin(i * 1.4 + geo.route.seed) * 2.2;
      const massW = 46 + ridgeFrac * 26;
      const crown = new THREE.Mesh(
        new THREE.BoxGeometry(massW, ridgeH, sliceLen + 1.6),
        i % 2 === 0 ? mountainRockMat : darkRockMat,
      );
      crown.position.set(0, ceilingY + 1.0 + ridgeH * 0.5, 0);
      segGroup.add(crown);

      // Flanking rock slopes dropping deeply below road grade on both outer sides
      for (const side of [-1, 1] as const) {
        const slopeH = 26 + ridgeFrac * 16;
        const slope = new THREE.Mesh(
          new THREE.BoxGeometry(28 + ridgeFrac * 16, slopeH, sliceLen + 1.8),
          side === 1 ? mountainRockMat : darkRockMat,
        );
        slope.position.set(side * (innerHalfW + 14.5 + ridgeFrac * 4.5), slopeH * 0.5 - 12, 0);
        slope.rotation.z = side * 0.18;
        segGroup.add(slope);
      }

      // Subtle olive trees perched atop the mountain ridge!
      if (i % 3 === 1 && ridgeFrac > 0.45) {
        const tree = buildOliveTree(1.0 + (i % 2) * 0.35);
        tree.position.set((i % 2 === 0 ? 1 : -1) * 7.5, ceilingY + 1.0 + ridgeH - 0.3, 0);
        segGroup.add(tree);
      }

      this.worldGroup.add(segGroup);

      // Sparse warm interior PointLights for cinematic golden tunnel glow (4 lights max!)
      if (i % 4 === 1) {
        const pt = new THREE.PointLight(0xffb85c, isNight ? 32 : 24, 46, 1.35);
        pt.position.set(samp.x, samp.y + ceilingY - 1.2, samp.z);
        this.worldGroup.add(pt);
      }
    }

    // Grand stone & concrete portals at BOTH ends with bilingual signs!
    for (const portalInfo of [
      { s: startS, faceFlip: Math.PI },
      { s: endS, faceFlip: 0 },
    ]) {
      const ps = geo.sampleAt(portalInfo.s, _tSample);
      const pg = new THREE.Group();
      pg.position.set(ps.x, ps.y, ps.z);
      pg.rotation.order = 'YXZ';
      pg.rotation.y = ps.heading + portalInfo.faceFlip;
      pg.rotation.x = portalInfo.faceFlip === Math.PI ? ps.pitch : -ps.pitch;

      for (const side of [-1, 1] as const) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(4.2, ceilingY + 7.5, 2.8), portalMat);
        pillar.position.set(side * (innerHalfW + 2.1), (ceilingY + 7.5) * 0.5 - 2.0, 0);
        pillar.castShadow = true;
        pg.add(pillar);
      }
      const header = new THREE.Mesh(new THREE.BoxGeometry(innerHalfW * 2 + 8.4, 5.2, 3.0), portalMat);
      header.position.set(0, ceilingY + 2.6, 0);
      header.castShadow = true;
      pg.add(header);

      // Illuminated bilingual Arabic/Hebrew/English tunnel portal sign!
      const signBoard = new THREE.Mesh(
        new THREE.BoxGeometry(10.6, 3.2, 0.25),
        new THREE.MeshStandardMaterial({
          map: tunnelSignTex,
          emissive: 0x334155,
          emissiveIntensity: isNight ? 0.85 : 0.3,
          roughness: 0.4,
        }),
      );
      signBoard.position.set(0, ceilingY + 2.4, 1.58);
      pg.add(signBoard);

      this.worldGroup.add(pg);
    }
  }

  private buildRouteFeatures(geo: RouteGeometry, trip: ActiveTrip, isNight: boolean): void {
    // Sync & build curved mountain road tunnels!
    for (const tun of geo.tunnels) {
      this.tunnelRanges.push({ startS: tun.startS, endS: tun.endS });
      this.buildMountainTunnel(geo, tun.startS, tun.endS, tun.name, isNight);
    }

    // Roundabouts (Shaheen with Al-Firdaws Supermarket, Al-Fateh with Qalqilya Olive Tree & Golden-Dome University!)
    for (const rb of geo.roundabouts) {
      const samp = geo.sampleAt(rb.s, _sample);
      const mesh = buildRoundabout(this.textures, rb.kind ?? 'default', rb.label);
      mesh.position.set(samp.x, samp.y, samp.z);
      mesh.rotation.order = 'YXZ';
      mesh.rotation.y = samp.heading;
      mesh.rotation.x = -samp.pitch * 0.85;
      this.worldGroup.add(mesh);

      const signS = geo.sampleAt(rb.s - 52, _tSample);
      const signTex = rb.label
        ? this.textures.makeNamedRoundaboutSign(
            rb.label,
            rb.kind === 'fateh'
              ? 'Al-Fateh Roundabout'
              : rb.kind === 'olive'
                ? 'Olive Roundabout'
                : rb.kind === 'azzun'
                  ? 'Azzun Junction'
                  : rb.kind === 'garage'
                    ? 'Garage Roundabout'
                    : 'Shaheen Roundabout',
          )
        : this.textures.roundaboutSign;
      const rbSign = buildHighwaySign(signTex, 5.2, 2.0);
      rbSign.position.set(
        signS.x + signS.rightX * (ROAD_HALF_WIDTH + 4.4),
        signS.y,
        signS.z + signS.rightZ * (ROAD_HALF_WIDTH + 4.4),
      );
      rbSign.rotation.y = signS.heading + Math.PI;
      this.worldGroup.add(rbSign);

      if (rb.kind === 'shaheen') {
        const market = buildAlFirdawsSupermarket(this.textures);
        const mOff = 25.5;
        market.position.set(samp.x + samp.rightX * mOff, samp.y, samp.z + samp.rightZ * mOff);
        market.rotation.y = samp.heading;
        this.worldGroup.add(market);
      } else if (rb.kind === 'fateh' || rb.kind === 'olive') {
        const uni = buildGoldenDomeUniversity(this.textures);
        const uOff = -26.5;
        uni.position.set(samp.x + samp.rightX * uOff, samp.y, samp.z + samp.rightZ * uOff);
        uni.rotation.y = samp.heading + Math.PI;
        this.worldGroup.add(uni);
      }
    }

    // Planted central median island ("جزيرة وسطية مزروعة") STRICTLY inside cities only!
    const medSegLen = 14;
    for (let s = 48; s < geo.length - 48; s += medSegLen) {
      const inCityBoulevard =
        (geo.route.from === 'qalqilya' && s < 465) ||
        (geo.route.from !== 'qalqilya' && s < 132) ||
        s >= geo.cityStartS;
      if (!inCityBoulevard) continue;
      const blocked =
        geo.roundabouts.some((r) => Math.abs(s - r.s) < 31) ||
        geo.checkpoints.some((c) => Math.abs(s - c.s) < 46) ||
        geo.trafficLights.some((t) => Math.abs(s - t.s) < 24) ||
        geo.speedBumps.some((b) => Math.abs(s - b.s) < 12) ||
        geo.inTunnelZone(s, 18) ||
        Math.abs(s - this.originPickupS) < 26 ||
        Math.abs(s - geo.dropoffS) < 26;
      if (blocked) continue;
      const samp = geo.sampleAt(s, _sample);
      const idx = Math.floor(s / medSegLen);
      const seg = buildMedianSegment(
        medSegLen - 0.6,
        idx % 2 === 0,
        idx % 3 === 0,
        isNight,
        this.textures,
      );
      seg.position.set(samp.x, samp.y + 0.02, samp.z);
      seg.rotation.y = samp.heading;
      this.worldGroup.add(seg);
    }

    // Traffic lights
    for (const tl of geo.trafficLights) {
      const samp = geo.sampleAt(tl.s, _sample);
      const rig = buildTrafficLight();
      rig.group.position.set(samp.x, samp.y, samp.z);
      rig.group.rotation.y = samp.heading;
      this.worldGroup.add(rig.group);
      this.trafficLightRigs.push(rig);
    }

    // Distant Palestinian hilltop city skyline panoramas around the route horizon & destination!
    const destCity = CITIES[trip.route.to];
    const skylineMatA = new THREE.MeshBasicMaterial({
      map: this.textures.makeCitySkylineTexture(isNight, geo.route.seed + 1),
      transparent: true,
      depthWrite: false,
      fog: true,
      side: THREE.DoubleSide,
    });
    const skylineMatB = new THREE.MeshBasicMaterial({
      map: this.textures.makeCitySkylineTexture(isNight, geo.route.seed + 7),
      transparent: true,
      depthWrite: false,
      fog: true,
      side: THREE.DoubleSide,
    });
    const endSamp = geo.sampleAt(geo.length, _sample);
    const destVista = new THREE.Mesh(new THREE.PlaneGeometry(420, 124), skylineMatA);
    destVista.position.set(
      endSamp.x + Math.sin(endSamp.heading) * 185,
      endSamp.y + 42,
      endSamp.z + Math.cos(endSamp.heading) * 185,
    );
    destVista.rotation.y = endSamp.heading + Math.PI;
    this.worldGroup.add(destVista);

    for (let k = 1; k <= 3; k++) {
      const sPos = Math.min(geo.length - 120, k * (geo.length * 0.27));
      const ms = geo.sampleAt(sPos, _tSample);
      const side = k % 2 === 0 ? 1 : -1;
      const dist = 165;
      const vista = new THREE.Mesh(new THREE.PlaneGeometry(290, 86), k % 2 === 0 ? skylineMatA : skylineMatB);
      vista.position.set(
        ms.x + ms.rightX * side * dist,
        ms.y + 24,
        ms.z + ms.rightZ * side * dist,
      );
      vista.lookAt(ms.x, ms.y + 22, ms.z);
      this.worldGroup.add(vista);
    }

    // Large authentic green Arabic + Hebrew + English distance highway signs every ~620m
    for (let ds = 480; ds < geo.length - 320; ds += 620) {
      if (geo.inTunnelZone(ds, 24)) continue;
      const remKm = Math.max(1, Math.round(((geo.length - ds) / geo.length) * geo.route.displayKm));
      const dSamp = geo.sampleAt(ds, _tSample);
      const distTex = this.textures.makeDistanceGantrySign(destCity.name, destCity.heName, destCity.enName, remKm);
      const distSign = buildHighwaySign(distTex, 6.4, 2.3);
      distSign.position.set(
        dSamp.x + dSamp.rightX * (ROAD_HALF_WIDTH + 4.8),
        dSamp.y,
        dSamp.z + dSamp.rightZ * (ROAD_HALF_WIDTH + 4.8),
      );
      distSign.rotation.y = dSamp.heading + Math.PI;
      this.worldGroup.add(distSign);
    }

    // Giant roadside speed-limit signs (60 / 90 / 110 km/h)
    const speedTexCache = new Map<number, THREE.CanvasTexture>();
    for (const sz of geo.speedZones) {
      if (geo.inTunnelZone(sz.s, 22)) continue;
      let tex = speedTexCache.get(sz.limitKmh);
      if (!tex) {
        tex = this.textures.makeSpeedLimitSign(sz.limitKmh);
        speedTexCache.set(sz.limitKmh, tex);
      }
      const samp = geo.sampleAt(sz.s, _sample);
      const sign = buildGiantSpeedSign(tex);
      sign.position.set(
        samp.x + samp.rightX * (ROAD_HALF_WIDTH + 3.6),
        samp.y,
        samp.z + samp.rightZ * (ROAD_HALF_WIDTH + 3.6),
      );
      sign.rotation.y = samp.heading + Math.PI;
      this.worldGroup.add(sign);
    }

    // Branching village side-roads ("دخلات ومفترقات") — OPEN streets vs CLOSED barricaded roads!
    const sideRoadMat = new THREE.MeshStandardMaterial({
      color: 0x343840,
      roughness: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const dashLineMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.72 });
    for (const sr of geo.sideRoads) {
      const samp = geo.sampleAt(sr.s, _sample);
      const branchLen = sr.isClosed ? 28 : sr.isCityStreet ? 50 : 62;
      const roadW = sr.isCityStreet ? 9.4 : 8.2;
      // Wide flaring asphalt junction mouth seamlessly meeting the highway
      const apron = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.14, roadW + 8.5), sideRoadMat);
      const apronOff = sr.side * (ROAD_HALF_WIDTH + 2.8);
      apron.position.set(samp.x + samp.rightX * apronOff, samp.y - 0.015, samp.z + samp.rightZ * apronOff);
      apron.rotation.y = samp.heading;
      apron.receiveShadow = true;
      this.worldGroup.add(apron);

      const branch = new THREE.Mesh(new THREE.BoxGeometry(branchLen, 0.14, roadW), sideRoadMat);
      const midOff = sr.side * (ROAD_HALF_WIDTH + branchLen / 2 - 1.0);
      branch.position.set(samp.x + samp.rightX * midOff, samp.y - 0.02, samp.z + samp.rightZ * midOff);
      branch.rotation.y = samp.heading;
      branch.receiveShadow = true;
      this.worldGroup.add(branch);

      // Village turn-off directional sign (Arabic + Hebrew + English)
      const srSign = buildHighwaySign(
        this.textures.makeSideRoadSign(sr.isClosed ? `${sr.name} (مغلق)` : sr.name),
        5.5,
        2.1,
      );
      const sxOff = sr.side * (ROAD_HALF_WIDTH + 4.8);
      srSign.position.set(samp.x + samp.rightX * sxOff, samp.y, samp.z + samp.rightZ * sxOff);
      srSign.rotation.y = samp.heading + Math.PI;
      this.worldGroup.add(srSign);

      if (sr.isClosed) {
        // Barricaded closed roadblock with striped jersey blocks, gravel mound & flashing lamps
        const block = buildClosedRoadblock(this.textures);
        const blkOff = sr.side * (ROAD_HALF_WIDTH + 4.8);
        block.position.set(samp.x + samp.rightX * blkOff, samp.y, samp.z + samp.rightZ * blkOff);
        block.rotation.y = samp.heading + (sr.side === -1 ? Math.PI : 0);
        this.worldGroup.add(block);
      } else {
        // Open inviting street with dashed centerline, lamps & flanking buildings
        for (let d = 0; d < 4; d++) {
          const dashOff = sr.side * (ROAD_HALF_WIDTH + 10 + d * 11);
          const dash = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.05, 0.25), dashLineMat);
          dash.position.set(samp.x + samp.rightX * dashOff, samp.y + 0.06, samp.z + samp.rightZ * dashOff);
          dash.rotation.y = samp.heading;
          this.worldGroup.add(dash);
        }
        const lamp = buildStreetLamp(isNight);
        const lpOff = sr.side * (ROAD_HALF_WIDTH + 18);
        lamp.position.set(
          samp.x + samp.rightX * lpOff + Math.sin(samp.heading) * 5.2,
          samp.y,
          samp.z + samp.rightZ * lpOff + Math.cos(samp.heading) * 5.2,
        );
        this.worldGroup.add(lamp);
      }

      // Flanking buildings down the side road grounded firmly on exact terrainDy()
      const bOff = sr.side * (ROAD_HALF_WIDTH + 22);
      const bldg = buildLimestoneHouse(7.5, sr.isCityStreet ? 10.5 : 6.8, 7.0, this.textures, true, sr.isCityStreet);
      bldg.position.set(
        samp.x + samp.rightX * bOff + Math.sin(samp.heading) * 9.5,
        samp.y + this.terrainDy(sr.s, bOff, geo),
        samp.z + samp.rightZ * bOff + Math.cos(samp.heading) * 9.5,
      );
      bldg.rotation.y = samp.heading;
      this.worldGroup.add(bldg);
    }

    // Roadside passenger pickup stops (aligned cleanly outside widened 8.6m road!)
    for (const ps of geo.pickupStops) {
      const samp = geo.sampleAt(ps.s, _sample);
      const rig = buildPickupStop(this.textures, ps.waitingCount);
      rig.group.position.set(samp.x + samp.rightX * 2.2, samp.y, samp.z + samp.rightZ * 2.2);
      rig.group.rotation.y = samp.heading;
      this.worldGroup.add(rig.group);
      this.pickupRigs.push(rig);
    }

    // Checkpoints (with exact route names, military jeeps, watchtower, soldiers & standby police!) + occasional open/empty checkpoints
    for (const cp of geo.checkpoints) {
      const samp = geo.sampleAt(cp.s, _sample);
      const rig = buildCheckpoint(this.textures, cp.laneSide, cp.name, cp.isOpen);
      rig.group.position.set(samp.x, samp.y, samp.z);
      rig.group.rotation.order = 'YXZ';
      rig.group.rotation.y = samp.heading;
      rig.group.rotation.x = -samp.pitch * 0.92;
      this.worldGroup.add(rig.group);
      this.checkpointRigs.push(rig);

      // Monumental real 3D GLB Army Base compound grounded deeply into terrain (kept only at active manned checkpoints)
      if (!cp.isOpen) {
        const baseOff = -29.0;
        const baseGroup = new THREE.Group();
        const baseY = samp.y + this.terrainDy(cp.s, baseOff, geo);
        baseGroup.position.set(samp.x + samp.rightX * baseOff, baseY, samp.z + samp.rightZ * baseOff);
        baseGroup.rotation.order = 'YXZ';
        baseGroup.rotation.y = samp.heading + Math.PI * 0.5;
        baseGroup.rotation.x = -samp.pitch * 0.35;
        const basePad = new THREE.Mesh(
          new THREE.BoxGeometry(34, 5.2, 34),
          new THREE.MeshStandardMaterial({ map: this.textures.dirt, roughness: 0.96 }),
        );
        basePad.position.y = -2.6;
        basePad.receiveShadow = true;
        baseGroup.add(basePad);
        this.worldGroup.add(baseGroup);
        attachGlbInto('army_base', baseGroup, undefined, 1.0);
      }

      // Hillside settlement backdrop overlooking Qalqilya checkpoint ("حاجز قلقيلية مع مستعمرة") — LEFT side!
      if (cp.hasSettlement) {
        const settlement = buildHillsideSettlement(this.textures);
        const sOff = -(ROAD_HALF_WIDTH + 10.0);
        settlement.position.set(samp.x + samp.rightX * sOff, samp.y + 1.5, samp.z + samp.rightZ * sOff);
        settlement.rotation.y = samp.heading + Math.PI;
        this.worldGroup.add(settlement);
      }

      const warnS = geo.sampleAt(cp.s - 66, _tSample);
      const warnSign = buildHighwaySign(this.textures.makeNamedCheckpointSign(cp.name, cp.isOpen), 5.2, 2.05);
      warnSign.position.set(
        warnS.x + warnS.rightX * (ROAD_HALF_WIDTH + 4.6),
        warnS.y,
        warnS.z + warnS.rightZ * (ROAD_HALF_WIDTH + 4.6),
      );
      warnSign.rotation.y = warnS.heading + Math.PI;
      this.worldGroup.add(warnSign);

      if (cp.hasDetour) {
        const dPos: number[] = [];
        const dUv: number[] = [];
        const dIdx: number[] = [];
        const dSegs = 12;
        for (let i = 0; i <= dSegs; i++) {
          const frac = i / dSegs;
          const ds = cp.s - 44 + frac * 88;
          const dS = geo.sampleAt(ds, _tSample);
          const bow = Math.sin(frac * Math.PI) * 5.2;
          const inner = ROAD_HALF_WIDTH + 0.1 + bow * 0.3;
          const outer = inner + 4.8;
          dPos.push(
            dS.x + dS.rightX * inner, dS.y + 0.03, dS.z + dS.rightZ * inner,
            dS.x + dS.rightX * outer, dS.y + 0.03, dS.z + dS.rightZ * outer,
          );
          dUv.push(0, frac * 6, 1, frac * 6);
          if (i < dSegs) {
            const b = i * 2;
            dIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
          }
        }
        const dGeom = new THREE.BufferGeometry();
        dGeom.setAttribute('position', new THREE.Float32BufferAttribute(dPos, 3));
        dGeom.setAttribute('uv', new THREE.Float32BufferAttribute(dUv, 2));
        dGeom.setIndex(dIdx);
        dGeom.computeVertexNormals();
        const dMesh = new THREE.Mesh(
          dGeom,
          new THREE.MeshStandardMaterial({
            map: this.textures.dirt,
            roughness: 0.96,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1,
          }),
        );
        dMesh.receiveShadow = true;
        this.worldGroup.add(dMesh);

        const dsPos = geo.sampleAt(cp.s - 44, _tSample);
        const detourSign = buildHighwaySign(this.textures.detourSign, 4.2, 1.6);
        detourSign.position.set(
          dsPos.x + dsPos.rightX * (ROAD_HALF_WIDTH + 4.8),
          dsPos.y,
          dsPos.z + dsPos.rightZ * (ROAD_HALF_WIDTH + 4.8),
        );
        detourSign.rotation.y = dsPos.heading + Math.PI;
        this.worldGroup.add(detourSign);
      }
    }

    // Smooth road-flush raised-cosine speed humps (EXACT same profile as physics — ZERO clipping/floating!)
    const bumpShape = new THREE.Shape();
    const bumpSegs = 18;
    for (let i = 0; i <= bumpSegs; i++) {
      const ds = -BUMP_HALF_LEN + (i / bumpSegs) * (BUMP_HALF_LEN * 2);
      const h = sampleBumpProfile(ds);
      if (i === 0) bumpShape.moveTo(ds, h);
      else bumpShape.lineTo(ds, h);
    }
    bumpShape.lineTo(BUMP_HALF_LEN, 0);
    bumpShape.lineTo(-BUMP_HALF_LEN, 0);
    bumpShape.closePath();

    const bumpWidth = ROAD_HALF_WIDTH * 1.94;
    const bumpGeo = new THREE.ExtrudeGeometry(bumpShape, {
      depth: bumpWidth,
      bevelEnabled: false,
      curveSegments: 1,
    });
    // Rotate so extrusion spans X (-width/2 .. +width/2), bump length runs along Z, height along +Y flush at y=0
    bumpGeo.translate(0, 0, -bumpWidth * 0.5);
    bumpGeo.rotateY(Math.PI * 0.5);
    // Clean UV mapping so yellow/black hazard stripes repeat evenly across road width & crest
    const bPos = bumpGeo.getAttribute('position');
    const bUv = bumpGeo.getAttribute('uv');
    for (let i = 0; i < bPos.count; i++) {
      const u = (bPos.getX(i) + bumpWidth * 0.5) / bumpWidth;
      const v = (bPos.getZ(i) + BUMP_HALF_LEN) / (BUMP_HALF_LEN * 2);
      bUv.setXY(i, u, v);
    }
    bUv.needsUpdate = true;
    bumpGeo.computeVertexNormals();

    const bumpMat = new THREE.MeshStandardMaterial({
      map: this.textures.speedBump,
      roughness: 0.68,
      metalness: 0.06,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const studGeo = new THREE.BoxGeometry(0.18, 0.035, 0.14);
    const studMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 1.6,
      roughness: 0.25,
    });
    const bumpWarnTex = this.makeBumpWarningSignTex();
    const bumpWarnPoleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6, roughness: 0.45 });
    const bumpWarnFaceMat = new THREE.MeshStandardMaterial({ map: bumpWarnTex, roughness: 0.5 });

    for (const sb of geo.speedBumps) {
      const samp = geo.sampleAt(sb.s, _sample);
      const bumpGroup = new THREE.Group();
      bumpGroup.position.set(samp.x, samp.y + 0.015, samp.z);
      bumpGroup.rotation.order = 'YXZ';
      bumpGroup.rotation.y = samp.heading;
      // Align exact hump base with uphill/downhill road slope so ZERO edge sinks or floats!
      bumpGroup.rotation.x = -samp.pitch;

      const bumpMesh = new THREE.Mesh(bumpGeo, bumpMat);
      bumpMesh.receiveShadow = true;
      bumpMesh.castShadow = false;
      bumpGroup.add(bumpMesh);

      // Flush glowing yellow cat's-eye reflector studs along leading & trailing crest
      for (let x = -ROAD_HALF_WIDTH + 1.0; x <= ROAD_HALF_WIDTH - 1.0; x += 1.6) {
        const stud = new THREE.Mesh(studGeo, studMat);
        stud.position.set(x, sampleBumpProfile(-0.72) + 0.008, -0.72);
        bumpGroup.add(stud);
      }
      this.worldGroup.add(bumpGroup);

      // Clear yellow warning sign on the right shoulder 24m before the bump
      const ws = Math.max(40, sb.s - 24);
      const wsamp = geo.sampleAt(ws, _sample);
      const signG = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 2.35, 8), bumpWarnPoleMat);
      pole.position.y = 1.17;
      signG.add(pole);
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.08), bumpWarnFaceMat);
      plate.position.y = 2.25;
      plate.rotation.z = Math.PI * 0.25;
      signG.add(plate);
      signG.position.set(
        wsamp.x + wsamp.rightX * (ROAD_HALF_WIDTH + 1.55),
        wsamp.y,
        wsamp.z + wsamp.rightZ * (ROAD_HALF_WIDTH + 1.55),
      );
      signG.rotation.y = wsamp.heading + Math.PI;
      this.worldGroup.add(signG);
    }

    // Exciting glowing golden highway bonus coins & turbo pickups along risky weaving lines!
    this.roadTokens = [];
    const coinGeo = new THREE.TorusGeometry(0.68, 0.16, 10, 22);
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.45,
      metalness: 0.85,
      roughness: 0.2,
    });
    const turboMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.65,
      metalness: 0.8,
      roughness: 0.18,
    });
    const coreGeo = new THREE.OctahedronGeometry(0.32, 0);
    for (let s = 140; s < geo.dropoffS - 110; s += 135) {
      if (geo.isNearRoundabout(s)) continue;
      if (geo.checkpoints.some((cp) => Math.abs(cp.s - s) < 28)) continue;
      const samp = geo.sampleAt(s, _sample);
      const isTurbo = (Math.floor(s / 135) % 3) === 1;
      const lanePick = (Math.floor(s / 135) % 3) - 1; // -1 left risky lane, 0 center, 1 right lane
      const lat = lanePick === 0 ? 0.0 : lanePick === 1 ? LANE_OFFSET : -LANE_OFFSET;
      const g = new THREE.Group();
      const ring = new THREE.Mesh(coinGeo, isTurbo ? turboMat : goldMat);
      g.add(ring);
      const core = new THREE.Mesh(coreGeo, isTurbo ? turboMat : goldMat);
      g.add(core);
      g.position.set(samp.x + samp.rightX * lat, samp.y + 1.35, samp.z + samp.rightZ * lat);
      this.worldGroup.add(g);
      this.roadTokens.push({
        s,
        lateral: lat,
        kind: isTurbo ? 'turbo' : 'cash',
        collected: false,
        mesh: g,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Fuel & EV charging stations (aligned cleanly outside widened 8.6m road!)
    for (const fs of geo.fuelStations) {
      const samp = geo.sampleAt(fs.s, _sample);
      const station = buildFuelStation(this.textures, fs.isElectric);
      station.position.set(samp.x + samp.rightX * 2.2, samp.y, samp.z + samp.rightZ * 2.2);
      station.rotation.y = samp.heading;
      this.worldGroup.add(station);
      if (isNight) {
        const canopyLight = new THREE.PointLight(fs.isElectric ? 0x7dd3fc : 0xffe7ad, 14, 34, 1.5);
        canopyLight.position.set(samp.x + samp.rightX * 12.2, samp.y + 4.5, samp.z + samp.rightZ * 12.2);
        this.worldGroup.add(canopyLight);
      }
    }

    void trip;
  }

  private spawnTrafficAndPolice(geo: RouteGeometry): void {
    const palette = [0xf2f0eb, 0xd1d5db, 0x3b82f6, 0x991b1b, 0x1f2937, 0x6b7280, 0x15803d, 0x92400e];
    // Pure civilian Palestinian traffic with richer variety: sedans, pickups, minibuses & vans!
    const civilianKinds: TrafficKind[] = ['sedan', 'pickup', 'minibus', 'van', 'sedan', 'pickup', 'van'];

    const count = Math.min(22, Math.max(15, Math.round(geo.length / 115)));
    let spawnedCityBus = false;
    let spawnedTouristBus = false;
    let spawnedCargo = false;
    let spawnedDelivery = false;
    let spawnedAmb = false;

    for (let i = 0; i < count; i++) {
      let kind: TrafficKind = civilianKinds[i % civilianKinds.length];
      // Sprinkle iconic large Palestinian buses, cargo & delivery trucks + ambulance
      if (!spawnedCityBus && i === Math.floor(count * 0.16)) {
        kind = 'city_bus';
        spawnedCityBus = true;
      } else if (!spawnedCargo && i === Math.floor(count * 0.34)) {
        kind = 'cargo_truck';
        spawnedCargo = true;
      } else if (!spawnedTouristBus && i === Math.floor(count * 0.52)) {
        kind = 'tourist_bus';
        spawnedTouristBus = true;
      } else if (!spawnedDelivery && i === Math.floor(count * 0.68)) {
        kind = 'delivery_truck';
        spawnedDelivery = true;
      } else if (!spawnedAmb && i === Math.floor(count * 0.84)) {
        kind = 'ambulance';
        spawnedAmb = true;
      }

      const isBus = kind === 'city_bus' || kind === 'tourist_bus';
      const isTruck = kind === 'cargo_truck' || kind === 'delivery_truck';
      const color =
        kind === 'minibus' || kind === 'ambulance' || kind === 'tourist_bus'
          ? 0xf2f0eb
          : kind === 'city_bus'
            ? i % 2 === 0
              ? 0xf5f5f0
              : 0xe5f3ea
            : kind === 'van'
              ? i % 2 === 0
                ? 0xf1f5f9
                : 0xcbd5e1
              : palette[(geo.route.seed + i * 3) % palette.length];
      const direction: 1 | -1 = i % 2 === 0 ? -1 : 1;
      const laneLat = direction === 1 ? LANE_OFFSET : -LANE_OFFSET;
      const s = 140 + (i / count) * (geo.length - 280);
      const mesh = buildTrafficCar(kind, color, this.textures);
      this.worldGroup.add(mesh);

      const baseSpeed = isBus
        ? 10.6
        : isTruck
          ? 11.2
          : kind === 'ambulance'
            ? 18.0
            : kind === 'van'
              ? 13.4
              : direction === 1
                ? 12.5 + (i % 4) * 1.6
                : 14.5 + (i % 4) * 1.8;
      this.traffic.push({
        mesh,
        s,
        lateral: laneLat,
        targetLateral: laneLat,
        speed: baseSpeed,
        baseSpeed,
        direction,
        halfWidth: isBus ? 1.38 : isTruck ? 1.32 : kind === 'ambulance' || kind === 'minibus' || kind === 'van' ? 1.08 : 0.96,
        halfLength:
          kind === 'tourist_bus'
            ? 5.75
            : kind === 'city_bus'
              ? 5.4
              : isTruck
                ? 4.05
                : kind === 'ambulance'
                  ? 3.05
                  : kind === 'van'
                    ? 2.75
                    : kind === 'minibus'
                      ? 2.65
                      : kind === 'pickup'
                        ? 2.45
                        : 2.25,
        hitCooldown: 0,
      });
    }

    // Checkpoint Traffic Queues — occasional real MOVING traffic jams (6 creeping cars) when trafficJam is true!
    for (const cp of geo.checkpoints) {
      if (cp.isOpen) continue;
      const queueLen = cp.trafficJam ? 6 : 3;
      for (let q = 0; q < queueLen; q++) {
        const kind = civilianKinds[(cp.id + q) % civilianKinds.length];
        const color = palette[(geo.route.seed + cp.id * 5 + q * 2) % palette.length];
        const mesh = buildTrafficCar(kind, color, this.textures);
        this.worldGroup.add(mesh);
        this.traffic.push({
          mesh,
          s: cp.s - 18 - q * 8.4,
          lateral: LANE_OFFSET - 0.1,
          targetLateral: LANE_OFFSET - 0.1,
          speed: cp.trafficJam ? 2.6 : 0,
          baseSpeed: 11.8 + (q % 2) * 1.4,
          direction: 1,
          halfWidth: 0.92,
          halfLength: 2.1,
          hitCooldown: 0,
          isQueueCar: true,
          checkpointId: cp.id,
          queueIndex: q,
          queuePassed: false,
        });
      }
    }

    // Police Patrols (with solid collision cooldown!)
    for (let i = 0; i < 3; i++) {
      const rig = buildPoliceCar(this.textures);
      this.worldGroup.add(rig.group);
      const dir: 1 | -1 = i % 2 === 0 ? -1 : 1;
      this.police.push({
        rig,
        s: 260 + i * Math.round((geo.length - 420) / 2.5),
        lateral: dir === 1 ? LANE_OFFSET : -LANE_OFFSET,
        speed: dir === 1 ? 12.5 : 16,
        direction: dir,
        ticketCooldown: 0,
        hitCooldown: 0,
      });
    }
  }

  private getDustColorForTheme(): number {
    const theme = this.routeGeo?.route.theme ?? 'mountains';
    const isNight = this.currentTimeOfDay === 'night';
    if (theme === 'valley') return isNight ? 0x8c7758 : 0xdfb982;
    if (theme === 'hills' || theme === 'orchards') return isNight ? 0x7a6f59 : 0xcbb388;
    return isNight ? 0x7e7a70 : 0xd8c5a5;
  }

  private spawnDustPlume(
    wx: number,
    wy: number,
    wz: number,
    colorHex: number,
    vx = 0,
    vy = 1.0,
    vz = 0,
    startScale = 0.85,
    growScale = 2.6,
    opacity = 0.42,
    life = 0.78,
  ): void {
    const p = this.dustPool.find((d) => d.life <= 0);
    if (!p) return;
    p.life = life;
    p.maxLife = life;
    p.vx = vx + (Math.random() - 0.5) * 1.1;
    p.vy = vy + Math.random() * 0.65;
    p.vz = vz + (Math.random() - 0.5) * 1.1;
    p.startScale = startScale;
    p.growScale = growScale;
    p.baseOpacity = opacity;
    p.sprite.position.set(wx, wy + 0.28, wz);
    p.sprite.scale.setScalar(startScale);
    const mat = p.sprite.material as THREE.SpriteMaterial;
    mat.color.setHex(colorHex);
    mat.opacity = opacity;
    mat.rotation = Math.random() * Math.PI * 2;
    p.sprite.visible = true;
  }

  private spawnSpark(wx: number, wy: number, wz: number, colorHex: number, speed = 5.5, life = 0.42): void {
    const sp = this.sparkPool.find((s) => s.life <= 0);
    if (!sp) return;
    sp.life = life;
    sp.maxLife = life;
    sp.vx = (Math.random() - 0.5) * speed;
    sp.vy = 1.2 + Math.random() * speed * 0.65;
    sp.vz = (Math.random() - 0.5) * speed;
    sp.mesh.position.set(wx, wy + 0.4, wz);
    sp.mesh.scale.setScalar(colorHex === 0xfbbf24 ? 0.55 : 0.9);
    const mat = sp.mesh.material as THREE.MeshBasicMaterial;
    mat.color.setHex(colorHex);
    mat.opacity = 0.95;
    sp.mesh.visible = true;
  }

  private makeBumpWarningSignTex(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 118, 118);
    ctx.save();
    ctx.translate(64, 64);
    ctx.rotate(-Math.PI * 0.25);
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.moveTo(-36, 16);
    ctx.quadraticCurveTo(0, -34, 36, 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-38, 16, 76, 6);
    ctx.restore();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  private getBumpSurfaceAt(s: number, lateral: number): { h: number; pitch: number } {
    if (!this.routeGeo || Math.abs(lateral) > ROAD_HALF_WIDTH + 0.4) return { h: 0, pitch: 0 };
    const halfAxle = 1.32;
    let hFront = 0;
    let hMid = 0;
    let hRear = 0;
    for (const sb of this.routeGeo.speedBumps) {
      if (Math.abs(s - sb.s) > BUMP_HALF_LEN + halfAxle + 0.5) continue;
      hFront = Math.max(hFront, sampleBumpProfile(s + halfAxle - sb.s));
      hMid = Math.max(hMid, sampleBumpProfile(s - sb.s));
      hRear = Math.max(hRear, sampleBumpProfile(s - halfAxle - sb.s));
    }
    const h = Math.max(hMid, (hFront + hRear) * 0.5);
    const pitch = Math.atan2(hFront - hRear, halfAxle * 2);
    return { h, pitch };
  }

  private positionTaxiOnRoad(): void {
    if (!this.taxiRig || !this.routeGeo) return;
    const samp = this.routeGeo.sampleAt(this.s, _sample);
    const wx = samp.x + samp.rightX * this.lateral;
    const wz = samp.z + samp.rightZ * this.lateral;
    const bump = this.getBumpSurfaceAt(this.s, this.lateral);

    // Exact flush lift over smooth raised-cosine speed bump — ZERO tire or bumper penetration!
    this.taxiRig.root.position.set(wx, samp.y + bump.h + Math.max(0, this.bounceY), wz);
    this.taxiRig.root.rotation.set(0, this.worldYaw + this.driftSlip, 0);
    this.taxiRig.body.rotation.x = -samp.pitch * 0.65 - bump.pitch + this.pitchBody;
    this.taxiRig.body.rotation.z = this.rollBody;

    // Live steering wheel rotation inside cockpit!
    this.taxiRig.steeringWheel.rotation.z = -this.steerAngle * 1.15;

    // Hanging windshield charm pendulum sway synced to pitch, roll & bumps
    this.taxiRig.charmPivot.rotation.z = this.charmSwayZ;
    this.taxiRig.charmPivot.rotation.x = this.charmSwayX;

    for (const pivot of this.taxiRig.frontSteerPivots) {
      pivot.rotation.y = this.steerAngle * 0.45;
    }
    for (const w of this.taxiRig.wheels) {
      w.rotation.x = this.wheelSpin;
    }
  }

  private stepSimulation(dt: number): void {
    if (!this.routeGeo || !this.taxiRig || !this.activeTrip || !this.activeVehicle) return;

    this.worldTime += dt;
    if (this.ledActive && Math.abs(this.s - this.ledWorldS) < 240) {
      this.ledAnimTimer += dt;
      if (this.ledAnimTimer >= 0.1) {
        this.ledAnimTimer = 0;
        this.renderAnimatedLedFrame(this.worldTime);
      }
    }
    this.crashFlash = Math.max(0, this.crashFlash - dt * 2.2);
    this.cameraFlash = Math.max(0, this.cameraFlash - dt * 2.6);
    if (this.toast) {
      this.toast.ttl -= dt;
      if (this.toast.ttl <= 0) this.toast = null;
    }

    // Traffic light cycles (8s green, 2.5s yellow, 6.5s red)
    const cycleTotal = 17.0;
    for (let i = 0; i < this.routeGeo.trafficLights.length; i++) {
      const tl = this.routeGeo.trafficLights[i];
      const rig = this.trafficLightRigs[i];
      const t = (this.worldTime + tl.cycleOffset) % cycleTotal;
      if (t < 8.0) {
        tl.color = 'green';
        tl.secondsLeft = Math.ceil(8.0 - t);
      } else if (t < 10.5) {
        tl.color = 'yellow';
        tl.secondsLeft = Math.ceil(10.5 - t);
      } else {
        tl.color = 'red';
        tl.secondsLeft = Math.ceil(cycleTotal - t);
      }
      if (rig) {
        rig.redMat.emissiveIntensity = tl.color === 'red' ? 2.8 : 0.1;
        rig.yellowMat.emissiveIntensity = tl.color === 'yellow' ? 2.8 : 0.1;
        rig.greenMat.emissiveIntensity = tl.color === 'green' ? 2.8 : 0.1;
      }
    }

    // Checkpoint beacons, cycling arms & standby police cruiser strobes
    const copFlash = Math.sin(this.worldTime * 16) > 0;
    for (let i = 0; i < this.routeGeo.checkpoints.length; i++) {
      const cp = this.routeGeo.checkpoints[i];
      const rig = this.checkpointRigs[i];
      if (!rig) continue;
      const isRaised = cp.isOpen || cp.cleared || cp.gateOpen;
      const pulse = Math.sin(this.worldTime * 7 + i) > 0 ? 2.2 : 0.25;
      rig.beaconLights.forEach((b) => {
        b.emissiveIntensity = isRaised ? 1.0 : pulse;
        b.emissive.setHex(isRaised ? 0x22c55e : 0xff3b2f);
      });
      rig.policeRed.emissiveIntensity = copFlash ? 3.2 : 0.2;
      rig.policeBlue.emissiveIntensity = copFlash ? 0.2 : 3.2;
      rig.policeRedHalo.opacity = copFlash ? 0.42 : 0.04;
      rig.policeBlueHalo.opacity = copFlash ? 0.04 : 0.42;
      rig.armPivot.rotation.z = THREE.MathUtils.damp(rig.armPivot.rotation.z, isRaised ? Math.PI * 0.46 : 0, 5.8, dt);
      if (rig.searchlightHead) {
        rig.searchlightHead.rotation.y = Math.sin(this.worldTime * 0.65 + i * 1.9) * 0.72;
      }
    }

    // Track whether the player is sheltered inside a mountain tunnel
    this.inTunnel = this.tunnelRanges.some((tr) => this.s >= tr.startS && this.s <= tr.endS);

    // Smoothly fade rain & dust when entering/exiting mountain tunnels
    const targetRain = this.currentWeather === 'rain' && !this.inTunnel ? 1.0 : 0.0;
    this.rainStrength = THREE.MathUtils.damp(this.rainStrength, targetRain, 4.5, dt);
    this.audio.setRain(this.currentWeather === 'rain' && this.phase === 'playing' && !this.inTunnel);

    // Animate dual-layer speed-tilted 3D rain around the car
    const carPos = this.taxiRig.root.position;
    const fwdX = Math.sin(this.worldYaw);
    const fwdZ = Math.cos(this.worldYaw);
    const windFactor = Math.min(1.6, Math.abs(this.speed) * 0.048);
    const tiltX = -fwdX * windFactor * 1.15 - 0.16;
    const tiltZ = -fwdZ * windFactor * 1.15;

    const showRain3d = this.rainStrength > 0.02;
    if (this.rainLines) {
      this.rainLines.visible = showRain3d;
      if (showRain3d) {
        (this.rainLines.material as THREE.LineBasicMaterial).opacity = 0.5 * this.rainStrength;
        const attr = this.rainLines.geometry.getAttribute('position') as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        const fallSpeed = 30 + windFactor * 10;
        for (let i = 0; i < arr.length; i += 6) {
          arr[i + 1] -= fallSpeed * dt;
          if (arr[i + 1] < -2) {
            arr[i + 1] = 20 + Math.random() * 4;
          }
          arr[i + 3] = arr[i] + tiltX;
          arr[i + 4] = arr[i + 1] - (1.45 + windFactor * 0.85);
          arr[i + 5] = arr[i + 2] + tiltZ;
        }
        attr.needsUpdate = true;
        this.rainLines.position.set(carPos.x, carPos.y, carPos.z);
      }
    }
    if (this.rainFarLines) {
      this.rainFarLines.visible = showRain3d;
      if (showRain3d) {
        (this.rainFarLines.material as THREE.LineBasicMaterial).opacity = 0.25 * this.rainStrength;
        const attr = this.rainFarLines.geometry.getAttribute('position') as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        const fallSpeed = 24 + windFactor * 6;
        for (let i = 0; i < arr.length; i += 6) {
          arr[i + 1] -= fallSpeed * dt;
          if (arr[i + 1] < -3) {
            arr[i + 1] = 30 + Math.random() * 6;
          }
          arr[i + 3] = arr[i] + tiltX * 1.45;
          arr[i + 4] = arr[i + 1] - (2.3 + windFactor * 0.9);
          arr[i + 5] = arr[i + 2] + tiltZ * 1.45;
        }
        attr.needsUpdate = true;
        this.rainFarLines.position.set(carPos.x, carPos.y, carPos.z);
      }
    }

    // Animate swirling mountain road dust motes, volumetric sunbeams & golden drifting particles
    this.updateMountainDust(dt, carPos.x, carPos.y, carPos.z);
    this.updateSunAtmosphere(dt, carPos.x, carPos.y, carPos.z);

    if (this.phase === 'title') {
      this.titleOrbitAngle += dt * 0.18;
      this.animateWaitingPassengers(dt);
      this.positionTaxiOnRoad();
      this.updateTraffic(dt, true);
      this.updatePolice(dt, true);
      this.updateCamera(dt);
      this.audio.updateEngine(false, 0, 0, 0, this.activeVehicle.isElectric);
      return;
    }

    if (this.phase !== 'playing') {
      this.audio.updateEngine(false, 0, 0, 0, this.activeVehicle.isElectric);
      this.audio.setScreech(0);
      return;
    }

    this.elapsedSeconds += dt;

    // Periodic radio banners tailored to the selected Palestinian station
    if (this.radioBannerTtl > 0) {
      this.radioBannerTtl -= dt;
      if (this.radioBannerTtl <= 0) this.radioBanner = null;
    }
    if (this.radioEnabled && this.radioStation !== 'off') {
      this.radioTimer -= dt;
      if (this.radioTimer <= 0) {
        if (this.radioStation === 'dispatch') {
          this.radioTimer = 24 + Math.random() * 14;
          const line = RADIO_CHATTER_LINES[Math.floor(Math.random() * RADIO_CHATTER_LINES.length)];
          this.radioBanner = line;
          this.radioBannerTtl = 4.6;
          this.audio.playRadioChatter();
        } else if (this.radioStation === 'akhbar') {
          this.radioTimer = 20 + Math.random() * 10;
          const segs = RADIO_STATIONS.akhbar.segments;
          const pick = segs[Math.floor(Math.random() * segs.length)];
          this.radioBanner = `🗞️ صوت القدس: ${pick.title}`;
          this.radioBannerTtl = 4.8;
        } else if (this.radioStation === 'hawar') {
          this.radioTimer = 24 + Math.random() * 12;
          const segs = RADIO_STATIONS.hawar.segments;
          const pick = segs[Math.floor(Math.random() * segs.length)];
          this.radioBanner = `🎙️ إذاعة البلد: ${pick.title}`;
          this.radioBannerTtl = 4.8;
        } else {
          // Keep folk & tarab music clean and uninterrupted by chatter beeps
          this.radioTimer = 32;
        }
      }
    }

    const isTransferring =
      this.passengerStage === 'boarding_origin' ||
      this.passengerStage === 'boarding_roadside' ||
      this.passengerStage === 'alighting_dropoff';

    if (isTransferring) {
      // Smoothly hold vehicle still while passengers walk in/out of the door — ZERO glitches!
      this.speed = THREE.MathUtils.damp(this.speed, 0, 6.5, dt);
      this.yawVelocity = THREE.MathUtils.damp(this.yawVelocity, 0, 10, dt);
      this.steerInput = THREE.MathUtils.damp(this.steerInput, 0, 8, dt);
      this.steerAngle = THREE.MathUtils.damp(this.steerAngle, 0, 8, dt);
      this.throttleDamped = THREE.MathUtils.damp(this.throttleDamped, 0, 10, dt);
      this.pitchBody = THREE.MathUtils.damp(this.pitchBody, 0, 6, dt);
      this.rollBody = THREE.MathUtils.damp(this.rollBody, 0, 6, dt);
      this.driftingNow = false;
      this.turboActive = false;
      this.audio.setHorn(false);
      this.audio.setScreech(0);
      this.updateTraffic(dt, false, false);
      this.updatePolice(dt, false);
      this.positionTaxiOnRoad();
      const finished = this.updatePassengerTransfer(dt, Math.abs(this.speed) * 3.6);
      if (finished) return;
      this.updateCamera(dt);
      this.audio.updateEngine(
        !this.engineStalled,
        0.04,
        0,
        0.16,
        this.activeVehicle.isElectric,
      );
      return;
    }

    const throttle = this.keys.throttle || this.touchInput.throttle ? 1 : 0;
    const brake = this.keys.brake || this.touchInput.brake ? 1 : 0;
    const steerLeft = this.keys.left || this.touchInput.left;
    const steerRight = this.keys.right || this.touchInput.right;
    const handbrake = this.keys.handbrake || this.touchInput.handbrake;
    const horn = this.keys.horn || this.touchInput.horn;
    const turboPressed = Boolean(this.keys.turbo || this.touchInput.turbo);

    if (horn !== this.lastHornState) {
      this.lastHornState = horn;
      this.audio.setHorn(horn);
    }

    // Turbo / Nitro boost consumption & dynamic excitement surge!
    this.turboActive = turboPressed && this.turboCharge > 1.5 && !brake && !this.engineStalled;
    if (this.turboActive) {
      if (!this.turboWasActive) {
        this.audio.playTurboBurst();
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.14);
      }
      this.turboCharge = Math.max(0, this.turboCharge - dt * 26);
    } else {
      // Passive gentle recharge during clean driving
      this.turboCharge = Math.min(100, this.turboCharge + dt * (this.driftingNow ? 14 : 2.8));
    }
    this.turboWasActive = this.turboActive;
    const turboMult = this.turboActive ? 1.52 : 1.0;

    // Combo decay & banner timers
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer <= 0) this.comboCount = 0;
    }
    if (this.comboBannerTtl > 0) {
      this.comboBannerTtl -= dt;
      if (this.comboBannerTtl <= 0) this.comboBanner = null;
    }

    const samp = this.routeGeo.sampleAt(this.s, _sample);
    const maxSpeedMs = (this.activeStats.maxSpeedKmh / 3.6) * (this.turboActive ? 1.24 : 1.0);
    const isRain = this.currentWeather === 'rain';

    const steerTarget = (steerRight ? 1 : 0) - (steerLeft ? 1 : 0);
    // Balanced steering wheel ramp (crisp turn-in, steady planted highway feel, quick recentering)
    const steerRampRate = steerTarget === 0 ? 8.2 : 6.4;
    this.steerInput = THREE.MathUtils.damp(this.steerInput, steerTarget, steerRampRate, dt);
    this.steerAngle = THREE.MathUtils.damp(this.steerAngle, -this.steerInput, 11.5, dt);

    // Responsive yet smooth pedal ramp (balanced launch without sluggishness or snapping)
    this.throttleDamped = THREE.MathUtils.damp(this.throttleDamped, throttle ? 1 : 0, throttle ? 6.8 : 9.5, dt);

    // Clutch & manual gear timers
    if (this.clutchPulseTimer > 0) this.clutchPulseTimer = Math.max(0, this.clutchPulseTimer - dt);
    if (this.gearWarnCooldown > 0) this.gearWarnCooldown = Math.max(0, this.gearWarnCooldown - dt);
    const clutchDown = this.transmissionMode === 'manual' && this.isClutchActive();

    // Auto-restart engine smoothly if driver holds gas after pressing clutch or shifting to N
    if (this.engineStalled && throttle && (clutchDown || this.manualGear === 0)) {
      this.restartStalledEngine();
    }

    // Balanced slope, torque curve & lively street-car drivetrain (boosted by engine/turbo/gearbox upgrades!)
    const slopeGravity = Math.sin(samp.pitch) * (7.6 / Math.max(1, this.activeStats.hillTorqueMult));
    const rainGripMult = isRain ? 0.84 : 1.0;
    const speedRatio = Math.min(1, Math.abs(this.speed) / Math.max(1, maxSpeedMs));
    const torqueMult = Math.max(0.55, 1.12 - speedRatio * 0.42);
    const speedKmhNow = Math.abs(this.speed) * 3.6;

    // Dynamic gear speed caps (in km/h) scaled cleanly from upgraded maxSpeedKmh
    const topKmh = Math.max(130, this.activeStats.maxSpeedKmh);
    const gearMaxKmh = [
      Math.round(topKmh * 0.25),
      Math.round(topKmh * 0.46),
      Math.round(topKmh * 0.67),
      Math.round(topKmh * 0.86),
      Math.round(topKmh),
    ];
    const gearTorqueBias = [1.34, 1.14, 0.98, 0.85, 0.74];

    if (this.fuelLiters > 0 && !this.engineStalled) {
      if (this.transmissionMode === 'manual') {
        const g = this.manualGear;
        if (g === 0 || clutchDown) {
          // Neutral or clutch disengaged — engine revs freely, car coasts!
          const targetRpm = throttle ? 0.92 : 0.14;
          this.manualRpmPct = THREE.MathUtils.damp(this.manualRpmPct, targetRpm, throttle ? 7.5 : 4.2, dt);
          const aeroDrag = 0.00054 * this.speed * Math.abs(this.speed);
          this.speed -= (aeroDrag + slopeGravity * 0.34) * dt;
          this.speed = THREE.MathUtils.damp(this.speed, 0, 0.46, dt);
          if (brake) {
            this.speed = THREE.MathUtils.damp(this.speed, 0, 3.6 * rainGripMult, dt);
          }
        } else if (g === -1) {
          // Reverse gear! Throttle moves backward smoothly
          const revMaxMs = 32 / 3.6;
          this.manualRpmPct = THREE.MathUtils.damp(
            this.manualRpmPct,
            Math.min(1, 0.18 + (Math.abs(this.speed) / revMaxMs) * 0.78 + (throttle ? 0.08 : 0)),
            7,
            dt,
          );
          if (throttle) {
            if (this.speed > 0.5) {
              this.speed -= this.activeStats.brakeForce * 0.78 * rainGripMult * dt;
            } else {
              this.speed = Math.max(-revMaxMs, this.speed - 7.4 * this.throttleDamped * dt);
            }
          } else if (brake) {
            this.speed = THREE.MathUtils.damp(this.speed, 0, 4.0 * rainGripMult, dt);
          } else {
            this.speed = THREE.MathUtils.damp(this.speed, 0, 0.85, dt);
          }
        } else {
          // Forward manual gears 1..5
          const gIdx = Math.max(0, Math.min(4, g - 1));
          const maxGearKmh = gearMaxKmh[gIdx];
          const minIdealKmh = gIdx === 0 ? 0 : gearMaxKmh[gIdx - 1] * 0.46;
          const rpmRaw = Math.max(0.14, Math.min(1.0, (speedKmhNow / maxGearKmh) * 0.94 + (throttle ? 0.1 : 0)));
          this.manualRpmPct = THREE.MathUtils.damp(this.manualRpmPct, rpmRaw, 7.2, dt);

          // Bogged torque when trying to pull in too high a gear
          const bogPenalty = speedKmhNow < minIdealKmh ? 0.38 : 1.0;
          const atRedline = speedKmhNow >= maxGearKmh - 1;

          if (throttle || this.turboActive) {
            if (bogPenalty < 0.5 && this.gearWarnCooldown <= 0 && speedKmhNow > 1) {
              this.gearWarnCooldown = 2.4;
              this.showToast(`خفّض الغيار! (Shift + S → ${Math.max(1, g - 1)})`, 'warn', 1.9);
            } else if (atRedline && g < 5 && this.gearWarnCooldown <= 0) {
              this.gearWarnCooldown = 2.2;
              this.showToast(`ارفع الغيار! (Shift + W → ${g + 1})`, 'info', 1.7);
            }
            const push = atRedline && !this.turboActive
              ? 0
              : this.activeStats.acceleration * Math.max(this.throttleDamped, this.turboActive ? 1 : 0) * torqueMult * turboMult * gearTorqueBias[gIdx] * bogPenalty;
            const aeroDrag = 0.00046 * this.speed * Math.abs(this.speed);
            this.speed += (push - aeroDrag - slopeGravity * 0.4) * dt;
            if (atRedline && !this.turboActive) {
              this.speed = THREE.MathUtils.damp(this.speed, maxGearKmh / 3.6, 4.2, dt);
            }
          } else if (brake) {
            this.speed -= (this.activeStats.brakeForce * 0.78 * rainGripMult + Math.max(0, slopeGravity * 0.25)) * dt;
            if (this.speed < 0) this.speed = 0;
          } else {
            // Subtle engine braking in lower gears
            const engineBrake = 0.42 + (5 - g) * 0.16;
            const aeroDrag = 0.00054 * this.speed * Math.abs(this.speed);
            this.speed -= (aeroDrag + slopeGravity * 0.26) * dt;
            this.speed = THREE.MathUtils.damp(this.speed, 0, engineBrake, dt);
          }

          // Realistic stall if stopped completely in gear 1..5 without clutch or gas!
          if (speedKmhNow < 1.2 && !throttle && g >= 1) {
            this.stallCheckTimer += dt;
            if (this.stallCheckTimer > (g >= 3 ? 0.65 : 1.85)) {
              this.engineStalled = true;
              this.stallCheckTimer = 0;
              this.shakeIntensity = Math.max(this.shakeIntensity, 0.2);
              this.audio.playBump();
              this.showToast('انطفأ المحرك! اضغط الكلتش أو ضع N ثم دعسة لتشغيله', 'warn', 3.0);
            }
          } else {
            this.stallCheckTimer = Math.max(0, this.stallCheckTimer - dt * 2);
          }
        }
      } else {
        // Smooth, balanced Automatic transmission (gas & go + brake/reverse)
        if (throttle || this.turboActive) {
          const enginePush = this.activeStats.acceleration * Math.max(this.throttleDamped, this.turboActive ? 1 : 0) * torqueMult * turboMult;
          const aeroDrag = 0.00046 * this.speed * Math.abs(this.speed);
          this.speed += (enginePush - aeroDrag - slopeGravity * 0.4) * dt;
        } else if (brake) {
          if (this.speed > 0.6) {
            this.speed -= (this.activeStats.brakeForce * 0.78 * rainGripMult + Math.max(0, slopeGravity * 0.25)) * dt;
          } else {
            this.speed = Math.max(-32 / 3.6, this.speed - 7.4 * dt);
          }
        } else {
          const aeroDrag = 0.00054 * this.speed * Math.abs(this.speed);
          this.speed -= (aeroDrag + slopeGravity * 0.26) * dt;
          this.speed = THREE.MathUtils.damp(this.speed, 0, 0.52, dt);
        }
      }
    } else {
      this.manualRpmPct = THREE.MathUtils.damp(this.manualRpmPct, 0, 6, dt);
      if (brake) {
        this.speed = THREE.MathUtils.damp(this.speed, 0, 4.2, dt);
      } else {
        this.speed = THREE.MathUtils.damp(this.speed, 0, 1.2, dt);
      }
    }

    if (handbrake) {
      this.speed = THREE.MathUtils.damp(this.speed, 0, 4.2, dt);
    }

    const onDetour = this.routeGeo.isOnDetour(this.s, this.lateral);
    const nearRb = this.routeGeo.isNearRoundabout(this.s);
    const atFuelZone = this.routeGeo.fuelStations.some((fs) => Math.abs(this.s - fs.s) < 22);
    const openRightJunction = this.routeGeo.getOpenSideRoadAt(this.s, 1);
    const openLeftJunction = this.routeGeo.getOpenSideRoadAt(this.s, -1);
    const nearComplex = this.s < 38 || Math.abs(this.s - this.routeGeo.dropoffS) < 26;
    const onPavedApron = Boolean(nearRb || atFuelZone || openRightJunction || openLeftJunction || nearComplex);

    this.offRoad = onDetour || (!onPavedApron && Math.abs(this.lateral) > ROAD_HALF_WIDTH - 0.5);
    const surfaceMax = onDetour ? maxSpeedMs * 0.72 : this.offRoad ? maxSpeedMs * 0.75 : maxSpeedMs;
    this.speed = THREE.MathUtils.clamp(this.speed, -11.5, surfaceMax);

    // BALANCED, RESPONSIVE & PLANTED MANUAL WORLD-SPACE STEERING
    const isSliding = (this.driftMode || handbrake) && Math.abs(this.speed) > 8.5 && Math.abs(this.steerInput) > 0.2;
    this.driftingNow = isSliding;
    const speedTurnScale = THREE.MathUtils.clamp(Math.abs(this.speed) / 4.5, 0, 1);
    // Sweet-spot speed-sensitive rack: effortless around roundabouts/turns, steady on highways
    const highSpeedStability = 1.0 / (1.0 + speedKmhNow * 0.0115);
    const dirSign = this.speed >= -0.05 ? 1 : -1;
    const baseTurnRate = (this.activeStats.handling * 0.36 + 0.18) * (isSliding ? 1.38 : 1.0) * (isRain ? 0.9 : 1.0);
    // Turning RIGHT (steerInput > 0) rotates worldYaw NEGATIVELY in right-handed +Y Three.js space
    const targetYawRate = -this.steerInput * baseTurnRate * speedTurnScale * highSpeedStability * dirSign;
    this.yawVelocity = THREE.MathUtils.damp(this.yawVelocity, targetYawRate, steerTarget === 0 ? 9.5 : 7.8, dt);
    const yawRate = this.yawVelocity;
    this.worldYaw += yawRate * dt;

    // Project car's TRUE world velocity vector onto road frame (so curves require real steering!)
    const vx = Math.sin(this.worldYaw) * this.speed;
    const vz = Math.cos(this.worldYaw) * this.speed;
    const roadFwdX = Math.sin(samp.heading);
    const roadFwdZ = Math.cos(samp.heading);
    const vAlong = vx * roadFwdX + vz * roadFwdZ;
    const vRight = vx * samp.rightX + vz * samp.rightZ;
    const prevLatVel = this.lateralVel;
    this.lateralVel = vRight;
    const latAccel = (this.lateralVel - prevLatVel) / Math.max(0.008, dt);

    if (isSliding) {
      this.driftScore += Math.round(Math.abs(yawRate) * Math.abs(this.speed) * dt * 10);
      this.audio.setScreech(Math.min(1, Math.abs(yawRate) * 1.4));
    } else if (handbrake && Math.abs(this.speed) > 7) {
      this.audio.setScreech(0.6);
    } else {
      this.audio.setScreech(0);
    }

    this.s = Math.max(2, this.s + vAlong * dt);
    this.lateral += vRight * dt;

    // Recompute angle relative to updated road tangent for minimap & boundary glance logic
    const nextSamp = this.routeGeo.sampleAt(this.s, _tSample);
    let relYaw = this.worldYaw - nextSamp.heading;
    while (relYaw > Math.PI) relYaw -= Math.PI * 2;
    while (relYaw < -Math.PI) relYaw += Math.PI * 2;
    this.headingOffset = relYaw;

    // Solid rigid-body roundabout central island collision (prevents ANY penetration at any speed!)
    let rbOuterHalfWidth = 0;
    if (nearRb) {
      const ds = this.s - nearRb.s;
      rbOuterHalfWidth = Math.sqrt(Math.max(0, 22.4 * 22.4 - ds * ds));
      let dist = Math.hypot(ds, this.lateral);
      const carFootprintR = Math.max(this.taxiRig.halfWidth + 0.15, this.taxiRig.halfLength * 0.76);
      const minR = nearRb.radius + carFootprintR + 0.25;
      if (dist < minR) {
        let nx = 0;
        let nz = 1;
        if (dist > 0.01) {
          nz = ds / dist;
          nx = this.lateral / dist;
        } else {
          // Dead-center fallback: push cleanly outward to right circulating lane
          nx = 1;
          nz = 0;
          dist = 0;
        }
        const push = minR - dist;
        this.s += nz * push;
        this.lateral += nx * push;

        // Compute world velocity along outward curb normal to stop inward momentum & slide tangentially
        const curVx = Math.sin(this.worldYaw) * this.speed;
        const curVz = Math.cos(this.worldYaw) * this.speed;
        const normWx = nextSamp.rightX * nx + Math.sin(nextSamp.heading) * nz;
        const normWz = nextSamp.rightZ * nx + Math.cos(nextSamp.heading) * nz;
        const vDotN = curVx * normWx + curVz * normWz;
        if (vDotN < 0) {
          const impactSpd = -vDotN;
          if (impactSpd > 3.0) {
            this.applyCollision(
              Math.min(18, Math.round(impactSpd * 1.1)),
              Math.min(0.75, 0.28 + impactSpd * 0.03),
              'اصطدام برصيف الدوار! التف حول الجزيرة',
              false,
            );
          }
          // Bounce inward component cleanly and deflect heading tangentially around the curb
          const reflVx = curVx - normWx * vDotN * 1.32;
          const reflVz = curVz - normWz * vDotN * 1.32;
          const nextSpd = Math.hypot(reflVx, reflVz) * 0.72;
          this.speed = this.speed >= 0 ? Math.min(this.speed * 0.65, nextSpd) : -Math.min(Math.abs(this.speed) * 0.55, nextSpd);
          if (nextSpd > 1.2) {
            this.worldYaw = Math.atan2(reflVx, reflVz);
            let rel = this.worldYaw - nextSamp.heading;
            while (rel > Math.PI) rel -= Math.PI * 2;
            while (rel < -Math.PI) rel += Math.PI * 2;
            this.headingOffset = rel;
          }
        }
      }
    }

    // Outer separator limits (huge curved plaza at roundabouts + tunnels + open junctions + stations + detours)
    const inTunnel = this.tunnelRanges.some((tr) => this.s >= tr.startS && this.s <= tr.endS);
    const maxRight = inTunnel
      ? ROAD_HALF_WIDTH - 0.65
      : nearRb
        ? Math.max(ROAD_HALF_WIDTH - 0.65, rbOuterHalfWidth)
        : openRightJunction
          ? ROAD_HALF_WIDTH + 14.5
          : onDetour
            ? ROAD_HALF_WIDTH + 5.8
            : atFuelZone
              ? ROAD_HALF_WIDTH + 6.5
              : ROAD_HALF_WIDTH - 0.65;
    const maxLeft = inTunnel
      ? ROAD_HALF_WIDTH - 0.65
      : nearRb
        ? Math.max(ROAD_HALF_WIDTH - 0.65, rbOuterHalfWidth)
        : openLeftJunction
          ? ROAD_HALF_WIDTH + 14.5
          : ROAD_HALF_WIDTH - 0.65;

    // Realistic guardrail scrape & bounce (deflects worldYaw ONLY upon actual barrier contact!)
    if (this.lateral > maxRight) {
      this.lateral = maxRight;
      if (this.lateralVel > 3.2) {
        this.applyCollision(5, 0.38, 'احتكاك بالفاصل الحديدي الجانبي', true);
      }
      if (this.headingOffset < 0) {
        this.worldYaw = nextSamp.heading + 0.04;
        this.headingOffset = 0.04;
        this.yawVelocity = Math.max(0, this.yawVelocity);
      }
      this.speed *= 0.94;
    } else if (this.lateral < -maxLeft) {
      this.lateral = -maxLeft;
      if (this.lateralVel < -3.2) {
        this.applyCollision(5, 0.38, 'احتكاك بالفاصل الحديدي الجانبي', true);
      }
      if (this.headingOffset > 0) {
        this.worldYaw = nextSamp.heading - 0.04;
        this.headingOffset = -0.04;
        this.yawVelocity = Math.min(0, this.yawVelocity);
      }
      this.speed *= 0.94;
    }

    // Dynamic chassis weight transfer, visual drift slip angle & planted suspension!
    const targetSlip = isSliding ? -this.steerInput * 0.2 : 0;
    this.driftSlip = THREE.MathUtils.damp(this.driftSlip, targetSlip, 7.2, dt);
    const accelPitch =
      !this.engineStalled && throttle && this.manualGear !== 0 && !clutchDown && this.speed < surfaceMax * 0.96
        ? -0.028 * this.throttleDamped * torqueMult
        : brake && this.speed > 1
          ? 0.044
          : 0;
    this.pitchBody = THREE.MathUtils.damp(this.pitchBody, accelPitch, 7.5, dt);
    const rollTarget = THREE.MathUtils.clamp(-this.steerInput * 0.048 * speedTurnScale - latAccel * 0.0008, -0.085, 0.085);
    this.rollBody = THREE.MathUtils.damp(this.rollBody, rollTarget, 7.2, dt);
    this.wheelSpin += (this.speed / 0.35) * dt;

    this.bounceVel += -this.bounceY * 68 * dt;
    this.bounceVel *= Math.exp(-8.6 * dt);
    this.bounceY += this.bounceVel * dt;

    // Realistic 2-axis spring pendulum sway on the hanging windshield charm
    const targetSwayZ = THREE.MathUtils.clamp(-this.rollBody * 3.4 - this.steerInput * Math.min(1, Math.abs(this.speed) / 14) * 0.24, -0.45, 0.45);
    const targetSwayX = THREE.MathUtils.clamp(accelPitch * 3.8 + (this.turboActive ? 0.26 : 0) + Math.max(-0.2, Math.min(0.2, this.bounceVel * 0.08)), -0.38, 0.38);
    this.charmSwayZVel += (targetSwayZ - this.charmSwayZ) * 34 * dt;
    this.charmSwayZVel *= Math.exp(-3.4 * dt);
    this.charmSwayZ += this.charmSwayZVel * dt;
    this.charmSwayXVel += (targetSwayX - this.charmSwayX) * 34 * dt;
    this.charmSwayXVel *= Math.exp(-3.6 * dt);
    this.charmSwayX += this.charmSwayXVel * dt;
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 2.2);

    // Fuel / Battery drain (much gentler so a full tank lasts comfortably!)
    if (this.speed > 0.2 || throttle) {
      const burn =
        (0.024 + (Math.abs(this.speed) / maxSpeedMs) * 0.095 + throttle * 0.042 + (isSliding ? 0.035 : 0)) *
        this.activeStats.fuelBurnRate *
        dt;
      this.fuelLiters = Math.max(0, this.fuelLiters - burn);
    }

    if (this.fuelLiters <= 0 && Math.abs(this.speed) < 0.8) {
      this.phase = 'out_of_fuel';
      this.audio.playChime('warn');
      this.callbacks.onTripFailed('out_of_fuel', {
        distanceMeters: Math.round(this.s),
        cashPenalty: Math.min(this.cash, 35),
      });
      this.emitHud();
      return;
    }

    // Volumetric dual rear-tire plumes: mountain road dust, dirt detours, drift smoke & wet rain spray!
    this.dustTimer += dt;
    this.sprayTimer += dt;
    const absSpd = Math.abs(this.speed);
    const theme = this.routeGeo.route.theme;
    const isMountainDry =
      this.currentWeather !== 'rain' &&
      !this.inTunnel &&
      (theme === 'mountains' || theme === 'hills' || theme === 'valley');
    const rearFwdX = Math.sin(this.worldYaw);
    const rearFwdZ = Math.cos(this.worldYaw);
    const rearRightX = Math.cos(this.worldYaw);
    const rearRightZ = -Math.sin(this.worldYaw);
    const carWx = samp.x + samp.rightX * this.lateral;
    const carWz = samp.z + samp.rightZ * this.lateral;

    const kickDust = (this.offRoad || onDetour || isSliding || handbrake) && absSpd > 3.6;
    const kickMountainRoadDust = isMountainDry && absSpd > 16.5; // > ~60 km/h dry mountain highway wake

    if ((kickDust || kickMountainRoadDust) && this.dustTimer > (kickDust ? 0.04 : 0.085)) {
      this.dustTimer = 0;
      const dustColor = isSliding
        ? 0xe7ecf2
        : this.getDustColorForTheme();
      const baseOp = isSliding ? 0.44 : this.offRoad || onDetour ? 0.48 : 0.24;
      const startSc = isSliding ? 0.72 : this.offRoad || onDetour ? 0.92 : 0.68;
      const growSc = isSliding ? 2.4 : this.offRoad || onDetour ? 3.2 : 2.35;
      const backPush = -Math.sign(this.speed || 1) * Math.min(4.2, absSpd * 0.14);

      for (const side of [-0.78, 0.78]) {
        const wx = carWx - rearFwdX * 1.45 + rearRightX * side;
        const wz = carWz - rearFwdZ * 1.45 + rearRightZ * side;
        this.spawnDustPlume(
          wx,
          samp.y,
          wz,
          dustColor,
          rearFwdX * backPush + rearRightX * side * 0.45,
          this.offRoad || onDetour ? 1.15 : 0.65,
          rearFwdZ * backPush + rearRightZ * side * 0.45,
          startSc,
          growSc,
          baseOp,
          this.offRoad || onDetour ? 0.95 : 0.68,
        );
      }
    }

    // Wet rooster-tail road spray behind rear tires during rain!
    if (this.currentWeather === 'rain' && !this.inTunnel && absSpd > 7.5 && this.sprayTimer > 0.045) {
      this.sprayTimer = 0;
      const spdFrac = Math.min(1, absSpd / 32);
      const sprayCol = this.currentTimeOfDay === 'night' ? 0x9db4cc : 0xdbeafe;
      const backPush = -rearFwdX * (1.8 + spdFrac * 2.5);
      const backPushZ = -rearFwdZ * (1.8 + spdFrac * 2.5);
      for (const side of [-0.82, 0.82]) {
        const wx = carWx - rearFwdX * 1.55 + rearRightX * side;
        const wz = carWz - rearFwdZ * 1.55 + rearRightZ * side;
        this.spawnDustPlume(
          wx,
          samp.y + 0.05,
          wz,
          sprayCol,
          backPush + rearRightX * side * 0.85,
          1.25 + spdFrac * 1.0,
          backPushZ + rearRightZ * side * 0.85,
          0.62 + spdFrac * 0.35,
          2.2 + spdFrac * 1.3,
          0.22 + spdFrac * 0.22,
          0.42 + spdFrac * 0.22,
        );
      }
    }
    this.updateDust(dt);

    const braking = brake > 0 || handbrake;
    this.taxiRig.brakeLightMats.forEach((m) => {
      m.emissiveIntensity = braking ? 2.5 : this.headlightsOn ? 0.9 : 0.25;
    });

    // Current speed limit zone update & forgiving red-light check
    this.currentSpeedLimit = this.routeGeo.getSpeedLimitAt(this.s);
    this.speedWarnCooldown = Math.max(0, this.speedWarnCooldown - dt);
    this.speedFineCooldown = Math.max(0, this.speedFineCooldown - dt);

    const curSpeedKmh = Math.abs(this.speed) * 3.6;
    if (curSpeedKmh > this.currentSpeedLimit + 35 && this.speedWarnCooldown <= 0) {
      this.speedWarnCooldown = 14;
      if (this.policeNearby && this.speedFineCooldown <= 0) {
        this.speedFineCooldown = 40;
        this.cameraFlash = 0.7;
        this.audio.playShutter();
        const fine = 30;
        this.finesTotal += fine;
        const res = this.callbacks.onFineIssued(fine, 'تجاوز كبير للسرعة');
        this.showToast(
          res.addedToDebt > 0
            ? `تنبيه سرعة عالية (${fine} ₪) — أضيف دين ${res.addedToDebt} ₪`
            : `مخالفة سرعة عالية (-${fine} ₪) — خفف شوي!`,
          'warn',
          3.0,
        );
      } else {
        this.showToast(`انتبه! الحد المسموح هنا ${this.currentSpeedLimit} كم/س`, 'info', 2.4);
      }
    }

    // Forgiving traffic lights red-light check (first time warns gently)
    for (const tl of this.routeGeo.trafficLights) {
      if (!tl.checked && this.s > tl.s - 1.5 && this.s < tl.s + 6) {
        tl.checked = true;
        if (tl.color === 'red' && curSpeedKmh > 32) {
          if (!this.warnedRedLight) {
            this.warnedRedLight = true;
            this.showToast('تنبيه ودي: انتبه للإشارة الحمراء المرة القادمة (بدون مخالفة)', 'info', 3.0);
          } else {
            this.redLightViolations += 1;
            this.cameraFlash = 0.65;
            this.audio.playShutter();
            const fine = 25;
            this.finesTotal += fine;
            const res = this.callbacks.onFineIssued(fine, 'قطع إشارة حمراء');
            this.showToast(
              res.addedToDebt > 0
                ? `مخالفة إشارة حمراء مخففة (${fine} ₪) — سُجل ${res.addedToDebt} ₪ دين`
                : `مخالفة إشارة حمراء (-${fine} ₪)`,
              'warn',
              3.2,
            );
          }
        }
      }
    }

    this.updateCheckpoints(dt, onDetour);

    // Speed bumps: car already climbs physically over the smooth dome; trigger crisp suspension thump + feedback!
    for (const sb of this.routeGeo.speedBumps) {
      sb.hitCooldown = Math.max(0, sb.hitCooldown - dt);
      if (sb.hitCooldown <= 0 && Math.abs(this.s - sb.s) < 1.35 && Math.abs(this.lateral) < ROAD_HALF_WIDTH) {
        sb.hitCooldown = 2.2;
        const speedKmh = Math.abs(this.speed) * 3.6;
        if (speedKmh > 46) {
          this.bounceVel = Math.min(2.6, (speedKmh - 36) * 0.032);
          this.shakeIntensity = Math.min(0.36, speedKmh / 210);
          const pDrain = this.activeTrip ? PASSENGER_TYPES[this.activeTrip.passengerType].patienceDrainMult : 1;
          this.patience = Math.max(15, this.patience - (speedKmh > 78 ? 5 : 2) * pDrain);
          this.audio.playBump();
          this.showToast('مطب! خفف السرعة للحفاظ على راحة الركاب', 'warn', 1.8);
        } else {
          this.audio.playBump();
          // Smooth crossing rewards Turbo charge!
          this.turboCharge = Math.min(100, this.turboCharge + 10);
        }
      }
    }

    // Turbo exhaust flame & blue/orange trail bursts
    this.turboFlameTimer += dt;
    if (this.turboActive && this.turboFlameTimer > 0.035) {
      this.turboFlameTimer = 0;
      const fx = Math.sin(this.worldYaw);
      const fz = Math.cos(this.worldYaw);
      const rx = Math.cos(this.worldYaw);
      const rz = -Math.sin(this.worldYaw);
      const wx = samp.x + samp.rightX * this.lateral - fx * 2.05 + rx * 0.55;
      const wz = samp.z + samp.rightZ * this.lateral - fz * 2.05 + rz * 0.55;
      this.spawnSpark(wx, samp.y + 0.15, wz, Math.random() > 0.45 ? 0x38bdf8 : 0xfbbf24, 3.2, 0.24);
      this.spawnDustPlume(wx, samp.y + 0.2, wz, 0x7dd3fc, -fx * 6, 0.5, -fz * 6, 0.48, 1.5, 0.34, 0.32);
    }

    // Animate & collect glowing golden highway tokens / turbo pickups!
    for (const tk of this.roadTokens) {
      if (tk.collected) continue;
      tk.mesh.rotation.y += dt * 2.4;
      const bobY = Math.sin(this.worldTime * 3.2 + tk.phase) * 0.18;
      const ts = this.routeGeo.sampleAt(tk.s, _tSample);
      tk.mesh.position.y = ts.y + 1.32 + bobY;

      if (Math.abs(this.s - tk.s) < 2.9 && Math.abs(this.lateral - tk.lateral) < 2.15) {
        tk.collected = true;
        tk.mesh.visible = false;
        this.roadTokensCollected += 1;
        this.audio.playCoinPickup();
        const mult = Math.max(1, this.comboCount);
        for (let i = 0; i < 6; i++) {
          this.spawnSpark(
            tk.mesh.position.x,
            tk.mesh.position.y - 0.3,
            tk.mesh.position.z,
            tk.kind === 'turbo' ? 0x38bdf8 : 0xfbbf24,
            5.2,
            0.38,
          );
        }
        if (tk.kind === 'turbo') {
          this.turboCharge = Math.min(100, this.turboCharge + 40);
          this.triggerComboBanner('⚡ شحنة تيربو +40%!');
        } else {
          const reward = 18 * mult;
          this.cash += reward;
          this.callbacks.onCashCredit(reward, 'مكافأة الطريق');
          this.turboCharge = Math.min(100, this.turboCharge + 14);
          this.triggerComboBanner(`+${reward} ₪ مكافأة الطريق!`);
        }
      }
    }

    // Live dynamic flash challenges to keep every minute thrilling!
    this.updateLiveChallenges(dt, curSpeedKmh);

    // Fuel / EV charging station proximity (must pull toward right shoulder!)
    this.nearFuelStation = false;
    for (const fs of this.routeGeo.fuelStations) {
      if (Math.abs(this.s - fs.s) < 16 && this.lateral > 1.8) {
        this.nearFuelStation = true;
      }
    }

    // Animate waving passengers at origin terminal & roadside pickup stops
    this.animateWaitingPassengers(dt);

    // Subtle visual pulse on departure emerald pickup bay pad while waiting
    if (this.originPickupPad && this.passengerStage === 'waiting_origin') {
      const mat = this.originPickupPad.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.3 + Math.sin(this.worldTime * 4.2) * 0.14;
    }

    // Origin terminal pickup trigger (must drive up & stop beside waving passengers!)
    if (this.passengerStage === 'waiting_origin') {
      const distOrigin = this.originPickupS - this.s;
      if (Math.abs(distOrigin) < 11.5 && this.lateral > -0.6 && curSpeedKmh < 20) {
        this.startOriginBoarding();
        this.positionTaxiOnRoad();
        this.updateCamera(dt);
        return;
      }
      if (distOrigin < -14 && !this.warnedMissedOrigin) {
        this.warnedMissedOrigin = true;
        this.audio.playChime('warn');
        this.showToast('تجاوزت الركاب في المجمع! ارجع قليلاً للخلف لتحميلهم', 'warn', 3.6);
      }
    }

    // Roadside passenger pickup stops! Pull over & stop to trigger visible boarding animation!
    this.nearPickupStop = false;
    this.pickupWaitingCount = 0;
    const freeSeats = this.activeVehicle.seats - this.currentPassengers;
    if (this.passengerStage === 'carrying') {
      for (let i = 0; i < this.routeGeo.pickupStops.length; i++) {
        const ps = this.routeGeo.pickupStops[i];
        if (ps.picked) continue;
        if (Math.abs(this.s - ps.s) < 44 && freeSeats > 0) {
          this.nearPickupStop = true;
          this.pickupWaitingCount = Math.min(freeSeats, ps.waitingCount);
          if (Math.abs(this.s - ps.s) < 16 && curSpeedKmh < 34 && this.lateral > -0.25) {
            this.startRoadsideBoarding(i, freeSeats);
            this.positionTaxiOnRoad();
            this.updateCamera(dt);
            return;
          }
        }
      }
    }

    // Passenger drop-off bay check at destination city (triggers smooth exit walk onto platform!)
    const distToDrop = Math.abs(this.routeGeo.dropoffS - this.s);
    this.nearDropoffBay = this.passengerStage === 'carrying' && distToDrop < 18;
    if (this.passengerStage === 'carrying') {
      if (
        (this.s >= this.routeGeo.dropoffS - 11 && curSpeedKmh < 24) ||
        this.s >= this.routeGeo.dropoffS + 14
      ) {
        this.startDropoffAlighting();
        this.positionTaxiOnRoad();
        this.updateCamera(dt);
        return;
      }
    }

    this.updateTraffic(dt, false, horn);
    this.updatePolice(dt, false);

    if (this.passengerStage === 'carrying' && this.elapsedSeconds > this.routeGeo.length / 13) {
      const pDrain = this.activeTrip ? PASSENGER_TYPES[this.activeTrip.passengerType].patienceDrainMult : 1;
      this.patience = Math.max(10, this.patience - dt * 1.0 * pDrain);
    }

    this.positionTaxiOnRoad();
    this.updateCamera(dt);

    const speedKmh = Math.abs(this.speed) * 3.6;
    const gearInfo = this.computeGear(speedKmh);
    this.audio.updateEngine(
      !this.engineStalled,
      Math.min(1, speedKmh / this.activeStats.maxSpeedKmh),
      gearInfo.rpmPct,
      throttle,
      this.activeVehicle.isElectric,
      gearInfo.gear,
      this.activeVehicle.engineProfile,
    );

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.045) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private updateCheckpoints(dt: number, onDetour: boolean): void {
    if (!this.routeGeo || !this.taxiRig) return;
    const speedKmh = Math.abs(this.speed) * 3.6;

    for (const cp of this.routeGeo.checkpoints) {
      const dist = cp.s - this.s;

      // Occasional empty/open checkpoints: green sign, no wait, no soldiers, free passage!
      if (cp.isOpen) {
        if (dist < 62 && dist > -6 && !cp.warned) {
          cp.warned = true;
          this.showToast(`${cp.name} مفتوح وخالي اليوم — عبور حر!`, 'good', 2.6);
        }
        continue;
      }

      // Live cycling barrier gate so waiting civilian traffic actively gets checked & drives through!
      if (!cp.cleared) {
        const playerHoldingGate = dist <= 16 && dist >= -4 && !onDetour && speedKmh < 16;
        if (!playerHoldingGate) {
          cp.queueTimer += dt;
          const cycle = cp.queueTimer % 6.2;
          // 0..2.8s: gate closed inspecting car, 2.8..5.6s: gate lifted so front car drives through!
          cp.gateOpen = cycle >= 2.8 && cycle <= 5.6;
        }
      } else {
        cp.gateOpen = true;
      }

      if (cp.cleared) continue;

      if (dist < 68 && dist > 14 && !cp.warned) {
        cp.warned = true;
        this.showToast(
          cp.trafficJam
            ? `أزمة سير متحركة على ${cp.name} — انتظر دورك مع حركة السيارات أو خذ التحويلة يميناً`
            : `أمامك ${cp.name} وحركة السير شغالة — قف لدورك أو خذ التحويلة يميناً`,
          'warn',
          3.4,
        );
      }

      if (onDetour && Math.abs(dist) < 8) {
        cp.cleared = true;
        cp.gateOpen = true;
        cp.weaved = true;
        this.patience = Math.min(100, this.patience + 4);
        this.audio.playChime('clear');
        this.showToast('تجاوزت الحاجز عبر التحويلة الترابية!', 'good', 2.4);
        continue;
      }

      if (dist <= 16 && dist >= -4 && !onDetour) {
        if (speedKmh < 13) {
          cp.waitProgress = Math.min(1, cp.waitProgress + dt / 2.2);
          if (cp.waitProgress >= 1) {
            cp.cleared = true;
            cp.gateOpen = true;
            cp.waited = true;
            this.audio.playChime('clear');
            this.showToast(`تم فتح بوابة ${cp.name} — طريق السلامة!`, 'good', 2.5);
          }
        } else if (!cp.gateOpen && dist < 4 && dist > -3) {
          this.applyCollision(14, 0.72, `اخترقت ${cp.name} والبوابة مغلقة!`, true);
          this.speed *= 0.32;
          cp.cleared = true;
          cp.gateOpen = true;
          cp.weaved = true;
          const pDrain = this.activeTrip ? PASSENGER_TYPES[this.activeTrip.passengerType].patienceDrainMult : 1;
          this.patience = Math.max(10, this.patience - 14 * pDrain);
        }
      }

      const hw = this.taxiRig.halfWidth;
      const hl = this.taxiRig.halfLength;
      const barriers = [
        { lx: 3.6 * cp.laneSide, lz: -11, bw: 1.8, bl: 0.45 },
        { lx: -3.4 * cp.laneSide, lz: 10, bw: 1.8, bl: 0.45 },
      ];
      for (const b of barriers) {
        if (Math.abs(this.s - (cp.s + b.lz)) < hl + b.bl && Math.abs(this.lateral - b.lx) < hw + b.bw) {
          this.applyCollision(13, 0.72, 'اصطدام بمكعبات الحاجز الإسمنتية', true);
          this.speed *= -0.25;
          this.s += this.s < cp.s + b.lz ? -1.8 : 1.8;
          this.lateral += this.lateral < b.lx ? -0.9 : 0.9;
        }
      }
    }
  }

  private updateTraffic(dt: number, ambientOnly: boolean, hornPressed = false): void {
    if (!this.routeGeo || !this.taxiRig) return;
    const minSafeGap = 3.2;

    // Helper: compute curved circulating lateral offset around any roundabout island so traffic NEVER clips through!
    const getRoundaboutSafeLat = (s: number, baseLat: number, dir: 1 | -1, halfW: number): number => {
      for (const rb of this.routeGeo!.roundabouts) {
        const ds = s - rb.s;
        const influence = rb.radius + 11.5;
        if (Math.abs(ds) < influence) {
          const arcR = rb.radius + halfW + 2.4;
          const curve = Math.sqrt(Math.max(0, arcR * arcR - ds * ds));
          const safeAbs = Math.max(Math.abs(baseLat), curve);
          return dir === 1 ? safeAbs : -safeAbs;
        }
      }
      return baseLat;
    };

    for (let i = 0; i < this.traffic.length; i++) {
      const car = this.traffic[i];
      car.hitCooldown = Math.max(0, car.hitCooldown - dt);

      if (car.isQueueCar && car.checkpointId !== undefined) {
        const cp = this.routeGeo.checkpoints.find((c) => c.id === car.checkpointId);
        // Once a queued car passes through the lifted checkpoint barrier, it smoothly merges into live highway traffic!
        if (cp && (car.queuePassed || car.s > cp.s + 2.5)) {
          car.queuePassed = true;
          car.isQueueCar = false;
          car.baseSpeed = 12.2 + (i % 3) * 1.1;
        } else if (cp) {
          const gateIsOpenNow = cp.isOpen || cp.cleared || cp.gateOpen;
          const dGate = cp.s - car.s - car.halfLength;
          let targetSpd = gateIsOpenNow ? 10.6 : 0;

          // Keep safe gap behind the car immediately ahead in line
          let blockedAhead = false;
          for (let j = 0; j < this.traffic.length; j++) {
            if (i === j) continue;
            const other = this.traffic[j];
            if (other.direction !== car.direction || Math.abs(other.lateral - car.lateral) > 2.2) continue;
            const gap = (other.s - car.s) * car.direction - (car.halfLength + other.halfLength);
            if (gap > -1 && gap < 16) {
              if (gap < minSafeGap + 0.6) {
                blockedAhead = true;
                targetSpd = 0;
              } else {
                targetSpd = Math.min(targetSpd, Math.max(2.2, other.speed * Math.min(1, (gap - minSafeGap) / 8)));
              }
            }
          }

          // When gate is closed, advance smoothly right up to the boom arm and stop!
          if (!gateIsOpenNow && !blockedAhead && dGate > 3.6) {
            targetSpd = Math.min(4.8, (dGate - 3.2) * 0.9);
          }

          // Respect player car if player is in front inside the lane
          if (!ambientOnly && Math.abs(this.lateral - car.lateral) < 2.2) {
            const gapPlayer = this.s - car.s - (car.halfLength + this.taxiRig.halfLength);
            if (gapPlayer > -1 && gapPlayer < 16) {
              targetSpd = gapPlayer < 4.2 ? 0 : Math.min(targetSpd, Math.max(0, this.speed) * 0.9);
            }
          }

          car.speed = THREE.MathUtils.damp(car.speed, targetSpd, targetSpd < car.speed ? 4.4 : 2.6, dt);
          car.s += car.speed * dt;
          const desiredLat = hornPressed ? LANE_OFFSET + 1.05 : LANE_OFFSET - 0.1;
          car.targetLateral = getRoundaboutSafeLat(car.s, desiredLat, car.direction, car.halfWidth);
          car.lateral = THREE.MathUtils.damp(car.lateral, car.targetLateral, 2.8, dt);
          continue;
        }
      }

      // Smart car-following radar! Never drives through traffic ahead, checkpoints, red lights, roundabouts, or the player!
      let desiredSpeed = car.baseSpeed;

      // 1. Check same-lane vehicles ahead
      for (let j = 0; j < this.traffic.length; j++) {
        if (i === j) continue;
        const other = this.traffic[j];
        if (other.direction !== car.direction || Math.abs(other.lateral - car.lateral) > 2.25) continue;
        const gap = (other.s - car.s) * car.direction - (car.halfLength + other.halfLength);
        if (gap > -1.5 && gap < 28) {
          const safeSpd =
            gap <= minSafeGap
              ? 0
              : Math.min(desiredSpeed, Math.max(0, other.speed) * Math.min(1, (gap - minSafeGap) / 14));
          desiredSpeed = Math.min(desiredSpeed, safeSpd);
        }
      }

      // 2. Respect closed checkpoints ahead (forward lane) — move cleanly whenever the gate opens!
      if (car.direction === 1) {
        for (const cp of this.routeGeo.checkpoints) {
          if (cp.isOpen || cp.cleared || cp.gateOpen) continue;
          const dCp = cp.s - car.s - car.halfLength;
          if (dCp > 0 && dCp < 40) {
            desiredSpeed = Math.min(desiredSpeed, dCp < 6.5 ? 0 : Math.min(desiredSpeed, (dCp - 5.5) * 0.72));
          }
        }
        // 3. Respect red traffic lights ahead
        for (const tl of this.routeGeo.trafficLights) {
          if (tl.color !== 'red') continue;
          const dTl = tl.s - car.s - car.halfLength;
          if (dTl > 0 && dTl < 28) {
            desiredSpeed = Math.min(desiredSpeed, dTl < 6 ? 0 : (dTl - 5) * 0.7);
          }
        }
        // 4. Slow down naturally while curving around roundabouts
        if (this.routeGeo.isNearRoundabout(car.s)) {
          desiredSpeed = Math.min(desiredSpeed, 10.5);
        }
        // 5. Brake politely if player car is directly ahead in the same lane
        if (!ambientOnly && Math.abs(this.lateral - car.lateral) < 2.25) {
          const gapPlayer = this.s - car.s - (car.halfLength + this.taxiRig.halfLength);
          if (gapPlayer > -1 && gapPlayer < 26) {
            desiredSpeed = Math.min(
              desiredSpeed,
              gapPlayer < 4.5 ? 0 : Math.max(0, this.speed) * Math.min(1, (gapPlayer - 3.5) / 12),
            );
          }
        }
      } else if (this.routeGeo.isNearRoundabout(car.s)) {
        desiredSpeed = Math.min(desiredSpeed, 10.5);
      }

      // Smooth acceleration & crisp braking
      const response = desiredSpeed < car.speed ? 4.8 : 2.1;
      car.speed = THREE.MathUtils.damp(car.speed, desiredSpeed, response, dt);
      car.s += car.speed * car.direction * dt;

      // Safe wrap-around at route ends (clear of departure pickup bay!)
      if (car.direction === 1 && car.s > this.routeGeo.length + 45) car.s = 68;
      if (car.direction === -1 && car.s < 10) car.s = this.routeGeo.length - 10;

      let baseLat = car.direction === 1 ? LANE_OFFSET : -LANE_OFFSET;
      if (!ambientOnly && hornPressed && car.direction === 1) {
        const ahead = car.s - this.s;
        if (ahead > 4 && ahead < 38 && Math.abs(car.lateral - this.lateral) < 3.2) {
          baseLat = Math.min(ROAD_HALF_WIDTH - 1.35, LANE_OFFSET + 1.65);
        }
      }
      // Curve smoothly around every roundabout island!
      car.targetLateral = getRoundaboutSafeLat(car.s, baseLat, car.direction, car.halfWidth);
      car.lateral = THREE.MathUtils.damp(car.lateral, car.targetLateral, 4.2, dt);
    }

    // 3-pass iterative hard anti-penetration solver: zero car-to-car overlap under ANY speed or traffic jam!
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < this.traffic.length; i++) {
        const a = this.traffic[i];
        for (let j = i + 1; j < this.traffic.length; j++) {
          const b = this.traffic[j];
          const minLat = a.halfWidth + b.halfWidth + 0.35;
          if (Math.abs(a.lateral - b.lateral) >= minLat) continue;
          const minCenterDist = a.halfLength + b.halfLength + 2.4;
          const ds = b.s - a.s;
          if (Math.abs(ds) < minCenterDist) {
            const push = minCenterDist - Math.abs(ds);
            if (a.direction === b.direction) {
              const dir = a.direction;
              const signed = ds * dir;
              if (signed >= 0) {
                a.s -= push * dir;
                a.speed = Math.min(a.speed, b.speed);
              } else {
                b.s -= push * dir;
                b.speed = Math.min(b.speed, a.speed);
              }
            } else {
              // Opposite-lane edge brush: push apart laterally cleanly
              const lPush = (minLat - Math.abs(a.lateral - b.lateral)) * 0.52;
              if (a.lateral >= b.lateral) {
                a.lateral += lPush;
                b.lateral -= lPush;
              } else {
                a.lateral -= lPush;
                b.lateral += lPush;
              }
            }
          }
        }
      }
    }

    // Keep every traffic car strictly outside every roundabout central island (zero clipping!)
    for (const car of this.traffic) {
      for (const rb of this.routeGeo.roundabouts) {
        const ds = car.s - rb.s;
        const minR = rb.radius + car.halfWidth + 1.35;
        const dist = Math.hypot(ds, car.lateral);
        if (dist < minR) {
          if (dist > 0.01) {
            const push = minR - dist;
            car.s += (ds / dist) * push * 0.45;
            car.lateral = (car.lateral >= 0 ? 1 : -1) * Math.max(Math.abs(car.lateral), Math.sqrt(Math.max(0, minR * minR - ds * ds)));
          } else {
            car.lateral = (car.direction === 1 ? 1 : -1) * minR;
          }
        }
      }
    }

    // Sync visuals + smooth bump climbing + near-miss combos + solid elastic player-vs-traffic collision push-out!
    for (const car of this.traffic) {
      car.nearMissCooldown = Math.max(0, (car.nearMissCooldown ?? 0) - dt);
      const cs = this.routeGeo.sampleAt(car.s, _tSample);
      const cBump = this.getBumpSurfaceAt(car.s, car.lateral);
      car.mesh.position.set(cs.x + cs.rightX * car.lateral, cs.y + cBump.h, cs.z + cs.rightZ * car.lateral);
      const steerLead = THREE.MathUtils.clamp((car.targetLateral - car.lateral) * 0.14 * car.direction, -0.45, 0.45);
      car.mesh.rotation.order = 'YXZ';
      car.mesh.rotation.y = cs.heading + (car.direction === -1 ? Math.PI : 0) - steerLead;
      car.mesh.rotation.x = -cBump.pitch * car.direction;

      const isTransferring =
        this.passengerStage === 'boarding_origin' ||
        this.passengerStage === 'boarding_roadside' ||
        this.passengerStage === 'alighting_dropoff';
      if (!ambientOnly && !isTransferring) {
        const minS = this.taxiRig.halfLength + car.halfLength + 0.12;
        const minL = this.taxiRig.halfWidth + car.halfWidth + 0.08;
        const ds = this.s - car.s;
        const dl = this.lateral - car.lateral;
        if (Math.abs(ds) < minS && Math.abs(dl) < minL) {
          // Physically separate overlapping cars so the player NEVER passes through traffic!
          const penS = minS - Math.abs(ds);
          const penL = minL - Math.abs(dl);
          if (penS < penL * 1.45) {
            this.s += (ds >= 0 ? 1 : -1) * (penS + 0.25);
          } else {
            this.lateral += (dl >= 0 ? 1 : -1) * (penL + 0.22);
          }

          if (car.hitCooldown <= 0) {
            car.hitCooldown = 1.35;
            this.comboCount = 0;
            this.comboTimer = 0;
            const relSpeed = Math.abs(this.speed - car.speed * car.direction);
            const dmg = Math.min(28, 10 + relSpeed * 0.65);
            const atFault = this.lateral < 0 || Math.abs(this.speed) * 3.6 > 82;
            this.applyCollision(dmg, Math.min(1, relSpeed / 20), 'حادث مروري! استخدم الهاتف لطلب الشرطة/الإسعاف', atFault);
            this.speed = ds >= 0 ? Math.max(car.speed * car.direction * 0.52, this.speed * 0.25) : this.speed * -0.28;
            this.lateralVel += (dl < 0 ? -1 : 1) * Math.min(8.5, 4.8 + relSpeed * 0.22);
            this.bounceVel = Math.max(this.bounceVel, 1.4);
          }
        } else if (
          car.nearMissCooldown <= 0 &&
          car.hitCooldown <= 0 &&
          Math.abs(this.speed) * 3.6 > 48 &&
          Math.abs(ds) < minS + 1.8 &&
          Math.abs(dl) >= minL &&
          Math.abs(dl) < minL + 1.75
        ) {
          // Exciting close overtake / near-miss combo reward!
          car.nearMissCooldown = 4.0;
          this.comboCount = Math.min(5, this.comboCount + 1);
          this.comboTimer = 6.5;
          const bonus = 12 * this.comboCount;
          this.cash += bonus;
          this.callbacks.onCashCredit(bonus, 'تجاوز خطير');
          this.turboCharge = Math.min(100, this.turboCharge + 18);
          this.challengeOvertakeProgress += 1;
          this.audio.playNearMiss(this.comboCount);
          this.triggerComboBanner(
            this.comboCount > 1
              ? `🔥 تجاوز خطير ×${this.comboCount}! +${bonus} ₪`
              : `⚡ تجاوز قريب! +${bonus} ₪`,
          );
        }
      }
    }
  }

  private updatePolice(dt: number, ambientOnly: boolean): void {
    if (!this.routeGeo || !this.taxiRig) return;
    let close = false;
    let closestAhead: number | null = null;
    const flash = Math.sin(this.worldTime * 16) > 0;

    for (const p of this.police) {
      p.ticketCooldown = Math.max(0, p.ticketCooldown - dt);
      p.rig.redLight.emissiveIntensity = flash ? 3.2 : 0.2;
      p.rig.blueLight.emissiveIntensity = flash ? 0.2 : 3.2;
      p.rig.redHalo.opacity = flash ? 0.42 : 0.04;
      p.rig.blueHalo.opacity = flash ? 0.04 : 0.42;

      // Smart police spacing so patrols never clip through traffic cars in front of them
      let targetSpeed = p.speed;
      for (const car of this.traffic) {
        if (car.direction !== p.direction || Math.abs(car.lateral - p.lateral) > 2.2) continue;
        const gap = (car.s - p.s) * p.direction - (2.6 + car.halfLength);
        if (gap > -1 && gap < 22) {
          targetSpeed = Math.min(targetSpeed, gap < 3.5 ? 0 : Math.max(0, car.speed) * Math.min(1, (gap - 2.5) / 10));
        }
      }
      p.s += targetSpeed * p.direction * dt;
      if (p.direction === 1 && p.s > this.routeGeo.length + 30) p.s = 30;
      if (p.direction === -1 && p.s < 20) p.s = this.routeGeo.length - 20;

      // Curve police patrols cleanly around roundabout central islands
      let pTargetLat = p.direction === 1 ? LANE_OFFSET : -LANE_OFFSET;
      for (const rb of this.routeGeo.roundabouts) {
        const ds = p.s - rb.s;
        if (Math.abs(ds) < rb.radius + 11.5) {
          const arcR = rb.radius + 3.4;
          const curve = Math.sqrt(Math.max(0, arcR * arcR - ds * ds));
          pTargetLat = (p.direction === 1 ? 1 : -1) * Math.max(Math.abs(pTargetLat), curve);
        }
      }
      const pPrevLat = p.lateral;
      p.lateral = THREE.MathUtils.damp(p.lateral, pTargetLat, 4.4, dt);

      const ps = this.routeGeo.sampleAt(p.s, _tSample);
      const pBump = this.getBumpSurfaceAt(p.s, p.lateral);
      p.rig.group.position.set(ps.x + ps.rightX * p.lateral, ps.y + pBump.h, ps.z + ps.rightZ * p.lateral);
      const pSteerLead = THREE.MathUtils.clamp((p.lateral - pPrevLat) * 2.2 * p.direction, -0.45, 0.45);
      p.rig.group.rotation.order = 'YXZ';
      p.rig.group.rotation.y = ps.heading + (p.direction === -1 ? Math.PI : 0) - pSteerLead;
      p.rig.group.rotation.x = -pBump.pitch * p.direction;

      if (!ambientOnly) {
        // SOLID COLLISION WITH PATROL POLICE CRUISERS (no ghosting/penetrating through them!)
        p.hitCooldown = Math.max(0, p.hitCooldown - dt);
        const minS = this.taxiRig.halfLength + 2.38;
        const minL = this.taxiRig.halfWidth + 1.02;
        const ds = this.s - p.s;
        const dl = this.lateral - p.lateral;
        if (Math.abs(ds) < minS && Math.abs(dl) < minL) {
          const penS = minS - Math.abs(ds);
          const penL = minL - Math.abs(dl);
          if (penS < penL * 1.45) {
            this.s += (ds >= 0 ? 1 : -1) * (penS + 0.28);
          } else {
            this.lateral += (dl >= 0 ? 1 : -1) * (penL + 0.25);
          }
          if (p.hitCooldown <= 0) {
            p.hitCooldown = 1.4;
            const relSpeed = Math.abs(this.speed - targetSpeed * p.direction);
            const dmg = Math.min(24, 10 + relSpeed * 0.55);
            this.audio.playSiren();
            this.applyCollision(dmg, Math.min(1, relSpeed / 18), 'اصطدام بدورية الشرطة! انتبه للسيارات الرسمية', true);
            this.speed = ds >= 0 ? Math.max(targetSpeed * p.direction * 0.5, this.speed * 0.25) : this.speed * -0.28;
            this.lateralVel += (dl < 0 ? -1 : 1) * Math.min(8.5, 4.6 + relSpeed * 0.2);
            this.bounceVel = Math.max(this.bounceVel, 1.45);
          }
        }

        const ahead = p.s - this.s;
        if (ahead > -8 && ahead < 130) {
          const dAhead = Math.max(0, Math.round(ahead));
          if (closestAhead === null || dAhead < closestAhead) closestAhead = dAhead;
        }
        const dist = Math.abs(ahead);
        if (dist < 38) close = true;
        if (dist < 14 && p.ticketCooldown <= 0) {
          const healthPct = (this.health / this.activeStats.maxHealth) * 100;
          const isNight = TIME_PALETTES[this.currentTimeOfDay].isNight;
          if (healthPct < 30 && !this.finedDamagedCar) {
            p.ticketCooldown = 45;
            if (!this.warnedDamagedCar) {
              this.warnedDamagedCar = true;
              this.showToast('الشرطة تنبهك: سيارتك متضررة جداً، صلّحها قريباً (بدون مخالفة الآن)', 'info', 3.4);
            } else {
              this.finedDamagedCar = true;
              this.audio.playSiren();
              const fine = 25;
              this.finesTotal += fine;
              const res = this.callbacks.onFineIssued(fine, 'السيارة متضررة جداً');
              this.showToast(
                res.addedToDebt > 0
                  ? `مخالفة عطل السيارة لمرة واحدة فقط (${fine} ₪) — أضيف دين ${res.addedToDebt} ₪`
                  : `مخالفة عطل السيارة لمرة واحدة فقط (-${fine} ₪)`,
                'warn',
                3.6,
              );
            }
          } else if (isNight && !this.headlightsOn) {
            p.ticketCooldown = 45;
            if (!this.warnedLightsOff) {
              this.warnedLightsOff = true;
              this.showToast('الشرطة تنبهك: شغّل أضواء السيارة بالليل [L] (بدون مخالفة الآن)', 'info', 3.4);
            } else {
              this.audio.playSiren();
              const fine = 20;
              this.finesTotal += fine;
              const res = this.callbacks.onFineIssued(fine, 'أضواء مطفأة ليلاً');
              this.showToast(
                res.addedToDebt > 0
                  ? `مخالفة أضواء مخففة (${fine} ₪) — سُجل دين عليك`
                  : `مخالفة أضواء مخففة (-${fine} ₪)`,
                'warn',
                3.2,
              );
            }
          }
        }
      }
    }

    // SOLID COLLISION WITH PARKED/DISPATCHED AMBULANCES, POLICE & SERVICE TRUCKS!
    for (const sv of this.solidParkedVehicles) {
      sv.hitCooldown = Math.max(0, sv.hitCooldown - dt);
      if (sv.policeRig) {
        sv.policeRig.redLight.emissiveIntensity = flash ? 3.2 : 0.2;
        sv.policeRig.blueLight.emissiveIntensity = flash ? 0.2 : 3.2;
        sv.policeRig.redHalo.opacity = flash ? 0.44 : 0.04;
        sv.policeRig.blueHalo.opacity = flash ? 0.04 : 0.44;
      }
      if (!ambientOnly) {
        const minS = this.taxiRig.halfLength + sv.halfLength;
        const minL = this.taxiRig.halfWidth + sv.halfWidth;
        const ds = this.s - sv.s;
        const dl = this.lateral - sv.lateral;
        if (Math.abs(ds) < minS && Math.abs(dl) < minL) {
          const penS = minS - Math.abs(ds);
          const penL = minL - Math.abs(dl);
          if (penS < penL * 1.45) {
            this.s += (ds >= 0 ? 1 : -1) * (penS + 0.26);
          } else {
            this.lateral += (dl >= 0 ? 1 : -1) * (penL + 0.24);
          }
          if (sv.hitCooldown <= 0) {
            sv.hitCooldown = 1.3;
            const impactSpd = Math.abs(this.speed);
            const dmg = Math.min(20, 8 + impactSpd * 0.48);
            this.applyCollision(dmg, Math.min(1, impactSpd / 18), `اصطدام بـ ${sv.label}!`, true);
            this.speed *= -0.32;
            this.lateralVel += (dl < 0 ? -1 : 1) * Math.min(7.5, 4.0 + impactSpd * 0.2);
            this.bounceVel = Math.max(this.bounceVel, 1.25);
          }
        }
      }
    }

    this.policeNearby = close;
    this.policeAheadMeters = closestAhead;
  }

  private applyCollision(rawDamage: number, impactStrength: number, message: string, atFault: boolean): void {
    const dmg = rawDamage * this.activeStats.damageMult;
    this.health = Math.max(0, this.health - dmg);
    const pDrain = this.activeTrip ? PASSENGER_TYPES[this.activeTrip.passengerType].patienceDrainMult : 1;
    this.patience = Math.max(8, this.patience - rawDamage * 0.65 * pDrain);
    this.collisions += 1;
    this.comboCount = 0;
    this.comboTimer = 0;
    if (this.activeChallenge?.kind === 'smooth') {
      this.activeChallenge = null;
      this.challengeCooldown = 18;
    }
    this.shakeIntensity = Math.min(0.85, 0.35 + impactStrength * 0.55);
    this.crashFlash = Math.min(0.85, 0.4 + impactStrength * 0.45);
    this.bounceVel += 2.3;
    this.audio.playImpact(impactStrength);

    // Burst sparks & debris particles!
    if (this.taxiRig) {
      const p = this.taxiRig.root.position;
      for (let i = 0; i < 8; i++) {
        this.spawnSpark(p.x, p.y + 0.45, p.z, i % 2 === 0 ? 0xfbbf24 : 0xd1d5db, 6.2, 0.42);
      }
      const smokeCol = this.currentTimeOfDay === 'night' ? 0x6b7280 : 0xd1d5db;
      for (let i = 0; i < 4; i++) {
        this.spawnDustPlume(p.x, p.y + 0.35, p.z, smokeCol, 0, 1.4, 0, 0.8, 2.8, 0.5, 0.72);
      }
    }

    if (rawDamage >= 9) {
      this.activeAccident = {
        active: true,
        severity: rawDamage >= 16 ? 'major' : 'minor',
        playerAtFault: atFault,
        reportedPolice: false,
        calledAmbulance: false,
        description: message,
        compensation: Math.round(65 + Math.random() * 55),
        fineAmount: Math.round(20 + Math.random() * 20),
      };
    }

    this.showToast(message, 'warn', 2.8);

    if (this.health <= 0) {
      this.phase = 'wrecked';
      this.audio.playChime('warn');
      this.callbacks.onTripFailed('wrecked', {
        distanceMeters: Math.round(this.s),
        cashPenalty: Math.min(this.cash, 55),
      });
      this.emitHud();
    }
  }

  private buildVolumetricSunRays(): void {
    const shaftConfigs = [
      { ox: -14, oy: 19, oz: -22, w: 15, h: 46, yaw: 0.35 },
      { ox: 12, oy: 21, oz: -34, w: 18, h: 52, yaw: -0.25 },
      { ox: -4, oy: 22, oz: -52, w: 22, h: 56, yaw: 0.12 },
      { ox: 20, oy: 17, oz: -14, w: 12, h: 40, yaw: -0.42 },
    ];
    for (const cfg of shaftConfigs) {
      const geo = new THREE.PlaneGeometry(cfg.w, cfg.h);
      const mat = new THREE.MeshBasicMaterial({
        map: this.textures.sunRayTex,
        color: 0xffe6b0,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(cfg.ox, cfg.oy, cfg.oz);
      mesh.rotation.y = cfg.yaw;
      mesh.renderOrder = 5;
      mesh.frustumCulled = false;
      this.sunRayGroup.add(mesh);
      this.sunRayMats.push(mat);
    }
    this.sunRayGroup.visible = false;
  }

  private buildSunMoteSystem(): void {
    const moteCount = 150;
    const positions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 44;
      positions[i * 3 + 1] = 0.6 + Math.random() * 11;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 52;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.sunMotesMat = new THREE.PointsMaterial({
      map: this.dustMoteTex,
      color: 0xfff0c4,
      size: 0.48,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.sunMotesPoints = new THREE.Points(geo, this.sunMotesMat);
    this.sunMotesPoints.frustumCulled = false;
    this.scene.add(this.sunMotesPoints);
  }

  private updateSunAtmosphere(dt: number, cx: number, cy: number, cz: number): void {
    const tod = this.currentTimeOfDay;
    const p = TIME_PALETTES[tod];
    const clearWeight = this.currentWeather === 'clear' ? 1.0 : this.currentWeather === 'fog' ? 0.35 : 0.0;
    const tunnelWeight = this.inTunnel ? 0.0 : 1.0;
    const todRayBase = tod === 'sunset' ? 0.24 : tod === 'morning' ? 0.19 : tod === 'midday' ? 0.1 : 0.0;
    const targetRayOp = todRayBase * clearWeight * tunnelWeight;

    let anyRayVisible = false;
    for (let i = 0; i < this.sunRayMats.length; i++) {
      const m = this.sunRayMats[i];
      const shimmer = 0.78 + 0.22 * Math.sin(this.worldTime * 0.45 + i * 1.9);
      m.opacity = THREE.MathUtils.damp(m.opacity, targetRayOp * shimmer, 2.2, dt);
      if (m.opacity > 0.008) anyRayVisible = true;
    }
    this.sunRayGroup.visible = anyRayVisible;
    if (anyRayVisible) {
      this.sunRayGroup.position.set(cx, cy, cz);
      // Tilt light shafts diagonally away from the sun vector
      const sx = p.sunPos[0];
      const sy = Math.max(18, p.sunPos[1]);
      const tiltZ = THREE.MathUtils.clamp(-sx / sy, -0.78, 0.78);
      this.sunRayGroup.rotation.set(0.18, 0, tiltZ * 0.65);
    }

    if (this.sunMotesPoints && this.sunMotesMat) {
      const todMoteBase = tod === 'sunset' ? 0.56 : tod === 'morning' ? 0.48 : tod === 'midday' ? 0.26 : 0.0;
      const targetMote = todMoteBase * clearWeight * tunnelWeight;
      this.sunMotesMat.opacity = THREE.MathUtils.damp(this.sunMotesMat.opacity, targetMote, 2.4, dt);
      this.sunMotesPoints.visible = this.sunMotesMat.opacity > 0.012;
      if (this.sunMotesPoints.visible) {
        const attr = this.sunMotesPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        const driftX = 0.85;
        const driftZ = -this.speed * 0.12;
        for (let i = 0; i < arr.length; i += 3) {
          arr[i] += (driftX + Math.sin(this.worldTime * 0.7 + i) * 0.4) * dt;
          arr[i + 1] += Math.cos(this.worldTime * 0.85 + i * 0.6) * 0.28 * dt;
          arr[i + 2] += driftZ * dt;
          if (arr[i] > 22) arr[i] = -22;
          if (arr[i] < -22) arr[i] = 22;
          if (arr[i + 2] > 26) arr[i + 2] = -26;
          if (arr[i + 2] < -26) arr[i + 2] = 26;
          if (arr[i + 1] < 0.5) arr[i + 1] = 10.5;
          if (arr[i + 1] > 11.5) arr[i + 1] = 0.9;
        }
        attr.needsUpdate = true;
        this.sunMotesPoints.position.set(cx, cy, cz);
      }
    }
  }

  /**
   * One-shot scene optimizer run right after building static trip geometry:
   * - Disables shadow casting on tiny sub-parts (< 1.65m) to dramatically reduce shadow-pass lag.
   * - Freezes matrixAutoUpdate on static meshes while skipping animated rigs.
   * - Boosts reflection intensity on smooth glass / shiny architectural finishes.
   */
  private optimizeWorldPerformance(): void {
    const dynamicRoots = new Set<THREE.Object3D>();
    for (const c of this.checkpointRigs) dynamicRoots.add(c.group);
    for (const p of this.pickupRigs) dynamicRoots.add(p.group);
    for (const tl of this.trafficLightRigs) dynamicRoots.add(tl.group);
    for (const op of this.originPassengers) dynamicRoots.add(op.rig.root);
    for (const cp of this.cityPedestrians) dynamicRoots.add(cp.rig.root);
    for (const rt of this.roadTokens) dynamicRoots.add(rt.mesh);

    const visit = (obj: THREE.Object3D, insideDynamic: boolean) => {
      const isDyn = insideDynamic || dynamicRoots.has(obj);
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const isInstanced = (mesh as THREE.InstancedMesh).isInstancedMesh;
        if (!isInstanced && mesh.castShadow && mesh.geometry) {
          if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
          const bb = mesh.geometry.boundingBox;
          if (bb) {
            const sx = (bb.max.x - bb.min.x) * Math.abs(mesh.scale.x);
            const sy = (bb.max.y - bb.min.y) * Math.abs(mesh.scale.y);
            const sz = (bb.max.z - bb.min.z) * Math.abs(mesh.scale.z);
            if (Math.max(sx, sy, sz) < 1.65) {
              mesh.castShadow = false;
            }
          }
        }
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          if (m && (m as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
            const sm = m as THREE.MeshStandardMaterial;
            if (sm.roughness <= 0.22 && sm.envMapIntensity < 1.8 && sm.emissiveIntensity < 0.6) {
              sm.envMapIntensity = 1.9;
            }
          }
        }
      }
      if (!isDyn) {
        obj.updateMatrix();
        obj.matrixAutoUpdate = false;
      }
      const children = obj.children;
      for (let i = 0; i < children.length; i++) {
        visit(children[i], isDyn);
      }
    };

    const top = this.worldGroup.children;
    for (let i = 0; i < top.length; i++) {
      visit(top[i], false);
    }
  }

  private updateMountainDust(dt: number, cx: number, cy: number, cz: number): void {
    const theme = this.routeGeo?.route.theme ?? 'mountains';
    const isDry = this.currentWeather !== 'rain';
    const isNight = this.currentTimeOfDay === 'night';
    const themeWeight =
      theme === 'mountains' ? 1.0 : theme === 'valley' ? 1.15 : theme === 'hills' ? 0.78 : 0.42;
    const weatherMult = !isDry ? 0.0 : this.currentWeather === 'fog' ? 0.55 : 1.0;
    const tunnelMult = this.inTunnel ? 0.14 : 1.0;
    const targetMoteOpacity = (isNight ? 0.24 : 0.48) * themeWeight * weatherMult * tunnelMult;

    if (this.mountainDustPoints && this.mountainDustMat) {
      this.mountainDustMat.opacity = THREE.MathUtils.damp(
        this.mountainDustMat.opacity,
        targetMoteOpacity,
        2.5,
        dt,
      );
      this.mountainDustPoints.visible = this.mountainDustMat.opacity > 0.015;
      if (this.mountainDustPoints.visible) {
        const attr = this.mountainDustPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        const windX = 3.2 + Math.sin(this.worldTime * 0.35) * 1.4;
        const windZ = 1.4 - this.speed * 0.18;
        for (let i = 0; i < arr.length; i += 3) {
          arr[i] += windX * dt;
          arr[i + 1] += Math.sin(this.worldTime * 0.9 + i) * 0.38 * dt;
          arr[i + 2] += windZ * dt;
          if (arr[i] > 43) arr[i] = -43;
          if (arr[i] < -43) arr[i] = 43;
          if (arr[i + 2] > 48) arr[i + 2] = -48;
          if (arr[i + 2] < -48) arr[i + 2] = 48;
          if (arr[i + 1] < 0.2) arr[i + 1] = 8.5;
          if (arr[i + 1] > 9.8) arr[i + 1] = 0.6;
        }
        attr.needsUpdate = true;
        this.mountainDustPoints.position.set(cx, cy, cz);
      }
    }

    const targetHazeOpacity = (isNight ? 0.045 : 0.11) * themeWeight * weatherMult * tunnelMult;
    for (const h of this.dustHazeSprites) {
      const mat = h.sprite.material as THREE.SpriteMaterial;
      const goal = targetHazeOpacity * (0.65 + 0.35 * Math.sin(this.worldTime * 0.4 + h.phase));
      mat.opacity = THREE.MathUtils.damp(mat.opacity, goal, 1.8, dt);
      h.sprite.visible = mat.opacity > 0.008;
      if (!h.sprite.visible) continue;

      h.ox += h.driftSpeed * dt;
      if (h.ox > 38) h.ox = -38;
      if (h.ox < -38) h.ox = 38;
      h.oz -= this.speed * 0.16 * dt;
      if (h.oz > 48) h.oz = -48;
      if (h.oz < -48) h.oz = 48;

      h.sprite.position.set(cx + h.ox, cy + h.oy + Math.sin(this.worldTime * 0.55 + h.phase) * 0.45, cz + h.oz);
    }
  }

  private updateDust(dt: number): void {
    for (const p of this.dustPool) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.sprite.visible = false;
        continue;
      }
      // Subtle drag slows clouds gently as they billow upward
      const drag = Math.exp(-1.9 * dt);
      p.vx *= drag;
      p.vz *= drag;
      p.sprite.position.x += p.vx * dt;
      p.sprite.position.y += p.vy * dt;
      p.sprite.position.z += p.vz * dt;
      const frac = 1 - p.life / p.maxLife;
      const easeOut = 1 - (1 - frac) * (1 - frac);
      p.sprite.scale.setScalar(p.startScale + easeOut * p.growScale);
      const mat = p.sprite.material as THREE.SpriteMaterial;
      mat.rotation += p.rotSpeed * dt;
      mat.opacity = p.baseOpacity * (1 - frac) * (1 - frac * 0.4);
    }

    for (const sp of this.sparkPool) {
      if (sp.life <= 0) continue;
      sp.life -= dt;
      if (sp.life <= 0) {
        sp.mesh.visible = false;
        continue;
      }
      sp.vy -= 14.5 * dt;
      sp.mesh.position.x += sp.vx * dt;
      sp.mesh.position.y += sp.vy * dt;
      sp.mesh.position.z += sp.vz * dt;
      const frac = 1 - sp.life / sp.maxLife;
      (sp.mesh.material as THREE.MeshBasicMaterial).opacity = 0.95 * (1 - frac);
    }
  }

  private updateCamera(dt: number): void {
    if (!this.routeGeo || !this.taxiRig) return;
    const samp = this.routeGeo.sampleAt(this.s, _sample);
    const tx = samp.x + samp.rightX * this.lateral;
    const ty = samp.y;
    const tz = samp.z + samp.rightZ * this.lateral;

    // Follow the car's TRUE world heading so road bends & manual turns feel completely authentic!
    const camYaw = this.worldYaw + this.driftSlip * 0.35;
    const fwdX = Math.sin(camYaw);
    const fwdZ = Math.cos(camYaw);

    if (this.phase === 'title') {
      const dist = 8.8;
      _tmpCamPos.set(tx + Math.sin(this.titleOrbitAngle) * dist, ty + 3.3, tz + Math.cos(this.titleOrbitAngle) * dist);
      // Keep title orbit camera on open road / left side away from departure station walls
      const titleLat = (_tmpCamPos.x - samp.x) * samp.rightX + (_tmpCamPos.z - samp.z) * samp.rightZ;
      const clampedTitleLat = THREE.MathUtils.clamp(titleLat, -ROAD_HALF_WIDTH - 0.6, 3.6);
      if (clampedTitleLat !== titleLat) {
        const dLat = clampedTitleLat - titleLat;
        _tmpCamPos.x += samp.rightX * dLat;
        _tmpCamPos.z += samp.rightZ * dLat;
        _tmpCamPos.y += 0.55;
      }
      _tmpLookAt.set(tx, ty + 1.25, tz + 1.2);
      if (!this.camInitialized) {
        this.camPos.copy(_tmpCamPos);
        this.camLook.copy(_tmpLookAt);
        this.camInitialized = true;
      } else {
        this.camPos.lerp(_tmpCamPos, 1 - Math.exp(-3 * dt));
        this.camLook.lerp(_tmpLookAt, 1 - Math.exp(-4 * dt));
      }
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 50, 3, dt);
      this.camera.updateProjectionMatrix();
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      const sunOff = TIME_PALETTES[this.currentTimeOfDay].sunPos;
      this.sunLight.position.set(tx + sunOff[0], ty + sunOff[1], tz + sunOff[2]);
      this.sunLight.target.position.set(tx, ty, tz);
      return;
    }

    const speedRatio = Math.min(1, Math.abs(this.speed) / Math.max(1, this.activeStats.maxSpeedKmh / 3.6));
    let targetFov = 58 + speedRatio * 12;

    const inTunnelCam = this.tunnelRanges.some((tr) => this.s >= tr.startS - 6 && this.s <= tr.endS + 6);
    if (this.cameraMode === 'interior') {
      // Exact driver seat inside cockpit looking over steering wheel & dashboard
      const rx = -fwdZ;
      const rz = fwdX;
      _tmpCamPos.set(tx - rx * 0.36 + fwdX * 0.14, ty + 1.56 + Math.max(0, this.bounceY) * 0.6, tz - rz * 0.36 + fwdZ * 0.14);
      _tmpLookAt.set(tx + fwdX * 26 - rx * 0.3, ty + 1.45 + Math.sin(samp.pitch) * 6, tz + fwdZ * 26 - rz * 0.3);
      targetFov = 68 + speedRatio * 7;
    } else if (this.cameraMode === 'hood') {
      _tmpCamPos.set(tx + fwdX * 1.15, ty + 1.85, tz + fwdZ * 1.15);
      _tmpLookAt.set(tx + fwdX * 26, ty + 1.55 + Math.sin(samp.pitch) * 6, tz + fwdZ * 26);
      targetFov = 64 + speedRatio * 10;
    } else if (this.cameraMode === 'far') {
      _tmpCamPos.set(tx - fwdX * 14.0, ty + (inTunnelCam ? 5.9 : 7.6), tz - fwdZ * 14.0);
      _tmpLookAt.set(tx + fwdX * 12, ty + 1.6, tz + fwdZ * 12);
    } else {
      _tmpCamPos.set(tx - fwdX * (8.4 + speedRatio * 1.3), ty + (inTunnelCam ? 3.85 : 4.15), tz - fwdZ * (8.4 + speedRatio * 1.3));
      _tmpLookAt.set(tx + fwdX * 12, ty + 1.55, tz + fwdZ * 12);
    }

    const isTransferring =
      this.passengerStage === 'boarding_origin' ||
      this.passengerStage === 'boarding_roadside' ||
      this.passengerStage === 'alighting_dropoff';
    this.transferCamBlend = THREE.MathUtils.damp(this.transferCamBlend, isTransferring ? 1 : 0, 3.6, dt);

    // Smoothly frame the right-side door & platform whenever passengers board or exit!
    if (this.transferCamBlend > 0.01) {
      const rx = -fwdZ;
      const rz = fwdX;
      const doorCamX = tx + rx * 6.4 - fwdX * 5.2;
      const doorCamY = ty + 2.85;
      const doorCamZ = tz + rz * 6.4 - fwdZ * 5.2;
      const doorLookX = tx + rx * 1.9 + fwdX * 0.2;
      const doorLookY = ty + 1.15;
      const doorLookZ = tz + rz * 1.9 + fwdZ * 0.2;
      _tmpCamPos.lerp(_tmpVec.set(doorCamX, doorCamY, doorCamZ), this.transferCamBlend);
      const tLookX = THREE.MathUtils.lerp(_tmpLookAt.x, doorLookX, this.transferCamBlend);
      const tLookY = THREE.MathUtils.lerp(_tmpLookAt.y, doorLookY, this.transferCamBlend);
      const tLookZ = THREE.MathUtils.lerp(_tmpLookAt.z, doorLookZ, this.transferCamBlend);
      _tmpLookAt.set(tLookX, tLookY, tLookZ);
      targetFov = THREE.MathUtils.lerp(targetFov, 54, this.transferCamBlend);
      // Reveal exterior taxi body while boarding/exiting if player was in interior camera
      if (this.cameraMode === 'interior') {
        const showExt = this.transferCamBlend > 0.18;
        this.taxiRig.body.visible = showExt;
        this.taxiRig.cockpitGroup.visible = !showExt;
      }
    } else if (this.cameraMode === 'interior') {
      this.taxiRig.body.visible = false;
      this.taxiRig.cockpitGroup.visible = true;
    }

    // Prevent exterior / chase / far / boarding cameras from ever clipping inside roadside houses or walls!
    if ((this.cameraMode !== 'interior' && this.cameraMode !== 'hood') || this.transferCamBlend > 0.18) {
      const cdx = _tmpCamPos.x - samp.x;
      const cdz = _tmpCamPos.z - samp.z;
      const fwdRoadX = Math.sin(samp.heading);
      const fwdRoadZ = Math.cos(samp.heading);
      const estCamS = Math.max(0, Math.min(this.routeGeo.length, this.s + cdx * fwdRoadX + cdz * fwdRoadZ));
      const cSamp = this.routeGeo.sampleAt(estCamS, _tSample);
      const rawCamLat = (_tmpCamPos.x - cSamp.x) * cSamp.rightX + (_tmpCamPos.z - cSamp.z) * cSamp.rightZ;
      const maxCamLat = this.cameraMode === 'far' ? ROAD_HALF_WIDTH + 1.2 : ROAD_HALF_WIDTH + 2.2;
      if (Math.abs(rawCamLat) > maxCamLat) {
        const clampedLat = THREE.MathUtils.clamp(rawCamLat, -maxCamLat, maxCamLat);
        const deltaLat = clampedLat - rawCamLat;
        _tmpCamPos.x += cSamp.rightX * deltaLat;
        _tmpCamPos.z += cSamp.rightZ * deltaLat;
        if (!inTunnelCam) {
          _tmpCamPos.y += Math.min(2.2, Math.abs(deltaLat) * 0.28);
        }
      }
      const minCamY = cSamp.y + 1.85;
      if (_tmpCamPos.y < minCamY) _tmpCamPos.y = minCamY;
    }

    const dampK =
      this.transferCamBlend > 0.05
        ? 4.6
        : this.cameraMode === 'interior' || this.cameraMode === 'hood'
          ? 28
          : 8;
    if (!this.camInitialized || (this.cameraMode === 'interior' && this.transferCamBlend <= 0.01)) {
      this.camPos.copy(_tmpCamPos);
      this.camLook.copy(_tmpLookAt);
      this.camInitialized = true;
    } else {
      this.camPos.x = THREE.MathUtils.damp(this.camPos.x, _tmpCamPos.x, dampK, dt);
      this.camPos.y = THREE.MathUtils.damp(this.camPos.y, _tmpCamPos.y, dampK, dt);
      this.camPos.z = THREE.MathUtils.damp(this.camPos.z, _tmpCamPos.z, dampK, dt);
      this.camLook.x = THREE.MathUtils.damp(this.camLook.x, _tmpLookAt.x, 10, dt);
      this.camLook.y = THREE.MathUtils.damp(this.camLook.y, _tmpLookAt.y, 10, dt);
      this.camLook.z = THREE.MathUtils.damp(this.camLook.z, _tmpLookAt.z, 10, dt);
    }

    const sx = (Math.random() - 0.5) * this.shakeIntensity;
    const sy = (Math.random() - 0.5) * this.shakeIntensity;
    const floorY = this.cameraMode === 'interior' ? ty + 1.48 : ty + 1.45;
    _tmpVec.set(this.camPos.x + sx, Math.max(floorY, this.camPos.y + sy), this.camPos.z);
    this.camera.position.copy(_tmpVec);
    this.camera.lookAt(this.camLook);

    const turboFovBoost = this.turboActive ? 9.5 : 0;
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov + turboFovBoost, 4.8, dt);
    this.camera.updateProjectionMatrix();

    const sunOff = TIME_PALETTES[this.currentTimeOfDay].sunPos;
    this.sunLight.position.set(tx + sunOff[0], ty + sunOff[1], tz + sunOff[2]);
    this.sunLight.target.position.set(tx, ty, tz);
  }

  private completeTrip(): void {
    if (!this.activeTrip || !this.activeVehicle || !this.routeGeo) return;
    this.phase = 'summary';
    this.audio.setHorn(false);
    this.audio.setScreech(0);
    this.syncRadioAudio(false);
    this.audio.playChime('arrive');

    const route = this.activeTrip.route;
    const baseFare = this.activeTrip.fareOverride ?? Math.round(route.baseFare * this.activeVehicle.fareMultiplier);
    const comfortTip = Math.round((this.patience / 100) * baseFare * 0.4);
    const parTime = route.lengthMeters / 22;
    const speedBonus = this.elapsedSeconds <= parTime ? Math.round(baseFare * 0.22) : 0;
    const driftBonus = Math.min(90, Math.round(this.driftScore / 8));

    let missionAchieved = false;
    const b = this.activeTrip.bonus;
    if (b.kind === 'smooth') missionAchieved = this.collisions === 0 && this.redLightViolations === 0;
    else if (b.kind === 'fast') missionAchieved = this.elapsedSeconds <= parTime;
    else if (b.kind === 'night') missionAchieved = this.collisions <= 1;
    else if (b.kind === 'full_car') missionAchieved = this.patience >= 75;

    const missionBonusPaid = missionAchieved ? b.reward : 0;

    // Evaluate unique passenger type special bonus!
    const pType = this.activeTrip.passengerType;
    let specialBonusAchieved = false;
    if (pType === 'tourist') specialBonusAchieved = this.collisions === 0;
    else if (pType === 'student') specialBonusAchieved = this.elapsedSeconds <= parTime * 1.15;
    else if (pType === 'business') specialBonusAchieved = this.collisions === 0 && this.redLightViolations === 0 && this.elapsedSeconds <= parTime * 1.08;
    else if (pType === 'family') specialBonusAchieved = this.patience >= 80;
    else if (pType === 'medical') specialBonusAchieved = this.redLightViolations === 0 && this.elapsedSeconds <= parTime * 1.12;
    const specialBonusPaid = specialBonusAchieved ? this.activeTrip.specialBonusReward : 0;

    // 5-Star Rating calculation
    let stars = 5.0;
    stars -= this.collisions * 0.65;
    stars -= this.redLightViolations * 0.85;
    if (this.patience < 70) stars -= 0.5;
    stars = Math.max(1.5, Math.min(5.0, Math.round(stars * 2) / 2));
    const ratingCashBonus = stars >= 4.5 ? Math.round(baseFare * 0.25) : 0;

    const totalEarned =
      baseFare +
      comfortTip +
      speedBonus +
      missionBonusPaid +
      specialBonusPaid +
      driftBonus +
      ratingCashBonus +
      this.pickupBonus;

    // Automatically deduct police debt first, then vehicle loan installments!
    const debtPaid = Math.min(this.debt, totalEarned);
    const afterDebt = totalEarned - debtPaid;
    const loanSettlement = this.callbacks.onComputeLoanPayments(afterDebt);
    const netCashAdded = Math.max(0, afterDebt - loanSettlement.totalPaid);

    const nextCandidates = getRoutesFrom(route.to);
    const summary: TripSummary = {
      route,
      passengerType: pType,
      passengerName: this.activeTrip.passengerName,
      passengers: this.deliveredPassengersCount || this.currentPassengers,
      pickupsCount: this.pickupsCount,
      pickupBonus: this.pickupBonus,
      durationSec: Math.round(this.elapsedSeconds),
      collisions: this.collisions,
      redLightViolations: this.redLightViolations,
      checkpointsWaited: this.routeGeo.checkpoints.filter((c) => c.waited).length,
      checkpointsWeaved: this.routeGeo.checkpoints.filter((c) => c.weaved).length,
      driftBonus,
      baseFare,
      comfortTip,
      speedBonus,
      missionBonusPaid,
      missionBonusTitle: b.title,
      missionAchieved,
      specialBonusTitle: this.activeTrip.specialBonusTitle,
      specialBonusPaid,
      specialBonusAchieved,
      ratingStars: stars,
      ratingCashBonus,
      debtPaid,
      loanPaymentsTotal: loanSettlement.totalPaid,
      loanPayments: loanSettlement.records,
      finesDeducted: this.finesTotal,
      fuelSpentLiters: Math.max(1, Math.round((this.fuelStartLiters - this.fuelLiters) * 10) / 10),
      damageTakenPct: Math.max(0, Math.round(((this.healthStart - this.health) / this.activeStats.maxHealth) * 100)),
      totalEarned,
      netCashAdded,
      nextSuggestedCity: nextCandidates[0]?.to ?? 'nablus',
    };

    this.debt -= debtPaid;
    this.cash += netCashAdded;
    this.callbacks.onTripComplete(summary);
    this.emitHud();
  }

  private buildPassengerAppearance(
    pType: PassengerType,
    idx: number,
  ): {
    shirtColor: number;
    headStyle: 'kuffiyeh' | 'hijab' | 'hair_dark' | 'hair_brown' | 'cap';
    hasBag: boolean;
  } {
    const map: Record<
      PassengerType,
      { shirts: number[]; heads: ('kuffiyeh' | 'hijab' | 'hair_dark' | 'hair_brown' | 'cap')[]; bag: boolean }
    > = {
      family: { shirts: [0x15803d, 0x9a3412, 0x7e22ce, 0x0f766e], heads: ['hijab', 'hair_dark', 'cap', 'hair_brown'], bag: true },
      tourist: { shirts: [0x0284c7, 0xea580c, 0xd97706, 0x0891b2], heads: ['cap', 'hair_brown', 'hair_dark', 'hijab'], bag: true },
      student: { shirts: [0x2563eb, 0x4f46e5, 0x059669, 0xdc2626], heads: ['hair_dark', 'hijab', 'cap', 'hair_brown'], bag: false },
      business: { shirts: [0x1e293b, 0x334155, 0x1e3a8a, 0x27272a], heads: ['hair_dark', 'hair_brown', 'kuffiyeh', 'hair_dark'], bag: true },
      medical: { shirts: [0xf8fafc, 0x0d9488, 0x0284c7, 0xe2e8f0], heads: ['hijab', 'hair_dark', 'kuffiyeh', 'hair_brown'], bag: false },
    };
    const spec = map[pType] ?? map.family;
    return {
      shirtColor: spec.shirts[idx % spec.shirts.length],
      headStyle: spec.heads[idx % spec.heads.length],
      hasBag: spec.bag && idx === 0,
    };
  }

  private getCarDoorPoint(doorZ: number, sideOffsetFromCenter: number): { x: number; y: number; z: number } {
    const wx = this.taxiRig ? this.taxiRig.root.position.x : 0;
    const wy = this.taxiRig ? this.taxiRig.root.position.y : 0;
    const wz = this.taxiRig ? this.taxiRig.root.position.z : 0;
    const fwdX = Math.sin(this.worldYaw);
    const fwdZ = Math.cos(this.worldYaw);
    const rightX = -fwdZ;
    const rightZ = fwdX;
    return {
      x: wx + rightX * sideOffsetFromCenter + fwdX * doorZ,
      y: wy,
      z: wz + rightZ * sideOffsetFromCenter + fwdZ * doorZ,
    };
  }

  private animateWaitingPassengers(dt: number): void {
    if (this.passengerStage === 'waiting_origin') {
      for (let i = 0; i < this.originPassengers.length; i++) {
        const a = this.originPassengers[i];
        a.walkPhase += dt * 3.4;
        updatePassengerPose(a.rig, 'idle_wave', a.walkPhase);
      }
    }
    if (!this.routeGeo) return;
    for (let i = 0; i < this.routeGeo.pickupStops.length; i++) {
      const ps = this.routeGeo.pickupStops[i];
      if (ps.picked) continue;
      const rig = this.pickupRigs[i];
      if (!rig || !rig.passengersGroup.visible) continue;
      for (let j = 0; j < rig.passengerRigs.length; j++) {
        updatePassengerPose(rig.passengerRigs[j], 'idle_wave', this.worldTime * 3.5 + i * 1.1 + j * 1.3);
      }
      if (rig.beacon) {
        rig.beacon.visible = true;
        rig.beacon.position.y = 5.2 + Math.sin(this.worldTime * 3.0 + i) * 0.45;
        rig.beacon.rotation.y += dt * 1.8;
      }
      const gMat = rig.glowPad.material as THREE.MeshBasicMaterial;
      gMat.opacity = 0.34 + Math.sin(this.worldTime * 3.2 + i) * 0.14;
    }
    // Gently stroll city sidewalk pedestrians back & forth for vibrant street life!
    for (let i = 0; i < this.cityPedestrians.length; i++) {
      const p = this.cityPedestrians[i];
      p.s += p.dir * p.speed * dt;
      if (p.s >= p.maxS) {
        p.s = p.maxS;
        p.dir = -1;
      } else if (p.s <= p.minS) {
        p.s = p.minS;
        p.dir = 1;
      }
      const samp = this.routeGeo.sampleAt(p.s, _tSample);
      p.rig.root.position.set(samp.x + samp.rightX * p.off, samp.y + 0.21, samp.z + samp.rightZ * p.off);
      p.rig.root.rotation.y = samp.heading + (p.dir === 1 ? 0 : Math.PI);
      p.phase += dt * 7.2;
      updatePassengerPose(p.rig, 'walk', p.phase);
    }
  }

  private startOriginBoarding(): void {
    this.passengerStage = 'boarding_origin';
    this.transferActors = this.originPassengers;
    this.transferElapsed = 0;
    this.transferDoorClosed = false;
    const maxEnd = this.transferActors.reduce((m, a) => Math.max(m, a.delay + a.walkDur + a.doorDur), 1.8);
    this.transferDuration = maxEnd + 0.35;
    this.audio.playDoorSound('open');
    this.showToast('الركاب يصعدون إلى السيارة...', 'good', 2.4);
    this.emitHud();
  }

  private startRoadsideBoarding(stopIdx: number, freeSeats: number): void {
    if (!this.routeGeo || !this.taxiRig) return;
    const ps = this.routeGeo.pickupStops[stopIdx];
    const rig = this.pickupRigs[stopIdx];
    if (!rig) return;

    ps.picked = true;
    const toLoad = Math.min(freeSeats, ps.waitingCount, rig.passengerRigs.length);
    this.transferSourceStopIdx = stopIdx;
    this.transferRoadsideBonus = toLoad * ps.bonusPerPax;
    rig.glowPad.visible = false;
    if (rig.beacon) rig.beacon.visible = false;

    const actors: TransferActor[] = [];
    for (let i = 0; i < toLoad; i++) {
      const pRig = rig.passengerRigs[i];
      // Detach smoothly from stop group into worldGroup while preserving exact world position & yaw!
      const wp = new THREE.Vector3();
      pRig.root.getWorldPosition(wp);
      const q = new THREE.Quaternion();
      pRig.root.getWorldQuaternion(q);
      this.worldGroup.add(pRig.root);
      pRig.root.position.copy(wp);
      pRig.root.quaternion.copy(q);

      actors.push({
        rig: pRig,
        startX: wp.x,
        startY: wp.y,
        startZ: wp.z,
        targetX: wp.x,
        targetY: wp.y,
        targetZ: wp.z,
        delay: i * 0.52,
        walkDur: 1.25,
        doorDur: 0.5,
        doorZ: i % 2 === 0 ? -0.35 : 0.28,
        mode: 'enter',
        done: false,
        counted: false,
        walkPhase: i * 0.8,
        shirtColor: 0x0f766e,
        headStyle: 'hair_dark',
        hasBag: false,
      });
    }

    this.passengerStage = 'boarding_roadside';
    this.transferActors = actors;
    this.transferElapsed = 0;
    this.transferDoorClosed = false;
    const maxEnd = actors.reduce((m, a) => Math.max(m, a.delay + a.walkDur + a.doorDur), 1.6);
    this.transferDuration = maxEnd + 0.3;
    this.audio.playDoorSound('open');
    this.showToast(`صعود +${toLoad} راكب من ${ps.name}...`, 'good', 2.2);
    this.emitHud();
  }

  private startDropoffAlighting(): void {
    if (!this.routeGeo || !this.taxiRig || !this.activeTrip) return;
    this.passengerStage = 'alighting_dropoff';
    this.transferActors = [];
    this.transferElapsed = 0;
    this.transferDoorClosed = false;
    this.deliveredPassengersCount = this.currentPassengers;

    const exitCount = Math.min(4, Math.max(1, this.currentPassengers));
    const dropSamp = this.routeGeo.sampleAt(this.routeGeo.dropoffS, _tSample);

    for (let i = 0; i < exitCount; i++) {
      const saved = this.lastPaxPalette[i] ?? this.buildPassengerAppearance(this.activeTrip.passengerType, i);
      const rig = buildAnimatedPassenger({
        shirtColor: saved.shirtColor,
        headStyle: saved.headStyle,
        hasBag: saved.hasBag,
        scale: 0.96 + (i % 2) * 0.05,
      });
      const doorZ = i % 2 === 0 ? -0.35 : 0.28;
      const startDoor = this.getCarDoorPoint(doorZ, this.taxiRig.halfWidth - 0.12);
      const targetS = this.routeGeo.dropoffS - ((exitCount - 1) * 0.72) + i * 1.44;
      const tSamp = this.routeGeo.sampleAt(targetS, _sample);
      const targetOff = 14.15;
      const tx = tSamp.x + tSamp.rightX * targetOff;
      const tz = tSamp.z + tSamp.rightZ * targetOff;
      const ty = Math.max(dropSamp.y, tSamp.y) + 0.36;

      rig.root.position.set(startDoor.x, startDoor.y, startDoor.z);
      rig.root.scale.setScalar(0.54 * rig.baseScale);
      rig.root.visible = false;
      this.worldGroup.add(rig.root);

      this.transferActors.push({
        rig,
        startX: startDoor.x,
        startY: startDoor.y,
        startZ: startDoor.z,
        targetX: tx,
        targetY: ty,
        targetZ: tz,
        delay: i * 0.52,
        walkDur: 1.45,
        doorDur: 0.52,
        doorZ,
        mode: 'exit',
        done: false,
        counted: false,
        walkPhase: i * 0.7,
        shirtColor: saved.shirtColor,
        headStyle: saved.headStyle,
        hasBag: saved.hasBag,
      });
    }

    const maxEnd = this.transferActors.reduce((m, a) => Math.max(m, a.delay + a.doorDur + a.walkDur), 2.1);
    this.transferDuration = maxEnd + 0.35;
    this.audio.playDoorSound('open');
    this.showToast('وصلت إلى المجمع — ينزل الركاب الآن...', 'good', 2.6);
    this.emitHud();
  }

  /** Advances active boarding/alighting animations. Returns true if trip just finished. */
  private updatePassengerTransfer(dt: number, _curSpeedKmh: number): boolean {
    if (!this.taxiRig) return false;
    this.transferElapsed += dt;

    for (let i = 0; i < this.transferActors.length; i++) {
      const a = this.transferActors[i];
      const localT = this.transferElapsed - a.delay;
      const outer = this.getCarDoorPoint(a.doorZ, this.taxiRig.halfWidth + 0.58);
      const inner = this.getCarDoorPoint(a.doorZ, this.taxiRig.halfWidth - 0.14);

      if (a.mode === 'enter') {
        if (localT < 0) {
          a.walkPhase += dt * 3.4;
          updatePassengerPose(a.rig, 'idle_wave', a.walkPhase);
          continue;
        }
        if (localT <= a.walkDur) {
          const u = THREE.MathUtils.clamp(localT / a.walkDur, 0, 1);
          const ease = u * u * (3 - 2 * u);
          const x = THREE.MathUtils.lerp(a.startX, outer.x, ease);
          const z = THREE.MathUtils.lerp(a.startZ, outer.z, ease);
          // Step cleanly down the raised concrete curb during first ~28% of walk
          const curbT = THREE.MathUtils.clamp(u / 0.28, 0, 1);
          const y = THREE.MathUtils.lerp(a.startY, outer.y, curbT);
          a.rig.root.position.set(x, y, z);
          a.rig.root.rotation.y = Math.atan2(outer.x - x, outer.z - z);
          a.rig.root.scale.setScalar(a.rig.baseScale);
          a.walkPhase += dt * 10.5;
          updatePassengerPose(a.rig, 'walk', a.walkPhase);
        } else if (localT <= a.walkDur + a.doorDur) {
          const u = THREE.MathUtils.clamp((localT - a.walkDur) / a.doorDur, 0, 1);
          const ease = u * u * (3 - 2 * u);
          const x = THREE.MathUtils.lerp(outer.x, inner.x, ease);
          const z = THREE.MathUtils.lerp(outer.z, inner.z, ease);
          a.rig.root.position.set(x, outer.y, z);
          a.rig.root.rotation.y = Math.atan2(inner.x - outer.x, inner.z - outer.z);
          // Smooth crouch + subtle shrink inside final cabin threshold so ZERO roof clipping!
          const shrink = u > 0.55 ? THREE.MathUtils.lerp(1, 0.52, (u - 0.55) / 0.45) : 1;
          a.rig.root.scale.setScalar(a.rig.baseScale * shrink);
          updatePassengerPose(a.rig, 'crouch', 0, Math.sin(u * Math.PI * 0.65));
        } else if (!a.done) {
          a.done = true;
          a.rig.root.visible = false;
          if (!a.counted) {
            a.counted = true;
            this.currentPassengers = Math.min(this.activeVehicle?.seats ?? 7, this.currentPassengers + 1);
            this.audio.playChime('click');
            this.emitHud();
          }
        }
      } else {
        // EXIT mode (dropoff at destination terminal)
        if (localT < 0) {
          a.rig.root.visible = false;
          continue;
        }
        a.rig.root.visible = true;
        if (localT <= a.doorDur) {
          const u = THREE.MathUtils.clamp(localT / a.doorDur, 0, 1);
          const ease = u * u * (3 - 2 * u);
          const x = THREE.MathUtils.lerp(inner.x, outer.x, ease);
          const z = THREE.MathUtils.lerp(inner.z, outer.z, ease);
          a.rig.root.position.set(x, outer.y, z);
          a.rig.root.rotation.y = Math.atan2(outer.x - inner.x, outer.z - inner.z);
          const grow = u < 0.45 ? THREE.MathUtils.lerp(0.52, 1, u / 0.45) : 1;
          a.rig.root.scale.setScalar(a.rig.baseScale * grow);
          updatePassengerPose(a.rig, 'crouch', 0, 1 - u);
          if (!a.counted && u >= 0.85) {
            a.counted = true;
            this.currentPassengers = Math.max(0, this.currentPassengers - 1);
            this.audio.playChime('click');
          }
        } else if (localT <= a.doorDur + a.walkDur) {
          const u = THREE.MathUtils.clamp((localT - a.doorDur) / a.walkDur, 0, 1);
          const ease = u * u * (3 - 2 * u);
          const x = THREE.MathUtils.lerp(outer.x, a.targetX, ease);
          const z = THREE.MathUtils.lerp(outer.z, a.targetZ, ease);
          // Step cleanly UP onto the raised terminal platform during final 28% of walk
          const curbT = THREE.MathUtils.clamp((u - 0.72) / 0.28, 0, 1);
          const y = THREE.MathUtils.lerp(outer.y, a.targetY, curbT);
          a.rig.root.position.set(x, y, z);
          a.rig.root.rotation.y = Math.atan2(a.targetX - x, a.targetZ - z);
          a.rig.root.scale.setScalar(a.rig.baseScale);
          a.walkPhase += dt * 10.5;
          updatePassengerPose(a.rig, 'walk', a.walkPhase);
        } else {
          a.done = true;
          a.rig.root.position.set(a.targetX, a.targetY, a.targetZ);
          a.walkPhase += dt * 2.2;
          updatePassengerPose(a.rig, 'idle_wait', a.walkPhase);
        }
      }
    }

    if (this.transferElapsed >= this.transferDuration - 0.16 && !this.transferDoorClosed) {
      this.transferDoorClosed = true;
      this.audio.playDoorSound('close');
    }

    if (this.transferElapsed >= this.transferDuration) {
      if (this.passengerStage === 'boarding_origin') {
        this.passengerStage = 'carrying';
        if (this.originPickupPad) this.originPickupPad.visible = false;
        this.transferActors = [];
        this.audio.playChime('clear');
        const destName = this.activeTrip ? CITIES[this.activeTrip.route.to].name : '';
        this.showToast(`صعد ${this.currentPassengers} راكب — انطلق نحو ${destName}!`, 'good', 3.4);
        this.emitHud();
      } else if (this.passengerStage === 'boarding_roadside') {
        const loaded = this.transferActors.length;
        const stopName = this.routeGeo?.pickupStops[this.transferSourceStopIdx]?.name ?? 'الموقف';
        this.pickupsCount += loaded;
        this.pickupBonus += this.transferRoadsideBonus;
        this.patience = Math.min(100, this.patience + 6);
        this.passengerStage = 'carrying';
        this.transferActors = [];
        this.transferSourceStopIdx = -1;
        this.audio.playChime('clear');
        this.showToast(`صعد +${loaded} راكب من ${stopName}! (+${this.transferRoadsideBonus} ₪ إضافي)`, 'good', 3.0);
        this.transferRoadsideBonus = 0;
        this.emitHud();
      } else if (this.passengerStage === 'alighting_dropoff') {
        this.transferActors = [];
        this.completeTrip();
        return true;
      }
    }
    return false;
  }

  private computeGear(speedKmh: number): { gear: string; rpmPct: number } {
    if (this.activeVehicle?.isElectric && this.transmissionMode === 'auto') {
      return { gear: this.speed < -0.5 ? 'R' : speedKmh < 1 ? 'P' : 'D', rpmPct: Math.min(1, speedKmh / 160) };
    }
    if (this.engineStalled) return { gear: this.manualGear === -1 ? 'R' : this.manualGear === 0 ? 'N' : String(this.manualGear), rpmPct: 0 };
    if (this.transmissionMode === 'manual') {
      const label = this.manualGear === -1 ? 'R' : this.manualGear === 0 ? 'N' : String(this.manualGear);
      return { gear: label, rpmPct: Math.max(0, Math.min(1, this.manualRpmPct)) };
    }
    if (this.speed < -0.5) return { gear: 'R', rpmPct: Math.min(0.85, 0.25 + speedKmh / 45) };
    if (speedKmh < 2.2) return { gear: 'N', rpmPct: 0.14 };
    const thresholds = [24, 52, 82, 118, 200];
    for (let i = 0; i < thresholds.length; i++) {
      if (speedKmh < thresholds[i]) {
        const prev = i === 0 ? 0 : thresholds[i - 1];
        return { gear: String(i + 1), rpmPct: 0.28 + Math.min(0.72, ((speedKmh - prev) / (thresholds[i] - prev)) * 0.72) };
      }
    }
    return { gear: '5', rpmPct: 0.9 };
  }

  private buildCheckpointStatus(): CheckpointStatus {
    if (!this.routeGeo) {
      return { active: false, state: 'none', progress: 0, distanceAhead: 999, waitSecondsLeft: 0, fineRisk: false, hasDetour: false, name: '' };
    }
    for (const cp of this.routeGeo.checkpoints) {
      const dist = cp.s - this.s;
      if (cp.isOpen) {
        if (dist < 70 && dist > -8) {
          return {
            active: true,
            state: 'open',
            progress: 1,
            distanceAhead: Math.max(0, Math.round(dist)),
            waitSecondsLeft: 0,
            fineRisk: false,
            hasDetour: false,
            name: cp.name,
          };
        }
        continue;
      }
      if (cp.cleared) continue;
      if (dist < 78 && dist > -8) {
        const waiting = dist <= 16 && dist >= -4 && Math.abs(this.speed) * 3.6 < 13;
        return {
          active: true,
          state: waiting ? 'waiting' : 'approaching',
          progress: cp.waitProgress,
          distanceAhead: Math.max(0, Math.round(dist)),
          waitSecondsLeft: Math.max(0, Math.round((1 - cp.waitProgress) * 2.2 * 10) / 10),
          fineRisk: !cp.gateOpen && dist < 14 && Math.abs(this.speed) * 3.6 > 24,
          hasDetour: cp.hasDetour,
          name: cp.name,
        };
      }
    }
    return { active: false, state: 'none', progress: 0, distanceAhead: 999, waitSecondsLeft: 0, fineRisk: false, hasDetour: false, name: '' };
  }

  private buildTrafficLightStatus(): TrafficLightStatus {
    if (!this.routeGeo) return { active: false, color: 'green', distanceAhead: 999, secondsLeft: 0 };
    for (const tl of this.routeGeo.trafficLights) {
      const dist = tl.s - this.s;
      if (dist > -2 && dist < 82) {
        return { active: true, color: tl.color, distanceAhead: Math.round(dist), secondsLeft: tl.secondsLeft };
      }
    }
    return { active: false, color: 'green', distanceAhead: 999, secondsLeft: 0 };
  }

  private emitHud(): void {
    const speedKmh = Math.round(Math.abs(this.speed) * 3.6);
    const { gear, rpmPct } = this.computeGear(speedKmh);
    const len = this.routeGeo?.dropoffS ?? 1;

    this.callbacks.onHudUpdate({
      phase: this.phase,
      speedKmh,
      gear,
      transmissionMode: this.transmissionMode,
      manualGear: this.manualGear,
      clutchEngaged: this.isClutchActive(),
      engineStalled: this.engineStalled,
      rpmPct,
      fuelPct: Math.round((this.fuelLiters / Math.max(1, this.activeStats.fuelCapacity)) * 100),
      isElectric: this.activeVehicle?.isElectric ?? false,
      healthPct: Math.round((this.health / Math.max(1, this.activeStats.maxHealth)) * 100),
      patiencePct: Math.round(this.patience),
      progressPct: Math.min(100, Math.max(0, (this.s / len) * 100)),
      distanceLeftMeters: Math.max(0, Math.round(len - this.s)),
      elapsedSeconds: Math.round(this.elapsedSeconds),
      cash: this.cash,
      debt: this.debt,
      passengers: this.currentPassengers,
      maxSeats: this.activeVehicle?.seats ?? 4,
      passengerType: this.activeTrip?.passengerType ?? 'family',
      passengerName: this.activeTrip?.passengerName ?? '',
      passengerStage: this.passengerStage,
      passengerStageProgress:
        this.passengerStage === 'boarding_origin' ||
        this.passengerStage === 'boarding_roadside' ||
        this.passengerStage === 'alighting_dropoff'
          ? Math.min(1, Math.max(0, this.transferElapsed / Math.max(0.1, this.transferDuration)))
          : 0,
      pickupBayDistance: Math.round(this.originPickupS - this.s),
      cameraMode: this.cameraMode,
      headlightsOn: this.headlightsOn,
      driftMode: this.driftMode,
      driftingNow: this.driftingNow,
      driftScore: this.driftScore,
      hornActive: this.lastHornState,
      offRoad: this.offRoad,
      nearFuelStation: this.nearFuelStation,
      nearPickupStop: this.nearPickupStop,
      pickupWaitingCount: this.pickupWaitingCount,
      nearDropoffBay: this.nearDropoffBay,
      policeNearby: this.policeNearby,
      policeAheadMeters: this.policeAheadMeters,
      currentSpeedLimit: this.currentSpeedLimit,
      collisions: this.collisions,
      finesTotal: this.finesTotal,
      redLightViolations: this.redLightViolations,
      checkpoint: this.buildCheckpointStatus(),
      trafficLight: this.buildTrafficLightStatus(),
      accident: this.activeAccident ? { ...this.activeAccident } : null,
      toast: this.toast ? { text: this.toast.text, tone: this.toast.tone } : null,
      radioBanner: this.radioBanner,
      activeRouteLabel: this.activeTrip
        ? `${CITIES[this.activeTrip.route.from].name} ← ${CITIES[this.activeTrip.route.to].name}`
        : '',
      bonusText: this.activeTrip ? `${this.activeTrip.bonus.title}: +${this.activeTrip.bonus.reward} ₪` : '',
      timeOfDay: this.currentTimeOfDay,
      weather: this.currentWeather,
      terrainTheme: this.routeGeo?.route.theme ?? 'mountains',
      inTunnel: this.inTunnel,
      turboPct: Math.round(this.turboCharge),
      turboActive: this.turboActive,
      comboCount: this.comboCount,
      comboBanner: this.comboBanner,
      roadTokensCollected: this.roadTokensCollected,
      challenge: this.activeChallenge ? { ...this.activeChallenge } : null,
      crashFlash: this.crashFlash,
      cameraFlash: this.cameraFlash,
    });
  }

  private triggerComboBanner(text: string): void {
    this.comboBanner = text;
    this.comboBannerTtl = 2.4;
  }

  private updateLiveChallenges(dt: number, speedKmh: number): void {
    if (!this.activeChallenge) {
      this.challengeCooldown -= dt;
      if (this.challengeCooldown <= 0 && this.routeGeo && this.routeGeo.dropoffS - this.s > 280) {
        const pool: Array<{ kind: LiveChallenge['kind']; title: string; target: number; reward: number; secs: number }> = [
          { kind: 'speed', title: 'تحدي السرعة: ابقَ فوق 75 كم/س', target: 7, reward: 55, secs: 20 },
          { kind: 'overtake', title: 'تحدي التجاوز: تجاوز سيارتين عن قرب', target: 2, reward: 65, secs: 28 },
          { kind: 'smooth', title: 'القيادة النظيفة: اقطع 350 م بدون حادث', target: 350, reward: 60, secs: 28 },
          { kind: 'drift', title: 'منطقة التفحيط: اجمع 60 نقطة دريفت', target: 60, reward: 70, secs: 26 },
        ];
        const pick = pool[this.challengeIdSeq % pool.length];
        this.challengeIdSeq += 1;
        this.activeChallenge = {
          id: this.challengeIdSeq,
          kind: pick.kind,
          title: pick.title,
          progress: 0,
          target: pick.target,
          reward: pick.reward,
          secondsLeft: pick.secs,
        };
        this.lastSmoothS = this.s;
        this.challengeDriftBase = this.driftScore;
        this.challengeOvertakeProgress = 0;
        this.audio.playChime('clear');
      }
      return;
    }

    const ch = this.activeChallenge;
    ch.secondsLeft = Math.max(0, ch.secondsLeft - dt);

    if (ch.kind === 'speed') {
      if (speedKmh >= 75) ch.progress += dt;
    } else if (ch.kind === 'overtake') {
      ch.progress = this.challengeOvertakeProgress;
    } else if (ch.kind === 'smooth') {
      if (this.collisions === 0 || this.s > this.lastSmoothS) {
        ch.progress += Math.max(0, this.s - this.lastSmoothS);
        this.lastSmoothS = this.s;
      }
    } else if (ch.kind === 'drift') {
      ch.progress = this.driftScore - this.challengeDriftBase;
    }

    if (ch.progress >= ch.target) {
      this.cash += ch.reward;
      this.callbacks.onCashCredit(ch.reward, ch.title);
      this.turboCharge = Math.min(100, this.turboCharge + 45);
      this.patience = Math.min(100, this.patience + 8);
      this.audio.playCoinPickup();
      this.showToast(`🏆 نجح التحدي! +${ch.reward} ₪ وشحنة تيربو!`, 'good', 3.4);
      this.activeChallenge = null;
      this.challengeCooldown = 26 + Math.random() * 10;
    } else if (ch.secondsLeft <= 0) {
      this.showToast('انتهى وقت التحدي — استعد للتحدي القادم!', 'info', 2.2);
      this.activeChallenge = null;
      this.challengeCooldown = 22 + Math.random() * 8;
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTimestamp) / 1000));
    this.lastTimestamp = now;

    if (!this.contextLost) {
      this.stepSimulation(dt);
      this.renderer.render(this.scene, this.camera);

      // Adaptive DPR governor: gracefully lower resolution on slower GPUs to stay silky smooth
      if (!this.isSoftwareGl && this.phase === 'playing') {
        this.perfAdjustCooldown = Math.max(0, this.perfAdjustCooldown - dt);
        this.perfFrameAccum += dt;
        this.perfFrameCount++;
        if (this.perfFrameCount >= 45 && this.perfAdjustCooldown <= 0) {
          const avgDt = this.perfFrameAccum / this.perfFrameCount;
          this.perfFrameAccum = 0;
          this.perfFrameCount = 0;
          if (avgDt > 0.028 && this.currentDpr > 0.85) {
            this.currentDpr = Math.max(0.85, Math.round((this.currentDpr - 0.15) * 100) / 100);
            this.renderer.setPixelRatio(this.currentDpr);
            this.handleResize();
            this.perfAdjustCooldown = 3.5;
          }
        }
      }
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public getCurrentFuelPct(): number {
    return Math.round((this.fuelLiters / Math.max(1, this.activeStats.fuelCapacity)) * 100);
  }

  public getCurrentHealthPct(): number {
    return Math.round((this.health / Math.max(1, this.activeStats.maxHealth)) * 100);
  }

  public getLiveClusterState(): LiveClusterState | null {
    if (this.phase === 'title') return null;
    const speedKmh = Math.abs(this.speed) * 3.6;
    const { gear, rpmPct } = this.computeGear(Math.round(speedKmh));
    return {
      speedKmh,
      rpmPct,
      turboPct: this.turboCharge,
      turboActive: this.turboActive,
      gear,
      fuelPct: Math.round((this.fuelLiters / Math.max(1, this.activeStats.fuelCapacity)) * 100),
      healthPct: Math.round((this.health / Math.max(1, this.activeStats.maxHealth)) * 100),
      patiencePct: Math.round(this.patience),
      speedLimit: this.currentSpeedLimit,
      isElectric: this.activeVehicle?.isElectric ?? false,
      throttleOn: Boolean(this.keys.throttle || this.touchInput.throttle || this.turboActive),
    };
  }

  public setMobilePerfProfile(isMobile: boolean): void {
    if (this.isSoftwareGl) return;
    const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
    const mem = typeof navigator !== 'undefined' ? (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 4 : 4;
    const weak = isMobile && (cores <= 4 || mem <= 4);
    this.maxDpr = weak ? 1.0 : isMobile ? Math.min(window.devicePixelRatio || 1, 1.25) : Math.min(window.devicePixelRatio || 1, 1.5);
    this.currentDpr = Math.min(this.currentDpr, this.maxDpr);
    if (!isMobile && this.currentDpr < this.maxDpr) {
      this.currentDpr = this.maxDpr;
    }
    this.renderer.setPixelRatio(this.currentDpr);
    this.camera.far = isMobile ? 460 : 580;
    this.camera.updateProjectionMatrix();
    this.handleResize();
  }

  public applyCustomization(plateText: string, plateStyle: LicensePlateStyle, charmId: WindshieldCharmId): void {
    this.plateText = (plateText || '6-1234-P').trim().slice(0, 10);
    this.plateStyle = plateStyle;
    this.windshieldCharm = charmId;
    this.syncRigCustomization();
  }

  private syncRigCustomization(): void {
    if (!this.taxiRig) return;
    // Swap license plate texture live on BOTH front and rear plates
    const newPlateTex = this.textures.makeLicensePlate(this.plateText, this.plateStyle);
    this.taxiRig.plateMat.map = newPlateTex;
    this.taxiRig.plateMat.needsUpdate = true;

    // Swap hanging windshield charm beneath the rearview mirror
    const holder = this.taxiRig.charmHolder;
    while (holder.children.length > 0) {
      const child = holder.children[0];
      child.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          mats.forEach((mat) => mat.dispose());
        }
      });
      holder.remove(child);
    }
    holder.add(buildWindshieldCharm(this.windshieldCharm));
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('resize', this.handleResize);
    this.resizeObserver?.disconnect();
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);
    this.clearWorld();
    this.rainLines?.geometry.dispose();
    (this.rainLines?.material as THREE.Material | undefined)?.dispose();
    this.rainFarLines?.geometry.dispose();
    (this.rainFarLines?.material as THREE.Material | undefined)?.dispose();
    this.mountainDustPoints?.geometry.dispose();
    this.mountainDustMat?.dispose();
    this.sunMotesPoints?.geometry.dispose();
    this.sunMotesMat?.dispose();
    this.sunRayGroup.children.forEach((child) => {
      if ((child as THREE.Mesh).isMesh) {
        (child as THREE.Mesh).geometry.dispose();
      }
    });
    this.sunRayMats.forEach((m) => m.dispose());
    this.hdriEnvCache.forEach((rt) => rt.dispose());
    this.hdriEnvCache.clear();
    this.softPuffTex?.dispose();
    this.dustMoteTex?.dispose();
    this.textures.dispose();
    this.pmrem.dispose();
    this.audio.dispose();
    this.ledTexture?.dispose();
    this.ledTexture = null;
    this.renderer.dispose();
  }
}
