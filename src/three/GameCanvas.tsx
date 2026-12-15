import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { ENEMIES, TOWERS } from '../game/data';
import { soundEngine } from '../game/audio';
import { getTowerStats, stepSimulation } from '../game/engine';
import type {
  GamePhase,
  LevelDefinition,
  SimulationState,
  TowerTypeId,
} from '../game/types';
import {
  addSketchOutlines,
  applyWorldBorderFog,
  buildCitadelGate,
  buildEnemyModel,
  buildPadSignpost,
  buildSpawnPortal,
  buildTowerModel,
  buildTreeModel,
  createSharedModelAssets,
} from './models';
import { createGameTexturePack } from './textures';

const SketchbookPaperShader = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uObsidian: { value: 0.0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uObsidian;
    varying vec2 vUv;

    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    void main() {
      vec4 base = texture2D(tDiffuse, vUv);
      vec2 px = gl_FragCoord.xy;

      // Subtle paper fiber tooth
      float grainFine = hash21(floor(px * 0.75)) - 0.5;
      float grainSoft = hash21(floor(px * 0.2)) - 0.5;
      float paperTooth = grainFine * 0.022 + grainSoft * 0.018;

      // Subtle pen cross-hatching in shadowed mid-dark areas
      float luma = dot(base.rgb, vec3(0.299, 0.587, 0.114));
      float shadowMask = smoothstep(0.45, 0.12, luma);
      float hatchA = smoothstep(0.84, 0.96, sin((px.x + px.y) * 0.85));
      float hatchB = smoothstep(0.88, 0.98, sin((px.x - px.y) * 0.85));
      float hatch = (hatchA * 0.65 + hatchB * 0.35) * shadowMask * 0.11;

      vec3 col = base.rgb * (1.0 + paperTooth) - vec3(hatch);

      // Gentle cream parchment paper edge blend
      float dist = length((vUv - 0.5) * vec2(1.12, 1.0));
      float vignette = smoothstep(0.54, 1.06, dist) * 0.14 * (1.0 - uObsidian * 0.7);
      vec3 paperTint = vec3(0.90, 0.84, 0.71);
      col = mix(col, paperTint, vignette);

      gl_FragColor = vec4(max(col, 0.0), base.a);
    }
  `,
};

// Pre-allocated scratch math helpers (Zero-GC in render loop)
const _v3A = new THREE.Vector3();
const _v3B = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3(1, 1, 1);
const _up = new THREE.Vector3(0, 1, 0);
const _color = new THREE.Color();

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  color: THREE.Color;
}

interface BeamSlot {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

export interface HudSnapshot {
  gold: number;
  lives: number;
  maxLives: number;
  score: number;
  waveIndex: number;
  totalWaves: number;
  waveActive: boolean;
  waveName: string;
  isBossWave: boolean;
  activeBoss: {
    name: string;
    hp: number;
    maxHp: number;
    shielded: boolean;
  } | null;
  enemiesRemaining: number;
  selectedTowerUid: string | null;
  selectedPadId: string | null;
}

interface GameCanvasProps {
  simRef: React.MutableRefObject<SimulationState>;
  level: LevelDefinition;
  phase: GamePhase;
  simSpeed: 1 | 2;
  selectedShopTower: TowerTypeId | null;
  selectedTowerUid: string | null;
  selectedPadId: string | null;
  persistedTotals: {
    totalKills: number;
    totalBossesKilled: number;
    unlockedIds: string[];
  };
  onPadClick: (padId: string) => void;
  onTowerClick: (towerUid: string) => void;
  onBackgroundClick: () => void;
  onHudSync: (snapshot: HudSnapshot) => void;
  onSelectedScreenPos?: (pos: { x: number; y: number } | null) => void;
  onOutcome: (outcome: 'victory' | 'defeat') => void;
  onAchievementsUnlocked: (ids: string[]) => void;
  syncVersion: number;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  simRef,
  level,
  phase,
  simSpeed,
  selectedShopTower,
  selectedTowerUid,
  selectedPadId,
  persistedTotals,
  onPadClick,
  onTowerClick,
  onBackgroundClick,
  onHudSync,
  onSelectedScreenPos,
  onOutcome,
  onAchievementsUnlocked,
  syncVersion,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);

  // Store latest props in refs so WebGL lifecycle never tears down on UI updates
  const propsRef = useRef({
    phase,
    simSpeed,
    selectedShopTower,
    selectedTowerUid,
    selectedPadId,
    persistedTotals,
    onPadClick,
    onTowerClick,
    onBackgroundClick,
    onHudSync,
    onSelectedScreenPos,
    onOutcome,
    onAchievementsUnlocked,
  });
  propsRef.current = {
    phase,
    simSpeed,
    selectedShopTower,
    selectedTowerUid,
    selectedPadId,
    persistedTotals,
    onPadClick,
    onTowerClick,
    onBackgroundClick,
    onHudSync,
    onSelectedScreenPos,
    onOutcome,
    onAchievementsUnlocked,
  };

  const levelRebuildRef = useRef<((lvl: LevelDefinition) => void) | null>(null);
  const syncTowersRef = useRef<(() => void) | null>(null);
  const cameraResetRef = useRef<(() => void) | null>(null);
  const syncScreenPosRef = useRef<(() => void) | null>(null);

  // Rebuild 3D level geometry when level changes
  useEffect(() => {
    levelRebuildRef.current?.(level);
  }, [level]);

  // Trigger tower mesh sync when React actions mutate towers (build/upgrade/sell)
  useEffect(() => {
    syncTowersRef.current?.();
  }, [syncVersion]);

  // Update projected screen position immediately when selection changes
  useEffect(() => {
    syncScreenPosRef.current?.();
  }, [selectedPadId, selectedTowerUid, phase, syncVersion]);

  // Snap or reset camera target when entering playing from title
  useEffect(() => {
    if (phase === 'playing') {
      cameraResetRef.current?.();
    }
  }, [phase]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL (SwiftShader / llvmpipe / WARP)
    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    const initW = container.clientWidth || window.innerWidth;
    const initH = container.clientHeight || window.innerHeight;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(initW, initH);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      45,
      initW / initH,
      0.5,
      260,
    );
    camera.position.set(0, 21, 21.5);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minPolarAngle = 0.36;
    controls.maxPolarAngle = 1.14;
    controls.minDistance = 12;
    controls.maxDistance = 38;
    controls.target.set(0, 0, 1.2);

    // Bright airy watercolor sketchbook lighting rig (1 shadow caster max)
    const hemiLight = new THREE.HemisphereLight(0xfffdf5, 0x99c452, 1.38);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.65);
    keyLight.position.set(16, 26, 14);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 4;
    keyLight.shadow.camera.far = 70;
    const d = 22;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe0f2fe, 0.48);
    rimLight.position.set(-18, 12, -16);
    scene.add(rimLight);

    const clonedRoadTextures: THREE.Texture[] = [];
    const textures = createGameTexturePack(renderer, () => {
      for (const rt of clonedRoadTextures) {
        if (textures.roadMap.image) {
          rt.image = textures.roadMap.image;
          rt.needsUpdate = true;
        }
      }
    });
    const assets = createSharedModelAssets(textures, isSoftwareGl);
    assets.setOutlineResolution(initW, initH);

    // Optional GPU post-processing pass for subtle paper tooth & shadow hatching
    let composer: EffectComposer | null = null;
    let paperPass: ShaderPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.setSize(initW, initH);
      composer.addPass(new RenderPass(scene, camera));
      paperPass = new ShaderPass(SketchbookPaperShader);
      paperPass.uniforms.uResolution.value.set(initW, initH);
      composer.addPass(paperPass);
      composer.addPass(new OutputPass());
    }

    // Dynamic containers
    const levelGroup = new THREE.Group();
    const towersGroup = new THREE.Group();
    const enemiesGroup = new THREE.Group();
    const projectilesGroup = new THREE.Group();
    const effectsGroup = new THREE.Group();
    scene.add(levelGroup, towersGroup, enemiesGroup, projectilesGroup, effectsGroup);

    // Interactive raycast targets
    let padHitboxes: THREE.Mesh[] = [];
    let towerHitboxes: THREE.Mesh[] = [];
    const padMeshes = new Map<string, THREE.Object3D>();
    const padSignposts = new Map<string, THREE.Group>();
    let portalMeshRef: THREE.Group | null = null;

    // Crisp inked range circle on watercolor meadow
    const rangeRingGeo = new THREE.RingGeometry(0.955, 1.0, 56);
    const rangeRingMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
    });
    const rangeRing = new THREE.Mesh(rangeRingGeo, rangeRingMat);
    rangeRing.rotation.x = -Math.PI / 2;
    rangeRing.position.y = 0.095;
    rangeRing.visible = false;
    scene.add(rangeRing);

    // Blurred green outline glow ring for hovered/selected 3D pads and towers
    const hoverGlowCanvas = document.createElement('canvas');
    hoverGlowCanvas.width = 128;
    hoverGlowCanvas.height = 128;
    const hCtx = hoverGlowCanvas.getContext('2d')!;
    const hGrad = hCtx.createRadialGradient(64, 64, 24, 64, 64, 62);
    hGrad.addColorStop(0.0, 'rgba(34, 197, 94, 0.0)');
    hGrad.addColorStop(0.32, 'rgba(34, 197, 94, 0.25)');
    hGrad.addColorStop(0.56, 'rgba(34, 197, 94, 0.92)');
    hGrad.addColorStop(0.68, 'rgba(22, 163, 74, 0.88)');
    hGrad.addColorStop(0.84, 'rgba(34, 197, 94, 0.35)');
    hGrad.addColorStop(1.0, 'rgba(34, 197, 94, 0.0)');
    hCtx.fillStyle = hGrad;
    hCtx.fillRect(0, 0, 128, 128);
    const hoverGlowTex = new THREE.CanvasTexture(hoverGlowCanvas);
    hoverGlowTex.colorSpace = THREE.SRGBColorSpace;

    const padHighlightGeo = new THREE.PlaneGeometry(2.75, 2.75);
    const padHighlightMat = new THREE.MeshBasicMaterial({
      map: hoverGlowTex,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const padHighlight = new THREE.Mesh(padHighlightGeo, padHighlightMat);
    padHighlight.rotation.x = -Math.PI / 2;
    padHighlight.position.y = 0.075;
    padHighlight.visible = false;
    scene.add(padHighlight);

    // Pooled particles (160 instances, zero-GC)
    const MAX_PARTICLES = 160;
    const particleGeo = new THREE.DodecahedronGeometry(0.16, 0);
    const particleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const particleInstanced = new THREE.InstancedMesh(particleGeo, particleMat, MAX_PARTICLES);
    particleInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    particleInstanced.frustumCulled = false;
    scene.add(particleInstanced);

    const particles: ParticleSlot[] = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      x: 0,
      y: -10,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 1,
      size: 1,
      color: new THREE.Color(0xffffff),
    }));
    let particleCursor = 0;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      _mat4.makeScale(0, 0, 0);
      particleInstanced.setMatrixAt(i, _mat4);
      particleInstanced.setColorAt(i, _color.setHex(0xffffff));
    }
    particleInstanced.instanceMatrix.needsUpdate = true;

    function spawnBurst(
      x: number,
      y: number,
      z: number,
      hexColor: string,
      count: number,
      speedScale: number,
      size = 1,
    ) {
      for (let i = 0; i < count; i++) {
        const slot = particles[particleCursor];
        particleCursor = (particleCursor + 1) % MAX_PARTICLES;
        const angle = Math.random() * Math.PI * 2;
        const speed = (1.2 + Math.random() * 2.8) * speedScale;
        slot.active = true;
        slot.x = x;
        slot.y = y;
        slot.z = z;
        slot.vx = Math.cos(angle) * speed;
        slot.vy = (1.6 + Math.random() * 3.0) * speedScale;
        slot.vz = Math.sin(angle) * speed;
        slot.maxLife = 0.35 + Math.random() * 0.35;
        slot.life = slot.maxLife;
        slot.size = size * (0.7 + Math.random() * 0.6);
        slot.color.set(hexColor);
      }
    }

    // Pooled beam/lightning visual segments
    const beams: BeamSlot[] = [];
    const beamGeo = new THREE.CylinderGeometry(0.055, 0.055, 1, 6);
    beamGeo.rotateX(Math.PI / 2);

    function spawnBeam(
      x1: number,
      y1: number,
      z1: number,
      x2: number,
      y2: number,
      z2: number,
      hexColor: string,
      thickness: number,
      duration: number,
    ) {
      const mat = new THREE.MeshBasicMaterial({
        color: hexColor,
        transparent: true,
        opacity: 0.92,
      });
      const mesh = new THREE.Mesh(beamGeo, mat);
      _v3A.set(x1, y1, z1);
      _v3B.set(x2, y2, z2);
      const dist = _v3A.distanceTo(_v3B);
      mesh.position.copy(_v3A).lerp(_v3B, 0.5);
      mesh.lookAt(_v3B);
      mesh.scale.set(thickness, thickness, Math.max(0.1, dist));
      effectsGroup.add(mesh);
      beams.push({ mesh, life: duration, maxLife: duration });
    }

    // Visual caches for towers, enemies, projectiles
    const towerVisuals = new Map<
      string,
      { group: THREE.Group; tier: number; hitbox: THREE.Mesh }
    >();
    const enemyVisuals = new Map<
      string,
      {
        group: THREE.Group;
        hpFill: THREE.Mesh;
        hpGroup: THREE.Group;
        shieldBubble?: THREE.Mesh;
      }
    >();
    const projectileVisuals = new Map<string, THREE.Mesh>();

    const sharedProjGeos = {
      bolt: new THREE.ConeGeometry(0.09, 0.45, 6),
      shell: new THREE.SphereGeometry(0.22, 10, 8),
      frost: new THREE.OctahedronGeometry(0.18, 0),
    };
    sharedProjGeos.bolt.rotateX(Math.PI / 2);

    const hpBgGeo = new THREE.PlaneGeometry(1.1, 0.14);
    const hpBgMat = new THREE.MeshBasicMaterial({ color: 0x111417, side: THREE.DoubleSide });
    const hpFillGeo = new THREE.PlaneGeometry(1.04, 0.09);

    function clearGroup(grp: THREE.Group) {
      while (grp.children.length > 0) {
        grp.remove(grp.children[0]);
      }
    }

    function rebuildLevel(lvl: LevelDefinition) {
      clearGroup(levelGroup);
      clearGroup(towersGroup);
      clearGroup(enemiesGroup);
      clearGroup(projectilesGroup);
      towerVisuals.clear();
      enemyVisuals.clear();
      projectileVisuals.clear();
      padHitboxes = [];
      towerHitboxes = [];
      padMeshes.clear();
      padSignposts.clear();

      const isObsidian = lvl.biome === 'obsidian';
      const fogColor = isObsidian ? 0x453b46 : 0xf4eedc;
      scene.background = new THREE.Color(fogColor);
      // Supply fogColor uniform only; shaders compute camera-independent world-border fog
      scene.fog = new THREE.Fog(fogColor, 0, 1);
      if (paperPass) {
        paperPass.uniforms.uObsidian.value = isObsidian ? 1.0 : 0.0;
      }

      hemiLight.color.setHex(isObsidian ? 0xedd5cc : 0xfffdf5);
      hemiLight.groundColor.setHex(isObsidian ? 0x4c404f : 0x99c452);
      keyLight.color.setHex(isObsidian ? 0xffe6d2 : 0xfffaf0);

      // Extended outer terrain plane with bright watercolor & pen-hatched meadow
      const groundGeo = new THREE.PlaneGeometry(240, 240, 1, 1);
      const groundMat = applyWorldBorderFog(
        new THREE.MeshToonMaterial({
          color: 0xffffff,
          map: isObsidian ? textures.obsidianGroundMap : textures.grassMap,
          gradientMap: textures.toonGradient,
        }),
      );
      const ground = new THREE.Mesh(groundGeo, groundMat);
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      levelGroup.add(ground);

      // Hand-inked seamless watercolor parchment path
      const roadWidth = 1.85;
      const roadTrimMat = applyWorldBorderFog(
        new THREE.MeshBasicMaterial({
          color: isObsidian ? 0x1f1921 : 0x2a231c,
        }),
      );
      const roadCornerMat = applyWorldBorderFog(
        new THREE.MeshToonMaterial({
          color: isObsidian ? 0xcab8a8 : 0xf1e3be,
          gradientMap: textures.toonGradient,
        }),
      );
      const trimDiscGeo = new THREE.CylinderGeometry(roadWidth / 2 + 0.11, roadWidth / 2 + 0.11, 0.036, 18);
      const roadDiscGeo = new THREE.CylinderGeometry(roadWidth / 2, roadWidth / 2, 0.05, 18);

      for (let i = 0; i < lvl.waypoints.length; i++) {
        const wp = lvl.waypoints[i];
        const trimDisc = new THREE.Mesh(trimDiscGeo, roadTrimMat);
        trimDisc.position.set(wp.x, 0.018, wp.z);
        levelGroup.add(trimDisc);

        const roadDisc = new THREE.Mesh(roadDiscGeo, roadCornerMat);
        roadDisc.position.set(wp.x, 0.033, wp.z);
        roadDisc.receiveShadow = true;
        levelGroup.add(roadDisc);
      }

      for (let i = 0; i < lvl.waypoints.length - 1; i++) {
        const a = lvl.waypoints[i];
        const b = lvl.waypoints[i + 1];
        const len = Math.hypot(b.x - a.x, b.z - a.z);
        const angle = Math.atan2(b.x - a.x, b.z - a.z);

        // Crisp dark charcoal ink outline under road
        const trim = new THREE.Mesh(
          new THREE.BoxGeometry(roadWidth + 0.22, 0.036, len),
          roadTrimMat,
        );
        trim.position.set((a.x + b.x) / 2, 0.018, (a.z + b.z) / 2);
        trim.rotation.y = angle;
        levelGroup.add(trim);

        const segTex = textures.roadMap.clone();
        segTex.image = textures.roadMap.image;
        segTex.needsUpdate = true;
        segTex.repeat.set(1, Math.max(1, Math.round(len / 2.2)));
        clonedRoadTextures.push(segTex);

        const roadMat = applyWorldBorderFog(
          new THREE.MeshToonMaterial({
            color: isObsidian ? 0xd2c0b0 : 0xffffff,
            map: segTex,
            gradientMap: textures.toonGradient,
          }),
        );

        const seg = new THREE.Mesh(
          new THREE.BoxGeometry(roadWidth, 0.05, len),
          roadMat,
        );
        seg.position.set((a.x + b.x) / 2, 0.033, (a.z + b.z) / 2);
        seg.rotation.y = angle;
        seg.receiveShadow = true;
        levelGroup.add(seg);
      }

      // Build clearings (cream parchment clearing + inked wooden T-signpost)
      const padDecalGeo = new THREE.PlaneGeometry(2.15, 2.15);
      const padDecalMat = applyWorldBorderFog(
        new THREE.MeshBasicMaterial({
          map: textures.padDecal,
          transparent: true,
          opacity: 0.98,
          depthWrite: false,
        }),
      );
      const hitboxGeo = new THREE.CylinderGeometry(1.1, 1.1, 0.75, 8);
      const hitboxMat = new THREE.MeshBasicMaterial({ visible: false });

      for (const pad of lvl.buildPads) {
        const decal = new THREE.Mesh(padDecalGeo, padDecalMat);
        decal.rotation.x = -Math.PI / 2;
        decal.position.set(pad.x, 0.05, pad.z);
        levelGroup.add(decal);

        const signpost = buildPadSignpost(assets, !isSoftwareGl);
        signpost.position.set(pad.x, 0.05, pad.z);
        levelGroup.add(signpost);
        padSignposts.set(pad.id, signpost);

        const hit = new THREE.Mesh(hitboxGeo, hitboxMat);
        hit.position.set(pad.x, 0.36, pad.z);
        hit.userData.padId = pad.id;
        levelGroup.add(hit);
        padHitboxes.push(hit);
        padMeshes.set(pad.id, decal);
      }

      // Spawn Portal at first waypoint & Citadel Gate at last waypoint
      const firstWp = lvl.waypoints[0];
      const secondWp = lvl.waypoints[1] ?? firstWp;
      const portal = buildSpawnPortal(assets, isObsidian, !isSoftwareGl);
      portal.position.set(firstWp.x, 0, firstWp.z);
      portal.rotation.y = Math.atan2(secondWp.x - firstWp.x, secondWp.z - firstWp.z);
      levelGroup.add(portal);
      portalMeshRef = portal;

      const lastWp = lvl.waypoints[lvl.waypoints.length - 1];
      const prevWp = lvl.waypoints[lvl.waypoints.length - 2] ?? lastWp;
      const citadel = buildCitadelGate(assets, !isSoftwareGl);
      citadel.position.set(lastWp.x, 0, lastWp.z);
      citadel.rotation.y = Math.atan2(lastWp.x - prevWp.x, lastWp.z - prevWp.z);
      levelGroup.add(citadel);

      // Lush inked sketchbook forest & boulder perimeter framing inside border mist
      const rockGeo = new THREE.DodecahedronGeometry(1.0, 0);
      const rockMat = isObsidian ? assets.darkStoneMat : assets.rockMat;
      let treeVariant = 0;
      const totalPerimeterProps = 48;
      for (let i = 0; i < totalPerimeterProps; i++) {
        const angle = (i / totalPerimeterProps) * Math.PI * 2;
        let radius = 18.2 + (i % 4) * 2.4;
        let px = Math.cos(angle) * radius * 1.15;
        let pz = Math.sin(angle) * radius * 0.85;
        if (Math.abs(px) < 17.5 && Math.abs(pz) < 12.3) {
          radius += 3.5;
          px = Math.cos(angle) * radius * 1.15;
          pz = Math.sin(angle) * radius * 0.85;
        }
        if (i % 6 === 0) {
          const rock = new THREE.Mesh(rockGeo, rockMat);
          const s = 0.75 + (i % 4) * 0.3;
          rock.scale.set(s * 1.25, s * 0.75, s);
          rock.position.set(px, s * 0.3, pz);
          rock.rotation.y = i * 1.1;
          rock.castShadow = !isSoftwareGl;
          rock.receiveShadow = true;
          addSketchOutlines(rock, assets, { thin: false, creases: true });
          levelGroup.add(rock);
        } else {
          const tree = buildTreeModel(assets, isObsidian, !isSoftwareGl, treeVariant++);
          const s = 0.9 + (i % 4) * 0.12;
          tree.scale.setScalar(s);
          tree.position.set(px, 0, pz);
          levelGroup.add(tree);
        }
      }
    }

    function syncTowers() {
      const sim = simRef.current;
      const activeUids = new Set(sim.towers.map((t) => t.uid));
      const occupiedPadIds = new Set(sim.towers.map((t) => t.padId));

      // Hide wooden T-signposts on pads that now have a tower
      for (const [padId, sign] of padSignposts.entries()) {
        sign.visible = !occupiedPadIds.has(padId);
      }

      // Remove sold/reset towers
      for (const [uid, entry] of towerVisuals.entries()) {
        if (!activeUids.has(uid)) {
          towersGroup.remove(entry.group);
          const hbIdx = towerHitboxes.indexOf(entry.hitbox);
          if (hbIdx !== -1) towerHitboxes.splice(hbIdx, 1);
          towerVisuals.delete(uid);
        }
      }

      // Add or upgrade towers
      for (const tower of sim.towers) {
        const existing = towerVisuals.get(tower.uid);
        if (!existing || existing.tier !== tower.tier) {
          if (existing) {
            towersGroup.remove(existing.group);
            const hbIdx = towerHitboxes.indexOf(existing.hitbox);
            if (hbIdx !== -1) towerHitboxes.splice(hbIdx, 1);
          }
          const model = buildTowerModel(tower.typeId, tower.tier, assets, !isSoftwareGl);
          model.position.set(tower.x, 0.05, tower.z);

          const hitbox = new THREE.Mesh(
            new THREE.CylinderGeometry(1.05, 1.05, 2.3, 8),
            new THREE.MeshBasicMaterial({ visible: false }),
          );
          hitbox.position.y = 1.15;
          hitbox.userData.towerUid = tower.uid;
          model.add(hitbox);

          towersGroup.add(model);
          towerHitboxes.push(hitbox);
          towerVisuals.set(tower.uid, { group: model, tier: tower.tier, hitbox });
        }
      }
    }

    levelRebuildRef.current = rebuildLevel;
    syncTowersRef.current = syncTowers;
    cameraResetRef.current = () => {
      camera.position.set(0, 21, 21.5);
      controls.target.set(0, 0, 1.2);
      controls.update();
    };

    rebuildLevel(level);
    syncTowers();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting & input handling
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let hoveredPadId: string | null = null;
    let hoveredTowerUid: string | null = null;
    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverCheck = 0;

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (propsRef.current.phase !== 'playing') {
        hoveredPadId = null;
        hoveredTowerUid = null;
        return;
      }
      const now = performance.now();
      if (now - lastHoverCheck < 40) return;
      lastHoverCheck = now;

      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const towerHits = raycaster.intersectObjects(towerHitboxes, false);
      if (towerHits.length > 0) {
        hoveredTowerUid = towerHits[0].object.userData.towerUid as string;
        hoveredPadId = null;
        renderer.domElement.style.cursor = 'pointer';
        return;
      }

      hoveredTowerUid = null;
      const hits = raycaster.intersectObjects(padHitboxes, false);
      if (hits.length > 0) {
        hoveredPadId = hits[0].object.userData.padId as string;
        renderer.domElement.style.cursor = 'pointer';
      } else {
        renderer.domElement.style.cursor = 'grab';
        hoveredPadId = null;
      }
    };

    const onPointerLeave = () => {
      hoveredPadId = null;
      hoveredTowerUid = null;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (propsRef.current.phase !== 'playing') return;
      const moveDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moveDist > 7 || e.button !== 0) return;

      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);

      const towerHits = raycaster.intersectObjects(towerHitboxes, false);
      if (towerHits.length > 0) {
        const uid = towerHits[0].object.userData.towerUid as string;
        propsRef.current.onTowerClick(uid);
        return;
      }

      const padHits = raycaster.intersectObjects(padHitboxes, false);
      if (padHits.length > 0) {
        const padId = padHits[0].object.userData.padId as string;
        propsRef.current.onPadClick(padId);
        return;
      }

      propsRef.current.onBackgroundClick();
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // WASD / Arrow camera pan keys
    const keysHeld = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      keysHeld.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysHeld.delete(e.code);
    };
    const onWindowBlur = () => keysHeld.clear();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);

    // ResizeObserver for crisp layout adaptation
    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      assets.setOutlineResolution(w, h);
      if (composer) {
        composer.setSize(w, h);
      }
      if (paperPass) {
        paperPass.uniforms.uResolution.value.set(w, h);
      }
    });
    resizeObserver.observe(container);

    // Game loop + software WebGL pacing
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let hudSyncAccum = 0;
    let titleOrbitAngle = 0.45;
    let lastReportedOutcome: 'ongoing' | 'victory' | 'defeat' = 'ongoing';
    let lastReportedScreenPos: { x: number; y: number } | null = null;

    function syncSelectedScreenPos() {
      const cb = propsRef.current.onSelectedScreenPos;
      if (!cb) return;
      if (propsRef.current.phase !== 'playing') {
        if (lastReportedScreenPos !== null) {
          lastReportedScreenPos = null;
          cb(null);
        }
        return;
      }

      const sim = simRef.current;
      const selTowerUid = propsRef.current.selectedTowerUid;
      const selPadId = propsRef.current.selectedPadId;
      let worldX: number | null = null;
      let worldY = 0.4;
      let worldZ: number | null = null;

      if (selTowerUid) {
        const t = sim.towers.find((tw) => tw.uid === selTowerUid);
        if (t) {
          worldX = t.x;
          worldY = 1.2;
          worldZ = t.z;
        }
      } else if (selPadId) {
        const pad = sim.level.buildPads.find((p) => p.id === selPadId);
        if (pad && !sim.towers.some((tw) => tw.padId === pad.id)) {
          worldX = pad.x;
          worldY = 0.25;
          worldZ = pad.z;
        }
      }

      if (worldX === null || worldZ === null) {
        if (lastReportedScreenPos !== null) {
          lastReportedScreenPos = null;
          cb(null);
        }
        return;
      }

      _v3A.set(worldX, worldY, worldZ).project(camera);
      if (_v3A.z > 1) {
        if (lastReportedScreenPos !== null) {
          lastReportedScreenPos = null;
          cb(null);
        }
        return;
      }

      const w = container?.clientWidth || window.innerWidth;
      const h = container?.clientHeight || window.innerHeight;
      const sx = Math.round((_v3A.x * 0.5 + 0.5) * w);
      const sy = Math.round((-_v3A.y * 0.5 + 0.5) * h);

      if (
        lastReportedScreenPos === null ||
        Math.abs(lastReportedScreenPos.x - sx) >= 2 ||
        Math.abs(lastReportedScreenPos.y - sy) >= 2
      ) {
        lastReportedScreenPos = { x: sx, y: sy };
        cb({ x: sx, y: sy });
      }
    }

    syncScreenPosRef.current = syncSelectedScreenPos;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function syncVisualEntities(dt: number, sim: SimulationState) {
      // 1. Towers animation (aiming, recoil, crystal rotation, build pop)
      for (const tower of sim.towers) {
        const entry = towerVisuals.get(tower.uid);
        if (!entry) continue;

        const scaleBounce = tower.buildAnim > 0 ? 1 + Math.sin(tower.buildAnim * Math.PI) * 0.16 : 1;
        entry.group.scale.set(scaleBounce, scaleBounce, scaleBounce);

        const turret = entry.group.userData.turret as THREE.Group | undefined;
        if (turret) {
          turret.rotation.y = tower.aimAngle;
          const recoilOffset = tower.recoilTimer > 0 ? -tower.recoilTimer * 0.7 : 0;
          turret.position.z = Math.sin(tower.aimAngle) * recoilOffset;
          turret.position.x = Math.cos(tower.aimAngle) * recoilOffset;
        }
        const crystal = entry.group.userData.crystal as THREE.Group | undefined;
        if (crystal) {
          crystal.rotation.y += dt * 1.6;
        }
      }

      // 2. Enemies sync
      const liveEnemyUids = new Set(sim.enemies.map((e) => e.uid));
      for (const [uid, vis] of enemyVisuals.entries()) {
        if (!liveEnemyUids.has(uid)) {
          enemiesGroup.remove(vis.group);
          enemyVisuals.delete(uid);
        }
      }

      for (const enemy of sim.enemies) {
        let vis = enemyVisuals.get(enemy.uid);
        if (!vis) {
          const model = buildEnemyModel(enemy.typeId, assets, !isSoftwareGl);
          const def = ENEMIES[enemy.typeId];
          model.scale.setScalar(def.scale);

          const hpGroup = new THREE.Group();
          hpGroup.position.y = enemy.isBoss ? 2.85 : 1.55;
          const bg = new THREE.Mesh(hpBgGeo, hpBgMat);
          const fillMat = new THREE.MeshBasicMaterial({
            color: enemy.isBoss ? 0xf59e0b : 0x4ade80,
            side: THREE.DoubleSide,
          });
          const fill = new THREE.Mesh(hpFillGeo, fillMat);
          fill.position.z = 0.01;
          hpGroup.add(bg, fill);
          model.add(hpGroup);

          enemiesGroup.add(model);
          vis = {
            group: model,
            hpFill: fill,
            hpGroup,
            shieldBubble: model.userData.shieldBubble as THREE.Mesh | undefined,
          };
          enemyVisuals.set(enemy.uid, vis);
        }

        vis.group.position.set(enemy.x, enemy.y, enemy.z);

        const body = vis.group.userData.body as THREE.Group | undefined;
        if (body) {
          body.rotation.y = enemy.facingAngle;
          if (enemy.dead) {
            const p = Math.min(1, 1 - enemy.deathTimer / (enemy.isBoss ? 0.65 : 0.35));
            body.rotation.x = p * 1.45;
            vis.group.scale.setScalar(ENEMIES[enemy.typeId].scale * Math.max(0.15, 1 - p * 0.7));
          } else {
            body.position.y = Math.abs(Math.sin(enemy.walkPhase)) * 0.09;
            body.rotation.z = Math.sin(enemy.walkPhase) * 0.06;
          }

          // Wing flap for drake, halo spin for Overlord
          const wingL = vis.group.userData.wingL as THREE.Mesh | undefined;
          const wingR = vis.group.userData.wingR as THREE.Mesh | undefined;
          if (wingL && wingR) {
            const flap = Math.sin(sim.elapsedSeconds * 12 + enemy.walkPhase) * 0.45;
            wingL.rotation.z = 0.25 + flap;
            wingR.rotation.z = -0.25 - flap;
          }
          const halo = vis.group.userData.halo as THREE.Mesh | undefined;
          if (halo) {
            halo.rotation.z += dt * 1.4;
          }
        }

        if (vis.shieldBubble) {
          vis.shieldBubble.visible = enemy.shieldActiveTimer > 0;
          if (vis.shieldBubble.visible) {
            vis.shieldBubble.rotation.y += dt * 1.5;
          }
        }

        // Hit flash & Slow tint
        vis.hpGroup.visible = !enemy.dead;
        vis.hpGroup.quaternion.copy(camera.quaternion);
        const hpRatio = Math.max(0.01, enemy.hp / enemy.maxHp);
        vis.hpFill.scale.x = hpRatio;
        vis.hpFill.position.x = -(1 - hpRatio) * 0.52;
        const fillMat = vis.hpFill.material as THREE.MeshBasicMaterial;
        if (enemy.slowTimer > 0) {
          fillMat.color.setHex(0x60a5fa);
        } else if (enemy.isBoss) {
          fillMat.color.setHex(0xf59e0b);
        } else {
          fillMat.color.setHex(hpRatio > 0.5 ? 0x4ade80 : hpRatio > 0.25 ? 0xfacc15 : 0xef4444);
        }
      }

      // 3. Projectiles sync
      const liveProjUids = new Set(sim.projectiles.map((p) => p.uid));
      for (const [uid, mesh] of projectileVisuals.entries()) {
        if (!liveProjUids.has(uid)) {
          projectilesGroup.remove(mesh);
          projectileVisuals.delete(uid);
        }
      }

      for (const proj of sim.projectiles) {
        let mesh = projectileVisuals.get(proj.uid);
        if (!mesh) {
          const geo =
            proj.type === 'shell'
              ? sharedProjGeos.shell
              : proj.type === 'frost'
                ? sharedProjGeos.frost
                : sharedProjGeos.bolt;
          const mat = new THREE.MeshToonMaterial({
            color: proj.color,
            emissive: proj.color,
            emissiveIntensity: 0.55,
            gradientMap: textures.toonGradient,
          });
          mesh = new THREE.Mesh(geo, mat);
          projectilesGroup.add(mesh);
          projectileVisuals.set(proj.uid, mesh);
        }
        mesh.position.set(proj.x, proj.y, proj.z);
        _v3A.set(proj.targetX, proj.targetY, proj.targetZ);
        mesh.lookAt(_v3A);
      }

      // 4. Consume visual effect events (bursts, beams, sounds)
      while (sim.effects.length > 0) {
        const ev = sim.effects.shift()!;
        switch (ev.type) {
          case 'tower_build':
            soundEngine.playBuild();
            spawnBurst(ev.x, ev.y + 0.5, ev.z, ev.color, 12, 0.9, 1.0);
            break;
          case 'tower_upgrade':
            soundEngine.playUpgrade();
            spawnBurst(ev.x, ev.y + 0.5, ev.z, '#f4d27a', 18, 1.15, 1.1);
            break;
          case 'muzzle': {
            const pType =
              ev.color === TOWERS.mortar.accentColor
                ? 'shell'
                : ev.color === TOWERS.frost.accentColor
                  ? 'frost'
                  : ev.color === TOWERS.tesla.accentColor
                    ? 'lightning'
                    : ev.color === TOWERS.rail.accentColor
                      ? 'beam'
                      : 'bolt';
            soundEngine.playShot(pType);
            spawnBurst(ev.x, ev.y, ev.z, ev.color, 3, 0.6, 0.6);
            break;
          }
          case 'hit':
            spawnBurst(ev.x, ev.y, ev.z, ev.color, 5, 0.75, 0.7);
            break;
          case 'explosion':
            soundEngine.playExplosion();
            spawnBurst(ev.x, ev.y, ev.z, '#ff7833', 20, 1.6, 1.3);
            break;
          case 'lightning':
            if (ev.toX !== undefined && ev.toY !== undefined && ev.toZ !== undefined) {
              spawnBeam(ev.x, ev.y, ev.z, ev.toX, ev.toY, ev.toZ, '#6ef2d6', 1.1, 0.14);
            }
            break;
          case 'beam':
            if (ev.toX !== undefined && ev.toY !== undefined && ev.toZ !== undefined) {
              spawnBeam(ev.x, ev.y, ev.z, ev.toX, ev.toY, ev.toZ, '#ffe066', 1.8, 0.18);
            }
            break;
          case 'kill':
            spawnBurst(ev.x, ev.y, ev.z, ev.color, ev.heavy ? 26 : 12, ev.heavy ? 1.7 : 1.0, ev.heavy ? 1.4 : 0.9);
            break;
          case 'boss_spawn':
            soundEngine.playBossHorn();
            spawnBurst(ev.x, ev.y, ev.z, ev.color, 28, 1.8, 1.5);
            break;
          case 'boss_shield':
            spawnBurst(ev.x, ev.y, ev.z, '#5ec8ff', 14, 1.1, 1.0);
            break;
          case 'leak':
            spawnBurst(ev.x, ev.y, ev.z, '#ef4444', 14, 1.2, 1.0);
            break;
        }
      }

      // 5. Update pooled particles
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const p = particles[i];
        if (!p.active) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.active = false;
          _mat4.makeScale(0, 0, 0);
          particleInstanced.setMatrixAt(i, _mat4);
          continue;
        }
        p.vy -= 9.5 * dt;
        p.x += p.vx * dt;
        p.y = Math.max(0.05, p.y + p.vy * dt);
        p.z += p.vz * dt;
        const s = p.size * (p.life / p.maxLife);
        _v3A.set(p.x, p.y, p.z);
        _scale.set(s, s, s);
        _quat.identity();
        _mat4.compose(_v3A, _quat, _scale);
        particleInstanced.setMatrixAt(i, _mat4);
        particleInstanced.setColorAt(i, p.color);
      }
      particleInstanced.instanceMatrix.needsUpdate = true;
      if (particleInstanced.instanceColor) particleInstanced.instanceColor.needsUpdate = true;

      // 6. Update beams
      for (let i = beams.length - 1; i >= 0; i--) {
        const b = beams[i];
        b.life -= dt;
        if (b.life <= 0) {
          effectsGroup.remove(b.mesh);
          (b.mesh.material as THREE.Material).dispose();
          beams.splice(i, 1);
        } else {
          (b.mesh.material as THREE.MeshBasicMaterial).opacity = b.life / b.maxLife;
        }
      }
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const {
        phase: curPhase,
        simSpeed: curSpeed,
        selectedShopTower: shopId,
        selectedTowerUid: selTowerUid,
        selectedPadId: selPadId,
        persistedTotals: totals,
      } = propsRef.current;

      const sim = simRef.current;

      // Spin portal ring gently in all phases
      if (portalMeshRef?.userData.portalRing) {
        (portalMeshRef.userData.portalRing as THREE.Mesh).rotation.z += rawDt * 1.1;
      }

      if (curPhase === 'title') {
        // Live world camera flyover on Title screen
        titleOrbitAngle += rawDt * 0.14;
        const desiredX = Math.sin(titleOrbitAngle) * 23;
        const desiredZ = Math.cos(titleOrbitAngle) * 22;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredX, 3, rawDt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, 17.5, 3, rawDt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredZ, 3, rawDt);
        camera.lookAt(0, 0.5, 0);
        rangeRing.visible = false;
        padHighlight.visible = false;
      } else {
        // Gameplay WASD/Arrow camera panning
        if (curPhase === 'playing') {
          const panSpeed = 14 * rawDt;
          let panX = 0;
          let panZ = 0;
          if (keysHeld.has('KeyA') || keysHeld.has('ArrowLeft')) panX -= panSpeed;
          if (keysHeld.has('KeyD') || keysHeld.has('ArrowRight')) panX += panSpeed;
          if (keysHeld.has('KeyW') || keysHeld.has('ArrowUp')) panZ -= panSpeed;
          if (keysHeld.has('KeyS') || keysHeld.has('ArrowDown')) panZ += panSpeed;
          if (panX !== 0 || panZ !== 0) {
            camera.position.x = THREE.MathUtils.clamp(camera.position.x + panX, -14, 14);
            camera.position.z = THREE.MathUtils.clamp(camera.position.z + panZ, -8, 28);
            controls.target.x = THREE.MathUtils.clamp(controls.target.x + panX, -11, 11);
            controls.target.z = THREE.MathUtils.clamp(controls.target.z + panZ, -8, 10);
          }

          // Advance gameplay simulation
          const steps = curSpeed === 2 ? 2 : 1;
          for (let s = 0; s < steps; s++) {
            const newly = stepSimulation(sim, rawDt, totals);
            if (newly.length > 0) {
              propsRef.current.onAchievementsUnlocked(newly);
            }
          }
          syncTowers();
          syncVisualEntities(rawDt * curSpeed, sim);

          if (sim.outcome !== 'ongoing' && lastReportedOutcome === 'ongoing') {
            lastReportedOutcome = sim.outcome;
            propsRef.current.onOutcome(sim.outcome);
          } else if (sim.outcome === 'ongoing') {
            lastReportedOutcome = 'ongoing';
          }
        } else {
          // Paused or Gameover: reset outcome tracker if restarted
          if (sim.outcome === 'ongoing') {
            lastReportedOutcome = 'ongoing';
          }
        }

        // Range ring & green blurred pad/tower highlight feedback
        const selTower = selTowerUid ? sim.towers.find((t) => t.uid === selTowerUid) : null;
        const hovTower = hoveredTowerUid ? sim.towers.find((t) => t.uid === hoveredTowerUid) : null;
        const activeTower = hovTower ?? selTower;
        if (selTower) {
          const stats = getTowerStats(selTower);
          rangeRing.visible = true;
          rangeRing.position.set(selTower.x, 0.09, selTower.z);
          rangeRing.scale.setScalar(stats.range);
          padHighlight.visible = true;
          padHighlight.position.set((activeTower ?? selTower).x, 0.075, (activeTower ?? selTower).z);
        } else if (hovTower) {
          padHighlight.visible = true;
          padHighlight.position.set(hovTower.x, 0.075, hovTower.z);
          rangeRing.visible = false;
        } else {
          const previewPadId = hoveredPadId ?? selPadId;
          const pad = previewPadId ? sim.level.buildPads.find((p) => p.id === previewPadId) : null;
          if (pad && !sim.towers.some((t) => t.padId === pad.id)) {
            padHighlight.visible = true;
            padHighlight.position.set(pad.x, 0.075, pad.z);
            if (shopId) {
              rangeRing.visible = true;
              rangeRing.position.set(pad.x, 0.09, pad.z);
              rangeRing.scale.setScalar(TOWERS[shopId].tiers[0].range);
            } else {
              rangeRing.visible = false;
            }
          } else {
            padHighlight.visible = false;
            rangeRing.visible = false;
          }
        }

        controls.update();

        // Subtle trauma camera shake
        if (sim.cameraTrauma > 0.01 && curPhase === 'playing') {
          const shake = sim.cameraTrauma * sim.cameraTrauma * 0.35;
          camera.position.x += (Math.random() - 0.5) * shake;
          camera.position.y += (Math.random() - 0.5) * shake;
        }
      }

      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
      syncSelectedScreenPos();

      // Throttled HUD state sync (<= 10Hz)
      hudSyncAccum += rawDt;
      if (hudSyncAccum >= 0.1) {
        hudSyncAccum = 0;
        const boss = sim.enemies.find((e) => e.isBoss && !e.dead);
        const curWave = sim.level.waves[Math.min(sim.waveIndex, sim.level.waves.length - 1)];
        propsRef.current.onHudSync({
          gold: Math.round(sim.gold),
          lives: Math.round(sim.lives),
          maxLives: sim.maxLives,
          score: Math.round(sim.score),
          waveIndex: sim.waveIndex,
          totalWaves: sim.level.waves.length,
          waveActive: sim.waveActive,
          waveName: curWave?.name ?? '',
          isBossWave: Boolean(curWave?.isBossWave),
          activeBoss: boss
            ? {
                name: boss.name,
                hp: Math.round(boss.hp),
                maxHp: boss.maxHp,
                shielded: boss.shieldActiveTimer > 0,
              }
            : null,
          enemiesRemaining: sim.enemies.length + sim.spawnQueue.length,
          selectedTowerUid: propsRef.current.selectedTowerUid,
          selectedPadId: propsRef.current.selectedPadId,
        });
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      controls.dispose();
      rangeRingGeo.dispose();
      rangeRingMat.dispose();
      padHighlightGeo.dispose();
      padHighlightMat.dispose();
      hoverGlowTex.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      beamGeo.dispose();
      sharedProjGeos.bolt.dispose();
      sharedProjGeos.shell.dispose();
      sharedProjGeos.frost.dispose();
      hpBgGeo.dispose();
      hpBgMat.dispose();
      hpFillGeo.dispose();
      if (paperPass) paperPass.dispose();
      if (composer) composer.dispose();
      assets.dispose();
      textures.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // Mount WebGLRenderer once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={mountRef}
      data-testid="game-canvas-container"
      className="fixed inset-0 w-full h-full overflow-hidden"
    />
  );
};
