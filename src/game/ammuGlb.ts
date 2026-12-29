import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/addons/loaders/GLTFLoader.js';

export type AmmuClipKind = 'idle' | 'run' | 'shout' | 'scold';

/**
 * Clean optional drop-in override manager for an animated `ammu.glb`.
 *
 * Detection order (zero 404 console errors when absent!):
 * 1. Bundled drop-in at `src/assets/models/ammu.glb` (detected at build time via `import.meta.glob`).
 * 2. Explicit query param `?ammuGlb=<url>` (or `?ammuGlb=1` -> `./assets/models/ammu.glb`).
 * 3. Programmatic / drag-and-drop via `loadFromUrl(url)` or `loadFromFile(file)`.
 *
 * If no override exists or loading fails, the built-in procedural Ammu stays active seamlessly.
 */
export class AmmuGlbOverride {
  private readonly loader = new GLTFLoader();
  private readonly maxAnisotropy: number;
  private readonly targetHeight: number;
  private modelGroup: THREE.Group | null = null;
  private mixer: THREE.AnimationMixer | null = null;
  private actions: Partial<Record<AmmuClipKind, THREE.AnimationAction>> = {};
  private currentKind: AmmuClipKind | null = null;
  private loaded = false;
  private loadingToken = 0;

  constructor(maxAnisotropy: number, targetHeight = 1.82) {
    this.maxAnisotropy = Math.max(1, maxAnisotropy);
    this.targetHeight = targetHeight;
  }

  public isActive(): boolean {
    return this.loaded && this.modelGroup !== null;
  }

  public getModel(): THREE.Group | null {
    return this.modelGroup;
  }

  /**
   * Automatically checks for a bundled `src/assets/models/ammu.glb` or an explicit
   * `?ammuGlb=...` URL parameter without emitting any 404 requests on default loads.
   */
  public async tryAutoLoad(attachTo: THREE.Object3D, onLoaded?: () => void): Promise<boolean> {
    const bundledModules = import.meta.glob('/src/assets/models/ammu.glb', {
      query: '?url',
      import: 'default',
    });
    const bundledLoader = bundledModules['/src/assets/models/ammu.glb'];
    if (bundledLoader) {
      try {
        const resolvedUrl = (await bundledLoader()) as string;
        if (resolvedUrl) {
          return this.loadFromUrl(resolvedUrl, attachTo, onLoaded);
        }
      } catch {
        // Silently fall back to built-in Ammu
      }
    }

    if (typeof window !== 'undefined') {
      const param = new URLSearchParams(window.location.search).get('ammuGlb');
      if (param) {
        const url = param === '1' || param === 'true' ? './assets/models/ammu.glb' : param;
        // Restrict to safe relative paths or http/https/blob URLs
        if (
          url.startsWith('/') ||
          url.startsWith('./') ||
          url.startsWith('http://') ||
          url.startsWith('https://') ||
          url.startsWith('blob:')
        ) {
          return this.loadFromUrl(url, attachTo, onLoaded);
        }
      }
    }

    return false;
  }

