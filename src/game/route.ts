import { LiveMapPoint, RouteDef } from './types';

export interface RoadSample {
  x: number;
  y: number;
  z: number;
  heading: number;
  pitch: number;
  rightX: number;
  rightZ: number;
}

export interface CheckpointPlacement {
  id: number;
  s: number;
  laneSide: number;
  hasDetour: boolean;
  isOpen: boolean;
  trafficJam: boolean;
  hasSettlement: boolean;
  name: string;
  cleared: boolean;
  waited: boolean;
  weaved: boolean;
  waitProgress: number;
  warned: boolean;
  queueTimer: number;
  gateOpen: boolean;
}

export interface QalqilyaCorridorMeta {
  direction: 'entering' | 'leaving';
  funduqS: number;
  azzunRbS: number;
  gasStationS: number;
  nabiIlyasS: number;
  checkpointS: number;
  oliveRbS: number;
  oliveCafeS: number;
  firdawsGarageS: number;
  gantrySignS: number;
}

export interface SideRoadPlacement {
  id: number;
  s: number;
  side: 1 | -1; // +1 = screen-right (+rightX), -1 = screen-left (-rightX)
  name: string;
  isCityStreet: boolean;
  isClosed: boolean;
}

export interface PickupStopPlacement {
  id: number;
  s: number;
  waitingCount: number;
  picked: boolean;
  bonusPerPax: number;
  name: string;
}

export interface TrafficLightPlacement {
  id: number;
  s: number;
  cycleOffset: number;
  checked: boolean;
  color: 'green' | 'yellow' | 'red';
  secondsLeft: number;
}

export interface RoundaboutPlacement {
  id: number;
  s: number;
  radius: number;
  kind?: 'default' | 'shaheen' | 'fateh' | 'azzun' | 'olive' | 'garage';
  label?: string;
}

export interface SpeedBumpPlacement {
  s: number;
  hitCooldown: number;
}

export interface FuelStationPlacement {
  s: number;
  isElectric: boolean;
  refueledUsed: boolean;
}

export interface SpeedZonePlacement {
  s: number;
  limitKmh: number;
}

export interface TunnelPlacement {
  startS: number;
  endS: number;
  name: string;
}

export const ROAD_HALF_WIDTH = 8.6;
export const LANE_OFFSET = 4.2;

export class RouteGeometry {
  public readonly route: RouteDef;
  public readonly length: number;
  public readonly cityStartS: number; // Where destination city avenue begins
  public readonly dropoffS: number; // Deep inside destination city center!
  public readonly qalqilyaCorridor: QalqilyaCorridorMeta | null = null;
  private readonly step = 4;
  private readonly samples: RoadSample[] = [];
  public readonly mapPoints: LiveMapPoint[] = [];
  public readonly checkpoints: CheckpointPlacement[] = [];
  public readonly sideRoads: SideRoadPlacement[] = [];
  public readonly pickupStops: PickupStopPlacement[] = [];
  public readonly trafficLights: TrafficLightPlacement[] = [];
  public readonly roundabouts: RoundaboutPlacement[] = [];
  public readonly speedBumps: SpeedBumpPlacement[] = [];
  public readonly fuelStations: FuelStationPlacement[] = [];
  public readonly speedZones: SpeedZonePlacement[] = [];
  public readonly tunnels: TunnelPlacement[] = [];

