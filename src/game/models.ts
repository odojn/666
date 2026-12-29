import * as THREE from 'three';
import { attachGlbInto } from './glbAssets';
import { TexturePack } from './textures';
import { CityId, VehicleSpec, WindshieldCharmId } from './types';

export interface PlayerTaxiRig {
  root: THREE.Group;
  body: THREE.Group;
  wheels: THREE.Object3D[];
  frontSteerPivots: THREE.Object3D[];
  headlightMats: THREE.MeshStandardMaterial[];
  brakeLightMats: THREE.MeshStandardMaterial[];
  roofSignMat: THREE.MeshStandardMaterial;
  plateMat: THREE.MeshStandardMaterial;
  headlightBeamLeft: THREE.Mesh;
  headlightBeamRight: THREE.Mesh;
  shadowPlane: THREE.Mesh;
  cockpitGroup: THREE.Group;
  steeringWheel: THREE.Group;
  charmPivot: THREE.Group;
  charmHolder: THREE.Group;
  halfWidth: number;
  halfLength: number;
}

function createWheel(radius: number, width: number, rimColor = 0xcad0d6): THREE.Group {
  const wheel = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x16181d,
    roughness: 0.9,
    metalness: 0.05,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: rimColor,
    roughness: 0.22,
    metalness: 0.88,
  });
  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, width, 18),
    tireMat,
  );
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  wheel.add(tire);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.64, radius * 0.64, width + 0.025, 12),
    rimMat,
  );
  hub.rotation.z = Math.PI / 2;
  wheel.add(hub);

  const spokeMat = new THREE.MeshStandardMaterial({
    color: 0x2f343a,
    roughness: 0.35,
    metalness: 0.65,
  });
  for (let i = 0; i < 5; i++) {
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.045, radius * 0.11, radius * 1.15),
      spokeMat,
    );
    spoke.rotation.x = (i * Math.PI) / 5;
    wheel.add(spoke);
  }
  return wheel;
}

export function buildWindshieldCharm(charmId: WindshieldCharmId): THREE.Group {
  const g = new THREE.Group();
  if (charmId === 'none') return g;

  // Fine hanging cord from rearview mirror stem downward (-Y)
  const cordMat = new THREE.MeshStandardMaterial({
    color: charmId === 'olive_tasbih' || charmId === 'pine_fresh' ? 0x2f3b32 : 0xd4a34c,
    roughness: 0.78,
  });
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.14, 6), cordMat);
  cord.position.set(0, -0.07, 0);
  g.add(cord);

  if (charmId === 'olive_tasbih') {
    const beadMat = new THREE.MeshStandardMaterial({ color: 0x8b5e34, roughness: 0.55, metalness: 0.08 });
    const beadGeo = new THREE.SphereGeometry(0.011, 8, 8);
    // Oval hanging loop of olive-wood prayer beads
    for (let i = 0; i < 12; i++) {
      const t = (i / 12) * Math.PI * 2;
      const b = new THREE.Mesh(beadGeo, beadMat);
      b.position.set(Math.sin(t) * 0.032, -0.155 + Math.cos(t) * 0.05, 0);
      g.add(b);
    }
    const tassel = new THREE.Mesh(
      new THREE.ConeGeometry(0.016, 0.055, 8),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 }),
    );
    tassel.position.set(0, -0.23, 0);
    tassel.rotation.x = Math.PI;
    g.add(tassel);
  } else if (charmId === 'kuffiyeh_charm') {
    // Black-white checkerboard kuffiyeh diamond charm with red fringe!
    const kc = document.createElement('canvas');
    kc.width = 64;
    kc.height = 64;
    const kctx = kc.getContext('2d')!;
    kctx.fillStyle = '#f8fafc';
    kctx.fillRect(0, 0, 64, 64);
    kctx.strokeStyle = '#111827';
    kctx.lineWidth = 4;
    for (let i = -64; i < 128; i += 14) {
      kctx.beginPath();
      kctx.moveTo(i, 0);
      kctx.lineTo(i + 64, 64);
      kctx.stroke();
      kctx.beginPath();
      kctx.moveTo(i + 64, 0);
      kctx.lineTo(i, 64);
      kctx.stroke();
    }
    const kTex = new THREE.CanvasTexture(kc);
    kTex.colorSpace = THREE.SRGBColorSpace;
    const charm = new THREE.Mesh(
      new THREE.BoxGeometry(0.072, 0.088, 0.014),
      new THREE.MeshStandardMaterial({ map: kTex, roughness: 0.82 }),
    );
    charm.position.set(0, -0.17, 0);
    g.add(charm);
    const fringe = new THREE.Mesh(
      new THREE.BoxGeometry(0.076, 0.022, 0.014),
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 }),
    );
    fringe.position.set(0, -0.222, 0);
    g.add(fringe);
    const redTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.078, 0.012, 0.016),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.72 }),
    );
    redTrim.position.set(0, -0.212, 0);
    g.add(redTrim);
  } else if (charmId === 'evil_eye') {
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.044, 0.014, 18),
      new THREE.MeshPhysicalMaterial({ color: 0x0c4a6e, roughness: 0.14, clearcoat: 1.0 }),
    );
    disc.rotation.x = Math.PI * 0.5;
    disc.position.set(0, -0.168, 0);
    g.add(disc);
    const whiteRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 0.016, 16),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.18 }),
    );
    whiteRing.rotation.x = Math.PI * 0.5;
    whiteRing.position.set(0, -0.168, 0);
    g.add(whiteRing);
    const iris = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.018, 16),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.12 }),
    );
    iris.rotation.x = Math.PI * 0.5;
    iris.position.set(0, -0.168, 0);
    g.add(iris);
    const pupil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0085, 0.0085, 0.02, 12),
      new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.1 }),
    );
    pupil.rotation.x = Math.PI * 0.5;
    pupil.position.set(0, -0.168, 0);
    g.add(pupil);
  } else if (charmId === 'crescent_star') {
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0x78350f,
      emissiveIntensity: 0.3,
      metalness: 0.92,
      roughness: 0.2,
    });
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.011, 10, 20, Math.PI * 1.48), goldMat);
    arc.position.set(0, -0.17, 0);
    arc.rotation.z = Math.PI * 0.42;
    g.add(arc);
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.015, 0), goldMat);
    star.position.set(0.018, -0.172, 0);
    g.add(star);
  } else if (charmId === 'pine_fresh') {
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.85 });
    const t1 = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.048, 8), pineMat);
    t1.position.set(0, -0.145, 0);
    g.add(t1);
    const t2 = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.056, 8), pineMat);
    t2.position.set(0, -0.18, 0);
    g.add(t2);
    const trunk = new THREE.Mesh(
      new THREE.BoxGeometry(0.016, 0.024, 0.016),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }),
    );
    trunk.position.set(0, -0.215, 0);
    g.add(trunk);
  } else if (charmId === 'gold_medal') {
    const medalMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0x92400e,
      emissiveIntensity: 0.28,
      metalness: 0.94,
      roughness: 0.18,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.008, 10, 20), medalMat);
    ring.position.set(0, -0.172, 0);
    g.add(ring);
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.01, 20), medalMat);
    face.rotation.x = Math.PI * 0.5;
    face.position.set(0, -0.172, 0);
    g.add(face);
    const ribbon = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.045, 0.008),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.72 }),
    );
    ribbon.position.set(0, -0.125, 0);
    g.add(ribbon);
  }

  return g;
}

function buildCockpitInterior(textures: TexturePack): {
  cockpitGroup: THREE.Group;
  steeringWheel: THREE.Group;
  charmPivot: THREE.Group;
  charmHolder: THREE.Group;
} {
  const cockpitGroup = new THREE.Group();
  cockpitGroup.visible = false;

  const dashMat = new THREE.MeshStandardMaterial({ color: 0x16191f, roughness: 0.82, metalness: 0.1 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x2b313c, roughness: 0.5, metalness: 0.35 });
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1c2028, roughness: 0.78 });

  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.34, 0.58), dashMat);
  dash.position.set(0, 1.14, 0.92);
  cockpitGroup.add(dash);

  const hoodLip = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.1, 0.35), trimMat);
  hoodLip.position.set(0, 1.32, 0.84);
  cockpitGroup.add(hoodLip);

  // Instrument cluster (LHD driver at +X facing +Z)
  const cluster = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.15),
    new THREE.MeshBasicMaterial({ map: textures.dashboardTex }),
  );
  cluster.position.set(0.36, 1.24, 0.635);
  cluster.rotation.y = Math.PI;
  cockpitGroup.add(cluster);

  // Center infotainment GPS screen
  const centerScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.15, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x0ea5e9, emissiveIntensity: 0.5 }),
  );
  centerScreen.position.set(0, 1.26, 0.65);
  cockpitGroup.add(centerScreen);

  // Mounted taxi dispatch radio box on dashboard!
  const radioBox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.09), trimMat);
  radioBox.position.set(-0.26, 1.33, 0.74);
  cockpitGroup.add(radioBox);
  const radioLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.02, 0.015),
    new THREE.MeshBasicMaterial({ color: 0x22c55e }),
  );
  radioLed.position.set(-0.22, 1.34, 0.692);
  cockpitGroup.add(radioLed);

  for (const sx of [-0.78, 0.78]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.88, 0.09), pillarMat);
    pillar.position.set(sx, 1.66, 0.85);
    pillar.rotation.z = sx > 0 ? 0.18 : -0.18;
    pillar.rotation.x = -0.35;
    cockpitGroup.add(pillar);
  }

  const topBar = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.09, 0.14), pillarMat);
  topBar.position.set(0, 2.02, 0.68);
  cockpitGroup.add(topBar);

  const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.05), trimMat);
  mirror.position.set(0, 1.88, 0.72);
  cockpitGroup.add(mirror);

  // Pendulum hanging ornament pivot right underneath the rearview mirror!
  const charmPivot = new THREE.Group();
  charmPivot.position.set(0, 1.84, 0.72);
  const charmHolder = new THREE.Group();
  charmHolder.add(buildWindshieldCharm('olive_tasbih'));
  charmPivot.add(charmHolder);
  cockpitGroup.add(charmPivot);

  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(0.36, 1.18, 0.56);
  steeringWheel.rotation.x = -0.35;

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 8, 22), trimMat);
  steeringWheel.add(rim);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 12), dashMat);
  hub.rotation.x = Math.PI / 2;
  steeringWheel.add(hub);
  const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.032, 0.02), trimMat);
  steeringWheel.add(spoke);
  const spokeDown = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.17, 0.02), trimMat);
  spokeDown.position.set(0, -0.08, 0);
  steeringWheel.add(spokeDown);
  const marker = new THREE.Mesh(
    new THREE.BoxGeometry(0.035, 0.05, 0.05),
    new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
  );
  marker.position.set(0, 0.18, 0);
  steeringWheel.add(marker);

  cockpitGroup.add(steeringWheel);

  return { cockpitGroup, steeringWheel, charmPivot, charmHolder };
}

export function buildPlayerTaxi(spec: VehicleSpec, textures: TexturePack): PlayerTaxiRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const isVan = spec.bodyStyle === 'van';
  const isSport = spec.bodyStyle === 'sport';
  const isEv = spec.bodyStyle === 'ev';
  const isSuv = spec.bodyStyle === 'suv';

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: spec.primaryColor,
    roughness: isSport || isEv ? 0.14 : 0.22,
    metalness: isSport || isEv ? 0.56 : 0.3,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.65,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x1e2127,
    roughness: 0.72,
    metalness: 0.28,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: isEv ? 0x38bdf8 : 0xe5ecf2,
    roughness: 0.1,
    metalness: 0.96,
    envMapIntensity: 1.9,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x102030,
    roughness: 0.04,
    metalness: 0.28,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    reflectivity: 1.0,
    envMapIntensity: 2.35,
    opacity: 0.88,
    transparent: true,
  });
  const checkerMat = new THREE.MeshStandardMaterial({
    map: textures.checkerStrip,
    roughness: 0.42,
    metalness: 0.05,
  });

  const width = isVan ? 2.08 : 1.94;
  const length = isVan ? 5.05 : isSport ? 4.5 : 4.62;
  const wheelR = isVan ? 0.39 : 0.35;
  const wheelW = isVan ? 0.27 : 0.25;
  const bodyBaseY = wheelR + 0.09;

  // Main chassis lower body
  const lowerH = isVan ? 0.84 : 0.54;
  const lowerMesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, lowerH, length),
    paintMat,
  );
  lowerMesh.position.y = bodyBaseY + lowerH / 2;
  lowerMesh.castShadow = true;
  lowerMesh.receiveShadow = true;
  body.add(lowerMesh);

  // Subtle tapered hood nose & trunk lip for realistic silhouette
  if (!isVan) {
    const hood = new THREE.Mesh(new THREE.BoxGeometry(width - 0.14, 0.11, 1.3), paintMat);
    hood.position.set(0, bodyBaseY + lowerH + 0.01, length / 2 - 0.78);
    hood.rotation.x = 0.08;
    body.add(hood);
    const trunk = new THREE.Mesh(new THREE.BoxGeometry(width - 0.12, 0.1, 0.88), paintMat);
    trunk.position.set(0, bodyBaseY + lowerH + 0.02, -length / 2 + 0.52);
    body.add(trunk);
  }

  // Wheel arches / fenders & side skirts
  for (const sx of [-1, 1]) {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, length * 0.62), trimMat);
    skirt.position.set(sx * (width / 2 - 0.02), bodyBaseY + 0.04, 0);
    body.add(skirt);

    for (const sz of [isVan ? 1.56 : 1.4, isVan ? -1.52 : -1.36]) {
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(wheelR + 0.08, 0.055, 6, 14, Math.PI),
        trimMat,
      );
      arch.rotation.y = Math.PI / 2;
      arch.position.set(sx * (width / 2 - 0.02), wheelR + 0.02, sz);
      body.add(arch);
    }

    // Door handles
    for (const hz of isVan ? [0.45, -0.55] : [0.3, -0.68]) {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 0.18), chromeMat);
      handle.position.set(sx * (width / 2 + 0.015), bodyBaseY + lowerH - 0.14, hz);
      body.add(handle);
    }
  }

  // Front & rear sculpted bumpers with fog lights
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.28, 0.34), trimMat);
  frontBumper.position.set(0, bodyBaseY + 0.14, length / 2 + 0.02);
  body.add(frontBumper);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.3, 0.3), trimMat);
  rearBumper.position.set(0, bodyBaseY + 0.15, -length / 2 - 0.02);
  body.add(rearBumper);

  const fogMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  for (const sx of [-width / 2 + 0.24, width / 2 - 0.24]) {
    const fog = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.04), fogMat);
    fog.position.set(sx, bodyBaseY + 0.12, length / 2 + 0.18);
    body.add(fog);
  }

  const grille = new THREE.Mesh(new THREE.BoxGeometry(width * 0.48, 0.2, 0.08), chromeMat);
  grille.position.set(0, bodyBaseY + (isVan ? 0.44 : 0.33), length / 2 + 0.04);
  body.add(grille);

  // Checkered taxi strip
  const stripY = bodyBaseY + (isVan ? 0.52 : 0.32);
  const sideStripGeo = new THREE.PlaneGeometry(length * 0.72, 0.14);
  const leftStrip = new THREE.Mesh(sideStripGeo, checkerMat);
  leftStrip.position.set(-width / 2 - 0.015, stripY, 0);
  leftStrip.rotation.y = -Math.PI / 2;
  body.add(leftStrip);
  const rightStrip = new THREE.Mesh(sideStripGeo, checkerMat);
  rightStrip.position.set(width / 2 + 0.015, stripY, 0);
  rightStrip.rotation.y = Math.PI / 2;
  body.add(rightStrip);

  // Cabin with sloped front/rear windshields
  const cabinW = isVan ? width - 0.1 : width - 0.22;
  const cabinH = isVan ? 0.9 : isSport ? 0.52 : 0.58;
  const cabinLen = isVan ? length - 0.75 : isSport ? 2.0 : 2.25;
  const cabinZ = isVan ? -0.15 : -0.18;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(cabinW, cabinH, cabinLen), paintMat);
  cabin.position.set(0, bodyBaseY + lowerH + cabinH / 2 - 0.02, cabinZ);
  cabin.castShadow = true;
  cabin.receiveShadow = true;
  body.add(cabin);

  // Sloped front windshield glass
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(cabinW - 0.14, cabinH + 0.06, 0.08), glassMat);
  frontGlass.position.set(0, cabin.position.y - 0.02, cabinZ + cabinLen / 2 + 0.08);
  frontGlass.rotation.x = isVan ? -0.18 : -0.45;
  body.add(frontGlass);

  // Sloped rear window glass
  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(cabinW - 0.16, cabinH + 0.04, 0.08), glassMat);
  rearGlass.position.set(0, cabin.position.y - 0.01, cabinZ - cabinLen / 2 - 0.06);
  rearGlass.rotation.x = isVan ? 0.12 : 0.36;
  body.add(rearGlass);

  // Side windows + window pillars
  const sideGlassGeo = new THREE.BoxGeometry(0.08, cabinH - 0.14, cabinLen - 0.26);
  for (const sx of [-1, 1]) {
    const sg = new THREE.Mesh(sideGlassGeo, glassMat);
    sg.position.set(sx * (cabinW / 2 - 0.01), cabin.position.y + 0.02, cabinZ);
    body.add(sg);
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.11, cabinH - 0.08, 0.12), trimMat);
    bPillar.position.set(sx * (cabinW / 2 - 0.01), cabin.position.y + 0.01, cabinZ);
    body.add(bPillar);
  }

  // Radio whip antenna on roof!
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.72, 6), trimMat);
  antenna.position.set(0.42, cabin.position.y + cabinH / 2 + 0.34, cabinZ - 0.65);
  antenna.rotation.x = -0.25;
  body.add(antenna);

  if (isSport || isEv) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(width * 0.9, 0.08, 0.28), trimMat);
    wing.position.set(0, bodyBaseY + lowerH + 0.22, -length / 2 + 0.22);
    wing.castShadow = true;
    body.add(wing);
    for (const sx of [-0.55, 0.55]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.12), trimMat);
      strut.position.set(sx, bodyBaseY + lowerH + 0.11, -length / 2 + 0.22);
      body.add(strut);
    }
  }
  if (isEv) {
    const evBar = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.84, 0.055, 0.055),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
    );
    evBar.position.set(0, bodyBaseY + lowerH - 0.04, length / 2 + 0.05);
    body.add(evBar);
  }
  if (isVan) {
    const rack = new THREE.Mesh(new THREE.BoxGeometry(cabinW - 0.2, 0.08, 2.2), chromeMat);
    rack.position.set(0, cabin.position.y + cabinH / 2 + 0.12, -0.85);
    body.add(rack);
  }

  for (const dir of [-1, 1]) {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.16), paintMat);
    mirror.position.set(dir * (width / 2 + 0.1), bodyBaseY + lowerH + 0.12, cabinZ + cabinLen / 2 - 0.22);
    body.add(mirror);
  }

  // Rooftop TAXI sign
  const roofY = cabin.position.y + cabinH / 2;
  const signBase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.34), trimMat);
  signBase.position.set(0, roofY + 0.04, 0.12);
  body.add(signBase);

  const roofSignMat = new THREE.MeshStandardMaterial({
    map: textures.taxiRoofSign,
    emissive: isEv ? 0x38bdf8 : 0xffc633,
    emissiveMap: textures.taxiRoofSign,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.1,
  });
  const signBox = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.24), roofSignMat);
  signBox.position.set(0, roofY + 0.18, 0.12);
  signBox.castShadow = true;
  body.add(signBox);

  const plateTex = textures.makeLicensePlate(
    isEv ? 'EV-2026' : isVan ? '6-4412-P' : isSport ? '6-9081-P' : '6-1234-P',
    isEv,
  );
  const plateMat = new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.45 });
  const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.14), plateMat);
  frontPlate.position.set(0, bodyBaseY + 0.16, length / 2 + 0.2);
  body.add(frontPlate);
  const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.14), plateMat);
  rearPlate.position.set(0, bodyBaseY + 0.36, -length / 2 - 0.18);
  rearPlate.rotation.y = Math.PI;
  body.add(rearPlate);

  const headlightMats: THREE.MeshStandardMaterial[] = [];
  const brakeLightMats: THREE.MeshStandardMaterial[] = [];

  for (const dir of [-1, 1]) {
    const hlMat = new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xfff1b0,
      emissiveIntensity: 0.4,
      roughness: 0.15,
    });
    headlightMats.push(hlMat);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.17, 0.08), hlMat);
    hl.position.set(dir * (width / 2 - 0.3), bodyBaseY + (isVan ? 0.45 : 0.35), length / 2 + 0.04);
    body.add(hl);

    const blMat = new THREE.MeshStandardMaterial({
      color: 0xb91c1c,
      emissive: 0xff2b2b,
      emissiveIntensity: 0.3,
      roughness: 0.25,
    });
    brakeLightMats.push(blMat);
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.08), blMat);
    bl.position.set(dir * (width / 2 - 0.32), bodyBaseY + (isVan ? 0.44 : 0.38), -length / 2 - 0.04);
    body.add(bl);
  }

  // EV/Sport rear LED light bar
  if (isSport || isEv) {
    const barMat = brakeLightMats[0];
    const bar = new THREE.Mesh(new THREE.BoxGeometry(width - 0.38, 0.06, 0.06), barMat);
    bar.position.set(0, bodyBaseY + 0.4, -length / 2 - 0.05);
    body.add(bar);
  }

  const beamGeo = new THREE.ConeGeometry(2.9, 24, 12, 1, true);
  beamGeo.rotateX(-Math.PI / 2);
  beamGeo.translate(0, 0, 12);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfff4c2,
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const headlightBeamLeft = new THREE.Mesh(beamGeo, beamMat);
  headlightBeamLeft.position.set(-0.62, 0.65, length / 2);
  headlightBeamLeft.visible = false;
  root.add(headlightBeamLeft);

  const headlightBeamRight = new THREE.Mesh(beamGeo, beamMat);
  headlightBeamRight.position.set(0.62, 0.65, length / 2);
  headlightBeamRight.visible = false;
  root.add(headlightBeamRight);

  const wheelZFront = isVan ? 1.56 : 1.4;
  const wheelZRear = isVan ? -1.52 : -1.36;
  const wheelX = width / 2 - 0.02;
  const wheels: THREE.Object3D[] = [];
  const frontSteerPivots: THREE.Object3D[] = [];

  for (const dir of [-1, 1]) {
    const fPivot = new THREE.Group();
    fPivot.position.set(dir * wheelX, wheelR, wheelZFront);
    const fWheel = createWheel(wheelR, wheelW, isSport || isEv ? 0xe5e7eb : 0xc0c6cc);
    fPivot.add(fWheel);
    root.add(fPivot);
    frontSteerPivots.push(fPivot);
    wheels.push(fWheel);

    const rWheel = createWheel(wheelR, wheelW, isSport || isEv ? 0xe5e7eb : 0xc0c6cc);
    rWheel.position.set(dir * wheelX, wheelR, wheelZRear);
    root.add(rWheel);
    wheels.push(rWheel);
  }

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(width + 1.4, length + 1.5),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.03;
  root.add(shadowPlane);

  const { cockpitGroup, steeringWheel, charmPivot, charmHolder } = buildCockpitInterior(textures);
  root.add(cockpitGroup);

  if (isSuv) {
    // Load the real 3D Armored Black SUV GLB and hide procedural box hull + duplicate wheels once ready
    const glbWrap = new THREE.Group();
    body.add(glbWrap);
    attachGlbInto(
      'armored_suv',
      glbWrap,
      () => {
        for (const child of body.children) {
          if (child !== glbWrap && child !== frontPlate && child !== rearPlate) child.visible = false;
        }
        for (const p of frontSteerPivots) p.visible = false;
        for (const w of wheels) w.visible = false;
      },
      1.04,
    );
  }

  return {
    root,
    body,
    wheels,
    frontSteerPivots,
    headlightMats,
    brakeLightMats,
    roofSignMat,
    plateMat,
    headlightBeamLeft,
    headlightBeamRight,
    shadowPlane,
    cockpitGroup,
    steeringWheel,
    charmPivot,
    charmHolder,
    halfWidth: isSuv ? 1.25 : width / 2,
    halfLength: isSuv ? 2.5 : length / 2,
  };
}

