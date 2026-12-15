import * as THREE from 'three';
import type { EnemyTypeId, TowerTypeId } from '../game/types';
import type { GameTexturePack } from './textures';

export interface SharedModelAssets {
  stoneMat: THREE.MeshToonMaterial;
  darkStoneMat: THREE.MeshToonMaterial;
  slateStoneMat: THREE.MeshToonMaterial;
  frostRuneMat: THREE.MeshToonMaterial;
  plasterMat: THREE.MeshToonMaterial;
  ivoryMat: THREE.MeshToonMaterial;
  rockMat: THREE.MeshToonMaterial;
  woodMat: THREE.MeshToonMaterial;
  darkWoodMat: THREE.MeshToonMaterial;
  ironMat: THREE.MeshToonMaterial;
  darkIronMat: THREE.MeshToonMaterial;
  steelMat: THREE.MeshToonMaterial;
  goldMat: THREE.MeshToonMaterial;
  copperMat: THREE.MeshToonMaterial;
  bronzeMat: THREE.MeshToonMaterial;
  frostMat: THREE.MeshToonMaterial;
  iceGlowMat: THREE.MeshToonMaterial;
  cyanPlasmaMat: THREE.MeshToonMaterial;
  emberMat: THREE.MeshToonMaterial;
  sunCoreMat: THREE.MeshToonMaterial;
  royalBlueMat: THREE.MeshToonMaterial;
  crimsonMat: THREE.MeshToonMaterial;
  parchmentMat: THREE.MeshToonMaterial;
  goblinSkinMat: THREE.MeshToonMaterial;
  goblinCloakMat: THREE.MeshToonMaterial;
  leatherMat: THREE.MeshToonMaterial;
  humanSkinMat: THREE.MeshToonMaterial;
  beardMat: THREE.MeshToonMaterial;
  boneMat: THREE.MeshToonMaterial;
  shamanOrbMat: THREE.MeshToonMaterial;
  magentaVialMat: THREE.MeshToonMaterial;
  drakeBlueMat: THREE.MeshToonMaterial;
  drakeBellyMat: THREE.MeshToonMaterial;
  drakeWingMat: THREE.MeshToonMaterial;
  overlordArmorMat: THREE.MeshToonMaterial;
  obsidianArmorMat: THREE.MeshToonMaterial;
  colossusShieldMat: THREE.MeshBasicMaterial;
  overlordShieldMat: THREE.MeshBasicMaterial;
  portalGreenMat: THREE.MeshToonMaterial;
  portalObsidianMat: THREE.MeshToonMaterial;
  treeCanopyMats: THREE.MeshToonMaterial[];
  obsidianCanopyMats: THREE.MeshToonMaterial[];
  treeSpriteMats: { mat: THREE.SpriteMaterial; baseWidth: number; baseHeight: number; shadowScale: number }[];
  obsidianTreeSpriteMats: { mat: THREE.SpriteMaterial; baseWidth: number; baseHeight: number; shadowScale: number }[];
  contactShadowMat: THREE.MeshBasicMaterial;
  contactShadowGeo: THREE.PlaneGeometry;
  inkOutlineMat: THREE.ShaderMaterial;
  inkOutlineThinMat: THREE.ShaderMaterial;
  inkLineMat: THREE.LineBasicMaterial;
  setOutlineResolution: (width: number, height: number) => void;
  getSmoothOutlineGeo: (geo: THREE.BufferGeometry) => THREE.BufferGeometry;
  getCreaseGeo: (geo: THREE.BufferGeometry, thresholdDeg?: number) => THREE.BufferGeometry;
  toonGradient: THREE.DataTexture;
  dispose: () => void;
}

const noopRaycast = () => {};

const WORLD_BORDER_FOG_CALC_GLSL = `
  vec2 bfQ = abs(vBorderFogXZ) - vec2(15.6, 10.6);
  float bfDist = length(max(bfQ, 0.0)) + min(max(bfQ.x, bfQ.y), 0.0);
  float bfWave = 0.6 * sin(vBorderFogXZ.x * 0.23 + 0.4) * cos(vBorderFogXZ.y * 0.27 - 0.3);
  float fogFactor = smoothstep(0.9, 13.5, bfDist + bfWave);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);
`;

export function applyWorldBorderFog<T extends THREE.Material & { fog?: boolean }>(
  mat: T,
  isSprite = false,
): T {
  mat.fog = true;
  mat.customProgramCacheKey = () =>
    isSprite ? 'world_border_fog_sprite_v1' : 'world_border_fog_mesh_v1';
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <fog_pars_vertex>',
        `#ifdef USE_FOG
          varying vec2 vBorderFogXZ;
        #endif`,
      )
      .replace(
        '#include <fog_vertex>',
        isSprite
          ? `#ifdef USE_FOG
              vBorderFogXZ = modelMatrix[ 3 ].xz;
            #endif`
          : `#ifdef USE_FOG
              vec4 bfWorldPos = vec4( transformed, 1.0 );
              #ifdef USE_BATCHING
                bfWorldPos = batchingMatrix * bfWorldPos;
              #endif
              #ifdef USE_INSTANCING
                bfWorldPos = instanceMatrix * bfWorldPos;
              #endif
              bfWorldPos = modelMatrix * bfWorldPos;
              vBorderFogXZ = bfWorldPos.xz;
            #endif`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <fog_pars_fragment>',
        `#ifdef USE_FOG
          uniform vec3 fogColor;
          varying vec2 vBorderFogXZ;
        #endif`,
      )
      .replace(
        '#include <fog_fragment>',
        `#ifdef USE_FOG
          ${WORLD_BORDER_FOG_CALC_GLSL}
        #endif`,
      );
  };
  return mat;
}

function createInkOutlineMaterial(
  resolution: THREE.Vector2,
  thicknessPx: number,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...THREE.UniformsLib.fog,
      uInkColor: { value: new THREE.Color(0x1f1b18) },
      uResolution: { value: resolution },
      uOutlinePx: { value: thicknessPx },
    },
    vertexShader: `
      attribute vec3 aSmoothNormal;
      uniform vec2 uResolution;
      uniform float uOutlinePx;
      #ifdef USE_FOG
        varying vec2 vBorderFogXZ;
      #endif
      void main() {
        #ifdef USE_FOG
          vBorderFogXZ = (modelMatrix * vec4(position, 1.0)).xz;
        #endif
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vec4 clipPos = projectionMatrix * mvPosition;
        vec3 viewNorm = normalize(normalMatrix * aSmoothNormal);
        vec2 clipNorm = (mat3(projectionMatrix) * viewNorm).xy;
        float len = length(clipNorm);
        if (len > 1e-5) {
          clipPos.xy += (clipNorm / len) * uOutlinePx * (2.0 / uResolution) * clipPos.w;
        }
        gl_Position = clipPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uInkColor;
      #ifdef USE_FOG
        uniform vec3 fogColor;
        varying vec2 vBorderFogXZ;
      #endif
      void main() {
        gl_FragColor = vec4(uInkColor, 1.0);
        #ifdef USE_FOG
          ${WORLD_BORDER_FOG_CALC_GLSL}
        #endif
      }
    `,
    side: THREE.BackSide,
    depthWrite: true,
    fog: true,
  });
}

function buildSmoothOutlineGeometry(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = geo.clone();
  if (!out.getAttribute('normal')) {
    out.computeVertexNormals();
  }
  const pos = out.getAttribute('position');
  const norm = out.getAttribute('normal');
  const sums = new Map<string, [number, number, number]>();

  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * 1000)}_${Math.round(pos.getY(i) * 1000)}_${Math.round(pos.getZ(i) * 1000)}`;
    const acc = sums.get(key);
    const nx = norm.getX(i);
    const ny = norm.getY(i);
    const nz = norm.getZ(i);
    if (acc) {
      acc[0] += nx;
      acc[1] += ny;
      acc[2] += nz;
    } else {
      sums.set(key, [nx, ny, nz]);
    }
  }

  const smoothArr = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * 1000)}_${Math.round(pos.getY(i) * 1000)}_${Math.round(pos.getZ(i) * 1000)}`;
    const acc = sums.get(key)!;
    const len = Math.hypot(acc[0], acc[1], acc[2]) || 1;
    smoothArr[i * 3] = acc[0] / len;
    smoothArr[i * 3 + 1] = acc[1] / len;
    smoothArr[i * 3 + 2] = acc[2] / len;
  }

  out.setAttribute('aSmoothNormal', new THREE.BufferAttribute(smoothArr, 3));
  out.deleteAttribute('uv');
  return out;
}