  constructor(route: RouteDef) {
    this.route = route;
    this.length = route.lengthMeters;
    const isQalqilyaEndInit = route.to === 'qalqilya';
    this.cityStartS = isQalqilyaEndInit
      ? Math.max(400, this.length - 530)
      : Math.max(400, this.length - 440);
    this.dropoffS = this.length - 95; // Deep inside destination city with room past garage for Al-Firdaws Supermarket!

    const count = Math.ceil((this.length + 140) / this.step) + 12;
    const p1 = (route.seed % 100) * 0.0628;
    const p2 = ((route.seed >> 5) % 100) * 0.0628;
    const p3 = ((route.seed >> 9) % 100) * 0.0628;

    let x = 0;
    let z = 0;
    for (let i = 0; i <= count; i++) {
      const s = i * this.step;
      const endFade = Math.min(1, s / 110) * Math.min(1, Math.max(0, (this.length - s) / 140));
      const isQalqilyaNablus =
        (route.from === 'qalqilya' && route.to === 'nablus') ||
        (route.from === 'nablus' && route.to === 'qalqilya');
      // Realistic sweeping bends on mountain highways; Qalqilya ↔ Nablus stays mostly straight with gentle small curves
      const curveMult = isQalqilyaNablus ? 0.34 : 1.28;
      const heading = isQalqilyaNablus
        ? endFade *
          route.curveFactor *
          curveMult *
          (Math.sin(s * 0.0046 + p1) * 0.55 + Math.sin(s * 0.0105 + p2) * 0.25)
        : endFade *
          route.curveFactor *
          curveMult *
          (Math.sin(s * 0.0056 + p1) * 0.5 +
            Math.sin(s * 0.0124 + p2) * 0.28 +
            Math.cos(s * 0.0033 + p3) * 0.24);

      const y =
        endFade *
        route.hillFactor *
        (Math.sin(s * 0.0046 + p3) * 14 +
          Math.cos(s * 0.0102 + p1) * 5.2 +
          4.8);

      const prev = this.samples[i - 1];
      const pitch = prev ? Math.atan2(y - prev.y, this.step) : 0;

      const fwdX = Math.sin(heading);
      const fwdZ = Math.cos(heading);
      const rightX = -fwdZ;
      const rightZ = fwdX;

      this.samples.push({ x, y, z, heading, pitch, rightX, rightZ });
      if (i % 4 === 0 && s <= this.length + 20) {
        this.mapPoints.push({ x, z, s });
      }

      x += fwdX * this.step;
      z += fwdZ * this.step;
    }

    const isQalqilyaStart = route.from === 'qalqilya';
    const isQalqilyaEnd = route.to === 'qalqilya';

    // Exact authentic Qalqilya corridor sequence:
    // Entering: الفندق -> دخلة عزون مع دوار -> دخلة كازية -> النبي إلياس -> حاجز قلقيلية مع مستعمرة -> دوار الزيتون -> أوليف كافيه -> لافتات -> كراج الحديقة الكبير -> سوبر ماركت الفردوس!
    if (isQalqilyaEnd) {
      const cpS = Math.round(this.length - 635);
      const nabiS = Math.round(cpS - 195);
      const gasS = Math.round(nabiS - 155);
      const azzunS = Math.round(gasS - 150);
      const funduqS = Math.round(azzunS - 175);
      const oliveRbS = Math.round(this.length - 480);
      const oliveCafeS = Math.round(this.length - 425);
      const gantrySignS = Math.round(this.length - 244);
      const firdawsGarageS = Math.round(this.dropoffS + 52);

      this.qalqilyaCorridor = {
        direction: 'entering',
        funduqS,
        azzunRbS: azzunS,
        gasStationS: gasS,
        nabiIlyasS: nabiS,
        checkpointS: cpS,
        oliveRbS,
        oliveCafeS,
        firdawsGarageS,
        gantrySignS,
      };

      this.roundabouts.push({ id: 0, s: azzunS, radius: 5.8, kind: 'azzun', label: 'دوار عزون' });
      this.roundabouts.push({ id: 1, s: oliveRbS, radius: 5.8, kind: 'olive', label: 'دوار الزيتون' });
      this.roundabouts.push({ id: 2, s: Math.round(this.length - 216), radius: 5.8, kind: 'shaheen', label: 'دوار شاهين' });
      this.roundabouts.push({ id: 3, s: Math.round(this.length - 144), radius: 5.8, kind: 'garage', label: 'دوار الكراج' });

      // Ensure the gas station right after Azzun is always placed cleanly
      this.fuelStations.push({ s: gasS, isElectric: false, refueledUsed: false });

      // Checkpoints: Qalqilya checkpoint with settlement overlooking it + earlier corridor checkpoint if applicable
      if (funduqS > 430) {
        const earlyCpS = Math.round(funduqS * 0.56);
        const earlyRoll = (route.seed + 13) % 10;
        const earlyJam = earlyRoll >= 4;
        this.checkpoints.push({
          id: 0,
          s: earlyCpS,
          laneSide: 1,
          hasDetour: true,
          isOpen: false,
          trafficJam: earlyJam,
          hasSettlement: false,
          name: route.checkpointNames[0] ?? 'حاجز صرة',
          cleared: false,
          waited: false,
          weaved: false,
          waitProgress: 0,
          warned: false,
          queueTimer: 0,
          gateOpen: false,
        });
      }
      this.checkpoints.push({
        id: this.checkpoints.length,
        s: cpS,
        laneSide: -1,
        hasDetour: true,
        isOpen: false,
        trafficJam: true, // Qalqilya checkpoint features lively moving traffic jam!
        hasSettlement: true,
        name: 'حاجز قلقيلية',
        cleared: false,
        waited: false,
        weaved: false,
        waitProgress: 0,
        warned: false,
        queueTimer: 1.2,
        gateOpen: false,
      });
    } else if (isQalqilyaStart) {
      const firdawsGarageS = 122;
      const oliveCafeS = 385;
      const oliveRbS = 438;
      const cpS = 605;
      const nabiS = 795;
      const gasS = 945;
      const azzunS = 1095;
      const funduqS = 1270;

      this.qalqilyaCorridor = {
        direction: 'leaving',
        funduqS,
        azzunRbS: azzunS,
        gasStationS: gasS,
        nabiIlyasS: nabiS,
        checkpointS: cpS,
        oliveRbS,
        oliveCafeS,
        firdawsGarageS,
        gantrySignS: 148,
      };

      this.roundabouts.push({ id: 0, s: 76, radius: 5.8, kind: 'garage', label: 'دوار الكراج' });
      this.roundabouts.push({ id: 1, s: 176, radius: 5.8, kind: 'shaheen', label: 'دوار شاهين' });
      this.roundabouts.push({ id: 2, s: oliveRbS, radius: 5.8, kind: 'olive', label: 'دوار الزيتون' });
      if (azzunS < this.cityStartS - 180) {
        this.roundabouts.push({ id: 3, s: azzunS, radius: 5.8, kind: 'azzun', label: 'دوار عزون' });
      }
      if (gasS < this.cityStartS - 140) {
        this.fuelStations.push({ s: gasS, isElectric: false, refueledUsed: false });
      }

      this.checkpoints.push({
        id: 0,
        s: cpS,
        laneSide: 1,
        hasDetour: true,
        isOpen: false,
        trafficJam: true,
        hasSettlement: true,
        name: 'حاجز قلقيلية',
        cleared: false,
        waited: false,
        weaved: false,
        waitProgress: 0,
        warned: false,
        queueTimer: 0.6,
        gateOpen: false,
      });
      if (this.cityStartS > funduqS + 260) {
        const lateCpS = Math.round((funduqS + this.cityStartS) * 0.54);
        this.checkpoints.push({
          id: 1,
          s: lateCpS,
          laneSide: -1,
          hasDetour: true,
          isOpen: false,
          trafficJam: (route.seed % 10) >= 4,
          hasSettlement: false,
          name: route.checkpointNames[route.checkpointNames.length - 1] ?? 'حاجز صرة',
          cleared: false,
          waited: false,
          weaved: false,
          waitProgress: 0,
          warned: false,
          queueTimer: 1.5,
          gateOpen: false,
        });
      }
    } else {
      const rbPositions = [
        Math.round(this.length - 295), // Major city entrance roundabout!
        Math.round(this.length * 0.48),
        210,
      ];
      for (let i = 0; i < Math.min(route.roundabouts, rbPositions.length); i++) {
        const s = rbPositions[i];
        if (s > 160 && s < this.length - 135) {
          this.roundabouts.push({ id: i, s, radius: 5.8, kind: 'default' });
        }
      }

      // Exact named checkpoints matching real West Bank corridors!
      const cpCount = route.checkpointNames.length;
      for (let i = 0; i < cpCount; i++) {
        const frac = (i + 1) / (cpCount + 1);
        let s = Math.round(280 + frac * (this.cityStartS - 380));
        if (this.roundabouts.some((r) => Math.abs(r.s - s) < 115)) s -= 120;
        s = Math.max(230, Math.min(this.cityStartS - 110, s));
        const seedRoll = ((route.seed + i * 37) % 10);
        const isOpen =
          (cpCount >= 2 && i === cpCount - 1 && seedRoll < 3) ||
          (cpCount === 1 && seedRoll < 2);
        // Active checkpoints frequently have lively moving traffic jams!
        const trafficJam = !isOpen && ((route.seed + i * 19) % 10) >= 4;
        this.checkpoints.push({
          id: i,
          s,
          laneSide: i % 2 === 0 ? 1 : -1,
          hasDetour: !isOpen,
          isOpen,
          trafficJam,
          hasSettlement: false,
          name: route.checkpointNames[i],
          cleared: isOpen,
          waited: false,
          weaved: false,
          waitProgress: isOpen ? 1 : 0,
          warned: false,
          queueTimer: i * 1.1,
          gateOpen: isOpen,
        });
      }
    }

    // Smoothly level road elevation across every roundabout so asphalt & roundabout surface sit at exact same level!
    for (const rb of this.roundabouts) {
      const centerIdx = Math.max(0, Math.min(this.samples.length - 1, Math.round(rb.s / this.step)));
      const targetY = this.samples[centerIdx].y;
      const flatHalf = 28;
      const blendHalf = 52;
      const iMin = Math.max(0, Math.floor((rb.s - blendHalf) / this.step));
      const iMax = Math.min(this.samples.length - 1, Math.ceil((rb.s + blendHalf) / this.step));
      for (let i = iMin; i <= iMax; i++) {
        const dist = Math.abs(i * this.step - rb.s);
        if (dist <= flatHalf) {
          this.samples[i].y = targetY;
        } else {
          const t = (dist - flatHalf) / (blendHalf - flatHalf);
          const blend = 0.5 + 0.5 * Math.cos(t * Math.PI);
          this.samples[i].y = this.samples[i].y * (1 - blend) + targetY * blend;
        }
      }
      for (let i = Math.max(1, iMin); i <= Math.min(this.samples.length - 1, iMax + 1); i++) {
        this.samples[i].pitch = Math.atan2(this.samples[i].y - this.samples[i - 1].y, this.step);
      }
    }

    // Mountain road tunnel carved cleanly through the West Bank ridge!
    const tunnelName =
      route.to === 'bethlehem' || route.from === 'bethlehem' || route.to === 'hebron' || route.from === 'hebron'
        ? 'نفق الخضر الجبلي'
        : route.to === 'tubas' || route.from === 'tubas'
          ? 'نفق الباذان الجبلي'
          : route.to === 'ramallah' || route.from === 'ramallah'
            ? 'نفق جبل الطويل'
            : 'نفق جبل عيبال';
    const qCor = this.qalqilyaCorridor;
    const isTunnelBlocked = (startS: number, endS: number, pad = 28) => {
      if (this.checkpoints.some((cp) => cp.s >= startS - pad - 46 && cp.s <= endS + pad + 46)) return true;
      if (this.roundabouts.some((rb) => rb.s >= startS - pad - 32 && rb.s <= endS + pad + 32)) return true;
      if (this.fuelStations.some((fs) => fs.s >= startS - pad - 46 && fs.s <= endS + pad + 46)) return true;
      if (qCor) {
        if (qCor.direction === 'leaving' && startS < 500) return true;
        const corridorAnchors = [
          qCor.funduqS,
          qCor.azzunRbS,
          qCor.gasStationS,
          qCor.nabiIlyasS,
          qCor.checkpointS,
          qCor.oliveRbS,
          qCor.oliveCafeS,
          qCor.firdawsGarageS,
          qCor.gantrySignS,
        ];
        if (corridorAnchors.some((a) => a >= startS - pad - 58 && a <= endS + pad + 58)) return true;
      }
      return false;
    };
    const desiredLen = Math.min(148, Math.max(112, Math.round(this.length * 0.085)));
    let chosenTunnel: TunnelPlacement | null = null;
    for (const anchorFrac of [0.56, 0.38, 0.66, 0.28, 0.48]) {
      const center = Math.round(this.cityStartS * anchorFrac + 140);
      const tStart = center - Math.floor(desiredLen / 2);
      const tEnd = center + Math.floor(desiredLen / 2);
      if (tStart > 180 && tEnd < this.cityStartS - 105 && !isTunnelBlocked(tStart, tEnd, 32)) {
        chosenTunnel = { startS: tStart, endS: tEnd, name: tunnelName };
        break;
      }
    }
    if (!chosenTunnel) {
      const shortLen = 96;
      for (let center = 260; center < this.cityStartS - 130; center += 45) {
        const tStart = center - shortLen / 2;
        const tEnd = center + shortLen / 2;
        if (!isTunnelBlocked(tStart, tEnd, 18)) {
          chosenTunnel = { startS: tStart, endS: tEnd, name: tunnelName };
          break;
        }
      }
    }
    if (chosenTunnel) this.tunnels.push(chosenTunnel);

    // Branching village side-roads ("دخلات") & city avenue intersections
    const sideNames = route.sideRoads;
    for (let i = 0; i < sideNames.length; i++) {
      const frac = (i + 0.5) / sideNames.length;
      let s = Math.round(180 + frac * (this.length - 330));
      if (
        this.checkpoints.some((cp) => Math.abs(cp.s - s) < 82) ||
        this.roundabouts.some((r) => Math.abs(r.s - s) < 55) ||
        this.inTunnelZone(s, 36)
      ) {
        s += 95;
      }
      if (s > 130 && s < this.length - 105 && !this.inTunnelZone(s, 28)) {
        this.sideRoads.push({
          id: i,
          s,
          side: i % 2 === 0 ? 1 : -1,
          name: sideNames[i],
          isCityStreet: s >= this.cityStartS - 40,
          // Keep most village & city turn-offs OPEN and inviting to drive into!
          isClosed: (route.seed + i) % 4 === 1,
        });
      }
    }

    // Extra internal city side-streets + departure junction so driving around cities feels rich & connected
    const cityOffsets: Array<{ s: number; side: 1 | -1; name: string }> = [
      { s: 122, side: 1, name: 'دخلة وسط البلد' },
      { s: this.dropoffS - 210, side: -1, name: 'شارع السوق' },
      { s: this.dropoffS - 145, side: 1, name: 'دخلة البلدية' },
    ];
    cityOffsets.forEach((co, idx) => {
      if (
        co.s > 75 &&
        co.s < this.dropoffS - 40 &&
        !this.roundabouts.some((r) => Math.abs(r.s - co.s) < 42) &&
        !this.inTunnelZone(co.s, 34) &&
        !this.sideRoads.some((sr) => Math.abs(sr.s - co.s) < 38)
      ) {
        this.sideRoads.push({
          id: 100 + idx,
          s: co.s,
          side: co.side,
          name: co.name,
          isCityStreet: true,
          isClosed: false,
        });
      }
    });

    // Roadside passenger pickup stops (great for 7-seat vans & taxis with empty seats!)
    const stopCount = 3;
    for (let i = 0; i < stopCount; i++) {
      let s = Math.round(320 + ((i + 0.5) / stopCount) * (this.cityStartS - 380));
      if (this.checkpoints.some((cp) => Math.abs(cp.s - s) < 75)) s += 85;
      if (this.roundabouts.some((r) => Math.abs(r.s - s) < 55)) s -= 65;
      if (this.inTunnelZone(s, 30)) s += 88;
      if (s > 180 && s < this.cityStartS - 60 && !this.inTunnelZone(s, 26)) {
        this.pickupStops.push({
          id: i,
          s,
          waitingCount: 1 + (i % 2), // 1 or 2 passengers waving!
          picked: false,
          bonusPerPax: 26,
          name: sideNames[i % sideNames.length] ?? 'موقف ركاب',
        });
      }
    }

    // Traffic lights anchored right at open junctions ("مفترقات") & city boulevards!
    const openJunctionS = this.sideRoads
      .filter((sr) => !sr.isClosed && sr.s > 110 && sr.s < this.dropoffS - 80 && !this.inTunnelZone(sr.s, 34))
      .map((sr) => sr.s);
    const tlCandidates: number[] = [];
    for (const js of openJunctionS) {
      if (tlCandidates.length >= 2) break;
      if (this.checkpoints.some((cp) => Math.abs(cp.s - js) < 62)) continue;
      if (this.roundabouts.some((r) => Math.abs(r.s - js) < 48)) continue;
      if (tlCandidates.some((existing) => Math.abs(existing - js) < 160)) continue;
      tlCandidates.push(js);
    }
    tlCandidates.push(this.cityStartS + 40, this.dropoffS - 110);
    for (let i = 0; i < Math.min(Math.max(route.trafficLights, 3), tlCandidates.length); i++) {
      const s = tlCandidates[i];
      if (this.checkpoints.some((cp) => Math.abs(cp.s - s) < 58)) continue;
      if (this.roundabouts.some((r) => Math.abs(r.s - s) < 42)) continue;
      if (this.inTunnelZone(s, 28)) continue;
      this.trafficLights.push({
        id: i,
        s,
        cycleOffset: (route.seed + i * 7) % 18,
        checked: false,
        color: 'green',
        secondsLeft: 6,
      });
    }
    this.trafficLights.sort((a, b) => a.s - b.s);

    // Fuel & EV charging stations
    const fsCount = Math.max(2, route.fuelStations + 1);
    for (let i = 0; i < fsCount; i++) {
      let s = Math.round(this.cityStartS * (0.24 + i * 0.32));
      if (
        this.checkpoints.some((cp) => Math.abs(cp.s - s) < 82) ||
        this.roundabouts.some((r) => Math.abs(r.s - s) < 60) ||
        this.pickupStops.some((ps) => Math.abs(ps.s - s) < 48) ||
        this.inTunnelZone(s, 36)
      ) {
        s += 95;
      }
      if (
        s < this.cityStartS - 70 &&
        !this.inTunnelZone(s, 30) &&
        !this.fuelStations.some((f) => Math.abs(f.s - s) < 110)
      ) {
        this.fuelStations.push({
          s,
          isElectric: i % 2 === 1,
          refueledUsed: false,
        });
      }
    }

    // Speed bumps
    for (let i = 0; i < route.speedBumps; i++) {
      let s = Math.round(280 + ((i + 0.5) / route.speedBumps) * (this.length - 440));
      if (
        this.checkpoints.some((cp) => Math.abs(cp.s - s) < 65) ||
        this.roundabouts.some((r) => Math.abs(r.s - s) < 48) ||
        this.inTunnelZone(s, 26)
      ) {
        s += 78;
      }
      if (s < this.dropoffS - 45 && !this.inTunnelZone(s, 20)) {
        this.speedBumps.push({ s, hitCooldown: 0 });
      }
    }

    // Giant roadside speed-limit signs (60 city/checkpoints, 90 hills, 110 open highway!)
    this.speedZones.push({ s: 65, limitKmh: 60 });
    this.speedZones.push({ s: 210, limitKmh: route.curveFactor > 1.1 ? 90 : 110 });
    for (const cp of this.checkpoints) {
      this.speedZones.push({ s: Math.max(90, cp.s - 105), limitKmh: 60 });
      this.speedZones.push({ s: Math.min(this.cityStartS - 50, cp.s + 55), limitKmh: route.curveFactor > 1.08 ? 90 : 110 });
    }
    this.speedZones.push({ s: Math.max(300, this.cityStartS - 45), limitKmh: 60 });
    this.speedZones.sort((a, b) => a.s - b.s);
  }