export type TrafficKind =
  | 'sedan'
  | 'pickup'
  | 'minibus'
  | 'suv'
  | 'cargo_truck'
  | 'delivery_truck'
  | 'ambulance'
  | 'city_bus'
  | 'tourist_bus'
  | 'van';

export function buildTrafficCar(
  kind: TrafficKind,
  colorHex: number,
  textures: TexturePack,
): THREE.Group {
  const g = new THREE.Group();

  // Dedicated realistic forward-facing (+Z) Palestinian Intercity & Tourist Buses ("باصات كبيرة")
  if (kind === 'city_bus' || kind === 'tourist_bus') {
    const isTourist = kind === 'tourist_bus';
    const busLen = isTourist ? 11.2 : 10.4;
    const busW = isTourist ? 2.6 : 2.52;
    const busH = isTourist ? 3.25 : 2.95;
    const wr = 0.52;

    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: isTourist ? 0xf8fafc : colorHex,
      roughness: 0.28,
      metalness: 0.2,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.5,
    });
    const stripeColor = isTourist ? 0x1d4ed8 : 0x15803d;
    const stripeMat = new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.35, metalness: 0.25 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.38 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0d1f30,
      roughness: 0.04,
      metalness: 0.32,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 2.25,
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.86 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.28, metalness: 0.82 });

    // Main coach hull (single hero shadow caster for crisp performance)
    const hull = new THREE.Mesh(new THREE.BoxGeometry(busW, busH - 0.58, busLen), bodyMat);
    hull.position.set(0, 0.58 + (busH - 0.58) / 2, 0);
    hull.castShadow = true;
    hull.receiveShadow = true;
    g.add(hull);

    // Lower skirt & signature side livery stripe
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(busW + 0.03, 0.42, busLen + 0.02), darkMat);
    skirt.position.set(0, 0.66, 0);
    g.add(skirt);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(busW + 0.04, 0.28, busLen + 0.03), stripeMat);
    stripe.position.set(0, 1.24, 0);
    g.add(stripe);
    const goldAccent = new THREE.Mesh(new THREE.BoxGeometry(busW + 0.045, 0.08, busLen + 0.03), trimMat);
    goldAccent.position.set(0, 1.44, 0);
    g.add(goldAccent);

    // Continuous glossy panoramic side window strip (both sides)
    const sideWinH = isTourist ? 1.16 : 1.0;
    const sideWinY = isTourist ? 2.28 : 2.1;
    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(busW + 0.05, sideWinH, busLen - 0.72), glassMat);
    sideGlass.position.set(0, sideWinY, -0.08);
    g.add(sideGlass);

    // Window pillar dividers
    for (let z = -busLen / 2 + 1.4; z <= busLen / 2 - 1.4; z += 1.65) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(busW + 0.07, sideWinH + 0.04, 0.14), bodyMat);
      pillar.position.set(0, sideWinY, z);
      g.add(pillar);
    }

    // Tall panoramic front windshield & rear glass
    const fWind = new THREE.Mesh(new THREE.BoxGeometry(busW - 0.18, isTourist ? 1.48 : 1.26, 0.1), glassMat);
    fWind.position.set(0, isTourist ? 2.08 : 1.92, busLen / 2 + 0.02);
    fWind.rotation.x = -0.06;
    g.add(fWind);
    const rWind = new THREE.Mesh(new THREE.BoxGeometry(busW - 0.36, 0.96, 0.08), glassMat);
    rWind.position.set(0, busH - 0.88, -busLen / 2 - 0.02);
    g.add(rWind);

    // Glowing front LED route destination board ("نابلس • رام الله • قلقيلية")
    const ledBoard = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 0.24, 0.08),
      new THREE.MeshBasicMaterial({ color: isTourist ? 0x38bdf8 : 0xfbbf24 }),
    );
    ledBoard.position.set(0, busH - 0.28, busLen / 2 + 0.03);
    g.add(ledBoard);

    // Dual roof AC pods & low-profile luggage cap
    for (const az of [-2.1, 2.0]) {
      const ac = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.28, 1.85), new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.48 }));
      ac.position.set(0, busH + 0.14, az);
      g.add(ac);
    }

    // Heavy front/rear bumpers, coach side mirrors & bright headlights/taillights
    const fBump = new THREE.Mesh(new THREE.BoxGeometry(busW + 0.08, 0.38, 0.32), darkMat);
    fBump.position.set(0, 0.56, busLen / 2 + 0.08);
    g.add(fBump);
    const rBump = new THREE.Mesh(new THREE.BoxGeometry(busW + 0.08, 0.34, 0.28), darkMat);
    rBump.position.set(0, 0.56, -busLen / 2 - 0.06);
    g.add(rBump);
    for (const sx of [-1, 1]) {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.46, 0.16), darkMat);
      mirror.position.set(sx * (busW / 2 + 0.18), 2.15, busLen / 2 - 0.25);
      g.add(mirror);
      const hl = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.2, 0.08),
        new THREE.MeshBasicMaterial({ color: 0xfff3c4 }),
      );
      hl.position.set(sx * (busW / 2 - 0.42), 0.9, busLen / 2 + 0.06);
      g.add(hl);
      const tl = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.26, 0.08),
        new THREE.MeshBasicMaterial({ color: 0xdc2626 }),
      );
      tl.position.set(sx * (busW / 2 - 0.36), 0.95, -busLen / 2 - 0.05);
      g.add(tl);
    }

    // 6 heavy grounded bus wheels (front + dual rear axles for tourists, wide single+rear for city)
    const wheelZs = isTourist ? [busLen / 2 - 2.05, -busLen / 2 + 1.85, -busLen / 2 + 3.15] : [busLen / 2 - 2.0, -busLen / 2 + 2.35];
    for (const sz of wheelZs) {
      for (const sx of [-(busW / 2 - 0.1), busW / 2 - 0.1]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(wr, wr, 0.36, 12), darkMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(sx, wr, sz);
        g.add(wheel);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(wr * 0.56, wr * 0.56, 0.38, 10), rimMat);
        hub.rotation.z = Math.PI / 2;
        hub.position.set(sx, wr, sz);
        g.add(hub);
      }
    }

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(busW + 1.4, busLen + 1.6),
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    g.add(shadow);
    return g;
  }

  // Dedicated realistic forward-facing (+Z) Commercial Delivery Van ("فان بضائع")
  if (kind === 'van') {
    const wr = 0.38;
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: colorHex,
      roughness: 0.32,
      metalness: 0.22,
      clearcoat: 0.72,
      envMapIntensity: 1.45,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x132638,
      roughness: 0.04,
      metalness: 0.3,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 2.15,
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e2026, roughness: 0.86 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.32, metalness: 0.8 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(2.04, 1.88, 5.2), bodyMat);
    body.position.set(0, 0.42 + 0.94, -0.15);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.0, 0.78), bodyMat);
    hood.position.set(0, 0.92, 2.55);
    hood.castShadow = true;
    g.add(hood);

    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.78, 0.1), glassMat);
    wind.position.set(0, 1.76, 2.46);
    wind.rotation.x = -0.26;
    g.add(wind);

    for (const sx of [-1.03, 1.03]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.64, 1.25), glassMat);
      sw.position.set(sx, 1.74, 1.38);
      g.add(sw);
      const hl = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.18, 0.08),
        new THREE.MeshBasicMaterial({ color: 0xfff3c4 }),
      );
      hl.position.set(sx * 0.68, 0.96, 2.94);
      g.add(hl);
      const tl = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.36, 0.08),
        new THREE.MeshBasicMaterial({ color: 0xdc2626 }),
      );
      tl.position.set(sx * 0.82, 1.02, -2.76);
      g.add(tl);
    }

    const roofRack = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.1, 2.8), darkMat);
    roofRack.position.set(0, 2.35, -0.8);
    g.add(roofRack);

    for (const sz of [1.65, -1.65]) {
      for (const sx of [-0.94, 0.94]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(wr, wr, 0.26, 12), darkMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(sx, wr, sz);
        g.add(wheel);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(wr * 0.56, wr * 0.56, 0.28, 8), rimMat);
        hub.rotation.z = Math.PI / 2;
        hub.position.set(sx, wr, sz);
        g.add(hub);
      }
    }

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.1, 6.4),
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        opacity: 0.54,
        depthWrite: false,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    g.add(shadow);
    return g;
  }

  // Dedicated realistic forward-facing (+Z) Palestinian Cargo Box Truck & Flatbed Delivery Truck
  if (kind === 'cargo_truck' || kind === 'delivery_truck') {
    const cabMat = new THREE.MeshPhysicalMaterial({
      color: colorHex,
      roughness: 0.34,
      metalness: 0.25,
      clearcoat: 0.5,
    });
    const whiteBoxMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 });
    const stripeMat = new THREE.MeshStandardMaterial({
      color: kind === 'cargo_truck' ? 0x15803d : 0xd97706,
      roughness: 0.4,
    });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.88 });
    const crateMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x142636,
      roughness: 0.05,
      metalness: 0.28,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 2.1,
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e2026, roughness: 0.85 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.82 });
    const wr = 0.48;

    // Steel chassis frame running full length
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.28, 7.6), darkMat);
    chassis.position.set(0, wr + 0.26, 0);
    chassis.castShadow = true;
    g.add(chassis);

    // Front cab strictly facing +Z!
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.26, 1.92, 2.25), cabMat);
    cab.position.set(0, wr + 1.32, 2.65);
    cab.castShadow = true;
    g.add(cab);

    const wind = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.82, 0.1), glassMat);
    wind.position.set(0, wr + 1.72, 3.77);
    wind.rotation.x = -0.1;
    g.add(wind);

    for (const sx of [-1.14, 1.14]) {
      const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 1.2), glassMat);
      sideWin.position.set(sx, wr + 1.7, 2.75);
      g.add(sideWin);
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.14), darkMat);
      mirror.position.set(sx > 0 ? sx + 0.14 : sx - 0.14, wr + 1.65, 3.45);
      g.add(mirror);
    }

    // Front bumper + grille + headlights at +Z
    const fBump = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.36, 0.34), darkMat);
    fBump.position.set(0, wr + 0.34, 3.88);
    g.add(fBump);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.56, 0.08), darkMat);
    grille.position.set(0, wr + 0.86, 3.78);
    g.add(grille);
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
    const tlMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
    for (const sx of [-0.82, 0.82]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.08), hlMat);
      hl.position.set(sx, wr + 0.62, 3.8);
      g.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.08), tlMat);
      tl.position.set(sx, wr + 0.44, -3.86);
      g.add(tl);
    }

    // Rear bumper at -Z
    const rBump = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.28, 0.24), darkMat);
    rBump.position.set(0, wr + 0.32, -3.84);
    g.add(rBump);

    if (kind === 'cargo_truck') {
      // Enclosed commercial freight box
      const box = new THREE.Mesh(new THREE.BoxGeometry(2.44, 2.55, 5.2), whiteBoxMat);
      box.position.set(0, wr + 1.68, -1.18);
      box.castShadow = true;
      box.receiveShadow = true;
      g.add(box);
      const band = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.36, 5.24), stripeMat);
      band.position.set(0, wr + 1.4, -1.18);
      g.add(band);
      // Roll-up rear door slats hint
      const door = new THREE.Mesh(new THREE.BoxGeometry(2.05, 2.1, 0.08), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.5 }));
      door.position.set(0, wr + 1.64, -3.8);
      g.add(door);
    } else {
      // Loaded flatbed delivery truck with wooden side rails & cargo crates
      const deck = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.18, 5.25), woodMat);
      deck.position.set(0, wr + 0.46, -1.18);
      deck.castShadow = true;
      g.add(deck);
      for (const sx of [-1.18, 1.18]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.52, 5.22), stripeMat);
        rail.position.set(sx, wr + 0.8, -1.18);
        g.add(rail);
      }
      const rearRail = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.52, 0.1), stripeMat);
      rearRail.position.set(0, wr + 0.8, -3.76);
      g.add(rearRail);
      // Stacked crates / produce pallets
      const crates: [number, number, number, number, number, number][] = [
        [-0.52, wr + 1.05, -0.25, 1.05, 1.0, 1.6],
        [0.52, wr + 0.95, -0.35, 0.95, 0.8, 1.4],
        [0.0, wr + 1.12, -2.15, 1.85, 1.15, 1.9],
      ];
      crates.forEach(([cx, cy, cz, cw, ch, cl]) => {
        const c = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, cl), crateMat);
        c.position.set(cx, cy, cz);
        c.castShadow = true;
        g.add(c);
      });
    }

    // 6 heavy grounded truck wheels (front + dual rear axles)
    for (const sz of [2.55, -1.25, -2.55]) {
      for (const sx of [-1.06, 1.06]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(wr, wr, 0.34, 14), darkMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(sx, wr, sz);
        g.add(wheel);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(wr * 0.54, wr * 0.54, 0.36, 10), rimMat);
        hub.rotation.z = Math.PI / 2;
        hub.position.set(sx, wr, sz);
        g.add(hub);
      }
    }

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 9.2),
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        opacity: 0.58,
        depthWrite: false,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    g.add(shadow);
    return g;
  }

  const isGlbKind = kind === 'suv' || kind === 'ambulance';
  const fallback = isGlbKind ? new THREE.Group() : g;
  if (isGlbKind) g.add(fallback);

  if (isGlbKind) {
    const glbKey = kind === 'ambulance' ? 'ambulance' : 'armored_suv';
    attachGlbInto(glbKey, g, () => {
      fallback.visible = false;
    });
    // Add emergency red/blue beacons atop ambulance GLB
    if (kind === 'ambulance') {
      const redBeacon = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.16, 0.28),
        new THREE.MeshBasicMaterial({ color: 0xff2b2b }),
      );
      redBeacon.position.set(-0.34, 2.75, 1.45);
      g.add(redBeacon);
      const blueBeacon = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.16, 0.28),
        new THREE.MeshBasicMaterial({ color: 0x3b82f6 }),
      );
      blueBeacon.position.set(0.34, 2.75, 1.45);
      g.add(blueBeacon);
    }
    const sw = kind === 'ambulance' ? 3.2 : 3.4;
    const sl = kind === 'ambulance' ? 6.8 : 5.8;
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(sw, sl),
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        opacity: 0.56,
        depthWrite: false,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    g.add(shadow);
  }

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: kind === 'suv' ? 0x181b22 : kind === 'ambulance' ? 0xf8fafc : colorHex,
    roughness: 0.26,
    metalness: 0.32,
    clearcoat: 0.88,
    clearcoatRoughness: 0.07,
    envMapIntensity: 1.45,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x142638,
    roughness: 0.04,
    metalness: 0.28,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 2.15,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e2026, roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xb8c0ca, roughness: 0.3, metalness: 0.8 });

  const isBus = kind === 'minibus' || kind === 'ambulance';
  const isPickup = kind === 'pickup';
  const w = isBus ? 2.12 : 1.9;
  const l = kind === 'ambulance' ? 5.8 : isBus ? 5.25 : isPickup ? 4.88 : 4.42;
  const wr = 0.35;
  const lh = isBus ? 0.88 : 0.54;

  const hull = new THREE.Mesh(new THREE.BoxGeometry(w, lh, l), bodyMat);
  hull.position.y = wr + 0.1 + lh / 2;
  hull.castShadow = true;
  fallback.add(hull);

  // Bumpers
  const fBump = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.22, 0.24), darkMat);
  fBump.position.set(0, wr + 0.2, l / 2 + 0.02);
  fallback.add(fBump);
  const rBump = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.24, 0.24), darkMat);
  rBump.position.set(0, wr + 0.2, -l / 2 - 0.02);
  fallback.add(rBump);

  if (isPickup) {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, 0.64, 1.62), bodyMat);
    cab.position.set(0, wr + 0.1 + lh + 0.3, 0.65);
    cab.castShadow = true;
    fallback.add(cab);
    const bed = new THREE.Mesh(new THREE.BoxGeometry(w - 0.24, 0.24, 2.05), darkMat);
    bed.position.set(0, wr + 0.1 + lh + 0.06, -1.16);
    fallback.add(bed);
    const win = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.44, 1.54), glassMat);
    win.position.set(0, cab.position.y + 0.02, 0.65);
    fallback.add(win);
  } else {
    const cabLen = isBus ? l - 0.55 : 2.12;
    const cabH = isBus ? 0.94 : 0.54;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(w - 0.14, cabH, cabLen), bodyMat);
    cab.position.set(0, wr + 0.1 + lh + cabH / 2 - 0.02, -0.12);
    cab.castShadow = true;
    fallback.add(cab);
    const win = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, cabH - 0.16, cabLen - 0.34), glassMat);
    win.position.set(0, cab.position.y + 0.02, cab.position.z);
    fallback.add(win);
    const fWin = new THREE.Mesh(new THREE.BoxGeometry(w - 0.22, cabH - 0.08, 0.08), glassMat);
    fWin.position.set(0, cab.position.y, cab.position.z + cabLen / 2 + 0.06);
    fWin.rotation.x = isBus ? -0.15 : -0.4;
    fallback.add(fWin);
    const rWin = new THREE.Mesh(new THREE.BoxGeometry(w - 0.22, cabH - 0.1, 0.08), glassMat);
    rWin.position.set(0, cab.position.y, cab.position.z - cabLen / 2 - 0.05);
    rWin.rotation.x = isBus ? 0.12 : 0.32;
    fallback.add(rWin);
  }

  const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
  const tlMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
  for (const sx of [-0.62, 0.62]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.15, 0.06), hlMat);
    hl.position.set(sx, wr + 0.42, l / 2 + 0.03);
    fallback.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.15, 0.06), tlMat);
    tl.position.set(sx, wr + 0.42, -l / 2 - 0.03);
    fallback.add(tl);
    // Side mirror
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.12), bodyMat);
    mirror.position.set(sx > 0 ? w / 2 + 0.08 : -w / 2 - 0.08, wr + lh + 0.18, 0.68);
    fallback.add(mirror);
  }

  for (const sx of [-w / 2 + 0.04, w / 2 - 0.04]) {
    for (const sz of [1.34, -1.32]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(wr, wr, 0.22, 12), darkMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(sx, wr, sz);
      fallback.add(wheel);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(wr * 0.56, wr * 0.56, 0.24, 8), rimMat);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(sx, wr, sz);
      fallback.add(hub);
    }
  }

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(w + 1.0, l + 1.0),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  fallback.add(shadow);

  return g;
}

