import type { ClientModule, InstalledMod, MinecraftInstance, PlayerAccount } from '../types';

export interface TauriLaunchPayload {
  version: string;
  loader: string;
  username: string;
  accountType: 'crack' | 'elyby';
  ramGb: number;
  javaPath: string;
  jvmArgs: string[];
  mods: Array<{
    slug: string;
    title: string;
    fileName: string;
    downloadUrl: string;
    versionNumber: string;
    enabled: boolean;
  }>;
  activeModules: string[];
}

export interface DetectedJavaEntry {
  path: string;
  version: string;
  vendor?: string;
}

export type LaunchStageKey = 'manifest' | 'assets' | 'loader' | 'java' | 'done' | 'error';

export interface LaunchState {
  active: boolean;
  stage: LaunchStageKey;
  progress: number;
  message: string;
  error?: string;
  instanceName?: string;
  loaderLabel?: string;
}

interface TauriGlobal {
  core?: {
    invoke?: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
  };
  invoke?: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
  event?: {
    listen?: <T = unknown>(
      event: string,
      handler: (event: { payload: T }) => void
    ) => Promise<() => void>;
  };
}

interface TauriWindow extends Window {
  __TAURI__?: TauriGlobal;
  __TAURI_INTERNALS__?: {
    invoke?: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
  };
}

function getInvokeFn(): ((cmd: string, args?: Record<string, unknown>) => Promise<unknown>) | null {
  if (typeof window === 'undefined') return null;
  const win = window as TauriWindow;
  if (typeof win.__TAURI_INTERNALS__?.invoke === 'function') {
    return win.__TAURI_INTERNALS__.invoke.bind(win.__TAURI_INTERNALS__);
  }
  if (typeof win.__TAURI__?.core?.invoke === 'function') {
    return win.__TAURI__.core.invoke.bind(win.__TAURI__.core);
  }
  if (typeof win.__TAURI__?.invoke === 'function') {
    return win.__TAURI__.invoke.bind(win.__TAURI__);
  }
  return null;
}

export function isTauriRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as TauriWindow;
  return Boolean(win.__TAURI__ || win.__TAURI_INTERNALS__);
}

export async function tauriInvoke<T = unknown>(
  cmd: string,
  args?: Record<string, unknown>
): Promise<T> {
  const invoke = getInvokeFn();
  if (!invoke) {
    throw new Error('Ứng dụng hiện đang chạy trên trình duyệt web, chưa có kết nối Tauri (.exe).');
  }
  return (await invoke(cmd, args)) as T;
}

export async function subscribeLaunchProgress(
  onProgress: (data: { stage?: string; progress?: number; message?: string }) => void
): Promise<() => void> {
  if (typeof window === 'undefined') return () => undefined;
  const win = window as TauriWindow;
  const listen = win.__TAURI__?.event?.listen;
  if (typeof listen !== 'function') return () => undefined;
  try {
    return await listen<{ stage?: string; progress?: number; message?: string }>(
      'launch-progress',
      (evt) => {
        if (evt?.payload) onProgress(evt.payload);
      }
    );
  } catch {
    return () => undefined;
  }
}

export function buildTauriLaunchPayload(
  instance: MinecraftInstance,
  account: PlayerAccount,
  javaPath: string,
  jvmArgs: string[],
  modules: ClientModule[]
): TauriLaunchPayload {
  const targetLoader = instance.loader === 'vanilla' ? 'fabric' : instance.loader;
  return {
    version: instance.mcVersion,
    loader: targetLoader,
    username: account.username,
    accountType: account.type,
    ramGb: Math.max(1, Math.round((instance.ramMb / 1024) * 10) / 10),
    javaPath: javaPath || 'java',
    jvmArgs,
    mods: instance.mods
      .filter((m: InstalledMod) => m.enabled)
      .map((m) => ({
        slug: m.slug,
        title: m.title,
        fileName: m.fileName,
        downloadUrl: m.downloadUrl,
        versionNumber: m.versionNumber,
        enabled: m.enabled,
      })),
    activeModules: modules.filter((m) => m.enabled).map((m) => m.id),
  };
}

export async function launchMinecraftViaTauri(
  payload: TauriLaunchPayload
): Promise<unknown> {
  return tauriInvoke('launch_minecraft', payload as unknown as Record<string, unknown>);
}

export async function openMinecraftDir(): Promise<void> {
  await tauriInvoke('open_minecraft_dir');
}

export async function detectJavaInstallations(): Promise<DetectedJavaEntry[]> {
  const raw = await tauriInvoke<unknown>('detect_java');
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item): DetectedJavaEntry | null => {
      if (typeof item === 'string') {
        const match = item.match(/(?:jdk|jre|java)[-_/\s]?(\d{1,2})/i);
        return {
          path: item,
          version: match ? match[1] : 'unknown',
          vendor: /adoptium|temurin/i.test(item)
            ? 'Eclipse Adoptium'
            : /java/i.test(item)
            ? 'Oracle / OpenJDK'
            : undefined,
        };
      }
      if (item && typeof item === 'object') {
        const rec = item as Record<string, unknown>;
        const path = typeof rec.path === 'string' ? rec.path : '';
        if (!path) return null;
        return {
          path,
          version: String(rec.version || 'unknown'),
          vendor: typeof rec.vendor === 'string' ? rec.vendor : undefined,
        };
      }
      return null;
    })
    .filter((entry): entry is DetectedJavaEntry => entry !== null);
}