export function createSharedModelAssets(
  textures: GameTexturePack,
  _isSoftwareGl: boolean,
): SharedModelAssets {
  const grad = textures.toonGradient;
  const trackedMats: THREE.Material[] = [];
  const track = <T extends THREE.Material>(m: T): T => {
    if (!(m instanceof THREE.ShaderMaterial)) {
      applyWorldBorderFog(m, m instanceof THREE.SpriteMaterial);
    }
    trackedMats.push(m);
    return m;
  };
  const outlineResolution = new THREE.Vector2(1280, 720);
  const smoothOutlineCache = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
  const creaseCache = new Map<string, THREE.BufferGeometry>();
  const creaseSourceIds = new WeakMap<THREE.BufferGeometry, number>();
  let nextGeoId = 1;

  const stoneMat = track(
    new THREE.MeshToonMaterial({
      color: 0xf6f8fb,
      map: textures.stoneMap,
      gradientMap: grad,
    }),
  );

  const darkStoneMat = track(
    new THREE.MeshToonMaterial({
      color: 0x828b99,
      gradientMap: grad,
    }),
  );

  const slateStoneMat = track(
    new THREE.MeshToonMaterial({
      color: 0x7b8ca4,
      gradientMap: grad,
    }),
  );

  const frostRuneMat = track(
    new THREE.MeshToonMaterial({
      color: 0xffffff,
      map: textures.frostRuneMap,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.16,
      gradientMap: grad,
    }),
  );

  const plasterMat = track(
    new THREE.MeshToonMaterial({
      color: 0xffffff,
      map: textures.plasterStoneMap,
      gradientMap: grad,
    }),
  );

  const ivoryMat = track(
    new THREE.MeshToonMaterial({
      color: 0xf7f0dd,
      gradientMap: grad,
    }),
  );

  const rockMat = track(
    new THREE.MeshToonMaterial({
      color: 0xd9dee7,
      gradientMap: grad,
    }),
  );

  const woodMat = track(
    new THREE.MeshToonMaterial({
      color: 0xffffff,
      map: textures.woodMap,
      gradientMap: grad,
    }),
  );

  const darkWoodMat = track(
    new THREE.MeshToonMaterial({
      color: 0x8d5e37,
      gradientMap: grad,
    }),
  );

  const ironMat = track(
    new THREE.MeshToonMaterial({
      color: 0x8794a6,
      gradientMap: grad,
    }),
  );

  const darkIronMat = track(
    new THREE.MeshToonMaterial({
      color: 0x3b424c,
      gradientMap: grad,
    }),
  );

  const steelMat = track(
    new THREE.MeshToonMaterial({
      color: 0xb9c4d1,
      gradientMap: grad,
    }),
  );

  const goldMat = track(
    new THREE.MeshToonMaterial({
      color: 0xf5c44c,
      emissive: 0x7a5108,
      emissiveIntensity: 0.22,
      gradientMap: grad,
    }),
  );

  const copperMat = track(
    new THREE.MeshToonMaterial({
      color: 0xd97b43,
      gradientMap: grad,
    }),
  );

  const bronzeMat = track(
    new THREE.MeshToonMaterial({
      color: 0x8d6e52,
      gradientMap: grad,
    }),
  );

  const frostMat = track(
    new THREE.MeshToonMaterial({
      color: 0x7ce6ff,
      emissive: 0x1ca3e8,
      emissiveIntensity: 0.56,
      transparent: true,
      opacity: 0.92,
      gradientMap: grad,
    }),
  );

  const iceGlowMat = track(
    new THREE.MeshToonMaterial({
      color: 0xb8f5ff,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.85,
      gradientMap: grad,
    }),
  );

  const cyanPlasmaMat = track(
    new THREE.MeshToonMaterial({
      color: 0x99f6ff,
      emissive: 0x22d3ee,
      emissiveIntensity: 0.95,
      gradientMap: grad,
    }),
  );

  const emberMat = track(
    new THREE.MeshToonMaterial({
      color: 0xff7733,
      emissive: 0xff4508,
      emissiveIntensity: 0.88,
      gradientMap: grad,
    }),
  );

  const sunCoreMat = track(
    new THREE.MeshToonMaterial({
      color: 0xfff3a8,
      emissive: 0xfbbf24,
      emissiveIntensity: 1.0,
      gradientMap: grad,
    }),
  );

  const royalBlueMat = track(
    new THREE.MeshToonMaterial({
      color: 0x569ae8,
      gradientMap: grad,
    }),
  );

  const crimsonMat = track(
    new THREE.MeshToonMaterial({
      color: 0xc93838,
      gradientMap: grad,
    }),
  );

  const parchmentMat = track(
    new THREE.MeshToonMaterial({
      color: 0xf7eed4,
      gradientMap: grad,
    }),
  );

  const goblinSkinMat = track(
    new THREE.MeshToonMaterial({
      color: 0x7bc242,
      gradientMap: grad,
    }),
  );

  const goblinCloakMat = track(
    new THREE.MeshToonMaterial({
      color: 0x3b7a2c,
      gradientMap: grad,
    }),
  );

  const leatherMat = track(
    new THREE.MeshToonMaterial({
      color: 0x7c4f2b,
      gradientMap: grad,
    }),
  );

  const humanSkinMat = track(
    new THREE.MeshToonMaterial({
      color: 0xe8b288,
      gradientMap: grad,
    }),
  );

  const beardMat = track(
    new THREE.MeshToonMaterial({
      color: 0x573722,
      gradientMap: grad,
    }),
  );

  const boneMat = track(
    new THREE.MeshToonMaterial({
      color: 0xefe7d1,
      gradientMap: grad,
    }),
  );

  const shamanOrbMat = track(
    new THREE.MeshToonMaterial({
      color: 0x76ff8c,
      emissive: 0x22c55e,
      emissiveIntensity: 0.95,
      gradientMap: grad,
    }),
  );

  const magentaVialMat = track(
    new THREE.MeshToonMaterial({
      color: 0xe855c4,
      emissive: 0xc026d3,
      emissiveIntensity: 0.65,
      gradientMap: grad,
    }),
  );

  const drakeBlueMat = track(
    new THREE.MeshToonMaterial({
      color: 0x2f8ab8,
      gradientMap: grad,
    }),
  );

  const drakeBellyMat = track(
    new THREE.MeshToonMaterial({
      color: 0xe6cb8f,
      gradientMap: grad,
    }),
  );

  const drakeWingMat = track(
    new THREE.MeshToonMaterial({
      color: 0xd9b98b,
      side: THREE.DoubleSide,
      gradientMap: grad,
    }),
  );

  const overlordArmorMat = track(
    new THREE.MeshToonMaterial({
      color: 0xffffff,
      map: textures.overlordArmorMap,
      emissive: 0xb8330a,
      emissiveIntensity: 0.28,
      gradientMap: grad,
    }),
  );

  const obsidianArmorMat = track(
    new THREE.MeshToonMaterial({
      color: 0x322b33,
      gradientMap: grad,
    }),
  );

  const colossusShieldMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x5ec8ff,
      transparent: true,
      opacity: 0.28,
      wireframe: true,
    }),
  );

  const overlordShieldMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xff6b4a,
      transparent: true,
      opacity: 0.3,
      wireframe: true,
    }),
  );

  const portalGreenMat = track(
    new THREE.MeshToonMaterial({
      color: 0xa855f7,
      emissive: 0x7e22ce,
      emissiveIntensity: 0.95,
      gradientMap: grad,
    }),
  );

  const portalObsidianMat = track(
    new THREE.MeshToonMaterial({
      color: 0xff6b33,
      emissive: 0xea380c,
      emissiveIntensity: 0.95,
      gradientMap: grad,
    }),
  );

  const treeCanopyMats = [0xa4d960, 0xb5e674, 0x92cc50, 0xc3ec86].map((c) =>
    track(
      new THREE.MeshToonMaterial({
        color: c,
        map: textures.foliageMap,
        gradientMap: grad,
      }),
    ),
  );

  const obsidianCanopyMats = [0x7e6b90, 0x8f7ba2, 0x6b5a7c, 0x9b88af].map((c) =>
    track(
      new THREE.MeshToonMaterial({
        color: c,
        map: textures.foliageMap,
        gradientMap: grad,
      }),
    ),
  );

  const contactShadowMat = track(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    }),
  );

  const treeSpriteMats = textures.treeSprites.map((entry) => ({
    mat: track(
      new THREE.SpriteMaterial({
        map: entry.texture,
        color: 0xffffff,
        transparent: true,
        alphaTest: 0.14,
        depthWrite: true,
        fog: true,
      }),
    ),
    baseWidth: entry.baseWidth,
    baseHeight: entry.baseHeight,
    shadowScale: entry.shadowScale,
  }));

  const obsidianTreeSpriteMats = textures.treeSprites.map((entry) => ({
    mat: track(
      new THREE.SpriteMaterial({
        map: entry.texture,
        color: 0x8e7aa0,
        transparent: true,
        alphaTest: 0.14,
        depthWrite: true,
        fog: true,
      }),
    ),
    baseWidth: entry.baseWidth,
    baseHeight: entry.baseHeight,
    shadowScale: entry.shadowScale,
  }));

  const inkOutlineMat = track(createInkOutlineMaterial(outlineResolution, 1.95));
  const inkOutlineThinMat = track(createInkOutlineMaterial(outlineResolution, 1.35));
  const inkLineMat = track(
    new THREE.LineBasicMaterial({
      color: 0x24201c,
      transparent: true,
      opacity: 0.72,
    }),
  );

  const contactShadowGeo = new THREE.PlaneGeometry(1.4, 1.4);

  const getSmoothOutlineGeo = (geo: THREE.BufferGeometry): THREE.BufferGeometry => {
    let cached = smoothOutlineCache.get(geo);
    if (!cached) {
      cached = buildSmoothOutlineGeometry(geo);
      smoothOutlineCache.set(geo, cached);
    }
    return cached;
  };

  const getCreaseGeo = (geo: THREE.BufferGeometry, thresholdDeg = 35): THREE.BufferGeometry => {
    let gid = creaseSourceIds.get(geo);
    if (!gid) {
      gid = nextGeoId++;
      creaseSourceIds.set(geo, gid);
    }
    const key = `${gid}_${thresholdDeg}`;
    let cached = creaseCache.get(key);
    if (!cached) {
      cached = new THREE.EdgesGeometry(geo, thresholdDeg);
      creaseCache.set(key, cached);
    }
    return cached;
  };

  return {
    stoneMat,
    darkStoneMat,
    slateStoneMat,
    frostRuneMat,
    plasterMat,
    ivoryMat,
    rockMat,
    woodMat,
    darkWoodMat,
    ironMat,
    darkIronMat,
    steelMat,
    goldMat,
    copperMat,
    bronzeMat,
    frostMat,
    iceGlowMat,
    cyanPlasmaMat,
    emberMat,
    sunCoreMat,
    royalBlueMat,
    crimsonMat,
    parchmentMat,
    goblinSkinMat,
    goblinCloakMat,
    leatherMat,
    humanSkinMat,
    beardMat,
    boneMat,
    shamanOrbMat,
    magentaVialMat,
    drakeBlueMat,
    drakeBellyMat,
    drakeWingMat,
    overlordArmorMat,
    obsidianArmorMat,
    colossusShieldMat,
    overlordShieldMat,
    portalGreenMat,
    portalObsidianMat,
    treeCanopyMats,
    obsidianCanopyMats,
    treeSpriteMats,
    obsidianTreeSpriteMats,
    contactShadowMat,
    contactShadowGeo,
    inkOutlineMat,
    inkOutlineThinMat,
    inkLineMat,
    setOutlineResolution: (width: number, height: number) => {
      outlineResolution.set(Math.max(1, width), Math.max(1, height));
    },
    getSmoothOutlineGeo,
    getCreaseGeo,
    toonGradient: grad,
    dispose: () => {
      for (const m of trackedMats) m.dispose();
      contactShadowGeo.dispose();
      for (const g of smoothOutlineCache.values()) g.dispose();
      for (const g of creaseCache.values()) g.dispose();
      smoothOutlineCache.clear();
      creaseCache.clear();
    },
  };
}

