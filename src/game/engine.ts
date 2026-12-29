import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { AmmuGlbOverride } from './ammuGlb';
import { SoundEngine } from './audio';
import {
  AmmuRig,
  CourierRig,
  RoomSegment,
  createAmmuRig,
  createCoinInstanceGeometries,
  createCourierRig,
  createFlyingSandalMesh,
  createObstacleMesh,
  createPowerUpMesh,
  createRoomSegment,
  createSandalWarningMesh,
  createWaterSpillMesh,
} from './models';
import { MaterialLibrary, createMaterialLibrary } from './textures';
import {
  ActivePowerUpState,
  COURIER_OUTFITS,
  DeathReason,
  GAME_CONSTANTS,
  GamePhase,
  HudSnapshot,
  MISSION_DEFS,
  MissionStats,
  MissionViewState,
  ObstacleKind,
  OutfitId,
  PowerUpType,
  QualityLevel,
  ROOM_LABELS,
  RoomKind,
  STORAGE_KEYS,
} from './types';

interface PooledObstacle {
  kind: ObstacleKind;
  mesh: THREE.Group;
  lane: number;
  z: number;
  active: boolean;
  slidTracked: boolean;
  nearMissPlayed: boolean;
}

interface PooledSpill {
  mesh: THREE.Group;
  lane: number;
  z: number;
  active: boolean;
  jumpedTracked: boolean;
  triggered: boolean;
}

interface PooledParcel {
  lane: number;
  x: number;
  y: number;
  z: number;
  baseY: number;
  phase: number;
  rotY: number;
  active: boolean;
  attracting: boolean;
}

interface GuideChevron {
  active: boolean;
  x: number;
  z: number;
  yaw: number;
}

interface PooledPowerUp {
  type: PowerUpType;
  mesh: THREE.Group;
  lane: number;
  y: number;
  z: number;
  phase: number;
  active: boolean;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  gravity: number;
  color: THREE.Color;
}

interface DustMote {
  x: number;
  y: number;
  z: number;
  speedY: number;
  phase: number;
  scale: number;
}

interface SplashRing {
  mesh: THREE.Mesh;
  active: boolean;
  age: number;
  duration: number;
}

const PARTICLE_POOL_SIZE = 220;
const DUST_COUNT = 85;
const COIN_POOL_SIZE = 96;
const POWERUP_POOL_SIZE = 12;
const ITEM_SHADOW_COUNT = COIN_POOL_SIZE + POWERUP_POOL_SIZE;
const CHEVRON_POOL_SIZE = 28;
const ROOM_SEQUENCE: readonly RoomKind[] = [
  'living',
  'kitchen',
  'veranda',
  'courtyard',
  'dining',
  'bedroom',
] as const;

const _vec3 = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scaleVec = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _euler = new THREE.Euler();

const COLOR_WATER = new THREE.Color(0x9be5fa);
const COLOR_WATER_WHITE = new THREE.Color(0xf2fcff);
const COLOR_FLOUR = new THREE.Color(0xfaf4e8);
const COLOR_FEATHER = new THREE.Color(0xfff5e0);
const COLOR_GOLD = new THREE.Color(0xffcf54);
const COLOR_CRIMSON = new THREE.Color(0xe04832);
const COLOR_DUST = new THREE.Color(0xdcc29e);
const COLOR_BAMBOO = new THREE.Color(0x88d45f);
const COLOR_SPICE = new THREE.Color(0xff8c2b);

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function readStorageNumber(key: string): number {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return 0;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

function readStorageBool(key: string, defaultVal = false): boolean {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return defaultVal;
    return raw === '1';
  } catch {
    return defaultVal;
  }
}

function readStorageQuality(): QualityLevel {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.QUALITY);
    if (raw === 'low' || raw === 'medium' || raw === 'high') return raw;
  } catch {
    // ignore
  }
  return 'high';
}

function writeStorage(key: string, val: string): void {
  try {
    window.localStorage.setItem(key, val);
  } catch {
    // ignore storage quota errors
  }
}

export class GhatRunnerEngine {
  private mountEl: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;

  private isSoftwareGl: boolean;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private mats!: MaterialLibrary;
  private courier!: CourierRig;
  private ammu!: AmmuRig;
  private ammuGlb!: AmmuGlbOverride;
  private keyLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private fillLight!: THREE.DirectionalLight;

  private sound: SoundEngine;

  // Object pools
  private roomPools: Record<RoomKind, RoomSegment[]> = {
    living: [],
    dining: [],
    kitchen: [],
    bedroom: [],
    veranda: [],
    courtyard: [],
  };
  private activeRooms: RoomSegment[] = [];
  private obstaclePools: Record<ObstacleKind, PooledObstacle[]> = {
    sofa: [],
    table: [],
    clothesline: [],
    curtain: [],
    almirah: [],
    fridge: [],
    cooking_pot: [],
    chicken: [],
  };
  private activeObstacles: PooledObstacle[] = [];
  private spillPool: PooledSpill[] = [];
  private parcelPool: PooledParcel[] = [];
  private powerUpPool: PooledPowerUp[] = [];
  private guideChevrons: GuideChevron[] = [];

  // Instanced batch meshes for 60fps pickups, grounded contact shadows & guide chevrons
  private coinDiscInst!: THREE.InstancedMesh;
  private coinRimInst!: THREE.InstancedMesh;
  private itemShadowInst!: THREE.InstancedMesh;
  private guideChevronInst!: THREE.InstancedMesh;

  private dustMesh!: THREE.InstancedMesh;
  private dustMotes: DustMote[] = [];
  private particleMesh!: THREE.InstancedMesh;
  private particles: Particle[] = [];
  private splashRings: SplashRing[] = [];

  // Quality & automatic FPS fallback
  private userQuality: QualityLevel;
  private activeQuality: QualityLevel;
  private autoQuality: boolean;
  private fpsAccumTime = 0;
  private fpsFrameCount = 0;
  private lowFpsStrikes = 0;

  // Runtime state
  private phase: GamePhase = 'title';
  private runTime = 0;
  private speed: number = GAME_CONSTANTS.BASE_SPEED;
  private distance = 0;
  private score = 0;
  private bestScore = 0;
  private isNewBest = false;
  private parcels = 0;
  private bankParcels = 0;
  private streak = 0;
  private bestStreak = 0;
  private streakTimer = 0;
  private multiplier = 1;
  private deathReason: DeathReason | null = null;
  private webglError: string | null = null;

  // Persistent progression
  private unlockedOutfits: OutfitId[] = ['saffron'];
  private equippedOutfit: OutfitId = 'saffron';
  private missionStats: MissionStats = {
    parcelsTotal: 0,
    gapsTotal: 0,
    netsTotal: 0,
    slidesTotal: 0,
    powerupsTotal: 0,
    bestRunDistance: 0,
    bestStreak: 0,
    completedIds: [],
  };
  private completedInRun = 0;
  private tutorialDone = false;
  private tutorialStep = 0;

  // Player kinematics
  private lane = 1;
  private playerX = 0;
  private prevPlayerX = 0;
  private playerVx = 0;
  private playerY = 0;
  private playerVy = 0;
  private grounded = true;
  private coyoteTimer = 0;
  private slideTimer = 0;
  private bufferedAction: 'jump' | 'slide' | null = null;
  private bufferTimer = 0;
  private squashY = 1;
  private squashVel = 0;
  private laneTilt = 0;
  private bankVel = 0;
  private clothLagX = 0;
  private clothLagZ = 0;
  private clothVelX = 0;
  private clothVelZ = 0;
  private satchelSwing = 0;
  private runCycle = 0;
  private lastFootstepHalf = 0;
  private invulnTimer = 0;
  private stumbled = false;
  private dyingTimer = 0;

  // Intro & Ammu spatial chase
  private introTimer = 0;
  private introShoutPlayed = false;
  private introJumpPlayed = false;
  private ammuX = 1.05;
  private prevAmmuX = 1.05;
  private ammuVx = 0;
  private ammuZ = -3.8;
  private ammuCloseTimer = 0;
  private ammuDangerActive = false;
  private ammuStepAccum = 0;
  private stumbleSlowTimer = 0;
  private blinkTimer = 0;

  // Ammu cartoon sandal throw state
  private sandalMesh!: THREE.Group;
  private sandalWarningMesh!: THREE.Group;
  private sandalState: 'idle' | 'warning' | 'flying' = 'idle';
  private sandalLane = 1;
  private sandalTimer = 0;
  private sandalCooldown = 8.5;
  private sandalZ = 3.2;
  private sandalHitChecked = false;
  private sandalWindupTimer = 0;

  // Power-ups
  private powerUpTimers: Record<PowerUpType, number> = {
    umbrella: 0,
    magnet: 0,
    shield: 0,
    pickle: 0,
  };
  private lastPowerUpSpawnZ = 0;
  private pickupBanner: string | null = null;
  private pickupBannerKey = 0;
  private pickupBannerTimer = 0;

  // World spawning
  private nextSpawnZ = 18;
  private roomCounter = 0;
  private lastSafeLane = 1;

  // Camera & feel
  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private fovBoost = 0;
  private camRoll = 0;
  private titleClock = 0;
  private camCurrentX = 0;
  private camCurrentY = 3.6;
  private camCurrentZ = 7.4;

  // Loop & lifecycle
  private frameId = 0;
  private lastFrameTime = 0;
  private hudEmitAccum = 0;
  private disposed = false;

  // Continuous rolling touch swipe tracking
  private touchAnchorX = 0;
  private touchAnchorY = 0;
  private touchActive = false;

  // Bound listeners
  private handleResizeBound: () => void;
  private handleKeyDownBound: (e: KeyboardEvent) => void;
  private handleBlurBound: () => void;
  private handleVisibilityBound: () => void;
  private handleTouchStartBound: (e: TouchEvent) => void;
  private handleTouchMoveBound: (e: TouchEvent) => void;
  private handleTouchEndBound: () => void;
  private handleContextLostBound: (e: Event) => void;
  private handleContextRestoredBound: () => void;
  private handleDragOverBound: (e: DragEvent) => void;
  private handleDropBound: (e: DragEvent) => void;

  constructor(mountEl: HTMLElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.mountEl = mountEl;
    this.onHudUpdate = onHudUpdate;

    this.bestScore = readStorageNumber(STORAGE_KEYS.BEST_SCORE);
    this.bestStreak = readStorageNumber(STORAGE_KEYS.BEST_STREAK);
    this.bankParcels = readStorageNumber(STORAGE_KEYS.BANK_PARCELS);
    this.tutorialDone = readStorageBool(STORAGE_KEYS.TUTORIAL_DONE);
    this.userQuality = readStorageQuality();
    this.activeQuality = this.userQuality;
    this.autoQuality = readStorageBool(STORAGE_KEYS.AUTO_QUALITY, true);
    this.loadOutfitsAndMissions();

    const savedMuted = readStorageBool(STORAGE_KEYS.MUTED);
    this.sound = new SoundEngine(savedMuted);
    this.isSoftwareGl = detectSoftwareGl();

    this.handleResizeBound = this.handleResize.bind(this);
    this.handleKeyDownBound = this.handleKeyDown.bind(this);
    this.handleBlurBound = this.handleBlur.bind(this);
    this.handleVisibilityBound = this.handleVisibility.bind(this);
    this.handleTouchStartBound = this.handleTouchStart.bind(this);
    this.handleTouchMoveBound = this.handleTouchMove.bind(this);
    this.handleTouchEndBound = this.handleTouchEnd.bind(this);
    this.handleContextLostBound = (e: Event) => {
      e.preventDefault();
      this.webglError = 'ডিসপ্লে থেমে গেছে। চালু করতে রিলোড করো।';
      this.emitHud();
    };
    this.handleContextRestoredBound = () => {
      this.webglError = null;
      this.emitHud();
    };
    this.handleDragOverBound = (e: DragEvent) => {
      if (e.dataTransfer?.types?.includes('Files')) {
        e.preventDefault();
      }
    };
    this.handleDropBound = (e: DragEvent) => {
      const file = Array.from(e.dataTransfer?.files ?? []).find((f) =>
        /\.glb$/i.test(f.name),
      );
      if (file) {
        e.preventDefault();
        void this.loadAmmuGlb(file);
      }
    };

    try {
      this.initScene();
      this.applyOutfitColors(this.equippedOutfit);
      this.initPools();
      this.applyQualitySettings(this.activeQuality);
      this.resetWorld(true);
      this.bindEvents();
      this.emitHud();
      this.lastFrameTime = performance.now();
      this.scheduleNextFrame();
    } catch {
      this.webglError = 'এই ডিভাইসে WebGL চালু নেই।';
      this.emitHud();
    }
  }

  private initScene(): void {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xdfd0ba);
    // No indoor fog so rooms, characters, and faces stay crisp and rich down the hall
    this.scene.fog = null;

    const w = this.mountEl.clientWidth || window.innerWidth;
    const h = this.mountEl.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(58, w / Math.max(h, 1), 0.25, 160);
    this.camera.position.set(0, 3.6, 7.2);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.9;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.mountEl.innerHTML = '';
    this.mountEl.appendChild(this.renderer.domElement);

    // Subtle RoomEnvironment reflections so metals/glass pop without washing out skin or clothes
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.28;
    pmrem.dispose();

    this.mats = createMaterialLibrary(this.renderer);