export interface PoliceCarRig {
  group: THREE.Group;
  redLight: THREE.MeshStandardMaterial;
  blueLight: THREE.MeshStandardMaterial;
  redHalo: THREE.MeshBasicMaterial;
  blueHalo: THREE.MeshBasicMaterial;
}

export function buildPoliceCar(textures: TexturePack): PoliceCarRig {
  const group = new THREE.Group();
  const fallback = buildTrafficCar('sedan', 0xf8fafc, textures);
  group.add(fallback);

  const stripeMat = new THREE.MeshStandardMaterial({ map: textures.policeStripe, roughness: 0.35 });
  const sideGeo = new THREE.PlaneGeometry(3.4, 0.42);
  const left = new THREE.Mesh(sideGeo, stripeMat);
  left.position.set(-0.95, 0.72, 0);
  left.rotation.y = -Math.PI / 2;
  fallback.add(left);
  const right = new THREE.Mesh(sideGeo, stripeMat);
  right.position.set(0.95, 0.72, 0);
  right.rotation.y = Math.PI / 2;
  fallback.add(right);

  // High-contrast police blue hood & trunk accents (only on fallback)
  const blueTrim = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.32, metalness: 0.3 });
  const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.04, 1.1), blueTrim);
  hoodStripe.position.set(0, 0.99, 1.45);
  fallback.add(hoodStripe);

  // Ground contact shadow beneath police pickup truck
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.3, 6.2),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  // Flashing rooftop lightbar group (adjusts up slightly once pickup GLB attaches)
  const lightbarGroup = new THREE.Group();
  lightbarGroup.position.set(0, 1.62, 0.04);
  group.add(lightbarGroup);

  const barBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.38, 0.14, 0.34),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 }),
  );
  lightbarGroup.add(barBase);

  const redLight = new THREE.MeshStandardMaterial({
    color: 0xff2b2b,
    emissive: 0xff1111,
    emissiveIntensity: 3.0,
  });
  const blueLight = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: 0x2563eb,
    emissiveIntensity: 0.2,
  });
  const rLamp = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.28), redLight);
  rLamp.position.set(-0.36, 0.16, 0);
  lightbarGroup.add(rLamp);
  const bLamp = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.28), blueLight);
  bLamp.position.set(0.36, 0.16, 0);
  lightbarGroup.add(bLamp);

  // Soft glowing beacon halos so police pickups pop clearly from 120m+ down the road!
  const haloGeo = new THREE.SphereGeometry(1.05, 10, 10);
  const redHalo = new THREE.MeshBasicMaterial({
    color: 0xff2222,
    transparent: true,
    opacity: 0.4,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const blueHalo = new THREE.MeshBasicMaterial({
    color: 0x3b82f6,
    transparent: true,
    opacity: 0.06,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const rHalo = new THREE.Mesh(haloGeo, redHalo);
  rHalo.position.set(-0.4, 0.26, 0);
  lightbarGroup.add(rHalo);
  const bHalo = new THREE.Mesh(haloGeo, blueHalo);
  bHalo.position.set(0.4, 0.26, 0);
  lightbarGroup.add(bHalo);

  // Load real 3D GLB police pickup truck and hide fallback once ready!
  attachGlbInto('police_pickup', group, () => {
    fallback.visible = false;
    // Align lightbar right on top of the pickup cab roof
    lightbarGroup.position.set(0, 1.98, 0.18);
  });

  return { group, redLight, blueLight, redHalo, blueHalo };
}

export function buildMilitaryJeep(): THREE.Group {
  const g = new THREE.Group();
  const oliveMat = new THREE.MeshStandardMaterial({ color: 0x4b533b, roughness: 0.82, metalness: 0.12 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1d201c, roughness: 0.9 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1a2623, roughness: 0.25, metalness: 0.35 });

  // Wide armored Humvee-style hull
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.92, 4.65), oliveMat);
  body.position.y = 0.92;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Armored sloped cabin top
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.82, 2.75), oliveMat);
  cab.position.set(0, 1.72, -0.35);
  cab.castShadow = true;
  g.add(cab);

  // Armored split windshield
  for (const sx of [-0.46, 0.46]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.48, 0.08), glassMat);
    win.position.set(sx, 1.74, 1.05);
    win.rotation.x = -0.22;
    g.add(win);
  }
  const sideWin = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.42, 2.0), glassMat);
  sideWin.position.set(0, 1.76, -0.3);
  g.add(sideWin);

  // Bull bar on front bumper
  const bull = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.55, 0.22), darkMat);
  bull.position.set(0, 0.78, 2.42);
  g.add(bull);

  // Spare tire mounted on back
  const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 12), darkMat);
  spare.rotation.x = Math.PI / 2;
  spare.position.set(0, 1.22, -2.42);
  g.add(spare);

  // Heavy roof hatch & beacon
  const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.22, 10), darkMat);
  hatch.position.set(0, 2.24, -0.25);
  g.add(hatch);
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.18, 8),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b }),
  );
  beacon.position.set(0.65, 2.22, 0.65);
  g.add(beacon);

  // Dual comms antenna whips
  for (const ax of [-0.82, 0.82]) {
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 2.1, 6), darkMat);
    ant.position.set(ax, 2.6, -1.65);
    g.add(ant);
  }

  // Headlights
  const hlMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
  for (const sx of [-0.78, 0.78]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.08), hlMat);
    hl.position.set(sx, 0.96, 2.34);
    g.add(hl);
  }

  // Heavy off-road tires pressed slightly into pavement for realistic vehicle weight
  for (const sx of [-1.14, 1.14]) {
    for (const sz of [1.55, -1.52]) {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.36, 12), darkMat);
      tire.rotation.z = Math.PI / 2;
      tire.position.set(sx, 0.46, sz);
      tire.castShadow = true;
      g.add(tire);
    }
  }
  return g;
}

export function buildSoldierFigure(withStopPaddle = false): THREE.Group {
  const g = new THREE.Group();
  const uniform = new THREE.MeshStandardMaterial({ color: 0x4f563d, roughness: 0.88 });
  const vest = new THREE.MeshStandardMaterial({ color: 0x2d3326, roughness: 0.85 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xcfa482, roughness: 0.75 });
  const boots = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 });

  for (const lx of [-0.14, 0.14]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.82, 7), uniform);
    leg.position.set(lx, 0.44, 0);
    leg.castShadow = true;
    g.add(leg);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.28), boots);
    boot.position.set(lx, 0.06, 0.04);
    g.add(boot);
  }

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.68, 0.34), vest);
  torso.position.y = 1.18;
  torso.castShadow = true;
  g.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), skin);
  head.position.y = 1.72;
  g.add(head);

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), uniform);
  helmet.position.y = 1.76;
  helmet.castShadow = true;
  g.add(helmet);

  if (withStopPaddle) {
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.95, 6), boots);
    stick.position.set(0.36, 1.45, 0.12);
    g.add(stick);
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.05, 8),
      new THREE.MeshBasicMaterial({ color: 0xdc2626 }),
    );
    pad.rotation.x = Math.PI / 2;
    pad.position.set(0.36, 1.92, 0.12);
    g.add(pad);
  }
  return g;
}

export function buildWatchtower(): THREE.Group {
  const g = new THREE.Group();
  const concrete = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.92 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.55, metalness: 0.6 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2, metalness: 0.5 });

  // Tall concrete shaft / pillbox
  const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 6.2, 3.2), concrete);
  base.position.y = 3.1;
  base.castShadow = true;
  g.add(base);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(3.9, 2.5, 3.9), concrete);
  cabin.position.y = 7.4;
  cabin.castShadow = true;
  g.add(cabin);

  // Slit observation windows
  const slit = new THREE.Mesh(new THREE.BoxGeometry(4.02, 0.72, 4.02), glass);
  slit.position.y = 7.65;
  g.add(slit);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.35, 4.4), darkMetal);
  roof.position.y = 8.8;
  g.add(roof);

  // Top spotlight
  const spot = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.35, 0.4),
    new THREE.MeshBasicMaterial({ color: 0xfef08a }),
  );
  spot.position.set(0, 9.15, -1.6);
  g.add(spot);

  return g;
}

export function buildLimestoneHouse(
  w: number,
  h: number,
  d: number,
  textures: TexturePack,
  hasWaterTanks = true,
  isCityShop = false,
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.limestone,
    roughness: 0.88,
    metalness: 0.02,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xd5c8ad,
    roughness: 0.9,
  });
  // Solid deep limestone foundation plinth anchored into terrain slopes (zero floating!)
  const foundation = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.35, 6.5, d + 0.35),
    new THREE.MeshStandardMaterial({ color: 0xb7aa91, roughness: 0.96 }),
  );
  foundation.position.y = -3.2;
  foundation.receiveShadow = true;
  g.add(foundation);

  const main = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stoneMat);
  main.position.y = h / 2;
  main.castShadow = true;
  main.receiveShadow = true;
  g.add(main);

  const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.55, d + 0.4), trimMat);
  parapet.position.y = h + 0.22;
  g.add(parapet);

  if (isCityShop) {
    const awningColors = [0x0f5c3a, 0x991b1b, 0x1d4ed8, 0xb45309];
    const awningMat = new THREE.MeshStandardMaterial({
      color: awningColors[Math.floor(w * 3) % awningColors.length],
      roughness: 0.72,
    });
    const awning = new THREE.Mesh(new THREE.BoxGeometry(w - 0.6, 0.16, 1.5), awningMat);
    awning.position.set(0, 3.2, -d / 2 - 0.7);
    awning.rotation.x = 0.22;
    g.add(awning);

    const shopWindow = new THREE.Mesh(
      new THREE.PlaneGeometry(w - 1.2, 2.5),
      new THREE.MeshBasicMaterial({ color: 0xfef3c7, opacity: 0.5, transparent: true }),
    );
    shopWindow.position.set(0, 1.5, -d / 2 - 0.05);
    shopWindow.rotation.y = Math.PI;
    g.add(shopWindow);
  }

  if (hasWaterTanks) {
    const tankMat = new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.65 });
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.15, 10), tankMat);
    tank.position.set(w * 0.2, h + 1.0, d * 0.15);
    g.add(tank);
    const solarMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.25, metalness: 0.65 });
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 1.1), solarMat);
    panel.position.set(-w * 0.2, h + 0.95, 0);
    panel.rotation.x = 0.45;
    g.add(panel);
  }
  return g;
}

export function buildStoneTerraceWall(length: number, height: number, textures: TexturePack): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    map: textures.limestone,
    color: 0xc2b59b,
    roughness: 0.95,
  });
  const wall = new THREE.Mesh(new THREE.BoxGeometry(1.1, height + 2.0, length), wallMat);
  wall.position.y = height * 0.5 - 1.0;
  wall.castShadow = true;
  wall.receiveShadow = true;
  g.add(wall);
  return g;
}

export function buildKmPost(): THREE.Group {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
  const redCapMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x7f1d1d, emissiveIntensity: 0.25 });
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.05, 0.14), whiteMat);
  post.position.y = 0.52;
  post.castShadow = true;
  g.add(post);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.16), redCapMat);
  cap.position.y = 0.95;
  g.add(cap);
  return g;
}

export function buildOliveTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4734, roughness: 0.95 });
  const foliageColors = [0x5e7048, 0x6e8055, 0x51623d];
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * scale, 0.4 * scale, 2.2 * scale, 7), trunkMat);
  trunk.position.y = 1.05 * scale;
  trunk.rotation.z = (Math.random() - 0.5) * 0.16;
  trunk.castShadow = true;
  g.add(trunk);

  const offsets = [
    [0, 2.5, 0, 1.55],
    [0.85, 2.1, 0.5, 1.1],
    [-0.8, 2.2, -0.45, 1.15],
  ];
  offsets.forEach(([ox, oy, oz, r], idx) => {
    const fMat = new THREE.MeshStandardMaterial({
      color: foliageColors[idx % foliageColors.length],
      roughness: 0.9,
    });
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(r * scale, 0), fMat);
    crown.position.set(ox * scale, oy * scale, oz * scale);
    crown.scale.set(1.18, 0.72, 1.12);
    crown.castShadow = true;
    g.add(crown);
  });
  return g;
}

export function buildCypressTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3b2c, roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x355233, roughness: 0.9 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.22 * scale, 1.2 * scale, 6), trunkMat);
  trunk.position.y = 0.6 * scale;
  g.add(trunk);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.9 * scale, 5.2 * scale, 7), leafMat);
  cone.position.y = 3.5 * scale;
  cone.castShadow = true;
  g.add(cone);
  return g;
}

export function buildHighwaySign(texture: THREE.CanvasTexture, width = 5.4, height = 2.25): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x90969e, roughness: 0.5, metalness: 0.7 });
  const footMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.9 });
  const leftPole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 7.2, 8), poleMat);
  leftPole.position.set(-width * 0.36, 1.35, 0);
  leftPole.castShadow = true;
  g.add(leftPole);
  const rightPole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 7.2, 8), poleMat);
  rightPole.position.set(width * 0.36, 1.35, 0);
  rightPole.castShadow = true;
  g.add(rightPole);

  const foot = new THREE.Mesh(new THREE.BoxGeometry(width * 0.95, 2.2, 0.7), footMat);
  foot.position.set(0, -1.08, 0);
  g.add(foot);

  const board = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, 0.16),
    [
      poleMat,
      poleMat,
      poleMat,
      poleMat,
      new THREE.MeshStandardMaterial({ map: texture, roughness: 0.36 }),
      new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.65 }),
    ],
  );
  board.position.set(0, 4.45, 0);
  board.castShadow = true;
  g.add(board);
  return g;
}

export function buildBillboard(texture: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.55, metalness: 0.7 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 6.2, 8), steelMat);
  pole.position.y = 3.1;
  pole.castShadow = true;
  g.add(pole);

  const board = new THREE.Mesh(
    new THREE.BoxGeometry(8.4, 3.6, 0.28),
    [
      steelMat,
      steelMat,
      steelMat,
      steelMat,
      new THREE.MeshStandardMaterial({ map: texture, roughness: 0.42 }),
      new THREE.MeshStandardMaterial({ map: texture, roughness: 0.42 }),
    ],
  );
  board.position.y = 7.4;
  board.castShadow = true;
  g.add(board);
  return g;
}

export function buildGiantSpeedSign(texture: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45, metalness: 0.72 });
  for (const sx of [-1.05, 1.05]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 5.1, 8), poleMat);
    pole.position.set(sx, 2.55, 0);
    pole.castShadow = true;
    g.add(pole);
  }
  // True circular steel sign backing + upright high-contrast speed limit face (+Z)
  const backing = new THREE.Mesh(
    new THREE.CylinderGeometry(1.82, 1.82, 0.14, 36),
    new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.55, metalness: 0.5 }),
  );
  backing.rotation.x = Math.PI / 2;
  backing.position.set(0, 5.0, -0.02);
  backing.castShadow = true;
  g.add(backing);

  const face = new THREE.Mesh(
    new THREE.CircleGeometry(1.76, 36),
    new THREE.MeshStandardMaterial({ map: texture, roughness: 0.28 }),
  );
  face.position.set(0, 5.0, 0.07);
  g.add(face);
  return g;
}

export interface TrafficLightRig {
  group: THREE.Group;
  redMat: THREE.MeshStandardMaterial;
  yellowMat: THREE.MeshStandardMaterial;
  greenMat: THREE.MeshStandardMaterial;
}

export function buildTrafficLight(): TrafficLightRig {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.75 });
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.7 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });

  for (const sx of [-7.4, 7.4]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.25, 9.2, 8), steelMat);
    leg.position.set(sx, 2.2, 0);
    leg.castShadow = true;
    group.add(leg);
    // Deeply anchored concrete plinth so legs never float on sloped junctions
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.4, 0.95), concreteMat);
    plinth.position.set(sx, -1.15, 0);
    group.add(plinth);
  }
  const crossbar = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.42, 0.42), steelMat);
  crossbar.position.set(0, 6.7, 0);
  group.add(crossbar);

  const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xff2222, emissiveIntensity: 2.2 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xfacc15, emissiveIntensity: 0.1 });
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.1 });

  for (const sx of [-3.0, 3.0]) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.86, 2.3, 0.5), housingMat);
    box.position.set(sx, 5.75, 0);
    group.add(box);
    [
      { y: 6.4, mat: redMat },
      { y: 5.75, mat: yellowMat },
      { y: 5.1, mat: greenMat },
    ].forEach(({ y, mat }) => {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), mat);
      bulb.position.set(sx, y, -0.26);
      group.add(bulb);
    });
  }

  const stopLine = new THREE.Mesh(
    new THREE.PlaneGeometry(12.2, 0.55),
    new THREE.MeshBasicMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -2 }),
  );
  stopLine.rotation.x = -Math.PI / 2;
  stopLine.position.set(0, 0.055, -2.8);
  group.add(stopLine);

  return { group, redMat, yellowMat, greenMat };
}