function addShadows(root: THREE.Object3D, castShadow: boolean) {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = castShadow;
      obj.receiveShadow = true;
    }
  });
}

export function addSketchOutlines(
  root: THREE.Object3D,
  assets: SharedModelAssets,
  options: { thin?: boolean; creases?: boolean } = {},
) {
  const { thin = false, creases = true } = options;
  const meshes: THREE.Mesh[] = [];
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      meshes.push(obj as THREE.Mesh);
    }
  });

  const outlineMat = thin ? assets.inkOutlineThinMat : assets.inkOutlineMat;

  for (const mesh of meshes) {
    if (!mesh.visible) continue;
    if (
      mesh.material === assets.contactShadowMat ||
      mesh.material === assets.colossusShieldMat ||
      mesh.material === assets.overlordShieldMat
    ) {
      continue;
    }
    const geo = mesh.geometry;
    if (!geo) continue;
    if (!geo.boundingSphere) geo.computeBoundingSphere();
    if (geo.boundingSphere && geo.boundingSphere.radius < 0.075) continue;

    if (geo.type === 'ShapeGeometry') {
      const edgeGeo = assets.getCreaseGeo(geo, 1);
      const lines = new THREE.LineSegments(edgeGeo, assets.inkLineMat);
      lines.raycast = noopRaycast;
      lines.castShadow = false;
      lines.receiveShadow = false;
      mesh.add(lines);
      continue;
    }

    const outlineMesh = new THREE.Mesh(assets.getSmoothOutlineGeo(geo), outlineMat);
    outlineMesh.castShadow = false;
    outlineMesh.receiveShadow = false;
    outlineMesh.raycast = noopRaycast;
    mesh.add(outlineMesh);

    if (
      creases &&
      geo.type !== 'SphereGeometry' &&
      geo.type !== 'TorusGeometry' &&
      geo.type !== 'IcosahedronGeometry'
    ) {
      const edgeGeo = assets.getCreaseGeo(geo, 35);
      if (edgeGeo.attributes.position && edgeGeo.attributes.position.count > 0) {
        const lines = new THREE.LineSegments(edgeGeo, assets.inkLineMat);
        lines.scale.setScalar(1.002);
        lines.raycast = noopRaycast;
        lines.castShadow = false;
        lines.receiveShadow = false;
        mesh.add(lines);
      }
    }
  }
}

function makeShieldShape(w: number, h: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-w * 0.5, h * 0.48);
  s.lineTo(0, h * 0.54);
  s.lineTo(w * 0.5, h * 0.48);
  s.lineTo(w * 0.44, -h * 0.14);
  s.lineTo(0, -h * 0.54);
  s.lineTo(-w * 0.44, -h * 0.14);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

/**
 * Iconic Kingdom Rush wooden signpost standing on empty build clearings.
 */
export function buildPadSignpost(
  assets: SharedModelAssets,
  castShadow: boolean,
): THREE.Group {
  const group = new THREE.Group();

  const shadowDisc = new THREE.Mesh(assets.contactShadowGeo, assets.contactShadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.01;
  shadowDisc.scale.set(0.65, 0.65, 1);
  group.add(shadowDisc);

  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.08, 0.58, 6),
    assets.woodMat,
  );
  post.position.y = 0.29;
  group.add(post);

  const boardFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.42, 0.09),
    assets.woodMat,
  );
  boardFrame.position.set(0, 0.62, 0);
  boardFrame.rotation.x = -0.18;
  group.add(boardFrame);

  const boardFace = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.32, 0.105),
    assets.parchmentMat,
  );
  boardFace.position.set(0, 0.62, 0);
  boardFace.rotation.x = -0.18;
  group.add(boardFace);

  const tBarTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.06, 0.12),
    assets.darkStoneMat,
  );
  tBarTop.position.set(0, 0.68, 0.01);
  tBarTop.rotation.x = -0.18;
  group.add(tBarTop);

  const tBarStem = new THREE.Mesh(
    new THREE.BoxGeometry(0.07, 0.16, 0.12),
    assets.darkStoneMat,
  );
  tBarStem.position.set(0, 0.59, -0.005);
  tBarStem.rotation.x = -0.18;
  group.add(tBarStem);

  addShadows(group, castShadow);
  shadowDisc.castShadow = false;
  addSketchOutlines(group, assets, { thin: true, creases: true });
  return group;
}

/**
 * Detailed cartoon 3D Tower models matching the 5 reference Defensive Towers (pivot y = 0, aim +Z).
 */
