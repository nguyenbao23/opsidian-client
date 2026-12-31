import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { StoreCategory } from '../types';
import { buildStoreModel, type ModelController } from './store3dModels';

export interface PreviewHandle {
  setDragging: (dragging: boolean) => void;
  orbitBy: (deltaYaw: number, deltaPitch: number) => void;
  zoomBy: (deltaZoom: number) => void;
  setAutoRotate: (enabled: boolean) => void;
  resetView: () => void;
  setVisible: (visible: boolean) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

interface RegisteredEntry {
  id: number;
  canvas2d: HTMLCanvasElement;
  ctx2d: CanvasRenderingContext2D | null;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  model: ModelController;
  baseRadius: number;
  baseY: number;
  baseYaw: number;
  yaw: number;
  pitch: number;
  zoom: number;
  targetYaw: number;
  targetPitch: number;
  targetZoom: number;
  autoRotate: boolean;
  dragging: boolean;
  visible: boolean;
  width: number;
  height: number;
  timeOffset: number;
}

const isSoftwareGl = (() => {
  if (typeof document === 'undefined') return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
})();

let renderer: THREE.WebGLRenderer | null = null;
let sharedEnvMap: THREE.Texture | null = null;
let nextEntryId = 1;
const entries = new Map<number, RegisteredEntry>();
let frameId = 0;
let loopActive = false;
let lastTime = 0;
let elapsedGlobal = 0;
let rendererW = 0;
let rendererH = 0;

// Pre-allocated lookAt target (zero GC in loop)
const _lookAt = new THREE.Vector3();

function ensureRenderer(): THREE.WebGLRenderer {
  if (renderer) return renderer;
  renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    alpha: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);

  const pmrem = new THREE.PMREMGenerator(renderer);
  sharedEnvMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  return renderer;
}

function afterDraw(cb: () => void) {
  if (!renderer) return;
  const gl = renderer.getContext() as WebGL2RenderingContext;
  if (typeof gl.fenceSync !== 'function') {
    frameId = window.setTimeout(cb, 80);
    return;
  }
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const poll = () => {
    if (!loopActive) {
      if (sync) gl.deleteSync(sync);
      return;
    }
    const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
    if (state === gl.UNSIGNALED) {
      frameId = window.setTimeout(poll, 5);
    } else {
      if (sync) gl.deleteSync(sync);
      frameId = window.setTimeout(cb, 80);
    }
  };
  frameId = window.setTimeout(poll, 5);
}

function tick() {
  if (!loopActive || entries.size === 0) {
    loopActive = false;
    return;
  }

  const now = performance.now();
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;
  elapsedGlobal += dt;

  const r = ensureRenderer();
  const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);

  entries.forEach((entry) => {
    if (!entry.visible || !entry.ctx2d || entry.width <= 0 || entry.height <= 0) {
      return;
    }

    // Gentle auto-rotation when not dragging
    if (entry.autoRotate && !entry.dragging) {
      entry.targetYaw += dt * (isSoftwareGl ? 0.52 : 0.65);
    }

    entry.yaw = THREE.MathUtils.damp(entry.yaw, entry.targetYaw, 10, dt);
    entry.pitch = THREE.MathUtils.damp(entry.pitch, entry.targetPitch, 10, dt);
    entry.zoom = THREE.MathUtils.damp(entry.zoom, entry.targetZoom, 10, dt);

    const dist = entry.baseRadius * entry.zoom;
    const cosP = Math.cos(entry.pitch);
    const sinP = Math.sin(entry.pitch);
    _lookAt.set(entry.model.lookAt[0], entry.model.lookAt[1], entry.model.lookAt[2]);

    entry.camera.position.set(
      _lookAt.x + Math.sin(entry.yaw) * cosP * dist,
      _lookAt.y + entry.baseY + sinP * dist,
      _lookAt.z + Math.cos(entry.yaw) * cosP * dist
    );
    entry.camera.lookAt(_lookAt);

    entry.model.update(elapsedGlobal + entry.timeOffset, dt);

    const targetBufW = Math.max(1, Math.round(entry.width * dpr));
    const targetBufH = Math.max(1, Math.round(entry.height * dpr));
    if (rendererW !== targetBufW || rendererH !== targetBufH) {
      rendererW = targetBufW;
      rendererH = targetBufH;
      r.setSize(entry.width, entry.height, false);
    }
    if (entry.canvas2d.width !== targetBufW || entry.canvas2d.height !== targetBufH) {
      entry.canvas2d.width = targetBufW;
      entry.canvas2d.height = targetBufH;
    }

    r.render(entry.scene, entry.camera);
    entry.ctx2d.clearRect(0, 0, targetBufW, targetBufH);
    entry.ctx2d.drawImage(r.domElement, 0, 0, targetBufW, targetBufH);
  });

  if (isSoftwareGl) {
    afterDraw(tick);
  } else {
    frameId = window.requestAnimationFrame(tick);
  }
}