export function buildRoundabout(
  textures: TexturePack,
  kind: 'default' | 'shaheen' | 'fateh' | 'azzun' | 'olive' | 'garage' = 'default',
  label?: string,
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.limestone, roughness: 0.85 });
  const curbMat = new THREE.MeshStandardMaterial({ map: textures.curbStripes, roughness: 0.72 });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x3f7a38, roughness: 0.9 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf2b824, roughness: 0.22, metalness: 0.86 });
  const asphaltMat = new THREE.MeshStandardMaterial({
    color: 0x32363e,
    roughness: 0.88,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  // SPACIOUS multi-lane circular roundabout plaza — top surface sits EXACTLY flush at y = +0.02 (matching main road!)
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(24.0, 24.4, 0.12, 48), asphaltMat);
  ring.position.y = -0.04;
  ring.receiveShadow = true;
  g.add(ring);

  // Flush painted yellow perimeter apron markings
  const outerRingLine = new THREE.Mesh(
    new THREE.RingGeometry(22.5, 23.1, 48),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide }),
  );
  outerRingLine.rotation.x = -Math.PI / 2;
  outerRingLine.position.y = 0.028;
  g.add(outerRingLine);

  // Flush painted inner circulating dashed lane guide ring
  const innerGuide = new THREE.Mesh(
    new THREE.RingGeometry(13.8, 14.2, 48),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
  );
  innerGuide.rotation.x = -Math.PI / 2;
  innerGuide.position.y = 0.028;
  g.add(innerGuide);

  // Wide radial junction arms flaring left & right off the roundabout plaza (flush at y = +0.02)
  const exitArm = new THREE.Mesh(new THREE.BoxGeometry(66, 0.12, 13.8), asphaltMat);
  exitArm.position.y = -0.04;
  exitArm.receiveShadow = true;
  g.add(exitArm);

  // Central landscaped island (5.8m radius — leaving ~18m wide circulating lanes!)
  const curb = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.9, 0.64, 32), curbMat);
  curb.position.y = 0.32;
  curb.castShadow = true;
  curb.receiveShadow = true;
  g.add(curb);

  const turf = new THREE.Mesh(new THREE.CylinderGeometry(5.15, 5.15, 0.7, 32), grassMat);
  turf.position.y = 0.35;
  g.add(turf);

  // Ring of colorful seasonal flowers around every roundabout island
  const flowerColors = [0xf43f5e, 0xfbbf24, 0xf8fafc, 0xc084fc];
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    const f = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.28, 0),
      new THREE.MeshStandardMaterial({ color: flowerColors[i % flowerColors.length], roughness: 0.85 }),
    );
    f.position.set(Math.cos(ang) * 4.2, 0.82, Math.sin(ang) * 4.2);
    g.add(f);
  }

  if (kind === 'fateh' || kind === 'olive') {
    // AL-FATEH / AL-ZAYTOUN ROUNDABOUT: Monumental Qalqilya Olive Tree ("شجرة زيتون قلقيلية")!
    const planter = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.75, 0.75, 20), stoneMat);
    planter.position.y = 1.02;
    planter.castShadow = true;
    g.add(planter);
    const planterRim = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.14, 8, 24), goldMat);
    planterRim.rotation.x = Math.PI / 2;
    planterRim.position.y = 1.4;
    g.add(planterRim);

    const soil = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.2, 0.15, 16),
      new THREE.MeshStandardMaterial({ color: 0x4a3520, roughness: 0.96 }),
    );
    soil.position.y = 1.38;
    g.add(soil);

    // Gnarled sculptural ancient olive trunk
    const barkMat = new THREE.MeshStandardMaterial({ color: 0x5c432e, roughness: 0.94 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.92, 3.6, 10), barkMat);
    trunk.position.set(0, 3.0, 0);
    trunk.castShadow = true;
    g.add(trunk);

    const branchSpecs: [number, number, number, number, number][] = [
      [0.95, 4.4, 0.4, 0.35, -0.58],
      [-0.9, 4.25, -0.35, -0.32, 0.56],
      [0.25, 4.5, -0.95, -0.58, -0.15],
      [-0.35, 4.35, 0.9, 0.52, 0.25],
    ];
    for (const [bx, by, bz, rx, rz] of branchSpecs) {
      const bough = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 2.4, 8), barkMat);
      bough.position.set(bx * 0.65, by - 0.35, bz * 0.65);
      bough.rotation.set(rx, 0, rz);
      bough.castShadow = true;
      g.add(bough);
    }

    // Lush silver-green layered olive canopy clusters + golden olive accents
    const leafDark = new THREE.MeshStandardMaterial({ color: 0x4c6b3a, roughness: 0.88 });
    const leafSilver = new THREE.MeshStandardMaterial({ color: 0x718d58, roughness: 0.84 });
    const crowns: [number, number, number, number, number][] = [
      [0, 6.2, 0, 2.8, 1.85],
      [1.9, 5.5, 0.9, 2.1, 1.45],
      [-1.95, 5.4, -0.8, 2.0, 1.4],
      [0.7, 5.5, -1.9, 2.0, 1.35],
      [-0.8, 5.45, 1.85, 1.95, 1.35],
      [0, 7.1, 0, 1.8, 1.2],
    ];
    crowns.forEach(([cx, cy, cz, rad, hScale], idx) => {
      const clump = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 1), idx % 2 === 0 ? leafDark : leafSilver);
      clump.position.set(cx, cy, cz);
      clump.scale.set(1.12, hScale / rad, 1.08);
      clump.castShadow = true;
      g.add(clump);
    });
  } else if (kind === 'shaheen') {
    // SHAHEEN ROUNDABOUT: Tiered limestone fountain monument with shimmering water basin!
    const basinWall = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.8, 0.82, 24), stoneMat);
    basinWall.position.y = 1.02;
    basinWall.castShadow = true;
    g.add(basinWall);
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      emissive: 0x0369a1,
      emissiveIntensity: 0.25,
    });
    const water = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.15, 0.12, 24), waterMat);
    water.position.y = 1.36;
    g.add(water);
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.88, 3.2, 16), stoneMat);
    column.position.y = 2.6;
    column.castShadow = true;
    g.add(column);
    const midBowl = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 0.9, 0.42, 20), stoneMat);
    midBowl.position.y = 3.2;
    g.add(midBowl);
    const midWater = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.1, 20), waterMat);
    midWater.position.y = 3.42;
    g.add(midWater);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.65, 16, 12), goldMat);
    finial.position.y = 4.65;
    finial.castShadow = true;
    g.add(finial);
    const jet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.24, 1.3, 10),
      new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.72 }),
    );
    jet.position.y = 5.4;
    g.add(jet);
  } else if (kind === 'azzun') {
    // AZZUN ROUNDABOUT: Stone terraced planter with twin olive saplings & village arch plaque
    const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.5, 0.85, 18), stoneMat);
    baseRing.position.y = 0.96;
    baseRing.castShadow = true;
    g.add(baseRing);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(3.12, 0.14, 8, 22), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 1.38;
    g.add(rim);
    const mainTree = buildOliveTree(1.05);
    mainTree.position.set(0, 1.3, 0);
    g.add(mainTree);
    for (const tx of [-1.8, 1.8]) {
      const sap = buildOliveTree(0.55);
      sap.position.set(tx, 1.15, 0.6);
      g.add(sap);
    }
  } else if (kind === 'garage') {
    // AL-HADIQA GARAGE ROUNDABOUT: Sculptural green & gold taxi-wheel arch monument!
    const basePlinth = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.4, 0.85, 24), stoneMat);
    basePlinth.position.y = 0.96;
    basePlinth.castShadow = true;
    g.add(basePlinth);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(3.05, 0.14, 8, 24), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 1.38;
    g.add(rim);
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x0b3d2e, roughness: 0.42, metalness: 0.25 });
    const archRing = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.26, 10, 28, Math.PI), pillarMat);
    archRing.position.y = 2.6;
    archRing.castShadow = true;
    g.add(archRing);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.14, 8, 24), goldMat);
    wheel.position.y = 3.0;
    g.add(wheel);
    for (const ang of [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3]) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.05, 0.14), goldMat);
      spoke.position.set(Math.cos(ang) * 0.52, 3.0 + Math.sin(ang) * 0.52, 0);
      spoke.rotation.z = ang + Math.PI / 2;
      g.add(spoke);
    }
    const topGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 12), goldMat);
    topGlobe.position.y = 5.0;
    g.add(topGlobe);
  } else {
    // Decorative olive shrubs & classic city clock monument
    const shrubMat = new THREE.MeshStandardMaterial({ color: 0x5f7e49, roughness: 0.9 });
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), shrubMat);
      shrub.position.set(Math.cos(ang) * 3.2, 1.0, Math.sin(ang) * 3.2);
      shrub.scale.set(1.1, 0.72, 1.1);
      shrub.castShadow = true;
      g.add(shrub);
    }
    const pedestal = new THREE.Mesh(new THREE.BoxGeometry(2.1, 5.4, 2.1), stoneMat);
    pedestal.position.y = 3.1;
    pedestal.castShadow = true;
    g.add(pedestal);
    const clockFaceMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
    for (const [cx, cz, ry] of [
      [0, 1.08, 0],
      [0, -1.08, Math.PI],
      [1.08, 0, Math.PI / 2],
      [-1.08, 0, -Math.PI / 2],
    ] as const) {
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.62, 16), clockFaceMat);
      face.position.set(cx, 4.3, cz);
      face.rotation.y = ry;
      g.add(face);
    }
    const crown = new THREE.Mesh(new THREE.SphereGeometry(1.15, 16, 12), goldMat);
    crown.position.y = 6.5;
    crown.castShadow = true;
    g.add(crown);
  }

  // Gold-framed monument name plaque facing both directions along the road
  if (label) {
    const subText =
      kind === 'olive'
        ? 'شجرة زيتون قلقيلية · OLIVE ROUNDABOUT'
        : kind === 'fateh'
          ? 'شجرة زيتون قلقيلية · AL-FATEH'
          : kind === 'azzun'
            ? 'مدخل عزون · AZZUN JUNCTION'
            : kind === 'garage'
              ? 'مدخل كراج الحديقة الكبير · GARAGE'
              : 'بجانب سوبر ماركت الفردوس · SHAHEEN';
    const plaqueTex = textures.makeCustomSign(label, subText, '#0b3d2e', '#facc15');
    const plaqueMat = new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.35 });
    for (const [pz, ry] of [
      [-5.2, Math.PI],
      [5.2, 0],
    ] as const) {
      const plaque = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.15, 0.14), plaqueMat);
      plaque.position.set(0, 1.65, pz);
      plaque.rotation.y = ry;
      plaque.castShadow = true;
      g.add(plaque);
    }
  }

  return g;
}

export function buildClosedRoadblock(textures: TexturePack): THREE.Group {
  const g = new THREE.Group();
  const stripeMat = new THREE.MeshStandardMaterial({ map: textures.barrierStripes, roughness: 0.72 });
  const dirtMat = new THREE.MeshStandardMaterial({ color: 0xb69c72, roughness: 0.96 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5 });
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 2.2,
  });

  // Two interlocking striped jersey concrete barriers sealing the side street mouth
  for (const bz of [-1.9, 1.9]) {
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.25, 3.6), stripeMat);
    block.position.set(0, 0.62, bz);
    block.castShadow = true;
    block.receiveShadow = true;
    g.add(block);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.55, 6), poleMat);
    pole.position.set(0, 1.5, bz);
    g.add(pole);

    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), lampMat);
    lamp.position.set(0, 1.82, bz);
    g.add(lamp);
  }

  // Earth/gravel mound behind barriers (classic West Bank closed road cue!)
  const mound = new THREE.Mesh(new THREE.ConeGeometry(3.8, 2.2, 10), dirtMat);
  mound.scale.set(1.0, 0.85, 1.35);
  mound.position.set(2.4, 0.82, 0);
  mound.castShadow = true;
  mound.receiveShadow = true;
  g.add(mound);

  // Red trilingual "طريق مغلق / CLOSED" sign facing oncoming drivers on the main highway
  const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 3.3, 8), poleMat);
  signPost.position.set(-0.4, 1.65, 0);
  g.add(signPost);
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 1.65, 0.12),
    [
      poleMat,
      poleMat,
      poleMat,
      poleMat,
      new THREE.MeshStandardMaterial({ map: textures.closedRoadSign, roughness: 0.35 }),
      new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.7 }),
    ],
  );
  signBoard.position.set(-0.4, 3.05, 0);
  signBoard.rotation.y = Math.PI / 2;
  signBoard.castShadow = true;
  g.add(signBoard);

  return g;
}

export interface CheckpointRig {
  group: THREE.Group;
  beaconLights: THREE.MeshStandardMaterial[];
  armPivot: THREE.Group;
  policeRed: THREE.MeshStandardMaterial;
  policeBlue: THREE.MeshStandardMaterial;
  policeRedHalo: THREE.MeshBasicMaterial;
  policeBlueHalo: THREE.MeshBasicMaterial;
  searchlightHead?: THREE.Object3D;
}

export function buildCheckpoint(
  textures: TexturePack,
  laneSide: number,
  checkpointName: string,
  isOpen = false,
): CheckpointRig {
  const group = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.92 });
  const baseApronMat = new THREE.MeshStandardMaterial({ color: 0x646a73, roughness: 0.96 });
  const stripeMat = new THREE.MeshStandardMaterial({ map: textures.barrierStripes, roughness: 0.72 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.45, metalness: 0.75 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.55 });

  // Deep grounded concrete foundation pads extending -4.8m into hills so checkpoints & parked vehicles NEVER float!
  const leftPad = new THREE.Mesh(new THREE.BoxGeometry(15.6, 4.8, 36.0), baseApronMat);
  leftPad.position.set(13.2, -2.415, -4.5);
  leftPad.receiveShadow = true;
  group.add(leftPad);

  const rightPad = new THREE.Mesh(new THREE.BoxGeometry(15.8, 4.8, 30.0), baseApronMat);
  rightPad.position.set(-13.8, -2.415, -2.0);
  rightPad.receiveShadow = true;
  group.add(rightPad);

  // Under-road concrete anchor apron connecting both flanks seamlessly
  const centerSlab = new THREE.Mesh(new THREE.BoxGeometry(16.2, 3.2, 6.2), baseApronMat);
  centerSlab.position.set(0, -1.62, 0);
  group.add(centerSlab);

  const addGroundShadow = (x: number, z: number, w: number, l: number, rotY = 0) => {
    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, l),
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        depthWrite: false,
        opacity: 0.72,
      }),
    );
    sh.rotation.x = -Math.PI / 2;
    sh.rotation.z = -rotY;
    sh.position.set(x, 0.015, z);
    group.add(sh);
  };

  // Overhead gantry portal (extended deeply below grade)
  for (const sx of [-7.4, 7.4]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.68, 9.8, 0.68), steelMat);
    leg.position.set(sx, 2.2, 0);
    leg.castShadow = true;
    group.add(leg);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(15.8, 0.78, 0.78), steelMat);
  beam.position.set(0, 6.8, 0);
  beam.castShadow = true;
  group.add(beam);

  // Named checkpoint sign! (larger trilingual Arabic + Hebrew + English panel)
  const namedTex = textures.makeNamedCheckpointSign(checkpointName, isOpen);
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(9.2, 3.0, 0.2),
    new THREE.MeshStandardMaterial({ map: namedTex, roughness: 0.36 }),
  );
  sign.position.set(0, 6.9, -0.5);
  sign.rotation.y = Math.PI;
  group.add(sign);
  const signBack = sign.clone();
  signBack.position.set(0, 6.9, 0.5);
  signBack.rotation.y = 0;
  group.add(signBack);

  // Concrete guard booth + watchtower on the left flank (+X local)
  const booth = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.9, 2.6), concreteMat);
  booth.position.set(8.8, 1.45, -1.0);
  booth.castShadow = true;
  group.add(booth);
  const boothRoof = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.32, 3.0), yellowMat);
  boothRoof.position.set(8.8, 3.0, -1.0);
  group.add(boothRoof);

  // Tall concrete military watchtower overlooking the checkpoint (instant zero-lag geometry)
  const towerHost = new THREE.Group();
  towerHost.position.set(12.2, 0, 2.5);
  group.add(towerHost);
  const fallbackTower = buildWatchtower();
  towerHost.add(fallbackTower);

  const rigRef: CheckpointRig = {
    group,
    beaconLights: [],
    armPivot: new THREE.Group(),
    policeRed: new THREE.MeshStandardMaterial(),
    policeBlue: new THREE.MeshStandardMaterial(),
    policeRedHalo: new THREE.MeshBasicMaterial(),
    policeBlueHalo: new THREE.MeshBasicMaterial(),
  };
  let searchlightRef: THREE.Object3D | undefined;

  // Concrete T-wall blast shields flanking the checkpoint
  for (const lz of [-6, 0, 6]) {
    const tWall = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.8, 3.8), concreteMat);
    tWall.position.set(8.2, 1.4, lz);
    tWall.castShadow = true;
    group.add(tWall);
  }

  // Armored Military Jeeps & GLB Armored Black SUV parked firmly on checkpoint slabs with contact shadows (skip on empty/open checkpoints!)
  if (!isOpen) {
    const jeep1 = buildMilitaryJeep();
    jeep1.position.set(10.0, -0.02, -7.8);
    jeep1.rotation.y = -0.32;
    group.add(jeep1);
    addGroundShadow(10.0, -7.8, 3.6, 6.2, -0.32);

    const jeep2 = buildMilitaryJeep();
    jeep2.position.set(-14.6, -0.02, 5.2);
    jeep2.rotation.y = Math.PI + 0.28;
    group.add(jeep2);
    addGroundShadow(-14.6, 5.2, 3.6, 6.2, Math.PI + 0.28);

    // Real 3D GLB Armored Black SUV stationed firmly at every active checkpoint!
    const suvGuardHost = new THREE.Group();
    suvGuardHost.position.set(-10.8, -0.025, -10.2);
    suvGuardHost.rotation.y = 0.22;
    group.add(suvGuardHost);
    attachGlbInto('armored_suv', suvGuardHost);
    addGroundShadow(-10.8, -10.2, 3.2, 6.1, 0.22);

    // Standing soldiers / guards with stop paddle firmly planted
    const soldier1 = buildSoldierFigure(true);
    soldier1.position.set(-6.7, -0.02, -4.5);
    soldier1.rotation.y = Math.PI;
    group.add(soldier1);

    const soldier2 = buildSoldierFigure(false);
    soldier2.position.set(6.5, -0.02, -2.8);
    soldier2.rotation.y = Math.PI * 0.8;
    group.add(soldier2);

    const soldier3 = buildSoldierFigure(false);
    soldier3.position.set(7.4, -0.02, 4.5);
    soldier3.rotation.y = Math.PI * 0.65;
    group.add(soldier3);
  }

  // Standby Police Patrol Car parked firmly near checkpoint approach (kept tucked aside on open checkpoints)
  const cop = buildPoliceCar(textures);
  cop.group.position.set(10.2, -0.02, -15.5);
  cop.group.rotation.y = 0.25;
  if (!isOpen) {
    group.add(cop.group);
    addGroundShadow(10.2, -15.5, 3.2, 6.0, 0.25);
  }

  // Beacons
  const beaconLights: THREE.MeshStandardMaterial[] = [];
  for (const sx of [-5.8, 5.8]) {
    const bMat = new THREE.MeshStandardMaterial({
      color: isOpen ? 0x22c55e : 0xf59e0b,
      emissive: isOpen ? 0x22c55e : 0xff3b2f,
      emissiveIntensity: isOpen ? 1.2 : 1.5,
      roughness: 0.2,
    });
    beaconLights.push(bMat);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), bMat);
    bulb.position.set(sx, 6.6, 0);
    group.add(bulb);
  }

  // Jersey barriers forming chicane matching engine collision boxes (skipped on open checkpoints for clean free flow!)
  if (!isOpen) {
    const addBarrier = (lx: number, lz: number, bw: number, bl: number) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(bw, 1.05, bl), stripeMat);
      mesh.position.set(lx, 0.525, lz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    };
    addBarrier(-3.6 * laneSide, -11, 3.6, 0.9);
    addBarrier(3.4 * laneSide, 10, 3.6, 0.9);
  }

  // Boom gate arm widened smoothly to span the spacious road (raised open on empty checkpoints!)
  const armPivot = new THREE.Group();
  armPivot.position.set(-8.2, 1.15, 0);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.16, 0.16), stripeMat);
  arm.position.set(7.4, 0, 0);
  arm.castShadow = true;
  armPivot.add(arm);
  armPivot.rotation.z = isOpen ? Math.PI * 0.46 : 0;
  group.add(armPivot);

  rigRef.beaconLights = beaconLights;
  rigRef.armPivot = armPivot;
  rigRef.policeRed = cop.redLight;
  rigRef.policeBlue = cop.blueLight;
  rigRef.policeRedHalo = cop.redHalo;
  rigRef.policeBlueHalo = cop.blueHalo;
  rigRef.searchlightHead = searchlightRef;
  return rigRef;
}

export interface FuelStationBrand {
  title: string;
  sub: string;
  canopyColor: number;
  pumpColor: number;
  bgHex: string;
  accentHex: string;
}

