import * as THREE from 'three';
import { attachGlbInto } from './glbAssets';
import { TexturePack } from './textures';
import { VehicleSpec } from './types';

export interface PlayerTaxiRig {
  root: THREE.Group;
  body: THREE.Group;
  wheels: THREE.Object3D[];
  frontSteerPivots: THREE.Object3D[];
  headlightMats: THREE.MeshStandardMaterial[];
  brakeLightMats: THREE.MeshStandardMaterial[];
  roofSignMat: THREE.MeshStandardMaterial;
  headlightBeamLeft: THREE.Mesh;
  headlightBeamRight: THREE.Mesh;
  shadowPlane: THREE.Mesh;
  cockpitGroup: THREE.Group;
  steeringWheel: THREE.Group;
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

function buildCockpitInterior(textures: TexturePack): { cockpitGroup: THREE.Group; steeringWheel: THREE.Group } {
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

  return { cockpitGroup, steeringWheel };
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
    roughness: isSport || isEv ? 0.18 : 0.28,
    metalness: isSport || isEv ? 0.48 : 0.24,
    clearcoat: 0.94,
    clearcoatRoughness: 0.08,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x1e2127,
    roughness: 0.72,
    metalness: 0.28,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: isEv ? 0x38bdf8 : 0xdbe2e8,
    roughness: 0.16,
    metalness: 0.92,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x121e28,
    roughness: 0.06,
    metalness: 0.15,
    clearcoat: 1.0,
    opacity: 0.9,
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

  const { cockpitGroup, steeringWheel } = buildCockpitInterior(textures);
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
          if (child !== glbWrap) child.visible = false;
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
    headlightBeamLeft,
    headlightBeamRight,
    shadowPlane,
    cockpitGroup,
    steeringWheel,
    halfWidth: isSuv ? 1.25 : width / 2,
    halfLength: isSuv ? 2.5 : length / 2,
  };
}

export type TrafficKind = 'sedan' | 'pickup' | 'minibus' | 'suv' | 'cargo_truck' | 'delivery_truck' | 'ambulance';

export function buildTrafficCar(
  kind: TrafficKind,
  colorHex: number,
  textures: TexturePack,
): THREE.Group {
  const g = new THREE.Group();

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
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x15222e, roughness: 0.14, metalness: 0.35 });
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
    roughness: 0.36,
    metalness: 0.28,
    clearcoat: 0.55,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x16222c,
    roughness: 0.12,
    metalness: 0.32,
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

export function buildRoundabout(textures: TexturePack): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.limestone, roughness: 0.85 });
  const curbMat = new THREE.MeshStandardMaterial({ map: textures.curbStripes, roughness: 0.72 });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x4d7c41, roughness: 0.92 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf2b824, roughness: 0.35, metalness: 0.7 });
  const asphaltMat = new THREE.MeshStandardMaterial({
    color: 0x2f333a,
    roughness: 0.86,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });

  // HUGE multi-lane circular roundabout plaza (20.5m radius = 41m wide square!)
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(20.5, 20.8, 0.14, 42), asphaltMat);
  ring.position.y = -0.02;
  ring.receiveShadow = true;
  g.add(ring);

  // Outer raised yellow/black perimeter apron curb markings (clean ring hint)
  const outerRingLine = new THREE.Mesh(
    new THREE.RingGeometry(19.1, 19.6, 42),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide }),
  );
  outerRingLine.rotation.x = -Math.PI / 2;
  outerRingLine.position.y = 0.065;
  g.add(outerRingLine);

  // Inner circulating dashed lane ring
  const innerGuide = new THREE.Mesh(
    new THREE.RingGeometry(11.8, 12.15, 42),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.68, side: THREE.DoubleSide }),
  );
  innerGuide.rotation.x = -Math.PI / 2;
  innerGuide.position.y = 0.065;
  g.add(innerGuide);

  // Radial junction exits flaring left & right off the roundabout plaza
  const exitArm = new THREE.Mesh(new THREE.BoxGeometry(58, 0.12, 11.2), asphaltMat);
  exitArm.position.y = -0.01;
  exitArm.receiveShadow = true;
  g.add(exitArm);

  // Central landscaped island (5.2m radius — leaving ~15m spacious circulating road!)
  const curb = new THREE.Mesh(new THREE.CylinderGeometry(5.1, 5.4, 0.62, 28), curbMat);
  curb.position.y = 0.31;
  curb.castShadow = true;
  curb.receiveShadow = true;
  g.add(curb);

  const turf = new THREE.Mesh(new THREE.CylinderGeometry(4.65, 4.65, 0.68, 28), grassMat);
  turf.position.y = 0.34;
  g.add(turf);

  // Decorative olive shrubs around the central monument
  const shrubMat = new THREE.MeshStandardMaterial({ color: 0x5f7e49, roughness: 0.9 });
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), shrubMat);
    shrub.position.set(Math.cos(ang) * 3.1, 1.0, Math.sin(ang) * 3.1);
    shrub.scale.set(1.1, 0.72, 1.1);
    shrub.castShadow = true;
    g.add(shrub);
  }

  // Iconic limestone city clock/monument pedestal + golden lantern crown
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

  // Boom gate arm (raised open on empty checkpoints!)
  const armPivot = new THREE.Group();
  armPivot.position.set(-6.4, 1.15, 0);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.16, 0.16), stripeMat);
  arm.position.set(5.4, 0, 0);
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