export function buildTowerModel(
  typeId: TowerTypeId,
  tier: 1 | 2 | 3,
  assets: SharedModelAssets,
  castShadow: boolean,
): THREE.Group {
  const group = new THREE.Group();
  const turret = new THREE.Group();
  group.userData.turret = turret;
  const tierLift = (tier - 1) * 0.12;

  if (typeId === 'crossbow') {
    // 1. Stone corner blocks & stepped foundation
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.24, 1.42), assets.stoneMat);
    plinth.position.y = 0.12;
    group.add(plinth);

    const blockGeo = new THREE.BoxGeometry(0.26, 0.26, 0.26);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const blk = new THREE.Mesh(blockGeo, assets.stoneMat);
        blk.position.set(sx * 0.66, 0.26, sz * 0.66);
        group.add(blk);
      }
    }

    // 2. Tapered timber-framed cream plaster tower body
    const bodyH = 1.06 + tierLift;
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.86, bodyH, 4),
      assets.plasterMat,
    );
    body.rotation.y = Math.PI / 4;
    body.position.y = 0.24 + bodyH / 2;
    group.add(body);

    // Corner timber beams leaning with the taper
    const beamGeo = new THREE.BoxGeometry(0.14, bodyH + 0.08, 0.14);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const beam = new THREE.Mesh(beamGeo, assets.darkWoodMat);
        beam.position.set(sx * 0.54, 0.24 + bodyH / 2, sz * 0.54);
        beam.rotation.z = sx * 0.11;
        beam.rotation.x = -sz * 0.11;
        group.add(beam);
      }
    }

    // Horizontal timber mid-band
    const midBand = new THREE.Mesh(
      new THREE.BoxGeometry(1.16, 0.1, 1.16),
      assets.woodMat,
    );
    midBand.position.y = 0.72 + tierLift * 0.5;
    group.add(midBand);

    // Base arched wooden door on +Z face & wooden ladder on -X/+Z
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.48, 0.12), assets.darkStoneMat);
    doorFrame.position.set(0, 0.4, 0.57);
    group.add(doorFrame);
    const doorWood = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.14), assets.woodMat);
    doorWood.position.set(0, 0.38, 0.58);
    group.add(doorWood);

    // Wooden ladder propped on left-front wall
    const ladder = new THREE.Group();
    ladder.position.set(-0.56, 0.42, 0.48);
    ladder.rotation.x = -0.22;
    ladder.rotation.y = -0.25;
    const railGeo = new THREE.BoxGeometry(0.04, 0.68, 0.04);
    const railL = new THREE.Mesh(railGeo, assets.darkWoodMat);
    railL.position.x = -0.1;
    const railR = new THREE.Mesh(railGeo, assets.darkWoodMat);
    railR.position.x = 0.1;
    ladder.add(railL, railR);
    for (let r = -2; r <= 2; r++) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.035, 0.035), assets.woodMat);
      rung.position.y = r * 0.12;
      ladder.add(rung);
    }
    group.add(ladder);

    // Glowing yellow-orange arrow slits on upper walls
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.06), assets.sunCoreMat);
      slit.position.set(Math.sin(a) * 0.55, 0.96 + tierLift * 0.7, Math.cos(a) * 0.55);
      slit.rotation.y = a;
      group.add(slit);
    }

    // 3. Wide planked wooden top deck + crenellated wooden railing
    const deckY = 1.32 + tierLift;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.14, 1.36), assets.woodMat);
    deck.position.y = deckY;
    group.add(deck);

    const railMat = tier === 3 ? assets.goldMat : assets.darkWoodMat;
    const postGeo = new THREE.BoxGeometry(0.11, 0.26, 0.11);
    for (const sx of [-1, 0, 1]) {
      for (const sz of [-1, 0, 1]) {
        if (sx === 0 && sz === 0) continue;
        const p = new THREE.Mesh(postGeo, railMat);
        p.position.set(sx * 0.6, deckY + 0.14, sz * 0.6);
        group.add(p);
      }
    }
    const topRailF = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.06, 0.08), assets.woodMat);
    topRailF.position.set(0, deckY + 0.25, 0.6);
    const topRailB = topRailF.clone();
    topRailB.position.z = -0.6;
    const topRailL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 1.32), assets.woodMat);
    topRailL.position.set(-0.6, deckY + 0.25, 0);
    const topRailR = topRailL.clone();
    topRailR.position.x = 0.6;
    group.add(topRailF, topRailB, topRailL, topRailR);

    // 4. Heavy Crossbow Turret (aims +Z)
    const swivel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.38, 0.14, 10),
      tier >= 2 ? assets.ironMat : assets.darkWoodMat,
    );
    swivel.position.y = 0.05;
    turret.add(swivel);

    const cheekL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.28, 0.34), assets.darkWoodMat);
    cheekL.position.set(-0.12, 0.2, 0);
    const cheekR = cheekL.clone();
    cheekR.position.x = 0.12;
    turret.add(cheekL, cheekR);

    // Main grooved crossbow stock
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.96), assets.woodMat);
    stock.position.set(0, 0.3, 0.12);
    turret.add(stock);

    // Iron bracket nose
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.17, 0.18), assets.steelMat);
    nose.position.set(0, 0.3, 0.54);
    turret.add(nose);

    // Swept laminated bow limbs
    const limbMat = tier === 3 ? assets.goldMat : tier === 2 ? assets.steelMat : assets.darkWoodMat;
    const limbL = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.09, 0.11), limbMat);
    limbL.position.set(-0.3, 0.3, 0.44);
    limbL.rotation.y = 0.38;
    const limbR = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.09, 0.11), limbMat);
    limbR.position.set(0.3, 0.3, 0.44);
    limbR.rotation.y = -0.38;
    turret.add(limbL, limbR);

    // Taut bowstring lines back to latch
    const strL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.68), assets.parchmentMat);
    strL.position.set(-0.28, 0.32, 0.08);
    strL.rotation.y = 0.72;
    const strR = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.68), assets.parchmentMat);
    strR.position.set(0.28, 0.32, 0.08);
    strR.rotation.y = -0.72;
    turret.add(strL, strR);

    // Crank wheel on side
    const crank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.13, 0.06, 10),
      tier === 3 ? assets.goldMat : assets.ironMat,
    );
    crank.rotation.z = Math.PI / 2;
    crank.position.set(0.2, 0.22, -0.15);
    turret.add(crank);

    // Loaded bolt with glowing arrowhead pointing +Z
    const boltShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 6), assets.darkWoodMat);
    boltShaft.rotation.x = Math.PI / 2;
    boltShaft.position.set(0, 0.39, 0.24);
    const boltHead = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.24, 4), assets.sunCoreMat);
    boltHead.rotation.x = Math.PI / 2;
    boltHead.position.set(0, 0.39, 0.68);
    turret.add(boltShaft, boltHead);

    if (tier === 3) {
      const upperLimb = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.07, 0.09), assets.goldMat);
      upperLimb.position.set(0, 0.41, 0.38);
      turret.add(upperLimb);
    }

    turret.position.y = deckY + 0.08;
    group.add(turret);
  } else if (typeId === 'mortar') {
    // 1. Heavy square stone bunker with wooden corner posts & crenellated parapet
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.22, 1.74), assets.darkStoneMat);
    plinth.position.y = 0.11;
    group.add(plinth);

    const bunkerH = 0.76 + tierLift * 0.7;
    const bunker = new THREE.Mesh(
      new THREE.BoxGeometry(1.48, bunkerH, 1.48),
      assets.stoneMat,
    );
    bunker.position.y = 0.22 + bunkerH / 2;
    group.add(bunker);

    // 4 Corner wooden beams + upper stone battlements
    const cornerGeo = new THREE.BoxGeometry(0.18, bunkerH + 0.08, 0.18);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(cornerGeo, assets.woodMat);
        post.position.set(sx * 0.69, 0.22 + bunkerH / 2, sz * 0.69);
        group.add(post);
      }
    }

    const parapetY = 0.22 + bunkerH;
    const merlonGeo = new THREE.BoxGeometry(0.32, 0.22, 0.22);
    for (const sx of [-0.55, 0, 0.55]) {
      const mF = new THREE.Mesh(merlonGeo, assets.stoneMat);
      mF.position.set(sx, parapetY + 0.1, 0.68);
      const mB = mF.clone();
      mB.position.z = -0.68;
      group.add(mF, mB);
    }
    const sideMerlonGeo = new THREE.BoxGeometry(0.22, 0.22, 0.32);
    for (const sz of [-0.55, 0, 0.55]) {
      const mL = new THREE.Mesh(sideMerlonGeo, assets.stoneMat);
      mL.position.set(-0.68, parapetY + 0.1, sz);
      const mR = mL.clone();
      mR.position.x = 0.68;
      group.add(mL, mR);
    }

    // Front arched wooden/iron bunker door
    const archTrim = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.52, 0.16), assets.darkStoneMat);
    archTrim.position.set(0, 0.44, 0.73);
    const doorWood = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.18), assets.darkWoodMat);
    doorWood.position.set(0, 0.41, 0.74);
    group.add(archTrim, doorWood);

    // Decorative side iron gear
    const sideGear = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.08, 8),
      tier === 3 ? assets.goldMat : assets.ironMat,
    );
    sideGear.rotation.z = Math.PI / 2;
    sideGear.position.set(-0.77, 0.64, 0);
    group.add(sideGear);

    // 2 Wooden barrels on front-left & stacked dark cannonballs on front-right
    for (let b = 0; b < 2; b++) {
      const barrelProp = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.15, 0.34, 8),
        assets.woodMat,
      );
      barrelProp.position.set(-0.72 + b * 0.26, 0.36, 0.86);
      group.add(barrelProp);
    }
    const ballGeo = new THREE.SphereGeometry(0.11, 10, 8);
    const ballOffsets = [
      [0.56, 0.29, 0.86],
      [0.78, 0.29, 0.86],
      [0.67, 0.29, 0.68],
      [0.67, 0.47, 0.79],
    ];
    for (const [bx, by, bz] of ballOffsets) {
      const cb = new THREE.Mesh(ballGeo, assets.darkIronMat);
      cb.position.set(bx, by, bz);
      group.add(cb);
    }

    // 3. Heavy Mortar Cradle & Lathe Barrel (aims +Z)
    const cradleBase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 0.68), assets.darkWoodMat);
    cradleBase.position.y = 0.04;
    turret.add(cradleBase);

    const cheekL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.52), assets.woodMat);
    cheekL.position.set(-0.34, 0.22, 0);
    const cheekR = cheekL.clone();
    cheekR.position.x = 0.34;
    turret.add(cheekL, cheekR);

    // Elevation gear cog on side of cradle
    const elevGear = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.08, 10),
      tier >= 2 ? assets.goldMat : assets.ironMat,
    );
    elevGear.rotation.z = Math.PI / 2;
    elevGear.position.set(-0.44, 0.36, -0.08);
    turret.add(elevGear);

    // Thick Lathe iron cannon barrel angled up toward +Z
    const points = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.32, 0.0),
      new THREE.Vector2(0.34, 0.28),
      new THREE.Vector2(0.27, 0.76),
      new THREE.Vector2(0.34, 0.86),
      new THREE.Vector2(0.18, 0.86),
    ];
    const barrel = new THREE.Mesh(new THREE.LatheGeometry(points, 14), assets.darkIronMat);
    barrel.rotation.x = Math.PI / 4 + 0.08;
    barrel.position.set(0, 0.24, -0.06);
    turret.add(barrel);

    // Bronze/Gold barrel bands
    const bandMat = tier >= 2 ? assets.goldMat : assets.copperMat;
    const band1 = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.055, 8, 16), bandMat);
    band1.rotation.x = Math.PI / 4 + 0.08 + Math.PI / 2;
    band1.position.set(0, 0.45, 0.16);
    turret.add(band1);

    if (tier >= 2) {
      const band2 = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.045, 8, 16), assets.goldMat);
      band2.rotation.x = band1.rotation.x;
      band2.position.set(0, 0.62, 0.35);
      turret.add(band2);
    }

    turret.position.y = parapetY + 0.04;
    group.add(turret);
  } else if (typeId === 'frost') {
    // 1. Stepped slate stone plinth + corner buttresses + small base ice shards
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.86, 1.02, 0.34, 8),
      assets.slateStoneMat,
    );
    plinth.position.y = 0.17;
    group.add(plinth);

    const iceSpikeGeo = new THREE.ConeGeometry(0.16, 0.56, 5);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const buttress = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.88, 0.26),
        assets.slateStoneMat,
      );
      buttress.position.set(Math.cos(a) * 0.62, 0.58, Math.sin(a) * 0.62);
      buttress.rotation.y = -a;
      group.add(buttress);

      // Small corner ice crystal cluster
      const shard = new THREE.Mesh(iceSpikeGeo, assets.frostMat);
      shard.position.set(Math.cos(a) * 0.84, 0.32, Math.sin(a) * 0.84);
      shard.rotation.z = -Math.cos(a) * 0.32;
      shard.rotation.x = Math.sin(a) * 0.32;
      group.add(shard);
    }

    // 2. Tapered Runic Pillar with glowing cyan runes on all 4 faces
    const pillarH = 0.96 + tierLift;
    const runePillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.58, 0.74, pillarH, 4),
      assets.frostRuneMat,
    );
    runePillar.rotation.y = Math.PI / 4;
    runePillar.position.y = 0.34 + pillarH / 2;
    group.add(runePillar);

    // Glowing ice gem inset on front face
    const frontGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), assets.iceGlowMat);
    frontGem.scale.set(0.8, 1.3, 0.5);
    frontGem.position.set(0, 1.15 + tierLift, 0.54);
    group.add(frontGem);

    // 3. Glowing icy basin collar + 4 sharp cyan ice claws around rim
    const rimY = 0.34 + pillarH;
    const basinCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.62, 0.18, 8),
      assets.slateStoneMat,
    );
    basinCollar.position.y = rimY + 0.06;
    group.add(basinCollar);

    const pool = new THREE.Mesh(
      new THREE.CylinderGeometry(0.52, 0.52, 0.06, 12),
      assets.iceGlowMat,
    );
    pool.position.y = rimY + 0.15;
    group.add(pool);

    const clawGeo = new THREE.ConeGeometry(0.15, 0.68, 4);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const claw = new THREE.Mesh(clawGeo, assets.frostMat);
      claw.position.set(Math.cos(a) * 0.54, rimY + 0.36, Math.sin(a) * 0.54);
      claw.rotation.z = -Math.cos(a) * 0.22;
      claw.rotation.x = Math.sin(a) * 0.22;
      group.add(claw);
    }

    // 4. Floating faceted cyan crystal spire (rotates gently via userData.crystal)
    const crystalGroup = new THREE.Group();
    crystalGroup.position.y = rimY + 0.78;
    const bodyPrism = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.52 + tierLift * 0.6, 6),
      assets.frostMat,
    );
    const tipTop = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.42, 6), assets.iceGlowMat);
    tipTop.position.y = 0.47 + tierLift * 0.3;
    const tipBot = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.36, 6), assets.frostMat);
    tipBot.rotation.x = Math.PI;
    tipBot.position.y = -0.44 - tierLift * 0.3;
    crystalGroup.add(bodyPrism, tipTop, tipBot);

    if (tier >= 2) {
      const miniGeo = new THREE.OctahedronGeometry(0.11, 0);
      for (let s = 0; s < tier + 1; s++) {
        const a = (s * Math.PI * 2) / (tier + 1);
        const shard = new THREE.Mesh(miniGeo, assets.iceGlowMat);
        shard.scale.set(0.8, 1.5, 0.8);
        shard.position.set(Math.cos(a) * 0.56, 0, Math.sin(a) * 0.56);
        crystalGroup.add(shard);
      }
    }
    if (tier === 3) {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.04, 8, 24), assets.goldMat);
      halo.rotation.x = Math.PI / 2;
      crystalGroup.add(halo);
    }

    group.userData.crystal = crystalGroup;
    group.add(crystalGroup);
  } else if (typeId === 'tesla') {
    // 1. Rounded stone-and-copper circular base with arched doorway & cyan vents
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.88, 1.0, 0.38, 16),
      assets.slateStoneMat,
    );
    plinth.position.y = 0.19;
    group.add(plinth);

    const copperRim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.82, 0.88, 0.24, 16),
      assets.copperMat,
    );
    copperRim.position.y = 0.46;
    group.add(copperRim);

    // Front arched doorway + glowing cyan vents
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.16), assets.darkWoodMat);
    door.position.set(0, 0.26, 0.82);
    group.add(door);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.35;
      if (Math.abs(Math.sin(a)) < 0.3 && Math.cos(a) > 0.7) continue;
      const vent = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), assets.cyanPlasmaMat);
      vent.position.set(Math.sin(a) * 0.83, 0.46, Math.cos(a) * 0.83);
      group.add(vent);
    }

    // 2. Central stepped copper coil spire (7 tapering copper rings around iron core)
    const spireH = 1.32 + tierLift;
    const coreShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.34, spireH, 12),
      assets.darkIronMat,
    );
    coreShaft.position.y = 0.56 + spireH / 2;
    group.add(coreShaft);

    const ringCount = 6 + tier;
    for (let r = 0; r < ringCount; r++) {
      const t = r / (ringCount - 1);
      const radius = THREE.MathUtils.lerp(0.46, 0.19, t);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radius, 0.048, 8, 18),
        tier === 3 && r === ringCount - 1 ? assets.goldMat : assets.copperMat,
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.68 + t * (spireH - 0.26);
      group.add(ring);
    }

    // 3. 4 Vertical Glowing Blue Glass Insulator Columns surrounding the coil
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const rx = Math.cos(a) * 0.64;
      const rz = Math.sin(a) * 0.64;

      const capB = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.16, 8), assets.copperMat);
      capB.position.set(rx, 0.62, rz);
      const tube = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 0.88 + tierLift * 0.5, 10),
        assets.cyanPlasmaMat,
      );
      tube.position.set(rx, 1.1 + tierLift * 0.25, rz);
      const capT = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.18, 8), assets.copperMat);
      capT.position.set(rx, 1.58 + tierLift * 0.5, rz);
      group.add(capB, tube, capT);
    }

    // 4. Crackling Cyan Plasma Crown Sphere (rotates gently via userData.crystal)
    const crownGroup = new THREE.Group();
    crownGroup.position.y = 0.56 + spireH + 0.18;

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.14, 10), assets.steelMat);
    neck.position.y = -0.14;
    crownGroup.add(neck);

    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.27 + tier * 0.03, 14, 12),
      assets.cyanPlasmaMat,
    );
    orb.position.y = 0.08;
    crownGroup.add(orb);

    const arcCount = 2 + tier;
    for (let k = 0; k < arcCount; k++) {
      const a = (k * Math.PI * 2) / arcCount;
      const arc = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.36, 5), assets.iceGlowMat);
      arc.position.set(Math.cos(a) * 0.36, 0.08, Math.sin(a) * 0.36);
      arc.rotation.z = -Math.cos(a) * 1.15;
      arc.rotation.x = Math.sin(a) * 1.15;
      crownGroup.add(arc);
    }

    group.userData.crystal = crownGroup;
    group.add(crownGroup);
  } else {
    // Sunbeam Tower ('rail') — Golden-ivory pyramid obelisk with steps, sun medallions & sunburst orb
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.22, 1.62), assets.ivoryMat);
    plinth.position.y = 0.11;
    group.add(plinth);

    // Front stepped staircase leading to golden doorway
    for (let s = 0; s < 3; s++) {
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(0.52 - s * 0.04, 0.1, 0.32 - s * 0.06),
        assets.ivoryMat,
      );
      step.position.set(0, 0.14 + s * 0.09, 0.82 - s * 0.1);
      group.add(step);
    }

    // Tapered cream-ivory obelisk shaft
    const obeliskH = 1.2 + tierLift;
    const obelisk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.78, obeliskH, 4),
      assets.ivoryMat,
    );
    obelisk.rotation.y = Math.PI / 4;
    obelisk.position.y = 0.22 + obeliskH / 2;
    group.add(obelisk);

    // 4 Golden corner buttress fins + lower golden crystal spikes
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.16, obeliskH + 0.06, 0.18), assets.goldMat);
      fin.position.set(Math.cos(a) * 0.48, 0.22 + obeliskH / 2, Math.sin(a) * 0.48);
      fin.rotation.y = -a;
      fin.rotation.z = -Math.cos(a) * 0.15;
      fin.rotation.x = Math.sin(a) * 0.15;
      group.add(fin);

      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.56, 4), assets.goldMat);
      spike.position.set(Math.cos(a) * 0.76, 0.42, Math.sin(a) * 0.76);
      group.add(spike);
    }

    // Glowing golden doorway (+Z) & golden sun medallions on the other 3 faces
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.44, 0.14), assets.sunCoreMat);
    door.position.set(0, 0.52, 0.52);
    group.add(door);

    for (let i = 1; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const med = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.07, 10), assets.goldMat);
      med.rotation.x = Math.PI / 2;
      med.rotation.z = -a;
      med.position.set(Math.sin(a) * 0.46, 0.88 + tierLift * 0.5, Math.cos(a) * 0.46);
      group.add(med);
    }

    // Golden chalice collar on top of obelisk
    const collarY = 0.22 + obeliskH;
    const chalice = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.26, 0.22, 10),
      assets.goldMat,
    );
    chalice.position.y = collarY + 0.11;
    group.add(chalice);

    // Radiant Sunburst Ring & Glowing Solar Core Turret (aims +Z)
    const sunRing = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.075, 10, 20), assets.goldMat);
    sunRing.position.y = 0.42;
    turret.add(sunRing);

    const rayCount = 8;
    for (let r = 0; r < rayCount; r++) {
      const a = (r / rayCount) * Math.PI * 2;
      const isCardinal = r % 2 === 0;
      const ray = new THREE.Mesh(
        new THREE.ConeGeometry(isCardinal ? 0.095 : 0.065, isCardinal ? 0.34 : 0.22, 4),
        assets.goldMat,
      );
      const dist = isCardinal ? 0.58 : 0.52;
      ray.position.set(Math.cos(a) * dist, 0.42 + Math.sin(a) * dist, 0);
      ray.rotation.z = a - Math.PI / 2;
      turret.add(ray);
    }

    const solarOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.24 + tier * 0.025, 14, 12),
      assets.sunCoreMat,
    );
    solarOrb.position.set(0, 0.42, 0.04);
    turret.add(solarOrb);

    if (tier >= 2) {
      const focusRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.2, 0.035, 8, 16),
        assets.goldMat,
      );
      focusRing.position.set(0, 0.42, 0.24);
      turret.add(focusRing);
    }
    if (tier === 3) {
      const outerHalo = new THREE.Mesh(
        new THREE.TorusGeometry(0.52, 0.03, 8, 24),
        assets.sunCoreMat,
      );
      outerHalo.position.set(0, 0.42, 0);
      turret.add(outerHalo);
    }

    turret.position.y = collarY + 0.16;
    group.add(turret);
  }

  addShadows(group, castShadow);
  addSketchOutlines(group, assets, { thin: false, creases: true });
  return group;
}