export function buildFuelStation(
  textures: TexturePack,
  isElectric = false,
  brand?: FuelStationBrand,
): THREE.Group {
  const g = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x7c828a, roughness: 0.9 });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: brand ? brand.canopyColor : isElectric ? 0x0c4a6e : 0x165b42,
    roughness: 0.45,
    metalness: 0.2,
  });
  const pumpMat = new THREE.MeshStandardMaterial({
    color: brand ? brand.pumpColor : isElectric ? 0x38bdf8 : 0xf2b824,
    roughness: 0.35,
    metalness: 0.4,
  });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.72 });

  const apron = new THREE.Mesh(new THREE.BoxGeometry(12.2, 3.4, 28), concreteMat);
  apron.position.set(-10.6, -1.64, 0);
  apron.receiveShadow = true;
  g.add(apron);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.85, 16.0), canopyMat);
  canopy.position.set(-10.8, 5.5, 0);
  canopy.castShadow = true;
  g.add(canopy);

  const signTex = brand
    ? textures.makeCustomSign(brand.title, brand.sub, brand.bgHex, brand.accentHex)
    : isElectric
      ? textures.evSign
      : textures.fuelSign;
  const fasciaFront = new THREE.Mesh(
    new THREE.PlaneGeometry(9.4, 1.48),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.3 }),
  );
  fasciaFront.position.set(-10.8, 5.5, -8.04);
  fasciaFront.rotation.y = Math.PI;
  g.add(fasciaFront);

  const fasciaSide = fasciaFront.clone();
  fasciaSide.position.set(-5.96, 5.5, 0);
  fasciaSide.rotation.y = Math.PI / 2;
  g.add(fasciaSide);

  if (brand) {
    // Tall illuminated price totem pole sign for named fuel stations (e.g., كازية الشطني)
    const pylonPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.24, 7.6, 8),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.4 }),
    );
    pylonPole.position.set(-5.8, 3.8, -11.5);
    g.add(pylonPole);
    const pylonSign = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 2.2, 0.3),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.28, emissive: 0x450a0a, emissiveIntensity: 0.28 }),
    );
    pylonSign.position.set(-5.8, 7.5, -11.5);
    pylonSign.rotation.y = Math.PI;
    g.add(pylonSign);
  }

  for (const sx of [-7.8, -13.8]) {
    for (const sz of [-5.4, 5.4]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 5.6, 10), whiteMat);
      p.position.set(sx, 2.75, sz);
      p.castShadow = true;
      g.add(p);
    }
  }

  for (const sz of [-3.0, 3.0]) {
    const pump = new THREE.Mesh(new THREE.BoxGeometry(1.02, 2.15, 0.8), pumpMat);
    pump.position.set(-10.6, 1.07, sz);
    pump.castShadow = true;
    g.add(pump);
  }

  const glowPad = new THREE.Mesh(
    new THREE.PlaneGeometry(6.0, 17.5),
    new THREE.MeshBasicMaterial({
      color: isElectric ? 0x38bdf8 : 0x22c55e,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  glowPad.rotation.x = -Math.PI / 2;
  glowPad.position.set(-6.2, 0.06, 0);
  g.add(glowPad);

  // Parked forward-facing delivery truck beside gas station (no backward fuel tanker!)
  if (!isElectric) {
    const delivery = buildTrafficCar('delivery_truck', 0xd97706, textures);
    delivery.position.set(-13.8, 0, -11.5);
    delivery.rotation.y = 0.08;
    g.add(delivery);
  }

  return g;
}

export interface AnimatedPassengerRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  shadow: THREE.Mesh;
  baseScale: number;
}

export interface PassengerBuildOpts {
  shirtColor: number;
  pantsColor?: number;
  skinColor?: number;
  headStyle?: 'kuffiyeh' | 'hijab' | 'hair_dark' | 'hair_brown' | 'cap';
  hasBag?: boolean;
  scale?: number;
}

export function buildAnimatedPassenger(opts: PassengerBuildOpts): AnimatedPassengerRig {
  const root = new THREE.Group();
  const baseScale = opts.scale ?? 1;
  root.scale.setScalar(baseScale);

  const skinMat = new THREE.MeshStandardMaterial({
    color: opts.skinColor ?? 0xdcb48d,
    roughness: 0.68,
    metalness: 0.02,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: opts.shirtColor,
    roughness: 0.78,
    metalness: 0.04,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: opts.pantsColor ?? 0x1e293b,
    roughness: 0.86,
    metalness: 0.03,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.42,
    metalness: 0.14,
  });

  // Soft grounded contact shadow disc so passenger never floats on asphalt/concrete
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.32, 16),
    new THREE.MeshBasicMaterial({
      color: 0x090b10,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Articulated legs pivoted at hip height (y = 0.78); shoes touch y = 0.00!
  const makeLeg = (sideX: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(sideX, 0.78, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.072, 0.7, 10), pantsMat);
    thigh.position.y = -0.35;
    thigh.castShadow = true;
    legPivot.add(thigh);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.25), shoeMat);
    shoe.position.set(0, -0.735, 0.05);
    shoe.castShadow = true;
    legPivot.add(shoe);

    return legPivot;
  };
  const leftLeg = makeLeg(0.1);
  const rightLeg = makeLeg(-0.1);
  bodyPivot.add(leftLeg, rightLeg);

  // Pelvis / belt accent bridging legs & torso cleanly
  const belt = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.075, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x27201a, roughness: 0.52, metalness: 0.2 }),
  );
  belt.position.set(0, 0.81, 0);
  bodyPivot.add(belt);

  // Torso jacket / shirt
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.24), shirtMat);
  torso.position.set(0, 1.12, 0);
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Collar / neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.1, 8), skinMat);
  neck.position.set(0, 1.44, 0);
  bodyPivot.add(neck);

  // Articulated arms pivoted at shoulder height (y = 1.35)
  const makeArm = (sideX: number, withBag: boolean) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(sideX, 1.35, 0);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.055, 0.46, 8), shirtMat);
    sleeve.position.y = -0.23;
    sleeve.castShadow = true;
    armPivot.add(sleeve);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 8), skinMat);
    hand.position.y = -0.49;
    armPivot.add(hand);

    if (withBag) {
      const bagMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.62, metalness: 0.1 });
      const handle = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.12, 0.12),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 }),
      );
      handle.position.set(0.02, -0.56, 0);
      armPivot.add(handle);
      const suitcase = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.36), bagMat);
      suitcase.position.set(0.03, -0.76, 0);
      suitcase.castShadow = true;
      armPivot.add(suitcase);
    }

    return armPivot;
  };
  const leftArm = makeArm(0.26, Boolean(opts.hasBag));
  const rightArm = makeArm(-0.26, false);
  bodyPivot.add(leftArm, rightArm);

  // Head + headwear / hair accent
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 10), skinMat);
  head.position.set(0, 1.61, 0);
  head.castShadow = true;
  bodyPivot.add(head);

  const style = opts.headStyle ?? 'hair_dark';
  if (style === 'kuffiyeh') {
    const clothMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.88 });
    const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.21, 0.24, 10), clothMat);
    drape.position.set(0, 1.64, -0.02);
    bodyPivot.add(drape);
    const aqal = new THREE.Mesh(
      new THREE.TorusGeometry(0.155, 0.022, 6, 14),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.72 }),
    );
    aqal.rotation.x = Math.PI / 2;
    aqal.position.set(0, 1.72, 0);
    bodyPivot.add(aqal);
  } else if (style === 'hijab') {
    const scarfMat = new THREE.MeshStandardMaterial({ color: opts.shirtColor, roughness: 0.85 });
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.175, 10, 10), scarfMat);
    hood.position.set(0, 1.61, -0.025);
    bodyPivot.add(hood);
    const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.18, 10), scarfMat);
    wrap.position.set(0, 1.46, 0);
    bodyPivot.add(wrap);
  } else if (style === 'cap') {
    const capMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.65 });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.162, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
      capMat,
    );
    dome.position.set(0, 1.62, 0);
    bodyPivot.add(dome);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.026, 0.14), capMat);
    brim.position.set(0, 1.66, 0.16);
    bodyPivot.add(brim);
  } else {
    const hairMat = new THREE.MeshStandardMaterial({
      color: style === 'hair_brown' ? 0x451a03 : 0x18181b,
      roughness: 0.9,
    });
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.162, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
      hairMat,
    );
    hair.position.set(0, 1.63, -0.015);
    bodyPivot.add(hair);
  }

  // Subtle facing eyes so orientation reads cleanly up close
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111318 });
  for (const ex of [-0.055, 0.055]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), eyeMat);
    eye.position.set(ex, 1.62, 0.145);
    bodyPivot.add(eye);
  }

  return { root, bodyPivot, leftLeg, rightLeg, leftArm, rightArm, shadow, baseScale };
}

export function updatePassengerPose(
  rig: AnimatedPassengerRig,
  mode: 'idle_wave' | 'idle_wait' | 'walk' | 'crouch',
  phase: number,
  crouchAmount = 0,
): void {
  const c = THREE.MathUtils.clamp(crouchAmount, 0, 1);
  if (mode === 'walk') {
    const swing = Math.sin(phase) * 0.56;
    rig.leftLeg.rotation.x = swing;
    rig.rightLeg.rotation.x = -swing;
    rig.leftArm.rotation.x = -swing * 0.65;
    rig.leftArm.rotation.z = 0.08;
    rig.rightArm.rotation.x = swing * 0.65;
    rig.rightArm.rotation.z = -0.08;
    rig.bodyPivot.position.y = Math.abs(Math.sin(phase)) * 0.045 - c * 0.3;
    rig.bodyPivot.rotation.x = 0.06 + c * 0.32;
  } else if (mode === 'crouch') {
    // Duck smoothly down & lean forward into taxi door cabin without roof clipping!
    rig.leftLeg.rotation.x = -0.58 * c;
    rig.rightLeg.rotation.x = -0.35 * c;
    rig.leftArm.rotation.x = -0.45 * c;
    rig.leftArm.rotation.z = 0.06;
    rig.rightArm.rotation.x = -0.7 * c;
    rig.rightArm.rotation.z = -0.18 * c;
    rig.bodyPivot.position.y = -0.38 * c;
    rig.bodyPivot.rotation.x = 0.34 * c;
  } else if (mode === 'idle_wave') {
    rig.leftLeg.rotation.x = 0;
    rig.rightLeg.rotation.x = 0;
    rig.leftArm.rotation.x = Math.sin(phase * 0.5) * 0.05;
    rig.leftArm.rotation.z = 0.09;
    // Raise right arm high and wave clearly toward approaching taxi!
    rig.rightArm.rotation.x = -2.35 + Math.sin(phase * 2.2) * 0.14;
    rig.rightArm.rotation.z = -0.45 + Math.sin(phase * 3.1) * 0.28;
    rig.bodyPivot.position.y = Math.sin(phase * 0.9) * 0.02;
    rig.bodyPivot.rotation.x = 0;
  } else {
    rig.leftLeg.rotation.x = 0;
    rig.rightLeg.rotation.x = 0;
    rig.leftArm.rotation.x = 0;
    rig.leftArm.rotation.z = 0.07;
    rig.rightArm.rotation.x = 0;
    rig.rightArm.rotation.z = -0.07;
    rig.bodyPivot.position.y = Math.sin(phase * 0.7) * 0.015;
    rig.bodyPivot.rotation.x = 0;
  }
}

export interface PickupStopRig {
  group: THREE.Group;
  passengersGroup: THREE.Group;
  passengerRigs: AnimatedPassengerRig[];
  glowPad: THREE.Mesh;
  beacon: THREE.Group;
}

export function buildPickupStop(textures: TexturePack, waitingCount: number): PickupStopRig {
  const group = new THREE.Group();
  const shelterMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45 });
  const clothes = [0x1d4ed8, 0xb91c1c, 0x047857, 0x7c3aed];
  const headStyles: ('kuffiyeh' | 'hijab' | 'hair_dark' | 'hair_brown' | 'cap')[] = [
    'hair_dark',
    'hijab',
    'kuffiyeh',
    'cap',
  ];

  // Concrete passenger bay platform + curb + bench
  const padMesh = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.22, 8.8),
    new THREE.MeshStandardMaterial({ color: 0x8b919a, roughness: 0.9 }),
  );
  padMesh.position.set(-8.6, 0.11, 0);
  padMesh.receiveShadow = true;
  group.add(padMesh);
  const bench = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.45, 3.6),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 }),
  );
  bench.position.set(-9.1, 0.42, 0);
  group.add(bench);

  // Small stop canopy on right side (local -X)
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.24, 7.2), shelterMat);
  roof.position.set(-8.6, 2.95, 0);
  roof.castShadow = true;
  group.add(roof);
  for (const sz of [-3.1, 3.1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.95, 8), shelterMat);
    post.position.set(-8.6, 1.48, sz);
    group.add(post);
  }

  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 1.35, 0.14),
    new THREE.MeshStandardMaterial({ map: textures.pickupSign, roughness: 0.38 }),
  );
  sign.position.set(-8.0, 3.7, -3.2);
  sign.rotation.y = Math.PI;
  group.add(sign);

  const passengersGroup = new THREE.Group();
  const passengerRigs: AnimatedPassengerRig[] = [];
  for (let i = 0; i < waitingCount; i++) {
    const pz = -1.2 + i * 1.45;
    const rig = buildAnimatedPassenger({
      shirtColor: clothes[i % clothes.length],
      headStyle: headStyles[i % headStyles.length],
      hasBag: i === 0,
      scale: 0.96 + (i % 2) * 0.06,
    });
    // Sit safely back on concrete bay top (y = 0.22), facing road (+X) without touching asphalt
    rig.root.position.set(-7.95, 0.22, pz);
    rig.root.rotation.y = Math.PI / 2;
    updatePassengerPose(rig, 'idle_wave', i * 1.4);
    passengersGroup.add(rig.root);
    passengerRigs.push(rig);
  }
  group.add(passengersGroup);

  const glowPad = new THREE.Mesh(
    new THREE.PlaneGeometry(5.4, 18),
    new THREE.MeshBasicMaterial({
      color: 0x14b8a6,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  glowPad.rotation.x = -Math.PI / 2;
  glowPad.position.set(-3.2, 0.06, 0);
  group.add(glowPad);

  // High-visibility floating teal beacon above waiting passengers so drivers spot stops from far away
  const beacon = new THREE.Group();
  beacon.position.set(-7.5, 5.2, 0);
  const beaconDiamond = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.68, 0),
    new THREE.MeshBasicMaterial({ color: 0x2dd4bf }),
  );
  beaconDiamond.scale.set(0.9, 1.35, 0.9);
  beacon.add(beaconDiamond);
  const beaconRing = new THREE.Mesh(
    new THREE.RingGeometry(0.92, 1.16, 16),
    new THREE.MeshBasicMaterial({ color: 0x5eead4, side: THREE.DoubleSide, transparent: true, opacity: 0.72 }),
  );
  beaconRing.rotation.x = Math.PI / 2;
  beaconRing.position.y = -0.35;
  beacon.add(beaconRing);
  group.add(beacon);

  return { group, passengersGroup, passengerRigs, glowPad, beacon };
}

export function buildDropoffStation(textures: TexturePack, cityName = 'المدينة'): THREE.Group {
  const g = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x7b828c, roughness: 0.9 });
  const curbMat = new THREE.MeshStandardMaterial({ map: textures.curbStripes, roughness: 0.72 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.42, metalness: 0.38 });
  const fasciaMat = new THREE.MeshStandardMaterial({ color: 0xf2b824, roughness: 0.32, metalness: 0.55 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.limestone, roughness: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: 0xfef3c7,
    emissiveIntensity: 0.45,
    roughness: 0.15,
    metalness: 0.25,
  });
  const benchMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.82 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9b38c, roughness: 0.7 });
  const lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
  const clothes = [0x1d4ed8, 0x334155, 0x047857, 0x9a3412, 0x6d28d9];

  // Spacious paved multi-bay taxi complex plaza sitting cleanly OUTSIDE road asphalt (zero overlap/Z-fight!)
  const apron = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.14, 34), concreteMat);
  apron.position.set(-13.9, -0.05, 0);
  apron.receiveShadow = true;
  g.add(apron);

  const platform = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.36, 26), stoneMat);
  platform.position.set(-14.6, 0.18, 0);
  platform.receiveShadow = true;
  platform.castShadow = true;
  g.add(platform);

  const curbEdge = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 26), curbMat);
  curbEdge.position.set(-11.1, 0.19, 0);
  g.add(curbEdge);

  // Yellow safety bollards along passenger platform
  const bollardMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
  for (let bz = -10; bz <= 10; bz += 5) {
    const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.85, 8), bollardMat);
    bol.position.set(-11.5, 0.62, bz);
    bol.castShadow = true;
    g.add(bol);
  }

  // Grand stepped architectural terminal awning roof + golden fascia + warm lamps
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.52, 24), steelMat);
  canopy.position.set(-13.8, 4.6, 0);
  canopy.castShadow = true;
  g.add(canopy);
  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(9.9, 0.24, 24.3), fasciaMat);
  topTrim.position.set(-13.8, 4.92, 0);
  g.add(topTrim);

  for (const sx of [-10.0, -17.2]) {
    for (const sz of [-10.2, -3.4, 3.4, 10.2]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 4.6, 10), steelMat);
      col.position.set(sx, 2.3, sz);
      col.castShadow = true;
      g.add(col);
    }
  }
  for (const sz of [-7.5, -2.5, 2.5, 7.5]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 0.45), lampGlowMat);
    lamp.position.set(-12.6, 4.28, sz);
    g.add(lamp);
  }

  // Glass-walled Dispatch Office Booth ("مكتب المجمع") with AC unit & radio antenna mast
  const office = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.2, 5.8), stoneMat);
  office.position.set(-15.8, 1.95, 0);
  office.castShadow = true;
  g.add(office);
  const glassFront = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.75, 4.6), glassMat);
  glassFront.position.set(-13.68, 2.15, 0);
  g.add(glassFront);
  const officeDoor = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 2.15, 1.15),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 }),
  );
  officeDoor.position.set(-13.66, 1.4, -1.8);
  g.add(officeDoor);
  const acUnit = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.55, 0.95),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 }),
  );
  acUnit.position.set(-15.8, 3.85, 1.2);
  g.add(acUnit);
  // Dispatch radio antenna mast!
  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.09, 4.5, 6),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8 }),
  );
  mast.position.set(-15.8, 6.2, -1.6);
  g.add(mast);

  // Overhead trilingual Central Terminal sign ("مجمع [المدينة] المركزي")
  const complexTex = textures.makeComplexSign(cityName);
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(8.8, 2.4, 0.22),
    [
      steelMat,
      steelMat,
      steelMat,
      steelMat,
      new THREE.MeshStandardMaterial({ map: complexTex, roughness: 0.32 }),
      new THREE.MeshStandardMaterial({ map: complexTex, roughness: 0.32 }),
    ],
  );
  signBoard.position.set(-13.6, 6.2, -11.8);
  signBoard.rotation.y = Math.PI;
  signBoard.castShadow = true;
  g.add(signBoard);

  // Waiting wooden benches & colorful diverse passengers
  for (const bz of [-6.8, 6.8]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.52, 4.8), benchMat);
    bench.position.set(-14.6, 0.62, bz);
    g.add(bench);
  }
  const paxZ = [-8.6, -6.2, -4.4, 4.6, 6.4, 8.2, 1.6];
  paxZ.forEach((pz, idx) => {
    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 1.05, 8),
      new THREE.MeshStandardMaterial({ color: clothes[idx % clothes.length], roughness: 0.78 }),
    );
    torso.position.set(-13.2 + (idx % 2) * 0.45, 0.89, pz);
    g.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), skinMat);
    head.position.set(-13.2 + (idx % 2) * 0.45, 1.6, pz);
    g.add(head);
  });

  // Realistic parked waiting taxis (yellow sedan taxis + white minibus) cleanly inside side bays!
  const parkedTaxi = buildTrafficCar('sedan', 0xf1b818, textures);
  parkedTaxi.position.set(-9.6, 0.02, -12.6);
  g.add(parkedTaxi);

  const parkedBus = buildTrafficCar('minibus', 0xf8fafc, textures);
  parkedBus.position.set(-9.6, 0.02, 12.2);
  g.add(parkedBus);

  // Glowing golden arrival pull-in bay pad cleanly above asphalt with polygonOffset (zero flicker)
  const pad = new THREE.Mesh(
    new THREE.PlaneGeometry(6.0, 22),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(-3.1, 0.06, 0);
  g.add(pad);

  // Expanded Grand Garage wing for Qalqilya ("كراج الحديقة الكبير — كراج قلقيلية")!
  if (cityName.includes('قلقيلية')) {
    const bigLot = new THREE.Mesh(new THREE.BoxGeometry(22, 0.14, 52), concreteMat);
    bigLot.position.set(-18.5, 0.0, 2.0);
    bigLot.receiveShadow = true;
    g.add(bigLot);

    // Extra side canopy wing for buses & taxis
    const wingCanopy = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.45, 22), steelMat);
    wingCanopy.position.set(-24.2, 4.4, -10.0);
    wingCanopy.castShadow = true;
    g.add(wingCanopy);
    for (const wz of [-19, -10, -1]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 4.4, 8), steelMat);
      col.position.set(-20.4, 2.2, wz);
      col.castShadow = true;
      g.add(col);
    }
    // Painted parking bay lines & extra waiting yellow taxis + white minibuses
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    for (let z = -18; z <= 22; z += 5.5) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.03, 0.18), lineMat);
      strip.position.set(-23.0, 0.09, z);
      g.add(strip);
    }
    const extraTaxis: Array<[number, number, 'sedan' | 'minibus', number]> = [
      [-23.2, -15.2, 'sedan', 0xf1b818],
      [-23.2, -9.8, 'sedan', 0xf6c424],
      [-23.2, -4.2, 'minibus', 0xf8fafc],
      [-23.2, 13.5, 'minibus', 0xf8fafc],
      [-23.2, 19.2, 'sedan', 0xf1b818],
    ];
    for (const [tx, tz, kind, color] of extraTaxis) {
      const v = buildTrafficCar(kind, color, textures);
      v.position.set(tx, 0.05, tz);
      v.rotation.y = Math.PI / 2;
      g.add(v);
    }

    // Secondary crisp sign facing approaching cars: "كراج الحديقة الكبير"
    const subTex = textures.makeCustomSign(
      'كراج الحديقة الكبير',
      'خطوط نابلس · طولكرم · رام الله · جنين',
      '#0b3d2e',
      '#facc15',
    );
    const subBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 1.8),
      new THREE.MeshStandardMaterial({ map: subTex, roughness: 0.3 }),
    );
    subBoard.position.set(-18.5, 5.8, -22.5);
    subBoard.rotation.y = Math.PI;
    g.add(subBoard);
  }

  return g;
}

export function buildCityArch(ar: string, he: string, en: string, textures: TexturePack): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.limestone, roughness: 0.85 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf2b824, roughness: 0.32, metalness: 0.65 });

  for (const sx of [-10.8, 10.8]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.8, 12.6, 2.8), stoneMat);
    pillar.position.set(sx, 3.8, 0);
    pillar.castShadow = true;
    g.add(pillar);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.58, 3.2), goldMat);
    cap.position.set(sx, 10.2, 0);
    g.add(cap);
  }

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(24.8, 3.4, 2.2), stoneMat);
  lintel.position.set(0, 8.9, 0);
  lintel.castShadow = true;
  g.add(lintel);

  const bannerTex = textures.makeCitySign(ar, he, en, 0, true);
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(16.2, 3.2),
    new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.32 }),
  );
  banner.position.set(0, 8.9, -1.12);
  banner.rotation.y = Math.PI;
  g.add(banner);
  const bannerFront = banner.clone();
  bannerFront.position.set(0, 8.9, 1.12);
  bannerFront.rotation.y = 0;
  g.add(bannerFront);

  const turret = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.2, 3.2), stoneMat);
  turret.position.set(0, 12.1, 0);
  g.add(turret);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.55, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), goldMat);
  dome.position.set(0, 14.2, 0);
  g.add(dome);

  return g;
}

export function buildCitrusTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  g.scale.setScalar(scale);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.22, 1.65, 8),
    new THREE.MeshStandardMaterial({ color: 0x5c4028, roughness: 0.94 }),
  );
  trunk.position.y = 0.82;
  trunk.castShadow = true;
  g.add(trunk);
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x2e6f32, roughness: 0.85 });
  const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25, 1), canopyMat);
  canopy.position.y = 2.15;
  canopy.scale.set(1.08, 0.92, 1.08);
  canopy.castShadow = true;
  g.add(canopy);
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 6), orangeMat);
    fruit.position.set(Math.cos(a) * 0.95, 1.9 + (i % 2) * 0.45, Math.sin(a) * 0.95);
    g.add(fruit);
  }
  return g;
}

