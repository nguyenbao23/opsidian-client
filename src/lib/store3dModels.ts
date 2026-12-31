import * as THREE from 'three';
import { createCapeSegmentTextures, getSharedTextureBank } from './store3dTextures';

export interface ModelController {
  root: THREE.Group;
  cameraPos: [number, number, number];
  lookAt: [number, number, number];
  update: (elapsed: number, dt: number) => void;
  dispose: () => void;
}

interface OwnedResources {
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  textures: THREE.Texture[];
}

function createOwned(): OwnedResources {
  return { geometries: [], materials: [], textures: [] };
}

function disposeOwned(owned: OwnedResources) {
  owned.geometries.forEach((g) => g.dispose());
  owned.materials.forEach((m) => m.dispose());
  owned.textures.forEach((t) => t.dispose());
}

function addBox(
  owned: OwnedResources,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material | THREE.Material[],
  x = 0,
  y = 0,
  z = 0
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d);
  owned.geometries.push(geo);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  return mesh;
}

function addOcta(
  owned: OwnedResources,
  radius: number,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0
): THREE.Mesh {
  const geo = new THREE.OctahedronGeometry(radius, 0);
  owned.geometries.push(geo);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  return mesh;
}

function addShadowDisc(owned: OwnedResources, radius: number, opacity = 0.56): THREE.Mesh {
  const bank = getSharedTextureBank();
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  const mat = new THREE.MeshBasicMaterial({
    map: bank.shadowTexture,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  owned.geometries.push(geo);
  owned.materials.push(mat);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.008;
  return mesh;
}

function makeSparkPool(
  owned: OwnedResources,
  parent: THREE.Object3D,
  count: number,
  colors: string[],
  size = 0.055,
  octa = false
): THREE.Mesh[] {
  const geo = octa
    ? new THREE.OctahedronGeometry(size * 0.85, 0)
    : new THREE.BoxGeometry(size, size, size);
  owned.geometries.push(geo);
  const mats = colors.map((col) => {
    const m = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 1.5,
      roughness: 0.25,
    });
    owned.materials.push(m);
    return m;
  });
  const pool: THREE.Mesh[] = [];
  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(geo, mats[i % mats.length]);
    mesh.visible = false;
    parent.add(mesh);
    pool.push(mesh);
  }
  return pool;
}

function makeOpsidianMat(
  owned: OwnedResources,
  glowing = false,
  emissiveColor = '#a855f7',
  emissiveIntensity = 0.32
): THREE.MeshStandardMaterial {
  const bank = getSharedTextureBank();
  const mat = new THREE.MeshStandardMaterial({
    map: glowing ? bank.obsidianGlowTex : bank.obsidianTex,
    roughness: glowing ? 0.26 : 0.22,
    metalness: 0.72,
    emissive: glowing ? emissiveColor : '#120826',
    emissiveIntensity: glowing ? emissiveIntensity : 0.14,
  });
  owned.materials.push(mat);
  return mat;
}

interface SteveRig {
  group: THREE.Group;
  pelvis: THREE.Group;
  bodyPivot: THREE.Group; // origin at y=0.75 (bottom of torso, top of legs)
  torso: THREE.Mesh; // centered at y=0.375 inside bodyPivot (spans 0..0.75, back z=-0.125, front z=+0.125)
  headPivot: THREE.Group; // origin at y=0.75 inside bodyPivot (neck)
  head: THREE.Mesh; // centered at y=0.25 inside headPivot (spans 0..0.5, top y=+0.25)
  rightArmPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftLegPivot: THREE.Group;
}

/**
 * Official Minecraft Steve proportions (1 unit = 16 px):
 * Head:  8x8x8  -> 0.50 x 0.50 x 0.50
 * Torso: 8x12x4 -> 0.50 x 0.75 x 0.25
 * Arms:  4x12x4 -> 0.25 x 0.75 x 0.25
 * Legs:  4x12x4 -> 0.25 x 0.75 x 0.25
 * Total height: 2.00 units (32 px), standing flush at y = 0.
 */
function createSteveRig(owned: OwnedResources): SteveRig {
  const bank = getSharedTextureBank();
  const group = new THREE.Group();

  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.75, 0);
  group.add(pelvis);

  const bodyPivot = new THREE.Group();
  pelvis.add(bodyPivot);

  const torso = addBox(owned, 0.5, 0.75, 0.25, bank.steveMaterials.torso, 0, 0.375, 0);
  bodyPivot.add(torso);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.75, 0);
  bodyPivot.add(headPivot);

  const head = addBox(owned, 0.5, 0.5, 0.5, bank.steveMaterials.head, 0, 0.25, 0);
  headPivot.add(head);

  // Right arm (Steve's right = viewer's left when facing front = -X)
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(-0.375, 0.65, 0);
  bodyPivot.add(rightArmPivot);
  const rightArm = addBox(owned, 0.25, 0.75, 0.25, bank.steveMaterials.armRight, 0, -0.275, 0);
  rightArmPivot.add(rightArm);

  // Left arm (Steve's left = viewer's right when facing front = +X)
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(0.375, 0.65, 0);
  bodyPivot.add(leftArmPivot);
  const leftArm = addBox(owned, 0.25, 0.75, 0.25, bank.steveMaterials.armLeft, 0, -0.275, 0);
  leftArmPivot.add(leftArm);

  // Legs
  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(-0.125, 0, 0);
  pelvis.add(rightLegPivot);
  const rightLeg = addBox(owned, 0.25, 0.75, 0.25, bank.steveMaterials.leg, 0, -0.375, 0);
  rightLegPivot.add(rightLeg);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(0.125, 0, 0);
  pelvis.add(leftLegPivot);
  const leftLeg = addBox(owned, 0.25, 0.75, 0.25, bank.steveMaterials.leg, 0, -0.375, 0);
  leftLegPivot.add(leftLeg);

  return {
    group,
    pelvis,
    bodyPivot,
    torso,
    headPivot,
    head,
    rightArmPivot,
    leftArmPivot,
    rightLegPivot,
    leftLegPivot,
  };
}