/**
 * Detailed stylized cartoon Enemy & Boss 3D models matching the 7 reference Enemy Units (pivot y = 0, facing +Z).
 */
export function buildEnemyModel(
  typeId: EnemyTypeId,
  assets: SharedModelAssets,
  castShadow: boolean,
): THREE.Group {
  const group = new THREE.Group();

  const shadowDisc = new THREE.Mesh(assets.contactShadowGeo, assets.contactShadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  const shadowScale =
    typeId === 'boss_overlord'
      ? 2.1
      : typeId === 'boss_colossus'
        ? 1.9
        : typeId === 'ironclad'
          ? 1.15
          : 0.9;
  shadowDisc.scale.set(shadowScale, shadowScale, 1);
  group.add(shadowDisc);

  const bodyGroup = new THREE.Group();
  group.userData.body = bodyGroup;

  if (typeId === 'scout') {
    // Agile green-skinned goblin in hooded cloak, leather belt & dual daggers
    const legGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.28, 6);
    const legL = new THREE.Mesh(legGeo, assets.darkWoodMat);
    legL.position.set(-0.11, 0.14, 0.04);
    legL.rotation.x = -0.25;
    const legR = new THREE.Mesh(legGeo, assets.darkWoodMat);
    legR.position.set(0.11, 0.14, -0.05);
    legR.rotation.x = 0.25;
    bodyGroup.add(legL, legR);

    const tunic = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.24, 0.42, 8), assets.goblinCloakMat);
    tunic.position.y = 0.44;
    tunic.rotation.x = 0.18;
    bodyGroup.add(tunic);

    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.23, 0.09, 8), assets.leatherMat);
    belt.position.y = 0.34;
    belt.rotation.x = 0.18;
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.1), assets.leatherMat);
    pouch.position.set(-0.22, 0.34, 0.06);
    bodyGroup.add(belt, pouch);

    // Goblin head + pointed ears + yellow sneaky eyes
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), assets.goblinSkinMat);
    head.position.set(0, 0.78, 0.08);
    bodyGroup.add(head);

    const earGeo = new THREE.ConeGeometry(0.055, 0.22, 4);
    const earL = new THREE.Mesh(earGeo, assets.goblinSkinMat);
    earL.position.set(-0.22, 0.82, 0.04);
    earL.rotation.z = 1.15;
    const earR = new THREE.Mesh(earGeo, assets.goblinSkinMat);
    earR.position.set(0.22, 0.82, 0.04);
    earR.rotation.z = -1.15;
    bodyGroup.add(earL, earR);

    const eyeGeo = new THREE.SphereGeometry(0.035, 6, 6);
    const eyeL = new THREE.Mesh(eyeGeo, assets.sunCoreMat);
    eyeL.position.set(-0.065, 0.8, 0.23);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.065;
    bodyGroup.add(eyeL, eyeR);

    // Pointed green hood + flowing cape
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.34, 7), assets.goblinCloakMat);
    hood.position.set(0, 0.92, -0.02);
    hood.rotation.x = -0.35;
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.06), assets.goblinCloakMat);
    cape.position.set(0, 0.54, -0.18);
    cape.rotation.x = 0.28;
    bodyGroup.add(hood, cape);

    // Dual daggers held forward
    const armGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.26, 6);
    const armL = new THREE.Mesh(armGeo, assets.goblinSkinMat);
    armL.position.set(-0.24, 0.5, 0.14);
    armL.rotation.x = 1.1;
    const armR = armL.clone();
    armR.position.x = 0.24;
    bodyGroup.add(armL, armR);

    const daggerGeo = new THREE.ConeGeometry(0.045, 0.32, 4);
    const dagL = new THREE.Mesh(daggerGeo, assets.steelMat);
    dagL.rotation.x = Math.PI / 2;
    dagL.position.set(-0.24, 0.46, 0.36);
    const dagR = dagL.clone();
    dagR.position.x = 0.24;
    bodyGroup.add(dagL, dagR);
  } else if (typeId === 'footman') {
    // Bearded soldier in steel helmet, blue tunic, broadsword & round wood/steel shield
    const legGeo = new THREE.CylinderGeometry(0.075, 0.07, 0.3, 6);
    const legL = new THREE.Mesh(legGeo, assets.leatherMat);
    legL.position.set(-0.12, 0.15, 0);
    const legR = legL.clone();
    legR.position.x = 0.12;
    bodyGroup.add(legL, legR);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.28), assets.royalBlueMat);
    torso.position.y = 0.5;
    const chainCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.25, 0.14, 10),
      assets.steelMat,
    );
    chainCollar.position.y = 0.72;
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.31), assets.leatherMat);
    belt.position.y = 0.34;
    bodyGroup.add(torso, chainCollar, belt);

    const pauldronGeo = new THREE.SphereGeometry(0.13, 8, 8);
    const pL = new THREE.Mesh(pauldronGeo, assets.steelMat);
    pL.position.set(-0.27, 0.72, 0);
    const pR = pL.clone();
    pR.position.x = 0.27;
    bodyGroup.add(pL, pR);

    // Bearded face + nasal steel helmet
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), assets.humanSkinMat);
    head.position.set(0, 0.94, 0.02);
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), assets.beardMat);
    beard.scale.set(1.0, 0.85, 0.9);
    beard.position.set(0, 0.86, 0.08);
    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
      assets.steelMat,
    );
    helm.position.set(0, 0.96, 0.01);
    const nasal = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 0.06), assets.steelMat);
    nasal.position.set(0, 0.97, 0.19);
    bodyGroup.add(head, beard, helm, nasal);

    // Round wooden shield with steel rim & boss on left arm (-X)
    const shieldGroup = new THREE.Group();
    shieldGroup.position.set(-0.32, 0.52, 0.14);
    shieldGroup.rotation.y = -0.35;
    const shieldRim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.27, 0.27, 0.05, 14),
      assets.steelMat,
    );
    shieldRim.rotation.x = Math.PI / 2;
    const shieldWood = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.06, 14),
      assets.woodMat,
    );
    shieldWood.rotation.x = Math.PI / 2;
    const shieldBoss = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), assets.steelMat);
    shieldBoss.position.z = 0.04;
    shieldGroup.add(shieldRim, shieldWood, shieldBoss);
    bodyGroup.add(shieldGroup);

    // Broadsword with gold crossguard in right hand (+X)
    const swordGroup = new THREE.Group();
    swordGroup.position.set(0.32, 0.58, 0.18);
    swordGroup.rotation.x = 0.65;
    const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.05), assets.goldMat);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.48, 0.03), assets.steelMat);
    blade.position.y = 0.25;
    swordGroup.add(hilt, blade);
    bodyGroup.add(swordGroup);
  } else if (typeId === 'ironclad') {
    // Bulky full-plate steel knight with spiked pauldrons, visored greathelm, battle-axe & kite shield
    const legGeo = new THREE.BoxGeometry(0.2, 0.38, 0.22);
    const legL = new THREE.Mesh(legGeo, assets.steelMat);
    legL.position.set(-0.17, 0.19, 0);
    const legR = legL.clone();
    legR.position.x = 0.17;
    bodyGroup.add(legL, legR);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.68, 0.42), assets.steelMat);
    torso.position.y = 0.7;
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.1, 0.45), assets.leatherMat);
    belt.position.y = 0.42;
    bodyGroup.add(torso, belt);

    // Spiked shoulder pauldrons
    const spikeGeo = new THREE.ConeGeometry(0.055, 0.18, 5);
    for (const sx of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), assets.steelMat);
      p.position.set(sx * 0.4, 0.96, 0);
      bodyGroup.add(p);
      const sp = new THREE.Mesh(spikeGeo, assets.ironMat);
      sp.position.set(sx * 0.48, 1.15, 0);
      sp.rotation.z = -sx * 0.45;
      bodyGroup.add(sp);
    }

    // Visored greathelm with top ridge
    const helm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.21, 0.34, 8),
      assets.steelMat,
    );
    helm.position.y = 1.2;
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.28), assets.ironMat);
    crest.position.y = 1.4;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.06), assets.darkIronMat);
    visor.position.set(0, 1.22, 0.17);
    bodyGroup.add(helm, crest, visor);

    // Tall beveled kite shield on left arm (-X)
    const kiteShield = new THREE.Mesh(makeShieldShape(0.48, 0.78), assets.ironMat);
    kiteShield.position.set(-0.44, 0.66, 0.2);
    kiteShield.rotation.y = -0.35;
    bodyGroup.add(kiteShield);

    // Heavy double-headed steel battle-axe in right hand (+X)
    const axeGroup = new THREE.Group();
    axeGroup.position.set(0.46, 0.72, 0.24);
    axeGroup.rotation.x = 0.55;
    const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.86, 6), assets.darkWoodMat);
    const axeHead = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.36), assets.steelMat);
    axeHead.position.set(0, 0.28, 0.06);
    axeGroup.add(haft, axeHead);
    bodyGroup.add(axeGroup);
  } else if (typeId === 'shaman') {
    // Tribal Witch Doctor: skull mask, feather crest, belt potions (green/magenta), crooked magic staff
    const legGeo = new THREE.CylinderGeometry(0.065, 0.06, 0.26, 6);
    const legL = new THREE.Mesh(legGeo, assets.goblinSkinMat);
    legL.position.set(-0.12, 0.13, 0);
    const legR = legL.clone();
    legR.position.x = 0.12;
    bodyGroup.add(legL, legR);

    const loincloth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.28, 0.34, 7),
      assets.leatherMat,
    );
    loincloth.position.y = 0.32;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.38, 8), assets.goblinSkinMat);
    torso.position.y = 0.62;
    bodyGroup.add(loincloth, torso);

    // Green & magenta potion vials hanging on belt
    const vialGreen = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), assets.shamanOrbMat);
    vialGreen.position.set(-0.22, 0.42, 0.14);
    const vialPink = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), assets.magentaVialMat);
    vialPink.position.set(0.18, 0.4, 0.18);
    bodyGroup.add(vialGreen, vialPink);

    // Bone skull mask + horns + splayed feather crest
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 0.24), assets.boneMat);
    skull.position.set(0, 0.96, 0.08);
    const socketL = new THREE.Mesh(new THREE.SphereGeometry(0.048, 6, 6), assets.darkIronMat);
    socketL.position.set(-0.07, 0.98, 0.2);
    const socketR = socketL.clone();
    socketR.position.x = 0.07;
    bodyGroup.add(skull, socketL, socketR);

    const featherGeo = new THREE.BoxGeometry(0.07, 0.28, 0.03);
    for (let f = -2; f <= 2; f++) {
      const feather = new THREE.Mesh(
        featherGeo,
        f % 2 === 0 ? assets.boneMat : assets.crimsonMat,
      );
      feather.position.set(f * 0.085, 1.18 - Math.abs(f) * 0.03, 0.02);
      feather.rotation.z = -f * 0.28;
      bodyGroup.add(feather);
    }

    // Glowing green hand spell + crooked wooden staff with green magic orb
    const spellHand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), assets.shamanOrbMat);
    spellHand.position.set(-0.28, 0.68, 0.22);
    bodyGroup.add(spellHand);

    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.24, 6), assets.darkWoodMat);
    staff.position.set(0.32, 0.64, 0.14);
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.032, 6, 12, Math.PI * 1.4), assets.darkWoodMat);
    hook.position.set(0.32, 1.26, 0.14);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), assets.shamanOrbMat);
    orb.position.set(0.32, 1.28, 0.14);
    bodyGroup.add(staff, hook, orb);
  } else if (typeId === 'drake') {
    // Winged teal-blue Sky Serpent with tan underbelly, swept horns & wide flapping wings
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), assets.drakeBlueMat);
    chest.scale.set(0.95, 1.15, 1.25);
    chest.position.set(0, 0.82, 0.08);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), assets.drakeBellyMat);
    belly.scale.set(0.85, 1.1, 1.1);
    belly.position.set(0, 0.77, 0.16);
    bodyGroup.add(chest, belly);

    // Sinuous coiled tail trailing -Z
    const tail1 = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.72, 8), assets.drakeBlueMat);
    tail1.rotation.x = -Math.PI / 2 + 0.3;
    tail1.position.set(0, 0.66, -0.34);
    const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.42, 6), assets.drakeBlueMat);
    tailTip.rotation.x = -Math.PI / 2 - 0.35;
    tailTip.position.set(0.08, 0.56, -0.76);
    bodyGroup.add(tail1, tailTip);

    // Horned serpent head facing +Z
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.38, 8), assets.drakeBlueMat);
    neck.position.set(0, 1.06, 0.28);
    neck.rotation.x = 0.35;
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.36), assets.drakeBlueMat);
    snout.position.set(0, 1.2, 0.48);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.3), assets.drakeBellyMat);
    jaw.position.set(0, 1.08, 0.48);
    jaw.rotation.x = 0.22;
    bodyGroup.add(neck, snout, jaw);

    const hornGeo = new THREE.ConeGeometry(0.04, 0.28, 5);
    const hornL = new THREE.Mesh(hornGeo, assets.drakeBellyMat);
    hornL.position.set(-0.09, 1.34, 0.34);
    hornL.rotation.set(-0.9, 0, 0.25);
    const hornR = hornL.clone();
    hornR.position.x = 0.09;
    hornR.rotation.z = -0.25;
    bodyGroup.add(hornL, hornR);

    // Articulated shoulder-pivoted wings (wingL / wingR rotated in GameCanvas.tsx)
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.lineTo(0.88, 0.38);
    wingShape.lineTo(0.96, -0.14);
    wingShape.lineTo(0.56, -0.34);
    wingShape.lineTo(0.14, -0.18);
    wingShape.closePath();
    const wingMembraneGeo = new THREE.ShapeGeometry(wingShape);
    wingMembraneGeo.rotateX(Math.PI / 2);

    const wingL = new THREE.Group();
    wingL.position.set(-0.22, 0.94, 0.06);
    const memL = new THREE.Mesh(wingMembraneGeo, assets.drakeWingMat);
    memL.scale.x = -1;
    const sparL = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.055, 0.07), assets.drakeBlueMat);
    sparL.position.set(-0.44, 0, -0.18);
    sparL.rotation.y = 0.35;
    wingL.add(memL, sparL);
    wingL.rotation.z = 0.25;
    bodyGroup.add(wingL);

    const wingR = new THREE.Group();
    wingR.position.set(0.22, 0.94, 0.06);
    const memR = new THREE.Mesh(wingMembraneGeo, assets.drakeWingMat);
    const sparR = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.055, 0.07), assets.drakeBlueMat);
    sparR.position.set(0.44, 0, -0.18);
    sparR.rotation.y = -0.35;
    wingR.add(memR, sparR);
    wingR.rotation.z = -0.25;
    bodyGroup.add(wingR);

    group.userData.wingL = wingL;
    group.userData.wingR = wingR;
  } else if (typeId === 'boss_colossus') {
    // Iron Colossus (Lv 5 Boss): Massive weathered bronze-iron golem, orange furnace chest, exhaust stack, tower shield
    const legGeo = new THREE.BoxGeometry(0.42, 0.84, 0.46);
    const legL = new THREE.Mesh(legGeo, assets.bronzeMat);
    legL.position.set(-0.42, 0.42, 0);
    const legR = legL.clone();
    legR.position.x = 0.42;
    bodyGroup.add(legL, legR);

    const waist = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.32, 0.68), assets.darkIronMat);
    waist.position.y = 0.92;
    const chest = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.05, 0.88), assets.bronzeMat);
    chest.position.y = 1.56;
    bodyGroup.add(waist, chest);

    // Glowing orange furnace core + iron grate bars in chest
    const furnaceGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 12), assets.emberMat);
    furnaceGlow.rotation.x = Math.PI / 2;
    furnaceGlow.position.set(0, 1.52, 0.44);
    bodyGroup.add(furnaceGlow);
    for (let g = -1; g <= 1; g++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.44, 0.08), assets.darkIronMat);
      bar.position.set(g * 0.12, 1.52, 0.5);
      bodyGroup.add(bar);
    }

    // Spiked domed shoulder pauldrons + copper steam exhaust pipe
    for (const sx of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), assets.bronzeMat);
      p.position.set(sx * 0.86, 1.92, 0);
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.26, 5), assets.steelMat);
      sp.position.set(sx * 1.08, 2.18, 0);
      sp.rotation.z = -sx * 0.55;
      bodyGroup.add(p, sp);
    }
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.56, 8), assets.copperMat);
    stack.position.set(-0.56, 2.38, -0.18);
    stack.rotation.z = 0.15;
    bodyGroup.add(stack);

    // Domed iron helmet + glowing orange visor eyes
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.48, 10), assets.ironMat);
    helm.position.y = 2.3;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
      assets.ironMat,
    );
    dome.position.y = 2.52;
    const eyeVisor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.09, 0.08), assets.emberMat);
    eyeVisor.position.set(0, 2.34, 0.31);
    bodyGroup.add(helm, dome, eyeVisor);

    // Massive armored right fist (+X) and huge riveted tower shield (-X)
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.88, 0.44), assets.ironMat);
    armR.position.set(0.94, 1.24, 0.18);
    const fistR = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), assets.darkIronMat);
    fistR.position.set(0.96, 0.72, 0.28);
    bodyGroup.add(armR, fistR);

    const towerShield = new THREE.Mesh(makeShieldShape(0.86, 1.56), assets.bronzeMat);
    towerShield.position.set(-0.88, 1.24, 0.46);
    towerShield.rotation.y = -0.38;
    const shieldBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.12, 10), assets.steelMat);
    shieldBoss.rotation.x = Math.PI / 2;
    shieldBoss.position.set(-0.92, 1.24, 0.52);
    shieldBoss.rotation.z = 0.38;
    bodyGroup.add(towerShield, shieldBoss);

    const shieldBubble = new THREE.Mesh(
      new THREE.SphereGeometry(1.55, 18, 14),
      assets.colossusShieldMat,
    );
    shieldBubble.position.y = 1.35;
    shieldBubble.visible = false;
    group.userData.shieldBubble = shieldBubble;
    group.add(shieldBubble);
  } else {
    // Ash Lord (Lv 10 Final Boss): Dark volcanic armor with magma veins, horned skull helm, flaming sword & kite shield
    const legGeo = new THREE.BoxGeometry(0.42, 0.92, 0.44);
    const legL = new THREE.Mesh(legGeo, assets.overlordArmorMat);
    legL.position.set(-0.42, 0.46, 0);
    const legR = legL.clone();
    legR.position.x = 0.42;
    bodyGroup.add(legL, legR);

    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.76, 0.54, 1.28, 8),
      assets.overlordArmorMat,
    );
    torso.position.y = 1.56;
    const chestStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), assets.emberMat);
    chestStar.scale.set(1.0, 1.3, 0.4);
    chestStar.position.set(0, 1.66, 0.64);
    bodyGroup.add(torso, chestStar);

    // Spiked molten pauldrons
    for (const sx of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), assets.obsidianArmorMat);
      p.position.set(sx * 0.82, 2.02, 0);
      bodyGroup.add(p);
      for (let k = 0; k < 2; k++) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 5), assets.emberMat);
        sp.position.set(sx * (0.86 + k * 0.16), 2.34 - k * 0.14, 0);
        sp.rotation.z = -sx * (0.35 + k * 0.35);
        bodyGroup.add(sp);
      }
    }

    // Volcanic horned skull helm + fiery eyes & maw
    const helm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.34, 0.48, 8),
      assets.obsidianArmorMat,
    );
    helm.position.y = 2.46;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 6), assets.sunCoreMat);
    eyeL.position.set(-0.12, 2.5, 0.28);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.12;
    const maw = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.08), assets.emberMat);
    maw.position.set(0, 2.32, 0.3);
    bodyGroup.add(helm, eyeL, eyeR, maw);

    // Tall curved demon horns
    for (const sx of [-1, 1]) {
      const hLower = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.45, 6), assets.obsidianArmorMat);
      hLower.position.set(sx * 0.28, 2.74, 0);
      hLower.rotation.z = -sx * 0.45;
      const hTip = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.38, 6), assets.emberMat);
      hTip.position.set(sx * 0.4, 3.04, 0);
      hTip.rotation.z = sx * 0.15;
      bodyGroup.add(hLower, hTip);
    }

    // Fiery aura halo ring behind shoulders (spins in GameCanvas.tsx)
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.06, 8, 24), assets.emberMat);
    halo.position.set(0, 2.28, -0.32);
    bodyGroup.add(halo);
    group.userData.halo = halo;

    // Massive blazing lava greatsword in right hand (+X)
    const swordGroup = new THREE.Group();
    swordGroup.position.set(0.92, 1.38, 0.32);
    swordGroup.rotation.x = 0.68;
    const crossguard = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.12), assets.obsidianArmorMat);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.55, 0.07), assets.emberMat);
    blade.position.y = 0.82;
    swordGroup.add(crossguard, blade);
    bodyGroup.add(swordGroup);

    // Magma-cracked kite shield on left arm (-X)
    const kiteShield = new THREE.Mesh(makeShieldShape(0.84, 1.38), assets.overlordArmorMat);
    kiteShield.position.set(-0.84, 1.32, 0.44);
    kiteShield.rotation.y = -0.4;
    const shieldGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), assets.emberMat);
    shieldGem.position.set(-0.88, 1.34, 0.5);
    bodyGroup.add(kiteShield, shieldGem);

    const shieldBubble = new THREE.Mesh(
      new THREE.SphereGeometry(1.75, 18, 14),
      assets.overlordShieldMat,
    );
    shieldBubble.position.y = 1.45;
    shieldBubble.visible = false;
    group.userData.shieldBubble = shieldBubble;
    group.add(shieldBubble);
  }

  group.add(bodyGroup);
  addShadows(group, castShadow);
  shadowDisc.castShadow = false;
  const isBoss = typeId === 'boss_colossus' || typeId === 'boss_overlord';
  addSketchOutlines(group, assets, { thin: !isBoss, creases: true });
  return group;
}