export function buildFuelStation(textures: TexturePack, isElectric = false): THREE.Group {
  const g = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x7c828a, roughness: 0.9 });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: isElectric ? 0x0c4a6e : 0x165b42,
    roughness: 0.45,
    metalness: 0.2,
  });
  const pumpMat = new THREE.MeshStandardMaterial({
    color: isElectric ? 0x38bdf8 : 0xf2b824,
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

  const signTex = isElectric ? textures.evSign : textures.fuelSign;
  const fasciaFront = new THREE.Mesh(
    new THREE.PlaneGeometry(9.2, 1.38),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.35 }),
  );
  fasciaFront.position.set(-10.8, 5.5, -8.04);
  fasciaFront.rotation.y = Math.PI;
  g.add(fasciaFront);

  const fasciaSide = fasciaFront.clone();
  fasciaSide.position.set(-5.96, 5.5, 0);
  fasciaSide.rotation.y = Math.PI / 2;
  g.add(fasciaSide);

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
    }),
  );
  glowPad.rotation.x = -Math.PI / 2;
  glowPad.position.set(-6.2, 0.05, 0);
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

export interface PickupStopRig {
  group: THREE.Group;
  passengersGroup: THREE.Group;
  glowPad: THREE.Mesh;
}

export function buildPickupStop(textures: TexturePack, waitingCount: number): PickupStopRig {
  const group = new THREE.Group();
  const shelterMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9b38c, roughness: 0.7 });
  const clothes = [0x1d4ed8, 0xb91c1c, 0x047857, 0x7c3aed];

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
  for (let i = 0; i < waitingCount; i++) {
    const pz = -1.2 + i * 1.4;
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 1.05, 8),
      new THREE.MeshStandardMaterial({ color: clothes[i % clothes.length], roughness: 0.75 }),
    );
    body.position.set(-7.6, 0.9, pz);
    passengersGroup.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), skinMat);
    head.position.set(-7.6, 1.62, pz);
    passengersGroup.add(head);
    // Raised waving hand
    const arm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.65, 6),
      new THREE.MeshStandardMaterial({ color: clothes[i % clothes.length] }),
    );
    arm.position.set(-7.28, 1.55, pz);
    arm.rotation.z = -0.55;
    passengersGroup.add(arm);
  }
  group.add(passengersGroup);

  const glowPad = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 15),
    new THREE.MeshBasicMaterial({
      color: 0x14b8a6,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
  );
  glowPad.rotation.x = -Math.PI / 2;
  glowPad.position.set(-3.2, 0.05, 0);
  group.add(glowPad);

  return { group, passengersGroup, glowPad };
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

  // Spacious paved multi-bay taxi complex plaza & raised passenger platform
  const apron = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.14, 34), concreteMat);
  apron.position.set(-13.8, 0.01, 0);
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
    torso.position.set(-12.7 + (idx % 2) * 0.5, 1.05, pz);
    g.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), skinMat);
    head.position.set(-12.7 + (idx % 2) * 0.5, 1.76, pz);
    g.add(head);
  });

  // Realistic parked waiting taxis (yellow sedan taxis + white minibus) inside side bays!
  const parkedTaxi = buildTrafficCar('sedan', 0xf1b818, textures);
  parkedTaxi.position.set(-8.9, 0.04, -12.6);
  g.add(parkedTaxi);

  const parkedBus = buildTrafficCar('minibus', 0xf8fafc, textures);
  parkedBus.position.set(-8.9, 0.04, 12.2);
  g.add(parkedBus);

  // Glowing golden arrival pull-in bay pad on the highway shoulder
  const pad = new THREE.Mesh(
    new THREE.PlaneGeometry(6.0, 22),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }),
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(-3.1, 0.05, 0);
  g.add(pad);

  return g;
}

export function buildCityArch(ar: string, he: string, en: string, textures: TexturePack): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.limestone, roughness: 0.85 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf2b824, roughness: 0.32, metalness: 0.65 });

  for (const sx of [-8.8, 8.8]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.8, 12.6, 2.8), stoneMat);
    pillar.position.set(sx, 3.8, 0);
    pillar.castShadow = true;
    g.add(pillar);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.58, 3.2), goldMat);
    cap.position.set(sx, 10.2, 0);
    g.add(cap);
  }

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(20.8, 3.3, 2.1), stoneMat);
  lintel.position.set(0, 8.9, 0);
  lintel.castShadow = true;
  g.add(lintel);

  const bannerTex = textures.makeCitySign(ar, he, en, 0, true);
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(14.6, 3.1),
    new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.32 }),
  );
  banner.position.set(0, 8.9, -1.08);
  banner.rotation.y = Math.PI;
  g.add(banner);
  const bannerFront = banner.clone();
  bannerFront.position.set(0, 8.9, 1.08);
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