export function buildQalqilyaZoo(textures: TexturePack): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.limestone, roughness: 0.86 });
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.78 });
  const lawnMat = new THREE.MeshStandardMaterial({ color: 0x3b8c3b, roughness: 0.94 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf2b824, roughness: 0.3, metalness: 0.72 });
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.5, metalness: 0.65 });

  // Lush park lawn pad (local +X faces the road when placed on road left side)
  const lawn = new THREE.Mesh(new THREE.BoxGeometry(22, 0.24, 34), lawnMat);
  lawn.position.set(-11, 0.12, 0);
  lawn.receiveShadow = true;
  g.add(lawn);

  // Low stone wall + iron fence along front edge so players clearly see inside the zoo!
  for (const fz of [-11.5, 11.5]) {
    const lowWall = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.05, 10.2), stoneMat);
    lowWall.position.set(-0.6, 0.6, fz);
    lowWall.castShadow = true;
    g.add(lowWall);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 10.2), fenceMat);
    rail.position.set(-0.6, 2.05, fz);
    g.add(rail);
    for (let bz = -4.5; bz <= 4.5; bz += 1.5) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.0, 0.08), fenceMat);
      bar.position.set(-0.6, 1.55, fz + bz);
      g.add(bar);
    }
  }

  // Grand arched National Zoo entrance portal!
  for (const gz of [-5.2, 5.2]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(1.6, 6.2, 1.6), stoneMat);
    col.position.set(-0.5, 3.1, gz);
    col.castShadow = true;
    g.add(col);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), goldMat);
    cap.position.set(-0.5, 6.45, gz);
    g.add(cap);
  }
  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.1, 12.2), greenMat);
  archBeam.position.set(-0.5, 6.4, 0);
  archBeam.castShadow = true;
  g.add(archBeam);

  const zooTex = textures.makeCustomSign(
    'حديقة الحيوانات الوطنية',
    'قلقيلية · NATIONAL ZOO QALQILYA',
    '#14532d',
    '#fde047',
  );
  const zooSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 2.2, 10.8),
    [
      new THREE.MeshStandardMaterial({ map: zooTex, roughness: 0.35 }),
      new THREE.MeshStandardMaterial({ map: zooTex, roughness: 0.35 }),
      greenMat,
      greenMat,
      greenMat,
      greenMat,
    ],
  );
  zooSign.position.set(0.45, 6.5, 0);
  g.add(zooSign);

  // Sparkling zoo pond
  const pondRim = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.1, 0.36, 18), stoneMat);
  pondRim.position.set(-9.5, 0.3, -6.5);
  g.add(pondRim);
  const pondWater = new THREE.Mesh(
    new THREE.CylinderGeometry(3.35, 3.35, 0.38, 18),
    new THREE.MeshPhysicalMaterial({ color: 0x0284c7, roughness: 0.08, clearcoat: 1 }),
  );
  pondWater.position.set(-9.5, 0.31, -6.5);
  g.add(pondWater);

  // Wooden shaded viewing gazebo pavilion
  const gazBase = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 2.8, 0.3, 8),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 }),
  );
  gazBase.position.set(-14.5, 0.35, 6.5);
  g.add(gazBase);
  const gazRoof = new THREE.Mesh(
    new THREE.ConeGeometry(3.2, 1.8, 8),
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.82 }),
  );
  gazRoof.position.set(-14.5, 3.6, 6.5);
  gazRoof.castShadow = true;
  g.add(gazRoof);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 2.8, 6),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.88 }),
    );
    post.position.set(-14.5 + Math.cos(a) * 1.9, 1.7, 6.5 + Math.sin(a) * 1.9);
    g.add(post);
  }

  // Stylized composite 3D Giraffe visibly towering inside the enclosure!
  const giraffe = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.78 });
  const spotMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
  for (const [lx, lz] of [[-0.3, -0.55], [0.3, -0.55], [-0.3, 0.55], [0.3, 0.55]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 1.9, 8), coatMat);
    leg.position.set(lx, 0.95, lz);
    leg.castShadow = true;
    giraffe.add(leg);
  }
  const gBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 1.65), coatMat);
  gBody.position.set(0, 2.05, 0);
  gBody.castShadow = true;
  giraffe.add(gBody);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 2.55, 8), coatMat);
  neck.position.set(0, 3.45, 0.75);
  neck.rotation.x = 0.22;
  neck.castShadow = true;
  giraffe.add(neck);
  const gHead = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, 0.68), coatMat);
  gHead.position.set(0, 4.72, 1.25);
  giraffe.add(gHead);
  for (const sx of [-0.12, 0.12]) {
    const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.22, 6), spotMat);
    horn.position.set(sx, 4.96, 1.08);
    giraffe.add(horn);
  }
  for (const sp of [[0.49, 2.1, -0.2], [-0.49, 2.2, 0.3], [0.16, 3.3, 0.72]]) {
    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.28), spotMat);
    patch.position.set(sp[0], sp[1], sp[2]);
    giraffe.add(patch);
  }
  giraffe.position.set(-7.8, 0.24, 5.2);
  giraffe.rotation.y = 0.65;
  g.add(giraffe);

  // Two grazing gazelles / deer near the pond
  const deerMat = new THREE.MeshStandardMaterial({ color: 0xc28b59, roughness: 0.84 });
  for (const [dx, dz, rot] of [[-5.8, -1.8, 1.1], [-12.2, -1.4, -0.4]] as const) {
    const deer = new THREE.Group();
    const dBody = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 1.1), deerMat);
    dBody.position.y = 0.82;
    deer.add(dBody);
    for (const [lx, lz] of [[-0.18, -0.35], [0.18, -0.35], [-0.18, 0.35], [0.18, 0.35]]) {
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.65, 6), deerMat);
      l.position.set(lx, 0.32, lz);
      deer.add(l);
    }
    const dNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.52, 6), deerMat);
    dNeck.position.set(0, 1.18, 0.42);
    dNeck.rotation.x = 0.35;
    deer.add(dNeck);
    const dHead = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.34), deerMat);
    dHead.position.set(0, 1.44, 0.6);
    deer.add(dHead);
    deer.position.set(dx, 0.24, dz);
    deer.rotation.y = rot;
    g.add(deer);
  }

  // Lush citrus & olive trees inside zoo grounds
  for (const [tx, tz, sc] of [
    [-16.5, -11, 1.25],
    [-17.2, 0, 1.4],
    [-16.5, 12.2, 1.2],
    [-6.5, -12.5, 1.1],
    [-6.5, 12.5, 1.15],
  ] as const) {
    const tree = buildCitrusTree(sc);
    tree.position.set(tx, 0.24, tz);
    g.add(tree);
  }

  // Colorful decorative zoo banner flags
  const flagCols = [0xfacc15, 0xef4444, 0x38bdf8, 0x22c55e];
  for (let i = 0; i < 4; i++) {
    const pz = -12 + i * 8;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.4, 6), fenceMat);
    pole.position.set(-1.6, 2.2, pz);
    g.add(pole);
    const flag = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.68, 1.15),
      new THREE.MeshStandardMaterial({ color: flagCols[i], roughness: 0.7 }),
    );
    flag.position.set(-1.6, 3.9, pz + 0.55);
    g.add(flag);
  }

  return g;
}

export function buildAlFirdawsSupermarket(textures: TexturePack): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 });
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.42, metalness: 0.15 });
  const darkGreenMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.46 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: 0xfef3c7,
    emissiveIntensity: 0.5,
    roughness: 0.1,
    metalness: 0.22,
    clearcoat: 1,
  });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.92 });

  // Spacious paved supermarket parking apron
  const apron = new THREE.Mesh(new THREE.BoxGeometry(16, 0.16, 26), concreteMat);
  apron.position.set(-8, 0.08, 0);
  apron.receiveShadow = true;
  g.add(apron);

  // Main modern supermarket hall
  const building = new THREE.Mesh(new THREE.BoxGeometry(11.5, 6.4, 21), wallMat);
  building.position.set(-10.2, 3.2, 0);
  building.castShadow = true;
  building.receiveShadow = true;
  g.add(building);

  // Bright emerald & gold parapet fascia
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.8, 21.8), greenMat);
  fascia.position.set(-10.1, 6.8, 0);
  fascia.castShadow = true;
  g.add(fascia);

  // Wide illuminated storefront glass wall
  const windowBand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.4, 17.5), glassMat);
  windowBand.position.set(-4.42, 2.1, 0);
  g.add(windowBand);

  // Modern entrance awning canopy + sliding glass doors
  const awning = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.3, 19.2), darkGreenMat);
  awning.position.set(-3.2, 4.15, 0);
  awning.castShadow = true;
  g.add(awning);
  const doorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 2.9, 3.8),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.6 }),
  );
  doorFrame.position.set(-4.35, 1.55, 0);
  g.add(doorFrame);

  // Parking lot painted bays & customer cars out front
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  for (let pz = -10; pz <= 10; pz += 4.0) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.03, 0.16), stripeMat);
    stripe.position.set(-1.1, 0.17, pz);
    g.add(stripe);
  }
  const custA = buildTrafficCar('sedan', 0x3b82f6, textures);
  custA.position.set(-1.1, 0.16, -7.8);
  custA.rotation.y = Math.PI / 2;
  g.add(custA);
  const custB = buildTrafficCar('pickup', 0x9ca3af, textures);
  custB.position.set(-1.1, 0.16, 4.2);
  custB.rotation.y = Math.PI / 2;
  g.add(custB);

  // Tall glowing roadside pylon pole sign ("سوبر ماركت الفردوس") visible from far down the road!
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.38 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 8.8, 10), poleMat);
  pole.position.set(-0.6, 4.4, -12.0);
  pole.castShadow = true;
  g.add(pole);
  const pylonTex = textures.makeCustomSign(
    'سوبر ماركت الفردوس',
    'أسعار منافسة · كل يوم عروض',
    '#065f46',
    '#facc15',
  );
  const pylonBox = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 2.35, 0.35),
    new THREE.MeshStandardMaterial({ map: pylonTex, roughness: 0.25, emissive: 0x064e3b, emissiveIntensity: 0.32 }),
  );
  pylonBox.position.set(-0.6, 8.6, -12.0);
  pylonBox.rotation.y = Math.PI;
  pylonBox.castShadow = true;
  g.add(pylonBox);

  // Main glowing rooftop sign: "سوبر ماركت الفردوس"
  const signTex = textures.makeCustomSign(
    'سوبر ماركت الفردوس',
    'مواد غذائية · خضار وفواكه طازجة · مخبز وألبان',
    '#064e3b',
    '#fde047',
  );
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.3 });
  const signFront = new THREE.Mesh(new THREE.PlaneGeometry(15.2, 2.45), signMat);
  signFront.position.set(-3.98, 6.85, 0);
  signFront.rotation.y = Math.PI / 2;
  g.add(signFront);

  // Side-facing sign so approaching drivers see it clearly before entering the roundabout/garage!
  const signSide = signFront.clone();
  signSide.position.set(-9.5, 6.85, -10.95);
  signSide.rotation.y = Math.PI;
  g.add(signSide);

  // Shopping cart corral with miniature silver carts near the sliding doors
  const cartMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.78, roughness: 0.3 });
  for (let i = 0; i < 3; i++) {
    const cart = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 0.85), cartMat);
    cart.position.set(-3.4, 0.56, 3.6 + i * 0.95);
    g.add(cart);
  }

  // Covered outdoor colorful fruit/produce display stand with crates
  const crateCols = [0xef4444, 0xf97316, 0x22c55e, 0xfacc15, 0xa855f7];
  for (let i = 0; i < 5; i++) {
    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.78, 1.45),
      new THREE.MeshStandardMaterial({ color: crateCols[i], roughness: 0.72 }),
    );
    crate.position.set(-3.15, 0.56, -8.2 + i * 1.75);
    crate.castShadow = true;
    g.add(crate);
  }

  // Parked white delivery truck beside supermarket loading side
  const van = buildTrafficCar('delivery_truck', 0xf8fafc, textures);
  van.position.set(-2.2, 0.14, 10.6);
  g.add(van);

  return g;
}

export function buildGoldenDomeUniversity(textures: TexturePack): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.limestone, roughness: 0.84 });
  const whiteStone = new THREE.MeshStandardMaterial({ color: 0xf1ece1, roughness: 0.78 });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xfbbf24,
    roughness: 0.16,
    metalness: 0.94,
    clearcoat: 1.0,
    emissive: 0x78350f,
    emissiveIntensity: 0.12,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e3a5f,
    emissive: 0xfef08a,
    emissiveIntensity: 0.28,
    roughness: 0.14,
    metalness: 0.45,
  });
  const plazaMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.9 });

  // Grand terraced university courtyard plaza
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(28, 0.36, 38), plazaMat);
  plaza.position.set(-14, 0.18, 0);
  plaza.receiveShadow = true;
  g.add(plaza);

  // Monumental central academic hall
  const mainHall = new THREE.Mesh(new THREE.BoxGeometry(16, 10.5, 22), stoneMat);
  mainHall.position.set(-18, 5.4, 0);
  mainHall.castShadow = true;
  mainHall.receiveShadow = true;
  g.add(mainHall);

  // Flanking academic wings
  for (const wz of [-14.2, 14.2]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(14, 8.2, 8.4), whiteStone);
    wing.position.set(-16.5, 4.2, wz);
    wing.castShadow = true;
    wing.receiveShadow = true;
    g.add(wing);
    const wingCap = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.45, 8.8), goldMat);
    wingCap.position.set(-16.5, 8.4, wz);
    g.add(wingCap);
  }

  // Grand colonnade pillars facing the boulevard
  for (let pz = -8; pz <= 8; pz += 4) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 8.2, 12), whiteStone);
    pillar.position.set(-9.4, 4.3, pz);
    pillar.castShadow = true;
    g.add(pillar);
  }
  const porticoRoof = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.85, 19.2), stoneMat);
  porticoRoof.position.set(-9.8, 8.6, 0);
  porticoRoof.castShadow = true;
  g.add(porticoRoof);

  // Recessed tall arched windows on central facade
  for (let pz = -7.5; pz <= 7.5; pz += 3.75) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.2, 1.85), glassMat);
    win.position.set(-9.95, 5.2, pz);
    g.add(win);
  }

  // Iconic octagonal drum + gleaming GOLDEN DOME ("قبة ذهبية") + slender finial spire!
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.4, 3.6, 8), whiteStone);
  drum.position.set(-18, 12.2, 0);
  drum.castShadow = true;
  g.add(drum);
  const drumBand = new THREE.Mesh(new THREE.CylinderGeometry(5.45, 5.45, 0.48, 8), goldMat);
  drumBand.position.set(-18, 14.0, 0);
  g.add(drumBand);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(5.25, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
    goldMat,
  );
  dome.position.set(-18, 13.85, 0);
  dome.castShadow = true;
  g.add(dome);

  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.22, 3.6, 8), goldMat);
  spire.position.set(-18, 20.4, 0);
  g.add(spire);
  const crescentOrb = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), goldMat);
  crescentOrb.position.set(-18, 21.8, 0);
  g.add(crescentOrb);

  // Crisp University sign facing the road & approaching traffic
  const uniTex = textures.makeCustomSign(
    'جامعة قلقيلية — القبة الذهبية',
    'دوار الفاتح · صرح العلم والمعرفة · UNIVERSITY',
    '#0f2942',
    '#fbbf24',
  );
  const uniSign = new THREE.Mesh(
    new THREE.PlaneGeometry(14.6, 2.35),
    new THREE.MeshStandardMaterial({ map: uniTex, roughness: 0.3 }),
  );
  uniSign.position.set(-8.05, 9.8, 0);
  uniSign.rotation.y = Math.PI / 2;
  g.add(uniSign);

  const uniSide = uniSign.clone();
  uniSide.position.set(-16.5, 9.8, -18.5);
  uniSide.rotation.y = Math.PI;
  g.add(uniSide);

  // Ceremonial flags & cypress trees lining the plaza
  const flagMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.65 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8 });
  for (const fz of [-11.5, 11.5]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 8.2, 8), poleMat);
    pole.position.set(-4.2, 4.3, fz);
    g.add(pole);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.0, 1.85), flagMat);
    flag.position.set(-4.2, 7.6, fz + 0.9);
    g.add(flag);
  }
  for (const [tx, tz] of [[-4.8, -6.8], [-4.8, 6.8], [-4.8, -15.5], [-4.8, 15.5]] as const) {
    const cypress = buildCypressTree(1.25);
    cypress.position.set(tx, 0.36, tz);
    g.add(cypress);
  }

  return g;
}

export function buildMedianSegment(
  length: number,
  withTree: boolean,
  withLamp: boolean,
  isNight: boolean,
  textures: TexturePack,
): THREE.Group {
  const g = new THREE.Group();
  const curb = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 0.24, length),
    new THREE.MeshStandardMaterial({ map: textures.curbStripes, roughness: 0.78 }),
  );
  curb.position.y = 0.12;
  curb.receiveShadow = true;
  g.add(curb);

  const turf = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.28, Math.max(0.5, length - 0.15)),
    new THREE.MeshStandardMaterial({ color: 0x3b7a38, roughness: 0.92 }),
  );
  turf.position.y = 0.14;
  turf.receiveShadow = true;
  g.add(turf);

  if (withTree) {
    const tree = buildCitrusTree(0.68);
    tree.position.set(0, 0.24, 0);
    g.add(tree);
  } else {
    const shrub = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.36, 0),
      new THREE.MeshStandardMaterial({ color: 0x5c8a47, roughness: 0.88 }),
    );
    shrub.position.set(0, 0.42, 0);
    shrub.scale.set(1.0, 0.72, 1.8);
    g.add(shrub);
  }

  if (withLamp) {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.45, metalness: 0.72 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 6.8, 6), poleMat);
    pole.position.set(0, 3.55, 0);
    g.add(pole);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.12, 0.12), poleMat);
    bar.position.set(0, 6.85, 0);
    g.add(bar);
    const lampMat = new THREE.MeshStandardMaterial({
      color: isNight ? 0xffe4a1 : 0xd1d5db,
      emissive: isNight ? 0xffb84d : 0x000000,
      emissiveIntensity: isNight ? 1.9 : 0,
    });
    for (const bx of [-1.2, 1.2]) {
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.24), lampMat);
      bulb.position.set(bx, 6.76, 0);
      g.add(bulb);
    }
  }

  return g;
}

export function buildQalqilyaStorefront(
  signTex: THREE.CanvasTexture,
  wallColor = 0xe8e0d2,
  awningColor = 0x7f1d1d,
): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(9.0, 7.6, 13.5),
    new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.8 }),
  );
  body.position.set(-4.5, 3.8, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 2.8, 11.2),
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0xfef3c7,
      emissiveIntensity: 0.55,
      roughness: 0.18,
    }),
  );
  glass.position.set(0.05, 1.65, 0);
  g.add(glass);

  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.24, 12.2),
    new THREE.MeshStandardMaterial({ color: awningColor, roughness: 0.65 }),
  );
  awning.position.set(0.85, 3.35, 0);
  awning.rotation.z = -0.18;
  awning.castShadow = true;
  g.add(awning);

  const signBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(11.8, 2.15),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.28 }),
  );
  signBoard.position.set(0.12, 4.9, 0);
  signBoard.rotation.y = Math.PI / 2;
  g.add(signBoard);

  return g;
}

export function buildCityCafeSet(accentColor = 0xdc2626): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6 });
  const table = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.08, 12), woodMat);
  table.position.y = 0.78;
  g.add(table);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 0.76, 8), poleMat);
  leg.position.y = 0.38;
  g.add(leg);
  const umbPole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.35, 6), poleMat);
  umbPole.position.y = 1.22;
  g.add(umbPole);
  const umbrella = new THREE.Mesh(
    new THREE.ConeGeometry(1.45, 0.62, 8),
    new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.7 }),
  );
  umbrella.position.y = 2.45;
  umbrella.castShadow = true;
  g.add(umbrella);
  for (const cx of [-0.95, 0.95]) {
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.42), woodMat);
    chair.position.set(cx, 0.24, 0);
    g.add(chair);
  }
  return g;
}

export function buildStreetLamp(isNight: boolean): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.5, metalness: 0.7 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 6.2, 6), poleMat);
  pole.position.y = 3.1;
  g.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 0.12), poleMat);
  arm.position.set(0.75, 6.1, 0);
  g.add(arm);
  const lampMat = new THREE.MeshStandardMaterial({
    color: isNight ? 0xffe4a1 : 0xd1d5db,
    emissive: isNight ? 0xffb84d : 0x000000,
    emissiveIntensity: isNight ? 1.8 : 0,
  });
  const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.24), lampMat);
  bulb.position.set(1.35, 6.02, 0);
  g.add(bulb);
  return g;
}

