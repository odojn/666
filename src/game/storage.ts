import {
  DeviceMode,
  LicensePlateStyle,
  PLATE_STYLE_OPTIONS,
  RADIO_STATIONS,
  RadioStationId,
  SaveState,
  VEHICLES,
  WINDSHIELD_CHARMS,
  WindshieldCharmId,
} from './types';

const STORAGE_KEY = 'ala_al_khat_save_v3';

export const DEFAULT_SAVE: SaveState = {
  cash: 200,
  debt: 0,
  currentCity: 'nablus',
  unlockedCities: ['nablus', 'ramallah'],
  selectedVehicle: 'classic_sedan',
  ownedVehicles: ['classic_sedan'],
  vehicleTransmissions: { classic_sedan: 'manual' },
  vehicleLoans: [],
  upgrades: {
    engine: 1,
    turbo: 1,
    gearbox: 1,
    brakes: 1,
    fuel: 1,
    armor: 1,
  },
  fuelPct: 100,
  healthPct: 100,
  completedTrips: 0,
  totalEarned: 0,
  totalKm: 0,
  bestTip: 0,
  ratingSum: 0,
  ratingCount: 0,
  soundEnabled: true,
  radioEnabled: true,
  radioStation: 'turath',
  radioVolume: 0.62,
  touchControls: 'auto',
  timeOfDay: 'morning',
  weather: 'clear',
  licensePlateText: '6-1234-P',
  licensePlateStyle: 'pal_taxi',
  windshieldCharm: 'olive_tasbih',
  deviceMode: 'desktop',
};

function detectDefaultDeviceMode(): DeviceMode {
  try {
    if (window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 768) {
      return 'mobile';
    }
  } catch {
    // ignore
  }
  return 'desktop';
}

export function loadSave(): SaveState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY) ?? window.localStorage.getItem('ala_al_khat_save_v2');
    if (!raw) {
      return {
        ...DEFAULT_SAVE,
        upgrades: { ...DEFAULT_SAVE.upgrades },
        unlockedCities: [...DEFAULT_SAVE.unlockedCities],
        ownedVehicles: [...DEFAULT_SAVE.ownedVehicles],
        vehicleTransmissions: { ...DEFAULT_SAVE.vehicleTransmissions },
        vehicleLoans: [],
        deviceMode: detectDefaultDeviceMode(),
      };
    }
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    const unlocked =
      Array.isArray(parsed.unlockedCities) && parsed.unlockedCities.length >= 2
        ? parsed.unlockedCities
        : ['nablus', 'ramallah'];
    const trips = Math.max(0, Number(parsed.completedTrips ?? 0));
    const loadedCash = Number(parsed.cash ?? DEFAULT_SAVE.cash);
    const loadedDebt = Math.max(0, Number(parsed.debt ?? 0));
    return {
      ...DEFAULT_SAVE,
      ...parsed,
      // New players start with 200 ILS and zero debt
      cash: trips === 0 && Number(parsed.totalEarned ?? 0) === 0 ? DEFAULT_SAVE.cash : loadedCash,
      debt: trips === 0 ? 0 : loadedDebt,
      unlockedCities: unlocked as SaveState['unlockedCities'],
      selectedVehicle:
        parsed.selectedVehicle && parsed.selectedVehicle in VEHICLES
          ? parsed.selectedVehicle
          : 'classic_sedan',
      ownedVehicles:
        Array.isArray(parsed.ownedVehicles) && parsed.ownedVehicles.length > 0
          ? parsed.ownedVehicles.filter((id) => id in VEHICLES)
          : ['classic_sedan'],
      vehicleTransmissions:
        parsed.vehicleTransmissions && typeof parsed.vehicleTransmissions === 'object'
          ? { ...DEFAULT_SAVE.vehicleTransmissions, ...parsed.vehicleTransmissions }
          : { ...DEFAULT_SAVE.vehicleTransmissions },
      vehicleLoans: Array.isArray(parsed.vehicleLoans) ? parsed.vehicleLoans : [],
      upgrades: {
        engine: Math.min(5, Math.max(1, Number(parsed.upgrades?.engine ?? 1))),
        turbo: Math.min(5, Math.max(1, Number(parsed.upgrades?.turbo ?? 1))),
        gearbox: Math.min(5, Math.max(1, Number(parsed.upgrades?.gearbox ?? 1))),
        brakes: Math.min(5, Math.max(1, Number(parsed.upgrades?.brakes ?? 1))),
        fuel: Math.min(5, Math.max(1, Number(parsed.upgrades?.fuel ?? 1))),
        armor: Math.min(5, Math.max(1, Number(parsed.upgrades?.armor ?? 1))),
      },
      fuelPct: Math.min(100, Math.max(10, Number(parsed.fuelPct ?? 100))),
      healthPct: Math.min(100, Math.max(15, Number(parsed.healthPct ?? 100))),
      ratingSum: Math.max(0, Number(parsed.ratingSum ?? 0)),
      ratingCount: Math.max(0, Number(parsed.ratingCount ?? 0)),
      radioEnabled: parsed.radioEnabled !== false,
      radioStation:
        parsed.radioStation && parsed.radioStation in RADIO_STATIONS
          ? (parsed.radioStation as RadioStationId)
          : parsed.radioEnabled === false
            ? 'off'
            : 'turath',
      radioVolume:
        typeof parsed.radioVolume === 'number' && Number.isFinite(parsed.radioVolume)
          ? Math.min(1, Math.max(0, parsed.radioVolume))
          : DEFAULT_SAVE.radioVolume,
      licensePlateText:
        typeof parsed.licensePlateText === 'string' && parsed.licensePlateText.trim().length > 0
          ? parsed.licensePlateText.trim().slice(0, 10)
          : DEFAULT_SAVE.licensePlateText,
      licensePlateStyle: PLATE_STYLE_OPTIONS.some((o) => o.id === parsed.licensePlateStyle)
        ? (parsed.licensePlateStyle as LicensePlateStyle)
        : DEFAULT_SAVE.licensePlateStyle,
      windshieldCharm: WINDSHIELD_CHARMS.some((c) => c.id === parsed.windshieldCharm)
        ? (parsed.windshieldCharm as WindshieldCharmId)
        : DEFAULT_SAVE.windshieldCharm,
      deviceMode:
        parsed.deviceMode === 'mobile' || parsed.deviceMode === 'desktop'
          ? parsed.deviceMode
          : detectDefaultDeviceMode(),
    };
  } catch {
    return {
      ...DEFAULT_SAVE,
      upgrades: { ...DEFAULT_SAVE.upgrades },
      unlockedCities: [...DEFAULT_SAVE.unlockedCities],
      ownedVehicles: [...DEFAULT_SAVE.ownedVehicles],
      vehicleTransmissions: { ...DEFAULT_SAVE.vehicleTransmissions },
      vehicleLoans: [],
    };
  }
}

export function persistSave(save: SaveState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // ignore
  }
}

export function resetSave(): SaveState {
  const fresh: SaveState = {
    ...DEFAULT_SAVE,
    unlockedCities: ['nablus', 'ramallah'],
    ownedVehicles: ['classic_sedan'],
    vehicleTransmissions: { classic_sedan: 'manual' },
    vehicleLoans: [],
    upgrades: { ...DEFAULT_SAVE.upgrades },
  };
  persistSave(fresh);
  return fresh;
}

export function getAverageRating(save: SaveState): number {
  if (save.ratingCount <= 0) return 5.0;
  return Math.round((save.ratingSum / save.ratingCount) * 10) / 10;
}
