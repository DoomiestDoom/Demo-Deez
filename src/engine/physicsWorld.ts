import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import * as CANNON from 'cannon-es';
import type {
  CameraPreset,
  EngineSettings,
  EngineStats,
  ScenePresetId,
  ToolId,
  ToyKind,
} from '../types';
import {
  createBlockTexture,
  createBowlingPinTexture,
  createBumperCapTexture,
  createPlaymatTexture,
  createStripedBallTexture,
  pickToyColor,
} from './palette';
import { SoundEngine } from './sound';

const STAGE_SIZE = 22;
const STAGE_HALF = STAGE_SIZE / 2;
const MAX_DYNAMIC_TOYS = 135;

interface ToyEntity {
  id: number;
  kind: Exclude<ToyKind, 'mix'> | 'domino' | 'pin';
  mesh: THREE.Mesh;
  body: CANNON.Body;
  color: string;
  sizeNorm: number; // 0 = tiny, 1 = mega
  baseScale: THREE.Vector3;
  jiggle: number;
  jigglePhase: number;
  lastSoundAt: number;
  age: number;
}

interface BumperEntity {
  id: number;
  kind: 'bumper' | 'jumppad';
  group: THREE.Group;
  ringMesh: THREE.Mesh;
  body: CANNON.Body;
  color: string;
  popAmount: number;
  pos: THREE.Vector3;
  radius: number;
}

interface StaticProp {
  mesh: THREE.Object3D;
  body: CANNON.Body;
}

interface ShockwaveFX {
  mesh: THREE.Mesh;
  age: number;
  maxAge: number;
  maxScale: number;
}

interface ParticleFX {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  age: number;
  maxAge: number;
}

interface PendingImpulse {
  body: CANNON.Body;
  impulse: CANNON.Vec3;
  isJump?: boolean;
}

