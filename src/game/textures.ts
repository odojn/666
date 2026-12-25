import * as THREE from 'three';
import { LicensePlateStyle } from './types';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.max(1, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

export interface TexturePack {
  asphalt: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  dirt: THREE.CanvasTexture;
  terrain: THREE.CanvasTexture;
  limestone: THREE.CanvasTexture;
  checkerStrip: THREE.CanvasTexture;
  barrierStripes: THREE.CanvasTexture;
  curbStripes: THREE.CanvasTexture;
  speedBump: THREE.CanvasTexture;
  taxiRoofSign: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  fuelSign: THREE.CanvasTexture;
  evSign: THREE.CanvasTexture;
  stationSign: THREE.CanvasTexture;
  checkpointSign: THREE.CanvasTexture;
  detourSign: THREE.CanvasTexture;
  roundaboutSign: THREE.CanvasTexture;
  closedRoadSign: THREE.CanvasTexture;
  policeStripe: THREE.CanvasTexture;
  dashboardTex: THREE.CanvasTexture;
  makeCitySign: (ar: string, he: string, en: string, distanceKm: number, isArrival?: boolean) => THREE.CanvasTexture;
  makeComplexSign: (cityName: string) => THREE.CanvasTexture;
  makeNamedCheckpointSign: (arName: string, isOpen?: boolean) => THREE.CanvasTexture;
  makeSideRoadSign: (arName: string) => THREE.CanvasTexture;
  makeSpeedLimitSign: (limitKmh: number) => THREE.CanvasTexture;
  pickupSign: THREE.CanvasTexture;
  makeCitySkylineTexture: (isNight: boolean, seed?: number) => THREE.CanvasTexture;
  makeDistanceGantrySign: (ar: string, he: string, en: string, km: number) => THREE.CanvasTexture;
  makeTunnelSign: (arName: string, lengthMeters: number) => THREE.CanvasTexture;
  makeNamedRoundaboutSign: (arName: string, enName?: string) => THREE.CanvasTexture;
  makeCustomSign: (title: string, sub: string, bg: string, accent: string, textColor?: string) => THREE.CanvasTexture;
  makeBillboard: (index: number, city?: 'qalqilya' | 'nablus' | 'general') => THREE.CanvasTexture;
  makeLicensePlate: (digits: string, styleOrElectric?: boolean | LicensePlateStyle) => THREE.CanvasTexture;
  dispose: () => void;
}

const GENERAL_BILLBOARDS = [
  { bg: '#1e3a5f', accent: '#38bdf8', title: 'مركز الصيانة والبنشر', sub: 'إطارات · غيار زيت · فحص كمبيوتر' },
  { bg: '#3f2e21', accent: '#f59e0b', title: 'معصرة زيت الزيتون البلدية', sub: 'زيت بكر أصلي من أرض فلسطين' },
  { bg: '#1f2937', accent: '#fbbf24', title: 'شركة النقل السريع', sub: 'رحلات مريحة بين مدن الضفة' },
  { bg: '#14532d', accent: '#86efac', title: 'فواكه وخضار الضفة الطازجة', sub: 'من المزارع مباشرة إلى بيتك' },
  { bg: '#312e81', accent: '#fde047', title: 'خدمات التأمين الشامل', sub: 'حماية كاملة للمركبات والسائقين' },
  { bg: '#431407', accent: '#fb923c', title: 'استراحة المسافر والقهوة', sub: 'قهوة عربية · وجبات سريعة على الطريق' },
];

const NABLUS_BILLBOARDS = [
  { bg: '#1e3a8a', accent: '#facc15', title: 'جامعة النجاح الوطنية', sub: 'نابلس · صرح العلم والتميز الفلسطيني' },
  { bg: '#7f1d1d', accent: '#fde047', title: 'حلويات الأقصى — نابلس', sub: 'كنافة نابلسية أصلية على الفحم · وسط البلد' },
  { bg: '#064e3b', accent: '#a3e635', title: 'صابون نابلسي — مصنع طوقان', sub: 'زيت زيتون بكر طبيعي 100% · تراث نابلس' },
  { bg: '#0f172a', accent: '#38bdf8', title: 'مستشفى النجاح الوطني الجامعي', sub: 'نابلس · رعاية طبية متقدمة 24 ساعة' },
  { bg: '#7c2d12', accent: '#fbbf24', title: 'مصنع الصفا للألبان', sub: 'شركة نابلسية رائدة · منتجات طازجة يومياً' },
  { bg: '#3b0764', accent: '#facc15', title: 'مفروشات العمد — نابلس', sub: 'غرف نوم · صالونات فاخرة · المنطقة الشرقية' },
  { bg: '#1e293b', accent: '#fb923c', title: 'شركة نابلس للحديد والألمنيوم', sub: 'مواد بناء وصناعة وطنية منذ عقود' },
  { bg: '#0c4a6e', accent: '#7dd3fc', title: 'مثلجات العابد — نابلس', sub: 'بوظة ومثلجات عربية بطعم نابلس الأصيل' },
];

const QALQILYA_BILLBOARDS = [
  { bg: '#7f1d1d', accent: '#fbbf24', title: 'حلويات أبو جبارة', sub: 'أشهى الكنافة والحلويات الشرقية · قلقيلية' },
  { bg: '#1e3a8a', accent: '#fb923c', title: 'كنعان للنايلون والبلاستيك', sub: 'جملة ومفرق · تغليف وأكياس · قلقيلية' },
  { bg: '#065f46', accent: '#facc15', title: 'سوبر ماركت الفردوس', sub: 'دوار شاهين · أسعار منافسة وجودة عالية' },
  { bg: '#14532d', accent: '#86efac', title: 'حديقة الحيوانات الوطنية', sub: 'بجانب كراج الحديقة · أهلاً بكم في قلقيلية' },
  { bg: '#431407', accent: '#fde047', title: 'مخابز ومعجنات قلقيلية', sub: 'خبز طازج وحلويات يومية على شارع نابلس' },
  { bg: '#111827', accent: '#38bdf8', title: 'صيدلية الشفاء الحديثة', sub: 'خدمة 24 ساعة · وسط مدينة قلقيلية' },
];

export function createTexturePack(maxAnisotropy: number): TexturePack {
  const created: THREE.CanvasTexture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    created.push(t);
    return t;
  };

  // 1. Weathered mountain highway asphalt
  const [ac, actx] = createCanvas(512, 512);
  actx.fillStyle = '#303339';
  actx.fillRect(0, 0, 512, 512);

  actx.fillStyle = 'rgba(18, 20, 24, 0.34)';
  actx.fillRect(88, 0, 112, 512);
  actx.fillRect(312, 0, 112, 512);

  for (let i = 0; i < 12000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const s = 1 + Math.random() * 1.8;
    const v = 35 + Math.floor(Math.random() * 44);
    actx.fillStyle = `rgb(${v},${v + 1},${v + 2})`;
    actx.fillRect(x, y, s, s);
  }

  // Crisp edge lines separating asphalt from curb
  actx.fillStyle = '#f2ede0';
  actx.fillRect(22, 0, 14, 512);
  actx.fillRect(476, 0, 14, 512);

  // Dashed amber center divider
  actx.fillStyle = '#efb92b';
  for (let y = 16; y < 512; y += 128) {
    actx.fillRect(250, y, 12, 74);
  }

  const asphalt = track(finalizeTexture(ac, maxAnisotropy, 1, 1, true));

  const [abc, abctx] = createCanvas(256, 256);
  abctx.fillStyle = '#808080';
  abctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6500; i++) {
    const v = 88 + Math.floor(Math.random() * 82);
    abctx.fillStyle = `rgb(${v},${v},${v})`;
    abctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const asphaltBump = track(finalizeTexture(abc, maxAnisotropy, 1, 1, false));

  // 2. Dirt detour texture
  const [dc, dctx] = createCanvas(256, 256);
  dctx.fillStyle = '#9e8158';
  dctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) {
    const r = 132 + Math.floor(Math.random() * 55);
    const g = 104 + Math.floor(Math.random() * 44);
    const b = 68 + Math.floor(Math.random() * 32);
    dctx.fillStyle = `rgb(${r},${g},${b})`;
    dctx.fillRect(Math.random() * 256, Math.random() * 256, 2.2, 2.2);
  }
  dctx.fillStyle = 'rgba(68, 50, 30, 0.25)';
  dctx.fillRect(46, 0, 42, 256);
  dctx.fillRect(168, 0, 42, 256);
  const dirt = track(finalizeTexture(dc, maxAnisotropy, 1, 1, true));

  // 3. Mediterranean limestone soil & dry olive terrain
  const [tc, tctx] = createCanvas(512, 512);
  tctx.fillStyle = '#8b8362';
  tctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 16000; i++) {
    const pick = Math.random();
    if (pick < 0.45) {
      tctx.fillStyle = `rgba(104, 118, 68, ${0.22 + Math.random() * 0.35})`;
    } else if (pick < 0.78) {
      tctx.fillStyle = `rgba(178, 162, 126, ${0.2 + Math.random() * 0.32})`;
    } else {
      tctx.fillStyle = `rgba(128, 104, 74, ${0.22 + Math.random() * 0.3})`;
    }
    const sz = 2 + Math.random() * 5;
    tctx.fillRect(Math.random() * 512, Math.random() * 512, sz, sz * 0.8);
  }
  const terrain = track(finalizeTexture(tc, maxAnisotropy, 1, 1, true));

  // 4. Limestone building facade
  const [lc, lctx] = createCanvas(512, 512);
  lctx.fillStyle = '#dfd5be';
  lctx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 16; row++) {
    const y = row * 32;
    const offset = row % 2 === 0 ? 0 : 32;
    for (let x = -32; x < 544; x += 64) {
      const shade = 204 + Math.floor(Math.random() * 28);
      lctx.fillStyle = `rgb(${shade}, ${shade - 9}, ${shade - 26})`;
      lctx.fillRect(x + offset + 2, y + 2, 60, 28);
    }
  }
  lctx.strokeStyle = 'rgba(130, 118, 95, 0.35)';
  lctx.lineWidth = 2;
  for (let row = 0; row <= 16; row++) {
    lctx.beginPath();
    lctx.moveTo(0, row * 32);
    lctx.lineTo(512, row * 32);
    lctx.stroke();
  }
  for (let wy = 48; wy < 460; wy += 128) {
    for (let wx = 42; wx < 470; wx += 140) {
      lctx.fillStyle = '#6f6556';
      lctx.fillRect(wx - 4, wy - 4, 68, 76);
      const wg = lctx.createLinearGradient(wx, wy, wx, wy + 68);
      wg.addColorStop(0, '#364a5b');
      wg.addColorStop(1, '#1c252d');
      lctx.fillStyle = wg;
      lctx.fillRect(wx, wy, 60, 68);
      lctx.fillStyle = '#9c9282';
      lctx.fillRect(wx + 28, wy, 4, 68);
      lctx.fillRect(wx, wy + 34, 60, 4);
      lctx.fillStyle = '#c8bca2';
      lctx.fillRect(wx - 8, wy + 68, 76, 8);
    }
  }
  const limestone = track(finalizeTexture(lc, maxAnisotropy, 1, 1, true));

  // 5. Checkered taxi band
  const [cc, cctx] = createCanvas(256, 32);
  cctx.fillStyle = '#18181b';
  cctx.fillRect(0, 0, 256, 32);
  for (let x = 0; x < 256; x += 16) {
    for (let y = 0; y < 32; y += 16) {
      if ((x / 16 + y / 16) % 2 === 0) {
        cctx.fillStyle = '#f8f5ec';
        cctx.fillRect(x, y, 16, 16);
      }
    }
  }
  const checkerStrip = track(finalizeTexture(cc, maxAnisotropy, 3, 1, true));

  // 6. Red & white jersey barrier stripes
  const [bc, bctx] = createCanvas(256, 128);
  bctx.fillStyle = '#ece9e1';
  bctx.fillRect(0, 0, 256, 128);
  bctx.fillStyle = '#c9332b';
  for (let x = -128; x < 384; x += 64) {
    bctx.beginPath();
    bctx.moveTo(x, 0);
    bctx.lineTo(x + 32, 0);
    bctx.lineTo(x + 80, 128);
    bctx.lineTo(x + 48, 128);
    bctx.closePath();
    bctx.fill();
  }
  const barrierStripes = track(finalizeTexture(bc, maxAnisotropy, 1, 1, true));

  // 7. Yellow & black curb separator stripes (sharp road-to-wilderness edge!)
  const [cbc, cbctx] = createCanvas(256, 64);
  for (let x = 0; x < 256; x += 64) {
    cbctx.fillStyle = (x / 64) % 2 === 0 ? '#eab308' : '#1b1d22';
    cbctx.fillRect(x, 0, 64, 64);
  }
  const curbStripes = track(finalizeTexture(cbc, maxAnisotropy, 1, 1, true));

  // 8. Speed bump stripes
  const [sc, sctx] = createCanvas(256, 64);
  sctx.fillStyle = '#1f2124';
  sctx.fillRect(0, 0, 256, 64);
  sctx.fillStyle = '#f2b824';
  for (let x = 0; x < 256; x += 64) {
    sctx.beginPath();
    sctx.moveTo(x, 64);
    sctx.lineTo(x + 18, 0);
    sctx.lineTo(x + 44, 0);
    sctx.lineTo(x + 26, 64);
    sctx.closePath();
    sctx.fill();
  }
  const speedBump = track(finalizeTexture(sc, maxAnisotropy, 3, 1, true));

  // 9. Rooftop TAXI sign
  const [rc, rctx] = createCanvas(256, 96);
  rctx.fillStyle = '#1b1d21';
  rctx.fillRect(0, 0, 256, 96);
  rctx.fillStyle = '#ffcf48';
  rctx.fillRect(8, 8, 240, 80);
  rctx.fillStyle = '#18181b';
  rctx.font = 'bold 40px Cairo, sans-serif';
  rctx.textAlign = 'center';
  rctx.textBaseline = 'middle';
  rctx.fillText('تاكسي', 128, 39);
  rctx.font = 'bold 18px Changa, sans-serif';
  rctx.fillText('SERVICE · سرفيس', 128, 72);
  const taxiRoofSign = track(finalizeTexture(rc, maxAnisotropy, 1, 1, true));

  // 10. Radial contact shadow
  const [shc, shctx] = createCanvas(256, 256);
  const grad = shctx.createRadialGradient(128, 128, 12, 128, 128, 118);
  grad.addColorStop(0, 'rgba(0,0,0,0.72)');
  grad.addColorStop(0.58, 'rgba(0,0,0,0.34)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  shctx.fillStyle = grad;
  shctx.fillRect(0, 0, 256, 256);
  const contactShadow = track(finalizeTexture(shc, 1, 1, 1, true));

  // 11. Fuel Station canopy sign
  const [fc, fctx] = createCanvas(512, 140);
  fctx.fillStyle = '#185943';
  fctx.fillRect(0, 0, 512, 140);
  fctx.fillStyle = '#f2b824';
  fctx.fillRect(0, 0, 512, 16);
  fctx.fillRect(0, 124, 512, 16);
  fctx.fillStyle = '#ffffff';
  fctx.textAlign = 'center';
  fctx.textBaseline = 'middle';
  fctx.font = 'bold 42px Cairo, sans-serif';
  fctx.fillText('كازية المحطة — بنزين', 256, 56);
  fctx.font = 'bold 22px Changa, sans-serif';
  fctx.fillStyle = '#fde68a';
  fctx.fillText('תחנת דלק · FUEL STATION', 256, 100);
  const fuelSign = track(finalizeTexture(fc, maxAnisotropy, 1, 1, true));

  // 12. EV Charging station sign
  const [ec, ectx] = createCanvas(512, 140);
  ectx.fillStyle = '#0f3f63';
  ectx.fillRect(0, 0, 512, 140);
  ectx.fillStyle = '#38bdf8';
  ectx.fillRect(0, 0, 512, 14);
  ectx.fillRect(0, 126, 512, 14);
  ectx.fillStyle = '#ffffff';
  ectx.textAlign = 'center';
  ectx.textBaseline = 'middle';
  ectx.font = 'bold 40px Cairo, sans-serif';
  ectx.fillText('شحن كهرباء سريع ⚡', 256, 56);
  ectx.font = 'bold 22px Changa, sans-serif';
  ectx.fillStyle = '#7dd3fc';
  ectx.fillText('טעינה · EV CHARGING', 256, 100);
  const evSign = track(finalizeTexture(ec, maxAnisotropy, 1, 1, true));

  // 13. Passenger drop-off bay sign
  const [stc, stctx] = createCanvas(512, 160);
  stctx.fillStyle = '#1e3a5f';
  stctx.fillRect(0, 0, 512, 160);
  stctx.strokeStyle = '#facc15';
  stctx.lineWidth = 10;
  stctx.strokeRect(10, 10, 492, 140);
  stctx.fillStyle = '#ffffff';
  stctx.textAlign = 'center';
  stctx.textBaseline = 'middle';
  stctx.font = 'bold 42px Cairo, sans-serif';
  stctx.fillText('موقف الركاب — قف للتنزيل', 256, 62);
  stctx.fillStyle = '#fde047';
  stctx.font = 'bold 24px Changa, sans-serif';
  stctx.fillText('תחנת מוניות · TAXI STATION', 256, 114);
  const stationSign = track(finalizeTexture(stc, maxAnisotropy, 1, 1, true));

  // 14. Trilingual Checkpoint sign
  const [cpc, cpctx] = createCanvas(512, 192);
  cpctx.fillStyle = '#b91c1c';
  cpctx.fillRect(0, 0, 512, 192);
  cpctx.strokeStyle = '#ffffff';
  cpctx.lineWidth = 10;
  cpctx.strokeRect(10, 10, 492, 172);
  cpctx.fillStyle = '#ffffff';
  cpctx.textAlign = 'center';
  cpctx.textBaseline = 'middle';
  cpctx.font = 'bold 48px Cairo, sans-serif';
  cpctx.fillText('حاجز — خفف السرعة', 256, 56);
  cpctx.fillStyle = '#fde68a';
  cpctx.font = 'bold 34px Arial, sans-serif';
  cpctx.fillText('מחסום — האט', 256, 112);
  cpctx.fillStyle = '#ffffff';
  cpctx.font = 'bold 26px Changa, sans-serif';
  cpctx.fillText('CHECKPOINT — SLOW DOWN', 256, 156);
  const checkpointSign = track(finalizeTexture(cpc, maxAnisotropy, 1, 1, true));

  // 15. Trilingual Detour sign
  const [dtc, dtctx] = createCanvas(512, 192);
  dtctx.fillStyle = '#d97706';
  dtctx.fillRect(0, 0, 512, 192);
  dtctx.strokeStyle = '#18181b';
  dtctx.lineWidth = 10;
  dtctx.strokeRect(10, 10, 492, 172);
  dtctx.fillStyle = '#18181b';
  dtctx.textAlign = 'center';
  dtctx.textBaseline = 'middle';
  dtctx.font = 'bold 44px Cairo, sans-serif';
  dtctx.fillText('تحويلة ترابية →', 256, 56);
  dtctx.font = 'bold 32px Arial, sans-serif';
  dtctx.fillText('דרך עקיפה', 256, 110);
  dtctx.font = 'bold 26px Changa, sans-serif';
  dtctx.fillText('DIRT DETOUR BYPASS', 256, 154);
  const detourSign = track(finalizeTexture(dtc, maxAnisotropy, 1, 1, true));

  // 16. Trilingual Roundabout sign
  const [rbc, rbctx] = createCanvas(512, 192);
  rbctx.fillStyle = '#0c4a6e';
  rbctx.fillRect(0, 0, 512, 192);
  rbctx.strokeStyle = '#ffffff';
  rbctx.lineWidth = 10;
  rbctx.strokeRect(10, 10, 492, 172);
  rbctx.fillStyle = '#ffffff';
  rbctx.textAlign = 'center';
  rbctx.textBaseline = 'middle';
  rbctx.font = 'bold 44px Cairo, sans-serif';
  rbctx.fillText('دوار أمامك — خفف السرعة', 256, 56);
  rbctx.font = 'bold 32px Arial, sans-serif';
  rbctx.fillText('כיכר לפניך', 256, 110);
  rbctx.font = 'bold 26px Changa, sans-serif';
  rbctx.fillText('ROUNDABOUT AHEAD', 256, 154);
  const roundaboutSign = track(finalizeTexture(rbc, maxAnisotropy, 1, 1, true));

  // 17. Police stripe decal
  const [pc, pctx] = createCanvas(256, 64);
  pctx.fillStyle = '#ffffff';
  pctx.fillRect(0, 0, 256, 64);
  pctx.fillStyle = '#1d4ed8';
  pctx.fillRect(0, 18, 256, 28);
  pctx.fillStyle = '#ffffff';
  pctx.textAlign = 'center';
  pctx.textBaseline = 'middle';
  pctx.font = 'bold 22px Cairo, sans-serif';
  pctx.fillText('شرطة · POLICE', 128, 33);
  const policeStripe = track(finalizeTexture(pc, maxAnisotropy, 1, 1, true));

  // 18. Cockpit instrument cluster texture
  const [ic, ictx] = createCanvas(512, 180);
  ictx.fillStyle = '#0d1117';
  ictx.fillRect(0, 0, 512, 180);
  ictx.strokeStyle = '#334155';
  ictx.lineWidth = 6;
  ictx.strokeRect(4, 4, 504, 172);
  // Left RPM dial
  ictx.beginPath();
  ictx.arc(140, 96, 62, Math.PI * 0.75, Math.PI * 2.25);
  ictx.strokeStyle = '#f59e0b';
  ictx.lineWidth = 8;
  ictx.stroke();
  ictx.fillStyle = '#cbd5e1';
  ictx.font = 'bold 20px Changa, sans-serif';
  ictx.textAlign = 'center';
  ictx.fillText('RPM', 140, 130);
  // Right Speed dial
  ictx.beginPath();
  ictx.arc(372, 96, 62, Math.PI * 0.75, Math.PI * 2.25);
  ictx.strokeStyle = '#38bdf8';
  ictx.lineWidth = 8;
  ictx.stroke();
  ictx.fillText('KM/H', 372, 130);
  // Center info
  ictx.fillStyle = '#facc15';
  ictx.font = 'bold 28px Cairo, sans-serif';
  ictx.fillText('على الخط', 256, 92);
  ictx.fillStyle = '#4ade80';
  ictx.font = 'bold 18px Changa, sans-serif';
  ictx.fillText('P · TAXI', 256, 128);
  const dashboardTex = track(finalizeTexture(ic, maxAnisotropy, 1, 1, true));

  const makeCitySign = (ar: string, he: string, en: string, distanceKm: number, isArrival = false) => {
    const [c, ctx] = createCanvas(512, 224);
    ctx.fillStyle = isArrival ? '#14532d' : '#0f5c3a';
    ctx.fillRect(0, 0, 512, 224);
    ctx.strokeStyle = '#f5f2eb';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 492, 204);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (isArrival) {
      ctx.fillStyle = '#f5f2eb';
      ctx.font = 'bold 46px Cairo, sans-serif';
      ctx.fillText(`أهلاً بكم في ${ar}`, 256, 64);
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 34px Arial, sans-serif';
      ctx.fillText(`ברוכים הבאים ל${he}`, 256, 122);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 28px Changa, sans-serif';
      ctx.fillText(`Welcome to ${en}`, 256, 174);
    } else {
      ctx.fillStyle = '#f5f2eb';
      ctx.font = 'bold 48px Cairo, sans-serif';
      ctx.fillText(`← ${ar}`, 256, 60);
      ctx.fillStyle = '#e5e7eb';
      ctx.font = 'bold 34px Arial, sans-serif';
      ctx.fillText(`${he}`, 256, 114);
      ctx.fillStyle = '#f4c542';
      ctx.font = 'bold 30px Changa, sans-serif';
      ctx.fillText(`${en}  ·  ${distanceKm} km`, 256, 170);
    }
    return track(finalizeTexture(c, maxAnisotropy, 1, 1, true));
  };

  const makeBillboard = (index: number, city: 'qalqilya' | 'nablus' | 'general' = 'general') => {
    const list =
      city === 'qalqilya'
        ? QALQILYA_BILLBOARDS
        : city === 'nablus'
          ? NABLUS_BILLBOARDS
          : GENERAL_BILLBOARDS;
    const b = list[index % list.length];
    const [c, ctx] = createCanvas(512, 220);
    ctx.fillStyle = b.bg;
    ctx.fillRect(0, 0, 512, 220);
    ctx.strokeStyle = b.accent;
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, 492, 200);
    // Subtle decorative corner accents
    ctx.fillStyle = b.accent;
    ctx.fillRect(10, 10, 492, 16);
    ctx.fillStyle = b.accent;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = b.title.length > 20 ? 'bold 38px Cairo, sans-serif' : 'bold 46px Cairo, sans-serif';
    ctx.fillText(b.title, 256, 92);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 26px Cairo, sans-serif';
    ctx.fillText(b.sub, 256, 152);
    return track(finalizeTexture(c, maxAnisotropy, 1, 1, true));
  };

  const makeCustomSign = (
    title: string,
    sub: string,
    bg: string,
    accent: string,
    textColor = '#f8fafc',
  ) => {
    const [c, ctx] = createCanvas(640, 200);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 640, 200);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 640, 14);
    ctx.fillRect(0, 186, 640, 14);
    ctx.strokeStyle = textColor;
    ctx.lineWidth = 4;
    ctx.strokeRect(12, 22, 616, 156);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = accent;
    ctx.font = title.length > 20 ? 'bold 44px Cairo, sans-serif' : 'bold 54px Cairo, sans-serif';
    ctx.fillText(title, 320, 78);
    ctx.fillStyle = textColor;
    ctx.font = 'bold 25px Cairo, sans-serif';
    ctx.fillText(sub, 320, 140);
    return track(finalizeTexture(c, maxAnisotropy, 1, 1, true));
  };

  const makeNamedRoundaboutSign = (arName: string, enName = 'Roundabout') => {
    const [c, ctx] = createCanvas(512, 192);
    ctx.fillStyle = '#14532d';
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 492, 172);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 50px Cairo, sans-serif';
    ctx.fillText(`⟳ ${arName}`, 256, 70);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 28px Changa, sans-serif';
    ctx.fillText(enName, 256, 136);
    return track(finalizeTexture(c, maxAnisotropy, 1, 1, true));
  };

  const makeLicensePlate = (digits: string, styleOrElectric: boolean | LicensePlateStyle = false) => {
    const style: LicensePlateStyle =
      typeof styleOrElectric === 'boolean'
        ? styleOrElectric
          ? 'pal_ev'
          : 'pal_green'
        : styleOrElectric;
    const [c, ctx] = createCanvas(320, 80);

    const palette: Record<
      LicensePlateStyle,
      { bg: string; strip: string; border: string; badge: string; badgeColor: string; text: string }
    > = {
      pal_green: {
        bg: '#f4f4f1',
        strip: '#15803d',
        border: '#166534',
        badge: 'P',
        badgeColor: '#ffffff',
        text: '#14532d',
      },
      pal_taxi: {
        bg: '#15803d',
        strip: '#0a0a0a',
        border: '#dcfce7',
        badge: 'P',
        badgeColor: '#ffffff',
        text: '#ffffff',
      },
      pal_ev: {
        bg: '#e0f2fe',
        strip: '#0284c7',
        border: '#0369a1',
        badge: 'EV',
        badgeColor: '#ffffff',
        text: '#0c4a6e',
      },
      vip_black: {
        bg: '#111318',
        strip: '#d97706',
        border: '#f59e0b',
        badge: 'VIP',
        badgeColor: '#111318',
        text: '#fde047',
      },
    };

    const p = palette[style];
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, 320, 80);

    const isTaxiFlag = style === 'pal_taxi';
    if (isTaxiFlag) {
      // Draw Palestinian flag inside left strip
      const fx = 4;
      const fy = 4;
      const fw = 64;
      const fh = 72;
      const bandH = fh / 3;
      ctx.fillStyle = '#0a0a0a';
      ctx.fillRect(fx, fy, fw, bandH);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(fx, fy + bandH, fw, bandH);
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(fx, fy + bandH * 2, fw, bandH);
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + 32, fy + fh / 2);
      ctx.lineTo(fx, fy + fh);
      ctx.closePath();
      ctx.fill();
      // Crisp divider separating flag from green number area
      ctx.fillStyle = '#dcfce7';
      ctx.fillRect(fx + fw, 0, 3, 80);
    } else {
      ctx.fillStyle = p.strip;
      ctx.fillRect(0, 0, 56, 80);
    }

    ctx.strokeStyle = p.border;
    ctx.lineWidth = 5;
    ctx.strokeRect(2.5, 2.5, 315, 75);

    // Subtle mounting bolts
    ctx.fillStyle =
      style === 'vip_black' ? '#78716c' : isTaxiFlag ? '#e2e8f0' : '#9ca3af';
    const boltLeftX = isTaxiFlag ? 82 : 72;
    for (const [bx, by] of [
      [boltLeftX, 16],
      [300, 16],
      [boltLeftX, 64],
      [300, 64],
    ]) {
      ctx.beginPath();
      ctx.arc(bx, by, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!isTaxiFlag) {
      ctx.fillStyle = p.badgeColor;
      ctx.font = 'bold 26px Changa, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.badge, 28, 42);
    }

    const cleanText = (digits || '6-1234-P').trim().slice(0, 10).toUpperCase();
    ctx.fillStyle = p.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = cleanText.length > 8 ? 'bold 30px Changa, sans-serif' : 'bold 38px Changa, sans-serif';
    ctx.fillText(cleanText, isTaxiFlag ? 194 : 188, 43);
    return track(finalizeTexture(c, maxAnisotropy, 1, 1, true));
  };

  const CP_TRILINGUAL_MAP: Record<string, { he: string; en: string }> = {
    حوارة: { he: 'מחסום חווארה', en: 'Huwara Checkpoint' },
    زعترا: { he: 'מחסום זעתרה (תפוח)', en: 'Za\'tara Checkpoint' },
    'بيت إيبا': { he: 'מחסום בית איבא', en: 'Beit Iba Checkpoint' },
    'دير شرف': { he: 'מחסום דיר שרף', en: 'Deir Sharaf Checkpoint' },
    جبارة: { he: 'מחסום ג\'בארה', en: 'Jubara Checkpoint' },
    عناب: { he: 'מחסום ענב', en: 'Anab Checkpoint' },
    الجلمة: { he: 'מחסום ג\'למה', en: 'Al-Jalameh Checkpoint' },
    قلنديا: { he: 'מחסום קלנדיה', en: 'Qalandia Checkpoint' },
    الكونتينر: { he: 'מחסום הקונטיינר', en: 'Container Checkpoint' },
    تياسير: { he: 'מחסום תיאסיר', en: 'Tayasir Checkpoint' },
    الحمرا: { he: 'מחסום חמרה', en: 'Hamra Checkpoint' },
    'بيت إيل': { he: 'מחסום בית אל (DCO)', en: 'Beit El / DCO Checkpoint' },
    عطارة: { he: 'מחסום עטרה', en: 'Atara Checkpoint' },
    'النبي إلياس': { he: 'מחסום נבי אליאס', en: 'Nabi Ilyas Checkpoint' },
    'رأس عطية': { he: 'מחסום ראס עטיה', en: 'Ras Atiya Checkpoint' },
    الظاهرية: { he: 'מחסום דהריה', en: 'Ad-Dhahiriya Checkpoint' },
    حلحول: { he: 'מחסום חלחול', en: 'Halhul Checkpoint' },
    العروب: { he: 'מחסום אל-ערוב', en: 'Al-Arroub Checkpoint' },
    'قبة راحيل': { he: 'מעבר רחל', en: 'Bethlehem 300 Checkpoint' },
    شعفاط: { he: 'מחסום שועפאט', en: 'Shuafat Checkpoint' },
    مادما: { he: 'מחסום מאדמא', en: 'Madama Checkpoint' },
    عزون: { he: 'מחסום עזון', en: 'Azzun Checkpoint' },
    عنبتا: { he: 'מחסום ענבתא', en: 'Anabta Checkpoint' },
    الباذان: { he: 'מחסום אל-בדאן', en: 'Al-Badhan Checkpoint' },
  };

  const makeNamedCheckpointSign = (arName: string, isOpen = false) => {
    const [c, ctx] = createCanvas(576, 208);
    ctx.fillStyle = isOpen ? '#15803d' : '#991b1b';
    ctx.fillRect(0, 0, 576, 208);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 556, 188);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let heLabel = isOpen ? 'מחסום פתוח — נסיעה חופשית' : 'מחסום — עצור לביקורת';
    let enLabel = isOpen ? 'OPEN CHECKPOINT · FREE PASS' : 'CHECKPOINT · STOP FOR CHECK';
    for (const [key, val] of Object.entries(CP_TRILINGUAL_MAP)) {
      if (arName.includes(key)) {
        heLabel = isOpen ? `${val.he} · פתוח` : `${val.he} · עצור`;
        enLabel = isOpen ? `${val.en} · OPEN` : `${val.en} · STOP`;
        break;
      }
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 50px Cairo, sans-serif';
    ctx.fillText(isOpen ? `${arName} (مفتوح)` : arName, 288, 56);
    ctx.fillStyle = isOpen ? '#bbf7d0' : '#fde68a';
    ctx.font = 'bold 31px Arial, sans-serif';
    ctx.fillText(heLabel, 288, 118);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px Changa, sans-serif';
    ctx.fillText(enLabel, 288, 168);
    return track(finalizeTexture(c, maxAnisotropy, 1, 1, true));
  };

  const HE_VILLAGE_MAP: Record<string, { he: string; en: string }> = {
    بورين: { he: 'בורין', en: 'Burin' },
    بيتا: { he: 'ביתא', en: 'Beita' },
    اللبن: { he: 'אל-לובן', en: 'Al-Lubban' },
    ترمسعيا: { he: 'תורמוס עיא', en: 'Turmus Ayya' },
    بيرزيت: { he: 'ביר זית', en: 'Birzeit' },
    سبسطية: { he: 'סבסטיה', en: 'Sebastia' },
    بزاريا: { he: 'בזאריה', en: 'Bizzariya' },
    سيلة: { he: 'סילת א-דהר', en: 'Silat ad-Dhahr' },
    عرابة: { he: 'עראבה', en: 'Arraba' },
    قباطية: { he: 'קבאטיה', en: 'Qabatiya' },
    عنبتا: { he: 'ענבתא', en: 'Anabta' },
    رامين: { he: 'ראמין', en: 'Ramin' },
    بلعا: { he: 'בלעא', en: 'Bal\'a' },
    صرة: { he: 'צרה', en: 'Sarra' },
    جيت: { he: 'ג\'ית', en: 'Jit' },
    عزون: { he: 'עזון', en: 'Azzun' },
    حوارة: { he: 'חוארה', en: 'Huwara' },
    سلفيت: { he: 'סלפית', en: 'Salfit' },
    بديا: { he: 'בדיא', en: 'Biddya' },
    يعبد: { he: 'יעבד', en: 'Ya\'bad' },
    علار: { he: 'עלאר', en: 'Illar' },
    فرعون: { he: 'פרעון', en: 'Far\'un' },
    حبلة: { he: 'חבלה', en: 'Habla' },
    روابي: { he: 'רואבי', en: 'Rawabi' },
    سنجل: { he: 'סינג\'יל', en: 'Sinjil' },
    عصيرة: { he: 'עסירה', en: 'Asira' },
    'بيت إيبا': { he: 'בית איבא', en: 'Beit Iba' },
    'نور شمس': { he: 'נור א-שמס', en: 'Nur Shams' },
    'النبي إلياس': { he: 'נבי אליאס', en: 'Nabi Ilyas' },
    'دير استيا': { he: 'דיר איסתיא', en: 'Deir Istiya' },
    'كفر قدوم': { he: 'כפר קדום', en: 'Kafr Qaddum' },
    شوفة: { he: 'שופה', en: 'Shufa' },
    'دير الغصون': { he: 'דיר אל-גוסון', en: 'Deir al-Ghusun' },
    شويكة: { he: 'שוויקה', en: 'Shweika' },
    'باقة الشرقية': { he: 'באקה א-שרקיה', en: 'Baqa ash-Sharqiyya' },
    'كفر جمال': { he: 'כפר ג\'מאל', en: 'Kafr Jamal' },
    'كفر ثلث': { he: 'כפר תולת\'', en: 'Kafr Thulth' },
    الراس: { he: 'א-ראס', en: 'Al-Ras' },
    حلحول: { he: 'חלחול', en: 'Halhul' },
    يطا: { he: 'יטא', en: 'Yatta' },
    دورا: { he: 'דורא', en: 'Dura' },
    الظاهرية: { he: 'דהריה', en: 'Ad-Dhahiriya' },
    'بيت أمر': { he: 'בית אומר', en: 'Beit Ummar' },
    العروب: { he: 'אל-ערוב', en: 'Al-Arroub' },
    سعير: { he: 'סעיר', en: 'Sa\'ir' },
    'بني نعيم': { he: 'בני נעים', en: 'Bani Na\'im' },
    الخضر: { he: 'אל-ח\'דר', en: 'Al-Khader' },
    'بيت جالا': { he: 'בית ג\'אלא', en: 'Beit Jala' },
    'بيت ساحور': { he: 'בית סאחור', en: 'Beit Sahour' },
    تقوع: { he: 'תקוע', en: 'Tuqu\'' },
    طمون: { he: 'טמון', en: 'Tammun' },
    عقابا: { he: 'עקאבא', en: 'Aqaba' },
    الفارعة: { he: 'פארעה', en: 'Al-Far\'a' },
    الباذان: { he: 'אל-בדאן', en: 'Al-Badhan' },
    تياسير: { he: 'תיאסיר', en: 'Tayasir' },
    العوجا: { he: 'עוג\'א', en: 'Al-Auja' },
    اريحا: { he: 'יריחו', en: 'Jericho' },
    أريحا: { he: 'יריחו', en: 'Jericho' },
    'بيت لحم': { he: 'בית לחם', en: 'Bethlehem' },
    الخليل: { he: 'חברון', en: 'Hebron' },
    طوباس: { he: 'טובאס', en: 'Tubas' },
    نابلس: { he: 'שכם', en: 'Nablus' },
    'رام الله': { he: 'רמאללה', en: 'Ramallah' },
    جنين: { he: 'ג\'נין', en: 'Jenin' },
    طولكرم: { he: 'טולכרם', en: 'Tulkarm' },
    قلقيلية: { he: 'קלקיליה', en: 'Qalqilya' },
  };

  const makeSideRoadSign = (arName: string) => {
    const [c, ctx] = createCanvas(544, 208);
    ctx.fillStyle = '#0f5c3a';
    ctx.fillRect(0, 0, 544, 208);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 524, 188);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let heName = 'צומת';
    let enName = 'Junction';
    for (const [key, val] of Object.entries(HE_VILLAGE_MAP)) {
      if (arName.includes(key)) {
        heName = val.he;
        enName = val.en;
        break;
      }
    }
    if (arName.includes('مغلق')) {
      heName = `${heName} · סגור`;
      enName = `${enName} · CLOSED`;
    }
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 46px Cairo, sans-serif';
    ctx.fillText(`↰  ${arName}`, 272, 54);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px Arial, sans-serif';
    ctx.fillText(heName, 272, 114);
    ctx.fillStyle = '#bbf7d0';
    ctx.font = 'bold 26px Changa, sans-serif';
    ctx.fillText(enName, 272, 168);
    return track(finalizeTexture(c, maxAnisotropy, 1, 1, true));
  };

  const makeDistanceGantrySign = (ar: string, he: string, en: string, km: number) => {
    const [c, ctx] = createCanvas(640, 224);
    ctx.fillStyle = '#0b5d3b';
    ctx.fillRect(0, 0, 640, 224);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 620, 204);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(508, 22, 106, 180);
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 54px Changa, sans-serif';
    ctx.fillText(String(km), 561, 92);
    ctx.font = 'bold 24px Cairo, sans-serif';
    ctx.fillText('كم · KM', 561, 146);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px Cairo, sans-serif';
    ctx.fillText(`↑ ${ar}`, 484, 62);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 34px Arial, sans-serif';
    ctx.fillText(he, 484, 120);
    ctx.fillStyle = '#d1fae5';
    ctx.font = 'bold 26px Changa, sans-serif';
    ctx.fillText(`${en}  ·  ${km} km`, 484, 174);
    return track(finalizeTexture(c, maxAnisotropy, 1, 1, true));
  };

  const makeCitySkylineTexture = (isNight: boolean, seed = 1) => {
    const [c, ctx] = createCanvas(1024, 300);
    ctx.clearRect(0, 0, 1024, 300);
    let rng = (seed * 9301 + 49297) % 233280;
    const rand = () => {
      rng = (rng * 9301 + 49297) % 233280;
      return rng / 233280;
    };

    // Distant hazy ridge behind the city buildings
    ctx.fillStyle = isNight ? 'rgba(26, 36, 56, 0.78)' : 'rgba(138, 152, 166, 0.65)';
    ctx.beginPath();
    ctx.moveTo(0, 300);
    for (let x = 0; x <= 1024; x += 32) {
      const hillY = 178 - Math.sin((x / 1024) * Math.PI) * 58 - Math.sin(x * 0.015 + seed) * 18;
      ctx.lineTo(x, hillY);
    }
    ctx.lineTo(1024, 300);
    ctx.closePath();
    ctx.fill();

    // Terraced Palestinian limestone apartment buildings climbing the hillside
    const layers = [
      { yBase: 222, color: isNight ? '#1f293b' : '#b7b3a8', hMin: 28, hMax: 68, step: 26 },
      { yBase: 256, color: isNight ? '#172030' : '#cfc9bc', hMin: 34, hMax: 84, step: 30 },
      { yBase: 292, color: isNight ? '#111827' : '#ded6c6', hMin: 28, hMax: 66, step: 34 },
    ];

    layers.forEach((layer, lIdx) => {
      for (let x = 18; x < 996; x += layer.step + Math.floor(rand() * 14)) {
        const edgeFade = Math.sin((x / 1024) * Math.PI);
        if (edgeFade < 0.14) continue;
        const bw = 20 + Math.floor(rand() * 28);
        const bh = Math.round((layer.hMin + rand() * (layer.hMax - layer.hMin)) * (0.55 + edgeFade * 0.62));
        const by = layer.yBase - bh - Math.round(edgeFade * 26);

        ctx.fillStyle = layer.color;
        ctx.fillRect(x, by, bw, layer.yBase - by + 60);

        // Subtle roof parapet + rooftop water tanks typical of West Bank skylines
        ctx.fillStyle = isNight ? '#283448' : '#e9e2d5';
        ctx.fillRect(x - 1, by - 3, bw + 2, 4);
        if (rand() > 0.55) {
          ctx.fillStyle = isNight ? '#334155' : '#9ca3af';
          ctx.fillRect(x + 4, by - 9, 5, 6);
          if (rand() > 0.5) ctx.fillRect(x + 12, by - 9, 5, 6);
        }

        // Iconic glowing warm apartment windows at night / subtle dark openings by day
        const winColor = isNight ? 'rgba(253, 224, 130, 0.88)' : 'rgba(62, 68, 76, 0.34)';
        for (let wx = x + 4; wx < x + bw - 6; wx += 7) {
          for (let wy = by + 7; wy < by + bh - 6; wy += 9) {
            if (!isNight || rand() > 0.42) {
              ctx.fillStyle = winColor;
              ctx.fillRect(wx, wy, 4, 5);
            }
          }
        }

        // Mosque dome + slender minaret landmarks on upper skyline ridge
        if (lIdx === 1 && rand() > 0.84) {
          const mx = x + bw * 0.5;
          // Dome
          ctx.fillStyle = isNight ? '#8a7335' : '#e0b84c';
          ctx.beginPath();
          ctx.arc(mx, by - 2, 12, Math.PI, 0);
          ctx.fill();
          // Minaret tower beside dome
          ctx.fillStyle = layer.color;
          ctx.fillRect(mx + 14, by - 46, 6, 48);
          ctx.fillStyle = isNight ? '#d6be6b' : '#f2c94c';
          ctx.beginPath();
          ctx.moveTo(mx + 17, by - 60);
          ctx.lineTo(mx + 13, by - 46);
          ctx.lineTo(mx + 21, by - 46);
          ctx.closePath();
          ctx.fill();
        }
      }
    });

    // Lower soft atmospheric mist fade so skyline base blends seamlessly into terrain
    const mist = ctx.createLinearGradient(0, 238, 0, 300);
    mist.addColorStop(0, 'rgba(0,0,0,0)');
    mist.addColorStop(1, isNight ? 'rgba(13, 20, 33, 0.92)' : 'rgba(182, 178, 166, 0.65)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, 238, 1024, 62);

    const tex = track(finalizeTexture(c, maxAnisotropy, 1, 1, true));
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  };

  const [pkc, pkctx] = createCanvas(512, 160);
  pkctx.fillStyle = '#0f766e';
  pkctx.fillRect(0, 0, 512, 160);
  pkctx.strokeStyle = '#facc15';
  pkctx.lineWidth = 10;
  pkctx.strokeRect(10, 10, 492, 140);
  pkctx.fillStyle = '#ffffff';
  pkctx.textAlign = 'center';
  pkctx.textBaseline = 'middle';
  pkctx.font = 'bold 44px Cairo, sans-serif';
  pkctx.fillText('موقف ركاب — قف للتحميل', 256, 62);
  pkctx.fillStyle = '#fde047';
  pkctx.font = 'bold 24px Changa, sans-serif';
  pkctx.fillText('PICKUP STOP · خدمة سرفيس', 256, 116);
  const pickupSign = track(finalizeTexture(pkc, maxAnisotropy, 1, 1, true));

  const makeSpeedLimitSign = (limitKmh: number) => {
    const [c, ctx] = createCanvas(512, 512);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 512, 512);
    // Bold reflective highway red ring
    ctx.beginPath();
    ctx.arc(256, 256, 224, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 48;
    ctx.strokeStyle = '#dc2626';
    ctx.stroke();

    ctx.fillStyle = '#111827';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 195px Changa, sans-serif';
    ctx.fillText(String(limitKmh), 256, 240);
    ctx.fillStyle = '#374151';
    ctx.font = 'bold 42px Cairo, sans-serif';
    ctx.fillText('كم/س', 256, 372);
    return track(finalizeTexture(c, maxAnisotropy, 1, 1, true));
  };

  const [crc, crctx] = createCanvas(512, 220);
  crctx.fillStyle = '#991b1b';
  crctx.fillRect(0, 0, 512, 220);
  crctx.strokeStyle = '#ffffff';
  crctx.lineWidth = 10;
  crctx.strokeRect(10, 10, 492, 200);
  // Diagonal hazard stripe strip along bottom
  crctx.fillStyle = '#facc15';
  crctx.fillRect(10, 172, 492, 34);
  crctx.fillStyle = '#111827';
  for (let x = -10; x < 520; x += 48) {
    crctx.beginPath();
    crctx.moveTo(x, 206);
    crctx.lineTo(x + 22, 206);
    crctx.lineTo(x + 38, 172);
    crctx.lineTo(x + 16, 172);
    crctx.closePath();
    crctx.fill();
  }
  crctx.fillStyle = '#ffffff';
  crctx.textAlign = 'center';
  crctx.textBaseline = 'middle';
  crctx.font = 'bold 58px Cairo, sans-serif';
  crctx.fillText('طريق مغلق', 256, 68);
  crctx.fillStyle = '#fef08a';
  crctx.font = 'bold 28px Changa, sans-serif';
  crctx.fillText('CLOSED · طريق مسكر · סגור', 256, 134);
  const closedRoadSign = track(finalizeTexture(crc, maxAnisotropy, 1, 1, true));

  const makeComplexSign = (cityName: string) => {
    const isQalqilya = cityName.includes('قلقيلية');
    const [c, ctx] = createCanvas(640, 200);
    ctx.fillStyle = isQalqilya ? '#0b3d2e' : '#0f2942';
    ctx.fillRect(0, 0, 640, 200);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, 640, 14);
    ctx.fillRect(0, 186, 640, 14);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(12, 22, 616, 156);
    ctx.fillStyle = '#fde047';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 48px Cairo, sans-serif';
    ctx.fillText(isQalqilya ? 'كراج قلقيلية — كراج الحديقة' : `مجمع ${cityName} المركزي`, 320, 78);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 23px Cairo, sans-serif';
    ctx.fillText(
      isQalqilya
        ? 'كراج كبير · حديقة الحيوانات الوطنية · سوبر ماركت الفردوس'
        : 'مكتب السرفيس والتكاسي · CENTRAL TERMINAL',
      320,
      140,
    );
    return track(finalizeTexture(c, maxAnisotropy, 1, 1, true));
  };

  const makeTunnelSign = (arName: string, lengthMeters: number) => {
    const [c, ctx] = createCanvas(640, 200);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 640, 200);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 620, 180);
    // Yellow amber chevron bar on top
    ctx.fillStyle = '#eab308';
    ctx.fillRect(14, 14, 612, 26);
    ctx.fillStyle = '#111827';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 20px Changa, sans-serif';
    ctx.fillText(`↑  TUNNEL · 5.2m · ${lengthMeters}m  ↑`, 320, 28);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 50px Cairo, sans-serif';
    ctx.fillText(arName, 320, 88);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 28px Arial, sans-serif';
    ctx.fillText('מנהרה הררית · أشعل الأضواء', 320, 148);
    return track(finalizeTexture(c, maxAnisotropy, 1, 1, true));
  };

  return {
    asphalt,
    asphaltBump,
    dirt,
    terrain,
    limestone,
    checkerStrip,
    barrierStripes,
    curbStripes,
    speedBump,
    taxiRoofSign,
    contactShadow,
    fuelSign,
    evSign,
    stationSign,
    checkpointSign,
    detourSign,
    roundaboutSign,
    closedRoadSign,
    policeStripe,
    dashboardTex,
    pickupSign,
    makeCitySkylineTexture,
    makeDistanceGantrySign,
    makeTunnelSign,
    makeCitySign,
    makeComplexSign,
    makeNamedCheckpointSign,
    makeSideRoadSign,
    makeSpeedLimitSign,
    makeNamedRoundaboutSign,
    makeCustomSign,
    makeBillboard,
    makeLicensePlate,
    dispose: () => {
      created.forEach((t) => t.dispose());
    },
  };
}