  public getSpeedLimitAt(s: number): number {
    let limit = 60;
    for (const sz of this.speedZones) {
      if (s >= sz.s) limit = sz.limitKmh;
      else break;
    }
    return limit;
  }

  public sampleAt(s: number, out?: RoadSample): RoadSample {
    const clamped = Math.max(0, Math.min((this.samples.length - 1) * this.step - 0.001, s));
    const idxF = clamped / this.step;
    const i0 = Math.floor(idxF);
    const i1 = Math.min(this.samples.length - 1, i0 + 1);
    const t = idxF - i0;
    const a = this.samples[i0];
    const b = this.samples[i1];

    const heading = a.heading + (b.heading - a.heading) * t;
    const fwdX = Math.sin(heading);
    const fwdZ = Math.cos(heading);
    const target = out ?? {
      x: 0,
      y: 0,
      z: 0,
      heading: 0,
      pitch: 0,
      rightX: -1,
      rightZ: 0,
    };
    target.x = a.x + (b.x - a.x) * t;
    target.y = a.y + (b.y - a.y) * t;
    target.z = a.z + (b.z - a.z) * t;
    target.heading = heading;
    target.pitch = a.pitch + (b.pitch - a.pitch) * t;
    target.rightX = -fwdZ;
    target.rightZ = fwdX;
    return target;
  }

  public isOnDetour(s: number, lateralOffset: number): boolean {
    for (const cp of this.checkpoints) {
      if (cp.hasDetour && Math.abs(s - cp.s) < 44 && lateralOffset > ROAD_HALF_WIDTH + 0.2 && lateralOffset < ROAD_HALF_WIDTH + 7.2) {
        return true;
      }
    }
    return false;
  }

  public isNearRoundabout(s: number): RoundaboutPlacement | null {
    for (const r of this.roundabouts) {
      if (Math.abs(s - r.s) < 25) return r;
    }
    return null;
  }

  public hasSideRoadGap(s: number, side: 1 | -1): boolean {
    return this.sideRoads.some((sr) => sr.side === side && Math.abs(s - sr.s) < 14);
  }

  public getOpenSideRoadAt(s: number, side: 1 | -1): SideRoadPlacement | null {
    return this.sideRoads.find((sr) => sr.side === side && !sr.isClosed && Math.abs(s - sr.s) < 11.5) ?? null;
  }

  public inTunnelZone(s: number, pad = 0): boolean {
    return this.tunnels.some((t) => s >= t.startS - pad && s <= t.endS + pad);
  }
}