export class ToyboxEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;

  private world: CANNON.World;
  private toyMat: CANNON.Material;
  private floorMat: CANNON.Material;
  private toyFloorContact: CANNON.ContactMaterial;
  private toyToyContact: CANNON.ContactMaterial;

  public sound = new SoundEngine();

  private toys: ToyEntity[] = [];
  private bodyToToy = new Map<number, ToyEntity>();
  private bumpers: BumperEntity[] = [];
  private bodyToBumper = new Map<number, BumperEntity>();
  private presetStatics: StaticProp[] = [];
  private wallStatics: StaticProp[] = [];

  private shockwaves: ShockwaveFX[] = [];
  private particles: ParticleFX[] = [];
  private pendingImpulses: PendingImpulse[] = [];

  private nextId = 1;
  private currentPreset: ScenePresetId = 'castle';

  private settings: EngineSettings = {
    tool: 'launch',
    toyKind: 'mix',
    gravity: -14,
    bounciness: 0.72,
    timeScale: 1,
    paused: false,
    wallsEnabled: true,
    fountainEnabled: false,
    soundEnabled: true,
    soundPatch: 'marimba',
  };

  // Interactive pointer state
  private raycaster = new THREE.Raycaster();
  private pointerNDC = new THREE.Vector2();
  private floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -2);
  private pointerDown = false;
  private pointerShift = false;
  private chargeStart = 0;
  private lastSpawnAt = 0;
  private grabbedToy: ToyEntity | null = null;
  private grabTarget = new THREE.Vector3();
  private vortexPoint = new THREE.Vector3();
  private vortexActive = false;

  // Interactive visual helpers
  private chargeReticle: THREE.Mesh;
  private vortexRing: THREE.Group;
  private tetherLine: THREE.Line;
  private grabMarker: THREE.Mesh;

  // Camera transition & shake
  private camLerpTarget: { pos: THREE.Vector3; look: THREE.Vector3 } | null = null;
  private shakeIntensity = 0;

  // Fountain timer
  private fountainTimer = 0;

  // Stats & loop
  private rafId = 0;
  private lastFrameTime = performance.now();
  private fpsAccum = 0;
  private fpsFrames = 0;
  private currentFps = 60;
  private lastNote: string | null = null;
  private noteSeq = 0;
  private combo = 0;
  private lastComboAt = 0;
  private lastStatsPush = 0;
  private onStats: (stats: EngineStats) => void;
  private onPresetSync?: (patch: Partial<EngineSettings>) => void;

  // Shared particle geometries
  private particleGeoBox = new THREE.BoxGeometry(0.22, 0.22, 0.22);
  private particleGeoSphere = new THREE.SphereGeometry(0.14, 8, 8);
  private shockwaveGeo = new THREE.RingGeometry(0.65, 1.0, 32);

  constructor(
    container: HTMLElement,
    onStats: (stats: EngineStats) => void,
    onPresetSync?: (patch: Partial<EngineSettings>) => void
  ) {
    this.container = container;
    this.onStats = onStats;
    this.onPresetSync = onPresetSync;

    // 1. Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    // 2. Scene & warm playful studio atmosphere
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#F5EFE3');
    this.scene.fog = new THREE.Fog('#F5EFE3', 42, 92);

    // 3. Camera & OrbitControls
    const aspect = container.clientWidth / Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(44, aspect, 0.2, 160);
    this.camera.position.set(16.5, 14.5, 18.5);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.target.set(0, 2.2, 0);
    this.controls.maxPolarAngle = Math.PI * 0.47;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 42;
    // Left-click is dedicated to playful tools; right-drag orbits, middle pans
    this.controls.mouseButtons = {
      LEFT: null as unknown as THREE.MOUSE,
      MIDDLE: THREE.MOUSE.PAN,
      RIGHT: THREE.MOUSE.ROTATE,
    };

    // 4. Lighting — sunlit toy-studio look
    const hemiLight = new THREE.HemisphereLight('#FFFDF8', '#E5D3B3', 1.15);
    this.scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF7E8', 1.65);
    keyLight.position.set(14, 26, 15);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 4;
    keyLight.shadow.camera.far = 65;
    const d = 16;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#A3D5FF', 0.65);
    rimLight.position.set(-16, 10, -14);
    this.scene.add(rimLight);

    // 5. Physics World
    this.world = new CANNON.World({
      gravity: new CANNON.Vec3(0, this.settings.gravity, 0),
    });
    this.world.broadphase = new CANNON.SAPBroadphase(this.world);
    (this.world.solver as CANNON.GSSolver).iterations = 10;

    this.toyMat = new CANNON.Material('toy');
    this.floorMat = new CANNON.Material('floor');

    this.toyFloorContact = new CANNON.ContactMaterial(this.toyMat, this.floorMat, {
      friction: 0.34,
      restitution: this.settings.bounciness,
    });
    this.toyToyContact = new CANNON.ContactMaterial(this.toyMat, this.toyMat, {
      friction: 0.32,
      restitution: this.settings.bounciness,
    });
    this.world.addContactMaterial(this.toyFloorContact);
    this.world.addContactMaterial(this.toyToyContact);

    // 6. Build Diorama Stage & Arena Rim
    this.buildStage();
    this.setWallsEnabled(true);

    // 7. Build Interactive Visual Helpers
    const reticleGeo = new THREE.RingGeometry(0.45, 0.72, 32);
    reticleGeo.rotateX(-Math.PI / 2);
    this.chargeReticle = new THREE.Mesh(
      reticleGeo,
      new THREE.MeshBasicMaterial({
        color: '#FF5E5B',
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      })
    );
    this.chargeReticle.visible = false;
    this.scene.add(this.chargeReticle);

    this.vortexRing = new THREE.Group();
    const outerV = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 3.1, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: '#9B5DE5',
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
      })
    );
    const innerV = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.3, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: '#FF66B3',
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
      })
    );
    this.vortexRing.add(outerV, innerV);
    this.vortexRing.visible = false;
    this.scene.add(this.vortexRing);

    const tetherGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(0, 1, 0),
    ]);
    this.tetherLine = new THREE.Line(
      tetherGeo,
      new THREE.LineBasicMaterial({ color: '#FF5E5B', linewidth: 3 })
    );
    this.tetherLine.visible = false;
    this.scene.add(this.tetherLine);

    this.grabMarker = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 16, 16),
      new THREE.MeshStandardMaterial({
        color: '#FF5E5B',
        emissive: '#FF5E5B',
        emissiveIntensity: 0.45,
        roughness: 0.2,
      })
    );
    this.grabMarker.visible = false;
    this.scene.add(this.grabMarker);

    // 8. Bind Events
    this.bindEvents();

    // 9. Load default Castle preset
    this.loadPreset('castle', false);

    // 10. Start loop
    this.lastFrameTime = performance.now();
    this.loop();
  }

  private buildStage() {
    // Soft shadow-catching studio floor underneath the floating toybox table
    const backdropFloor = new THREE.Mesh(
      new THREE.CircleGeometry(65, 48).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({
        color: '#EFE7D6',
        roughness: 0.95,
        metalness: 0,
      })
    );
    backdropFloor.position.y = -2.2;
    backdropFloor.receiveShadow = true;
    this.scene.add(backdropFloor);

    // Playful thick wooden toybox tabletop
    const tableGroup = new THREE.Group();

    const playmatTex = createPlaymatTexture();
    const topMat = new THREE.MeshStandardMaterial({
      map: playmatTex,
      roughness: 0.65,
      metalness: 0.02,
    });
    const woodMat = new THREE.MeshStandardMaterial({
      color: '#E7B98A',
      roughness: 0.55,
      metalness: 0.02,
    });
    const baseMat = new THREE.MeshStandardMaterial({
      color: '#D49A6A',
      roughness: 0.6,
    });

    const tableMesh = new THREE.Mesh(
      new THREE.BoxGeometry(STAGE_SIZE, 1.4, STAGE_SIZE),
      [woodMat, woodMat, topMat, baseMat, woodMat, woodMat]
    );
    tableMesh.position.y = -0.7;
    tableMesh.receiveShadow = true;
    tableMesh.castShadow = true;
    tableGroup.add(tableMesh);

    // Chunky colorful rubber corner feet under the table
    const footGeo = new THREE.CylinderGeometry(0.9, 1.05, 0.9, 20);
    const footColors = ['#FF5E5B', '#FFCA3A', '#00C49A', '#3A86FF'];
    const offsets = [
      [-STAGE_HALF + 1.8, -STAGE_HALF + 1.8],
      [STAGE_HALF - 1.8, -STAGE_HALF + 1.8],
      [STAGE_HALF - 1.8, STAGE_HALF - 1.8],
      [-STAGE_HALF + 1.8, STAGE_HALF - 1.8],
    ];
    offsets.forEach(([fx, fz], i) => {
      const foot = new THREE.Mesh(
        footGeo,
        new THREE.MeshStandardMaterial({ color: footColors[i], roughness: 0.35 })
      );
      foot.position.set(fx, -1.75, fz);
      foot.castShadow = true;
      foot.receiveShadow = true;
      tableGroup.add(foot);
    });

    this.scene.add(tableGroup);

    // Static Physics Floor
    const floorBody = new CANNON.Body({
      mass: 0,
      material: this.floorMat,
      shape: new CANNON.Box(new CANNON.Vec3(STAGE_HALF, 0.7, STAGE_HALF)),
      position: new CANNON.Vec3(0, -0.7, 0),
    });
    this.world.addBody(floorBody);
  }

  public setWallsEnabled(enabled: boolean) {
    this.settings.wallsEnabled = enabled;
    // Remove old walls
    for (const w of this.wallStatics) {
      this.scene.remove(w.mesh);
      this.world.removeBody(w.body);
    }
    this.wallStatics = [];

    if (!enabled) return;

    const wallHeight = 1.45;
    const wallThick = 0.65;
    const wallConfigs = [
      { x: 0, z: -STAGE_HALF + wallThick / 2, w: STAGE_SIZE, d: wallThick, color: '#FF5E5B' },
      { x: 0, z: STAGE_HALF - wallThick / 2, w: STAGE_SIZE, d: wallThick, color: '#3A86FF' },
      { x: -STAGE_HALF + wallThick / 2, z: 0, w: wallThick, d: STAGE_SIZE - wallThick * 2, color: '#FFCA3A' },
      { x: STAGE_HALF - wallThick / 2, z: 0, w: wallThick, d: STAGE_SIZE - wallThick * 2, color: '#00C49A' },
    ];

    for (const cfg of wallConfigs) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(cfg.w, wallHeight, cfg.d),
        new THREE.MeshStandardMaterial({
          color: cfg.color,
          roughness: 0.35,
          metalness: 0.05,
        })
      );
      mesh.position.set(cfg.x, wallHeight / 2, cfg.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);

      const body = new CANNON.Body({
        mass: 0,
        material: this.floorMat,
        shape: new CANNON.Box(new CANNON.Vec3(cfg.w / 2, wallHeight / 2 + 1.2, cfg.d / 2)),
        position: new CANNON.Vec3(cfg.x, wallHeight / 2 + 1.2, cfg.z),
      });
      this.world.addBody(body);
      this.wallStatics.push({ mesh, body });
    }
  }

  public updateSettings(patch: Partial<EngineSettings>) {
    this.settings = { ...this.settings, ...patch };
    if (patch.gravity !== undefined) {
      this.world.gravity.set(0, patch.gravity, 0);
    }
    if (patch.bounciness !== undefined) {
      this.toyFloorContact.restitution = patch.bounciness;
      this.toyToyContact.restitution = Math.min(0.98, patch.bounciness + 0.06);
    }
    if (patch.wallsEnabled !== undefined) {
      this.setWallsEnabled(patch.wallsEnabled);
    }
    if (patch.soundEnabled !== undefined) {
      this.sound.setEnabled(patch.soundEnabled);
    }
    if (patch.soundPatch !== undefined) {
      this.sound.setPatch(patch.soundPatch);
    }
    // Reset active grab/vortex if switching tool
    if (patch.tool !== undefined) {
      this.releaseGrab();
      this.vortexActive = false;
      this.vortexRing.visible = false;
      this.chargeReticle.visible = false;
      this.pointerDown = false;
    }
  }

  public setCameraPreset(preset: CameraPreset) {
    if (preset === 'iso') {
      this.camLerpTarget = {
        pos: new THREE.Vector3(16.5, 14.5, 18.5),
        look: new THREE.Vector3(0, 2.2, 0),
      };
    } else if (preset === 'low') {
      this.camLerpTarget = {
        pos: new THREE.Vector3(0.5, 5.8, 21.5),
        look: new THREE.Vector3(0, 2.5, -1),
      };
    } else {
      this.camLerpTarget = {
        pos: new THREE.Vector3(0.1, 28, 7.5),
        look: new THREE.Vector3(0, 0, 0),
      };
    }
  }

  public clearAll(keepStatics = false) {
    this.releaseGrab();
    for (const t of this.toys) {
      this.scene.remove(t.mesh);
      this.world.removeBody(t.body);
    }
    this.toys = [];
    this.bodyToToy.clear();

    for (const b of this.bumpers) {
      this.scene.remove(b.group);
      this.world.removeBody(b.body);
    }
    this.bumpers = [];
    this.bodyToBumper.clear();

    if (!keepStatics) {
      for (const s of this.presetStatics) {
        this.scene.remove(s.mesh);
        this.world.removeBody(s.body);
      }
      this.presetStatics = [];
    }
  }

  private resolveToyKind(kind: ToyKind): Exclude<ToyKind, 'mix'> {
    if (kind !== 'mix') return kind;
    const pool: Array<Exclude<ToyKind, 'mix'>> = ['ball', 'block', 'capsule', 'gem', 'ball', 'block'];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  public spawnToy(
    kindInput: ToyKind | 'domino' | 'pin',
    pos: THREE.Vector3,
    opts?: {
      color?: string;
      vel?: THREE.Vector3;
      rot?: THREE.Euler;
      scale?: number;
      size?: THREE.Vector3;
      mass?: number;
    }
  ): ToyEntity {
    // Recycle oldest toy cleanly if we exceed cap
    if (this.toys.length >= MAX_DYNAMIC_TOYS) {
      const oldest = this.toys.shift();
      if (oldest) {
        this.scene.remove(oldest.mesh);
        this.world.removeBody(oldest.body);
        this.bodyToToy.delete(oldest.body.id);
      }
    }

    const kind =
      kindInput === 'domino' || kindInput === 'pin'
        ? kindInput
        : this.resolveToyKind(kindInput);
    const color = opts?.color ?? pickToyColor();
    const s = opts?.scale ?? 1;

    let mesh: THREE.Mesh;
    let shape: CANNON.Shape;
    let mass = opts?.mass ?? 1.5;
    let sizeNorm = 0.45;
    const baseScale = new THREE.Vector3(1, 1, 1);

    if (kind === 'ball') {
      const r = 0.68 * s;
      const geo = new THREE.SphereGeometry(r, 24, 24);
      const mat = new THREE.MeshStandardMaterial({
        map: createStripedBallTexture(color),
        roughness: 0.18,
        metalness: 0.08,
      });
      mesh = new THREE.Mesh(geo, mat);
      shape = new CANNON.Sphere(r);
      mass = opts?.mass ?? 1.4 * s * s;
      sizeNorm = Math.min(1, r / 1.5);
    } else if (kind === 'mega') {
      const r = 1.45 * s;
      const geo = new THREE.SphereGeometry(r, 32, 32);
      const mat = new THREE.MeshStandardMaterial({
        map: createStripedBallTexture(color),
        roughness: 0.14,
        metalness: 0.16,
      });
      mesh = new THREE.Mesh(geo, mat);
      shape = new CANNON.Sphere(r);
      mass = opts?.mass ?? 9.5;
      sizeNorm = 0.96;
    } else if (kind === 'block') {
      const sz = opts?.size ?? new THREE.Vector3(1.25 * s, 1.25 * s, 1.25 * s);
      const geo = new THREE.BoxGeometry(sz.x, sz.y, sz.z);
      const mat = new THREE.MeshStandardMaterial({
        map: createBlockTexture(color),
        roughness: 0.36,
        metalness: 0.04,
      });
      mesh = new THREE.Mesh(geo, mat);
      shape = new CANNON.Box(new CANNON.Vec3(sz.x / 2, sz.y / 2, sz.z / 2));
      mass = opts?.mass ?? Math.max(0.8, sz.x * sz.y * sz.z * 0.95);
      sizeNorm = Math.min(1, (sz.x + sz.y + sz.z) / 5.5);
    } else if (kind === 'capsule') {
      const r = 0.48 * s;
      const len = 0.95 * s;
      const geo = new THREE.CapsuleGeometry(r, len, 10, 18);
      const mat = new THREE.MeshStandardMaterial({
        color,
        roughness: 0.22,
        metalness: 0.06,
      });
      mesh = new THREE.Mesh(geo, mat);
      shape = new CANNON.Cylinder(r, r, len + r * 2, 12);
      mass = opts?.mass ?? 1.5 * s;
      sizeNorm = 0.42;
    } else if (kind === 'gem') {
      const r = 0.78 * s;
      const geo = new THREE.OctahedronGeometry(r, 0);
      const mat = new THREE.MeshStandardMaterial({
        color,
        roughness: 0.12,
        metalness: 0.25,
        flatShading: true,
      });
      mesh = new THREE.Mesh(geo, mat);
      shape = new CANNON.Sphere(r * 0.85);
      mass = opts?.mass ?? 1.3 * s;
      sizeNorm = 0.28; // higher sparkly pitch!
    } else if (kind === 'domino') {
      const sz = opts?.size ?? new THREE.Vector3(0.32, 2.05, 1.05);
      const geo = new THREE.BoxGeometry(sz.x, sz.y, sz.z);
      const mat = new THREE.MeshStandardMaterial({
        color,
        roughness: 0.3,
        metalness: 0.04,
      });
      mesh = new THREE.Mesh(geo, mat);
      shape = new CANNON.Box(new CANNON.Vec3(sz.x / 2, sz.y / 2, sz.z / 2));
      mass = opts?.mass ?? 1.2;
      sizeNorm = 0.25;
    } else {
      // bowling pin
      const points = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.36, 0.0),
        new THREE.Vector2(0.46, 0.55),
        new THREE.Vector2(0.42, 1.05),
        new THREE.Vector2(0.22, 1.48),
        new THREE.Vector2(0.26, 1.88),
        new THREE.Vector2(0.18, 2.15),
        new THREE.Vector2(0.0, 2.2),
      ];
      const geo = new THREE.LatheGeometry(points, 18);
      geo.translate(0, -1.1, 0);
      const mat = new THREE.MeshStandardMaterial({
        map: createBowlingPinTexture(),
        roughness: 0.18,
        metalness: 0.06,
      });
      mesh = new THREE.Mesh(geo, mat);
      shape = new CANNON.Cylinder(0.28, 0.42, 2.2, 12);
      mass = opts?.mass ?? 1.1;
      sizeNorm = 0.35;
    }

    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.position.copy(pos);
    if (opts?.rot) {
      mesh.rotation.copy(opts.rot);
    }
    this.scene.add(mesh);

    const body = new CANNON.Body({
      mass,
      material: this.toyMat,
      shape,
      position: new CANNON.Vec3(pos.x, pos.y, pos.z),
      linearDamping: 0.06,
      angularDamping: 0.08,
    });
    if (opts?.rot) {
      const q = new THREE.Quaternion().setFromEuler(opts.rot);
      body.quaternion.set(q.x, q.y, q.z, q.w);
    }
    if (opts?.vel) {
      body.velocity.set(opts.vel.x, opts.vel.y, opts.vel.z);
    }

    const entity: ToyEntity = {
      id: this.nextId++,
      kind,
      mesh,
      body,
      color,
      sizeNorm,
      baseScale,
      jiggle: 0.16,
      jigglePhase: 0,
      lastSoundAt: 0,
      age: 0,
    };

    body.addEventListener('collide', (ev: { body: CANNON.Body; contact: CANNON.ContactEquation }) => {
      this.handleToyCollision(entity, ev.body, ev.contact);
    });

    this.world.addBody(body);
    this.toys.push(entity);
    this.bodyToToy.set(body.id, entity);
    return entity;
  }

  public spawnBumper(pos: THREE.Vector3, kind: 'bumper' | 'jumppad' = 'bumper', radius = 1.05): BumperEntity {
    const group = new THREE.Group();
    const color = kind === 'bumper' ? '#FF5E5B' : '#00C49A';
    let ringMesh: THREE.Mesh;
    let body: CANNON.Body;

    if (kind === 'bumper') {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.72, radius * 0.88, 0.9, 24),
        new THREE.MeshStandardMaterial({ color: '#FFFDF7', roughness: 0.25 })
      );
      base.position.y = 0.45;
      base.castShadow = true;
      base.receiveShadow = true;

      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius * 0.96, 0.42, 24),
        [
          new THREE.MeshStandardMaterial({ color: '#FFCA3A', roughness: 0.2 }),
          new THREE.MeshStandardMaterial({ map: createBumperCapTexture(), roughness: 0.22 }),
          new THREE.MeshStandardMaterial({ color: '#FFCA3A', roughness: 0.2 }),
        ]
      );
      cap.position.y = 1.05;
      cap.castShadow = true;

      ringMesh = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 0.98, 0.16, 12, 28).rotateX(Math.PI / 2),
        new THREE.MeshStandardMaterial({
          color: '#FF5E5B',
          emissive: '#FF5E5B',
          emissiveIntensity: 0.35,
          roughness: 0.2,
        })
      );
      ringMesh.position.y = 0.78;
      group.add(base, cap, ringMesh);

      body = new CANNON.Body({
        mass: 0,
        material: this.floorMat,
        shape: new CANNON.Cylinder(radius, radius, 1.35, 16),
        position: new CANNON.Vec3(pos.x, pos.y + 0.68, pos.z),
      });
    } else {
      // Spring Jump Pad
      const padBase = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 1.15, radius * 1.25, 0.26, 24),
        new THREE.MeshStandardMaterial({ color: '#242933', roughness: 0.45 })
      );
      padBase.position.y = 0.13;
      padBase.receiveShadow = true;

      ringMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.96, radius * 0.96, 0.18, 24),
        new THREE.MeshStandardMaterial({
          color: '#00C49A',
          emissive: '#00C49A',
          emissiveIntensity: 0.4,
          roughness: 0.22,
        })
      );
      ringMesh.position.y = 0.34;
      ringMesh.castShadow = true;

      const dot = new THREE.Mesh(
        new THREE.RingGeometry(radius * 0.35, radius * 0.62, 24).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: '#FFFDF7', side: THREE.DoubleSide })
      );
      dot.position.y = 0.44;
      group.add(padBase, ringMesh, dot);

      body = new CANNON.Body({
        mass: 0,
        material: this.floorMat,
        shape: new CANNON.Cylinder(radius * 1.1, radius * 1.1, 0.45, 16),
        position: new CANNON.Vec3(pos.x, pos.y + 0.22, pos.z),
      });
    }

    group.position.copy(pos);
    this.scene.add(group);
    this.world.addBody(body);

    const entity: BumperEntity = {
      id: this.nextId++,
      kind,
      group,
      ringMesh,
      body,
      color,
      popAmount: 0.7,
      pos: pos.clone(),
      radius,
    };
    this.bumpers.push(entity);
    this.bodyToBumper.set(body.id, entity);
    return entity;
  }

  private handleToyCollision(toy: ToyEntity, otherBody: CANNON.Body, contact: CANNON.ContactEquation) {
    const impact = Math.abs(contact.getImpactVelocityAlongNormal());
    const now = performance.now();

    // Check bumper / jump pad collision
    const bumper = this.bodyToBumper.get(otherBody.id);
    if (bumper) {
      if (now - toy.lastSoundAt > 75) {
        toy.lastSoundAt = now;
        bumper.popAmount = 1.0;
        const note = this.sound.playBumperBoing();
        this.recordNote(note, true);

        if (bumper.kind === 'bumper') {
          const dx = toy.body.position.x - bumper.body.position.x;
          const dz = toy.body.position.z - bumper.body.position.z;
          const len = Math.hypot(dx, dz) || 1;
          const boost = Math.max(12, Math.min(18, 12 + impact * 0.4));
          this.pendingImpulses.push({
            body: toy.body,
            impulse: new CANNON.Vec3((dx / len) * boost, 4.5, (dz / len) * boost),
          });
          this.spawnShockwave(new THREE.Vector3(bumper.pos.x, bumper.pos.y + 0.85, bumper.pos.z), '#FFCA3A', 3.4);
          this.spawnParticles(new THREE.Vector3(toy.body.position.x, toy.body.position.y, toy.body.position.z), '#FFCA3A', 8);
        } else {
          // Jump pad launches skyward!
          this.pendingImpulses.push({
            body: toy.body,
            impulse: new CANNON.Vec3((Math.random() - 0.5) * 3, 16.5, (Math.random() - 0.5) * 3),
            isJump: true,
          });
          this.spawnShockwave(new THREE.Vector3(bumper.pos.x, bumper.pos.y + 0.48, bumper.pos.z), '#00C49A', 3.6);
          this.spawnParticles(new THREE.Vector3(bumper.pos.x, bumper.pos.y + 0.6, bumper.pos.z), '#00C49A', 10);
        }
        toy.jiggle = 0.4;
      }
      return;
    }

    // Normal musical collision
    if (impact > 1.35 && now - toy.lastSoundAt > 55) {
      toy.lastSoundAt = now;
      const pitchOff = toy.kind === 'domino' ? 2 : toy.kind === 'gem' ? 3 : 0;
      const note = this.sound.playImpact(impact, toy.sizeNorm, pitchOff);
      if (note) {
        this.recordNote(note, impact > 6);
      }

      if (impact > 3.2) {
        toy.jiggle = Math.min(0.42, impact * 0.028);
      }
      if (impact > 7.5) {
        const p = new THREE.Vector3(toy.body.position.x, Math.max(0.12, toy.body.position.y - 0.3), toy.body.position.z);
        this.spawnShockwave(p, toy.color, Math.min(3.5, 1.4 + impact * 0.14));
        this.spawnParticles(p, toy.color, Math.min(10, Math.floor(impact * 0.7)));
        if (impact > 13) {
          this.shakeIntensity = Math.min(0.45, this.shakeIntensity + 0.16);
        }
      }
    }
  }

  private recordNote(note: string, countCombo: boolean) {
    this.lastNote = note;
    this.noteSeq++;
    const now = performance.now();
    if (countCombo) {
      if (now - this.lastComboAt < 1400) {
        this.combo++;
      } else {
        this.combo = 1;
      }
      this.lastComboAt = now;
    }
  }

  private spawnShockwave(pos: THREE.Vector3, color: string, maxScale = 2.6) {
    if (this.shockwaves.length > 26) return;
    const mesh = new THREE.Mesh(
      this.shockwaveGeo,
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.copy(pos);
    mesh.position.y = Math.max(0.06, mesh.position.y);
    mesh.scale.setScalar(0.3);
    this.scene.add(mesh);
    this.shockwaves.push({ mesh, age: 0, maxAge: 0.42, maxScale });
  }

  private spawnParticles(pos: THREE.Vector3, color: string, count = 8) {
    const budget = Math.max(0, 90 - this.particles.length);
    const n = Math.min(count, budget);
    for (let i = 0; i < n; i++) {
      const geo = i % 2 === 0 ? this.particleGeoBox : this.particleGeoSphere;
      const c = i % 3 === 0 ? '#FFFDF7' : i % 3 === 1 ? color : pickToyColor();
      const mesh = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({ color: c, roughness: 0.25 })
      );
      mesh.position.copy(pos);
      this.scene.add(mesh);
      const angle = Math.random() * Math.PI * 2;
      const spd = 3.5 + Math.random() * 6.5;
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(
          Math.cos(angle) * spd,
          4 + Math.random() * 6,
          Math.sin(angle) * spd
        ),
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14
        ),
        age: 0,
        maxAge: 0.55 + Math.random() * 0.35,
      });
    }
  }

  // ==================== PLAYFUL ONE-CLICK ACTIONS ====================

  public triggerToyRain(count = 16) {
    this.sound.playPresetChime();
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 14;
      const z = (Math.random() - 0.5) * 14;
      const y = 9 + Math.random() * 10;
      const kind = this.settings.toyKind === 'mega' ? 'mix' : this.settings.toyKind;
      this.spawnToy(kind, new THREE.Vector3(x, y, z), {
        vel: new THREE.Vector3((Math.random() - 0.5) * 4, -2 - Math.random() * 4, (Math.random() - 0.5) * 4),
      });
    }
  }

  public triggerQuake() {
    this.sound.playBlast();
    this.shakeIntensity = 0.55;
    this.spawnShockwave(new THREE.Vector3(0, 0.1, 0), '#FF5E5B', 11);
    for (const toy of this.toys) {
      toy.body.velocity.y += 8.5 + Math.random() * 5.5;
      toy.body.velocity.x += (Math.random() - 0.5) * 8;
      toy.body.velocity.z += (Math.random() - 0.5) * 8;
      toy.body.angularVelocity.set(
        (Math.random() - 0.5) * 9,
        (Math.random() - 0.5) * 9,
        (Math.random() - 0.5) * 9
      );
      toy.jiggle = 0.32;
    }
  }

  public triggerRadialBlast(center: THREE.Vector3, power = 18) {
    this.sound.playBlast();
    this.shakeIntensity = Math.min(0.45, this.shakeIntensity + 0.25);
    this.spawnShockwave(center, '#FF66B3', 7.5);
    this.spawnParticles(center, '#FFCA3A', 18);

    for (const toy of this.toys) {
      const dx = toy.body.position.x - center.x;
      const dy = toy.body.position.y - center.y;
      const dz = toy.body.position.z - center.z;
      const dist = Math.hypot(dx, dy, dz) || 0.2;
      if (dist < 11) {
        const falloff = 1 - dist / 11;
        const mag = power * falloff;
        toy.body.velocity.x += (dx / dist) * mag;
        toy.body.velocity.y += Math.max(0.35, dy / dist + 0.55) * mag;
        toy.body.velocity.z += (dz / dist) * mag;
        toy.jiggle = 0.35;
      }
    }
  }

  // ==================== CURATED SCENE PRESETS ====================

  public loadPreset(preset: ScenePresetId, playSound = true) {
    this.currentPreset = preset;
    this.clearAll();
    this.combo = 0;

    if (playSound) {
      this.sound.playPresetChime();
    }

    // Restore sensible defaults for non-zeroG presets
    if (preset === 'zerog') {
      this.updateSettings({ gravity: 0, fountainEnabled: false, wallsEnabled: true });
      this.onPresetSync?.({ gravity: 0, fountainEnabled: false, wallsEnabled: true });
    } else if (preset === 'plinko') {
      this.updateSettings({ gravity: -14, fountainEnabled: true, wallsEnabled: true });
      this.onPresetSync?.({ gravity: -14, fountainEnabled: true, wallsEnabled: true });
    } else {
      const nextGrav = this.settings.gravity === 0 ? -14 : this.settings.gravity;
      this.updateSettings({ gravity: nextGrav, fountainEnabled: false, wallsEnabled: true });
      this.onPresetSync?.({ gravity: nextGrav, fountainEnabled: false, wallsEnabled: true });
    }

    if (preset === 'castle') {
      this.buildCastlePreset();
      this.setCameraPreset('iso');
    } else if (preset === 'dominoes') {
      this.buildDominoesPreset();
      this.setCameraPreset('iso');
    } else if (preset === 'plinko') {
      this.buildPlinkoPreset();
      this.camLerpTarget = {
        pos: new THREE.Vector3(0, 14.5, 20.5),
        look: new THREE.Vector3(0, 3.2, -1),
      };
    } else if (preset === 'bowling') {
      this.buildBowlingPreset();
      this.camLerpTarget = {
        pos: new THREE.Vector3(0.2, 6.2, 18.8),
        look: new THREE.Vector3(0, 1.4, -3.5),
      };
    } else if (preset === 'zerog') {
      this.buildZeroGPreset();
      this.setCameraPreset('iso');
    }
  }

  private buildCastlePreset() {
    // Ground floor pillars + bridge beams + vibrant stacked tower
    const pillarSize = new THREE.Vector3(1.2, 2.6, 1.2);
    const beamSize = new THREE.Vector3(4.6, 0.72, 1.4);

    // Front & back arches
    const xs = [-3.2, 0, 3.2];
    const zs = [-2.2, 2.2];
    let c = 0;
    for (const z of zs) {
      for (const x of xs) {
        this.spawnToy('block', new THREE.Vector3(x, 1.32, z), {
          size: pillarSize,
          color: pickToyColor(c++),
          mass: 2.2,
        });
      }
      // Two lintel beams on top
      this.spawnToy('block', new THREE.Vector3(-1.6, 2.98, z), {
        size: new THREE.Vector3(4.2, 0.68, 1.35),
        color: '#FFCA3A',
        mass: 2.4,
      });
      this.spawnToy('block', new THREE.Vector3(1.6, 2.98, z), {
        size: new THREE.Vector3(4.2, 0.68, 1.35),
        color: '#FFCA3A',
        mass: 2.4,
      });
    }

    // Second story central tower
    const towerXs = [-1.5, 1.5];
    for (const x of towerXs) {
      this.spawnToy('block', new THREE.Vector3(x, 4.55, 0), {
        size: new THREE.Vector3(1.3, 2.4, 2.8),
        color: pickToyColor(c++),
        mass: 2.1,
      });
    }
    this.spawnToy('block', new THREE.Vector3(0, 6.12, 0), {
      size: beamSize,
      color: '#FF5E5B',
      mass: 2.3,
    });

    // Third story crown blocks & sparkling gems
    this.spawnToy('block', new THREE.Vector3(-1.1, 7.12, 0), {
      size: new THREE.Vector3(1.2, 1.2, 1.2),
      color: '#3A86FF',
      mass: 1.5,
    });
    this.spawnToy('block', new THREE.Vector3(1.1, 7.12, 0), {
      size: new THREE.Vector3(1.2, 1.2, 1.2),
      color: '#00C49A',
      mass: 1.5,
    });
    this.spawnToy('gem', new THREE.Vector3(0, 7.25, 0), { color: '#9B5DE5', scale: 1.25 });
    this.spawnToy('ball', new THREE.Vector3(-3.2, 4.1, 2.2), { color: '#FF66B3', scale: 1.05 });
    this.spawnToy('ball', new THREE.Vector3(3.2, 4.1, 2.2), { color: '#00C49A', scale: 1.05 });

    // Decorative playful toys in courtyard
    this.spawnToy('capsule', new THREE.Vector3(-5.8, 1.1, 4.6), { color: '#FF8C42' });
    this.spawnToy('gem', new THREE.Vector3(5.6, 1.0, 4.5), { color: '#3A86FF' });

    // Flanking glowing pinball bumpers + center front jump pad!
    this.spawnBumper(new THREE.Vector3(-6.4, 0, -1.2), 'bumper', 1.15);
    this.spawnBumper(new THREE.Vector3(6.4, 0, -1.2), 'bumper', 1.15);
    this.spawnBumper(new THREE.Vector3(0, 0, 6.4), 'jumppad', 1.25);
  }

  private buildDominoesPreset() {
    // Sweeping rainbow S-curve of 32 dominoes leading to a mini prize tower!
    const count = 32;
    const points: THREE.Vector3[] = [];
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1); // 0 -> 1
      const x = -7.5 + t * 14.5;
      const z = Math.sin(t * Math.PI * 2.15) * 5.2;
      points.push(new THREE.Vector3(x, 1.04, z));
    }

    for (let i = 0; i < count; i++) {
      const p = points[i];
      const next = points[Math.min(count - 1, i + 1)];
      const prev = points[Math.max(0, i - 1)];
      const dir = new THREE.Vector3().subVectors(next, prev);
      const yaw = Math.atan2(dir.x, dir.z) - Math.PI / 2;

      this.spawnToy('domino', p, {
        color: pickToyColor(i),
        rot: new THREE.Euler(0, yaw, 0),
        mass: 1.15,
      });
    }

    // Starter coral ball perched with a tiny nudge-ready gap before Domino #1
    const first = points[0];
    this.spawnToy('ball', new THREE.Vector3(first.x - 1.5, 0.72, first.z - 0.9), {
      color: '#FF5E5B',
      scale: 1.05,
      mass: 2.2,
    });

    // Finale pyramid + bumper at the end of the chain!
    const last = points[count - 1];
    const fx = last.x + 1.4;
    const fz = last.z;
    this.spawnToy('block', new THREE.Vector3(fx, 0.65, fz - 0.75), {
      size: new THREE.Vector3(1.1, 1.25, 1.1),
      color: '#FFCA3A',
    });
    this.spawnToy('block', new THREE.Vector3(fx, 0.65, fz + 0.75), {
      size: new THREE.Vector3(1.1, 1.25, 1.1),
      color: '#00C49A',
    });
    this.spawnToy('gem', new THREE.Vector3(fx, 2.05, fz), { color: '#9B5DE5', scale: 1.3 });
    this.spawnBumper(new THREE.Vector3(0, 0, -6.8), 'bumper', 1.1);
    this.spawnBumper(new THREE.Vector3(0, 0, 6.8), 'bumper', 1.1);
  }

  private buildPlinkoPreset() {
    // Angled wooden Plinko board with glowing musical pegs!
    const boardW = 13.5;
    const boardL = 13.5;
    const tilt = 0.48; // ~27.5 deg
    const center = new THREE.Vector3(0, 4.1, -1.6);

    const boardMesh = new THREE.Mesh(
      new THREE.BoxGeometry(boardW, 0.45, boardL),
      new THREE.MeshStandardMaterial({ color: '#FFF4DF', roughness: 0.55 })
    );
    boardMesh.position.copy(center);
    boardMesh.rotation.x = tilt;
    boardMesh.receiveShadow = true;
    boardMesh.castShadow = true;
    this.scene.add(boardMesh);

    const boardBody = new CANNON.Body({
      mass: 0,
      material: this.floorMat,
      shape: new CANNON.Box(new CANNON.Vec3(boardW / 2, 0.225, boardL / 2)),
      position: new CANNON.Vec3(center.x, center.y, center.z),
    });
    boardBody.quaternion.setFromEuler(tilt, 0, 0);
    this.world.addBody(boardBody);
    this.presetStatics.push({ mesh: boardMesh, body: boardBody });

    // Side guard rails on the Plinko board
    [-boardW / 2 - 0.25, boardW / 2 + 0.25].forEach((rx) => {
      const railMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 1.6, boardL),
        new THREE.MeshStandardMaterial({ color: '#FF8C42', roughness: 0.35 })
      );
      railMesh.position.set(rx, center.y + 0.6, center.z);
      railMesh.rotation.x = tilt;
      railMesh.castShadow = true;
      this.scene.add(railMesh);

      const railBody = new CANNON.Body({
        mass: 0,
        material: this.floorMat,
        shape: new CANNON.Box(new CANNON.Vec3(0.25, 0.8, boardL / 2)),
        position: new CANNON.Vec3(rx, center.y + 0.6, center.z),
      });
      railBody.quaternion.setFromEuler(tilt, 0, 0);
      this.world.addBody(railBody);
      this.presetStatics.push({ mesh: railMesh, body: railBody });
    });

    // Staggered rows of glowing musical bumpers mounted along the ramp
    const rows = [
      { zLocal: -4.2, xs: [-3.8, -1.3, 1.3, 3.8] },
      { zLocal: -1.4, xs: [-5.0, -2.5, 0, 2.5, 5.0] },
      { zLocal: 1.4, xs: [-3.8, -1.3, 1.3, 3.8] },
      { zLocal: 4.1, xs: [-2.6, 0, 2.6] },
    ];
    for (const row of rows) {
      for (const x of row.xs) {
        const wy = center.y - Math.sin(tilt) * row.zLocal + 0.15;
        const wz = center.z + Math.cos(tilt) * row.zLocal;
        this.spawnBumper(new THREE.Vector3(x, wy, wz), 'bumper', 0.62);
      }
    }

    // Two catch trampolines at the bottom of the chute!
    this.spawnBumper(new THREE.Vector3(-3.2, 0, 7.2), 'jumppad', 1.25);
    this.spawnBumper(new THREE.Vector3(3.2, 0, 7.2), 'jumppad', 1.25);

    // Drop initial burst of 4 marbles right away
    for (let i = 0; i < 4; i++) {
      this.spawnToy('ball', new THREE.Vector3((i - 1.5) * 1.9, 9.2 + i * 0.7, -6.2), {
        scale: 0.78,
        color: pickToyColor(i),
      });
    }
  }

  private buildBowlingPreset() {
    // Classic 10-pin triangle!
    const startZ = -4.2;
    const rowSpacing = 1.45;
    const colSpacing = 1.35;
    for (let row = 0; row < 4; row++) {
      const pinsInRow = row + 1;
      for (let col = 0; col < pinsInRow; col++) {
        const x = (col - (pinsInRow - 1) / 2) * colSpacing;
        const z = startZ - row * rowSpacing;
        this.spawnToy('pin', new THREE.Vector3(x, 1.12, z));
      }
    }

    // Glossy heavy purple bowling ball waiting at the front!
    this.spawnToy('mega', new THREE.Vector3(0, 1.22, 7.2), {
      color: '#9B5DE5',
      scale: 0.85,
      mass: 11,
    });

    // Side pinball bumpers for wild trick-shot ricochets
    this.spawnBumper(new THREE.Vector3(-6.8, 0, 1.2), 'bumper', 1.15);
    this.spawnBumper(new THREE.Vector3(6.8, 0, 1.2), 'bumper', 1.15);
  }

  private buildZeroGPreset() {
    // Floating colorful galaxy of shapes + bumper orbs in Zero-G!
    for (let i = 0; i < 28; i++) {
      const angle = (i / 28) * Math.PI * 4;
      const r = 2 + (i % 7) * 1.1;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      const y = 2.5 + (i % 5) * 1.4;
      const toy = this.spawnToy('mix', new THREE.Vector3(x, y, z), {
        color: pickToyColor(i),
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 1.8,
          (Math.random() - 0.5) * 1.2,
          (Math.random() - 0.5) * 1.8
        ),
      });
      toy.body.angularVelocity.set(
        (Math.random() - 0.5) * 2,
        (Math.random() - 0.5) * 2,
        (Math.random() - 0.5) * 2
      );
    }
    this.spawnBumper(new THREE.Vector3(0, 3.8, 0), 'bumper', 1.2);
    this.spawnBumper(new THREE.Vector3(-5.2, 2.2, 3.2), 'bumper', 0.95);
    this.spawnBumper(new THREE.Vector3(5.2, 2.2, -3.2), 'bumper', 0.95);
  }

  // ==================== POINTER & TOOL INTERACTIONS ====================

  private bindEvents() {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('resize', this.onResize);
  }

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private updatePointerNDC(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private raycastFloor(): THREE.Vector3 | null {
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const out = new THREE.Vector3();
    const hit = this.raycaster.ray.intersectPlane(this.floorPlane, out);
    if (!hit) return null;
    out.x = Math.max(-STAGE_HALF + 1, Math.min(STAGE_HALF - 1, out.x));
    out.z = Math.max(-STAGE_HALF + 1, Math.min(STAGE_HALF - 1, out.z));
    return out;
  }

  private raycastToy(): { toy: ToyEntity; point: THREE.Vector3 } | null {
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const meshes = this.toys.map((t) => t.mesh);
    const hits = this.raycaster.intersectObjects(meshes, false);
    if (!hits.length) return null;
    const hitMesh = hits[0].object;
    const toy = this.toys.find((t) => t.mesh === hitMesh);
    return toy ? { toy, point: hits[0].point } : null;
  }

  private onPointerDown = (e: PointerEvent) => {
    // Only handle left-click for tools (right-click orbits camera!)
    if (e.button !== 0) return;

    this.sound.unlock();
    this.camLerpTarget = null;
    this.updatePointerNDC(e);
    this.pointerDown = true;
    this.pointerShift = e.shiftKey;

    const tool: ToolId = this.settings.tool;

    if (tool === 'launch') {
      this.chargeStart = performance.now();
      const target = this.getAimPoint();
      if (target) {
        this.chargeReticle.position.set(target.x, Math.max(0.08, target.y), target.z);
        this.chargeReticle.visible = true;
      }
    } else if (tool === 'grab') {
      const hit = this.raycastToy();
      if (hit) {
        this.grabbedToy = hit.toy;
        this.dragPlane.setFromNormalAndCoplanarPoint(
          new THREE.Vector3(0, 1, 0),
          new THREE.Vector3(0, Math.max(1.8, hit.point.y), 0)
        );
        this.grabTarget.copy(hit.point);
        this.grabTarget.y = Math.max(1.8, this.grabTarget.y);
        this.tetherLine.visible = true;
        this.grabMarker.visible = true;
        this.sound.playUiClick(1.25);
      }
    } else if (tool === 'spawn') {
      this.spawnAtPointer();
      this.lastSpawnAt = performance.now();
    } else if (tool === 'vortex') {
      const pt = this.raycastFloor();
      if (pt) {
        if (e.shiftKey) {
          this.triggerRadialBlast(pt, 22);
          this.pointerDown = false;
        } else {
          this.vortexPoint.copy(pt);
          this.vortexActive = true;
          this.vortexRing.position.set(pt.x, 0.12, pt.z);
          this.vortexRing.visible = true;
          this.sound.playUiClick(0.9);
        }
      }
    } else if (tool === 'bumper') {
      const pt = this.raycastFloor();
      if (pt) {
        const kind = e.shiftKey ? 'jumppad' : 'bumper';
        this.spawnBumper(pt, kind, kind === 'bumper' ? 1.05 : 1.2);
        this.sound.playBumperBoing();
        this.spawnShockwave(pt, kind === 'bumper' ? '#FFCA3A' : '#00C49A', 3.0);
      }
    } else if (tool === 'pop') {
      const hit = this.raycastToy();
      if (hit) {
        this.popToy(hit.toy);
      } else {
        const pt = this.raycastFloor();
        if (pt) {
          this.sound.playPop();
          this.spawnShockwave(pt, '#FF66B3', 3.0);
          this.spawnParticles(new THREE.Vector3(pt.x, 0.6, pt.z), '#FF66B3', 14);
        }
      }
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    this.updatePointerNDC(e);
    if (!this.pointerDown) return;

    const tool = this.settings.tool;

    if (tool === 'launch') {
      const target = this.getAimPoint();
      if (target) {
        this.chargeReticle.position.set(target.x, Math.max(0.08, target.y), target.z);
      }
    } else if (tool === 'grab' && this.grabbedToy) {
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);
      const out = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(this.dragPlane, out)) {
        out.x = Math.max(-STAGE_HALF + 0.5, Math.min(STAGE_HALF - 0.5, out.x));
        out.z = Math.max(-STAGE_HALF + 0.5, Math.min(STAGE_HALF - 0.5, out.z));
        this.grabTarget.copy(out);
      }
    } else if (tool === 'spawn') {
      const now = performance.now();
      if (now - this.lastSpawnAt > 110) {
        this.spawnAtPointer();
        this.lastSpawnAt = now;
      }
    } else if (tool === 'vortex' && this.vortexActive) {
      const pt = this.raycastFloor();
      if (pt) {
        this.vortexPoint.copy(pt);
        this.vortexRing.position.set(pt.x, 0.12, pt.z);
      }
    }
  };

  private onPointerUp = () => {
    if (!this.pointerDown) return;
    this.pointerDown = false;

    if (this.settings.tool === 'launch') {
      const charge = this.getChargeLevel();
      this.chargeReticle.visible = false;
      this.fireCannon(charge);
    } else if (this.settings.tool === 'grab') {
      if (this.grabbedToy) {
        this.sound.playLaunch(0.2);
      }
      this.releaseGrab();
    } else if (this.settings.tool === 'vortex' && this.vortexActive) {
      this.vortexActive = false;
      this.vortexRing.visible = false;
      // Release pop!
      this.triggerRadialBlast(this.vortexPoint, 12);
    }
  };

  private getChargeLevel(): number {
    if (!this.pointerDown || this.settings.tool !== 'launch') return 0;
    return Math.min(1, (performance.now() - this.chargeStart) / 850);
  }

  private getAimPoint(): THREE.Vector3 | null {
    const toyHit = this.raycastToy();
    if (toyHit) return toyHit.point;
    return this.raycastFloor();
  }

  private fireCannon(charge: number) {
    const target = this.getAimPoint() ?? new THREE.Vector3(0, 1.5, 0);
    // Spawn slightly in front of camera
    const dir = new THREE.Vector3().subVectors(target, this.camera.position).normalize();
    const spawnPos = this.camera.position.clone().addScaledVector(dir, 3.2);
    const speed = 24 + charge * 26;
    const isMega = charge > 0.65 || this.settings.toyKind === 'mega';
    const kind: ToyKind = isMega ? 'mega' : this.settings.toyKind === 'mix' ? 'ball' : this.settings.toyKind;

    const toy = this.spawnToy(kind, spawnPos, {
      vel: dir.clone().multiplyScalar(speed).add(new THREE.Vector3(0, 2.2, 0)),
      scale: isMega ? 1.05 : 1 + charge * 0.35,
    });
    toy.body.angularVelocity.set(
      (Math.random() - 0.5) * 10,
      (Math.random() - 0.5) * 10,
      (Math.random() - 0.5) * 10
    );
    this.sound.playLaunch(charge);
    if (isMega) {
      this.shakeIntensity = Math.min(0.35, this.shakeIntensity + 0.12);
    }
  }

  private spawnAtPointer() {
    const pt = this.raycastFloor();
    if (!pt) return;
    const dropPos = new THREE.Vector3(
      pt.x + (Math.random() - 0.5) * 0.5,
      5.5 + Math.random() * 1.8,
      pt.z + (Math.random() - 0.5) * 0.5
    );
    this.spawnToy(this.settings.toyKind, dropPos, {
      vel: new THREE.Vector3((Math.random() - 0.5) * 2, -2, (Math.random() - 0.5) * 2),
    });
    this.sound.playUiClick(0.95 + Math.random() * 0.35);
  }

  private popToy(toy: ToyEntity) {
    const pos = new THREE.Vector3(toy.body.position.x, toy.body.position.y, toy.body.position.z);
    const color = toy.color;

    // Remove popped toy
    this.scene.remove(toy.mesh);
    this.world.removeBody(toy.body);
    this.bodyToToy.delete(toy.body.id);
    this.toys = this.toys.filter((t) => t.id !== toy.id);

    this.sound.playPop();
    this.spawnShockwave(pos, color, 3.8);
    this.spawnParticles(pos, color, 16);

    // Burst into 4 joyful mini bouncy balls!
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.random() * 0.4;
      const offset = new THREE.Vector3(Math.cos(a) * 0.55, 0.3, Math.sin(a) * 0.55);
      this.spawnToy('ball', pos.clone().add(offset), {
        color: i === 0 ? color : pickToyColor(),
        scale: 0.62,
        vel: new THREE.Vector3(Math.cos(a) * 6.5, 5.5 + Math.random() * 3, Math.sin(a) * 6.5),
      });
    }
  }

  private releaseGrab() {
    this.grabbedToy = null;
    this.tetherLine.visible = false;
    this.grabMarker.visible = false;
  }

  private onResize = () => {
    const w = this.container.clientWidth;
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  // ==================== MAIN ANIMATION LOOP ====================

  private loop = () => {
    this.rafId = requestAnimationFrame(this.loop);
    const now = performance.now();
    const rawDt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;

    // FPS tracking
    this.fpsAccum += rawDt;
    this.fpsFrames++;
    if (this.fpsAccum >= 0.45) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsAccum = 0;
      this.fpsFrames = 0;
    }

    const simDt = this.settings.paused ? 0 : rawDt * this.settings.timeScale;

    if (simDt > 0) {
      // Auto-Fountain spawner
      if (this.settings.fountainEnabled) {
        this.fountainTimer += simDt;
        const interval = this.currentPreset === 'plinko' ? 0.52 : 0.38;
        if (this.fountainTimer >= interval) {
          this.fountainTimer = 0;
          if (this.currentPreset === 'plinko') {
            this.spawnToy('ball', new THREE.Vector3((Math.random() - 0.5) * 6.2, 9.6, -6.5), {
              scale: 0.72,
              vel: new THREE.Vector3((Math.random() - 0.5) * 1.4, -1.5, 1.5),
            });
          } else {
            const angle = Math.random() * Math.PI * 2;
            const kind = this.settings.toyKind === 'mega' ? 'ball' : this.settings.toyKind;
            this.spawnToy(kind, new THREE.Vector3(0, 1.5, 0), {
              vel: new THREE.Vector3(Math.cos(angle) * 4.2, 13.5 + Math.random() * 3, Math.sin(angle) * 4.2),
            });
          }
        }
      }

      // Grab spring tether force
      if (this.grabbedToy) {
        const b = this.grabbedToy.body;
        const dx = this.grabTarget.x - b.position.x;
        const dy = this.grabTarget.y - b.position.y;
        const dz = this.grabTarget.z - b.position.z;
        const stiffness = 24;
        const damping = 0.78;
        b.velocity.x = b.velocity.x * damping + dx * stiffness * 0.22;
        b.velocity.y = b.velocity.y * damping + dy * stiffness * 0.22;
        b.velocity.z = b.velocity.z * damping + dz * stiffness * 0.22;

        const posAttr = this.tetherLine.geometry.getAttribute('position') as THREE.BufferAttribute;
        posAttr.setXYZ(0, b.position.x, b.position.y, b.position.z);
        posAttr.setXYZ(1, this.grabTarget.x, this.grabTarget.y, this.grabTarget.z);
        posAttr.needsUpdate = true;
        this.grabMarker.position.copy(this.grabTarget);
      }

      // Vortex tornado force
      if (this.vortexActive) {
        this.vortexRing.rotation.y += rawDt * 4.5;
        const pulse = 1 + Math.sin(now * 0.012) * 0.1;
        this.vortexRing.scale.setScalar(pulse);
        for (const toy of this.toys) {
          const b = toy.body;
          const dx = this.vortexPoint.x - b.position.x;
          const dy = 2.6 - b.position.y;
          const dz = this.vortexPoint.z - b.position.z;
          const dist = Math.hypot(dx, dz) || 0.2;
          if (dist < 14) {
            const pull = 28 * simDt;
            const swirl = 36 * simDt;
            b.velocity.x += (dx / dist) * pull + (-dz / dist) * swirl;
            b.velocity.z += (dz / dist) * pull + (dx / dist) * swirl;
            b.velocity.y += dy * 3.8 * simDt;
          }
        }
      }

      // Step physics
      this.world.step(1 / 60, simDt, 4);

      // Apply deferred bumper/jump-pad impulses cleanly post-step
      if (this.pendingImpulses.length > 0) {
        for (const p of this.pendingImpulses) {
          if (p.isJump) {
            p.body.velocity.y = Math.max(p.body.velocity.y, p.impulse.y);
            p.body.velocity.x += p.impulse.x;
            p.body.velocity.z += p.impulse.z;
          } else {
            p.body.velocity.x = p.impulse.x;
            p.body.velocity.y = Math.max(p.body.velocity.y + 2, p.impulse.y);
            p.body.velocity.z = p.impulse.z;
          }
        }
        this.pendingImpulses = [];
      }
    }

    // Sync toy meshes + squash-and-stretch jiggle + recycle out-of-bounds
    for (let i = this.toys.length - 1; i >= 0; i--) {
      const t = this.toys[i];
      t.age += rawDt;

      // Remove toys that fall way below the table
      if (t.body.position.y < -14 || t.body.position.y > 48) {
        if (this.grabbedToy?.id === t.id) this.releaseGrab();
        this.scene.remove(t.mesh);
        this.world.removeBody(t.body);
        this.bodyToToy.delete(t.body.id);
        this.toys.splice(i, 1);
        continue;
      }

      t.mesh.position.set(t.body.position.x, t.body.position.y, t.body.position.z);
      t.mesh.quaternion.set(
        t.body.quaternion.x,
        t.body.quaternion.y,
        t.body.quaternion.z,
        t.body.quaternion.w
      );

      // Tactile squash-and-stretch spring wobble!
      if (t.jiggle > 0.005) {
        t.jigglePhase += rawDt * 28;
        const w = Math.sin(t.jigglePhase) * t.jiggle;
        t.mesh.scale.set(
          t.baseScale.x * (1 + w * 0.55),
          t.baseScale.y * (1 - w * 0.65),
          t.baseScale.z * (1 + w * 0.55)
        );
        t.jiggle *= Math.pow(0.06, rawDt);
      } else if (t.jiggle !== 0) {
        t.jiggle = 0;
        t.mesh.scale.copy(t.baseScale);
      }
    }

    // Animate bumpers pop-spring & emissive flash
    for (const b of this.bumpers) {
      if (b.popAmount > 0.005) {
        const s = 1 + b.popAmount * 0.28;
        b.group.scale.set(s, 1 + b.popAmount * 0.16, s);
        const mat = b.ringMesh.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = 0.35 + b.popAmount * 1.4;
        b.popAmount *= Math.pow(0.02, rawDt);
      } else {
        b.group.scale.set(1, 1, 1);
      }
    }

    // Animate Charge Reticle
    const charge = this.getChargeLevel();
    if (this.chargeReticle.visible) {
      const s = 1 + charge * 1.65 + Math.sin(now * 0.025) * 0.08;
      this.chargeReticle.scale.setScalar(s);
      const mat = this.chargeReticle.material as THREE.MeshBasicMaterial;
      mat.color.set(charge > 0.65 ? '#FFCA3A' : '#FF5E5B');
    }

    // Update shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const fx = this.shockwaves[i];
      fx.age += rawDt;
      const p = fx.age / fx.maxAge;
      if (p >= 1) {
        this.scene.remove(fx.mesh);
        (fx.mesh.material as THREE.Material).dispose();
        this.shockwaves.splice(i, 1);
      } else {
        const eased = 1 - Math.pow(1 - p, 3);
        fx.mesh.scale.setScalar(0.3 + eased * fx.maxScale);
        (fx.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.85;
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.age += rawDt;
      const p = pt.age / pt.maxAge;
      if (p >= 1) {
        this.scene.remove(pt.mesh);
        (pt.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
      } else {
        pt.vel.y -= 16 * rawDt;
        pt.mesh.position.addScaledVector(pt.vel, rawDt);
        pt.mesh.rotation.x += pt.rotVel.x * rawDt;
        pt.mesh.rotation.y += pt.rotVel.y * rawDt;
        pt.mesh.rotation.z += pt.rotVel.z * rawDt;
        pt.mesh.scale.setScalar(Math.max(0.01, 1 - p));
      }
    }

    // Smooth camera preset transition
    if (this.camLerpTarget) {
      this.camera.position.lerp(this.camLerpTarget.pos, 1 - Math.pow(0.002, rawDt));
      this.controls.target.lerp(this.camLerpTarget.look, 1 - Math.pow(0.002, rawDt));
      if (this.camera.position.distanceTo(this.camLerpTarget.pos) < 0.08) {
        this.camLerpTarget = null;
      }
    }

    // Camera micro-shake on big hits / earthquake
    this.controls.update();
    if (this.shakeIntensity > 0.004) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity *= Math.pow(0.005, rawDt);
    } else {
      this.shakeIntensity = 0;
    }

    this.renderer.render(this.scene, this.camera);

    // Push HUD stats ~15 times/sec
    if (now - this.lastStatsPush > 66) {
      this.lastStatsPush = now;
      if (now - this.lastComboAt > 2000) this.combo = 0;
      this.onStats({
        bodies: this.toys.length,
        bumpers: this.bumpers.length,
        fps: this.currentFps,
        lastNote: this.lastNote,
        noteSeq: this.noteSeq,
        combo: this.combo,
        isCharging: this.pointerDown && this.settings.tool === 'launch',
        chargeLevel: charge,
      });
    }
  };

  public dispose() {
    cancelAnimationFrame(this.rafId);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('resize', this.onResize);
    this.controls.dispose();
    this.renderer.dispose();
    dom.remove();
  }
}