// ==========================================
// 1. EMOTES (Animated Official Minecraft Steve 3D)
// ==========================================
function buildEmoteModel(kind: string, accent: string, secondary: string): ModelController {
  const owned = createOwned();
  const root = new THREE.Group();
  const shadow = addShadowDisc(owned, 0.65, 0.54);
  root.add(shadow);

  const steve = createSteveRig(owned);
  root.add(steve.group);

  let sparks: THREE.Mesh[] = [];
  let slashRingA: THREE.Mesh | null = null;
  let slashRingB: THREE.Mesh | null = null;

  if (kind === 'clap') {
    sparks = makeSparkPool(owned, root, 12, [accent, secondary, '#fef08a'], 0.052, true);
  } else if (kind === 'salute') {
    sparks = makeSparkPool(owned, root, 6, [accent, secondary, '#ffffff'], 0.045, true);
  } else if (kind === 'dab') {
    sparks = makeSparkPool(owned, root, 10, [accent, secondary, '#facc15'], 0.052, true);
  } else if (kind === 'sit') {
    const ringGeo = new THREE.TorusGeometry(0.68, 0.025, 6, 8);
    const ringMat = new THREE.MeshStandardMaterial({
      color: accent,
      emissive: accent,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });
    owned.geometries.push(ringGeo);
    owned.materials.push(ringMat);
    slashRingA = new THREE.Mesh(ringGeo, ringMat);
    slashRingA.rotation.x = Math.PI / 2;
    slashRingA.position.y = 0.22;
    root.add(slashRingA);
    sparks = makeSparkPool(owned, root, 8, [accent, secondary, '#c084fc'], 0.05, true);
  } else if (kind === 'victory') {
    sparks = makeSparkPool(owned, root, 14, ['#facc15', accent, secondary, '#ffffff'], 0.06, true);
  } else if (kind === 'fireworks') {
    sparks = makeSparkPool(owned, root, 20, [accent, secondary, '#38bdf8', '#facc15', '#c084fc'], 0.062, true);
  } else if (kind === 'sword_dance') {
    // Stepped voxel Obsidian Greatsword with glowing crystalline core
    const swordGroup = new THREE.Group();
    const obsBladeMat = makeOpsidianMat(owned, true, '#a855f7', 0.55);
    const edgeMat = new THREE.MeshStandardMaterial({
      color: accent,
      emissive: accent,
      emissiveIntensity: 0.95,
      metalness: 0.65,
      roughness: 0.18,
    });
    const guardMat = new THREE.MeshStandardMaterial({
      color: '#1e1b2e',
      metalness: 0.88,
      roughness: 0.22,
    });
    const gemMat = new THREE.MeshStandardMaterial({
      color: secondary,
      emissive: secondary,
      emissiveIntensity: 1.4,
      roughness: 0.15,
    });
    const hiltMat = new THREE.MeshStandardMaterial({ color: '#3b2416', roughness: 0.85 });
    owned.materials.push(edgeMat, guardMat, gemMat, hiltMat);

    // Pommel, grip, crossguard, stepped blade
    swordGroup.add(addBox(owned, 0.09, 0.07, 0.09, gemMat, 0, -0.17, 0));
    swordGroup.add(addBox(owned, 0.055, 0.2, 0.055, hiltMat, 0, -0.04, 0));
    swordGroup.add(addBox(owned, 0.28, 0.065, 0.095, guardMat, 0, 0.08, 0));
    swordGroup.add(addOcta(owned, 0.055, gemMat, 0, 0.08, 0.055));
    swordGroup.add(addBox(owned, 0.11, 0.7, 0.045, obsBladeMat, 0, 0.45, 0));
    swordGroup.add(addBox(owned, 0.03, 0.68, 0.052, edgeMat, -0.055, 0.45, 0));
    swordGroup.add(addBox(owned, 0.03, 0.68, 0.052, edgeMat, 0.055, 0.45, 0));
    swordGroup.add(addBox(owned, 0.07, 0.14, 0.04, edgeMat, 0, 0.85, 0));
    swordGroup.position.set(0, -0.58, 0.14);
    swordGroup.rotation.x = Math.PI * 0.46;
    steve.rightArmPivot.add(swordGroup);

    const ringGeoA = new THREE.RingGeometry(0.68, 0.86, 32, 1, 0, Math.PI * 1.15);
    const ringGeoB = new THREE.RingGeometry(0.88, 0.96, 32, 1, Math.PI, Math.PI * 0.9);
    const ringMatA = new THREE.MeshBasicMaterial({
      color: accent,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    const ringMatB = new THREE.MeshBasicMaterial({
      color: secondary,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    owned.geometries.push(ringGeoA, ringGeoB);
    owned.materials.push(ringMatA, ringMatB);
    slashRingA = new THREE.Mesh(ringGeoA, ringMatA);
    slashRingA.rotation.x = -Math.PI / 2;
    slashRingA.position.y = 1.1;
    slashRingB = new THREE.Mesh(ringGeoB, ringMatB);
    slashRingB.rotation.x = -Math.PI / 2;
    slashRingB.position.y = 1.16;
    root.add(slashRingA, slashRingB);
    sparks = makeSparkPool(owned, root, 10, [accent, secondary, '#ffffff'], 0.048, true);
  }

  return {
    root,
    cameraPos: [0.65, 1.48, 3.65],
    lookAt: [0, 1.02, 0],
    update: (t) => {
      steve.group.position.set(0, 0, 0);
      steve.group.rotation.set(0, 0, 0);
      steve.bodyPivot.rotation.set(0, 0, 0);
      steve.headPivot.rotation.set(0, 0, 0);
      steve.rightArmPivot.rotation.set(0, 0, 0);
      steve.leftArmPivot.rotation.set(0, 0, 0);
      steve.rightLegPivot.rotation.set(0, 0, 0);
      steve.leftLegPivot.rotation.set(0, 0, 0);
      shadow.scale.setScalar(1);

      if (kind === 'wave') {
        steve.rightArmPivot.rotation.x = -0.32;
        steve.rightArmPivot.rotation.z = -2.55 + Math.sin(t * 7.5) * 0.34;
        steve.leftArmPivot.rotation.z = 0.14 + Math.sin(t * 2.4) * 0.05;
        steve.leftArmPivot.rotation.x = Math.sin(t * 2.4) * 0.06;
        steve.headPivot.rotation.z = -0.09 + Math.sin(t * 3.7) * 0.05;
        steve.headPivot.rotation.y = Math.sin(t * 2.0) * 0.14;
        steve.bodyPivot.rotation.z = Math.sin(t * 3.7) * 0.04;
      } else if (kind === 'clap') {
        // Exact Euler 'XYZ' geometry so inner palms physically touch flush at x = 0!
        // rightArmPivot at x = -0.375, L = 0.58, halfWidth = 0.125:
        // Rz(+0.49) -> Rx(-1.42) brings inner palm right onto the x = 0 plane.
        const freq = 2.6;
        const cycle = (t * freq) % 1;
        const rawWave = 0.5 + 0.5 * Math.cos(cycle * Math.PI * 2);
        const clapClose = Math.pow(rawWave, 1.45);
        const inwardAngle = 0.09 + clapClose * 0.41;

        steve.rightArmPivot.rotation.set(-1.42, 0, inwardAngle);
        steve.leftArmPivot.rotation.set(-1.42, 0, -inwardAngle);
        steve.bodyPivot.rotation.x = 0.04 + clapClose * 0.05;
        steve.headPivot.rotation.x = 0.03 + clapClose * 0.05;
        steve.group.position.y = clapClose * 0.03;

        // Burst sparks strictly right as the two hands meet
        const impactPhase = (t * freq + 0.1) % 1;
        const burstActive = impactPhase < 0.45;
        sparks.forEach((sp, i) => {
          sp.visible = burstActive;
          if (burstActive) {
            const p = impactPhase / 0.45;
            const ang = (i / sparks.length) * Math.PI * 2 + Math.floor(t * freq) * 0.4;
            const rad = 0.04 + p * 0.42;
            sp.position.set(
              Math.cos(ang) * rad,
              1.48 + Math.sin(ang) * rad * 0.75 + p * 0.1,
              0.56 + Math.sin(p * Math.PI) * 0.08
            );
            sp.rotation.set(t * 6 + i, t * 5, 0);
            sp.scale.setScalar(Math.max(0.01, (1 - p) * 1.05));
          }
        });
      } else if (kind === 'salute') {
        const snap = Math.min(1, Math.max(0, (Math.sin(t * 2.2) + 0.6) * 1.4));
        steve.rightArmPivot.rotation.set(-1.75 * snap, -0.3 * snap, 0.35 * snap);
        steve.leftArmPivot.rotation.set(0.04, 0, 0.06);
        steve.headPivot.rotation.x = -0.05 * snap;
        steve.bodyPivot.rotation.y = Math.sin(t * 1.1) * 0.06;
        sparks.forEach((sp, i) => {
          sp.visible = snap > 0.75;
          const p = (t * 0.9 + i / sparks.length) % 1;
          sp.position.set(Math.cos(t * 2 + i) * 0.42, 1.55 + p * 0.35, 0.35);
          sp.scale.setScalar(Math.sin(p * Math.PI) * 0.85);
          sp.rotation.set(t * 4, t * 3, 0);
        });
      } else if (kind === 'dab') {
        const hit = 0.75 + Math.sin(t * 3.0) * 0.25;
        steve.bodyPivot.rotation.set(0.18 * hit, -0.25 * hit, 0.08 * hit);
        steve.headPivot.rotation.set(0.38 * hit, -0.45 * hit, -0.22 * hit);
        // Right arm tucked across face
        steve.rightArmPivot.rotation.set(-1.35 * hit, 0, 0.85 * hit);
        // Left arm extended proudly skyward
        steve.leftArmPivot.rotation.set(-0.25, 0, 2.35 * hit);
        steve.group.position.y = Math.abs(Math.sin(t * 3.0)) * 0.08;
        sparks.forEach((sp, i) => {
          sp.visible = true;
          const p = (t * 1.0 + i / sparks.length) % 1;
          const a = t * 2.4 + (i / sparks.length) * Math.PI * 2;
          sp.position.set(0.1 + Math.cos(a) * (0.45 + p * 0.35), 1.3 + Math.sin(p * Math.PI) * 0.65, Math.sin(a) * 0.4);
          sp.scale.setScalar(Math.sin(p * Math.PI) * 1.0);
          sp.rotation.set(t * 5 + i, t * 4, 0);
        });
      } else if (kind === 'sit') {
        // Levitating meditating pose surrounded by Opsidian rune ring
        const hover = Math.sin(t * 2.2);
        steve.group.position.y = 0.16 + hover * 0.12;
        shadow.scale.setScalar(0.86 - hover * 0.1);
        steve.rightLegPivot.rotation.set(-1.38, -0.28, -0.18);
        steve.leftLegPivot.rotation.set(-1.38, 0.28, 0.18);
        steve.rightArmPivot.rotation.set(-0.68, 0.22, -0.22);
        steve.leftArmPivot.rotation.set(-0.68, -0.22, 0.22);
        steve.headPivot.rotation.x = 0.08 + Math.sin(t * 1.4) * 0.05;
        if (slashRingA) {
          slashRingA.rotation.z = t * 1.3;
          slashRingA.position.y = 0.22 + hover * 0.06;
        }
        sparks.forEach((sp, i) => {
          sp.visible = true;
          const a = t * 1.8 + (i / sparks.length) * Math.PI * 2;
          const r = 0.68 + Math.sin(t * 2.6 + i) * 0.06;
          sp.position.set(Math.cos(a) * r, 0.55 + Math.sin(t * 3 + i) * 0.35, Math.sin(a) * r);
          sp.rotation.set(t * 3 + i, t * 2, 0);
          sp.scale.setScalar(0.95);
        });
      } else if (kind === 'bow') {
        const phase = (Math.sin(t * 2.1) + 1) * 0.5;
        const bow = Math.pow(phase, 0.85);
        steve.bodyPivot.rotation.x = 0.08 + bow * 0.72;
        steve.headPivot.rotation.x = bow * 0.24;
        // Right arm sweeps smoothly in front of chest without clipping torso
        steve.rightArmPivot.rotation.x = -0.55 - bow * 0.65;
        steve.rightArmPivot.rotation.z = -0.12 + bow * 0.68;
        steve.rightArmPivot.rotation.y = -bow * 0.22;
        // Left arm gracefully sweeps slightly behind
        steve.leftArmPivot.rotation.x = bow * 0.5;
        steve.leftArmPivot.rotation.z = 0.2 + bow * 0.25;
        steve.rightLegPivot.rotation.x = -bow * 0.12;
        steve.leftLegPivot.rotation.x = bow * 0.12;
      } else if (kind === 'victory') {
        const jumpWave = Math.sin(t * 4.8);
        const air = Math.max(0, jumpWave);
        steve.group.position.y = air * 0.55;
        shadow.scale.setScalar(1 - air * 0.35);
        steve.rightArmPivot.rotation.z = -2.65 - air * 0.28 + Math.sin(t * 9.6) * 0.18;
        steve.leftArmPivot.rotation.z = 2.65 + air * 0.28 - Math.sin(t * 9.6) * 0.18;
        steve.rightLegPivot.rotation.x = air * 0.3 * Math.sin(t * 9.6);
        steve.leftLegPivot.rotation.x = -air * 0.3 * Math.sin(t * 9.6);
        steve.bodyPivot.rotation.y = Math.sin(t * 2.4) * 0.22;
        steve.headPivot.rotation.x = -0.14 * air;

        sparks.forEach((sp, i) => {
          sp.visible = true;
          const p = (t * 1.15 + i * 0.14) % 1;
          const ang = (i / sparks.length) * Math.PI * 2 + t * 1.4;
          const rad = 0.48 + p * 0.42;
          sp.position.set(Math.cos(ang) * rad, 0.35 + p * 2.05, Math.sin(ang) * rad);
          sp.rotation.set(t * 4 + i, t * 3, 0);
          sp.scale.setScalar(Math.sin(p * Math.PI) * 1.05);
        });
      } else if (kind === 'sword_dance') {
        steve.group.rotation.y = t * 2.1;
        steve.rightArmPivot.rotation.x = -1.32 + Math.sin(t * 5.2) * 0.42;
        steve.rightArmPivot.rotation.z = -0.58 + Math.cos(t * 5.2) * 0.38;
        steve.leftArmPivot.rotation.z = 0.55;
        steve.leftArmPivot.rotation.x = -0.36;
        steve.rightLegPivot.rotation.x = Math.sin(t * 4.2) * 0.26;
        steve.leftLegPivot.rotation.x = -Math.sin(t * 4.2) * 0.26;
        if (slashRingA) {
          slashRingA.rotation.z = -t * 6.8;
          slashRingA.position.y = 1.05 + Math.sin(t * 4) * 0.1;
        }
        if (slashRingB) {
          slashRingB.rotation.z = t * 5.4;
          slashRingB.position.y = 1.14 - Math.sin(t * 4) * 0.08;
        }
        sparks.forEach((sp, i) => {
          sp.visible = true;
          const a = t * 4.2 + (i / sparks.length) * Math.PI * 2;
          const r = 0.8 + Math.sin(t * 3 + i) * 0.12;
          sp.position.set(Math.cos(a) * r, 0.95 + Math.sin(t * 5 + i) * 0.28, Math.sin(a) * r);
          sp.rotation.set(t * 5 + i, t * 4, 0);
        });
      } else if (kind === 'fireworks') {
        const cheer = (Math.sin(t * 3.1) + 1) * 0.5;
        steve.rightArmPivot.rotation.z = -2.4 - cheer * 0.35;
        steve.leftArmPivot.rotation.z = 2.4 + cheer * 0.35;
        steve.headPivot.rotation.x = -0.25 - cheer * 0.2;
        steve.group.position.y = Math.pow(cheer, 2) * 0.16;

        sparks.forEach((sp, i) => {
          sp.visible = true;
          const burstIdx = i < 10 ? 0 : 1;
          const cycle = (t * 0.95 + burstIdx * 0.5) % 1;
          const phi = ((i % 10) / 10) * Math.PI * 2 + burstIdx * 0.4;
          const elev = ((i % 3) - 1) * 0.55;
          const cx = burstIdx === 0 ? -0.45 : 0.45;
          const cy = burstIdx === 0 ? 2.1 : 1.95;
          const dist = cycle * 0.72;
          sp.position.set(
            cx + Math.cos(phi) * dist,
            cy + Math.sin(elev) * dist - cycle * cycle * 0.45,
            Math.sin(phi) * dist * 0.7
          );
          sp.scale.setScalar(Math.max(0.01, (1 - cycle) * 1.15));
          sp.rotation.set(t * 5 + i, t * 4, 0);
        });
      }
    },
    dispose: () => disposeOwned(owned),
  };
}

// ==========================================
// 2. COSMETICS (Opsidian-styled gear on Official Minecraft Steve 3D)
// ==========================================
function buildCosmeticModel(kind: string, accent: string, secondary: string): ModelController {
  const owned = createOwned();
  const root = new THREE.Group();
  root.add(addShadowDisc(owned, 0.76, 0.54));

  const steve = createSteveRig(owned);
  root.add(steve.group);

  let wingLeftPivot: THREE.Group | null = null;
  let wingRightPivot: THREE.Group | null = null;
  let wingLeftTipPivot: THREE.Group | null = null;
  let wingRightTipPivot: THREE.Group | null = null;
  let haloGroup: THREE.Group | null = null;
  const capeSegments: THREE.Group[] = [];
  let earLeft: THREE.Group | null = null;
  let earRight: THREE.Group | null = null;
  let crownGem: THREE.Mesh | null = null;
  let lanternGlow: THREE.Mesh | null = null;
  let auraGroup: THREE.Group | null = null;
  let auraRing2: THREE.Mesh | null = null;
  const auraShards: THREE.Mesh[] = [];
  const scarfSegments: THREE.Group[] = [];
  let shieldGem: THREE.Mesh | null = null;
  let motes: THREE.Mesh[] = [];

  if (kind === 'wings' || kind === 'angel_wings') {
    const isAngel = kind === 'angel_wings';
    // Opsidian Seraph Wings (obsidian/platinum armor spine + radiant feathered tiers) vs Opsidian Dragon Wings (obsidian bone + hexagonal energy web)
    const obsBoneMat = makeOpsidianMat(owned, !isAngel, '#a855f7', 0.25);
    const frameMat = new THREE.MeshStandardMaterial({
      color: isAngel ? '#cbd5e1' : '#1e1633',
      metalness: 0.88,
      roughness: 0.2,
    });
    const memMat = new THREE.MeshStandardMaterial({
      color: isAngel ? '#f1f5f9' : accent,
      emissive: isAngel ? secondary : accent,
      emissiveIntensity: isAngel ? 0.35 : 0.75,
      roughness: isAngel ? 0.42 : 0.22,
      metalness: isAngel ? 0.12 : 0.42,
      transparent: true,
      opacity: isAngel ? 0.96 : 0.88,
      side: THREE.DoubleSide,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: isAngel ? secondary : '#c084fc',
      emissive: isAngel ? secondary : '#a855f7',
      emissiveIntensity: isAngel ? 0.6 : 1.1,
      metalness: 0.6,
      roughness: 0.2,
    });
    owned.materials.push(frameMat, memMat, trimMat);

    // Opsidian harness plate flush behind Steve's upper back (attached to bodyPivot!)
    steve.bodyPivot.add(addBox(owned, 0.32, 0.32, 0.06, obsBoneMat, 0, 0.56, -0.155));
    steve.bodyPivot.add(addOcta(owned, 0.07, trimMat, 0, 0.56, -0.195));

    const makeWingHalf = (side: -1 | 1) => {
      // Mounted cleanly at upper back of bodyPivot (y = 0.60, z = -0.16) — NEVER on torso!
      const basePivot = new THREE.Group();
      basePivot.position.set(side * 0.13, 0.6, -0.165);
      steve.bodyPivot.add(basePivot);

      // Inner wing bone & shoulder crest
      basePivot.add(addBox(owned, 0.48, 0.085, 0.065, isAngel ? frameMat : obsBoneMat, side * 0.24, 0.12, 0));
      basePivot.add(addBox(owned, 0.12, 0.12, 0.075, trimMat, side * 0.06, 0.14, 0));

      if (isAngel) {
        // Layered stepped Seraph feathers (obsidian silver spine + glowing feather tips)
        basePivot.add(addBox(owned, 0.44, 0.22, 0.035, memMat, side * 0.22, -0.02, 0));
        basePivot.add(addBox(owned, 0.14, 0.34, 0.03, memMat, side * 0.12, -0.22, 0));
        basePivot.add(addBox(owned, 0.14, 0.4, 0.03, memMat, side * 0.27, -0.26, 0));
        basePivot.add(addBox(owned, 0.14, 0.44, 0.03, trimMat, side * 0.42, -0.28, 0));
      } else {
        // Sharp Opsidian Dragon inner membrane & glowing rib strut
        basePivot.add(addBox(owned, 0.46, 0.38, 0.028, memMat, side * 0.23, -0.08, 0));
        basePivot.add(addBox(owned, 0.065, 0.44, 0.048, obsBoneMat, side * 0.42, -0.09, 0));
        basePivot.add(addBox(owned, 0.055, 0.26, 0.045, trimMat, side * 0.22, -0.14, 0.01));
      }

      // Outer articulated wingtip pivot
      const tipPivot = new THREE.Group();
      tipPivot.position.set(side * 0.48, 0.12, 0);
      basePivot.add(tipPivot);

      tipPivot.add(addBox(owned, 0.5, 0.075, 0.055, isAngel ? frameMat : obsBoneMat, side * 0.25, 0.08, 0));
      // Horned wing claw / crest spike
      tipPivot.add(addBox(owned, 0.12, 0.09, 0.05, trimMat, side * 0.02, 0.14, 0));

      if (isAngel) {
        tipPivot.add(addBox(owned, 0.48, 0.18, 0.032, memMat, side * 0.24, -0.04, 0));
        tipPivot.add(addBox(owned, 0.14, 0.36, 0.028, memMat, side * 0.12, -0.24, 0));
        tipPivot.add(addBox(owned, 0.14, 0.44, 0.028, memMat, side * 0.27, -0.3, 0));
        tipPivot.add(addBox(owned, 0.13, 0.5, 0.028, trimMat, side * 0.42, -0.32, 0));
        tipPivot.add(addBox(owned, 0.12, 0.18, 0.03, trimMat, side * 0.55, 0.06, 0));
      } else {
        // Dramatic jagged Opsidian Dragon blade-wing membrane
        tipPivot.add(addBox(owned, 0.46, 0.34, 0.024, memMat, side * 0.23, -0.1, 0));
        tipPivot.add(addBox(owned, 0.075, 0.44, 0.042, obsBoneMat, side * 0.46, -0.12, 0));
        tipPivot.add(addBox(owned, 0.14, 0.22, 0.032, trimMat, side * 0.54, 0.04, 0));
        tipPivot.add(addBox(owned, 0.06, 0.36, 0.032, trimMat, side * 0.26, -0.22, 0.01));
        tipPivot.add(addBox(owned, 0.09, 0.2, 0.028, trimMat, side * 0.44, -0.34, 0));
      }

      return { basePivot, tipPivot };
    };

    const left = makeWingHalf(-1);
    const right = makeWingHalf(1);
    wingLeftPivot = left.basePivot;
    wingRightPivot = right.basePivot;
    wingLeftTipPivot = left.tipPivot;
    wingRightTipPivot = right.tipPivot;

    if (isAngel) {
      haloGroup = new THREE.Group();
      haloGroup.position.set(0, 0.63, 0);
      const hGeo = new THREE.TorusGeometry(0.24, 0.022, 8, 28);
      owned.geometries.push(hGeo);
      const hRing = new THREE.Mesh(hGeo, trimMat);
      hRing.rotation.x = Math.PI / 2;
      haloGroup.add(hRing);
      steve.headPivot.add(haloGroup);
    }

    motes = makeSparkPool(
      owned,
      root,
      8,
      isAngel ? ['#ffffff', secondary, '#e0f2fe'] : [accent, '#a855f7', secondary],
      0.045,
      true
    );
  } else if (kind === 'cloak_void' || kind === 'cloak_nether') {
    const variant = kind === 'cloak_nether' ? 'crimson' : 'void';
    const segTextures = createCapeSegmentTextures(accent, secondary, variant);
    segTextures.forEach((t) => owned.textures.push(t));

    const obsMat = makeOpsidianMat(owned, true, variant === 'void' ? '#a855f7' : '#f43f5e', 0.45);
    const trimMat = new THREE.MeshStandardMaterial({
      color: variant === 'void' ? secondary : '#fb923c',
      metalness: 0.85,
      roughness: 0.18,
      emissive: variant === 'void' ? accent : '#f43f5e',
      emissiveIntensity: 0.55,
    });
    const edgeMat = new THREE.MeshStandardMaterial({
      color: variant === 'void' ? '#130c24' : '#240b12',
      roughness: 0.6,
      metalness: 0.35,
    });
    owned.materials.push(trimMat, edgeMat);

    // Sleek Opsidian shoulder pauldrons sitting cleanly on Steve's shoulders
    [-0.19, 0.19].forEach((sx) => {
      steve.bodyPivot.add(addBox(owned, 0.16, 0.065, 0.3, obsMat, sx, 0.76, 0));
      steve.bodyPivot.add(addBox(owned, 0.07, 0.075, 0.07, trimMat, sx, 0.765, 0.13));
    });
    // Back mantle collar bar
    steve.bodyPivot.add(addBox(owned, 0.58, 0.07, 0.06, obsMat, 0, 0.74, -0.155));

    // Seamless 4-segment Opsidian cape using sliced UV textures (z = -0.165, ZERO torso clip!)
    let parent: THREE.Object3D = steve.bodyPivot;
    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Group();
      seg.position.set(0, i === 0 ? 0.72 : -0.25, i === 0 ? -0.165 : 0);
      parent.add(seg);

      const segMat = new THREE.MeshStandardMaterial({
        map: segTextures[i],
        roughness: 0.55,
        metalness: 0.25,
        emissive: variant === 'void' ? accent : '#f43f5e',
        emissiveIntensity: 0.18,
      });
      owned.materials.push(segMat);

      const panel = addBox(owned, 0.56, 0.255, 0.03, [edgeMat, edgeMat, edgeMat, edgeMat, segMat, segMat], 0, -0.1275, 0);
      seg.add(panel);
      capeSegments.push(seg);
      parent = seg;
    }

    motes = makeSparkPool(
      owned,
      root,
      6,
      variant === 'void' ? [accent, '#c084fc', secondary] : ['#f43f5e', '#fb923c', '#fde047'],
      0.042,
      true
    );
  } else if (kind === 'cat_ears') {
    const obsMat = makeOpsidianMat(owned, false);
    const obsGlowMat = makeOpsidianMat(owned, true, '#a855f7', 0.55);
    const innerMat = new THREE.MeshStandardMaterial({
      color: secondary,
      emissive: secondary,
      emissiveIntensity: 0.78,
      roughness: 0.22,
    });
    const studMat = new THREE.MeshStandardMaterial({
      color: '#c084fc',
      metalness: 0.9,
      roughness: 0.18,
      emissive: '#a855f7',
      emissiveIntensity: 0.65,
    });
    owned.materials.push(innerMat, studMat);

    // Sleek Opsidian cyber-headband wrapping cleanly flush over Steve's hair
    steve.head.add(addBox(owned, 0.54, 0.06, 0.095, obsMat, 0, 0.255, 0.02));
    steve.head.add(addBox(owned, 0.12, 0.07, 0.105, obsGlowMat, 0, 0.26, 0.02));
    steve.head.add(addOcta(owned, 0.038, innerMat, 0, 0.26, 0.075));

    const makeEar = (side: -1 | 1) => {
      const ear = new THREE.Group();
      ear.position.set(side * 0.175, 0.26, 0.02);
      ear.rotation.z = -side * 0.12;
      ear.add(addBox(owned, 0.17, 0.13, 0.085, obsMat, 0, 0.065, 0));
      ear.add(addBox(owned, 0.13, 0.09, 0.075, obsGlowMat, side * 0.015, 0.155, 0));
      ear.add(addBox(owned, 0.075, 0.065, 0.065, obsMat, side * 0.02, 0.22, 0));
      // Glowing faceted crystal inner ear
      ear.add(addBox(owned, 0.09, 0.11, 0.025, innerMat, 0, 0.085, 0.04));
      ear.add(addBox(owned, 0.05, 0.055, 0.025, innerMat, side * 0.01, 0.155, 0.04));
      // Tiny silver/amethyst ear piercing stud
      ear.add(addOcta(owned, 0.028, studMat, side * 0.095, 0.12, 0.01));
      steve.head.add(ear);
      return ear;
    };
    earLeft = makeEar(-1);
    earRight = makeEar(1);
    motes = makeSparkPool(owned, steve.head, 5, ['#a855f7', secondary, '#f5d0fe'], 0.03, true);
  } else if (kind === 'crown') {
    const obsMat = makeOpsidianMat(owned, true, '#a855f7', 0.35);
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      metalness: 0.92,
      roughness: 0.18,
      emissive: '#854d0e',
      emissiveIntensity: 0.18,
    });
    const gemMat = new THREE.MeshStandardMaterial({
      color: secondary,
      emissive: secondary,
      emissiveIntensity: 1.15,
      metalness: 0.35,
      roughness: 0.12,
    });
    const purpleMat = new THREE.MeshStandardMaterial({
      color: '#a855f7',
      emissive: '#9333ea',
      emissiveIntensity: 1.0,
      roughness: 0.15,
    });
    owned.materials.push(goldMat, gemMat, purpleMat);

    const crown = new THREE.Group();
    crown.position.set(0, 0.25, 0);
    // Obsidian base ring framed with gold trim
    crown.add(addBox(owned, 0.55, 0.085, 0.55, obsMat, 0, 0.042, 0));
    crown.add(addBox(owned, 0.565, 0.028, 0.565, goldMat, 0, 0.014, 0));
    crown.add(addBox(owned, 0.565, 0.028, 0.565, goldMat, 0, 0.088, 0));

    // Sharp alternating obsidian & gold crown spires
    const spikes: Array<[number, number, number, number, boolean]> = [
      [-0.22, 0.16, 0.22, 0.14, true],
      [0.22, 0.16, 0.22, 0.14, true],
      [-0.22, 0.16, -0.22, 0.14, true],
      [0.22, 0.16, -0.22, 0.14, true],
      [0, 0.195, 0.22, 0.2, false],
      [0, 0.195, -0.22, 0.2, false],
      [-0.22, 0.155, 0, 0.13, false],
      [0.22, 0.155, 0, 0.13, false],
    ];
    spikes.forEach(([x, y, z, h, isObs]) => {
      crown.add(addBox(owned, 0.085, h, 0.085, isObs ? obsMat : goldMat, x, y, z));
      crown.add(addOcta(owned, 0.035, isObs ? purpleMat : gemMat, x, y + h / 2 + 0.025, z));
    });

    // Inset front & side gems cleanly outside band (zero Z-fighting!)
    crown.add(addBox(owned, 0.1, 0.08, 0.035, gemMat, 0, 0.055, 0.29));
    crown.add(addBox(owned, 0.06, 0.06, 0.035, purpleMat, -0.16, 0.05, 0.29));
    crown.add(addBox(owned, 0.06, 0.06, 0.035, purpleMat, 0.16, 0.05, 0.29));
    crown.add(addBox(owned, 0.035, 0.06, 0.08, purpleMat, -0.29, 0.05, 0));
    crown.add(addBox(owned, 0.035, 0.06, 0.08, purpleMat, 0.29, 0.05, 0));

    // Levitating Opsidian crown jewel hovering above center front spire
    crownGem = addOcta(owned, 0.065, gemMat, 0, 0.42, 0.08);
    crown.add(crownGem);

    steve.head.add(crown);
  } else if (kind === 'backpack') {
    const obsPackMat = makeOpsidianMat(owned, false);
    const obsTrimMat = makeOpsidianMat(owned, true, '#a855f7', 0.35);
    const bedrollMat = new THREE.MeshStandardMaterial({
      color: '#4c1d95',
      roughness: 0.72,
    });
    const strapMat = new THREE.MeshStandardMaterial({
      color: '#2d1c4f',
      roughness: 0.65,
      metalness: 0.28,
    });
    const metalMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      metalness: 0.9,
      roughness: 0.18,
    });
    const glowMat = new THREE.MeshStandardMaterial({
      color: '#c084fc',
      emissive: '#a855f7',
      emissiveIntensity: 1.5,
      roughness: 0.15,
    });
    owned.materials.push(bedrollMat, strapMat, metalMat, glowMat);

    // Mounted cleanly on bodyPivot (NOT torso!) at z = -0.245 so front sits flush at -0.135 behind Steve's back (-0.125)
    const pack = new THREE.Group();
    pack.position.set(0, 0.4, -0.245);
    pack.add(addBox(owned, 0.44, 0.56, 0.22, obsPackMat, 0, 0, 0));
    pack.add(addBox(owned, 0.46, 0.08, 0.23, obsTrimMat, 0, 0.2, 0));
    pack.add(addBox(owned, 0.34, 0.22, 0.075, obsTrimMat, 0, -0.12, -0.14));
    pack.add(addBox(owned, 0.09, 0.08, 0.045, metalMat, 0, -0.02, -0.175));
    // Side pouches
    pack.add(addBox(owned, 0.09, 0.28, 0.15, strapMat, -0.26, -0.09, 0));
    pack.add(addBox(owned, 0.09, 0.28, 0.15, strapMat, 0.26, -0.09, 0));
    // Glowing violet crystal lantern hanging from left side pouch
    pack.add(addBox(owned, 0.06, 0.04, 0.06, metalMat, -0.27, 0.09, 0.04));
    lanternGlow = addOcta(owned, 0.065, glowMat, -0.27, 0.01, 0.04);
    pack.add(lanternGlow);
    // Bedroll on top with gold/silver buckles
    pack.add(addBox(owned, 0.48, 0.13, 0.14, bedrollMat, 0, 0.34, 0));
    pack.add(addBox(owned, 0.05, 0.145, 0.155, metalMat, -0.15, 0.34, 0));
    pack.add(addBox(owned, 0.05, 0.145, 0.155, metalMat, 0.15, 0.34, 0));
    // Mini Opsidian pickaxe strapped diagonally across back
    const pick = new THREE.Group();
    pick.position.set(0.02, 0.02, -0.145);
    pick.rotation.z = -0.68;
    pick.add(addBox(owned, 0.045, 0.48, 0.04, new THREE.MeshStandardMaterial({ color: '#5c3923', roughness: 0.85 }), 0, 0, 0));
    pick.add(addBox(owned, 0.26, 0.055, 0.045, glowMat, 0, 0.22, 0));
    owned.materials.push((pick.children[0] as THREE.Mesh).material as THREE.Material);
    pack.add(pick);

    steve.bodyPivot.add(pack);

    // Shoulder straps wrapping cleanly OUTSIDE torso (depth 0.28 > torso 0.25)
    steve.bodyPivot.add(addBox(owned, 0.075, 0.62, 0.28, strapMat, -0.155, 0.45, 0));
    steve.bodyPivot.add(addBox(owned, 0.075, 0.62, 0.28, strapMat, 0.155, 0.45, 0));
    steve.bodyPivot.add(addBox(owned, 0.085, 0.05, 0.04, metalMat, -0.155, 0.56, 0.145));
    steve.bodyPivot.add(addBox(owned, 0.085, 0.05, 0.04, metalMat, 0.155, 0.56, 0.145));
  } else if (kind === 'aura') {
    auraGroup = new THREE.Group();
    root.add(auraGroup);

    const obsMat = makeOpsidianMat(owned, true, '#a855f7', 0.45);
    const ringGeo1 = new THREE.TorusGeometry(0.72, 0.03, 6, 8);
    const ringGeo2 = new THREE.TorusGeometry(0.56, 0.022, 6, 8);
    const shardGeo = new THREE.OctahedronGeometry(0.082, 0);
    owned.geometries.push(ringGeo1, ringGeo2, shardGeo);

    const ringMat1 = new THREE.MeshStandardMaterial({
      color: accent,
      emissive: accent,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });
    const ringMat2 = new THREE.MeshStandardMaterial({
      color: '#a855f7',
      emissive: '#a855f7',
      emissiveIntensity: 1.3,
      roughness: 0.2,
    });
    owned.materials.push(ringMat1, ringMat2);

    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    ring1.rotation.x = Math.PI / 2;
    ring1.position.y = 0.08;
    auraGroup.add(ring1);

    auraRing2 = new THREE.Mesh(ringGeo2, ringMat2);
    auraRing2.rotation.x = Math.PI / 2 + 0.18;
    auraRing2.position.y = 0.34;
    auraGroup.add(auraRing2);

    // 6 Orbiting faceted obsidian & cyan crystal shards at safe radius (0.72+)
    for (let i = 0; i < 6; i++) {
      const shard = new THREE.Mesh(shardGeo, i % 3 === 0 ? obsMat : i % 2 === 0 ? ringMat1 : ringMat2);
      auraGroup.add(shard);
      auraShards.push(shard);
    }
    motes = makeSparkPool(owned, root, 10, [accent, '#c084fc', secondary], 0.04, true);
  } else if (kind === 'obsidian_horns') {
    const obsMat = makeOpsidianMat(owned, false);
    const glowMat = new THREE.MeshStandardMaterial({
      color: accent,
      emissive: accent,
      emissiveIntensity: 1.35,
      roughness: 0.18,
    });
    const tipMat = new THREE.MeshStandardMaterial({
      color: secondary,
      emissive: secondary,
      emissiveIntensity: 1.15,
      roughness: 0.2,
    });
    owned.materials.push(glowMat, tipMat);

    // Swept Opsidian curved demon horns with glowing rune bands
    [-1, 1].forEach((side) => {
      const h = new THREE.Group();
      h.position.set(side * 0.24, 0.17, 0.04);
      h.rotation.z = -side * 0.35;
      h.add(addBox(owned, 0.12, 0.14, 0.12, obsMat, 0, 0.06, 0));
      h.add(addBox(owned, 0.135, 0.035, 0.135, glowMat, 0, 0.11, 0));
      const mid = new THREE.Group();
      mid.position.set(side * 0.04, 0.13, -0.02);
      mid.rotation.z = side * 0.25;
      mid.rotation.x = 0.25;
      mid.add(addBox(owned, 0.095, 0.18, 0.095, obsMat, 0, 0.09, 0));
      mid.add(addBox(owned, 0.105, 0.03, 0.105, tipMat, 0, 0.13, 0));
      mid.add(addOcta(owned, 0.055, tipMat, 0, 0.23, 0));
      h.add(mid);
      steve.head.add(h);
    });
    motes = makeSparkPool(owned, steve.head, 6, [accent, secondary, '#c084fc'], 0.032, true);
  } else if (kind === 'shield_back') {
    const obsMat = makeOpsidianMat(owned, true, '#a855f7', 0.38);
    const frameMat = new THREE.MeshStandardMaterial({
      color: '#1e1b2e',
      metalness: 0.9,
      roughness: 0.2,
    });
    const gemMat = new THREE.MeshStandardMaterial({
      color: accent,
      emissive: accent,
      emissiveIntensity: 1.4,
      roughness: 0.15,
    });
    owned.materials.push(frameMat, gemMat);

    // Massive Opsidian Kite Shield strapped diagonally behind Steve's torso
    const shield = new THREE.Group();
    shield.position.set(0, 0.42, -0.175);
    shield.rotation.z = 0.24;
    shield.add(addBox(owned, 0.56, 0.62, 0.065, frameMat, 0, 0.04, 0));
    shield.add(addBox(owned, 0.44, 0.5, 0.075, obsMat, 0, 0.04, -0.01));
    shield.add(addBox(owned, 0.4, 0.18, 0.062, frameMat, 0, -0.32, 0));
    shield.add(addBox(owned, 0.22, 0.14, 0.058, frameMat, 0, -0.44, 0));
    // Glowing diamond emblem core
    shieldGem = addOcta(owned, 0.125, gemMat, 0, 0.06, -0.07);
    shield.add(shieldGem);
    // Straps wrapping shoulders
    steve.bodyPivot.add(addBox(owned, 0.075, 0.6, 0.275, frameMat, -0.14, 0.44, 0));
    steve.bodyPivot.add(addBox(owned, 0.075, 0.6, 0.275, frameMat, 0.14, 0.44, 0));
    steve.bodyPivot.add(shield);
    motes = makeSparkPool(owned, root, 6, [accent, secondary, '#ffffff'], 0.038, true);
  } else if (kind === 'scarf_void') {
    const scarfMat = makeOpsidianMat(owned, true, accent, 0.35);
    const trimMat = new THREE.MeshStandardMaterial({
      color: secondary,
      emissive: secondary,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    });
    owned.materials.push(trimMat);

    // Collar wrapping cleanly around Steve's neck (top of torso y = 0.72)
    steve.bodyPivot.add(addBox(owned, 0.58, 0.13, 0.34, scarfMat, 0, 0.71, 0));
    steve.bodyPivot.add(addBox(owned, 0.6, 0.035, 0.36, trimMat, 0, 0.66, 0));
    // Front clasp knot
    steve.bodyPivot.add(addOcta(owned, 0.06, trimMat, 0, 0.69, 0.18));

    // Billowing 3-segment scarf tail trailing behind Steve's left shoulder
    let parent: THREE.Object3D = steve.bodyPivot;
    for (let i = 0; i < 3; i++) {
      const seg = new THREE.Group();
      seg.position.set(i === 0 ? 0.16 : 0, i === 0 ? 0.69 : -0.22, i === 0 ? -0.18 : 0);
      parent.add(seg);
      seg.add(addBox(owned, 0.16 - i * 0.015, 0.23, 0.035, i === 2 ? trimMat : scarfMat, 0, -0.115, 0));
      scarfSegments.push(seg);
      parent = seg;
    }
    motes = makeSparkPool(owned, root, 5, [accent, secondary], 0.038, true);
  }

  const isBackItem =
    kind === 'wings' ||
    kind === 'angel_wings' ||
    kind === 'cloak_void' ||
    kind === 'cloak_nether' ||
    kind === 'backpack' ||
    kind === 'shield_back' ||
    kind === 'scarf_void';

  return {
    root,
    cameraPos: isBackItem
      ? kind === 'wings' || kind === 'angel_wings'
        ? [1.55, 1.48, -3.55]
        : [1.5, 1.45, -3.1]
      : [0.85, 1.52, 3.45],
    lookAt: [0, 1.04, 0],
    update: (t) => {
      // Heroic subtle breathing idle
      steve.headPivot.rotation.y = Math.sin(t * 1.4) * 0.14;
      steve.headPivot.rotation.x = Math.sin(t * 1.0) * 0.04;
      steve.rightArmPivot.rotation.z = -0.06 - Math.sin(t * 1.8) * 0.03;
      steve.leftArmPivot.rotation.z = 0.06 + Math.sin(t * 1.8) * 0.03;
      steve.group.position.y = Math.sin(t * 1.8) * 0.025;

      // FIXED wing flap direction: BOTH wings sweep backward (-Z) behind Steve!
      if (wingLeftPivot && wingRightPivot && wingLeftTipPivot && wingRightTipPivot) {
        const flap = Math.sin(t * 3.8);
        wingLeftPivot.rotation.y = -(0.42 + flap * 0.3);
        wingRightPivot.rotation.y = 0.42 + flap * 0.3;
        wingLeftTipPivot.rotation.y = -flap * 0.28;
        wingRightTipPivot.rotation.y = flap * 0.28;
      }
      if (haloGroup) {
        haloGroup.rotation.y = t * 1.2;
        haloGroup.position.y = 0.63 + Math.sin(t * 2.5) * 0.025;
      }

      if (capeSegments.length > 0) {
        capeSegments.forEach((seg, idx) => {
          seg.rotation.x = (idx === 0 ? 0.18 : 0.05) + Math.sin(t * 4.2 - idx * 0.85) * (0.06 + idx * 0.04);
        });
      }

      if (earLeft && earRight) {
        const twitch = Math.sin(t * 2.4);
        earLeft.rotation.z = 0.12 + (twitch > 0.85 ? Math.sin(t * 28) * 0.12 : 0);
        earRight.rotation.z = -0.12 - (twitch < -0.85 ? Math.sin(t * 28) * 0.12 : 0);
      }

      if (crownGem) {
        crownGem.rotation.y = t * 2.6;
        crownGem.position.y = 0.42 + Math.sin(t * 3.2) * 0.035;
      }

      if (lanternGlow) {
        lanternGlow.rotation.y = t * 2.0;
      }

      if (shieldGem) {
        shieldGem.rotation.y = t * 2.2;
      }

      if (scarfSegments.length > 0) {
        scarfSegments.forEach((seg, idx) => {
          seg.rotation.x = (idx === 0 ? 0.34 : 0.08) + Math.sin(t * 5.2 - idx * 0.9) * (0.1 + idx * 0.06);
          seg.rotation.z = Math.cos(t * 3.4 - idx * 0.6) * 0.08;
        });
      }

      if (auraGroup) {
        auraGroup.rotation.y = t * 0.95;
        if (auraRing2) {
          auraRing2.rotation.z = -t * 1.8;
        }
        auraShards.forEach((shard, i) => {
          const ang = (i / auraShards.length) * Math.PI * 2 + t * 1.2;
          const r = 0.72 + Math.sin(t * 2.2 + i) * 0.08;
          shard.position.set(
            Math.cos(ang) * r,
            0.28 + ((t * 0.36 + i * 0.2) % 1) * 1.48,
            Math.sin(ang) * r
          );
          shard.rotation.set(t * 2.4 + i, t * 3.2, 0);
        });
      }

      if (motes.length > 0) {
        motes.forEach((m, i) => {
          m.visible = true;
          const p = (t * 0.55 + i / motes.length) % 1;
          const a = t * 1.1 + (i / motes.length) * Math.PI * 2;
          const isHead = kind === 'cat_ears' || kind === 'obsidian_horns';
          const r = isHead ? 0.38 : 0.68;
          m.position.set(
            Math.cos(a) * r,
            (isHead ? 0.16 : 0.25) + p * (isHead ? 0.44 : 1.5),
            Math.sin(a) * r + (isBackItem ? -0.18 : 0)
          );
          m.scale.setScalar(Math.sin(p * Math.PI) * 1.0);
          m.rotation.set(t * 3 + i, t * 2, 0);
        });
      }
    },
    dispose: () => disposeOwned(owned),
  };
}