function startLoopIfNeeded() {
  if (loopActive) return;
  loopActive = true;
  lastTime = performance.now();
  if (isSoftwareGl) {
    frameId = window.setTimeout(tick, 16);
  } else {
    frameId = window.requestAnimationFrame(tick);
  }
}

export function registerStorePreview(
  canvas2d: HTMLCanvasElement,
  category: StoreCategory,
  kind: string,
  accent: string,
  secondary: string,
  initialWidth: number,
  initialHeight: number,
  autoRotate = true
): PreviewHandle {
  ensureRenderer();
  const scene = new THREE.Scene();
  if (sharedEnvMap) {
    scene.environment = sharedEnvMap;
  }

  const hemi = new THREE.HemisphereLight(0xe4ecff, 0x261c3d, 1.2);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff5e6, 1.95);
  keyLight.position.set(2.8, 4.4, 3.6);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(new THREE.Color(accent), 1.35);
  rimLight.position.set(-2.9, 2.4, -3.4);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0xc4b5fd, 0.55);
  fillLight.position.set(-2.4, -0.4, 2.8);
  scene.add(fillLight);

  const model = buildStoreModel(category, kind, accent, secondary);
  scene.add(model.root);

  const [cx, cy, cz] = model.cameraPos;
  const [lx, ly, lz] = model.lookAt;
  const dx = cx - lx;
  const dy = cy - ly;
  const dz = cz - lz;
  const baseRadius = Math.hypot(dx, dz);
  const baseYaw = Math.atan2(dx, dz);
  const baseY = dy * 0.25;
  const initPitch = Math.atan2(dy - baseY, baseRadius);

  const aspect = Math.max(0.5, initialWidth / Math.max(1, initialHeight));
  const camera = new THREE.PerspectiveCamera(34, aspect, 0.1, 40);

  const id = nextEntryId++;
  const entry: RegisteredEntry = {
    id,
    canvas2d,
    ctx2d: canvas2d.getContext('2d'),
    scene,
    camera,
    model,
    baseRadius,
    baseY,
    baseYaw,
    yaw: baseYaw,
    pitch: initPitch,
    zoom: 1,
    targetYaw: baseYaw,
    targetPitch: initPitch,
    targetZoom: 1,
    autoRotate,
    dragging: false,
    visible: true,
    width: Math.max(1, Math.round(initialWidth)),
    height: Math.max(1, Math.round(initialHeight)),
    timeOffset: (id * 0.73) % 6.28,
  };

  entries.set(id, entry);
  startLoopIfNeeded();

  return {
    setDragging: (dragging: boolean) => {
      entry.dragging = dragging;
    },
    orbitBy: (deltaYaw: number, deltaPitch: number) => {
      entry.targetYaw += deltaYaw;
      entry.targetPitch = THREE.MathUtils.clamp(
        entry.targetPitch + deltaPitch,
        -0.55,
        0.95
      );
    },
    zoomBy: (deltaZoom: number) => {
      entry.targetZoom = THREE.MathUtils.clamp(entry.targetZoom + deltaZoom, 0.68, 1.55);
    },
    setAutoRotate: (enabled: boolean) => {
      entry.autoRotate = enabled;
    },
    resetView: () => {
      entry.targetYaw = entry.baseYaw;
      entry.targetPitch = initPitch;
      entry.targetZoom = 1;
    },
    setVisible: (visible: boolean) => {
      entry.visible = visible;
    },
    resize: (width: number, height: number) => {
      const w = Math.max(1, Math.round(width));
      const h = Math.max(1, Math.round(height));
      entry.width = w;
      entry.height = h;
      entry.camera.aspect = w / h;
      entry.camera.updateProjectionMatrix();
    },
    dispose: () => {
      entries.delete(id);
      entry.model.dispose();
      entry.scene.clear();
      if (entries.size === 0) {
        loopActive = false;
        window.cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
      }
    },
  };
}