/** Iconic upscale Olive Café ("أوليف كافيه") restaurant & lounge with patio terrace & seated guests */
export function buildOliveCafe(textures: TexturePack): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.limestone, roughness: 0.8 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x7c4a25, roughness: 0.86 });
  const oliveMat = new THREE.MeshStandardMaterial({ color: 0x2f4f2f, roughness: 0.55 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.8 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.58,
    roughness: 0.16,
  });

  // Raised wooden patio deck facing the road (+X side faces road when rotated)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.36, 22), deckMat);
  deck.position.set(-5.8, 0.18, 0);
  deck.receiveShadow = true;
  g.add(deck);

  // Two-story warm limestone restaurant pavilion
  const hall = new THREE.Mesh(new THREE.BoxGeometry(9.2, 8.2, 18.5), stoneMat);
  hall.position.set(-10.2, 4.3, 0);
  hall.castShadow = true;
  hall.receiveShadow = true;
  g.add(hall);

  // Olive green upper parapet band & glass facade
  const band = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.72, 18.9), oliveMat);
  band.position.set(-10.2, 8.45, 0);
  g.add(band);
  const windows = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.3, 15.8), glassMat);
  windows.position.set(-5.55, 2.25, 0);
  g.add(windows);
  const upperWindows = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.2, 15.2), glassMat);
  upperWindows.position.set(-5.55, 6.2, 0);
  g.add(upperWindows);

  // Grand olive awning & glowing pergola string lights
  const awning = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.28, 17.5), oliveMat);
  awning.position.set(-3.6, 4.0, 0);
  awning.rotation.z = -0.1;
  awning.castShadow = true;
  g.add(awning);

  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe4a1 });
  for (let bz = -8; bz <= 8; bz += 2.2) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 6), bulbMat);
    bulb.position.set(-1.7, 3.62, bz);
    g.add(bulb);
  }

  // Prominent illuminated sign: "أوليف كافيه · Olive Café"
  const signTex = textures.makeCustomSign(
    'أوليف كافيه · Olive Café',
    'مطعم · مشروبات · جلسات عائلية · قلقيلية',
    '#1f3a20',
    '#facc15',
  );
  const signMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(13.6, 2.35),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.25, emissive: 0x1a2e1a, emissiveIntensity: 0.35 }),
  );
  signMesh.position.set(-5.42, 5.15, 0);
  signMesh.rotation.y = Math.PI / 2;
  g.add(signMesh);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.55, 13.85), goldMat);
  frame.position.set(-5.54, 5.15, 0);
  g.add(frame);

  // Busy outdoor terrace café umbrellas, tables & seated patrons
  const umbColors = [0x365314, 0xd97706, 0x15803d, 0xf5f5f4];
  for (let i = 0; i < 4; i++) {
    const cz = -7.2 + i * 4.8;
    const set = buildCityCafeSet(umbColors[i % umbColors.length]);
    set.position.set(-3.1, 0.36, cz);
    g.add(set);
    // Seated patron beside each umbrella table
    const pCol = [0x1e40af, 0xb91c1c, 0x047857, 0x6d28d9][i % 4];
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.25, 0.85, 8),
      new THREE.MeshStandardMaterial({ color: pCol, roughness: 0.78 }),
    );
    body.position.set(-3.1 + (i % 2 === 0 ? -0.95 : 0.95), 0.92, cz);
    g.add(body);
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xd9b38c, roughness: 0.72 }),
    );
    head.position.set(-3.1 + (i % 2 === 0 ? -0.95 : 0.95), 1.5, cz);
    g.add(head);
  }

  // Potted olive trees flanking the entrance
  for (const tz of [-9.8, 9.8]) {
    const t = buildOliveTree(0.8);
    t.position.set(-2.5, 0.36, tz);
    g.add(t);
  }

  return g;
}

/** Authentic small West Bank town/village cluster (used for الفندق & النبي إلياس!) */
export function buildVillageCluster(
  title: string,
  subtitle: string,
  textures: TexturePack,
  isSmallTown = false,
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.limestone, roughness: 0.88 });
  const domeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.82 });

  const houseSpecs: Array<[number, number, number, number, number, boolean]> = isSmallTown
    ? [
        [-10, 0, -24, 9, 9.5, true],
        [-11, 0, -10, 10, 11.5, true],
        [-12, 0, 8, 9, 8.8, true],
        [-10, 0, 22, 8.5, 10.2, true],
        [-24, 0, -16, 10, 12.5, false],
        [-24, 0, 14, 11, 11.0, false],
      ]
    : [
        [-10, 0, -14, 8.5, 8.2, true],
        [-11, 0, 2, 9.2, 9.5, true],
        [-10, 0, 16, 8.0, 7.6, true],
      ];

  for (const [hx, hy, hz, hw, hh, shops] of houseSpecs) {
    const house = buildLimestoneHouse(hw, hh, 8.0, textures, true, shops);
    house.position.set(hx, hy, hz);
    house.rotation.y = Math.PI / 2;
    g.add(house);
  }

  // Mosque dome & slender minaret for the small town of Al-Nabi Ilyas
  if (isSmallTown) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(8.5, 6.2, 8.5), stoneMat);
    base.position.set(-22, 3.1, 0);
    base.castShadow = true;
    g.add(base);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.6, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
    dome.position.set(-22, 6.2, 0);
    g.add(dome);
    const minaret = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 13.5, 10), stoneMat);
    minaret.position.set(-18.5, 6.75, -3.5);
    minaret.castShadow = true;
    g.add(minaret);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.62, 2.2, 10), goldMat);
    spire.position.set(-18.5, 14.5, -3.5);
    g.add(spire);
  }

  // Lush olive trees framing the village entrance
  for (const [tx, tz, sc] of [
    [-4.8, -19, 0.9],
    [-4.6, 20, 0.85],
    [-16, -28, 1.0],
    [-16, 28, 0.95],
  ] as const) {
    const t = buildOliveTree(sc);
    t.position.set(tx, 0, tz);
    g.add(t);
  }

  // Village welcome sign facing oncoming traffic
  const signTex = textures.makeCustomSign(title, subtitle, '#0b3d2e', '#facc15');
  const signPost = buildHighwaySign(signTex, 5.4, 2.1);
  signPost.position.set(-2.2, 0, -26);
  signPost.rotation.y = Math.PI;
  g.add(signPost);

  return g;
}

/** Realistic hillside settlement backdrop overlooking Qalqilya checkpoint (red roofs, watchtower, retaining wall) */
export function buildHillsideSettlement(textures: TexturePack): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.92 });
  const houseMat = new THREE.MeshStandardMaterial({ color: 0xf1ece1, roughness: 0.8 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xb44c33, roughness: 0.72 });
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.5 });

  // Elevated rocky terraced ridge pad
  const terrace = new THREE.Mesh(new THREE.BoxGeometry(36, 9.0, 74), wallMat);
  terrace.position.set(-26, 2.5, 0);
  terrace.receiveShadow = true;
  g.add(terrace);

  // Perimeter security fence posts & mesh rail
  for (let fz = -34; fz <= 34; fz += 11) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 4.2, 6), fenceMat);
    post.position.set(-8.6, 8.8, fz);
    g.add(post);
  }
  const rail = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 2.4, 68),
    new THREE.MeshStandardMaterial({ color: 0x64748b, transparent: true, opacity: 0.45 }),
  );
  rail.position.set(-8.6, 8.2, 0);
  g.add(rail);

  // Signature rows of uniform white hillside homes with pitched terracotta red roofs
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 5; col++) {
      const hx = -18 - row * 12;
      const hz = -26 + col * 13;
      const hy = 7.0 + row * 2.2;
      const body = new THREE.Mesh(new THREE.BoxGeometry(7.6, 5.2, 8.4), houseMat);
      body.position.set(hx, hy + 2.6, hz);
      body.castShadow = true;
      g.add(body);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(6.0, 2.8, 4), roofMat);
      roof.position.set(hx, hy + 6.4, hz);
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(1.0, 1.0, 1.1);
      roof.castShadow = true;
      g.add(roof);
    }
  }

  // Tall concrete overlook watchtower at edge of the ridge
  const tower = buildWatchtower();
  tower.position.set(-10.5, 7.0, 28);
  g.add(tower);

  const stTex = textures.makeCustomSign(
    'منطقة حاجز قلقيلية',
    'التزم بالمسار · خفف السرعة · انتبه للأزمة',
    '#7c2d12',
    '#fbbf24',
  );
  const stSign = buildHighwaySign(stTex, 5.0, 1.9);
  stSign.position.set(-4.5, 0.2, -32);
  stSign.rotation.y = Math.PI;
  g.add(stSign);

  return g;
}

/** Overhead directional highway gantry for Qalqilya ("لافتات كراج قلقيلية وكراج الحديقة") */
export function buildQalqilyaDirectionalGantry(textures: TexturePack): THREE.Group {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.42, metalness: 0.72 });
  for (const px of [-10.4, 10.4]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 8.2, 8), steelMat);
    leg.position.set(px, 4.1, 0);
    leg.castShadow = true;
    g.add(leg);
  }
  const truss = new THREE.Mesh(new THREE.BoxGeometry(21.4, 0.45, 0.45), steelMat);
  truss.position.set(0, 8.0, 0);
  g.add(truss);

  const gTex = textures.makeCustomSign(
    '⬆ كراج الحديقة الكبير   |   ➡ أوليف كافيه   |   ⬅ دوار الزيتون',
    'كراج قلقيلية  ·  حديقة الحيوانات الوطنية  ·  سوبر ماركت الفردوس',
    '#0b3d2e',
    '#facc15',
  );
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(16.6, 2.55, 0.24),
    [
      steelMat,
      steelMat,
      steelMat,
      steelMat,
      new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.3 }),
      new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.3 }),
    ],
  );
  board.position.set(0, 7.6, 0.22);
  board.rotation.y = Math.PI;
  board.castShadow = true;
  g.add(board);

  return g;
}

/** Signature recognizable 3D monument landmark for EVERY West Bank city in the game! */
export function buildCityLandmark(cityId: CityId, textures: TexturePack): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.limestone, roughness: 0.82 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf2b824, roughness: 0.22, metalness: 0.86 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.4 });
  const waterMat = new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, roughness: 0.1, clearcoat: 1.0 });

  // Common landscaped limestone plaza base
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.6, 0.48, 24), stoneMat);
  plaza.position.y = 0.24;
  plaza.receiveShadow = true;
  g.add(plaza);

  const labelInfo: Record<CityId, [string, string]> = {
    nablus: ['ساعة نابلس التاريخية', 'NABLUS CLOCK TOWER'],
    ramallah: ['دوار المنارة — رام الله', 'AL-MANARA MONUMENT'],
    jenin: ['بوابة مرج ابن عامر — جنين', 'JENIN VICTORY ARCH'],
    tulkarm: ['ميدان جمال عبد الناصر — طولكرم', 'TULKARM CITRUS PLAZA'],
    qalqilya: ['معالم قلقيلية الخضراء', 'QALQILYA LANDMARK'],
    tubas: ['قوس وادي الباذان — طوباس', 'TUBAS VALLEY PAVILION'],
    bethlehem: ['برج ساحة المهد — بيت لحم', 'NATIVITY STAR TOWER'],
    hebron: ['الحرم الإبراهيمي — الخليل', 'IBRAHIMI SANCTUARY'],
  };

  if (cityId === 'nablus') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.2, 13.5, 4.2), stoneMat);
    base.position.y = 7.0;
    base.castShadow = true;
    g.add(base);
    const collar = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.65, 4.9), stoneMat);
    collar.position.y = 13.7;
    g.add(collar);
    const clockMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
    for (const [cx, cz, ry] of [
      [0, 2.15, 0],
      [0, -2.15, Math.PI],
      [2.15, 0, Math.PI / 2],
      [-2.15, 0, -Math.PI / 2],
    ] as const) {
      const f = new THREE.Mesh(new THREE.CircleGeometry(1.05, 18), clockMat);
      f.position.set(cx, 11.4, cz);
      f.rotation.y = ry;
      g.add(f);
    }
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.9, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), whiteMat);
    dome.position.y = 14.0;
    g.add(dome);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 2.1, 8), goldMat);
    spire.position.y = 16.4;
    g.add(spire);
  } else if (cityId === 'ramallah') {
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.7, 0.9, 20), stoneMat);
    basin.position.y = 0.85;
    g.add(basin);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(4.0, 4.0, 0.12, 20), waterMat);
    water.position.y = 1.3;
    g.add(water);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.0, 3.2), stoneMat);
    plinth.position.y = 2.6;
    plinth.castShadow = true;
    g.add(plinth);
    const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.35, 10.5, 4), stoneMat);
    obelisk.position.y = 9.0;
    obelisk.rotation.y = Math.PI / 4;
    obelisk.castShadow = true;
    g.add(obelisk);
    for (const [lx, lz] of [
      [-1.7, -1.7],
      [1.7, -1.7],
      [-1.7, 1.7],
      [1.7, 1.7],
    ] as const) {
      const guardian = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.15, 1.4), goldMat);
      guardian.position.set(lx, 1.85, lz);
      g.add(guardian);
    }
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 10), goldMat);
    finial.position.y = 14.6;
    g.add(finial);
  } else if (cityId === 'jenin') {
    for (const px of [-3.4, 3.4]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.8, 9.2, 2.6), stoneMat);
      pier.position.set(px, 4.8, 0);
      pier.castShadow = true;
      g.add(pier);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(9.6, 2.1, 2.8), stoneMat);
    lintel.position.y = 9.4;
    lintel.castShadow = true;
    g.add(lintel);
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 3.1), goldMat);
    body.position.set(0, 11.7, 0);
    body.rotation.x = -0.35;
    g.add(body);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.9, 0.8), goldMat);
    neck.position.set(0, 13.0, 1.2);
    neck.rotation.x = -0.3;
    g.add(neck);
    const wheat = new THREE.Mesh(
      new THREE.TorusGeometry(2.1, 0.22, 8, 24),
      new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.7 }),
    );
    wheat.position.set(0, 6.2, 0);
    g.add(wheat);
  } else if (cityId === 'tulkarm') {
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.8, 0.8, 24), stoneMat);
    pool.position.y = 0.8;
    g.add(pool);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 0.12, 24), waterMat);
    water.position.y = 1.2;
    g.add(water);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.7, 4.4, 16), stoneMat);
    ped.position.y = 3.2;
    g.add(ped);
    const giantOrange = new THREE.Mesh(
      new THREE.SphereGeometry(2.05, 18, 14),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.42 }),
    );
    giantOrange.position.y = 7.0;
    giantOrange.castShadow = true;
    g.add(giantOrange);
    const leaf = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.7, 0),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.75 }),
    );
    leaf.position.set(0.6, 9.2, 0);
    leaf.scale.set(1.6, 0.45, 0.9);
    g.add(leaf);
    for (const tz of [-4.6, 4.6]) {
      const c = buildCitrusTree(0.9);
      c.position.set(0, 0.45, tz);
      g.add(c);
    }
  } else if (cityId === 'tubas') {
    for (const ax of [-4.2, -1.4, 1.4, 4.2]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.1, 6.2, 2.2), stoneMat);
      col.position.set(ax, 3.4, 0);
      col.castShadow = true;
      g.add(col);
    }
    const deck = new THREE.Mesh(new THREE.BoxGeometry(10.6, 1.8, 2.5), stoneMat);
    deck.position.y = 7.1;
    deck.castShadow = true;
    g.add(deck);
    const channel = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.25, 1.4), waterMat);
    channel.position.y = 8.1;
    g.add(channel);
    const t = buildOliveTree(1.0);
    t.position.set(0, 0.45, -3.5);
    g.add(t);
  } else if (cityId === 'bethlehem') {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(4.4, 14.5, 4.4), stoneMat);
    tower.position.y = 7.4;
    tower.castShadow = true;
    g.add(tower);
    const belfry = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.4, 3.6), darkMat);
    belfry.position.y = 12.2;
    g.add(belfry);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 2.8, 4), stoneMat);
    roof.position.y = 16.0;
    roof.rotation.y = Math.PI / 4;
    g.add(roof);
    const starA = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.55, 0.35), goldMat);
    starA.position.y = 18.8;
    const starB = starA.clone();
    starB.rotation.z = Math.PI / 2;
    const starC = starA.clone();
    starC.rotation.z = Math.PI / 4;
    const starD = starA.clone();
    starD.rotation.z = -Math.PI / 4;
    g.add(starA, starB, starC, starD);
  } else if (cityId === 'hebron') {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(10.8, 8.2, 6.2), stoneMat);
    wall.position.y = 4.4;
    wall.castShadow = true;
    g.add(wall);
    for (let px = -4.6; px <= 4.6; px += 1.84) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.62, 8.4, 6.7), stoneMat);
      pil.position.set(px, 4.5, 0);
      g.add(pil);
    }
    for (const mx of [-4.6, 4.6]) {
      const min = new THREE.Mesh(new THREE.BoxGeometry(2.1, 13.8, 2.1), stoneMat);
      min.position.set(mx, 7.2, 2.2);
      min.castShadow = true;
      g.add(min);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1.15, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), whiteMat);
      dome.position.set(mx, 14.1, 2.2);
      g.add(dome);
      const fin = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), goldMat);
      fin.position.set(mx, 15.5, 2.2);
      g.add(fin);
    }
  } else {
    const t = buildOliveTree(1.3);
    t.position.y = 0.45;
    g.add(t);
  }

  const [ar, en] = labelInfo[cityId];
  const pTex = textures.makeCustomSign(ar, en, '#0f2942', '#facc15');
  const pSign = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 1.5, 0.16),
    new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.32 }),
  );
  pSign.position.set(0, 1.8, 6.4);
  pSign.castShadow = true;
  g.add(pSign);

  return g;
}

/** Grand traditional Palestinian family Diwan & Majlis house ("ديوان عائلي — بيت كبير ومجلس ولافتة") */
export function buildFamilyDiwan(
  title: string,
  subtitle: string,
  textures: TexturePack,
  accentHex = '#0b3d2e',
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.limestone, roughness: 0.8 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xede6d6, roughness: 0.74 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.82 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3317, roughness: 0.72 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.45 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.56,
    roughness: 0.16,
  });

  // Spacious paved limestone courtyard apron (+X side faces the road)
  const courtyard = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.24, 24.0), trimMat);
  courtyard.position.set(-7.8, 0.12, 0);
  courtyard.receiveShadow = true;
  g.add(courtyard);

  // Low traditional stone courtyard wall with wrought-iron top railing
  const lowWallA = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.05, 8.2), stoneMat);
  lowWallA.position.set(-0.35, 0.65, -7.8);
  const lowWallB = lowWallA.clone();
  lowWallB.position.z = 7.8;
  g.add(lowWallA, lowWallB);
  for (const lz of [-3.4, 3.4]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.2, 0.9), stoneMat);
    pillar.position.set(-0.35, 1.2, lz);
    pillar.castShadow = true;
    g.add(pillar);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), goldMat);
    cap.position.set(-0.35, 2.52, lz);
    g.add(cap);
  }

  // Grand elevated stone terrace platform & wide entry steps
  const terrace = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.72, 20.4), stoneMat);
  terrace.position.set(-9.4, 0.52, 0);
  terrace.receiveShadow = true;
  g.add(terrace);
  const steps = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.36, 7.6), trimMat);
  steps.position.set(-2.5, 0.34, 0);
  g.add(steps);

  // Grand two-story limestone Diwan house ("بيت كبير ومجلس")
  const mainHall = new THREE.Mesh(new THREE.BoxGeometry(9.6, 8.8, 18.6), stoneMat);
  mainHall.position.set(-10.8, 5.2, 0);
  mainHall.castShadow = true;
  mainHall.receiveShadow = true;
  g.add(mainHall);

  // Traditional overhanging roof cornice & upper veranda balustrade
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.65, 19.6), trimMat);
  cornice.position.set(-10.6, 9.75, 0);
  cornice.castShadow = true;
  g.add(cornice);
  const roofDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.15, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    trimMat,
  );
  roofDome.position.set(-10.8, 10.05, 0);
  g.add(roofDome);
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 1.5, 8), goldMat);
  spire.position.set(-10.8, 12.6, 0);
  g.add(spire);

  // Classical triple-arched colonnade porch ("رواق مجلس بأقواس")
  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.45, 17.8), trimMat);
  porchRoof.position.set(-4.5, 4.75, 0);
  porchRoof.castShadow = true;
  g.add(porchRoof);
  const porchRail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.85, 17.4), railMat);
  porchRail.position.set(-2.95, 5.38, 0);
  g.add(porchRail);
  for (const cz of [-7.6, -2.55, 2.55, 7.6]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 4.1, 10), trimMat);
    col.position.set(-3.2, 2.75, cz);
    col.castShadow = true;
    g.add(col);
  }
  for (const az of [-5.05, 0, 5.05]) {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.24, 8, 18, Math.PI), trimMat);
    arch.position.set(-3.2, 3.15, az);
    arch.rotation.y = Math.PI / 2;
    g.add(arch);
  }

  // Ornate wooden double entrance doors & glowing majlis chandelier windows
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.3, 2.5), woodMat);
  door.position.set(-5.96, 2.5, 0);
  g.add(door);
  for (const wz of [-5.6, 5.6]) {
    const winLow = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.35, 3.2), glassMat);
    winLow.position.set(-5.96, 2.65, wz);
    g.add(winLow);
    const winUp = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.1, 3.0), glassMat);
    winUp.position.set(-5.96, 7.1, wz);
    g.add(winUp);
  }
  const winCenterUp = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.2, 3.8), glassMat);
  winCenterUp.position.set(-5.96, 7.1, 0);
  g.add(winCenterUp);

  // Outdoor welcoming majlis seating (bench chairs & coffee table on porch)
  const sofaMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.78 });
  for (const sz of [-5.2, 5.2]) {
    const sofa = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.72, 2.8), sofaMat);
    sofa.position.set(-4.7, 1.24, sz);
    g.add(sofa);
    const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 10), goldMat);
    tbl.position.set(-3.9, 1.32, sz);
    g.add(tbl);
  }

  // Flanking olive & cypress trees framing the Diwan house
  for (const tz of [-10.4, 10.4]) {
    const t = buildOliveTree(0.95);
    t.position.set(-2.4, 0.2, tz);
    g.add(t);
    const c = buildCypressTree(1.0);
    c.position.set(-14.2, 0.2, tz);
    g.add(c);
  }

  // Prominent gold-framed illuminated Diwan sign ("لافتة الديوان") facing the road AND approaching traffic!
  const signTex = textures.makeCustomSign(title, subtitle, accentHex, '#facc15');
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.28 });

  // Main facade sign above the porch
  const frontSign = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 2.2), signMat);
  frontSign.position.set(-2.78, 5.55, 0);
  frontSign.rotation.y = Math.PI / 2;
  g.add(frontSign);
  const frontFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.4, 11.85), goldMat);
  frontFrame.position.set(-2.88, 5.55, 0);
  g.add(frontFrame);

  // Roadside standing plaque sign facing oncoming drivers clearly!
  const sidePost = buildHighwaySign(signTex, 5.4, 1.95);
  sidePost.position.set(-0.2, 0.2, -10.8);
  sidePost.rotation.y = Math.PI;
  g.add(sidePost);

  // Parked guest car outside the Diwan courtyard
  const guest = buildTrafficCar('sedan', 0xf8fafc, textures);
  guest.position.set(-1.3, 0.24, 6.2);
  g.add(guest);

  return g;
}

