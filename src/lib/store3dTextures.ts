import * as THREE from 'three';

const PIXEL_SCALE = 8;

function makePixelCanvas(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void
): HTMLCanvasElement {
  const raw = document.createElement('canvas');
  raw.width = w;
  raw.height = h;
  const rctx = raw.getContext('2d')!;
  rctx.imageSmoothingEnabled = false;
  draw(rctx);

  // Upscale cleanly by integer factor so mipmaps stay razor sharp like real Minecraft
  const out = document.createElement('canvas');
  out.width = w * PIXEL_SCALE;
  out.height = h * PIXEL_SCALE;
  const octx = out.getContext('2d')!;
  octx.imageSmoothingEnabled = false;
  octx.drawImage(raw, 0, 0, out.width, out.height);
  return out;
}

function paintGrid(
  ctx: CanvasRenderingContext2D,
  rows: string[],
  palette: Record<string, string>
) {
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      const col = palette[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function toPixelTexture(
  canvas: HTMLCanvasElement,
  colorSpace: THREE.ColorSpace = THREE.SRGBColorSpace,
  anisotropy = 4
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = colorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function fillNoise(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  baseHex: string,
  variance = 10,
  seed = 1
) {
  const c = new THREE.Color(baseHex);
  const r0 = Math.round(c.r * 255);
  const g0 = Math.round(c.g * 255);
  const b0 = Math.round(c.b * 255);
  let s = seed >>> 0;
  const rand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const d = Math.round((rand() - 0.5) * 2 * variance);
      const r = Math.max(0, Math.min(255, r0 + d));
      const g = Math.max(0, Math.min(255, g0 + d));
      const b = Math.max(0, Math.min(255, b0 + d));
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

export interface SteveMaterials {
  head: THREE.MeshStandardMaterial[];
  torso: THREE.MeshStandardMaterial[];
  armRight: THREE.MeshStandardMaterial[];
  armLeft: THREE.MeshStandardMaterial[];
  leg: THREE.MeshStandardMaterial[];
}

export interface SharedTextureBank {
  steveMaterials: SteveMaterials;
  shadowTexture: THREE.CanvasTexture;
  obsidianTex: THREE.CanvasTexture;
  obsidianGlowTex: THREE.CanvasTexture;
  catFurFront: THREE.CanvasTexture;
  catFurSide: THREE.CanvasTexture;
  catFurBack: THREE.CanvasTexture;
  catFurTop: THREE.CanvasTexture;
  wolfFur: THREE.CanvasTexture;
  wolfFace: THREE.CanvasTexture;
  foxFur: THREE.CanvasTexture;
  foxFace: THREE.CanvasTexture;
  allayFace: THREE.CanvasTexture;
  allaySkin: THREE.CanvasTexture;
  dragonScale: THREE.CanvasTexture;
  slimeJelly: THREE.CanvasTexture;
  axolotlBody: THREE.CanvasTexture;
  axolotlFace: THREE.CanvasTexture;
  phantomBody: THREE.CanvasTexture;
  phantomWing: THREE.CanvasTexture;
  ironMoss: THREE.CanvasTexture;
  ironFace: THREE.CanvasTexture;
  dispose: () => void;
}

let cachedBank: SharedTextureBank | null = null;

function makeBoxMat(
  canvas: HTMLCanvasElement,
  textures: THREE.Texture[],
  roughness = 0.85,
  metalness = 0.0
): THREE.MeshStandardMaterial {
  const tex = toPixelTexture(canvas);
  textures.push(tex);
  return new THREE.MeshStandardMaterial({
    map: tex,
    roughness,
    metalness,
  });
}

// Pixel-exact Official Minecraft Steve (Classic Iconic Design)
function buildSteveMaterials(textures: THREE.Texture[]): SteveMaterials {
  const P: Record<string, string> = {
    // Hair
    H: '#2f1f14', // darkest espresso hair
    h: '#412b1b', // mid brown hair
    k: '#513724', // highlight hair
    // Skin
    S: '#b58467', // classic warm tan skin
    s: '#a57255', // shaded cheek/jaw skin
    l: '#c49477', // forehead/cheek highlight
    // Eyes
    W: '#ffffff', // white sclera
    E: '#4a3d96', // iconic Steve indigo/violet-blue eye
    // Nose & mouth/goatee
    N: '#8e593e', // nose bridge
    n: '#7a4932', // nose shadow
    M: '#6e402b', // lip/mouth center
    B: '#4a2d1b', // classic Steve beard / smile
    b: '#5c3923', // beard edge
    // Shirt (Official Steve cyan/teal)
    T: '#00a9ab', // main teal
    t: '#009396', // mid shade
    u: '#00b8ba', // lit shoulder highlight
    d: '#00787c', // deep seam/hem shadow
    // Pants (Official Steve indigo denim)
    J: '#3e3d9e', // main denim blue
    j: '#323184', // mid shade
    p: '#4948b0', // highlight
    q: '#26256b', // deep seam/crotch shadow
    // Shoes (Official Steve gray sneakers)
    G: '#6f7175', // sneaker upper
    g: '#585a5e', // sneaker shade
    z: '#434549', // rubber sole
  };

  // Official Steve Head Front (8x8)
  const headFront = makePixelCanvas(8, 8, (ctx) => {
    paintGrid(
      ctx,
      [
        'HhHhkHhH',
        'hHHhHkhH',
        'HSlSSlSH',
        'SSlSSlSS',
        'SWEssEWS',
        'SSSNnSSS',
        'SSBMMBSS',
        'sSbBBbSs',
      ],
      P
    );
  });

  // Back of head (8x8)
  const headBack = makePixelCanvas(8, 8, (ctx) => {
    paintGrid(
      ctx,
      [
        'hHHkhHHh',
        'HhhHhHhH',
        'hHhHhhHh',
        'HHhHHhHH',
        'hHHhHhHh',
        'HHhHhHHH',
        'hHhhhhHh',
        'ssHHHHss',
      ],
      P
    );
  });

  // Top of head (8x8)
  const headTop = makePixelCanvas(8, 8, (ctx) => {
    paintGrid(
      ctx,
      [
        'HhHHhHHh',
        'hHhkhHhH',
        'HHhHHhHH',
        'hHhkHhHh',
        'HHhHhHhH',
        'hHHhHHhH',
        'HHkhHhhH',
        'HhHhHHhH',
      ],
      P
    );
  });

  // Bottom of head (chin/neck) (8x8)
  const headBottom = makePixelCanvas(8, 8, (ctx) => {
    paintGrid(
      ctx,
      [
        'ssssssss',
        'sSsSSsSs',
        'sSssssSs',
        'sSsBBsSs',
        'sSBBBBsS',
        'ssssssss',
        'sSssssSs',
        'ssssssss',
      ],
      P
    );
  });

  // +X face (Steve's LEFT side): LEFT edge (u=0) is FRONT (+Z), RIGHT edge (u=1) is BACK (-Z)
  const headPlusX = makePixelCanvas(8, 8, (ctx) => {
    paintGrid(
      ctx,
      [
        'HhHHhHHh',
        'hHhHhkHH',
        'HhhHhHHh',
        'ShHhhHHH',
        'SlSHhHHh',
        'SSSHHhHh',
        'ssSShHHH',
        'sssSssss',
      ],
      P
    );
  });

  // -X face (Steve's RIGHT side): LEFT edge (u=0) is BACK (-Z), RIGHT edge (u=1) is FRONT (+Z)
  const headMinusX = makePixelCanvas(8, 8, (ctx) => {
    paintGrid(
      ctx,
      [
        'hHHhHHhH',
        'HHkhHhHh',
        'hHHhHhhH',
        'HHHhhHhS',
        'hHHhHSlS',
        'hHhHHSSS',
        'HHHhSSss',
        'ssssSsss',
      ],
      P
    );
  });

  // Torso Front (8x12) with classic stepped V-neck collar & tucked denim hem
  const torsoFront = makePixelCanvas(8, 12, (ctx) => {
    paintGrid(
      ctx,
      [
        'uTSssSTu',
        'tTTSSSTt',
        'TTTtTTTT',
        'TuTTTTuT',
        'TTTttTTT',
        'tTTTTTTt',
        'TTTTtTTT',
        'TTtTTtTT',
        'tTTTTTTt',
        'TTtTTtTd',
        'ddTTTTdd',
        'jjjJdttt',
      ],
      P
    );
  });

  // Torso Back (8x12)
  const torsoBack = makePixelCanvas(8, 12, (ctx) => {
    paintGrid(
      ctx,
      [
        'utTTTTtu',
        'TTTTTTTT',
        'tTTuuTTt',
        'TTTttTTT',
        'TTTTTTtT',
        'tTTtTTTT',
        'TTTTTTtT',
        'TTtTTTTT',
        'tTTTTtTt',
        'dTTTTTTd',
        'dttttttd',
        'djjddjjd',
      ],
      P
    );
  });

  // Torso Side (4x12)
  const torsoSide = makePixelCanvas(4, 12, (ctx) => {
    paintGrid(
      ctx,
      [
        'tTTt',
        'TTTT',
        'tTTt',
        'TTTT',
        'tTtT',
        'TTTT',
        'tTTt',
        'TTtT',
        'tTTt',
        'dttd',
        'dddd',
        'jjjj',
      ],
      P
    );
  });

  // Torso Top (8x4)
  const torsoTop = makePixelCanvas(8, 4, (ctx) => {
    paintGrid(
      ctx,
      [
        'tuTTTTut',
        'TTSSSSST',
        'TTssssTT',
        'tuTTTTut',
      ],
      P
    );
  });

  // Torso Bottom (8x4)
  const torsoBottom = makePixelCanvas(8, 4, (ctx) => {
    paintGrid(
      ctx,
      [
        'qjjJJjjq',
        'jJJppJJj',
        'jJJjjJJj',
        'qjjJJjjq',
      ],
      P
    );
  });

  // Arm Face (4x12): 4px cyan sleeve + crisp cuff shadow + 8px tanned arm
  const makeArmOuter = () =>
    makePixelCanvas(4, 12, (ctx) => {
      paintGrid(
        ctx,
        [
          'uTTu',
          'TTTT',
          'tTTt',
          'dddd',
          'ssSS',
          'SlSS',
          'SSSS',
          'SSlS',
          'sSSS',
          'SSSS',
          'SSsS',
          'ssss',
        ],
        P
      );
    });

  const makeArmInner = () =>
    makePixelCanvas(4, 12, (ctx) => {
      paintGrid(
        ctx,
        [
          'tTTt',
          'TTTT',
          'tTTt',
          'dddd',
          'ssss',
          'sSSs',
          'SSSS',
          'sSSs',
          'SSsS',
          'sSSs',
          'SSSS',
          'ssss',
        ],
        P
      );
    });

  const armTop = makePixelCanvas(4, 4, (ctx) => {
    paintGrid(
      ctx,
      [
        'uTTu',
        'TTTT',
        'TTuT',
        'tTTt',
      ],
      P
    );
  });

  const armBottom = makePixelCanvas(4, 4, (ctx) => {
    paintGrid(
      ctx,
      [
        'ssss',
        'sSSs',
        'sSSs',
        'ssss',
      ],
      P
    );
  });

  // Leg Face (4x12): denim blue jeans + gray sneakers
  const legFront = makePixelCanvas(4, 12, (ctx) => {
    paintGrid(
      ctx,
      [
        'qJJj',
        'jJJJ',
        'JpJJ',
        'JJjJ',
        'jJJJ',
        'JJpJ',
        'JJJJ',
        'jJJj',
        'qJJj',
        'jqqj',
        'GGGG',
        'zggz',
      ],
      P
    );
  });

  const legSide = makePixelCanvas(4, 12, (ctx) => {
    paintGrid(
      ctx,
      [
        'qJJq',
        'jJJj',
        'JJpJ',
        'jJJj',
        'JJJJ',
        'jJJj',
        'JJjJ',
        'jJJj',
        'qjjq',
        'jqqj',
        'gGGg',
        'zzzz',
      ],
      P
    );
  });

  const legTop = makePixelCanvas(4, 4, (ctx) => {
    paintGrid(
      ctx,
      [
        'qjjq',
        'jJJj',
        'jJJj',
        'qjjq',
      ],
      P
    );
  });

  const legBottom = makePixelCanvas(4, 4, (ctx) => {
    paintGrid(
      ctx,
      [
        'zzzz',
        'zggz',
        'zggz',
        'zzzz',
      ],
      P
    );
  });

  // Material indices: 0=+X, 1=-X, 2=+Y, 3=-Y, 4=+Z (front), 5=-Z (back)
  const headMats = [
    makeBoxMat(headPlusX, textures),
    makeBoxMat(headMinusX, textures),
    makeBoxMat(headTop, textures),
    makeBoxMat(headBottom, textures),
    makeBoxMat(headFront, textures),
    makeBoxMat(headBack, textures),
  ];

  const torsoSideMat = makeBoxMat(torsoSide, textures);
  const torsoMats = [
    torsoSideMat,
    torsoSideMat,
    makeBoxMat(torsoTop, textures),
    makeBoxMat(torsoBottom, textures),
    makeBoxMat(torsoFront, textures),
    makeBoxMat(torsoBack, textures),
  ];

  const armOuterMat = makeBoxMat(makeArmOuter(), textures);
  const armInnerMat = makeBoxMat(makeArmInner(), textures);
  const armTopMat = makeBoxMat(armTop, textures);
  const armBottomMat = makeBoxMat(armBottom, textures);

  const legFrontMat = makeBoxMat(legFront, textures);
  const legSideMat = makeBoxMat(legSide, textures);
  const legTopMat = makeBoxMat(legTop, textures);
  const legBottomMat = makeBoxMat(legBottom, textures);

  return {
    head: headMats,
    torso: torsoMats,
    armRight: [armInnerMat, armOuterMat, armTopMat, armBottomMat, armOuterMat, armOuterMat],
    armLeft: [armOuterMat, armInnerMat, armTopMat, armBottomMat, armOuterMat, armOuterMat],
    leg: [legSideMat, legSideMat, legTopMat, legBottomMat, legFrontMat, legSideMat],
  };
}

/**
 * Generates an Opsidian-themed 10x16 cloak canvas texture and returns
 * 4 sliced vertical segment textures so multi-segment capes render one
 * seamless flowing crest instead of repeating the image 4 times.
 */
export function createCapeSegmentTextures(
  accent: string,
  secondary: string,
  variant: 'void' | 'crimson'
): THREE.CanvasTexture[] {
  const baseDark = variant === 'void' ? '#0d0919' : '#1b0910';
  const baseMid = variant === 'void' ? '#19102e' : '#2c0f1a';
  const glowA = variant === 'void' ? accent : '#f43f5e';
  const glowB = variant === 'void' ? secondary : '#fb923c';

  const full = makePixelCanvas(10, 16, (ctx) => {
    fillNoise(ctx, 10, 16, baseDark, 6, variant === 'void' ? 101 : 202);
    // Faceted obsidian plate shading
    ctx.fillStyle = baseMid;
    ctx.fillRect(1, 1, 8, 14);
    ctx.fillStyle = '#090612';
    ctx.fillRect(2, 2, 6, 12);
    // Glowing crying-obsidian trim border
    ctx.fillStyle = glowA;
    ctx.fillRect(0, 0, 10, 1);
    ctx.fillRect(0, 15, 10, 1);
    ctx.fillRect(0, 0, 1, 16);
    ctx.fillRect(9, 0, 1, 16);
    // Inner corner rune brackets
    ctx.fillStyle = glowB;
    ctx.fillRect(1, 1, 1, 1);
    ctx.fillRect(8, 1, 1, 1);
    ctx.fillRect(1, 14, 1, 1);
    ctx.fillRect(8, 14, 1, 1);
    // Iconic Opsidian hexagonal/diamond core emblem
    ctx.fillStyle = glowA;
    ctx.fillRect(4, 3, 2, 1);
    ctx.fillRect(3, 4, 4, 1);
    ctx.fillRect(2, 5, 6, 3);
    ctx.fillRect(3, 8, 4, 1);
    ctx.fillRect(4, 9, 2, 1);
    // Energy vein cracks radiating down
    ctx.fillStyle = glowB;
    ctx.fillRect(4, 10, 1, 3);
    ctx.fillRect(5, 11, 1, 3);
    ctx.fillRect(2, 11, 1, 2);
    ctx.fillRect(7, 11, 1, 2);
    // Radiant inner shard
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(4, 5, 2, 2);
    ctx.fillStyle = glowB;
    ctx.fillRect(4, 4, 2, 1);
    ctx.fillRect(3, 6, 1, 1);
    ctx.fillRect(6, 6, 1, 1);
  });

  const segH = full.height / 4;
  const slices: THREE.CanvasTexture[] = [];
  for (let i = 0; i < 4; i++) {
    const sc = document.createElement('canvas');
    sc.width = full.width;
    sc.height = segH;
    const sctx = sc.getContext('2d')!;
    sctx.imageSmoothingEnabled = false;
    sctx.drawImage(full, 0, i * segH, full.width, segH, 0, 0, sc.width, sc.height);
    slices.push(toPixelTexture(sc));
  }
  return slices;
}

export function getSharedTextureBank(): SharedTextureBank {
  if (cachedBank) return cachedBank;

  const textures: THREE.Texture[] = [];
  const steveMaterials = buildSteveMaterials(textures);

  // Soft radial contact shadow
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sctx = shadowCanvas.getContext('2d')!;
  const grad = sctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 128, 128);
  const shadowTexture = new THREE.CanvasTexture(shadowCanvas);
  shadowTexture.colorSpace = THREE.SRGBColorSpace;
  textures.push(shadowTexture);

  // Authentic Volcanic Obsidian texture (deep black-indigo crystalline grain)
  const obsidianTex = toPixelTexture(
    makePixelCanvas(16, 16, (ctx) => {
      fillNoise(ctx, 16, 16, '#140e24', 10, 301);
      ctx.fillStyle = '#090612';
      ctx.fillRect(0, 0, 4, 3);
      ctx.fillRect(9, 4, 5, 4);
      ctx.fillRect(2, 10, 4, 4);
      ctx.fillStyle = '#2d1c4f';
      ctx.fillRect(5, 1, 3, 2);
      ctx.fillRect(11, 10, 3, 3);
      ctx.fillRect(1, 6, 2, 2);
      ctx.fillStyle = '#4c2c85';
      ctx.fillRect(6, 2, 1, 1);
      ctx.fillRect(12, 11, 1, 1);
    })
  );
  textures.push(obsidianTex);

  // Crying Obsidian glowing purple vein texture
  const obsidianGlowTex = toPixelTexture(
    makePixelCanvas(16, 16, (ctx) => {
      fillNoise(ctx, 16, 16, '#120a21', 8, 302);
      ctx.fillStyle = '#7e22ce';
      ctx.fillRect(2, 3, 2, 6);
      ctx.fillRect(4, 6, 5, 2);
      ctx.fillRect(10, 2, 2, 10);
      ctx.fillRect(7, 11, 5, 2);
      ctx.fillStyle = '#c084fc';
      ctx.fillRect(2, 5, 1, 2);
      ctx.fillRect(6, 6, 2, 1);
      ctx.fillRect(10, 7, 1, 3);
      ctx.fillStyle = '#f5d0fe';
      ctx.fillRect(10, 8, 1, 1);
      ctx.fillRect(3, 6, 1, 1);
    })
  );
  textures.push(obsidianGlowTex);

  // Tabby Cat textures (every face striped)
  const catFurFront = toPixelTexture(
    makePixelCanvas(8, 8, (ctx) => {
      paintGrid(
        ctx,
        [
          'cBccBccB',
          'cBcBBcBc',
          'ccCCCCcc',
          'cWEccEWc',
          'CCCCCCCC',
          'CCmPPmCC',
          'cmmmmmmc',
          'ccmmmmcc',
        ],
        {
          c: '#c99455',
          C: '#d9aa6e',
          B: '#6e4521',
          m: '#f2e2cb',
          W: '#f8fafc',
          E: '#10b981',
          P: '#f472b6',
        }
      );
    })
  );
  textures.push(catFurFront);

  const catFurSide = toPixelTexture(
    makePixelCanvas(16, 8, (ctx) => {
      fillNoise(ctx, 16, 8, '#c99455', 10, 52);
      ctx.fillStyle = '#6e4521';
      ctx.fillRect(1, 0, 2, 5);
      ctx.fillRect(5, 0, 2, 6);
      ctx.fillRect(9, 0, 2, 4);
      ctx.fillRect(13, 0, 2, 6);
      ctx.fillStyle = '#a8743d';
      ctx.fillRect(3, 0, 1, 3);
      ctx.fillRect(11, 0, 1, 4);
      ctx.fillStyle = '#f0dec6';
      ctx.fillRect(0, 6, 16, 2);
    })
  );
  textures.push(catFurSide);

  const catFurBack = toPixelTexture(
    makePixelCanvas(8, 8, (ctx) => {
      fillNoise(ctx, 8, 8, '#c99455', 8, 53);
      ctx.fillStyle = '#6e4521';
      ctx.fillRect(1, 0, 2, 7);
      ctx.fillRect(5, 0, 2, 7);
      ctx.fillStyle = '#e8d0b3';
      ctx.fillRect(2, 6, 4, 2);
    })
  );
  textures.push(catFurBack);

  const catFurTop = toPixelTexture(
    makePixelCanvas(8, 8, (ctx) => {
      fillNoise(ctx, 8, 8, '#c99455', 8, 54);
      ctx.fillStyle = '#6e4521';
      ctx.fillRect(3, 0, 2, 8);
      ctx.fillRect(1, 2, 1, 4);
      ctx.fillRect(6, 2, 1, 4);
    })
  );
  textures.push(catFurTop);

  // Authentic Minecraft Wolf Pup fur & face
  const wolfFur = toPixelTexture(
    makePixelCanvas(8, 8, (ctx) => {
      fillNoise(ctx, 8, 8, '#d9dde2', 11, 61);
      ctx.fillStyle = '#9aa1ab';
      ctx.fillRect(0, 0, 8, 1);
      ctx.fillRect(2, 2, 2, 1);
      ctx.fillRect(5, 4, 2, 1);
      ctx.fillStyle = '#eef2f6';
      ctx.fillRect(1, 5, 3, 2);
      ctx.fillRect(4, 6, 3, 2);
    })
  );
  textures.push(wolfFur);

  const wolfFace = toPixelTexture(
    makePixelCanvas(8, 8, (ctx) => {
      paintGrid(
        ctx,
        [
          'ggGGggGG',
          'gGGGGGGg',
          'GGGGGGGG',
          'GKWGGWKG',
          'GGwwwwGG',
          'GGwwwwGG',
          'gwwwwwwg',
          'gggggggg',
        ],
        {
          g: '#aeb5bf',
          G: '#dde1e6',
          w: '#f8fafc',
          K: '#111827',
          W: '#ffffff',
        }
      );
    })
  );
  textures.push(wolfFace);

  // Authentic Arctic Fox fur & face
  const foxFur = toPixelTexture(
    makePixelCanvas(8, 8, (ctx) => {
      fillNoise(ctx, 8, 8, '#edf2f7', 9, 71);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(0, 0, 8, 1);
      ctx.fillRect(1, 2, 2, 1);
      ctx.fillRect(5, 3, 2, 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(2, 5, 4, 2);
    })
  );
  textures.push(foxFur);

  const foxFace = toPixelTexture(
    makePixelCanvas(8, 8, (ctx) => {
      paintGrid(
        ctx,
        [
          'cWWWWWWc',
          'WWWWWWWW',
          'WWWWWWWW',
          'cWEWWEWc',
          'WWWWWWWW',
          'ccWWWWcc',
          'cccccccc',
          'ccWWWWcc',
        ],
        {
          W: '#f8fafc',
          c: '#cbd5e1',
          E: '#0ea5e9',
        }
      );
    })
  );
  textures.push(foxFace);

  // Allay luminous spirit pixel textures
  const allaySkin = toPixelTexture(
    makePixelCanvas(8, 8, (ctx) => {
      fillNoise(ctx, 8, 8, '#22d3ee', 16, 75);
      ctx.fillStyle = '#67e8f9';
      ctx.fillRect(1, 1, 3, 2);
      ctx.fillRect(4, 5, 3, 2);
      ctx.fillStyle = '#0891b2';
      ctx.fillRect(0, 6, 8, 2);
    })
  );
  textures.push(allaySkin);

  const allayFace = toPixelTexture(
    makePixelCanvas(8, 8, (ctx) => {
      paintGrid(
        ctx,
        [
          'ddccccdd',
          'dcLLLccd',
          'cLLLLLLc',
          'cLWWLWWc',
          'cLWWLWWc',
          'ccBccBcc',
          'cccccccc',
          'ddccccdd',
        ],
        {
          d: '#0e7490',
          c: '#06b6d4',
          L: '#22d3ee',
          W: '#f0f9ff',
          B: '#67e8f9',
        }
      );
    })
  );
  textures.push(allayFace);

  // Ender/Opsidian Dragon scales
  const dragonScale = toPixelTexture(
    makePixelCanvas(8, 8, (ctx) => {
      fillNoise(ctx, 8, 8, '#171124', 9, 82);
      ctx.fillStyle = '#09070f';
      ctx.fillRect(0, 0, 2, 2);
      ctx.fillRect(4, 2, 2, 2);
      ctx.fillRect(2, 5, 2, 2);
      ctx.fillStyle = '#2e1d4e';
      ctx.fillRect(6, 0, 2, 2);
      ctx.fillRect(1, 3, 2, 1);
      ctx.fillRect(5, 6, 2, 2);
    })
  );
  textures.push(dragonScale);

  // Slime jelly pixel bubbles
  const slimeJelly = toPixelTexture(
    makePixelCanvas(8, 8, (ctx) => {
      fillNoise(ctx, 8, 8, '#4ade80', 18, 83);
      ctx.fillStyle = '#bbf7d0';
      ctx.fillRect(1, 1, 2, 1);
      ctx.fillRect(5, 2, 1, 1);
      ctx.fillRect(2, 5, 1, 1);
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(0, 7, 8, 1);
      ctx.fillRect(7, 0, 1, 8);
    })
  );
  textures.push(slimeJelly);

  // Axolotl mottled pastel skin
  const axolotlBody = toPixelTexture(
    makePixelCanvas(8, 8, (ctx) => {
      fillNoise(ctx, 8, 8, '#f9a8d4', 12, 84);
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(1, 1, 2, 2);
      ctx.fillRect(5, 4, 2, 2);
      ctx.fillStyle = '#fce7f3';
      ctx.fillRect(2, 6, 4, 2);
    })
  );
  textures.push(axolotlBody);

  const axolotlFace = toPixelTexture(
    makePixelCanvas(8, 8, (ctx) => {
      paintGrid(
        ctx,
        [
          'pPPPPPpp',
          'PPPPPPPP',
          'PPLLLLPP',
          'PKPPPPKP',
          'PRmPPmRP',
          'PPmmmmPP',
          'pPPPPPpp',
          'ppPPPPpp',
        ],
        {
          p: '#f472b6',
          P: '#f9a8d4',
          L: '#fbcfe8',
          K: '#1e1b4b',
          R: '#fb7185',
          m: '#be185d',
        }
      );
    })
  );
  textures.push(axolotlFace);

  // Phantom indigo-bone ribcage texture
  const phantomBody = toPixelTexture(
    makePixelCanvas(8, 8, (ctx) => {
      fillNoise(ctx, 8, 8, '#2b2868', 10, 85);
      ctx.fillStyle = '#c7d2fe';
      ctx.fillRect(1, 1, 6, 1);
      ctx.fillRect(1, 3, 6, 1);
      ctx.fillRect(1, 5, 6, 1);
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(3, 0, 2, 8);
    })
  );
  textures.push(phantomBody);

  const phantomWing = toPixelTexture(
    makePixelCanvas(8, 8, (ctx) => {
      fillNoise(ctx, 8, 8, '#3730a3', 12, 86);
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(0, 6, 8, 2);
      ctx.fillStyle = '#818cf8';
      ctx.fillRect(0, 0, 8, 1);
      ctx.fillRect(2, 2, 1, 4);
      ctx.fillRect(6, 2, 1, 4);
    })
  );
  textures.push(phantomWing);

  // Iron Golem weathered stone + lush moss + obsidian rune veins
  const ironMoss = toPixelTexture(
    makePixelCanvas(8, 8, (ctx) => {
      fillNoise(ctx, 8, 8, '#cbd5e1', 16, 87);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(0, 0, 8, 1);
      ctx.fillRect(0, 7, 8, 1);
      ctx.fillStyle = '#65a30d';
      ctx.fillRect(0, 0, 2, 3);
      ctx.fillRect(5, 1, 3, 2);
      ctx.fillStyle = '#4d7c0f';
      ctx.fillRect(0, 2, 1, 2);
      ctx.fillRect(6, 2, 1, 1);
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(3, 4, 1, 1);
    })
  );
  textures.push(ironMoss);

  const ironFace = makePixelCanvas(8, 8, (ctx) => {
    paintGrid(
      ctx,
      [
        'mmGGGGmm',
        'mGGgGGGm',
        'GGGGGGGG',
        'gBBBBBBg',
        'GRGggGRG',
        'GGGggGGG',
        'GGgGGgGG',
        'gGGGGGGg',
      ],
      {
        m: '#65a30d',
        G: '#cbd5e1',
        g: '#94a3b8',
        B: '#475569',
        R: '#f43f5e',
      }
    );
  });
  const ironFaceTex = toPixelTexture(ironFace);
  textures.push(ironFaceTex);

  const materialSet = new Set<THREE.Material>([
    ...steveMaterials.head,
    ...steveMaterials.torso,
    ...steveMaterials.armRight,
    ...steveMaterials.armLeft,
    ...steveMaterials.leg,
  ]);

  cachedBank = {
    steveMaterials,
    shadowTexture,
    obsidianTex,
    obsidianGlowTex,
    catFurFront,
    catFurSide,
    catFurBack,
    catFurTop,
    wolfFur,
    wolfFace,
    foxFur,
    foxFace,
    allayFace,
    allaySkin,
    dragonScale,
    slimeJelly,
    axolotlBody,
    axolotlFace,
    phantomBody,
    phantomWing,
    ironMoss,
    ironFace: ironFaceTex,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materialSet.forEach((m) => m.dispose());
      cachedBank = null;
    },
  };
  return cachedBank;
}
