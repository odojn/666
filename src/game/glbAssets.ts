import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export type GlbModelKey =
  | 'fuel_tanker'
  | 'armored_suv'
  | 'army_base'
  | 'ambulance'
  | 'police_pickup';

interface GlbConfig {
  url: string;
  targetLength: number;
  rotationY?: number;
  sinkY?: number;
}

const GLB_CONFIGS: Record<GlbModelKey, GlbConfig> = {
  fuel_tanker: {
    url: '/models/aircraft-fuel-tanker-truck.glb',
    targetLength: 7.8,
    rotationY: 0,
    sinkY: 0.02,
  },
  armored_suv: {
    url: '/models/armored-black-suv.glb',
    targetLength: 4.85,
    rotationY: 0,
    sinkY: 0.09,
  },
  army_base: {
    url: '/models/army-base.glb',
    targetLength: 28,
    rotationY: 0,
    sinkY: 0.35,
  },
  ambulance: {
    url: '/models/box-ambulance-truck.glb',
    targetLength: 5.9,
    rotationY: 0,
    sinkY: 0.02,
  },
  police_pickup: {
    url: '/models/police-pickup-truck.glb',
    targetLength: 5.3,
    rotationY: 0,
    sinkY: 0.02,
  },
};

const loader = new GLTFLoader();
const prototypeCache = new Map<GlbModelKey, THREE.Group>();
const loadingPromises = new Map<GlbModelKey, Promise<THREE.Group | null>>();
const readyListeners = new Set<() => void>();

/** Kept as a no-op hook for compatibility; standard glTF 2.0 models require no WASM transcoder. */
export function configureGlbRenderer(_renderer: THREE.WebGLRenderer): void {
  // No KTX2/Meshopt WASM initialization — prevents startup hangs on software/mobile WebGL.
}

function normalizePrototype(raw: THREE.Group, cfg: GlbConfig): THREE.Group {
  const wrapper = new THREE.Group();
  raw.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(raw);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const horizontalLen = Math.max(size.z, size.x, 0.001);
  const scale = cfg.targetLength / horizontalLen;

  raw.scale.setScalar(scale);
  raw.rotation.y = cfg.rotationY ?? 0;
  raw.position.set(
    -center.x * scale,
    -box.min.y * scale - (cfg.sinkY ?? 0),
    -center.z * scale,
  );

  raw.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.isSharedGlb = true;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (m && 'envMapIntensity' in m) {
          (m as THREE.MeshStandardMaterial).envMapIntensity = 0.85;
        }
        if (m && 'metalness' in m && m.name === '') {
          const std = m as THREE.MeshStandardMaterial;
          if (std.roughnessMap) std.roughness = 1.0;
          if (std.metalnessMap) std.metalness = 1.0;
        }
      }
    }
  });

  wrapper.add(raw);
  wrapper.userData.glbKey = cfg.url;
  return wrapper;
}

export function loadGlbPrototype(key: GlbModelKey): Promise<THREE.Group | null> {
  const cached = prototypeCache.get(key);
  if (cached) return Promise.resolve(cached);

  const existing = loadingPromises.get(key);
  if (existing) return existing;

  const cfg = GLB_CONFIGS[key];
  const promise = new Promise<THREE.Group | null>((resolve) => {
    try {
      loader.load(
        cfg.url,
        (gltf) => {
          try {
            const normalized = normalizePrototype(gltf.scene, cfg);
            prototypeCache.set(key, normalized);
            loadingPromises.delete(key);
            readyListeners.forEach((cb) => cb());
            resolve(normalized);
          } catch {
            loadingPromises.delete(key);
            resolve(null);
          }
        },
        undefined,
        () => {
          loadingPromises.delete(key);
          resolve(null);
        },
      );
    } catch {
      loadingPromises.delete(key);
      resolve(null);
    }
  });

  loadingPromises.set(key, promise);
  return promise;
}

export function preloadAllGlbModels(): Promise<void> {
  // Load lightweight models sequentially after first frame so startup stays instant!
  const order: GlbModelKey[] = ['police_pickup', 'armored_suv', 'ambulance', 'army_base'];
  return new Promise((resolve) => {
    window.setTimeout(() => {
      void (async () => {
        for (const key of order) {
          await loadGlbPrototype(key);
        }
        resolve();
      })();
    }, 600);
  });
}

export function cloneGlbSync(key: GlbModelKey): THREE.Group | null {
  const proto = prototypeCache.get(key);
  if (!proto) return null;
  try {
    const clone = proto.clone(true);
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.userData.isSharedGlb = true;
      }
    });
    return clone;
  } catch {
    return null;
  }
}

export function isGlbReady(key: GlbModelKey): boolean {
  return prototypeCache.has(key);
}

/**
 * Safely attaches a cloned GLB model into `host`. If still downloading,
 * swaps it in lazily on completion without blocking gameplay or throwing.
 */
export function attachGlbInto(
  key: GlbModelKey,
  host: THREE.Group,
  onAttached?: (clone: THREE.Group) => void,
  scaleMult = 1,
): void {
  const sync = cloneGlbSync(key);
  if (sync) {
    if (scaleMult !== 1) sync.scale.setScalar(scaleMult);
    host.add(sync);
    onAttached?.(sync);
    return;
  }
  void loadGlbPrototype(key).then((proto) => {
    if (!proto || !host.parent) return;
    try {
      const clone = proto.clone(true);
      clone.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          obj.userData.isSharedGlb = true;
        }
      });
      if (scaleMult !== 1) clone.scale.setScalar(scaleMult);
      host.add(clone);
      onAttached?.(clone);
    } catch {
      // Fail silently — procedural fallback stays visible.
    }
  });
}

export function subscribeGlbReady(cb: () => void): () => void {
  readyListeners.add(cb);
  return () => readyListeners.delete(cb);
}