// ==========================================
// 3. PETS (STRICTLY standalone richly detailed 3D voxel pets — NO STEVE!)
// ==========================================
function buildPetModel(kind: string, accent: string, secondary: string): ModelController {
  const owned = createOwned();
  const bank = getSharedTextureBank();
  const root = new THREE.Group();
  const shadow = addShadowDisc(owned, 0.7, 0.52);
  root.add(shadow);

  const pet = new THREE.Group();
  root.add(pet);

  if (kind === 'wolf') {
    const furMat = new THREE.MeshStandardMaterial({ map: bank.wolfFur, roughness: 0.9 });
    const faceMat = new THREE.MeshStandardMaterial({ map: bank.wolfFace, roughness: 0.88 });
    const innerEarMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.82 });
    const collarMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.35, metalness: 0.2 });
    const tagMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      metalness: 0.9,
      roughness: 0.2,
      emissive: '#a16207',
      emissiveIntensity: 0.2,
    });
    const noseMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.3 });
    const tongueMat = new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.55 });
    const pawMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.85 });
    owned.materials.push(furMat, faceMat, innerEarMat, collarMat, tagMat, noseMat, tongueMat, pawMat);

    // Body + fluffy chest mane
    pet.add(addBox(owned, 0.52, 0.44, 0.72, furMat, 0, 0.5, -0.06));
    pet.add(addBox(owned, 0.58, 0.5, 0.34, furMat, 0, 0.54, 0.22));
    // Sleek neck collar with dangling golden tag (sits cleanly at neck!)
    pet.add(addBox(owned, 0.46, 0.08, 0.14, collarMat, 0, 0.62, 0.39));
    pet.add(addBox(owned, 0.09, 0.09, 0.04, tagMat, 0, 0.54, 0.47));

    // Big adorable Wolf Pup head
    const head = new THREE.Group();
    head.position.set(0, 0.68, 0.48);
    head.add(addBox(owned, 0.54, 0.5, 0.5, [furMat, furMat, furMat, furMat, faceMat, furMat], 0, 0.14, 0));
    // Perked layered ears with darker inner ear
    [-0.19, 0.19].forEach((ex) => {
      head.add(addBox(owned, 0.16, 0.18, 0.11, furMat, ex, 0.46, -0.06));
      head.add(addBox(owned, 0.08, 0.1, 0.04, innerEarMat, ex, 0.44, 0.0));
    });
    // Fluffy snout, wet nose & cute pink tongue
    head.add(addBox(owned, 0.26, 0.2, 0.26, furMat, 0, 0.03, 0.36));
    head.add(addBox(owned, 0.12, 0.08, 0.05, noseMat, 0, 0.08, 0.495));
    const tongue = addBox(owned, 0.09, 0.06, 0.07, tongueMat, 0, -0.06, 0.44);
    tongue.rotation.x = 0.25;
    head.add(tongue);
    pet.add(head);

    // 4 hip-pivoted puppy legs with bright white paws
    const legs = [
      [-0.16, 0.18],
      [0.16, 0.18],
      [-0.16, -0.28],
      [0.16, -0.28],
    ].map(([lx, lz]) => {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.34, lz);
      lp.add(addBox(owned, 0.16, 0.28, 0.16, furMat, 0, -0.14, 0));
      lp.add(addBox(owned, 0.165, 0.07, 0.175, pawMat, 0, -0.305, 0.01));
      pet.add(lp);
      return lp;
    });

    // Fluffy curved tail with white tip
    const tail = new THREE.Group();
    tail.position.set(0, 0.62, -0.4);
    tail.add(addBox(owned, 0.16, 0.16, 0.38, furMat, 0, 0.02, -0.19));
    tail.add(addBox(owned, 0.14, 0.14, 0.14, pawMat, 0, 0.06, -0.42));
    pet.add(tail);

    const motes = makeSparkPool(owned, root, 4, ['#fb7185', '#fef08a', '#ffffff'], 0.045, true);

    return {
      root,
      cameraPos: [1.35, 1.12, 2.3],
      lookAt: [0, 0.56, 0.06],
      update: (t) => {
        const hop = Math.abs(Math.sin(t * 4.4));
        pet.position.y = hop * 0.14;
        shadow.scale.setScalar(1 - hop * 0.18);
        head.rotation.z = Math.sin(t * 2.1) * 0.14;
        head.rotation.y = Math.sin(t * 1.4) * 0.14;
        tail.rotation.y = Math.sin(t * 11) * 0.55;
        tail.rotation.x = 0.52;
        tongue.scale.y = 0.85 + Math.sin(t * 8) * 0.18;
        legs.forEach((l, i) => {
          l.rotation.x = Math.sin(t * 8.8 + (i % 2 === 0 ? 0 : Math.PI)) * 0.22;
        });
        motes.forEach((m, i) => {
          m.visible = true;
          const p = (t * 0.6 + i * 0.25) % 1;
          m.position.set(
            Math.sin(t * 2 + i * 2) * 0.48,
            0.78 + p * 0.72,
            0.2 + Math.cos(t * 1.5 + i) * 0.35
          );
          m.scale.setScalar(Math.sin(p * Math.PI) * 0.9);
          m.rotation.set(t * 3, t * 2, 0);
        });
      },
      dispose: () => disposeOwned(owned),
    };
  }

  if (kind === 'cat') {
    const frontMat = new THREE.MeshStandardMaterial({ map: bank.catFurFront, roughness: 0.86 });
    const sideMat = new THREE.MeshStandardMaterial({ map: bank.catFurSide, roughness: 0.86 });
    const backMat = new THREE.MeshStandardMaterial({ map: bank.catFurBack, roughness: 0.86 });
    const topMat = new THREE.MeshStandardMaterial({ map: bank.catFurTop, roughness: 0.86 });
    const earMat = new THREE.MeshStandardMaterial({ color: '#c99455', roughness: 0.86 });
    const innerEarMat = new THREE.MeshStandardMaterial({ color: '#f9a8d4', roughness: 0.65 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: '#6e4521', roughness: 0.88 });
    const pawMat = new THREE.MeshStandardMaterial({ color: '#f5e6d3', roughness: 0.85 });
    const collarMat = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.4 });
    const bellMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      metalness: 0.92,
      roughness: 0.16,
      emissive: '#a16207',
      emissiveIntensity: 0.2,
    });
    const whiskerMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
    owned.materials.push(frontMat, sideMat, backMat, topMat, earMat, innerEarMat, stripeMat, pawMat, collarMat, bellMat, whiskerMat);

    // Striped body
    pet.add(
      addBox(
        owned,
        0.42,
        0.34,
        0.74,
        [sideMat, sideMat, topMat, pawMat, backMat, backMat],
        0,
        0.42,
        -0.02
      )
    );
    // Collar & tiny golden bell
    pet.add(addBox(owned, 0.36, 0.06, 0.14, collarMat, 0, 0.5, 0.33));
    pet.add(addOcta(owned, 0.048, bellMat, 0, 0.44, 0.42));

    // Striped head, pointed pink ears & crisp voxel whiskers
    const head = new THREE.Group();
    head.position.set(0, 0.56, 0.46);
    head.add(
      addBox(
        owned,
        0.44,
        0.38,
        0.4,
        [sideMat, sideMat, topMat, pawMat, frontMat, backMat],
        0,
        0.08,
        0
      )
    );
    [-0.14, 0.14].forEach((ex) => {
      head.add(addBox(owned, 0.11, 0.13, 0.085, earMat, ex, 0.325, 0.02));
      head.add(addBox(owned, 0.06, 0.075, 0.03, innerEarMat, ex, 0.315, 0.06));
      // Whiskers
      const s = Math.sign(ex);
      head.add(addBox(owned, 0.12, 0.02, 0.02, whiskerMat, s * 0.25, 0.02, 0.19));
      head.add(addBox(owned, 0.11, 0.02, 0.02, whiskerMat, s * 0.24, -0.025, 0.19));
    });
    // Cute muzzle bump
    head.add(addBox(owned, 0.18, 0.1, 0.06, pawMat, 0, -0.01, 0.21));
    pet.add(head);

    // 4 striped legs with white mittens
    const legs = [
      [-0.13, 0.22],
      [0.13, 0.22],
      [-0.13, -0.26],
      [0.13, -0.26],
    ].map(([lx, lz]) => {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.32, lz);
      lp.add(addBox(owned, 0.12, 0.24, 0.12, earMat, 0, -0.12, 0));
      lp.add(addBox(owned, 0.125, 0.09, 0.125, pawMat, 0, -0.275, 0.005));
      pet.add(lp);
      return lp;
    });

    // Articulated 3-segment playful curved tail
    const tail1 = new THREE.Group();
    tail1.position.set(0, 0.5, -0.37);
    tail1.add(addBox(owned, 0.09, 0.09, 0.28, stripeMat, 0, 0, -0.14));
    const tail2 = new THREE.Group();
    tail2.position.set(0, 0, -0.26);
    tail2.add(addBox(owned, 0.085, 0.085, 0.26, earMat, 0, 0, -0.13));
    const tail3 = new THREE.Group();
    tail3.position.set(0, 0, -0.24);
    tail3.add(addBox(owned, 0.08, 0.08, 0.16, pawMat, 0, 0, -0.08));
    tail2.add(tail3);
    tail1.add(tail2);
    pet.add(tail1);

    const motes = makeSparkPool(owned, root, 4, ['#10b981', '#fef08a', '#f9a8d4'], 0.04, true);

    return {
      root,
      cameraPos: [1.32, 1.04, 2.25],
      lookAt: [0, 0.48, 0.06],
      update: (t) => {
        pet.position.y = Math.sin(t * 2.8) * 0.04;
        head.rotation.y = Math.sin(t * 1.8) * 0.18;
        head.rotation.z = Math.sin(t * 2.3) * 0.08;
        tail1.rotation.x = 0.65 + Math.sin(t * 3.5) * 0.14;
        tail1.rotation.y = Math.sin(t * 3.5) * 0.35;
        tail2.rotation.x = 0.32 + Math.cos(t * 3.5) * 0.18;
        tail3.rotation.y = Math.sin(t * 3.5 - 0.8) * 0.28;
        legs.forEach((l, i) => {
          l.rotation.x = Math.sin(t * 3.2 + (i % 2 === 0 ? 0 : Math.PI)) * 0.12;
        });
        motes.forEach((m, i) => {
          m.visible = true;
          const p = (t * 0.5 + i * 0.25) % 1;
          m.position.set(Math.cos(t + i * 1.6) * 0.44, 0.68 + p * 0.6, Math.sin(t + i * 1.6) * 0.42);
          m.scale.setScalar(Math.sin(p * Math.PI) * 0.85);
          m.rotation.set(t * 3, t * 2, 0);
        });
      },
      dispose: () => disposeOwned(owned),
    };
  }

  if (kind === 'allay') {
    const faceMat = new THREE.MeshStandardMaterial({
      map: bank.allayFace,
      emissive: accent,
      emissiveIntensity: 0.48,
      roughness: 0.22,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      map: bank.allaySkin,
      emissive: accent,
      emissiveIntensity: 0.42,
      roughness: 0.25,
    });
    const wingMat = new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      emissive: secondary,
      emissiveIntensity: 0.68,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });
    const wingEdgeMat = new THREE.MeshStandardMaterial({
      color: '#f0f9ff',
      emissive: '#38bdf8',
      emissiveIntensity: 0.9,
    });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: '#c084fc',
      emissive: '#a855f7',
      emissiveIntensity: 1.5,
      metalness: 0.4,
      roughness: 0.12,
    });
    owned.materials.push(faceMat, skinMat, wingMat, wingEdgeMat, crystalMat);

    // Expressive Allay head + flowing hair tuft behind!
    const head = new THREE.Group();
    head.position.set(0, 0.92, 0);
    head.add(addBox(owned, 0.48, 0.48, 0.48, [skinMat, skinMat, skinMat, skinMat, faceMat, skinMat], 0, 0, 0));
    head.add(addBox(owned, 0.26, 0.18, 0.22, skinMat, 0, 0.2, -0.22));
    head.add(addBox(owned, 0.16, 0.12, 0.16, skinMat, 0, 0.12, -0.34));
    pet.add(head);

    // Tapered spirit torso & floating wispy tail
    pet.add(addBox(owned, 0.28, 0.34, 0.2, skinMat, 0, 0.51, 0));
    pet.add(addBox(owned, 0.2, 0.14, 0.14, wingMat, 0, 0.3, -0.02));

    // Arms holding a glowing Opsidian Amethyst shard!
    const armL = addBox(owned, 0.11, 0.26, 0.11, skinMat, -0.2, 0.5, 0.11);
    armL.rotation.x = -0.85;
    armL.rotation.z = -0.18;
    const armR = addBox(owned, 0.11, 0.26, 0.11, skinMat, 0.2, 0.5, 0.11);
    armR.rotation.x = -0.85;
    armR.rotation.z = 0.18;
    pet.add(armL, armR);
    const heldShard = addOcta(owned, 0.095, crystalMat, 0, 0.44, 0.28);
    pet.add(heldShard);

    // Sculpted 2-segment translucent fairy wings
    const makeAllayWing = (side: -1 | 1) => {
      const w = new THREE.Group();
      w.position.set(side * 0.08, 0.58, -0.12);
      w.add(addBox(owned, 0.38, 0.26, 0.02, wingMat, side * 0.19, 0.06, 0));
      w.add(addBox(owned, 0.36, 0.04, 0.03, wingEdgeMat, side * 0.18, 0.18, 0));
      w.add(addBox(owned, 0.28, 0.16, 0.02, wingMat, side * 0.44, 0.14, 0));
      pet.add(w);
      return w;
    };
    const wL = makeAllayWing(-1);
    const wR = makeAllayWing(1);

    const motes = makeSparkPool(owned, root, 8, ['#e0f2fe', accent, '#c084fc', secondary], 0.046, true);

    return {
      root,
      cameraPos: [0.95, 1.08, 2.25],
      lookAt: [0, 0.68, 0],
      update: (t) => {
        const hover = Math.sin(t * 3.4);
        pet.position.y = 0.08 + hover * 0.14;
        pet.rotation.z = Math.sin(t * 2.0) * 0.08;
        head.rotation.y = Math.sin(t * 1.6) * 0.15;
        wL.rotation.y = -(0.55 + Math.sin(t * 14) * 0.38);
        wR.rotation.y = 0.55 + Math.sin(t * 14) * 0.38;
        heldShard.rotation.y = t * 2.8;
        heldShard.rotation.z = Math.sin(t * 2.2) * 0.2;
        shadow.scale.setScalar(0.85 - hover * 0.12);
        motes.forEach((m, i) => {
          m.visible = true;
          const a = t * 1.9 + (i / motes.length) * Math.PI * 2;
          m.position.set(
            Math.cos(a) * 0.52,
            0.52 + Math.sin(t * 2.8 + i) * 0.34,
            Math.sin(a) * 0.52
          );
          m.rotation.set(t * 3 + i, t * 2, 0);
        });
      },
      dispose: () => disposeOwned(owned),
    };
  }

  if (kind === 'dragon') {
    const scaleMat = new THREE.MeshStandardMaterial({ map: bank.dragonScale, roughness: 0.36, metalness: 0.52 });
    const spineMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.35, metalness: 0.68 });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: '#e879f9',
      emissive: accent,
      emissiveIntensity: 2.0,
      roughness: 0.15,
    });
    const wingMemMat = new THREE.MeshStandardMaterial({
      color: '#2e1065',
      emissive: accent,
      emissiveIntensity: 0.35,
      roughness: 0.42,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    });
    const glowTrimMat = new THREE.MeshStandardMaterial({
      color: '#c084fc',
      emissive: '#a855f7',
      emissiveIntensity: 1.2,
    });
    owned.materials.push(scaleMat, spineMat, eyeMat, wingMemMat, glowTrimMat);

    // Sculpted Ender/Opsidian Dragon body + chest glow + spines
    pet.add(addBox(owned, 0.46, 0.36, 0.72, scaleMat, 0, 0.74, 0));
    pet.add(addBox(owned, 0.28, 0.08, 0.56, glowTrimMat, 0, 0.55, 0));
    for (let i = -1; i <= 1; i++) {
      pet.add(addBox(owned, 0.09, 0.14, 0.12, spineMat, 0, 0.98, i * 0.22));
    }

    // 4 tiny tucked dragon legs with claws
    [
      [-0.19, 0.2],
      [0.19, 0.2],
      [-0.19, -0.22],
      [0.19, -0.22],
    ].forEach(([lx, lz]) => {
      const claw = addBox(owned, 0.11, 0.24, 0.13, scaleMat, lx, 0.52, lz);
      claw.rotation.x = 0.55;
      pet.add(claw);
    });

    // Articulated neck & head with animated lower jaw
    const neck = new THREE.Group();
    neck.position.set(0, 0.82, 0.34);
    neck.add(addBox(owned, 0.24, 0.22, 0.24, scaleMat, 0, 0.05, 0.08));
    neck.add(addBox(owned, 0.07, 0.1, 0.08, spineMat, 0, 0.2, 0.08));

    const head = new THREE.Group();
    head.position.set(0, 0.08, 0.22);
    head.add(addBox(owned, 0.34, 0.28, 0.34, scaleMat, 0, 0.06, 0.08));
    // Upper snout
    head.add(addBox(owned, 0.24, 0.11, 0.26, scaleMat, 0, 0.02, 0.32));
    // Lower jaw (animated!)
    const jaw = new THREE.Group();
    jaw.position.set(0, -0.04, 0.2);
    jaw.add(addBox(owned, 0.22, 0.075, 0.25, scaleMat, 0, -0.02, 0.11));
    head.add(jaw);
    // Swept horns
    [-0.11, 0.11].forEach((hx) => {
      const horn = addBox(owned, 0.065, 0.18, 0.065, spineMat, hx, 0.25, -0.02);
      horn.rotation.x = -0.35;
      head.add(horn);
      // Glowing eyes placed cleanly outside head front face (0.08 + 0.17 = 0.25 -> eye at z = 0.265, zero Z-fighting!)
      head.add(addBox(owned, 0.09, 0.055, 0.03, eyeMat, hx, 0.09, 0.265));
    });
    neck.add(head);
    pet.add(neck);

    // Articulated 2-segment Opsidian Dragon wings
    const makeDragWing = (side: -1 | 1) => {
      const base = new THREE.Group();
      base.position.set(side * 0.22, 0.88, 0.08);
      base.add(addBox(owned, 0.52, 0.07, 0.07, spineMat, side * 0.26, 0.05, 0));
      base.add(addBox(owned, 0.48, 0.035, 0.42, wingMemMat, side * 0.24, 0.01, -0.2));
      const tip = new THREE.Group();
      tip.position.set(side * 0.52, 0.05, 0);
      tip.add(addBox(owned, 0.48, 0.06, 0.06, spineMat, side * 0.24, 0.02, -0.04));
      tip.add(addBox(owned, 0.44, 0.028, 0.36, wingMemMat, side * 0.22, -0.01, -0.2));
      tip.add(addBox(owned, 0.065, 0.05, 0.18, glowTrimMat, side * 0.44, 0.02, 0.06));
      base.add(tip);
      pet.add(base);
      return { base, tip };
    };
    const wL = makeDragWing(-1);
    const wR = makeDragWing(1);

    // Segmented dragon tail with diamond spade tip
    const tail1 = new THREE.Group();
    tail1.position.set(0, 0.74, -0.36);
    tail1.add(addBox(owned, 0.18, 0.18, 0.3, scaleMat, 0, 0, -0.15));
    tail1.add(addBox(owned, 0.06, 0.09, 0.09, spineMat, 0, 0.13, -0.14));
    const tail2 = new THREE.Group();
    tail2.position.set(0, -0.02, -0.28);
    tail2.add(addBox(owned, 0.13, 0.13, 0.28, scaleMat, 0, 0, -0.14));
    tail2.add(addOcta(owned, 0.1, glowTrimMat, 0, 0, -0.34));
    tail1.add(tail2);
    pet.add(tail1);

    const embers = makeSparkPool(owned, root, 8, ['#e879f9', accent, secondary, '#ffffff'], 0.048, true);

    return {
      root,
      cameraPos: [1.55, 1.38, 2.85],
      lookAt: [0, 0.74, 0],
      update: (t) => {
        const hover = Math.sin(t * 3.6);
        pet.position.y = hover * 0.14;
        shadow.scale.setScalar(1 - hover * 0.15);
        const flap = Math.sin(t * 6.5);
        wL.base.rotation.z = 0.2 + flap * 0.52;
        wR.base.rotation.z = -(0.2 + flap * 0.52);
        wL.tip.rotation.z = flap * 0.32;
        wR.tip.rotation.z = -flap * 0.32;
        neck.rotation.x = Math.sin(t * 2.4) * 0.08;
        head.rotation.x = Math.sin(t * 2.4) * 0.12;
        jaw.rotation.x = 0.1 + Math.abs(Math.sin(t * 3.2)) * 0.22;
        tail1.rotation.y = Math.sin(t * 4.5) * 0.22;
        tail2.rotation.y = Math.sin(t * 4.5 - 0.8) * 0.28;
        embers.forEach((e, i) => {
          e.visible = true;
          const p = (t * 0.8 + i / embers.length) % 1;
          const a = t * 1.4 + (i / embers.length) * Math.PI * 2;
          e.position.set(
            Math.cos(a) * (0.45 + p * 0.35),
            0.35 + p * 1.15,
            Math.sin(a) * (0.45 + p * 0.35)
          );
          e.scale.setScalar(Math.sin(p * Math.PI) * 1.0);
          e.rotation.set(t * 4 + i, t * 3, 0);
        });
      },
      dispose: () => disposeOwned(owned),
    };
  }

  if (kind === 'slime') {
    const outerMat = new THREE.MeshStandardMaterial({
      map: bank.slimeJelly,
      color: accent,
      emissive: accent,
      emissiveIntensity: 0.28,
      transparent: true,
      opacity: 0.56,
      roughness: 0.14,
      depthWrite: false,
    });
    const innerMat = new THREE.MeshStandardMaterial({
      color: secondary,
      emissive: accent,
      emissiveIntensity: 0.52,
      roughness: 0.3,
    });
    const faceMat = new THREE.MeshBasicMaterial({ color: '#052e16' });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: '#c084fc',
      emissive: '#a855f7',
      emissiveIntensity: 1.2,
      roughness: 0.15,
    });
    const stemMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.7 });
    owned.materials.push(outerMat, innerMat, faceMat, crystalMat, stemMat);

    const inner = addBox(owned, 0.54, 0.54, 0.54, innerMat, 0, 0.42, 0);
    const outer = addBox(owned, 0.84, 0.84, 0.84, outerMat, 0, 0.42, 0);
    outer.renderOrder = 2;
    // Crisp expressive pixel face nestled cleanly inside the jelly front
    const eyeL = addBox(owned, 0.13, 0.13, 0.05, faceMat, -0.18, 0.49, 0.295);
    const eyeR = addBox(owned, 0.13, 0.13, 0.05, faceMat, 0.18, 0.49, 0.295);
    const mouth = addBox(owned, 0.14, 0.08, 0.05, faceMat, 0, 0.3, 0.295);
    // Cute crystal sprout on top of slime head!
    const sprout = new THREE.Group();
    sprout.position.set(0, 0.84, 0);
    sprout.add(addBox(owned, 0.05, 0.12, 0.05, stemMat, 0, 0.06, 0));
    sprout.add(addOcta(owned, 0.075, crystalMat, 0, 0.16, 0));
    pet.add(inner, eyeL, eyeR, mouth, outer, sprout);

    const bubbles = makeSparkPool(owned, root, 6, ['#86efac', accent, '#c084fc'], 0.06, false);

    return {
      root,
      cameraPos: [1.18, 1.05, 2.3],
      lookAt: [0, 0.46, 0],
      update: (t) => {
        const s = Math.sin(t * 4.5);
        const hop = Math.max(0, s);
        pet.position.y = hop * 0.42;
        const squash = s < 0 ? 1 + Math.abs(s) * 0.18 : 1 - hop * 0.08;
        pet.scale.set(squash, 1 / squash, squash);
        sprout.rotation.z = Math.sin(t * 3.8) * 0.16;
        shadow.scale.setScalar(1 - hop * 0.35);
        bubbles.forEach((b, i) => {
          b.visible = true;
          const p = (t * 0.7 + i / bubbles.length) % 1;
          const a = i * 1.1 + t * 0.9;
          b.position.set(Math.cos(a) * 0.56, 0.18 + p * 0.95, Math.sin(a) * 0.56);
          b.scale.setScalar(Math.sin(p * Math.PI) * 1.1);
          b.rotation.set(t * 2 + i, t * 2, 0);
        });
      },
      dispose: () => disposeOwned(owned),
    };
  }

  if (kind === 'fox') {
    const furMat = new THREE.MeshStandardMaterial({ map: bank.foxFur, roughness: 0.9 });
    const faceMat = new THREE.MeshStandardMaterial({ map: bank.foxFace, roughness: 0.88 });
    const tipMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.82 });
    const berryMat = new THREE.MeshStandardMaterial({
      color: '#a855f7',
      emissive: '#9333ea',
      emissiveIntensity: 1.0,
      roughness: 0.25,
    });
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.88 });
    const scarfMat = new THREE.MeshStandardMaterial({ color: secondary, roughness: 0.5 });
    owned.materials.push(furMat, faceMat, tipMat, berryMat, whiteMat, scarfMat);

    // Body + icy scarf collar
    pet.add(addBox(owned, 0.44, 0.38, 0.72, furMat, 0, 0.44, 0));
    pet.add(addBox(owned, 0.48, 0.08, 0.14, scarfMat, 0, 0.46, 0.32));

    // Cute Arctic Fox head holding a glowing Opsidian berry!
    const head = new THREE.Group();
    head.position.set(0, 0.54, 0.44);
    head.add(addBox(owned, 0.5, 0.4, 0.42, [furMat, furMat, furMat, whiteMat, faceMat, furMat], 0, 0.06, 0));
    head.add(addBox(owned, 0.22, 0.14, 0.24, furMat, 0, -0.04, 0.3));
    head.add(addBox(owned, 0.1, 0.08, 0.05, tipMat, 0, 0.0, 0.425));
    // Glowing berry held in snout
    head.add(addOcta(owned, 0.062, berryMat, 0, -0.07, 0.43));
    // Ears with slate tips
    [-0.17, 0.17].forEach((ex) => {
      head.add(addBox(owned, 0.14, 0.15, 0.09, furMat, ex, 0.31, -0.02));
      head.add(addBox(owned, 0.14, 0.06, 0.09, tipMat, ex, 0.41, -0.02));
    });
    pet.add(head);

    // FIXED: 4 hip-pivoted legs (no more propeller spinning!)
    const legs = [
      [-0.14, 0.2],
      [0.14, 0.2],
      [-0.14, -0.22],
      [0.14, -0.22],
    ].map(([lx, lz]) => {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.28, lz);
      lp.add(addBox(owned, 0.13, 0.2, 0.13, furMat, 0, -0.1, 0));
      lp.add(addBox(owned, 0.135, 0.08, 0.14, tipMat, 0, -0.24, 0));
      pet.add(lp);
      return lp;
    });

    // Big fluffy 2-segment arctic tail with crisp white tip
    const tail1 = new THREE.Group();
    tail1.position.set(0, 0.46, -0.35);
    tail1.add(addBox(owned, 0.26, 0.26, 0.36, furMat, 0, 0, -0.18));
    const tail2 = new THREE.Group();
    tail2.position.set(0, 0, -0.34);
    tail2.add(addBox(owned, 0.22, 0.22, 0.24, whiteMat, 0, 0, -0.12));
    tail1.add(tail2);
    pet.add(tail1);

    const snow = makeSparkPool(owned, root, 6, ['#e0f2fe', '#ffffff', secondary], 0.04, true);

    return {
      root,
      cameraPos: [1.38, 1.08, 2.32],
      lookAt: [0, 0.48, 0.05],
      update: (t) => {
        const p = Math.abs(Math.sin(t * 3.8));
        pet.position.y = p * 0.1;
        shadow.scale.setScalar(1 - p * 0.16);
        head.rotation.z = Math.sin(t * 2.1) * 0.12;
        tail1.rotation.y = Math.sin(t * 6.5) * 0.34;
        tail2.rotation.y = Math.sin(t * 6.5 - 0.7) * 0.25;
        legs.forEach((l, i) => {
          l.rotation.x = Math.sin(t * 7.6 + (i % 2 === 0 ? 0 : Math.PI)) * 0.24;
        });
        snow.forEach((s, i) => {
          s.visible = true;
          const cy = (t * 0.45 + i / snow.length) % 1;
          s.position.set(
            Math.sin(t + i * 2.1) * 0.52,
            1.15 - cy * 0.95,
            Math.cos(t * 0.8 + i) * 0.48
          );
          s.rotation.set(t * 2 + i, t * 2, 0);
          s.scale.setScalar(Math.sin(cy * Math.PI) * 0.9);
        });
      },
      dispose: () => disposeOwned(owned),
    };
  }

  if (kind === 'axolotl') {
    const bodyMat = new THREE.MeshStandardMaterial({ map: bank.axolotlBody, roughness: 0.48 });
    const faceMat = new THREE.MeshStandardMaterial({ map: bank.axolotlFace, roughness: 0.48 });
    const gillMat = new THREE.MeshStandardMaterial({
      color: '#ec4899',
      emissive: '#db2777',
      emissiveIntensity: 0.42,
      roughness: 0.42,
    });
    const finMat = new THREE.MeshStandardMaterial({
      color: '#f472b6',
      emissive: '#ec4899',
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    owned.materials.push(bodyMat, faceMat, gillMat, finMat);

    // Body + translucent dorsal fin ridge
    pet.add(addBox(owned, 0.46, 0.26, 0.72, bodyMat, 0, 0.46, -0.02));
    pet.add(addBox(owned, 0.05, 0.14, 0.64, finMat, 0, 0.64, -0.04));

    // FIXED: Added 4 adorable paddling voxel legs!
    const legs = [
      [-0.25, 0.2],
      [0.25, 0.2],
      [-0.25, -0.22],
      [0.25, -0.22],
    ].map(([lx, lz]) => {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.4, lz);
      lp.add(addBox(owned, 0.12, 0.18, 0.11, bodyMat, Math.sign(lx) * 0.04, -0.06, 0));
      pet.add(lp);
      return lp;
    });

    const head = new THREE.Group();
    head.position.set(0, 0.48, 0.42);
    head.add(addBox(owned, 0.54, 0.36, 0.38, [bodyMat, bodyMat, bodyMat, bodyMat, faceMat, bodyMat], 0, 0.04, 0));
    // Waving feathered external gills
    const gillL = new THREE.Group();
    gillL.position.set(-0.27, 0.06, -0.04);
    gillL.add(addBox(owned, 0.18, 0.075, 0.04, gillMat, -0.09, 0.09, 0));
    gillL.add(addBox(owned, 0.22, 0.075, 0.04, gillMat, -0.11, 0, 0));
    gillL.add(addBox(owned, 0.17, 0.075, 0.04, gillMat, -0.08, -0.09, 0));
    const gillR = new THREE.Group();
    gillR.position.set(0.27, 0.06, -0.04);
    gillR.add(addBox(owned, 0.18, 0.075, 0.04, gillMat, 0.09, 0.09, 0));
    gillR.add(addBox(owned, 0.22, 0.075, 0.04, gillMat, 0.11, 0, 0));
    gillR.add(addBox(owned, 0.17, 0.075, 0.04, gillMat, 0.08, -0.09, 0));
    const gillTop = addBox(owned, 0.34, 0.15, 0.04, gillMat, 0, 0.28, -0.04);
    head.add(gillL, gillR, gillTop);
    pet.add(head);

    const tail = new THREE.Group();
    tail.position.set(0, 0.46, -0.38);
    tail.add(addBox(owned, 0.055, 0.28, 0.48, finMat, 0, 0.02, -0.24));
    pet.add(tail);

    const bubbles = makeSparkPool(owned, root, 6, ['#fbcfe8', '#bae6fd', '#f472b6'], 0.045, true);

    return {
      root,
      cameraPos: [1.22, 1.04, 2.3],
      lookAt: [0, 0.5, 0.02],
      update: (t) => {
        pet.position.y = Math.sin(t * 3.0) * 0.1;
        pet.rotation.y = Math.sin(t * 1.6) * 0.12;
        tail.rotation.y = Math.sin(t * 6.5) * 0.42;
        gillL.rotation.y = 0.18 + Math.sin(t * 4.2) * 0.16;
        gillR.rotation.y = -(0.18 + Math.sin(t * 4.2) * 0.16);
        legs.forEach((l, i) => {
          l.rotation.x = Math.sin(t * 5.2 + (i % 2 === 0 ? 0 : Math.PI)) * 0.28;
        });
        bubbles.forEach((b, i) => {
          b.visible = true;
          const cy = (t * 0.65 + i / bubbles.length) % 1;
          b.position.set(Math.sin(t + i * 2) * 0.48, 0.2 + cy * 0.9, Math.cos(t * 1.1 + i) * 0.42);
          b.scale.setScalar(Math.sin(cy * Math.PI) * 0.95);
          b.rotation.set(t * 2, t * 2, 0);
        });
      },
      dispose: () => disposeOwned(owned),
    };
  }

  if (kind === 'phantom') {
    const bodyMat = new THREE.MeshStandardMaterial({ map: bank.phantomBody, roughness: 0.55 });
    const wingMat = new THREE.MeshStandardMaterial({
      map: bank.phantomWing,
      roughness: 0.48,
      emissive: accent,
      emissiveIntensity: 0.25,
    });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: '#4ade80',
      emissive: '#22c55e',
      emissiveIntensity: 2.0,
    });
    const boneMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.65 });
    owned.materials.push(bodyMat, wingMat, eyeMat, boneMat);

    // Body + jagged spine ridge
    pet.add(addBox(owned, 0.4, 0.22, 0.66, bodyMat, 0, 0.72, 0));
    [-0.18, 0, 0.18].forEach((sz) => {
      pet.add(addBox(owned, 0.08, 0.08, 0.1, boneMat, 0, 0.85, sz));
    });

    // Skull head with glowing emerald eyes offset cleanly (0.44 + 0.16 = 0.60 -> eye at z = 0.62, ZERO Z-fighting!)
    const head = addBox(owned, 0.46, 0.24, 0.32, bodyMat, 0, 0.74, 0.44);
    pet.add(head);
    pet.add(addBox(owned, 0.11, 0.06, 0.03, eyeMat, -0.13, 0.74, 0.615));
    pet.add(addBox(owned, 0.11, 0.06, 0.03, eyeMat, 0.13, 0.74, 0.615));

    // Articulated 2-segment sweeping bat wings
    const makePhantomWing = (side: -1 | 1) => {
      const base = new THREE.Group();
      base.position.set(side * 0.2, 0.76, 0.06);
      base.add(addBox(owned, 0.44, 0.075, 0.38, wingMat, side * 0.22, 0, -0.02));
      base.add(addBox(owned, 0.44, 0.055, 0.06, boneMat, side * 0.22, 0.025, 0.14));
      const tip = new THREE.Group();
      tip.position.set(side * 0.44, 0, 0);
      tip.add(addBox(owned, 0.42, 0.055, 0.3, wingMat, side * 0.21, 0, -0.06));
      tip.add(addBox(owned, 0.16, 0.04, 0.12, boneMat, side * 0.36, 0, -0.18));
      base.add(tip);
      pet.add(base);
      return { base, tip };
    };
    const wL = makePhantomWing(-1);
    const wR = makePhantomWing(1);

    // Curving 2-segment whip tail
    const tail1 = new THREE.Group();
    tail1.position.set(0, 0.72, -0.33);
    tail1.add(addBox(owned, 0.18, 0.12, 0.28, bodyMat, 0, 0, -0.14));
    const tail2 = new THREE.Group();
    tail2.position.set(0, 0, -0.26);
    tail2.add(addBox(owned, 0.1, 0.08, 0.26, boneMat, 0, 0, -0.13));
    tail1.add(tail2);
    pet.add(tail1);

    const embers = makeSparkPool(owned, root, 7, ['#4ade80', accent, '#a855f7'], 0.045, true);

    return {
      root,
      cameraPos: [1.48, 1.32, 2.7],
      lookAt: [0, 0.68, 0],
      update: (t) => {
        pet.position.y = Math.sin(t * 3.0) * 0.14;
        const flap = Math.sin(t * 5.8);
        wL.base.rotation.z = flap * 0.42;
        wR.base.rotation.z = -flap * 0.42;
        wL.tip.rotation.z = flap * 0.3;
        wR.tip.rotation.z = -flap * 0.3;
        tail1.rotation.x = Math.cos(t * 4.5) * 0.2;
        tail2.rotation.x = Math.cos(t * 4.5 - 0.8) * 0.24;
        embers.forEach((e, i) => {
          e.visible = true;
          const p = (t * 0.75 + i / embers.length) % 1;
          e.position.set(Math.sin(t * 1.4 + i * 1.8) * 0.62, 0.35 + p * 0.9, -0.18 - p * 0.45);
          e.scale.setScalar(Math.sin(p * Math.PI) * 0.9);
          e.rotation.set(t * 3, t * 2, 0);
        });
      },
      dispose: () => disposeOwned(owned),
    };
  }

  if (kind === 'bee') {
    const yellowMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.65 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.72 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.3 });
    const glintMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
    const wingMat = new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      emissive: '#e0f2fe',
      emissiveIntensity: 0.4,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });
    const stingerMat = new THREE.MeshStandardMaterial({
      color: secondary,
      emissive: secondary,
      emissiveIntensity: 0.9,
    });
    owned.materials.push(yellowMat, stripeMat, eyeMat, glintMat, wingMat, stingerMat);

    // Chubby striped Minecraft bee body
    pet.add(addBox(owned, 0.56, 0.5, 0.3, yellowMat, 0, 0.68, 0.24));
    pet.add(addBox(owned, 0.56, 0.5, 0.16, stripeMat, 0, 0.68, 0.01));
    pet.add(addBox(owned, 0.56, 0.5, 0.16, yellowMat, 0, 0.68, -0.15));
    pet.add(addBox(owned, 0.56, 0.5, 0.16, stripeMat, 0, 0.68, -0.31));
    pet.add(addBox(owned, 0.54, 0.48, 0.12, stripeMat, 0, 0.68, -0.42));
    // Glowing Opsidian stinger
    pet.add(addBox(owned, 0.08, 0.08, 0.14, stingerMat, 0, 0.64, -0.52));

    // Cute eyes + glint
    [-0.18, 0.18].forEach((ex) => {
      pet.add(addBox(owned, 0.12, 0.14, 0.03, eyeMat, ex, 0.7, 0.405));
      pet.add(addBox(owned, 0.05, 0.05, 0.035, glintMat, ex + (ex < 0 ? 0.025 : -0.025), 0.73, 0.415));
    });
    // Bobbing antennae
    const antL = addBox(owned, 0.05, 0.05, 0.2, stripeMat, -0.15, 0.84, 0.48);
    antL.rotation.x = -0.35;
    const antR = addBox(owned, 0.05, 0.05, 0.2, stripeMat, 0.15, 0.84, 0.48);
    antR.rotation.x = -0.35;
    pet.add(antL, antR);
    // Tiny tucked legs
    [-0.14, 0.14].forEach((lx) => {
      [0.14, -0.04, -0.22].forEach((lz) => {
        pet.add(addBox(owned, 0.06, 0.12, 0.06, stripeMat, lx, 0.38, lz));
      });
    });

    // Fluttering wings
    const wL = new THREE.Group();
    wL.position.set(-0.22, 0.94, 0.04);
    wL.add(addBox(owned, 0.46, 0.025, 0.34, wingMat, -0.23, 0, -0.06));
    const wR = new THREE.Group();
    wR.position.set(0.22, 0.94, 0.04);
    wR.add(addBox(owned, 0.46, 0.025, 0.34, wingMat, 0.23, 0, -0.06));
    pet.add(wL, wR);

    const pollen = makeSparkPool(owned, root, 7, ['#fde047', secondary, '#ffffff'], 0.044, true);

    return {
      root,
      cameraPos: [1.35, 1.2, 2.35],
      lookAt: [0, 0.68, 0],
      update: (t) => {
        const hover = Math.sin(t * 4.2);
        pet.position.y = 0.06 + hover * 0.14;
        pet.rotation.x = 0.08 + Math.sin(t * 2.1) * 0.06;
        wL.rotation.z = 0.25 + Math.sin(t * 32) * 0.55;
        wR.rotation.z = -(0.25 + Math.sin(t * 32) * 0.55);
        shadow.scale.setScalar(0.86 - hover * 0.12);
        pollen.forEach((p, i) => {
          p.visible = true;
          const cy = (t * 0.7 + i / pollen.length) % 1;
          p.position.set(
            Math.sin(t * 1.5 + i * 2) * 0.48,
            0.35 + cy * 0.78,
            -0.25 - cy * 0.4
          );
          p.scale.setScalar(Math.sin(cy * Math.PI) * 0.95);
          p.rotation.set(t * 3, t * 2, 0);
        });
      },
      dispose: () => disposeOwned(owned),
    };
  }

  if (kind === 'panda') {
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.9 });
    const blackMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.85 });
    const bambooMat = new THREE.MeshStandardMaterial({
      color: secondary,
      emissive: '#16a34a',
      emissiveIntensity: 0.22,
      roughness: 0.65,
    });
    const noseMat = new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.4 });
    owned.materials.push(whiteMat, blackMat, bambooMat, noseMat);

    // Chubby sitting panda body + black shoulder band
    pet.add(addBox(owned, 0.58, 0.54, 0.54, whiteMat, 0, 0.36, -0.04));
    pet.add(addBox(owned, 0.6, 0.16, 0.56, blackMat, 0, 0.54, -0.04));
    // Cute round head
    const head = new THREE.Group();
    head.position.set(0, 0.72, 0.08);
    head.add(addBox(owned, 0.62, 0.5, 0.5, whiteMat, 0, 0.12, 0));
    // Round black ears
    [-0.25, 0.25].forEach((ex) => {
      head.add(addBox(owned, 0.18, 0.18, 0.1, blackMat, ex, 0.4, -0.04));
      // Black eye patches + white glints
      head.add(addBox(owned, 0.16, 0.14, 0.035, blackMat, ex * 0.62, 0.14, 0.265));
      head.add(addBox(owned, 0.055, 0.055, 0.04, whiteMat, ex * 0.56, 0.15, 0.28));
    });
    // Snout & nose
    head.add(addBox(owned, 0.22, 0.14, 0.12, whiteMat, 0, 0.0, 0.29));
    head.add(addBox(owned, 0.1, 0.06, 0.04, noseMat, 0, 0.03, 0.355));
    pet.add(head);

    // Sitting chunky paws
    [-0.2, 0.2].forEach((lx) => {
      pet.add(addBox(owned, 0.2, 0.18, 0.32, blackMat, lx, 0.09, 0.24));
    });
    // Arms hugging glowing emerald bamboo shoot!
    const armL = new THREE.Group();
    armL.position.set(-0.34, 0.54, 0.1);
    armL.add(addBox(owned, 0.17, 0.36, 0.18, blackMat, 0, -0.14, 0.12));
    armL.rotation.x = -0.7;
    armL.rotation.z = 0.22;
    const armR = new THREE.Group();
    armR.position.set(0.34, 0.54, 0.1);
    armR.add(addBox(owned, 0.17, 0.36, 0.18, blackMat, 0, -0.14, 0.12));
    armR.rotation.x = -0.7;
    armR.rotation.z = -0.22;
    pet.add(armL, armR);

    const bamboo = new THREE.Group();
    bamboo.position.set(0, 0.42, 0.34);
    bamboo.rotation.z = 0.18;
    bamboo.add(addBox(owned, 0.09, 0.58, 0.09, bambooMat, 0, 0, 0));
    bamboo.add(addBox(owned, 0.16, 0.05, 0.08, bambooMat, 0.11, 0.2, 0));
    bamboo.add(addBox(owned, 0.14, 0.05, 0.07, bambooMat, -0.1, 0.08, 0));
    pet.add(bamboo);

    // Tiny puff tail
    pet.add(addBox(owned, 0.14, 0.14, 0.14, blackMat, 0, 0.2, -0.34));

    const leaves = makeSparkPool(owned, root, 5, ['#4ade80', '#bbf7d0', '#facc15'], 0.044, false);

    return {
      root,
      cameraPos: [1.3, 1.08, 2.38],
      lookAt: [0, 0.56, 0.04],
      update: (t) => {
        pet.rotation.z = Math.sin(t * 2.4) * 0.07;
        head.rotation.z = Math.sin(t * 2.4 + 0.5) * 0.1;
        head.rotation.y = Math.sin(t * 1.5) * 0.14;
        bamboo.rotation.z = 0.18 + Math.sin(t * 4.8) * 0.08;
        leaves.forEach((l, i) => {
          l.visible = true;
          const cy = (t * 0.48 + i / leaves.length) % 1;
          l.position.set(Math.sin(t + i * 2) * 0.55, 1.25 - cy * 1.05, Math.cos(t + i) * 0.45);
          l.rotation.set(t * 2, t * 3, i);
          l.scale.setScalar(Math.sin(cy * Math.PI) * 0.9);
        });
      },
      dispose: () => disposeOwned(owned),
    };
  }

  if (kind === 'warden') {
    const sculkMat = new THREE.MeshStandardMaterial({ color: '#0d3b4c', roughness: 0.55, metalness: 0.35 });
    const boneMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.65 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: secondary,
      emissive: accent,
      emissiveIntensity: 1.85,
      roughness: 0.18,
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#061a24', roughness: 0.5 });
    owned.materials.push(sculkMat, boneMat, glowMat, darkMat);

    // Mini muscular Sculk Warden torso + glowing soul ribcage core!
    pet.add(addBox(owned, 0.72, 0.58, 0.44, sculkMat, 0, 0.68, 0));
    pet.add(addBox(owned, 0.42, 0.34, 0.05, darkMat, 0, 0.68, 0.21));
    const heart = addOcta(owned, 0.11, glowMat, 0, 0.68, 0.23);
    pet.add(heart);
    // Bone rib bars
    [-0.1, 0, 0.1].forEach((ry) => {
      pet.add(addBox(owned, 0.44, 0.045, 0.04, boneMat, 0, 0.68 + ry, 0.24));
    });

    // Iconic wide Warden head with vibrating glowing cyan antennae tendrils!
    const head = new THREE.Group();
    head.position.set(0, 1.0, 0.02);
    head.add(addBox(owned, 0.58, 0.46, 0.4, sculkMat, 0, 0.18, 0));
    head.add(addBox(owned, 0.34, 0.12, 0.04, darkMat, 0, 0.04, 0.21));
    const tendrilL = new THREE.Group();
    tendrilL.position.set(-0.31, 0.28, 0.02);
    tendrilL.add(addBox(owned, 0.18, 0.28, 0.06, glowMat, -0.09, 0.06, 0));
    const tendrilR = new THREE.Group();
    tendrilR.position.set(0.31, 0.28, 0.02);
    tendrilR.add(addBox(owned, 0.18, 0.28, 0.06, glowMat, 0.09, 0.06, 0));
    head.add(tendrilL, tendrilR);
    pet.add(head);

    // Heavy arms & stubby legs
    const armL = new THREE.Group();
    armL.position.set(-0.48, 0.88, 0);
    armL.add(addBox(owned, 0.24, 0.68, 0.26, sculkMat, 0, -0.28, 0));
    armL.add(addBox(owned, 0.26, 0.08, 0.28, glowMat, 0, -0.48, 0));
    const armR = new THREE.Group();
    armR.position.set(0.48, 0.88, 0);
    armR.add(addBox(owned, 0.24, 0.68, 0.26, sculkMat, 0, -0.28, 0));
    armR.add(addBox(owned, 0.26, 0.08, 0.28, glowMat, 0, -0.48, 0));
    pet.add(armL, armR);
    pet.add(addBox(owned, 0.24, 0.38, 0.26, sculkMat, -0.19, 0.19, 0));
    pet.add(addBox(owned, 0.24, 0.38, 0.26, sculkMat, 0.19, 0.19, 0));

    const souls = makeSparkPool(owned, root, 7, [accent, secondary, '#a855f7'], 0.045, true);

    return {
      root,
      cameraPos: [1.3, 1.2, 2.7],
      lookAt: [0, 0.72, 0],
      update: (t) => {
        const pulse = 0.88 + Math.abs(Math.sin(t * 3.4)) * 0.28;
        heart.scale.setScalar(pulse);
        heart.rotation.y = t * 1.8;
        tendrilL.rotation.z = Math.sin(t * 10) * 0.18;
        tendrilR.rotation.z = -Math.sin(t * 10) * 0.18;
        armL.rotation.x = Math.sin(t * 2.4) * 0.22;
        armR.rotation.x = -Math.sin(t * 2.4) * 0.22;
        head.rotation.y = Math.sin(t * 1.3) * 0.18;
        pet.position.y = Math.abs(Math.sin(t * 2.4)) * 0.05;
        souls.forEach((s, i) => {
          s.visible = true;
          const cy = (t * 0.55 + i / souls.length) % 1;
          const a = t * 1.2 + i * 0.9;
          s.position.set(Math.cos(a) * 0.58, 0.28 + cy * 1.2, Math.sin(a) * 0.58);
          s.scale.setScalar(Math.sin(cy * Math.PI) * 0.95);
          s.rotation.set(t * 3 + i, t * 2, 0);
        });
      },
      dispose: () => disposeOwned(owned),
    };
  }

  // Default / 'golem' — Mossy Opsidian Iron Mini Golem
  const ironMat = new THREE.MeshStandardMaterial({ map: bank.ironMoss, roughness: 0.72, metalness: 0.36 });
  const faceMat = new THREE.MeshStandardMaterial({ map: bank.ironFace, roughness: 0.68, metalness: 0.34 });
  const noseMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.6, metalness: 0.3 });
  const runeMat = new THREE.MeshStandardMaterial({
    color: '#a855f7',
    emissive: '#9333ea',
    emissiveIntensity: 1.25,
  });
  const vineMat = new THREE.MeshStandardMaterial({ color: '#4d7c0f', roughness: 0.9 });
  const poppyMat = new THREE.MeshStandardMaterial({
    color: secondary,
    emissive: secondary,
    emissiveIntensity: 0.42,
  });
  const poppyCenterMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.6 });
  const stemMat = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.75 });
  owned.materials.push(ironMat, faceMat, noseMat, runeMat, vineMat, poppyMat, poppyCenterMat, stemMat);

  // Heavy torso + glowing Opsidian rune core on chest + hanging vine
  pet.add(addBox(owned, 0.76, 0.54, 0.42, ironMat, 0, 0.78, 0));
  pet.add(addBox(owned, 0.4, 0.24, 0.26, ironMat, 0, 0.44, 0));
  pet.add(addOcta(owned, 0.08, runeMat, 0, 0.78, 0.215));
  pet.add(addBox(owned, 0.14, 0.3, 0.04, vineMat, -0.24, 0.74, 0.22));
  pet.add(addBox(owned, 0.1, 0.2, 0.04, vineMat, 0.26, 0.86, 0.22));

  // Iconic Golem head with brow ridge & protruding nose
  const head = new THREE.Group();
  head.position.set(0, 1.05, 0.08);
  head.add(addBox(owned, 0.42, 0.46, 0.4, [ironMat, ironMat, ironMat, ironMat, faceMat, ironMat], 0, 0.22, 0));
  head.add(addBox(owned, 0.11, 0.2, 0.11, noseMat, 0, 0.13, 0.24));
  pet.add(head);

  // Heavy arms with wrist bands & detailed multi-petal Poppy flower!
  const armL = new THREE.Group();
  armL.position.set(-0.49, 0.96, 0);
  armL.add(addBox(owned, 0.22, 0.82, 0.24, ironMat, 0, -0.34, 0));
  armL.add(addBox(owned, 0.235, 0.09, 0.255, vineMat, 0, -0.02, 0));
  const armR = new THREE.Group();
  armR.position.set(0.49, 0.96, 0);
  armR.add(addBox(owned, 0.22, 0.82, 0.24, ironMat, 0, -0.34, 0));
  armR.add(addBox(owned, 0.235, 0.09, 0.255, runeMat, 0, -0.58, 0));

  const flower = new THREE.Group();
  flower.position.set(0, -0.68, 0.18);
  flower.add(addBox(owned, 0.04, 0.26, 0.04, stemMat, 0, 0.08, 0));
  flower.add(addBox(owned, 0.1, 0.035, 0.06, stemMat, 0.06, 0.06, 0));
  // 4 petals + dark center
  flower.add(addBox(owned, 0.18, 0.08, 0.18, poppyMat, 0, 0.22, 0));
  flower.add(addBox(owned, 0.075, 0.095, 0.075, poppyCenterMat, 0, 0.225, 0));
  armR.add(flower);
  pet.add(armL, armR);

  // Sturdy legs
  pet.add(addBox(owned, 0.22, 0.42, 0.24, ironMat, -0.19, 0.21, 0));
  pet.add(addBox(owned, 0.22, 0.42, 0.24, ironMat, 0.19, 0.21, 0));

  const petals = makeSparkPool(owned, root, 5, [secondary, '#86efac', '#c084fc'], 0.042, false);

  return {
    root,
    cameraPos: [1.22, 1.18, 2.65],
    lookAt: [0, 0.72, 0],
    update: (t) => {
      pet.position.y = Math.abs(Math.sin(t * 2.2)) * 0.04;
      armL.rotation.x = Math.sin(t * 2.2) * 0.16;
      armR.rotation.x = -0.78 + Math.sin(t * 2.2) * 0.1;
      head.rotation.y = Math.sin(t * 1.4) * 0.16;
      petals.forEach((p, i) => {
        p.visible = true;
        const cy = (t * 0.42 + i / petals.length) % 1;
        p.position.set(
          Math.sin(t * 1.2 + i * 2) * 0.65,
          1.35 - cy * 1.15,
          Math.cos(t * 1.1 + i) * 0.5
        );
        p.rotation.set(t * 2 + i, t * 3, t);
        p.scale.setScalar(Math.sin(cy * Math.PI) * 0.9);
      });
    },
    dispose: () => disposeOwned(owned),
  };
}

export function buildStoreModel(
  category: 'emote' | 'cosmetic' | 'pet',
  kind: string,
  accent: string,
  secondary: string
): ModelController {
  if (category === 'emote') return buildEmoteModel(kind, accent, secondary);
  if (category === 'cosmetic') return buildCosmeticModel(kind, accent, secondary);
  return buildPetModel(kind, accent, secondary);
}