/** Modern Palestinian bank branch facade (body extends into local -X, front faces +X). */
export function buildBankBuilding(
  title: string,
  subtitle: string,
  brandHex: string,
  accentHex: string,
  wallColor: number,
  textures: TexturePack,
): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.72 });
  const brandMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(brandHex),
    roughness: 0.36,
    metalness: 0.22,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: 0xe0f2fe,
    emissiveIntensity: 0.36,
    roughness: 0.08,
    metalness: 0.35,
    clearcoat: 1.0,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.5 });

  // Paved marble entry apron
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(11.4, 0.22, 15.6),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 }),
  );
  apron.position.set(-5.7, 0.11, 0);
  apron.receiveShadow = true;
  g.add(apron);

  // Two-story corporate limestone & glass bank building
  const body = new THREE.Mesh(new THREE.BoxGeometry(9.6, 8.8, 14.4), wallMat);
  body.position.set(-5.6, 4.5, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Bold upper corporate parapet fascia
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(10.1, 1.9, 14.9), brandMat);
  fascia.position.set(-5.5, 8.95, 0);
  fascia.castShadow = true;
  g.add(fascia);

  // Tall reflective glass lobby & second-floor curtain wall
  const lowGlass = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.2, 10.6), glassMat);
  lowGlass.position.set(-0.76, 1.85, 0);
  g.add(lowGlass);
  const upGlass = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.8, 12.2), glassMat);
  upGlass.position.set(-0.76, 5.75, 0);
  g.add(upGlass);

  // Canopy overhang & recessed ATM kiosk alcove
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.28, 12.8), brandMat);
  canopy.position.set(-0.15, 3.7, 0);
  canopy.castShadow = true;
  g.add(canopy);
  const atm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.85, 1.15), darkMat);
  atm.position.set(-0.62, 1.25, -5.8);
  g.add(atm);
  const atmScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.52, 0.65),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
  );
  atmScreen.position.set(-0.38, 1.48, -5.8);
  g.add(atmScreen);

  // Chrome security bollards
  for (const bz of [-4.2, -1.8, 1.8, 4.2]) {
    const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.85, 8), darkMat);
    bol.position.set(-0.22, 0.56, bz);
    g.add(bol);
  }

  // Prominent illuminated bank signboards (front facing road + side facing oncoming drivers)
  const signTex = textures.makeCustomSign(title, subtitle, brandHex, accentHex);
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    roughness: 0.28,
    emissive: new THREE.Color(brandHex),
    emissiveIntensity: 0.25,
  });
  const frontSign = new THREE.Mesh(new THREE.PlaneGeometry(13.2, 2.05), signMat);
  frontSign.position.set(-0.42, 8.95, 0);
  frontSign.rotation.y = Math.PI / 2;
  g.add(frontSign);

  const sideSign = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 1.85), signMat);
  sideSign.position.set(-5.4, 8.95, -7.48);
  sideSign.rotation.y = Math.PI;
  g.add(sideSign);

  return g;
}

/** Vibrant juice & drinks shop "فراولة للمشاريب" (body extends into local -X, front faces +X). */
export function buildFarawlaDrinksShop(textures: TexturePack): THREE.Group {
  const g = new THREE.Group();
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfff1f2, roughness: 0.72 });
  const berryMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.42, metalness: 0.12 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xfecdd3,
    emissive: 0xfda4af,
    emissiveIntensity: 0.35,
    roughness: 0.16,
  });

  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(10.0, 0.2, 13.0),
    new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.88 }),
  );
  pad.position.set(-5.0, 0.1, 0);
  pad.receiveShadow = true;
  g.add(pad);

  const body = new THREE.Mesh(new THREE.BoxGeometry(8.2, 6.2, 11.4), creamMat);
  body.position.set(-5.2, 3.2, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const roofBand = new THREE.Mesh(new THREE.BoxGeometry(8.7, 1.4, 11.9), berryMat);
  roofBand.position.set(-5.1, 6.3, 0);
  g.add(roofBand);

  const windowFront = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.9, 9.2), glassMat);
  windowFront.position.set(-1.05, 1.75, 0);
  g.add(windowFront);

  const awning = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.24, 10.6), berryMat);
  awning.position.set(-0.25, 3.45, 0);
  awning.rotation.z = -0.14;
  awning.castShadow = true;
  g.add(awning);

  // Sculpted 3D Strawberry logo perched on roof!
  const berry = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.8, 12), berryMat);
  berry.rotation.x = Math.PI;
  berry.position.set(-2.2, 7.9, 0);
  g.add(berry);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.3, 0.35, 7), leafMat);
  crown.position.set(-2.2, 8.85, 0);
  g.add(crown);

  const signTex = textures.makeCustomSign(
    'فراولة للمشاريب',
    'عصائر طبيعية · كوكتيل · ميلك شيك · قلقيلية',
    '#9f1239',
    '#fde047',
  );
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    roughness: 0.25,
    emissive: 0x881337,
    emissiveIntensity: 0.32,
  });
  const frontSign = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 1.9), signMat);
  frontSign.position.set(-0.72, 6.3, 0);
  frontSign.rotation.y = Math.PI / 2;
  g.add(frontSign);
  const sideSign = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 1.7), signMat);
  sideSign.position.set(-5.0, 6.3, -5.98);
  sideSign.rotation.y = Math.PI;
  g.add(sideSign);

  // Outdoor sidewalk umbrella table sets
  for (const cz of [-3.6, 3.6]) {
    const t = buildCityCafeSet(0xe11d48);
    t.position.set(-0.1, 0.2, cz);
    t.scale.setScalar(0.85);
    g.add(t);
  }

  return g;
}

/** Authentic Palestinian limestone school "مدرسة المرابطين" (body extends into local -X, front faces +X). */
export function buildAlMurabiteenSchool(textures: TexturePack): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.limestone, roughness: 0.82 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf1ece1, roughness: 0.78 });
  const tealMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.48 });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: 0xfef3c7,
    emissiveIntensity: 0.32,
    roughness: 0.16,
  });
  const courtMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.9 });

  // Large paved school yard & sports court
  const yard = new THREE.Mesh(new THREE.BoxGeometry(20.0, 0.24, 28.0), courtMat);
  yard.position.set(-10.0, 0.12, 0);
  yard.receiveShadow = true;
  g.add(yard);

  // Perimeter stone school wall & entrance gate pillars
  for (const wz of [-8.8, 8.8]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.85, 10.2), stoneMat);
    wall.position.set(-0.4, 1.05, wz);
    wall.castShadow = true;
    g.add(wall);
  }
  for (const pz of [-3.5, 3.5]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.1, 1.1), stoneMat);
    pillar.position.set(-0.4, 2.1, pz);
    pillar.castShadow = true;
    g.add(pillar);
  }
  const gateBeam = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.5, 8.4), tealMat);
  gateBeam.position.set(-0.4, 4.65, 0);
  gateBeam.castShadow = true;
  g.add(gateBeam);

  // Main two-story school academic wing with rhythmic classroom windows
  const wing = new THREE.Mesh(new THREE.BoxGeometry(10.5, 9.2, 24.4), stoneMat);
  wing.position.set(-14.2, 4.7, 0);
  wing.castShadow = true;
  wing.receiveShadow = true;
  g.add(wing);

  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(11.1, 0.85, 25.0), tealMat);
  roofTrim.position.set(-14.2, 9.4, 0);
  g.add(roofTrim);

  for (let row = 0; row < 2; row++) {
    for (let wz = -9.6; wz <= 9.6; wz += 3.8) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.0, 2.2), winMat);
      win.position.set(-8.92, 2.8 + row * 3.8, wz);
      g.add(win);
    }
  }

  // Flagpole waving Palestinian flag in courtyard
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.11, 8.6, 8),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.72, roughness: 0.35 }),
  );
  pole.position.set(-4.8, 4.4, -7.2);
  g.add(pole);
  const flagCols = [0x0f172a, 0xffffff, 0x16a34a];
  for (let fi = 0; fi < 3; fi++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.42, 2.1),
      new THREE.MeshBasicMaterial({ color: flagCols[fi] }),
    );
    stripe.position.set(-4.8, 8.15 - fi * 0.42, -6.15);
    g.add(stripe);
  }
  const tri = new THREE.Mesh(
    new THREE.ConeGeometry(0.65, 0.95, 3),
    new THREE.MeshBasicMaterial({ color: 0xdc2626 }),
  );
  tri.rotation.x = Math.PI / 2;
  tri.position.set(-4.8, 7.73, -6.8);
  g.add(tri);

  // Prominent bilingual Arabic school sign on both gate & main building!
  const signTex = textures.makeCustomSign(
    'مدرسة المرابطين',
    'قلقيلية · Al-Murabiteen School',
    '#115e59',
    '#fde047',
  );
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.3 });
  const gateSign = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 1.38), signMat);
  gateSign.position.set(0.24, 4.65, 0);
  gateSign.rotation.y = Math.PI / 2;
  g.add(gateSign);

  const roofSign = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 2.2), signMat);
  roofSign.position.set(-8.62, 10.6, 0);
  roofSign.rotation.y = Math.PI / 2;
  g.add(roofSign);
  const roofFrame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.4, 13.8), trimMat);
  roofFrame.position.set(-8.76, 10.6, 0);
  g.add(roofFrame);

  // Courtyard shade olive trees
  for (const tz of [-11.5, 11.5]) {
    const t = buildOliveTree(0.85);
    t.position.set(-3.2, 0.24, tz);
    g.add(t);
  }

  return g;
}

/** Massive animated city LED advertising billboard screen ("شاشة إعلانات كبيرة متحركة"). */
export function buildAnimatedLedScreen(canvasTexture: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.78 });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.55,
    roughness: 0.3,
  });

  // Heavy twin steel pylon supports
  for (const pz of [-4.6, 4.6]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 8.8, 10), steelMat);
    leg.position.set(-1.2, 4.4, pz);
    leg.castShadow = true;
    g.add(leg);
  }
  const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.55, 10.8), steelMat);
  crossBeam.position.set(-1.2, 6.2, 0);
  g.add(crossBeam);

  // Heavy LED cabinet housing facing local +X (toward road & oncoming view)
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.75, 6.0, 14.8), steelMat);
  cabinet.position.set(-1.2, 9.2, 0);
  cabinet.castShadow = true;
  g.add(cabinet);

  // Glowing bezel strips along top & bottom edges
  for (const sy of [6.15, 12.25]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.18, 15.0), trimMat);
    strip.position.set(-1.2, sy, 0);
    g.add(strip);
  }

  // Live animated emissive LED screen panel on BOTH faces (+X and -X)
  const screenMat = new THREE.MeshBasicMaterial({ map: canvasTexture });
  const faceFront = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 5.4), screenMat);
  faceFront.position.set(-0.78, 9.2, 0);
  faceFront.rotation.y = Math.PI / 2;
  g.add(faceFront);

  const faceBack = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 5.4), screenMat);
  faceBack.position.set(-1.62, 9.2, 0);
  faceBack.rotation.y = -Math.PI / 2;
  g.add(faceBack);

  return g;
}

/**
 * Iconic Real Palestinian Universities & Bethlehem's Church of the Nativity + Manger Square!
 * Oriented facing local +X so when placed on the LEFT side (rotation.y = heading + Math.PI)
 * the grand facade, plaza & Arabic signboard face directly toward the road.
 */
export function buildCityIconicInstitution(cityId: CityId, textures: TexturePack): THREE.Group | null {
  if (
    cityId !== 'ramallah' &&
    cityId !== 'jenin' &&
    cityId !== 'nablus' &&
    cityId !== 'tulkarm' &&
    cityId !== 'bethlehem'
  ) {
    return null;
  }

  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.limestone, roughness: 0.82 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf5efe2, roughness: 0.72 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf2b824, roughness: 0.24, metalness: 0.82 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.35 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0ea5e9,
    roughness: 0.06,
    metalness: 0.38,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.2,
  });

  if (cityId === 'bethlehem') {
    // Extra-wide Grand Manger Square ("ساحة المهد الكبيرة") & Church of the Nativity ("كنيسة المهد")
    const plaza = new THREE.Mesh(new THREE.BoxGeometry(26, 0.22, 42), creamMat);
    plaza.position.set(-13.5, 0.02, 0);
    plaza.receiveShadow = true;
    g.add(plaza);

    const innerTile = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.06, 26),
      new THREE.MeshStandardMaterial({ color: 0xe2d6c1, roughness: 0.8 }),
    );
    innerTile.position.set(-8.5, 0.14, 0);
    innerTile.receiveShadow = true;
    g.add(innerTile);

    // Fortress-like pale limestone Basilica of the Nativity
    const nave = new THREE.Mesh(new THREE.BoxGeometry(12.5, 9.8, 22.0), stoneMat);
    nave.position.set(-19.5, 5.0, 0);
    nave.castShadow = true;
    nave.receiveShadow = true;
    g.add(nave);

    // Pitched roof over Basilica
    const roofL = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.45, 22.6), new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.65 }));
    roofL.position.set(-16.4, 10.9, 0);
    roofL.rotation.z = -0.34;
    g.add(roofL);
    const roofR = roofL.clone();
    roofR.position.set(-22.6, 10.9, 0);
    roofR.rotation.z = 0.34;
    g.add(roofR);

    // Famous low arched Door of Humility portal facing the wide square (+X)
    const portal = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.4, 4.8), stoneMat);
    portal.position.set(-13.1, 2.3, 0);
    g.add(portal);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.2, 1.5), new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.85 }));
    door.position.set(-12.35, 1.2, 0);
    g.add(door);

    // Tall stone Bell Tower on side corner with golden Bethlehem cross/star
    const tower = new THREE.Mesh(new THREE.BoxGeometry(4.4, 19.0, 4.4), stoneMat);
    tower.position.set(-16.0, 9.6, -12.6);
    tower.castShadow = true;
    g.add(tower);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(2.6, 3.8, 4), darkMat);
    spire.position.set(-16.0, 21.0, -12.6);
    spire.rotation.y = Math.PI / 4;
    g.add(spire);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.4, 0.24), goldMat);
    crossV.position.set(-16.0, 23.8, -12.6);
    g.add(crossV);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 1.4), goldMat);
    crossH.position.set(-16.0, 24.2, -12.6);
    g.add(crossH);

    // Cypress trees & glowing lanterns framing Manger Square
    for (const tz of [-16, -9, 9, 16]) {
      const tree = buildCypressTree(1.05);
      tree.position.set(-5.2, 0.14, tz);
      g.add(tree);
    }

    const signTex = textures.makeCustomSign('كنيسة المهد • ساحة المهد', 'CHURCH OF THE NATIVITY', '#1e293b', '#facc15');
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.2, 11.5), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.35 }));
    signBoard.position.set(-2.6, 4.2, 0);
    g.add(signBoard);
    for (const sz of [-4.8, 4.8]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 4.0, 8), darkMat);
      post.position.set(-2.6, 2.0, sz);
      g.add(post);
    }
    return g;
  }

  // Grand Palestinian University Campus (AAUP Ramallah, AAUP Jenin, An-Najah Nablus, PTUK Kadoorie Tulkarm)
  const meta: Record<'ramallah' | 'jenin' | 'nablus' | 'tulkarm', { ar: string; en: string; accent: number; signBg: string }> = {
    ramallah: {
      ar: 'الجامعة العربية الأمريكية',
      en: 'AAUP • RAMALLAH CAMPUS',
      accent: 0x0f766e,
      signBg: '#0c4a3e',
    },
    jenin: {
      ar: 'الجامعة العربية الأمريكية',
      en: 'AAUP • JENIN MAIN CAMPUS',
      accent: 0x0f766e,
      signBg: '#0c4a3e',
    },
    nablus: {
      ar: 'جامعة النجاح الوطنية',
      en: 'AN-NAJAH NATIONAL UNIVERSITY',
      accent: 0x1d4ed8,
      signBg: '#1e3a8a',
    },
    tulkarm: {
      ar: 'جامعة فلسطين التقنية - خضوري',
      en: 'PTUK • KADOORIE UNIVERSITY',
      accent: 0x15803d,
      signBg: '#14532d',
    },
  };
  const info = meta[cityId];
  const accentMat = new THREE.MeshStandardMaterial({ color: info.accent, roughness: 0.38, metalness: 0.25 });

  // Paved university courtyard plaza cleanly back from the road
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(20, 0.2, 34), creamMat);
  plaza.position.set(-10.5, 0.02, 0);
  plaza.receiveShadow = true;
  g.add(plaza);

  // Main campus building (single hero shadow caster)
  const mainHall = new THREE.Mesh(new THREE.BoxGeometry(10.5, 11.2, 26.0), cityId === 'tulkarm' ? creamMat : stoneMat);
  mainHall.position.set(-15.5, 5.7, 0);
  mainHall.castShadow = true;
  mainHall.receiveShadow = true;
  g.add(mainHall);

  // Symmetrical glossy glass wings + entrance atrium facing +X (toward road)
  const atrium = new THREE.Mesh(new THREE.BoxGeometry(1.6, 8.8, 9.2), glassMat);
  atrium.position.set(-9.9, 5.0, 0);
  g.add(atrium);

  for (const wz of [-8.8, 8.8]) {
    const winStrip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 6.2, 6.4), glassMat);
    winStrip.position.set(-10.18, 6.1, wz);
    g.add(winStrip);
  }

  // Grand entrance columns & accent fascia
  for (const cz of [-4.6, -2.2, 2.2, 4.6]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 7.6, 10), creamMat);
    col.position.set(-8.6, 3.9, cz);
    g.add(col);
  }
  const roofBand = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.9, 26.8), accentMat);
  roofBand.position.set(-15.4, 11.6, 0);
  g.add(roofBand);

  // Distinct signature crown per university
  if (cityId === 'ramallah' || cityId === 'jenin') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.8, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), goldMat);
    dome.position.set(-14.8, 12.0, 0);
    g.add(dome);
  } else if (cityId === 'nablus') {
    const crown = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.2, 8.0), glassMat);
    crown.position.set(-14.5, 13.4, 0);
    g.add(crown);
    const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 4.2, 8), goldMat);
    fin.position.set(-12.2, 16.0, 0);
    g.add(fin);
  } else {
    // Kadoorie heritage arched central tower
    const clockTow = new THREE.Mesh(new THREE.BoxGeometry(3.8, 5.2, 4.2), stoneMat);
    clockTow.position.set(-12.6, 14.2, 0);
    g.add(clockTow);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(2.8, 2.2, 4), accentMat);
    cap.position.set(-12.6, 17.8, 0);
    cap.rotation.y = Math.PI / 4;
    g.add(cap);
  }

  // Flagpole & courtyard trees (olive/citrus!)
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 7.2, 6), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7 }));
  pole.position.set(-4.2, 3.6, -9.5);
  g.add(pole);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.1, 2.0), new THREE.MeshBasicMaterial({ color: 0x16a34a }));
  flag.position.set(-4.2, 6.6, -10.5);
  g.add(flag);

  for (const tz of [-13.2, 13.2]) {
    const tree = cityId === 'tulkarm' ? buildCitrusTree(0.95) : buildOliveTree(1.0);
    tree.position.set(-5.0, 0.12, tz);
    g.add(tree);
  }

  // Large readable campus signboard facing the road (+X)
  const signTex = textures.makeCustomSign(info.ar, info.en, info.signBg, '#facc15');
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.3, 12.2), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.34 }));
  signBoard.position.set(-9.4, 13.2, 0);
  g.add(signBoard);

  return g;
}