    // Low hemisphere bounce + one main directional key with soft shadows + one weak fill light
    this.hemiLight = new THREE.HemisphereLight(0xfff4e6, 0x3b2d22, 0.36);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff2dc, 1.75);
    this.keyLight.position.set(5.5, 9.5, 9.0);
    if (!this.isSoftwareGl) {
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(2048, 2048);
      this.keyLight.shadow.camera.near = 1.5;
      this.keyLight.shadow.camera.far = 42;
      const d = 14;
      this.keyLight.shadow.camera.left = -d;
      this.keyLight.shadow.camera.right = d;
      this.keyLight.shadow.camera.top = d;
      this.keyLight.shadow.camera.bottom = -d;
      this.keyLight.shadow.radius = 2.5;
      this.keyLight.shadow.bias = -0.0004;
      this.keyLight.shadow.normalBias = 0.025;
    }
    this.keyLight.target.position.set(0, 0, -4);
    this.scene.add(this.keyLight, this.keyLight.target);

    this.fillLight = new THREE.DirectionalLight(0xd8e6f7, 0.38);
    this.fillLight.position.set(-7.5, 4.5, 5.5);
    this.scene.add(this.fillLight);

    // Farhan & Ammu procedural rigs + independent ground contact shadows
    this.courier = createCourierRig(this.mats);
    this.ammu = createAmmuRig(this.mats);
    this.scene.add(this.courier.root, this.courier.shadow, this.ammu.root, this.ammu.shadow);

    // Ammu cartoon flying sandal & 1-second floor lane warning indicator
    this.sandalMesh = createFlyingSandalMesh(this.mats);
    this.sandalMesh.visible = false;
    this.sandalWarningMesh = createSandalWarningMesh(this.mats);
    this.sandalWarningMesh.visible = false;
    this.scene.add(this.sandalMesh, this.sandalWarningMesh);

    // Optional drop-in animated ammu.glb override (keeps built-in Ammu as seamless fallback)
    this.ammuGlb = new AmmuGlbOverride(this.renderer.capabilities.getMaxAnisotropy() || 1, 1.82);
    void this.ammuGlb.tryAutoLoad(this.ammu.root, () => {
      if (!this.disposed) this.ammu.body.visible = false;
    });

    // Bind Three.js AudioListener (camera) & PositionalAudio emitters (Ammu)
    this.sound.bindSceneObjects(this.camera, this.ammu.root);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private initPools(): void {
    // 5 Bangladeshi house room pools (2 of each kind recycled seamlessly)
    for (const kind of ROOM_SEQUENCE) {
      for (let i = 0; i < 2; i++) {
        const seg = createRoomSegment(this.mats, kind, i);
        seg.group.visible = false;
        this.scene.add(seg.group);
        this.roomPools[kind].push(seg);
      }
    }

    // Indoor obstacle pools
    const kinds: ObstacleKind[] = [
      'sofa',
      'table',
      'clothesline',
      'curtain',
      'almirah',
      'fridge',
      'cooking_pot',
      'chicken',
    ];
    for (const kind of kinds) {
      for (let i = 0; i < 8; i++) {
        const mesh = createObstacleMesh(kind, this.mats);
        mesh.visible = false;
        this.scene.add(mesh);
        this.obstaclePools[kind].push({
          kind,
          mesh,
          lane: 0,
          z: 0,
          active: false,
          slidTracked: false,
          nearMissPlayed: false,
        });
      }
    }

    // Water spill puddles replacing boat gaps
    for (let i = 0; i < 12; i++) {
      const mesh = createWaterSpillMesh(this.mats);
      mesh.visible = false;
      this.scene.add(mesh);
      this.spillPool.push({
        mesh,
        lane: 1,
        z: 0,
        active: false,
        jumpedTracked: false,
        triggered: false,
      });
    }

    // Instanced golden coin leading-line pool (2 draw calls total for up to 96 coins!)
    const coinGeos = createCoinInstanceGeometries();
    this.coinDiscInst = new THREE.InstancedMesh(coinGeos.disc, this.mats.coinGold, COIN_POOL_SIZE);
    this.coinDiscInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.coinDiscInst.frustumCulled = false;
    this.coinRimInst = new THREE.InstancedMesh(coinGeos.rim, this.mats.coinRim, COIN_POOL_SIZE);
    this.coinRimInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.coinRimInst.frustumCulled = false;
    _mat4.makeScale(0, 0, 0);
    for (let i = 0; i < COIN_POOL_SIZE; i++) {
      this.parcelPool.push({
        lane: 0,
        x: 0,
        y: 1.0,
        z: 0,
        baseY: 1.0,
        phase: i * 0.42,
        rotY: i * 0.25,
        active: false,
        attracting: false,
      });
      this.coinDiscInst.setMatrixAt(i, _mat4);
      this.coinRimInst.setMatrixAt(i, _mat4);
    }
    this.coinDiscInst.instanceMatrix.needsUpdate = true;
    this.coinRimInst.instanceMatrix.needsUpdate = true;
    this.scene.add(this.coinDiscInst, this.coinRimInst);

    // Single InstancedMesh for grounded contact shadows under every coin & power-up
    const shGeo = new THREE.PlaneGeometry(0.86, 0.86);
    shGeo.rotateX(-Math.PI / 2);
    this.itemShadowInst = new THREE.InstancedMesh(shGeo, this.mats.contactShadow, ITEM_SHADOW_COUNT);
    this.itemShadowInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.itemShadowInst.frustumCulled = false;
    this.itemShadowInst.renderOrder = 1;
    for (let i = 0; i < ITEM_SHADOW_COUNT; i++) {
      this.itemShadowInst.setMatrixAt(i, _mat4);
    }
    this.itemShadowInst.instanceMatrix.needsUpdate = true;
    this.scene.add(this.itemShadowInst);

    // Subtle instanced golden floor guide chevrons marking jump/slide/turn leading lines
    const chevGeo = new THREE.PlaneGeometry(0.95, 0.72);
    chevGeo.rotateX(-Math.PI / 2);
    this.guideChevronInst = new THREE.InstancedMesh(
      chevGeo,
      this.mats.guideChevron,
      CHEVRON_POOL_SIZE,
    );
    this.guideChevronInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.guideChevronInst.frustumCulled = false;
    this.guideChevronInst.renderOrder = 2;
    for (let i = 0; i < CHEVRON_POOL_SIZE; i++) {
      this.guideChevrons.push({ active: false, x: 0, z: 0, yaw: 0 });
      this.guideChevronInst.setMatrixAt(i, _mat4);
    }
    this.guideChevronInst.instanceMatrix.needsUpdate = true;
    this.scene.add(this.guideChevronInst);

    // Power-up pool
    for (const type of ['umbrella', 'magnet', 'shield', 'pickle'] as PowerUpType[]) {
      for (let i = 0; i < 4; i++) {
        const mesh = createPowerUpMesh(type, this.mats);
        mesh.visible = false;
        this.scene.add(mesh);
        this.powerUpPool.push({
          type,
          mesh,
          lane: 1,
          y: 1.25,
          z: 0,
          phase: Math.random() * Math.PI * 2,
          active: false,
        });
      }
    }

    // Instanced floating sunlit dust motes (subtle so they never haze the scene)
    const dGeo = new THREE.SphereGeometry(0.026, 5, 5);
    const dMat = new THREE.MeshBasicMaterial({
      color: 0xffecc0,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    this.mats.materials.push(dMat);
    this.dustMesh = new THREE.InstancedMesh(dGeo, dMat, DUST_COUNT);
    this.dustMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.dustMesh.frustumCulled = false;
    for (let i = 0; i < DUST_COUNT; i++) {
      this.dustMotes.push({
        x: (Math.random() - 0.5) * 9.2,
        y: 0.4 + Math.random() * 4.4,
        z: -Math.random() * 58 + 8,
        speedY: 0.08 + Math.random() * 0.16,
        phase: Math.random() * Math.PI * 2,
        scale: 0.65 + Math.random() * 0.9,
      });
    }
    this.scene.add(this.dustMesh);

    // Pooled InstancedMesh particle system (flour, feathers, water splashes, dust & sparkles)
    const pGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.mats.materials.push(pMat);
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, PARTICLE_POOL_SIZE);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        scaleX: 1,
        scaleY: 1,
        scaleZ: 1,
        gravity: 14,
        color: new THREE.Color(0xffffff),
      });
      _mat4.makeScale(0, 0, 0);
      this.particleMesh.setMatrixAt(i, _mat4);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.particleMesh);

    // Expanding floor splash rings for water spills
    const ringGeo = new THREE.RingGeometry(0.38, 0.68, 22);
    for (let i = 0; i < 4; i++) {
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xeafaff,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      this.mats.materials.push(ringMat);
      const mesh = new THREE.Mesh(ringGeo, ringMat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      this.scene.add(mesh);
      this.splashRings.push({ mesh, active: false, age: 0, duration: 0.65 });
    }
  }

  public setQuality(q: QualityLevel): void {
    this.userQuality = q;
    this.activeQuality = q;
    this.lowFpsStrikes = 0;
    writeStorage(STORAGE_KEYS.QUALITY, q);
    this.applyQualitySettings(q);
    this.emitHud();
  }

  public setAutoQuality(enabled: boolean): void {
    this.autoQuality = enabled;
    writeStorage(STORAGE_KEYS.AUTO_QUALITY, enabled ? '1' : '0');
    this.emitHud();
  }

  private applyQualitySettings(q: QualityLevel): void {
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.mats.sunShaftMat.opacity = 0.06;
      this.dustMesh.visible = q !== 'low';
      return;
    }
    const targetDpr = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(targetDpr);
    if (q === 'low') {
      this.renderer.shadowMap.enabled = false;
      this.mats.sunShaftMat.opacity = 0.04;
      this.dustMesh.visible = false;
    } else if (q === 'medium') {
      this.renderer.shadowMap.enabled = true;
      if (this.keyLight.shadow.mapSize.x !== 1024) {
        this.keyLight.shadow.map?.dispose();
        this.keyLight.shadow.map = null;
        this.keyLight.shadow.mapSize.set(1024, 1024);
      }
      this.mats.sunShaftMat.opacity = 0.08;
      this.dustMesh.visible = true;
    } else {
      this.renderer.shadowMap.enabled = true;
      if (this.keyLight.shadow.mapSize.x !== 2048) {
        this.keyLight.shadow.map?.dispose();
        this.keyLight.shadow.map = null;
        this.keyLight.shadow.mapSize.set(2048, 2048);
      }
      this.mats.sunShaftMat.opacity = 0.12;
      this.dustMesh.visible = true;
    }
    this.handleResize();
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResizeBound);
    window.addEventListener('keydown', this.handleKeyDownBound, { passive: false });
    window.addEventListener('blur', this.handleBlurBound);
    document.addEventListener('visibilitychange', this.handleVisibilityBound);
    this.mountEl.addEventListener('touchstart', this.handleTouchStartBound, { passive: false });
    this.mountEl.addEventListener('touchmove', this.handleTouchMoveBound, { passive: false });
    this.mountEl.addEventListener('touchend', this.handleTouchEndBound);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLostBound);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestoredBound);
    this.mountEl.addEventListener('dragover', this.handleDragOverBound);
    this.mountEl.addEventListener('drop', this.handleDropBound);
  }

  private unbindEvents(): void {
    window.removeEventListener('resize', this.handleResizeBound);
    window.removeEventListener('keydown', this.handleKeyDownBound);
    window.removeEventListener('blur', this.handleBlurBound);
    document.removeEventListener('visibilitychange', this.handleVisibilityBound);
    this.mountEl.removeEventListener('touchstart', this.handleTouchStartBound);
    this.mountEl.removeEventListener('touchmove', this.handleTouchMoveBound);
    this.mountEl.removeEventListener('touchend', this.handleTouchEndBound);
    this.mountEl.removeEventListener('dragover', this.handleDragOverBound);
    this.mountEl.removeEventListener('drop', this.handleDropBound);
    this.renderer?.domElement.removeEventListener('webglcontextlost', this.handleContextLostBound);
    this.renderer?.domElement.removeEventListener(
      'webglcontextrestored',
      this.handleContextRestoredBound,
    );
  }

  // Optional runtime override for dropping in an animated ammu.glb
  public async loadAmmuGlb(source: string | File): Promise<boolean> {
    if (!this.ammuGlb || !this.ammu) return false;
    const onLoaded = () => {
      if (!this.disposed) this.ammu.body.visible = false;
    };
    const ok =
      typeof source === 'string'
        ? await this.ammuGlb.loadFromUrl(source, this.ammu.root, onLoaded)
        : await this.ammuGlb.loadFromFile(source, this.ammu.root, onLoaded);
    if (!ok && !this.ammuGlb.isActive()) {
      this.ammu.body.visible = true;
    }
    return ok;
  }

  public clearAmmuGlb(): void {
    this.ammuGlb?.clear(this.ammu?.root);
    if (this.ammu) this.ammu.body.visible = true;
  }

  // Public API called by React UI
  public startGame(): void {
    this.sound.unlock();
    this.resetWorld(false);
    this.phase = 'intro';
    this.introTimer = 0;
    this.introShoutPlayed = false;
    this.introJumpPlayed = false;
    this.ammuX = 0.58;
    this.ammuZ = -0.58;
    this.ammu.root.position.set(this.ammuX, 0, this.ammuZ);
    this.ammu.root.rotation.set(0, Math.PI - 0.12, 0);
    this.ammu.root.visible = true;
    this.courier.root.position.set(-0.34, 0, 0.08);
    this.courier.root.rotation.set(0, Math.PI, 0);
    this.sound.setAmbientActive(true);
    this.emitHud();
  }

  public togglePause(): void {
    if (this.phase === 'playing' && !this.stumbled) {
      this.phase = 'paused';
      this.sound.setAmbientActive(false);
      this.emitHud();
    } else if (this.phase === 'paused') {
      this.sound.unlock();
      this.phase = 'playing';
      this.lastFrameTime = performance.now();
      this.sound.setAmbientActive(true);
      this.emitHud();
    }
  }

  public goToTitle(): void {
    this.resetWorld(true);
    this.phase = 'title';
    this.sound.stopVoices();
    this.sound.setAmbientActive(false);
    this.emitHud();
  }

  public toggleMute(): void {
    this.sound.unlock();
    const next = !this.sound.isMuted();
    this.sound.setMuted(next);
    writeStorage(STORAGE_KEYS.MUTED, next ? '1' : '0');
    this.emitHud();
  }

  public buyOrEquipOutfit(id: OutfitId): void {
    this.sound.unlock();
    const outfit = COURIER_OUTFITS.find((o) => o.id === id);
    if (!outfit) return;
    if (this.unlockedOutfits.includes(id)) {
      this.equippedOutfit = id;
      this.applyOutfitColors(id);
      writeStorage(STORAGE_KEYS.EQUIPPED_OUTFIT, id);
      this.sound.playParcelCollect(4);
      this.emitHud();
      return;
    }
    if (this.bankParcels >= outfit.cost) {
      this.bankParcels -= outfit.cost;
      this.unlockedOutfits = [...this.unlockedOutfits, id];
      this.equippedOutfit = id;
      this.applyOutfitColors(id);
      writeStorage(STORAGE_KEYS.BANK_PARCELS, String(this.bankParcels));
      writeStorage(STORAGE_KEYS.UNLOCKED_OUTFITS, JSON.stringify(this.unlockedOutfits));
      writeStorage(STORAGE_KEYS.EQUIPPED_OUTFIT, id);
      this.sound.playTierUp();
      this.emitHud();
    }
  }

  private applyOutfitColors(id: OutfitId): void {
    const outfit = COURIER_OUTFITS.find((o) => o.id === id) || COURIER_OUTFITS[0];
    this.mats.kurtaSaffron.color.setHex(outfit.kurtaHex);
    this.mats.scarfTeal.color.setHex(outfit.scarfHex);
    this.mats.trousersIndigo.color.setHex(outfit.trousersHex);
    this.mats.satchelMat.color.setHex(outfit.satchelHex);
  }

  private loadOutfitsAndMissions(): void {
    try {
      const savedUnlocked = window.localStorage.getItem(STORAGE_KEYS.UNLOCKED_OUTFITS);
      if (savedUnlocked) {
        const parsed = JSON.parse(savedUnlocked);
        if (Array.isArray(parsed)) {
          const valid = parsed.filter((x): x is OutfitId =>
            COURIER_OUTFITS.some((o) => o.id === x),
          );
          this.unlockedOutfits = valid.includes('saffron') ? valid : ['saffron', ...valid];
        }
      }
      const savedEq = window.localStorage.getItem(STORAGE_KEYS.EQUIPPED_OUTFIT) as OutfitId | null;
      if (savedEq && this.unlockedOutfits.includes(savedEq)) {
        this.equippedOutfit = savedEq;
      }
      const savedMissions = window.localStorage.getItem(STORAGE_KEYS.MISSION_STATS);
      if (savedMissions) {
        const m = JSON.parse(savedMissions);
        if (m && typeof m === 'object') {
          this.missionStats = {
            parcelsTotal: Number(m.parcelsTotal) || 0,
            gapsTotal: Number(m.gapsTotal) || 0,
            netsTotal: Number(m.netsTotal) || 0,
            slidesTotal: Number(m.slidesTotal ?? m.netsTotal) || 0,
            powerupsTotal: Number(m.powerupsTotal) || 0,
            bestRunDistance: Number(m.bestRunDistance) || 0,
            bestStreak: Number(m.bestStreak) || this.bestStreak,
            completedIds: Array.isArray(m.completedIds) ? m.completedIds : [],
          };
        }
      }
    } catch {
      // ignore
    }
  }

  private saveMissionStats(): void {
    writeStorage(STORAGE_KEYS.MISSION_STATS, JSON.stringify(this.missionStats));
    writeStorage(STORAGE_KEYS.BANK_PARCELS, String(this.bankParcels));
  }

  private getMissionProgressValue(metric: string): number {
    switch (metric) {
      case 'parcels_total':
        return this.missionStats.parcelsTotal;
      case 'gaps_total':
        return this.missionStats.gapsTotal;
      case 'nets_total':
        return this.missionStats.netsTotal;
      case 'slides_total':
        return this.missionStats.slidesTotal;
      case 'powerups_total':
        return this.missionStats.powerupsTotal;
      case 'distance_run':
        return Math.max(this.missionStats.bestRunDistance, Math.floor(this.distance));
      case 'streak_best':
        return Math.max(this.missionStats.bestStreak, this.bestStreak);
      default:
        return 0;
    }
  }

  private checkMissions(): void {
    let anyDone = false;
    for (const def of MISSION_DEFS) {
      if (this.missionStats.completedIds.includes(def.id)) continue;
      if (this.getMissionProgressValue(def.metric) >= def.target) {
        this.missionStats.completedIds.push(def.id);
        this.bankParcels += def.reward;
        this.completedInRun++;
        anyDone = true;
        this.sound.playTierUp();
        this.showPickupBanner(`মিশন শেষ · +${def.reward} পার্সেল`);
      }
    }
    if (anyDone) this.saveMissionStats();
  }

  private getActiveMissionsView(): MissionViewState[] {
    const active: MissionViewState[] = [];
    for (const def of MISSION_DEFS) {
      if (!this.missionStats.completedIds.includes(def.id) && active.length < 3) {
        active.push({
          id: def.id,
          label: def.label,
          progress: Math.min(def.target, this.getMissionProgressValue(def.metric)),
          target: def.target,
          reward: def.reward,
          completed: false,
        });
      }
    }
    if (active.length === 0) {
      for (const def of MISSION_DEFS.slice(-3)) {
        active.push({
          id: def.id,
          label: def.label,
          progress: def.target,
          target: def.target,
          reward: def.reward,
          completed: true,
        });
      }
    }
    return active;
  }

  private resetWorld(isTitlePreview: boolean): void {
    for (const r of this.activeRooms) {
      r.inUse = false;
      r.group.visible = false;
    }
    this.activeRooms.length = 0;

    for (const obs of this.activeObstacles) {
      obs.active = false;
      obs.mesh.visible = false;
    }
    this.activeObstacles.length = 0;

    for (const sp of this.spillPool) {
      sp.active = false;
      sp.triggered = false;
      sp.jumpedTracked = false;
      sp.mesh.visible = false;
    }
    for (const p of this.parcelPool) {
      p.active = false;
      p.attracting = false;
    }
    for (const ch of this.guideChevrons) {
      ch.active = false;
    }
    _mat4.makeScale(0, 0, 0);
    for (let i = 0; i < COIN_POOL_SIZE; i++) {
      this.coinDiscInst.setMatrixAt(i, _mat4);
      this.coinRimInst.setMatrixAt(i, _mat4);
    }
    this.coinDiscInst.instanceMatrix.needsUpdate = true;
    this.coinRimInst.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < ITEM_SHADOW_COUNT; i++) {
      this.itemShadowInst.setMatrixAt(i, _mat4);
    }
    this.itemShadowInst.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < CHEVRON_POOL_SIZE; i++) {
      this.guideChevronInst.setMatrixAt(i, _mat4);
    }
    this.guideChevronInst.instanceMatrix.needsUpdate = true;
    for (const pu of this.powerUpPool) {
      pu.active = false;
      pu.mesh.visible = false;
    }
    for (const pt of this.particles) pt.active = false;
    for (const ring of this.splashRings) {
      ring.active = false;
      ring.mesh.visible = false;
    }

    this.runTime = 0;
    this.speed = GAME_CONSTANTS.BASE_SPEED;
    this.distance = 0;
    this.score = 0;
    this.isNewBest = false;
    this.parcels = 0;
    this.completedInRun = 0;
    this.streak = 0;
    this.streakTimer = 0;
    this.multiplier = 1;
    this.deathReason = null;
    this.tutorialStep = this.tutorialDone ? 3 : 0;

    this.lane = 1;
    this.playerX = 0;
    this.prevPlayerX = 0;
    this.playerVx = 0;
    this.playerY = 0;
    this.playerVy = 0;
    this.grounded = true;
    this.coyoteTimer = 0;
    this.slideTimer = 0;
    this.bufferedAction = null;
    this.bufferTimer = 0;
    this.squashY = 1;
    this.squashVel = 0;
    this.laneTilt = 0;
    this.bankVel = 0;
    this.clothLagX = 0;
    this.clothLagZ = 0;
    this.clothVelX = 0;
    this.clothVelZ = 0;
    this.satchelSwing = 0;
    this.runCycle = 0;
    this.lastFootstepHalf = 0;
    this.invulnTimer = 0;
    this.stumbled = false;
    this.dyingTimer = 0;
    this.introTimer = 0;
    this.introShoutPlayed = false;
    this.introJumpPlayed = false;
    this.ammuCloseTimer = 4.5;
    this.ammuDangerActive = false;
    this.ammuStepAccum = 0;
    this.stumbleSlowTimer = 0;
    this.ammuX = isTitlePreview ? 0.58 : 0.0;
    this.prevAmmuX = this.ammuX;
    this.ammuVx = 0;
    this.ammuZ = isTitlePreview ? -0.58 : 2.8;

    this.powerUpTimers.umbrella = 0;
    this.powerUpTimers.magnet = 0;
    this.powerUpTimers.shield = 0;
    this.powerUpTimers.pickle = 0;
    this.sandalState = 'idle';
    this.sandalLane = 1;
    this.sandalTimer = 0;
    this.sandalCooldown = 8.5;
    this.sandalZ = 3.2;
    this.sandalHitChecked = false;
    this.sandalWindupTimer = 0;
    if (this.sandalMesh) this.sandalMesh.visible = false;
    if (this.sandalWarningMesh) this.sandalWarningMesh.visible = false;
    this.pickupBanner = null;
    this.pickupBannerTimer = 0;
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;
    this.fovBoost = 0;
    this.camRoll = 0;
    this.roomCounter = 0;
    this.lastSafeLane = 1;
    this.lastPowerUpSpawnZ = -20;

    this.courier.root.position.set(isTitlePreview ? -0.34 : 0, 0, isTitlePreview ? 0.08 : 0);
    this.courier.root.rotation.set(0, isTitlePreview ? Math.PI : 0, 0);
    this.courier.root.visible = true;
    this.courier.body.visible = true;
    this.courier.body.rotation.set(0, 0, 0);
    this.courier.body.position.set(0, 0, 0);
    this.courier.body.scale.set(1, 1, 1);
    this.courier.torso.position.set(0, 0.7, 0);
    this.courier.torso.rotation.set(0, 0, 0);
    this.courier.frontFlapPivot.rotation.set(0, 0, 0);
    this.courier.backFlapPivot.rotation.set(0, 0, 0);
    this.courier.head.rotation.set(0, 0, 0);
    this.courier.eyeL.scale.y = 1;
    this.courier.eyeR.scale.y = 1;
    this.courier.mouthSmile.visible = false;
    this.courier.mouthOpen.visible = false;
    this.courier.armL.rotation.set(0, 0, 0);
    this.courier.armR.rotation.set(0, 0, 0);
    this.courier.forearmL.rotation.set(0, 0, 0);
    this.courier.forearmR.rotation.set(0, 0, 0);
    this.courier.legL.rotation.set(0, 0, 0);
    this.courier.legR.rotation.set(0, 0, 0);
    this.courier.shinL.rotation.set(0, 0, 0);
    this.courier.shinR.rotation.set(0, 0, 0);
    this.courier.satchelPivot.rotation.set(0, 0, 0);
    this.courier.scarfL.rotation.set(0, 0, 0);
    this.courier.scarfLMid.rotation.set(0, 0, 0);
    this.courier.scarfR.rotation.set(0, 0, 0);
    this.courier.umbrella.visible = false;
    this.courier.magnetAura.visible = false;
    this.courier.shieldAura.visible = false;
    this.courier.pickleAura.visible = false;
    this.courier.shadow.visible = true;
    this.courier.shadow.position.set(isTitlePreview ? -0.34 : 0, 0.03, isTitlePreview ? 0.08 : 0);
    this.courier.shadow.scale.setScalar(1);
    this.courier.shadowMat.opacity = 0.92;

    this.ammu.root.position.set(this.ammuX, 0, this.ammuZ);
    this.ammu.root.rotation.set(0, isTitlePreview ? Math.PI - 0.12 : 0, 0);
    this.ammu.root.visible = true;
    this.ammu.body.visible = !this.ammuGlb?.isActive();
    this.ammuGlb?.setAnimation('idle', 1.0, 0.15);
    this.ammu.body.position.set(0, 0, 0);
    this.ammu.body.rotation.set(0, 0, 0);
    this.ammu.head.rotation.set(0, 0, 0);
    this.ammu.ponytailPivot.rotation.set(0, 0, 0);
    this.ammu.armL.rotation.set(0, 0, 0);
    this.ammu.armR.rotation.set(0, 0, 0);
    this.ammu.forearmL.rotation.set(0, 0, 0);
    this.ammu.forearmR.rotation.set(0, 0, 0);
    this.ammu.legL.rotation.set(0, 0, 0);
    this.ammu.legR.rotation.set(0, 0, 0);
    this.ammu.mouthScold.scale.y = 1;
    this.ammu.palluTail.rotation.set(0, 0, 0);
    this.ammu.palluSeg2.rotation.set(0, 0, 0);
    this.ammu.palluSeg3.rotation.set(0, 0, 0);
    this.ammu.shadow.visible = true;
    this.ammu.shadow.position.set(this.ammuX, 0.03, this.ammuZ);
    this.ammu.shadowMat.opacity = 0.92;

    // Spawn starting Drawing Room -> Kitchen -> Veranda -> Courtyard corridor
    this.nextSpawnZ = 18;
    this.spawnRoom('living', false);
    this.spawnRoom('kitchen', !isTitlePreview);
    while (this.nextSpawnZ > -76) {
      this.spawnNextRoom();
    }
  }

  private spawnNextRoom(): void {
    const kind = ROOM_SEQUENCE[this.roomCounter % ROOM_SEQUENCE.length];
    this.spawnRoom(kind, true);
  }

  private spawnRoom(kind: RoomKind, populate: boolean): void {
    const pool = this.roomPools[kind];
    const seg = pool.find((s) => !s.inUse);
    if (!seg) return;

    seg.inUse = true;
    seg.group.visible = true;
    const startZ = this.nextSpawnZ;
    const endZ = startZ - seg.length;
    seg.startZ = startZ;
    seg.endZ = endZ;
    seg.group.position.set(0, 0, startZ - seg.length / 2);
    this.activeRooms.push(seg);

    if (populate) {
      this.populateRoom(seg);
    }

    this.nextSpawnZ = endZ;
    this.roomCounter++;
  }

  private currentRoomKind(): RoomKind {
    for (const r of this.activeRooms) {
      if (r.startZ >= 0 && r.endZ <= 0) return r.kind;
    }
    return 'living';
  }

  private populateRoom(seg: RoomSegment): void {
    const isEasyStart = this.runTime < GAME_CONSTANTS.EASY_WINDOW_SEC;
    const rows = isEasyStart ? 1 : 2;
    const spacing = (seg.length - 6.0) / rows;

    for (let r = 0; r < rows; r++) {
      const z = seg.startZ - 4.2 - r * spacing;
      if (z < seg.endZ + 3.0) continue;

      // Occasional water spill puddle replacing boat gaps!
      if (this.roomCounter >= 2 && Math.random() < (seg.kind === 'kitchen' || seg.kind === 'veranda' ? 0.36 : 0.2)) {
        this.spawnSpillRow(z);
      } else {
        this.spawnIndoorObstacleRow(seg.kind, z, isEasyStart);
      }
    }

    if (this.roomCounter >= 2 && Math.random() < 0.4 && seg.startZ < this.lastPowerUpSpawnZ - 24) {
      const types: PowerUpType[] = ['shield', 'pickle', 'magnet', 'umbrella'];
      const chosen = types[Math.floor(Math.random() * types.length)];
      this.spawnPowerUp(chosen, this.lastSafeLane, seg.startZ - seg.length * 0.5);
      this.lastPowerUpSpawnZ = seg.startZ - seg.length * 0.5;
    }
  }

  private spawnSpillRow(z: number): void {
    const prevLane = this.lastSafeLane;
    const shift = Math.random() < 0.5 ? 0 : Math.random() < 0.5 ? -1 : 1;
    const spillLane = THREE.MathUtils.clamp(prevLane + shift, 0, 2);
    this.lastSafeLane = spillLane;
    for (const sp of this.spillPool) {
      if (!sp.active) {
        sp.active = true;
        sp.lane = spillLane;
        sp.z = z;
        sp.jumpedTracked = false;
        sp.triggered = false;
        sp.mesh.position.set(GAME_CONSTANTS.LANES[spillLane], 0, z);
        sp.mesh.visible = true;
        if (spillLane !== prevLane) {
          this.spawnLeadChevron(prevLane, z + 5.2, spillLane - prevLane);
        }
        // Welcoming 5-coin parabolic jump arc above the puddle
        this.spawnJumpCoinArc(spillLane, z, 2.38);
        this.spawnLeadChevron(spillLane, z + 2.8, 0);
        break;
      }
    }
  }

  private spawnIndoorObstacleRow(roomKind: RoomKind, z: number, isEasyStart: boolean): void {
    const prevLane = this.lastSafeLane;
    const shift = Math.random() < 0.5 ? 0 : Math.random() < 0.5 ? -1 : 1;
    const safeLane = THREE.MathUtils.clamp(prevLane + shift, 0, 2);
    this.lastSafeLane = safeLane;

    const jumpKind: ObstacleKind =
      roomKind === 'courtyard'
        ? Math.random() < 0.55
          ? 'chicken'
          : 'cooking_pot'
        : roomKind === 'kitchen'
          ? Math.random() < 0.65
            ? 'cooking_pot'
            : 'table'
          : roomKind === 'dining'
            ? 'table'
            : 'sofa';
    const slideKind: ObstacleKind =
      roomKind === 'veranda' || roomKind === 'courtyard' ? 'clothesline' : 'curtain';
    const blockKind: ObstacleKind =
      roomKind === 'kitchen' || roomKind === 'dining' ? 'fridge' : 'almirah';

    // S-curve coin leading-line guiding the player smoothly into the new safe lane
    if (safeLane !== prevLane) {
      this.spawnTransitionCoinLine(prevLane, safeLane, z + 4.8, z + 2.9);
      this.spawnLeadChevron(prevLane, z + 5.0, safeLane - prevLane);
    }

    const roll = Math.random();
    if (roll < (isEasyStart ? 0.48 : 0.34)) {
      for (let i = 0; i < 5; i++) {
        this.spawnParcel(safeLane, z + (2 - i) * 1.45, 0.96);
      }
      this.spawnLeadChevron(safeLane, z + 2.2, 0);
    } else if (roll < (isEasyStart ? 0.78 : 0.68)) {
      this.spawnObstacle(jumpKind, safeLane, z);
      this.spawnJumpCoinArc(safeLane, z, 2.42);
      this.spawnLeadChevron(safeLane, z + 2.4, 0);
    } else {
      this.spawnObstacle(slideKind, safeLane, z);
      // Low 4-coin trail guiding cleanly beneath curtain/clothesline
      for (let i = 0; i < 4; i++) {
        this.spawnParcel(safeLane, z + 2.1 - i * 1.35, 0.58);
      }
      this.spawnLeadChevron(safeLane, z + 2.3, 0);
    }

    let blocks = 0;
    for (let lane = 0; lane < 3; lane++) {
      if (lane === safeLane) continue;
      const r = Math.random();
      if (isEasyStart) {
        if (r < 0.28 && blocks === 0) {
          this.spawnObstacle(blockKind, lane, z);
          blocks++;
        } else if (r < 0.52) {
          this.spawnObstacle(jumpKind, lane, z);
        } else if (r < 0.76) {
          for (let k = -1; k <= 1; k++) {
            this.spawnParcel(lane, z + k * 1.45, 0.96);
          }
        }
      } else {
        if (r < 0.38) this.spawnObstacle(blockKind, lane, z);
        else if (r < 0.64) this.spawnObstacle(jumpKind, lane, z);
        else if (r < 0.82) this.spawnObstacle(slideKind, lane, z);
        else {
          for (let k = -1; k <= 1; k++) {
            this.spawnParcel(lane, z + k * 1.45, 0.96);
          }
        }
      }
    }
  }

  private spawnJumpCoinArc(lane: number, centerZ: number, apexY: number): void {
    const offsets = [2.4, 1.2, 0, -1.2, -2.4];
    for (const dz of offsets) {
      const t = dz / 2.4;
      const y = THREE.MathUtils.lerp(apexY, 1.12, t * t);
      this.spawnParcel(lane, centerZ + dz, y);
    }
  }

  private spawnTransitionCoinLine(fromLane: number, toLane: number, zStart: number, zEnd: number): void {
    const x0 = GAME_CONSTANTS.LANES[fromLane];
    const x1 = GAME_CONSTANTS.LANES[toLane];
    for (let i = 0; i < 3; i++) {
      const t = (i + 0.5) / 3;
      this.spawnParcelAt(
        THREE.MathUtils.lerp(x0, x1, THREE.MathUtils.smoothstep(t, 0, 1)),
        THREE.MathUtils.lerp(zStart, zEnd, t),
        0.96,
        toLane,
      );
    }
  }

  private spawnLeadChevron(lane: number, z: number, laneDelta: number): void {
    for (const ch of this.guideChevrons) {
      if (!ch.active) {
        ch.active = true;
        ch.x = GAME_CONSTANTS.LANES[lane];
        ch.z = z;
        // Tilt chevron slightly toward the upcoming safe lane
        ch.yaw = laneDelta === 0 ? 0 : laneDelta > 0 ? -0.52 : 0.52;
        return;
      }
    }
  }

  private spawnObstacle(kind: ObstacleKind, lane: number, z: number): void {
    const pool = this.obstaclePools[kind];
    for (const obs of pool) {
      if (!obs.active) {
        obs.active = true;
        obs.lane = lane;
        obs.z = z;
        obs.slidTracked = false;
        obs.nearMissPlayed = false;
        obs.mesh.position.set(GAME_CONSTANTS.LANES[lane], 0, z);
        obs.mesh.visible = true;
        this.activeObstacles.push(obs);
        return;
      }
    }
  }

  private spawnParcel(lane: number, z: number, y: number): void {
    this.spawnParcelAt(GAME_CONSTANTS.LANES[lane], z, y, lane);
  }

  private spawnParcelAt(x: number, z: number, y: number, lane: number): void {
    for (const p of this.parcelPool) {
      if (!p.active) {
        p.active = true;
        p.attracting = false;
        p.lane = lane;
        p.x = x;
        p.y = y;
        p.baseY = y;
        p.z = z;
        p.rotY = z * 0.45;
        return;
      }
    }
  }

  private spawnPowerUp(type: PowerUpType, lane: number, z: number): void {
    for (const pu of this.powerUpPool) {
      if (!pu.active && pu.type === type) {
        pu.active = true;
        pu.lane = lane;
        pu.z = z;
        pu.y = 1.25;
        pu.mesh.position.set(GAME_CONSTANTS.LANES[lane], pu.y, pu.z);
        pu.mesh.visible = true;
        return;
      }
    }
  }

  private emitParticles(
    x: number,
    y: number,
    z: number,
    count: number,
    speed: number,
    spreadY: number,
    gravity: number,
    scale: number,
    colorA: THREE.Color,
    colorB?: THREE.Color,
    maxLife = 0.65,
    flatFeather = false,
  ): void {
    let spawned = 0;
    for (let i = 0; i < PARTICLE_POOL_SIZE && spawned < count; i++) {
      const pt = this.particles[i];
      if (!pt.active) {
        pt.active = true;
        pt.x = x + (Math.random() - 0.5) * 0.45;
        pt.y = y + (Math.random() - 0.5) * 0.2;
        pt.z = z + (Math.random() - 0.5) * 0.45;
        const a = Math.random() * Math.PI * 2;
        const r = (0.35 + Math.random() * 0.65) * speed;
        pt.vx = Math.cos(a) * r;
        pt.vz = Math.sin(a) * r;
        pt.vy = spreadY * (0.45 + Math.random() * 0.75);
        pt.life = 0;
        pt.maxLife = maxLife * (0.7 + Math.random() * 0.55);
        const s = scale * (0.7 + Math.random() * 0.65);
        pt.scaleX = flatFeather ? s * 1.65 : s;
        pt.scaleY = flatFeather ? s * 0.35 : s;
        pt.scaleZ = flatFeather ? s * 0.85 : s;
        pt.gravity = gravity;
        pt.color.copy(colorB && Math.random() < 0.5 ? colorB : colorA);
        this.particleMesh.setColorAt(i, pt.color);
        spawned++;
      }
    }
    if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
  }

  private triggerSplashRings(x: number, z: number): void {
    for (let i = 0; i < this.splashRings.length; i++) {
      const r = this.splashRings[i];
      r.active = true;
      r.age = -i * 0.1;
      r.duration = 0.65;
      r.mesh.position.set(x, 0.04, z);
      r.mesh.scale.setScalar(0.35);
      r.mesh.visible = true;
    }
  }

  private showPickupBanner(label: string): void {
    this.pickupBanner = label;
    this.pickupBannerKey++;
    this.pickupBannerTimer = 1.65;
  }

  private requestLaneChange(delta: -1 | 1): void {
    if (this.phase !== 'playing' || this.stumbled) return;
    const next = THREE.MathUtils.clamp(this.lane + delta, 0, 2);
    if (next !== this.lane) {
      this.lane = next;
      // Punchy lateral bank impulse + secondary cloth kick (Subway Surfers feel!)
      this.bankVel += -delta * 4.4;
      this.clothVelX += -delta * 3.8;
      this.satchelSwing += delta * 0.6;
      this.squashY = Math.min(this.squashY, 0.92);
      this.sound.playLaneSwitch(delta);
      if (this.tutorialStep === 0) this.tutorialStep = 1;
    }
  }

  private requestJump(): void {
    if (this.phase !== 'playing' || this.stumbled) return;
    this.bufferedAction = 'jump';
    this.bufferTimer = GAME_CONSTANTS.INPUT_BUFFER_TIME + 0.02;
    this.consumeBufferedAction();
  }

  private requestSlide(): void {
    if (this.phase !== 'playing' || this.stumbled) return;
    if (!this.grounded) {
      this.playerVy = Math.min(this.playerVy, GAME_CONSTANTS.FAST_DROP_VELOCITY);
      this.bufferedAction = 'slide';
      this.bufferTimer = 0.44;
      this.clothVelZ += 3.2;
      return;
    }
    this.bufferedAction = 'slide';
    this.bufferTimer = GAME_CONSTANTS.INPUT_BUFFER_TIME + 0.02;
    this.consumeBufferedAction();
  }

  private consumeBufferedAction(): void {
    if (!this.bufferedAction) return;
    if (this.bufferedAction === 'jump') {
      // Allow immediate jump-cancel out of slide OR coyote jump for crisp Subway Surfers feel
      if (this.grounded || this.coyoteTimer > 0) {
        this.grounded = false;
        this.coyoteTimer = 0;
        this.slideTimer = 0;
        this.playerVy = GAME_CONSTANTS.JUMP_VELOCITY;
        this.squashY = 1.24;
        this.squashVel = 0;
        this.clothVelZ += 4.2;
        this.bufferedAction = null;
        this.bufferTimer = 0;
        this.sound.playJump(this.powerUpTimers.umbrella > 0);
        this.emitParticles(this.playerX, 0.1, 0, 7, 2.2, 2.6, 12, 0.72, COLOR_DUST);
        if (this.tutorialStep === 1) this.tutorialStep = 2;
      }
    } else if (this.bufferedAction === 'slide') {
      if (this.grounded) {
        this.slideTimer = GAME_CONSTANTS.SLIDE_DURATION;
        this.squashY = 0.68;
        this.squashVel = 0;
        this.clothVelZ += 3.5;
        this.bufferedAction = null;
        this.bufferTimer = 0;
        this.sound.playSlide(this.currentRoomKind());
        this.emitParticles(this.playerX, 0.12, 0.2, 8, 2.6, 1.9, 10, 0.72, COLOR_DUST);
        this.missionStats.slidesTotal++;
        this.checkMissions();
        if (this.tutorialStep === 2) {
          this.tutorialStep = 3;
          this.tutorialDone = true;
          writeStorage(STORAGE_KEYS.TUTORIAL_DONE, '1');
          this.showPickupBanner('দারুণ! আম্মু থেকে বেঁচে দৌড়াও');
        }
      }
    }
  }

  private triggerStumbleOrCatch(reason: DeathReason, x: number, y: number, kind: ObstacleKind | 'spill'): void {
    // Rich indoor particles: flour puffs in kitchen/fridge, feathers on sofa/bed, water splashes on spills!
    if (kind === 'spill') {
      this.sound.playSplash();
      this.triggerSplashRings(x, 0);
      this.emitParticles(x, 0.25, 0, 34, 5.2, 7.6, 20, 1.0, COLOR_WATER, COLOR_WATER_WHITE, 0.72);
    } else if (kind === 'sofa') {
      this.emitParticles(x, y + 0.85, 0, 22, 4.2, 5.5, 4.5, 1.15, COLOR_FEATHER, COLOR_GOLD, 1.15, true);
    } else if (kind === 'chicken') {
      this.emitParticles(x, y + 0.7, 0, 26, 4.8, 6.2, 5.0, 1.1, COLOR_FEATHER, COLOR_CRIMSON, 1.0, true);
    } else if (kind === 'fridge' || kind === 'table' || kind === 'cooking_pot' || this.currentRoomKind() === 'kitchen') {
      this.emitParticles(x, y + 0.9, 0, 26, 4.6, 3.8, 7.5, 1.25, COLOR_FLOUR, COLOR_FEATHER, 0.95);
    } else {
      this.emitParticles(x, y + 0.8, 0, 18, 3.8, 3.4, 12, 0.85, COLOR_DUST, COLOR_GOLD, 0.6);
    }

    if (!this.ammuDangerActive) {
      // 1st stumble: funny trip — Ammu surges close behind + tactile trauma shake & FOV dip!
      this.ammuDangerActive = true;
      this.ammuCloseTimer = 10.0;
      this.stumbleSlowTimer = 0.65;
      this.invulnTimer = 1.35;
      this.shakeIntensity = 0.72;
      this.fovBoost = -2.8;
      this.streak = 0;
      this.streakTimer = 0;
      this.multiplier = 1;
      this.squashY = 0.78;
      this.sound.playStumble();
      // Replay Ammu's "Darao bolchi!" voice when she surges close (>= 15s cooldown enforced)
      this.sound.playAmmuStartWhenClose();
      this.showPickupBanner(
        kind === 'spill'
          ? 'পিছলে গেছ! আম্মু একদম কাছে!'
          : kind === 'chicken'
            ? 'কক কক! সাবধান, আম্মু কাছে!'
            : 'সাবধান! আম্মু একদম কাছে!',
      );
    } else {
      // 2nd stumble while Ammu is close -> caught!
      this.stumbled = true;
      this.deathReason = reason;
      this.dyingTimer = 0;
      this.hitstopTimer = 0.06;
      this.shakeIntensity = 0.92;
      this.fovBoost = -3.6;
      this.sound.playHit();
      this.sound.setAmbientActive(false);
    }
  }

  private updatePlaying(dt: number, elapsed: number): void {
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.4);
      this.updateParticles(dt * 0.35);
      this.updateCamera(dt, elapsed);
      return;
    }

    if (this.pickupBannerTimer > 0) {
      this.pickupBannerTimer -= dt;
      if (this.pickupBannerTimer <= 0) this.pickupBanner = null;
    }

    if (this.stumbled) {
      this.dyingTimer += dt;
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.8);
      this.courier.body.rotation.x = THREE.MathUtils.damp(this.courier.body.rotation.x, -0.55, 9, dt);
      this.ammuZ = THREE.MathUtils.damp(this.ammuZ, 1.05, 9, dt);
      this.ammuX = THREE.MathUtils.damp(this.ammuX, this.playerX + 0.45, 9, dt);
      this.ammu.root.position.set(this.ammuX, 0, this.ammuZ);
      this.ammu.root.rotation.y = 0;
      this.updateParticles(dt);
      this.updateSplashRings(dt);
      this.updateCamera(dt, elapsed);
      if (this.dyingTimer >= 0.45) this.finishGame();
      return;
    }

    this.runTime += dt;
    if (this.stumbleSlowTimer > 0) this.stumbleSlowTimer = Math.max(0, this.stumbleSlowTimer - dt);

    let targetSpeed: number = GAME_CONSTANTS.BASE_SPEED;
    if (this.runTime < GAME_CONSTANTS.EASY_WINDOW_SEC) {
      const t = this.runTime / GAME_CONSTANTS.EASY_WINDOW_SEC;
      targetSpeed = THREE.MathUtils.lerp(GAME_CONSTANTS.BASE_SPEED, GAME_CONSTANTS.EASY_END_SPEED, t);
    } else {
      targetSpeed = Math.min(
        GAME_CONSTANTS.MAX_SPEED,
        this.speed + GAME_CONSTANTS.SPEED_RAMP_PER_SEC * dt,
      );
    }
    if (this.stumbleSlowTimer > 0) targetSpeed *= 0.72;
    if (this.powerUpTimers.pickle > 0) {
      targetSpeed += 5.2;
      this.fovBoost = Math.max(this.fovBoost, 3.8);
      if (Math.random() < dt * 20) {
        this.emitParticles(
          this.playerX,
          this.playerY + 0.65,
          0.3,
          1,
          1.4,
          1.2,
          4,
          0.7,
          COLOR_SPICE,
          COLOR_GOLD,
          0.35,
        );
      }
    }
    this.speed = THREE.MathUtils.damp(this.speed, targetSpeed, 6, dt);

    if (this.ammuCloseTimer > 0) {
      this.ammuCloseTimer = Math.max(0, this.ammuCloseTimer - dt);
      if (this.ammuCloseTimer <= 0 && this.ammuDangerActive) {
        this.ammuDangerActive = false;
        this.showPickupBanner('যাক! আম্মু পেছনে পড়েছে');
      }
    }

    if (!this.tutorialDone && this.runTime > 35) {
      this.tutorialStep = 3;
      this.tutorialDone = true;
      writeStorage(STORAGE_KEYS.TUTORIAL_DONE, '1');
    }

    const moveZ = this.speed * dt;
    this.distance += moveZ;
    this.score += moveZ * 1.35 * this.multiplier;
    this.checkMissions();

    if (this.streak > 0) {
      this.streakTimer -= dt;
      if (this.streakTimer <= 0) {
        this.streak = 0;
        this.streakTimer = 0;
        this.multiplier = 1;
      }
    }

    for (const key of ['umbrella', 'magnet', 'shield', 'pickle'] as PowerUpType[]) {
      if (this.powerUpTimers[key] > 0) {
        this.powerUpTimers[key] = Math.max(0, this.powerUpTimers[key] - dt);
      }
    }
    this.courier.umbrella.visible = this.powerUpTimers.umbrella > 0 && !this.grounded && this.playerVy < 2.2;
    this.courier.magnetAura.visible = this.powerUpTimers.magnet > 0;
    this.courier.shieldAura.visible = this.powerUpTimers.shield > 0;
    this.courier.pickleAura.visible = this.powerUpTimers.pickle > 0;
    if (this.courier.magnetAura.visible) this.courier.magnetAura.rotation.y += dt * 3.4;
    if (this.courier.shieldAura.visible) this.courier.shieldAura.rotation.y -= dt * 2.1;
    if (this.courier.pickleAura.visible) this.courier.pickleAura.rotation.y += dt * 5.6;

    this.nextSpawnZ += moveZ;
    this.lastPowerUpSpawnZ += moveZ;

    // Recycle rooms & spin ceiling fans
    for (let i = this.activeRooms.length - 1; i >= 0; i--) {
      const r = this.activeRooms[i];
      r.startZ += moveZ;
      r.endZ += moveZ;
      r.group.position.z += moveZ;
      for (const fan of r.fans) fan.rotation.y += dt * 6.2;
      if (r.endZ > 24) {
        r.inUse = false;
        r.group.visible = false;
        this.activeRooms.splice(i, 1);
      }
    }
    while (this.nextSpawnZ > -76) {
      this.spawnNextRoom();
    }

    if (this.bufferTimer > 0) {
      this.bufferTimer -= dt;
      if (this.bufferTimer <= 0) this.bufferedAction = null;
    }
    if (this.coyoteTimer > 0) this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    this.consumeBufferedAction();

    const targetX = GAME_CONSTANTS.LANES[this.lane];
    this.prevPlayerX = this.playerX;
    this.playerX = THREE.MathUtils.damp(this.playerX, targetX, GAME_CONSTANTS.LANE_DAMP_LAMBDA, dt);
    this.playerVx = (this.playerX - this.prevPlayerX) / Math.max(dt, 0.001);

    // Second-order spring banking into lane changes (classic Subway Surfers lean!)
    const targetBank = THREE.MathUtils.clamp(-this.playerVx * 0.036, -0.34, 0.34);
    const bankForce = (targetBank - this.laneTilt) * 160 - this.bankVel * 16;
    this.bankVel += bankForce * dt;
    this.laneTilt += this.bankVel * dt;

    // Secondary cloth spring physics (lagging lateral & forward-speed flutter)
    const clothTargetX = THREE.MathUtils.clamp(-this.playerVx * 0.048, -0.58, 0.58);
    const clothTargetZ = THREE.MathUtils.clamp(
      0.55 + (this.speed - GAME_CONSTANTS.BASE_SPEED) * 0.04 + Math.max(0, -this.playerVy * 0.05),
      0.45,
      1.65,
    );
    this.clothVelX += ((clothTargetX - this.clothLagX) * 95 - this.clothVelX * 11) * dt;
    this.clothLagX += this.clothVelX * dt;
    this.clothVelZ += ((clothTargetZ - this.clothLagZ) * 85 - this.clothVelZ * 10) * dt;
    this.clothLagZ += this.clothVelZ * dt;

    if (this.slideTimer > 0) {
      this.slideTimer = Math.max(0, this.slideTimer - dt);
    }

    if (!this.grounded) {
      const gliding = this.powerUpTimers.umbrella > 0 && this.playerVy < 0;
      const g = gliding ? GAME_CONSTANTS.GLIDE_GRAVITY : GAME_CONSTANTS.GRAVITY;
      this.playerVy -= g * dt;
      if (gliding && this.playerVy < GAME_CONSTANTS.GLIDE_MAX_FALL) {
        this.playerVy = GAME_CONSTANTS.GLIDE_MAX_FALL;
      }
      this.playerY += this.playerVy * dt;
      if (this.playerY <= 0 && this.playerVy <= 0) {
        const hard = this.playerVy < -14;
        this.playerY = 0;
        this.playerVy = 0;
        this.grounded = true;
        this.squashY = hard ? 0.7 : 0.84;
        this.squashVel = 0;
        this.clothVelZ += hard ? 3.8 : 2.2;
        this.sound.playLand(hard, this.currentRoomKind());
        if (hard) this.shakeIntensity = Math.max(this.shakeIntensity, 0.42);
        this.emitParticles(this.playerX, 0.08, 0, hard ? 10 : 6, 2.3, 1.9, 12, 0.72, COLOR_DUST);
        this.consumeBufferedAction();
      }
    }

    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      const vis = Math.floor(this.invulnTimer * 18) % 2 === 0;
      this.courier.body.visible = vis;
    } else {
      this.courier.body.visible = true;
    }

    const springF = (1 - this.squashY) * 180 - this.squashVel * 16;
    this.squashVel += springF * dt;
    this.squashY += this.squashVel * dt;

    this.animateCourier(dt, elapsed);

    // Obstacle collisions
    const playerH =
      this.slideTimer > 0
        ? GAME_CONSTANTS.PLAYER_SLIDE_HEIGHT
        : GAME_CONSTANTS.PLAYER_STAND_HEIGHT;
    const pLeft = this.playerX - GAME_CONSTANTS.PLAYER_HALF_WIDTH;
    const pRight = this.playerX + GAME_CONSTANTS.PLAYER_HALF_WIDTH;
    const pBottom = this.playerY;
    const pTop = this.playerY + playerH;

    for (let i = this.activeObstacles.length - 1; i >= 0; i--) {
      const obs = this.activeObstacles[i];
      obs.z += moveZ;
      obs.mesh.position.z = obs.z;
      if (obs.kind === 'chicken') {
        const body = obs.mesh.userData.chickenBody as THREE.Group | undefined;
        if (body) {
          body.position.y = Math.abs(Math.sin(elapsed * 9.5 + obs.lane)) * 0.08;
          body.rotation.y = Math.sin(elapsed * 4.2 + obs.lane * 2) * 0.16;
          const wL = body.getObjectByName('wingL');
          const wR = body.getObjectByName('wingR');
          const flap = Math.sin(elapsed * 18) * 0.25;
          if (wL) wL.rotation.z = flap;
          if (wR) wR.rotation.z = -flap;
        }
      }
      if (obs.z > 16) {
        obs.active = false;
        obs.mesh.visible = false;
        this.activeObstacles.splice(i, 1);
        continue;
      }

      if (
        (obs.kind === 'clothesline' || obs.kind === 'curtain') &&
        !obs.slidTracked &&
        obs.z > 0.6 &&
        this.slideTimer > 0 &&
        Math.abs(GAME_CONSTANTS.LANES[obs.lane] - this.playerX) < 1.15
      ) {
        obs.slidTracked = true;
        this.missionStats.netsTotal++;
        this.sound.playNearMissWhoosh(0, 0.7);
        this.checkMissions();
      }

      // Subtle spatialized near-miss air whoosh when darting past tall furniture
      if (!obs.nearMissPlayed && obs.z > 0.25 && obs.z < 1.4) {
        const dx = GAME_CONSTANTS.LANES[obs.lane] - this.playerX;
        if (Math.abs(dx) > 1.35 && Math.abs(dx) < 3.05) {
          obs.nearMissPlayed = true;
          const speedNorm =
            (this.speed - GAME_CONSTANTS.BASE_SPEED) /
            (GAME_CONSTANTS.MAX_SPEED - GAME_CONSTANTS.BASE_SPEED);
          this.sound.playNearMissWhoosh(dx > 0 ? 0.55 : -0.55, speedNorm);
          // Cooldown-gated comedic taunt when darting closely past furniture while Ammu is behind
          if (this.ammuDangerActive || this.ammuZ < 7.5) {
            this.sound.playAmmuClose(false);
          }
        }
      }

      if (this.invulnTimer > 0 || Math.abs(obs.z) > 0.72) continue;
      const ox = GAME_CONSTANTS.LANES[obs.lane];
      const oHalfW = obs.kind === 'clothesline' || obs.kind === 'curtain' ? 0.96 : 0.8;
      if (pRight < ox - oHalfW || pLeft > ox + oHalfW) continue;

      let hit = false;
      if (obs.kind === 'sofa' || obs.kind === 'table' || obs.kind === 'cooking_pot' || obs.kind === 'chicken') {
        hit = pBottom < 0.9 && pTop > 0.05;
      } else if (obs.kind === 'clothesline' || obs.kind === 'curtain') {
        hit = pTop > 1.18 && pBottom < 2.6;
      } else {
        hit = pBottom < 2.38 && pTop > 0.05;
      }

      if (hit) {
        if (this.powerUpTimers.pickle > 0) {
          // Spicy pickle boost smashes harmlessly through obstacles!
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.36);
          this.sound.playShieldBreak();
          this.emitParticles(this.playerX, this.playerY + 1.0, 0, 20, 5.5, 4.8, 12, 1.0, COLOR_SPICE, COLOR_GOLD);
        } else if (this.powerUpTimers.shield > 0) {
          this.powerUpTimers.shield = 0;
          this.invulnTimer = 0.9;
          this.hitstopTimer = 0.055;
          this.shakeIntensity = 0.78;
          this.fovBoost = -2.2;
          this.streak = 0;
          this.streakTimer = 0;
          this.multiplier = 1;
          this.sound.playShieldBreak();
          this.emitParticles(this.playerX, this.playerY + 1.0, 0, 26, 6.0, 5.2, 16, 1.0, COLOR_FEATHER, COLOR_GOLD, 0.9, true);
          this.showPickupBanner('কুশন ঢাল ধাক্কা ঠেকিয়েছে!');
        } else {
          this.triggerStumbleOrCatch(obs.kind, this.playerX, this.playerY, obs.kind);
        }
        obs.active = false;
        obs.mesh.visible = false;
        this.activeObstacles.splice(i, 1);
        if (this.stumbled) break;
      }
    }

    // Water spill collisions & jump tracking
    for (const sp of this.spillPool) {
      if (!sp.active) continue;
      sp.z += moveZ;
      sp.mesh.position.z = sp.z;
      if (sp.z > 16) {
        sp.active = false;
        sp.mesh.visible = false;
        continue;
      }
      const sx = GAME_CONSTANTS.LANES[sp.lane];
      if (!sp.jumpedTracked && sp.z > 0.8 && Math.abs(sx - this.playerX) < 1.1 && !sp.triggered) {
        sp.jumpedTracked = true;
        this.missionStats.gapsTotal++;
        this.checkMissions();
      }
      if (
        !sp.triggered &&
        this.invulnTimer <= 0 &&
        this.grounded &&
        Math.abs(sp.z) < 1.25 &&
        Math.abs(sx - this.playerX) < 0.95
      ) {
        sp.triggered = true;
        if (this.powerUpTimers.pickle > 0) {
          this.sound.playSplash();
          this.triggerSplashRings(this.playerX, 0);
          this.emitParticles(this.playerX, 0.2, 0, 18, 4.5, 5.5, 16, 0.85, COLOR_SPICE, COLOR_WATER_WHITE, 0.5);
        } else if (this.powerUpTimers.shield > 0) {
          this.powerUpTimers.shield = 0;
          this.invulnTimer = 0.8;
          this.sound.playShieldBreak();
          this.emitParticles(this.playerX, 0.4, 0, 20, 4.8, 4.5, 12, 0.9, COLOR_FEATHER, COLOR_WATER_WHITE, 0.75, true);
          this.showPickupBanner('কুশন ঢাল পিছল ঠেকিয়েছে!');
        } else {
          this.triggerStumbleOrCatch('spill', this.playerX, 0, 'spill');
        }
      }
    }

    // Instanced golden coins + grounded blob shadows (3 draw calls total!)
    const magnetOn = this.powerUpTimers.magnet > 0;
    const collectY = this.playerY + (this.slideTimer > 0 ? 0.52 : 1.05);
    for (let i = 0; i < COIN_POOL_SIZE; i++) {
      const p = this.parcelPool[i];
      if (!p.active) {
        _mat4.makeScale(0, 0, 0);
        this.coinDiscInst.setMatrixAt(i, _mat4);
        this.coinRimInst.setMatrixAt(i, _mat4);
        this.itemShadowInst.setMatrixAt(i, _mat4);
        continue;
      }
      p.z += moveZ;
      if (p.z > 14) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.coinDiscInst.setMatrixAt(i, _mat4);
        this.coinRimInst.setMatrixAt(i, _mat4);
        this.itemShadowInst.setMatrixAt(i, _mat4);
        continue;
      }
      if (magnetOn) {
        const dx = this.playerX - p.x;
        const dy = this.playerY + 1.0 - p.y;
        const dz = -p.z;
        if (dx * dx + dy * dy + dz * dz < GAME_CONSTANTS.MAGNET_RADIUS * GAME_CONSTANTS.MAGNET_RADIUS) {
          p.attracting = true;
        }
      }
      if (p.attracting) {
        p.x = THREE.MathUtils.damp(p.x, this.playerX, 17, dt);
        p.y = THREE.MathUtils.damp(p.y, this.playerY + 1.0, 17, dt);
        p.z = THREE.MathUtils.damp(p.z, 0, 17, dt);
      } else {
        p.y = p.baseY + Math.sin(elapsed * 4.4 + p.phase) * 0.13;
      }
      p.rotY += dt * 3.1;

      if (
        Math.abs(p.x - this.playerX) < 0.94 &&
        Math.abs(p.y - collectY) < 1.18 &&
        Math.abs(p.z) < 0.98
      ) {
        p.active = false;
        p.attracting = false;
        _mat4.makeScale(0, 0, 0);
        this.coinDiscInst.setMatrixAt(i, _mat4);
        this.coinRimInst.setMatrixAt(i, _mat4);
        this.itemShadowInst.setMatrixAt(i, _mat4);
        this.onParcelCollected(p.x, p.y, p.z);
        continue;
      }

      _vec3.set(p.x, p.y, p.z);
      _euler.set(0, p.rotY, 0);
      _quat.setFromEuler(_euler);
      _scaleVec.setScalar(1.0);
      _mat4.compose(_vec3, _quat, _scaleVec);
      this.coinDiscInst.setMatrixAt(i, _mat4);
      this.coinRimInst.setMatrixAt(i, _mat4);

      // Grounded shadow blob beneath each floating coin, scaling cleanly with height
      const s = THREE.MathUtils.clamp(0.86 - p.y * 0.16, 0.34, 0.78);
      _vec3.set(p.x, 0.025, p.z);
      _quat.identity();
      _scaleVec.set(s, 1, s);
      _mat4.compose(_vec3, _quat, _scaleVec);
      this.itemShadowInst.setMatrixAt(i, _mat4);
    }
    this.coinDiscInst.instanceMatrix.needsUpdate = true;
    this.coinRimInst.instanceMatrix.needsUpdate = true;

    // Power-ups + grounded shadow slots
    for (let i = 0; i < this.powerUpPool.length; i++) {
      const pu = this.powerUpPool[i];
      const shIdx = COIN_POOL_SIZE + i;
      if (!pu.active) {
        _mat4.makeScale(0, 0, 0);
        this.itemShadowInst.setMatrixAt(shIdx, _mat4);
        continue;
      }
      pu.z += moveZ;
      if (pu.z > 14) {
        pu.active = false;
        pu.mesh.visible = false;
        _mat4.makeScale(0, 0, 0);
        this.itemShadowInst.setMatrixAt(shIdx, _mat4);
        continue;
      }
      const px = GAME_CONSTANTS.LANES[pu.lane];
      const py = pu.y + Math.sin(elapsed * 3.4 + pu.phase) * 0.2;
      pu.mesh.position.set(px, py, pu.z);
      pu.mesh.rotation.y += dt * 2.2;

      const ps = THREE.MathUtils.clamp(1.22 - py * 0.18, 0.55, 1.1);
      _vec3.set(px, 0.025, pu.z);
      _quat.identity();
      _scaleVec.set(ps, 1, ps);
      _mat4.compose(_vec3, _quat, _scaleVec);
      this.itemShadowInst.setMatrixAt(shIdx, _mat4);

      if (
        Math.abs(px - this.playerX) < 1.05 &&
        Math.abs(py - (this.playerY + 1.0)) < 1.45 &&
        Math.abs(pu.z) < 1.05
      ) {
        pu.active = false;
        pu.mesh.visible = false;
        _mat4.makeScale(0, 0, 0);
        this.itemShadowInst.setMatrixAt(shIdx, _mat4);
        this.onPowerUpCollected(pu.type, px, py, pu.z);
      }
    }
    this.itemShadowInst.instanceMatrix.needsUpdate = true;

    // Floor leading-line guide chevrons
    const chevPulse = 0.92 + Math.sin(elapsed * 7.5) * 0.08;
    for (let i = 0; i < CHEVRON_POOL_SIZE; i++) {
      const ch = this.guideChevrons[i];
      if (!ch.active) {
        _mat4.makeScale(0, 0, 0);
        this.guideChevronInst.setMatrixAt(i, _mat4);
        continue;
      }
      ch.z += moveZ;
      if (ch.z > 10) {
        ch.active = false;
        _mat4.makeScale(0, 0, 0);
        this.guideChevronInst.setMatrixAt(i, _mat4);
        continue;
      }
      _vec3.set(ch.x, 0.028, ch.z);
      _euler.set(0, ch.yaw, 0);
      _quat.setFromEuler(_euler);
      _scaleVec.set(chevPulse, 1, chevPulse);
      _mat4.compose(_vec3, _quat, _scaleVec);
      this.guideChevronInst.setMatrixAt(i, _mat4);
    }
    this.guideChevronInst.instanceMatrix.needsUpdate = true;

    this.updateSandalThrow(dt, elapsed);
    this.updateAmmuChase(dt, elapsed);
    this.updateDust(dt, elapsed, moveZ);
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.9);
    this.fovBoost = THREE.MathUtils.damp(this.fovBoost, 0, 4.2, dt);
    this.updateParticles(dt);
    this.updateSplashRings(dt);
    this.updateCamera(dt, elapsed);
  }

  private isSafeSandalLane(targetLane: number): boolean {
    // Ensure at least one neighboring lane has no tall blocker right beside the player
    for (const adj of [targetLane - 1, targetLane + 1]) {
      if (adj < 0 || adj > 2) continue;
      const blocked = this.activeObstacles.some(
        (o) =>
          (o.kind === 'almirah' || o.kind === 'fridge') &&
          o.lane === adj &&
          o.z > -8 &&
          o.z < 2,
      );
      if (!blocked) return true;
    }
    return false;
  }

  private updateSandalThrow(dt: number, elapsed: number): void {
    // Keep the first 30 seconds easy and sandal-free
    if (this.runTime < GAME_CONSTANTS.EASY_WINDOW_SEC || this.stumbled) {
      this.sandalWarningMesh.visible = false;
      this.sandalMesh.visible = false;
      return;
    }

    if (this.sandalWindupTimer > 0) this.sandalWindupTimer = Math.max(0, this.sandalWindupTimer - dt);

    if (this.sandalState === 'idle') {
      this.sandalCooldown -= dt;
      if (this.sandalCooldown <= 0 && this.isSafeSandalLane(this.lane)) {
        this.sandalState = 'warning';
        this.sandalLane = this.lane;
        this.sandalTimer = 1.0; // 1 full second warning before throw!
        this.sandalHitChecked = false;
        this.sandalWindupTimer = 1.1;
        this.sandalWarningMesh.position.set(GAME_CONSTANTS.LANES[this.sandalLane], 0, 0);
        this.sandalWarningMesh.visible = true;
        this.sound.playSandalWarning();
        // Gently pull Ammu closer so players see her cartoon windup
        this.ammuCloseTimer = Math.max(this.ammuCloseTimer, 2.5);
        this.emitHud();
      }
      return;
    }

    if (this.sandalState === 'warning') {
      this.sandalTimer -= dt;
      const pulse = 0.35 + Math.abs(Math.sin(elapsed * 18)) * 0.45;
      this.mats.sandalWarningMat.opacity = pulse;
      if (this.sandalTimer <= 0) {
        this.sandalState = 'flying';
        this.sandalWarningMesh.visible = false;
        this.sandalZ = 3.2;
        this.sandalMesh.position.set(GAME_CONSTANTS.LANES[this.sandalLane], 1.15, this.sandalZ);
        this.sandalMesh.visible = true;
        this.sound.playSandalThrow();
        this.emitHud();
      }
      return;
    }

    // Flying cartoon spinning sandal at chest height — dodge lane OR slide underneath!
    this.sandalZ -= 18.5 * dt;
    this.sandalMesh.position.set(
      GAME_CONSTANTS.LANES[this.sandalLane],
      1.15 + Math.sin(elapsed * 20) * 0.08,
      this.sandalZ,
    );
    this.sandalMesh.rotation.y += dt * 19;
    this.sandalMesh.rotation.x += dt * 6;

    if (!this.sandalHitChecked && this.sandalZ <= 0.65 && this.sandalZ >= -0.65) {
      const sameLane = Math.abs(GAME_CONSTANTS.LANES[this.sandalLane] - this.playerX) < 0.92;
      const playerTop =
        this.playerY +
        (this.slideTimer > 0
          ? GAME_CONSTANTS.PLAYER_SLIDE_HEIGHT
          : GAME_CONSTANTS.PLAYER_STAND_HEIGHT);
      const hitsHeight = playerTop > 0.92 && this.playerY < 1.48;
      if (sameLane && hitsHeight && this.invulnTimer <= 0) {
        this.sandalHitChecked = true;
        this.sandalMesh.visible = false;
        this.sandalState = 'idle';
        this.sandalCooldown = 8.5 + Math.random() * 4.5;

        if (this.powerUpTimers.pickle > 0) {
          this.emitParticles(this.playerX, 1.15, 0, 14, 4.0, 3.8, 10, 0.9, COLOR_SPICE, COLOR_GOLD);
          this.sound.playShieldBreak();
          return;
        }
        if (this.powerUpTimers.shield > 0) {
          this.powerUpTimers.shield = 0;
          this.invulnTimer = 0.7;
          this.sound.playShieldBreak();
          this.emitParticles(this.playerX, 1.15, 0, 22, 5.2, 4.5, 12, 0.95, COLOR_FEATHER, COLOR_GOLD, 0.85, true);
          this.showPickupBanner('কুশন ঢাল স্যান্ডেল ঠেকিয়েছে!');
          return;
        }
        // Cartoon sandal hit ONLY makes Farhan stumble — never unfair instant game over!
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.58);
        this.fovBoost = -2.2;
        this.squashY = 0.8;
        this.invulnTimer = 1.25;
        this.stumbleSlowTimer = 0.55;
        this.ammuDangerActive = true;
        this.ammuCloseTimer = Math.max(this.ammuCloseTimer, 8.0);
        this.emitParticles(this.playerX, 1.2, 0, 20, 4.2, 4.2, 8, 0.9, COLOR_GOLD, COLOR_CRIMSON, 0.65);
        this.sound.playStumble();
        this.sound.playAmmuStartWhenClose();
        this.showPickupBanner('ওরে! আম্মুর স্যান্ডেলে হোঁচট!');
        return;
      }
    }

    if (this.sandalZ < -16) {
      this.sandalMesh.visible = false;
      this.sandalState = 'idle';
      this.sandalCooldown = 8.0 + Math.random() * 4.5;
    }
  }

  private onParcelCollected(x: number, y: number, z: number): void {
    this.parcels++;
    this.bankParcels++;
    this.missionStats.parcelsTotal++;
    this.streak++;
    if (this.streak > this.bestStreak) {
      this.bestStreak = this.streak;
      this.missionStats.bestStreak = Math.max(this.missionStats.bestStreak, this.bestStreak);
    }
    this.streakTimer = GAME_CONSTANTS.STREAK_WINDOW;
    const prevMult = this.multiplier;
    let nextMult = 1;
    for (const tier of GAME_CONSTANTS.STREAK_TIERS) {
      if (this.streak >= tier.min) nextMult = tier.mult;
    }
    this.multiplier = nextMult;
    this.score += GAME_CONSTANTS.PARCEL_POINTS * this.multiplier;
    if (nextMult > prevMult) {
      this.sound.playTierUp();
      this.fovBoost = Math.max(this.fovBoost, 3.0);
      this.showPickupBanner(`কম্বো ${nextMult}×!`);
      this.emitParticles(x, y, z, 14, 4.2, 4.0, 10, 0.95, COLOR_GOLD, COLOR_CRIMSON, 0.65);
    } else {
      const pan = THREE.MathUtils.clamp((x - this.playerX) * 0.25, -0.5, 0.5);
      this.sound.playParcelCollect(this.streak, pan);
      this.emitParticles(x, y, z, 11, 3.5, 3.2, 9, 0.78, COLOR_GOLD, COLOR_WATER_WHITE, 0.5);
    }
    this.checkMissions();
  }

  private onPowerUpCollected(type: PowerUpType, x: number, y: number, z: number): void {
    this.powerUpTimers[type] = GAME_CONSTANTS.POWERUP_DURATIONS[type];
    this.missionStats.powerupsTotal++;
    this.fovBoost = Math.max(this.fovBoost, type === 'pickle' ? 4.8 : 3.6);
    this.sound.playPowerUp();
    this.emitParticles(
      x,
      y,
      z,
      20,
      4.8,
      4.6,
      8,
      0.95,
      type === 'shield' ? COLOR_FEATHER : type === 'pickle' ? COLOR_SPICE : COLOR_GOLD,
      COLOR_WATER_WHITE,
      0.68,
    );
    this.showPickupBanner(
      type === 'umbrella'
        ? 'ছাতা চালু — ভেসে নামো'
        : type === 'magnet'
          ? 'চুম্বক চালু!'
          : type === 'pickle'
            ? 'আচার স্পিড বুস্ট!'
            : 'কুশন ঢাল প্রস্তুত!',
    );
    this.checkMissions();
  }

  private animateCourier(dt: number, elapsed: number): void {
    this.courier.root.position.set(this.playerX, this.playerY, 0);
    // Grounded contact shadow scales & softens smoothly with jump altitude
    this.courier.shadow.visible = true;
    this.courier.shadow.position.set(this.playerX, 0.03, 0);
    // Shadow plane is rotated -PI/2 around X, so local Y maps to world Z (depth)
    const shScale = THREE.MathUtils.clamp(1.04 - this.playerY / 4.2, 0.36, 1.04);
    this.courier.shadow.scale.set(shScale, shScale * (this.slideTimer > 0 ? 1.38 : 1.0), 1);
    this.courier.shadowMat.opacity = THREE.MathUtils.clamp(0.92 - this.playerY * 0.24, 0.22, 0.92);

    const invXZ = 1 / Math.sqrt(Math.max(0.4, this.squashY));
    this.courier.body.scale.set(invXZ, this.squashY, invXZ);
    this.courier.body.rotation.z = this.laneTilt;
    this.courier.head.rotation.y = THREE.MathUtils.damp(
      this.courier.head.rotation.y,
      -this.laneTilt * 0.9,
      14,
      dt,
    );
    this.courier.head.rotation.z = THREE.MathUtils.damp(
      this.courier.head.rotation.z,
      -this.laneTilt * 0.4,
      14,
      dt,
    );
    this.satchelSwing = THREE.MathUtils.damp(this.satchelSwing, 0, 7.5, dt);

    // Advance stride phase continuously so transitions stay silky smooth
    this.runCycle += dt * (this.speed * 0.92);
    const swing = Math.sin(this.runCycle);
    const bob = Math.abs(Math.cos(this.runCycle)) * 0.12;
    const bankArmFlare = Math.abs(this.laneTilt) * 0.55;

    // Target pose parameters smoothly blended with exponential damping (no snapping!)
    let targetBodyY = 0;
    let targetBodyRx = 0.16;
    let targetTorsoY = 0.72 + bob;
    let targetTorsoRy = swing * 0.14 - this.laneTilt * 0.35;
    let targetLegLx = swing * 0.9;
    let targetShinLx = -Math.max(0, -swing * 1.18) - 0.12;
    let targetLegRx = -swing * 0.9;
    let targetShinRx = -Math.max(0, swing * 1.18) - 0.12;
    let targetArmLx = -swing * 0.8;
    let targetForearmLx = -0.78 - Math.max(0, -swing) * 0.34;
    let targetArmRx = swing * 0.8;
    let targetForearmRx = -0.78 - Math.max(0, swing) * 0.34;
    let targetArmLz = -0.06 - bankArmFlare;
    let targetArmRz = 0.06 + bankArmFlare;
    let blendRate = 18;

    if (this.slideTimer > 0) {
      targetBodyY = -0.36;
      targetBodyRx = -1.06;
      targetTorsoY = 0.7;
      targetTorsoRy = -0.18;
      targetLegLx = 0.22;
      targetShinLx = -0.32;
      targetLegRx = 0.82;
      targetShinRx = -1.12;
      targetArmLx = -0.95;
      targetForearmLx = -0.35;
      targetArmRx = -0.42;
      targetForearmRx = -0.5;
      targetArmLz = -0.32;
      targetArmRz = 0.32;
      blendRate = 20;
    } else if (!this.grounded) {
      const gliding = this.powerUpTimers.umbrella > 0 && this.playerVy < 0;
      targetBodyRx = gliding ? 0.08 : this.playerVy > 0 ? 0.2 : -0.1;
      targetTorsoY = 0.7;
      targetTorsoRy = -this.laneTilt * 0.28;
      targetLegLx = gliding ? 0.28 : this.playerVy > 0 ? 0.76 : 0.42;
      targetShinLx = gliding ? -0.4 : -0.96;
      targetLegRx = gliding ? -0.22 : this.playerVy > 0 ? -0.5 : -0.28;
      targetShinRx = gliding ? -0.2 : -0.58;
      targetArmLx = gliding ? -2.45 : -1.05;
      targetForearmLx = gliding ? -0.15 : -0.6;
      targetArmRx = gliding ? -2.45 : 0.52;
      targetForearmRx = gliding ? -0.15 : -0.45;
      targetArmLz = gliding ? -0.25 : -0.28 - bankArmFlare;
      targetArmRz = gliding ? 0.25 : 0.28 + bankArmFlare;
      blendRate = 14;
    }

    this.courier.body.position.y = THREE.MathUtils.damp(this.courier.body.position.y, targetBodyY, blendRate, dt);
    this.courier.body.rotation.x = THREE.MathUtils.damp(this.courier.body.rotation.x, targetBodyRx, blendRate, dt);
    this.courier.torso.position.y = THREE.MathUtils.damp(this.courier.torso.position.y, targetTorsoY, blendRate, dt);
    this.courier.torso.rotation.y = THREE.MathUtils.damp(this.courier.torso.rotation.y, targetTorsoRy, blendRate, dt);
    this.courier.legL.rotation.x = THREE.MathUtils.damp(this.courier.legL.rotation.x, targetLegLx, blendRate, dt);
    this.courier.shinL.rotation.x = THREE.MathUtils.damp(this.courier.shinL.rotation.x, targetShinLx, blendRate, dt);
    this.courier.legR.rotation.x = THREE.MathUtils.damp(this.courier.legR.rotation.x, targetLegRx, blendRate, dt);
    this.courier.shinR.rotation.x = THREE.MathUtils.damp(this.courier.shinR.rotation.x, targetShinRx, blendRate, dt);
    this.courier.armL.rotation.x = THREE.MathUtils.damp(this.courier.armL.rotation.x, targetArmLx, blendRate, dt);
    this.courier.armL.rotation.z = THREE.MathUtils.damp(this.courier.armL.rotation.z, targetArmLz, blendRate, dt);
    this.courier.forearmL.rotation.x = THREE.MathUtils.damp(this.courier.forearmL.rotation.x, targetForearmLx, blendRate, dt);
    this.courier.armR.rotation.x = THREE.MathUtils.damp(this.courier.armR.rotation.x, targetArmRx, blendRate, dt);
    this.courier.armR.rotation.z = THREE.MathUtils.damp(this.courier.armR.rotation.z, targetArmRz, blendRate, dt);
    this.courier.forearmR.rotation.x = THREE.MathUtils.damp(this.courier.forearmR.rotation.x, targetForearmRx, blendRate, dt);

    // Secondary cloth motion: kurta side-slit hem flaps & 2-segment rear-waist gamcha tail!
    this.courier.frontFlapPivot.rotation.x = THREE.MathUtils.damp(
      this.courier.frontFlapPivot.rotation.x,
      this.slideTimer > 0 ? 0.35 : -Math.max(0, swing * 0.24) - 0.08,
      16,
      dt,
    );
    this.courier.backFlapPivot.rotation.x = THREE.MathUtils.damp(
      this.courier.backFlapPivot.rotation.x,
      0.16 + this.clothLagZ * 0.24 + Math.max(0, -swing * 0.22),
      15,
      dt,
    );
    const waveA = Math.sin(elapsed * 19.0) * 0.16;
    const waveB = Math.sin(elapsed * 19.0 - 0.9) * 0.24;
    this.courier.scarfL.rotation.x = this.clothLagZ + 0.32 + waveA;
    this.courier.scarfL.rotation.z = this.clothLagX + Math.sin(elapsed * 11.5) * 0.08;
    this.courier.scarfLMid.rotation.x = 0.25 + waveB;
    this.courier.scarfLMid.rotation.z = this.clothLagX * 0.55;
    this.courier.scarfR.rotation.x = this.clothLagZ * 0.88 + 0.42 + Math.cos(elapsed * 17.5) * 0.18;
    this.courier.scarfR.rotation.z = this.clothLagX * 1.15 - 0.12;

    if (this.grounded && this.slideTimer <= 0) {
      const halfCycle = Math.floor(this.runCycle / Math.PI);
      if (halfCycle !== this.lastFootstepHalf) {
        this.lastFootstepHalf = halfCycle;
        const room = this.currentRoomKind();
        const onRug = room === 'living' && Math.abs(this.playerX) < 1.15;
        this.sound.playFootstep(room, onRug);
        // Subtle dust puffs under running feet (extra lively on courtyard/veranda)
        const puffCount = room === 'courtyard' ? 5 : room === 'veranda' ? 4 : 2;
        this.emitParticles(
          this.playerX + (halfCycle % 2 === 0 ? -0.14 : 0.14),
          0.06,
          0.22,
          puffCount,
          1.35,
          1.4,
          6.0,
          room === 'courtyard' ? 0.62 : 0.48,
          COLOR_DUST,
          undefined,
          0.42,
        );
      }
    }
  }

  private updateAmmuChase(dt: number, elapsed: number): void {
    const close = this.ammuCloseTimer > 0;
    const targetZ = close ? 2.65 + Math.sin(elapsed * 3.1) * 0.24 : 13.5;
    this.ammuZ = THREE.MathUtils.damp(this.ammuZ, targetZ, close ? 4.2 : 2.0, dt);
    this.prevAmmuX = this.ammuX;
    this.ammuX = THREE.MathUtils.damp(this.ammuX, this.playerX, 5.2, dt);
    this.ammuVx = (this.ammuX - this.prevAmmuX) / Math.max(dt, 0.001);

    const visible = this.ammuZ < 12.2;
    this.ammu.root.visible = visible;
    this.ammu.shadow.visible = visible;
    this.ammu.root.position.set(this.ammuX, 0, this.ammuZ);
    const ammuBank = THREE.MathUtils.clamp(-this.ammuVx * 0.032, -0.26, 0.26);
    this.ammu.root.rotation.set(0, 0, ammuBank + Math.sin(elapsed * 10.5) * 0.045);
    this.ammu.shadow.position.set(this.ammuX, 0.03, this.ammuZ);

    // Distance-attenuated spatialized footsteps coming from Ammu's 3D position behind Farhan!
    const distToPlayer = Math.hypot(this.ammuX - this.playerX, this.ammuZ);
    if (visible) {
      this.ammuStepAccum += dt * (close ? 3.8 : 2.8);
      if (this.ammuStepAccum >= 1.0) {
        this.ammuStepAccum -= 1.0;
        this.sound.playAmmuSpatialFootstep(this.currentRoomKind(), distToPlayer);
      }
    }

    if (!visible) return;
    if (this.ammuGlb?.isActive()) {
      this.ammu.body.visible = false;
      const runScale = THREE.MathUtils.clamp(this.speed / GAME_CONSTANTS.BASE_SPEED, 0.85, 1.85);
      this.ammuGlb.setAnimation('run', runScale, 0.2);
      this.ammuGlb.update(dt);
      return;
    }

    const stride = elapsed * (this.speed * 0.92);
    const sw = Math.sin(stride);
    this.ammu.body.position.y = Math.abs(Math.cos(stride)) * 0.11;
    this.ammu.body.rotation.x = 0.18;
    this.ammu.legL.rotation.x = sw * 0.62;
    this.ammu.legR.rotation.x = -sw * 0.62;
    this.ammu.armL.rotation.x = -sw * 0.72;
    this.ammu.forearmL.rotation.x = -0.65;
    if (this.sandalWindupTimer > 0) {
      // Comic sandal-throw windup raise!
      this.ammu.armR.rotation.x = -2.85 + Math.sin(elapsed * 24.0) * 0.28;
      this.ammu.forearmR.rotation.x = -0.6;
    } else {
      this.ammu.armR.rotation.x = -2.15 + Math.sin(elapsed * 12.0) * 0.22;
      this.ammu.forearmR.rotation.x = -0.35 + Math.cos(elapsed * 12.0) * 0.18;
    }

    // 3-segment secondary wave cloth physics on Ammu's flowing maroon-and-gold hijab tail!
    const palluLagX = THREE.MathUtils.clamp(-this.ammuVx * 0.065, -0.52, 0.52);
    const palluBase = 0.68 + (this.speed - GAME_CONSTANTS.BASE_SPEED) * 0.025;
    this.ammu.palluTail.rotation.x = palluBase + Math.sin(elapsed * 14.0) * 0.14;
    this.ammu.palluTail.rotation.z = palluLagX;
    this.ammu.palluSeg2.rotation.x = 0.22 + Math.sin(elapsed * 14.0 - 0.85) * 0.22;
    this.ammu.palluSeg2.rotation.z = palluLagX * 0.65;
    this.ammu.palluSeg3.rotation.x = 0.18 + Math.sin(elapsed * 14.0 - 1.7) * 0.28;
    this.ammu.palluSeg3.rotation.z = palluLagX * 0.55;

    // Secondary bounce on her covered hijab bun silhouette
    this.ammu.ponytailPivot.rotation.x = 0.28 + Math.abs(Math.sin(stride)) * 0.24;
    this.ammu.ponytailPivot.rotation.z = palluLagX * 0.6 + Math.sin(elapsed * 10.5) * 0.08;
    this.ammu.mouthScold.scale.y = 0.75 + Math.abs(Math.sin(elapsed * 11)) * 0.45;
  }

  private updateIntroSequence(dt: number, elapsed: number): void {
    this.introTimer += dt;
    const t = this.introTimer;
    this.updateDust(dt, elapsed, 0);
    for (const r of this.activeRooms) {
      for (const f of r.fans) f.rotation.y += dt * 4.5;
    }

    const aspect = this.camera.aspect || 1;
    const isPortrait = aspect < 1.0;
    const portraitBoost = isPortrait ? THREE.MathUtils.clamp(1.0 - aspect, 0, 0.58) : 0;

    if (!this.introShoutPlayed && t >= 0.04) {
      this.introShoutPlayed = true;
      this.sound.playChaseStart();
    }
    if (t < 1.15) {
      const p = THREE.MathUtils.clamp(t / 0.75, 0, 1);
      const stomp = Math.sin(t * 14);
      this.ammuX = THREE.MathUtils.lerp(0.58, 0.42, p);
      this.ammuZ = THREE.MathUtils.lerp(-0.58, -1.05, p);
      this.ammu.root.position.set(this.ammuX, Math.abs(stomp) * 0.06 * (1 - p * 0.5), this.ammuZ);
      this.ammu.root.rotation.set(0, Math.PI - 0.12, stomp * 0.04);
      this.ammu.shadow.position.set(this.ammuX, 0.03, this.ammuZ);
      if (this.ammuGlb?.isActive()) {
        this.ammuGlb.setAnimation('shout', 1.1, 0.18);
        this.ammuGlb.update(dt);
      } else {
        this.ammu.armL.rotation.set(0.25, 0, -0.55);
        this.ammu.forearmL.rotation.x = -0.8;
        this.ammu.armR.rotation.x = -2.45 + Math.sin(t * 18) * 0.25;
        this.ammu.forearmR.rotation.x = -0.35 + Math.cos(t * 18) * 0.2;
      }
    } else {
      const p = THREE.MathUtils.clamp((t - 1.15) / 1.05, 0, 1);
      this.ammuX = THREE.MathUtils.lerp(0.42, 0.0, p);
      this.ammuZ = THREE.MathUtils.lerp(-1.05, 2.7, p);
      const stride = t * 12;
      this.ammu.root.position.set(this.ammuX, Math.abs(Math.sin(stride)) * 0.1, this.ammuZ);
      this.ammu.root.rotation.set(0, THREE.MathUtils.lerp(Math.PI - 0.12, 0, Math.min(1, p * 2.2)), 0);
      this.ammu.shadow.position.set(this.ammuX, 0.03, this.ammuZ);
      if (this.ammuGlb?.isActive()) {
        this.ammuGlb.setAnimation('run', 1.0, 0.18);
        this.ammuGlb.update(dt);
      } else {
        this.ammu.armL.rotation.set(-Math.sin(stride) * 0.65, 0, 0);
        this.ammu.armR.rotation.set(-2.1 + Math.sin(t * 14) * 0.24, 0, 0);
        this.ammu.legL.rotation.x = Math.sin(stride) * 0.6;
        this.ammu.legR.rotation.x = -Math.sin(stride) * 0.6;
      }
    }

    if (!this.introJumpPlayed && t >= 0.42) {
      this.introJumpPlayed = true;
      this.sound.playSurpriseJump();
      this.sound.playFarhanStart();
    }
    if (t < 0.42) {
      this.courier.root.position.set(THREE.MathUtils.lerp(-0.34, 0, t / 0.42), 0, 0.08 * (1 - t / 0.42));
      this.courier.root.rotation.y = Math.PI;
    } else if (t < 1.02) {
      const jp = (t - 0.42) / 0.6;
      const jumpH = Math.sin(jp * Math.PI) * 1.1;
      this.courier.root.position.set(0, jumpH, 0);
      this.courier.shadow.position.set(0, 0.03, 0);
      this.courier.shadow.scale.setScalar(THREE.MathUtils.clamp(1 - jumpH / 3.2, 0.45, 1));
      this.courier.armL.rotation.set(-2.3, 0, -0.4);
      this.courier.armR.rotation.set(-2.3, 0, 0.4);
      this.courier.legL.rotation.x = 0.45;
      this.courier.legR.rotation.x = 0.3;
    } else {
      const sp = THREE.MathUtils.clamp((t - 1.02) / 0.34, 0, 1);
      const runP = THREE.MathUtils.clamp((t - 1.15) / 1.05, 0, 1);
      this.courier.root.position.set(0, 0, 0);
      this.courier.root.rotation.y = THREE.MathUtils.lerp(Math.PI, 0, sp);
      this.courier.shadow.scale.setScalar(1);

      const moveZ = GAME_CONSTANTS.BASE_SPEED * runP * dt;
      for (const seg of this.activeRooms) {
        seg.startZ += moveZ;
        seg.endZ += moveZ;
        seg.group.position.z += moveZ;
      }
      this.nextSpawnZ += moveZ;
      while (this.nextSpawnZ > -76) this.spawnNextRoom();

      const sw = Math.sin(t * 14);
      this.courier.torso.position.y = 0.7 + Math.abs(Math.cos(t * 14)) * 0.1;
      this.courier.body.rotation.x = 0.15 * runP;
      this.courier.legL.rotation.x = sw * 0.82;
      this.courier.legR.rotation.x = -sw * 0.82;
      this.courier.armL.rotation.set(-sw * 0.75, 0, 0);
      this.courier.armR.rotation.set(sw * 0.75, 0, 0);
    }

    // Smooth curved camera sweep from front dual-face shot -> behind Farhan chase view
    const sweep = THREE.MathUtils.smoothstep(t, 0.9, 2.2);
    const angle = sweep * Math.PI;
    const startZ = isPortrait ? 5.65 + portraitBoost * 1.1 : 4.25;
    const endZ = 7.2 + portraitBoost * 5.6;
    const startY = isPortrait ? 1.32 : 1.24;
    const endY = 3.55 + portraitBoost * 1.3;
    const sideArc = Math.sin(angle) * 3.4;

    this.camCurrentX = sideArc;
    this.camCurrentY = THREE.MathUtils.lerp(startY, endY, sweep);
    this.camCurrentZ = THREE.MathUtils.lerp(startZ, endZ, sweep);
    this.camera.position.set(this.camCurrentX, this.camCurrentY, this.camCurrentZ);
    this.camera.lookAt(
      THREE.MathUtils.lerp(0.1, 0, sweep),
      THREE.MathUtils.lerp(0.98, 1.35, sweep),
      THREE.MathUtils.lerp(-0.22, -10.5, sweep),
    );
    this.camera.fov = THREE.MathUtils.lerp(
      isPortrait ? 54 : 46,
      isPortrait ? Math.min(76, 58 + portraitBoost * 30) : 58,
      sweep,
    );
    this.camera.updateProjectionMatrix();

    this.emitHud();

    if (this.introTimer >= 2.2) {
      this.phase = 'playing';
      this.runCycle = 0;
      this.ammuCloseTimer = 4.5;
      this.ammuDangerActive = false;
      this.courier.head.rotation.set(0, 0, 0);
      this.courier.armL.rotation.set(0, 0, 0);
      this.courier.armR.rotation.set(0, 0, 0);
      this.courier.forearmL.rotation.set(0, 0, 0);
      this.courier.forearmR.rotation.set(0, 0, 0);
      this.courier.body.rotation.x = 0.14;
      this.ammu.body.position.y = 0;
      this.emitHud();
    }
  }

  private updateGameOverScene(dt: number, elapsed: number): void {
    this.updateDust(dt, elapsed, 0);
    this.updateParticles(dt);
    this.updateSplashRings(dt);
    for (const r of this.activeRooms) {
      for (const f of r.fans) f.rotation.y += dt * 3.5;
    }

    const fx = this.playerX;
    // Farhan turned toward camera, slightly nervous wiggle
    this.courier.root.visible = true;
    this.courier.body.visible = true;
    this.courier.root.position.set(fx - 0.28, 0.08 + Math.sin(elapsed * 5.2) * 0.02, 0.04);
    this.courier.root.rotation.set(0, Math.PI + 0.12, Math.sin(elapsed * 6.5) * 0.035);
    this.courier.body.rotation.set(0.08, 0, 0);
    this.courier.body.scale.set(1, 1, 1);
    this.courier.torso.position.y = 0.7;
    this.courier.head.rotation.set(0.04, Math.sin(elapsed * 2.8) * 0.06, 0.05);
    this.courier.legL.rotation.x = 0.16 + Math.sin(elapsed * 8.5) * 0.12;
    this.courier.legR.rotation.x = 0.06 - Math.sin(elapsed * 8.5) * 0.12;
    this.courier.armL.rotation.set(-0.55, 0, -0.22);
    this.courier.armR.rotation.set(-0.55, 0, 0.22);
    this.courier.shadow.visible = true;
    this.courier.shadow.position.set(fx - 0.28, 0.03, 0.04);

    // Ammu turned toward camera beside him, holding his collar & shaking her sandal
    this.ammu.root.visible = true;
    this.ammu.body.visible = !this.ammuGlb?.isActive();
    this.ammu.shadow.visible = true;
    const ax = fx + 0.34;
    const az = -0.06;
    this.ammu.root.position.set(ax, 0, az);
    this.ammu.root.rotation.set(0, Math.PI - 0.14, 0);
    this.ammu.shadow.position.set(ax, 0.03, az);
    if (this.ammuGlb?.isActive()) {
      this.ammuGlb.setAnimation('scold', 1.0, 0.2);
      this.ammuGlb.update(dt);
    } else {
      this.ammu.body.position.y = Math.sin(elapsed * 4.5) * 0.018;
      this.ammu.body.rotation.x = 0.06;
      this.ammu.head.rotation.set(0.05, Math.sin(elapsed * 4.0) * 0.04, -0.03);
      this.ammu.armL.rotation.set(-0.9, -0.18, -0.42);
      this.ammu.forearmL.rotation.x = -0.45;
      this.ammu.armR.rotation.set(-2.25 + Math.sin(elapsed * 9.5) * 0.2, 0, 0.22);
      this.ammu.forearmR.rotation.x = -0.42 + Math.cos(elapsed * 9.5) * 0.22;
    }

    // Zoom in cleanly on both characters' faces above the bottom "Dhora porecho!" card
    const aspect = this.camera.aspect || 1;
    const isPortrait = aspect < 1.0;
    const targetX = fx + 0.04;
    const targetY = isPortrait ? 1.56 : 1.58;
    const targetZ = isPortrait ? 2.75 : 2.15;
    this.camCurrentX = THREE.MathUtils.damp(this.camCurrentX, targetX, 5.2, dt);
    this.camCurrentY = THREE.MathUtils.damp(this.camCurrentY, targetY, 5.2, dt);
    this.camCurrentZ = THREE.MathUtils.damp(this.camCurrentZ, targetZ, 5.2, dt);
    this.camera.position.set(this.camCurrentX, this.camCurrentY, this.camCurrentZ);
    this.camera.lookAt(targetX, isPortrait ? 1.24 : 1.4, -0.02);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, isPortrait ? 48 : 42, 4.5, dt);
    this.camera.updateProjectionMatrix();
  }

  private updateTitlePreview(dt: number, elapsed: number): void {
    this.titleClock += dt;
    this.blinkTimer += dt;
    this.updateDust(dt, elapsed, 0);
    for (const r of this.activeRooms) {
      for (const f of r.fans) f.rotation.y += dt * 4.2;
    }

    // Both Farhan and Ammu stand front-facing side-by-side so both faces are clearly visible
    this.courier.root.position.set(-0.34, 0, 0.08);
    this.courier.root.rotation.set(0, Math.PI, 0);
    this.courier.body.position.y = Math.sin(elapsed * 2.2) * 0.02;
    this.courier.body.rotation.set(0, 0, Math.sin(elapsed * 1.15) * 0.025);
    this.courier.torso.position.y = 0.7;
    this.courier.torso.rotation.y = Math.sin(elapsed * 1.3) * 0.05;
    this.courier.head.rotation.set(
      Math.sin(elapsed * 1.7) * 0.03,
      Math.sin(elapsed * 0.9) * 0.12,
      Math.sin(elapsed * 1.4) * 0.05,
    );
    this.courier.armL.rotation.set(0.08 + Math.sin(elapsed * 1.6) * 0.05, 0, -0.14);
    this.courier.forearmL.rotation.x = -0.2;
    this.courier.armR.rotation.set(-0.48, 0.2, 0.18);
    this.courier.forearmR.rotation.x = -0.88;
    this.courier.shadow.position.set(-0.34, 0.03, 0.08);

    this.ammu.root.visible = true;
    this.ammu.shadow.visible = true;
    this.ammu.root.position.set(0.58, Math.abs(Math.sin(elapsed * 2.8)) * 0.022, -0.58);
    this.ammu.root.rotation.set(0, Math.PI - 0.12, Math.sin(elapsed * 2.2) * 0.022);
    this.ammu.shadow.position.set(0.58, 0.03, -0.58);
    if (this.ammuGlb?.isActive()) {
      this.ammu.body.visible = false;
      this.ammuGlb.setAnimation('idle', 1.0, 0.25);
      this.ammuGlb.update(dt);
    } else {
      this.ammu.head.rotation.set(Math.sin(elapsed * 1.5) * 0.025, Math.sin(elapsed * 0.85) * 0.06, 0);
      this.ammu.armL.rotation.set(0.22, 0, -0.55);
      this.ammu.forearmL.rotation.x = -0.85;
      this.ammu.armR.rotation.set(-2.32 + Math.sin(elapsed * 4.8) * 0.16, 0, 0.18);
      this.ammu.forearmR.rotation.x = -0.3 + Math.cos(elapsed * 4.8) * 0.14;
      this.ammu.palluTail.rotation.set(0.18 + Math.sin(elapsed * 2.1) * 0.05, 0, Math.cos(elapsed * 1.6) * 0.04);
      this.ammu.palluSeg2.rotation.set(0.12 + Math.sin(elapsed * 2.1 - 0.8) * 0.07, 0, 0);
      this.ammu.palluSeg3.rotation.set(0.1 + Math.sin(elapsed * 2.1 - 1.5) * 0.09, 0, 0);
      this.ammu.ponytailPivot.rotation.set(0.1 + Math.sin(elapsed * 2.4) * 0.04, 0, 0);
    }
    this.courier.scarfL.rotation.set(0.1 + Math.sin(elapsed * 2.2) * 0.05, 0, 0);
    this.courier.scarfLMid.rotation.set(0.12 + Math.sin(elapsed * 2.2 - 0.8) * 0.06, 0, 0);
    this.courier.scarfR.rotation.set(0.14 + Math.cos(elapsed * 2.0) * 0.05, 0, -0.06);

    const aspect = this.camera.aspect || 1;
    const isPortrait = aspect < 1.0;
    const portraitBoost = isPortrait ? THREE.MathUtils.clamp(1.0 - aspect, 0, 0.58) : 0;
    const orbit = Math.sin(this.titleClock * 0.4) * 0.14;
    this.camCurrentX = THREE.MathUtils.damp(this.camCurrentX, 0.1 + orbit, 3.0, dt);
    this.camCurrentY = THREE.MathUtils.damp(this.camCurrentY, isPortrait ? 1.32 : 1.24, 3.0, dt);
    this.camCurrentZ = THREE.MathUtils.damp(
      this.camCurrentZ,
      isPortrait ? 5.65 + portraitBoost * 1.1 : 4.25,
      3.0,
      dt,
    );
    this.camera.position.set(this.camCurrentX, this.camCurrentY, this.camCurrentZ);
    this.camera.lookAt(0.1, isPortrait ? 0.96 : 0.98, -0.22);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, isPortrait ? 54 : 46, 3, dt);
    this.camera.updateProjectionMatrix();
  }

  private updateDust(dt: number, elapsed: number, moveZ: number): void {
    if (!this.dustMesh.visible) return;
    for (let i = 0; i < DUST_COUNT; i++) {
      const m = this.dustMotes[i];
      m.y += Math.sin(elapsed * 0.8 + m.phase) * m.speedY * dt;
      m.z += moveZ * 0.72;
      if (m.z > 10) m.z = -52 - Math.random() * 8;
      _vec3.set(m.x + Math.sin(elapsed * 0.6 + m.phase) * 0.14, m.y, m.z);
      _quat.identity();
      _scaleVec.setScalar(m.scale);
      _mat4.compose(_vec3, _quat, _scaleVec);
      this.dustMesh.setMatrixAt(i, _mat4);
    }
    this.dustMesh.instanceMatrix.needsUpdate = true;
  }

  private updateParticles(dt: number): void {
    let anyChanged = false;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const pt = this.particles[i];
      if (!pt.active) continue;
      anyChanged = true;
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        pt.active = false;
        _mat4.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _mat4);
        continue;
      }
      pt.vy -= pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.z += pt.vz * dt;
      const t = 1 - pt.life / pt.maxLife;
      _vec3.set(pt.x, pt.y, pt.z);
      _scaleVec.set(pt.scaleX * t, pt.scaleY * t, pt.scaleZ * t);
      _euler.set(pt.life * 6, pt.life * 4, pt.life * 5);
      _quat.setFromEuler(_euler);
      _mat4.compose(_vec3, _quat, _scaleVec);
      this.particleMesh.setMatrixAt(i, _mat4);
    }
    if (anyChanged) this.particleMesh.instanceMatrix.needsUpdate = true;
  }

  private updateSplashRings(dt: number): void {
    for (const r of this.splashRings) {
      if (!r.active) continue;
      r.age += dt;
      if (r.age < 0) {
        r.mesh.visible = false;
        continue;
      }
      if (r.age >= r.duration) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      r.mesh.visible = true;
      const t = r.age / r.duration;
      r.mesh.scale.setScalar(0.5 + t * 3.8);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.82;
    }
  }

  private updateCamera(dt: number, elapsed: number): void {
    // Kept cleanly inside ceiling & side walls while showing all 3 lanes on tall phones!
    const aspect = this.camera.aspect || 1;
    const isPortrait = aspect < 1.0;
    const portraitFactor = isPortrait ? THREE.MathUtils.clamp(1.0 - aspect, 0, 0.58) : 0;

    const targetX = this.playerX * (isPortrait ? 0.34 : 0.58);
    const targetY = Math.min(4.75, 3.52 + portraitFactor * 1.3 + Math.max(0, this.playerY * 0.35));
    const targetZ = 7.2 + portraitFactor * 5.6;

    this.camCurrentX = THREE.MathUtils.damp(this.camCurrentX, targetX, 7.8, dt);
    this.camCurrentY = THREE.MathUtils.damp(this.camCurrentY, targetY, 6.4, dt);
    this.camCurrentZ = THREE.MathUtils.damp(this.camCurrentZ, targetZ, 6.0, dt);

    // Trauma-squared dual-frequency camera shake (punchy on stumble, zero jitter)
    const trauma = this.shakeIntensity * this.shakeIntensity;
    const shakeX = (Math.sin(elapsed * 63) + Math.sin(elapsed * 107) * 0.4) * 0.26 * trauma;
    const shakeY = (Math.cos(elapsed * 55) + Math.cos(elapsed * 93) * 0.35) * 0.22 * trauma;
    const shakeRoll = Math.sin(elapsed * 49) * 0.032 * trauma;

    this.camera.position.set(
      this.camCurrentX + shakeX,
      this.camCurrentY + shakeY,
      this.camCurrentZ,
    );
    const lookX =
      this.playerX * (isPortrait ? 0.16 : 0.34) +
      GAME_CONSTANTS.LANES[this.lane] * (isPortrait ? 0.04 : 0.08);
    this.camera.lookAt(
      lookX,
      1.35 + Math.max(-0.5, this.playerY * 0.3),
      -10.5,
    );

    // Subtle Dutch roll leaning slightly with Farhan's lane change
    this.camRoll = THREE.MathUtils.damp(this.camRoll, this.laneTilt * 0.11, 10, dt);
    this.camera.rotation.z += this.camRoll + shakeRoll;

    // Dynamic FOV scaling with speed + power-up/tier surge + stumble dip
    const speedRatio = THREE.MathUtils.clamp(
      (this.speed - GAME_CONSTANTS.BASE_SPEED) /
        (GAME_CONSTANTS.MAX_SPEED - GAME_CONSTANTS.BASE_SPEED),
      0,
      1,
    );
    const baseFov = isPortrait ? Math.min(76, 58 + portraitFactor * 30) : 58;
    const targetFov = THREE.MathUtils.clamp(baseFov + speedRatio * 11.0 + this.fovBoost, 48, 86);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 4.8, dt);
    this.camera.updateProjectionMatrix();
  }

  private monitorAutoQuality(rawDt: number): void {
    if (!this.autoQuality || this.isSoftwareGl || this.phase !== 'playing') return;
    if (this.activeQuality === 'low') return;
    this.fpsAccumTime += rawDt;
    this.fpsFrameCount++;
    if (this.fpsAccumTime >= 2.2) {
      const fps = this.fpsFrameCount / this.fpsAccumTime;
      this.fpsAccumTime = 0;
      this.fpsFrameCount = 0;
      if (fps < 34) {
        this.lowFpsStrikes++;
        if (this.lowFpsStrikes >= 2) {
          this.lowFpsStrikes = 0;
          const next: QualityLevel = this.activeQuality === 'high' ? 'medium' : 'low';
          this.activeQuality = next;
          this.applyQualitySettings(next);
          const nextLabel = next === 'low' ? 'কম' : next === 'medium' ? 'মাঝারি' : 'উচ্চ';
          this.showPickupBanner(`গ্রাফিক্স অটো: ${nextLabel}`);
          this.emitHud();
        }
      } else {
        this.lowFpsStrikes = 0;
      }
    }
  }

  private finishGame(): void {
    this.phase = 'gameover';
    this.sandalState = 'idle';
    this.sandalWarningMesh.visible = false;
    this.sandalMesh.visible = false;
    this.sound.playCaughtScold();
    for (const obs of this.activeObstacles) {
      if (obs.z > -3.5 && obs.z < 6.5) obs.mesh.visible = false;
    }
    const finalScore = Math.floor(this.score);
    if (finalScore > this.bestScore) {
      this.bestScore = finalScore;
      this.isNewBest = true;
      writeStorage(STORAGE_KEYS.BEST_SCORE, String(this.bestScore));
    }
    const runDist = Math.floor(this.distance);
    if (runDist > this.missionStats.bestRunDistance) {
      this.missionStats.bestRunDistance = runDist;
    }
    this.missionStats.bestStreak = Math.max(this.missionStats.bestStreak, this.bestStreak);
    this.checkMissions();
    this.saveMissionStats();
    writeStorage(STORAGE_KEYS.BEST_STREAK, String(this.bestStreak));
    this.emitHud();
  }

  private emitHud(): void {
    const activePowerUps: ActivePowerUpState[] = [];
    for (const type of ['shield', 'pickle', 'magnet', 'umbrella'] as PowerUpType[]) {
      const rem = this.powerUpTimers[type];
      if (rem > 0) {
        activePowerUps.push({ type, remaining: rem, duration: GAME_CONSTANTS.POWERUP_DURATIONS[type] });
      }
    }

    let tutorialPrompt: string | null = null;
    if (this.phase === 'playing' && !this.tutorialDone && this.tutorialStep < 3) {
      if (this.tutorialStep === 0) tutorialPrompt = '← → সোয়াইপ করে পাশ বদলাও';
      else if (this.tutorialStep === 1) tutorialPrompt = '↑ সোয়াইপ করে লাফ দাও';
      else tutorialPrompt = '↓ সোয়াইপ করে স্লাইড করো';
    }

    let speechBubble: HudSnapshot['speechBubble'] = null;
    if (this.phase === 'intro' && this.introTimer >= 0.04 && this.introTimer <= 1.24) {
      _vec3.set(this.ammuX, 2.38, this.ammuZ);
      _vec3.project(this.camera);
      speechBubble = {
        visible: true,
        text: 'দাঁড়াও বলছি!',
        xPct: THREE.MathUtils.clamp((_vec3.x * 0.5 + 0.5) * 100, 22, 78),
        yPct: THREE.MathUtils.clamp((-_vec3.y * 0.5 + 0.5) * 100, 14, 52),
      };
    }

    const roomKind = this.currentRoomKind();

    this.onHudUpdate({
      phase: this.phase,
      score: Math.floor(this.score),
      bestScore: Math.max(this.bestScore, Math.floor(this.score)),
      isNewBest: this.isNewBest,
      distance: Math.floor(this.distance),
      parcels: this.parcels,
      bankParcels: this.bankParcels,
      streak: this.streak,
      bestStreak: this.bestStreak,
      multiplier: this.multiplier,
      streakProgress:
        this.streak > 0
          ? THREE.MathUtils.clamp(this.streakTimer / GAME_CONSTANTS.STREAK_WINDOW, 0, 1)
          : 0,
      speedKmh: Math.round(this.speed * 2.15),
      roomKind,
      roomLabel: ROOM_LABELS[roomKind],
      deathReason: this.deathReason,
      muted: this.sound.isMuted(),
      activePowerUps,
      pickupBanner: this.pickupBanner,
      pickupBannerKey: this.pickupBannerKey,
      tutorialPrompt,
      missions: this.getActiveMissionsView(),
      completedInRun: this.completedInRun,
      unlockedOutfits: this.unlockedOutfits,
      equippedOutfit: this.equippedOutfit,
      speechBubble,
      ammuClose: this.ammuCloseTimer > 0 && this.ammuDangerActive,
      ammuDangerPct: this.ammuDangerActive
        ? THREE.MathUtils.clamp(this.ammuCloseTimer / 10.0, 0, 1)
        : 0,
      sandalWarningLane: this.sandalState === 'warning' ? this.sandalLane : null,
      quality: this.userQuality,
      activeQuality: this.activeQuality,
      autoQuality: this.autoQuality,
      webglError: this.webglError,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) this.frameId = window.setTimeout(poll, 5);
      else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) this.afterDraw(() => this.tick());
    else this.frameId = requestAnimationFrame(() => this.tick());
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    const elapsed = now * 0.001;

    if (this.phase === 'title') {
      this.updateTitlePreview(dt, elapsed);
    } else if (this.phase === 'intro') {
      this.updateIntroSequence(dt, elapsed);
    } else if (this.phase === 'playing') {
      this.updatePlaying(dt, elapsed);
      this.monitorAutoQuality(rawDt);
      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.08) {
        this.hudEmitAccum = 0;
        this.emitHud();
      }
    } else if (this.phase === 'gameover') {
      this.updateGameOverScene(dt, elapsed);
    }

    // Direct render preserves native WebGL MSAA antialiasing and eliminates bloom haze
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  }

  private handleResize(): void {
    if (this.disposed) return;
    const w = this.mountEl.clientWidth || window.innerWidth;
    const h = this.mountEl.clientHeight || window.innerHeight;
    this.camera.aspect = w / Math.max(h, 1);
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.setSize(w, h);
  }

  private handleKeyDown(e: KeyboardEvent): void {
    const code = e.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }
    this.sound.unlock();
    if (this.phase === 'title') {
      if (code === 'Enter' || code === 'Space') this.startGame();
      else if (code === 'KeyM') this.toggleMute();
      return;
    }
    if (this.phase === 'gameover') {
      if (code === 'Enter' || code === 'Space') this.startGame();
      else if (code === 'Escape') this.goToTitle();
      else if (code === 'KeyM') this.toggleMute();
      return;
    }
    if (code === 'Escape' || code === 'KeyP') {
      this.togglePause();
      return;
    }
    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }
    if (this.phase !== 'playing' || e.repeat) return;
    if (code === 'ArrowLeft' || code === 'KeyA') this.requestLaneChange(-1);
    else if (code === 'ArrowRight' || code === 'KeyD') this.requestLaneChange(1);
    else if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') this.requestJump();
    else if (code === 'ArrowDown' || code === 'KeyS') this.requestSlide();
  }

  private handleTouchStart(e: TouchEvent): void {
    this.sound.unlock();
    if (this.phase !== 'playing' || e.touches.length === 0) return;
    e.preventDefault();
    this.touchAnchorX = e.touches[0].clientX;
    this.touchAnchorY = e.touches[0].clientY;
    this.touchActive = true;
  }

  private handleTouchMove(e: TouchEvent): void {
    if (!this.touchActive || this.phase !== 'playing' || e.touches.length === 0) return;
    e.preventDefault();
    const cx = e.touches[0].clientX;
    const cy = e.touches[0].clientY;
    const dx = cx - this.touchAnchorX;
    const dy = cy - this.touchAnchorY;
    if (Math.hypot(dx, dy) < 28) return;
    this.touchAnchorX = cx;
    this.touchAnchorY = cy;
    if (Math.abs(dx) > Math.abs(dy)) this.requestLaneChange(dx > 0 ? 1 : -1);
    else if (dy < 0) this.requestJump();
    else this.requestSlide();
  }

  private handleTouchEnd(): void {
    this.touchActive = false;
  }

  private handleBlur(): void {
    this.bufferedAction = null;
    this.bufferTimer = 0;
  }

  private handleVisibility(): void {
    if (document.hidden) {
      if (this.phase === 'playing') this.togglePause();
    } else {
      this.sound.resumeIfNeeded();
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.unbindEvents();
    this.ammuGlb?.clear(this.ammu?.root);
    this.sound.dispose();

    const disposedGeos = new Set<THREE.BufferGeometry>();
    this.scene?.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const geo = (obj as THREE.Mesh).geometry;
        if (geo && !disposedGeos.has(geo)) {
          disposedGeos.add(geo);
          geo.dispose();
        }
      }
    });
    this.mats?.dispose();
    this.renderer?.dispose();
  }
}