  public async loadFromFile(
    file: File,
    attachTo: THREE.Object3D,
    onLoaded?: () => void,
  ): Promise<boolean> {
    const objectUrl = URL.createObjectURL(file);
    try {
      return await this.loadFromUrl(objectUrl, attachTo, onLoaded);
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  public async loadFromUrl(
    url: string,
    attachTo: THREE.Object3D,
    onLoaded?: () => void,
  ): Promise<boolean> {
    const token = ++this.loadingToken;
    try {
      const gltf = await new Promise<GLTF>((resolve, reject) => {
        this.loader.load(url, resolve, undefined, reject);
      });
      if (token !== this.loadingToken) {
        this.disposeGltf(gltf.scene);
        return false;
      }

      this.clear(attachTo);

      const wrapper = new THREE.Group();
      wrapper.name = 'ammu_glb_override';
      const inner = gltf.scene;

      // Enable shadows, grounded lighting, and crisp max anisotropy textures
      inner.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          const std = m as THREE.MeshStandardMaterial;
          if (!std) continue;
          if ('envMapIntensity' in std) std.envMapIntensity = 0.45;
          for (const map of [std.map, std.normalMap, std.roughnessMap, std.metalnessMap, std.emissiveMap]) {
            if (map) {
              map.anisotropy = this.maxAnisotropy;
              map.needsUpdate = true;
            }
          }
        }
      });

      // Normalize height & ground feet flush at y = 0, centered on X/Z
      inner.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(inner);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      const safeH = size.y > 0.01 ? size.y : 1;
      const scale = this.targetHeight / safeH;
      inner.scale.setScalar(scale);
      inner.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

      // Standard GLTF/Mixamo characters face +Z; rotate so forward matches built-in rig (-Z)
      wrapper.rotation.y = Math.PI;
      wrapper.add(inner);
      attachTo.add(wrapper);

      this.modelGroup = wrapper;
      this.loaded = true;
      this.currentKind = null;

      // Setup AnimationMixer & map clips smoothly across game states
      if (gltf.animations && gltf.animations.length > 0) {
        const mixer = new THREE.AnimationMixer(inner);
        this.mixer = mixer;
        this.actions = this.mapClips(mixer, gltf.animations);
        this.setAnimation('idle', 1.0, 0);
      }

      onLoaded?.();
      return true;
    } catch {
      return false;
    }
  }

  private mapClips(
    mixer: THREE.AnimationMixer,
    clips: THREE.AnimationClip[],
  ): Partial<Record<AmmuClipKind, THREE.AnimationAction>> {
    const findClip = (patterns: RegExp[]): THREE.AnimationClip | undefined => {
      for (const re of patterns) {
        const match = clips.find((c) => re.test(c.name));
        if (match) return match;
      }
      return undefined;
    };

    const runClip =
      findClip([/run/i, /sprint/i, /chase/i, /jog/i, /walk/i]) ?? clips[0];
    const idleClip =
      findClip([/idle/i, /stand/i, /wait/i, /breath/i]) ?? runClip;
    const shoutClip =
      findClip([/shout/i, /yell/i, /angry/i, /scold/i, /wave/i, /attack/i, /talk/i]) ??
      idleClip;
    const scoldClip =
      findClip([/scold/i, /angry/i, /shout/i, /talk/i, /wave/i, /idle/i]) ??
      shoutClip;

    const actions: Partial<Record<AmmuClipKind, THREE.AnimationAction>> = {};
    if (idleClip) actions.idle = mixer.clipAction(idleClip);
    if (runClip) actions.run = mixer.clipAction(runClip);
    if (shoutClip) actions.shout = mixer.clipAction(shoutClip);
    if (scoldClip) actions.scold = mixer.clipAction(scoldClip);
    return actions;
  }

  public setAnimation(kind: AmmuClipKind, timeScale = 1.0, fadeSec = 0.22): void {
    if (!this.mixer) return;
    const nextAction = this.actions[kind] ?? this.actions.idle ?? this.actions.run;
    if (!nextAction) return;

    nextAction.setEffectiveTimeScale(timeScale);
    if (this.currentKind === kind && nextAction.isRunning()) {
      return;
    }

    const prevAction = this.currentKind ? this.actions[this.currentKind] : undefined;
    if (prevAction && prevAction !== nextAction) {
      prevAction.fadeOut(fadeSec);
    }

    nextAction.enabled = true;
    nextAction.setEffectiveWeight(1);
    if (fadeSec > 0) {
      nextAction.reset().fadeIn(fadeSec).play();
    } else {
      nextAction.reset().play();
    }
    this.currentKind = kind;
  }

  public update(dt: number): void {
    if (this.mixer && this.loaded) {
      this.mixer.update(dt);
    }
  }

  public clear(attachTo?: THREE.Object3D): void {
    if (this.mixer) {
      this.mixer.stopAllAction();
      this.mixer = null;
    }
    this.actions = {};
    this.currentKind = null;

    if (this.modelGroup) {
      if (attachTo) attachTo.remove(this.modelGroup);
      else this.modelGroup.parent?.remove(this.modelGroup);
      this.disposeGltf(this.modelGroup);
      this.modelGroup = null;
    }
    this.loaded = false;
  }

  private disposeGltf(root: THREE.Object3D): void {
    const geos = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>();
    const texs = new Set<THREE.Texture>();

    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      if (mesh.geometry) geos.add(mesh.geometry);
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of list) {
        if (!m) continue;
        mats.add(m);
        const std = m as THREE.MeshStandardMaterial;
        for (const t of [std.map, std.normalMap, std.roughnessMap, std.metalnessMap, std.emissiveMap]) {
          if (t) texs.add(t);
        }
      }
    });

    for (const g of geos) g.dispose();
    for (const m of mats) m.dispose();
    for (const t of texs) t.dispose();
  }
}