/**
 * Bright Kingdom Rush-inspired royal blue-roofed Citadel Gatehouse at the end of the path.
 */
export function buildCitadelGate(assets: SharedModelAssets, castShadow: boolean): THREE.Group {
  const group = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.42, 2.65), assets.darkStoneMat);
  plinth.position.y = 0.21;
  group.add(plinth);

  const towerGeo = new THREE.CylinderGeometry(0.58, 0.68, 2.85, 8);
  const tL = new THREE.Mesh(towerGeo, assets.stoneMat);
  tL.position.set(-1.12, 1.62, 0);
  group.add(tL);
  const tR = tL.clone();
  tR.position.x = 1.12;
  group.add(tR);

  const roofGeo = new THREE.ConeGeometry(0.8, 1.18, 8);
  const rL = new THREE.Mesh(roofGeo, assets.royalBlueMat);
  rL.position.set(-1.12, 3.6, 0);
  group.add(rL);
  const rR = rL.clone();
  rR.position.x = 1.12;
  group.add(rR);

  const arch = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.72, 0.92), assets.stoneMat);
  arch.position.set(0, 2.32, 0);
  group.add(arch);

  const gate = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.75, 0.22), assets.woodMat);
  gate.position.set(0, 1.1, 0);
  group.add(gate);

  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), assets.goldMat);
  crest.position.set(0, 2.88, 0.36);
  group.add(crest);

  addShadows(group, castShadow);
  addSketchOutlines(group, assets, { thin: false, creases: true });
  return group;
}

export function buildSpawnPortal(
  assets: SharedModelAssets,
  isObsidian: boolean,
  castShadow: boolean,
): THREE.Group {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.42, 0.26, 8), assets.darkStoneMat);
  base.position.y = 0.13;
  group.add(base);

  const pillarGeo = new THREE.BoxGeometry(0.42, 2.12, 0.46);
  const pL = new THREE.Mesh(pillarGeo, assets.stoneMat);
  pL.position.set(-0.95, 1.1, 0);
  pL.rotation.z = -0.1;
  group.add(pL);
  const pR = pL.clone();
  pR.position.x = 0.95;
  pR.rotation.z = 0.1;
  group.add(pR);

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.36, 0.52), assets.stoneMat);
  lintel.position.set(0, 2.18, 0);
  group.add(lintel);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.7, 0.09, 10, 20),
    isObsidian ? assets.portalObsidianMat : assets.portalGreenMat,
  );
  ring.position.set(0, 1.15, 0);
  group.userData.portalRing = ring;
  group.add(ring);

  addShadows(group, castShadow);
  addSketchOutlines(group, assets, { thin: false, creases: true });
  return group;
}

/**
 * Hand-drawn watercolor & ink tree/bush sprites supplied by the user,
 * anchored to a soft contact shadow disc on the meadow.
 */
export function buildTreeModel(
  assets: SharedModelAssets,
  isObsidian: boolean,
  _castShadow: boolean,
  variantIndex = 0,
): THREE.Group {
  const group = new THREE.Group();
  const list = isObsidian ? assets.obsidianTreeSpriteMats : assets.treeSpriteMats;
  const entry = list[Math.abs(variantIndex) % list.length];

  const shadowDisc = new THREE.Mesh(assets.contactShadowGeo, assets.contactShadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  shadowDisc.scale.set(entry.shadowScale, entry.shadowScale * 0.78, 1);
  shadowDisc.castShadow = false;
  shadowDisc.raycast = noopRaycast;
  group.add(shadowDisc);

  const sprite = new THREE.Sprite(entry.mat);
  sprite.center.set(0.5, 0.06);
  sprite.position.y = 0.02;
  sprite.scale.set(entry.baseWidth, entry.baseHeight, 1);
  sprite.raycast = noopRaycast;
  group.add(sprite);

  return group;
}
