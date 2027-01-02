import type { ClientModule, InstalledMod, MinecraftInstance, PlayerAccount } from '../types';
import { getProfileKey, getVersionBgKey, isLoaderSupportedForVersion } from './constants';

export interface TauriLaunchPayload {
  version: string;
  loader: string;
  username: string;
  accountType: 'crack' | 'elyby' | 'microsoft';
  uuid?: string;
  accessToken?: string;
  quickPlayServer?: string;
  ramGb: number;
  ramMb?: number;
  minRamMb?: number;
  javaPath: string;
  gameDir: string;
  profileKey: string;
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
  mcUiTheme?: string;
  versionBgKey?: string;
  menuKey?: string;
  hudModSlugs?: string[];
  moduleConfigs?: Array<{
    id: string;
    name: string;
    category?: string;
    enabled: boolean;
    scale: number;
    accentColor: string;
    position: string;
    xPct?: number;
    yPct?: number;
    keybind?: string;
  }>;
  autoInstallJava?: boolean;
  requiredJavaVersion?: number;
  autoCleanMods?: boolean;
  inGameNotifications?: boolean;
  lowRamMode?: boolean;
  width?: number;
  height?: number;
  fullscreen?: boolean;
}

export interface DetectedJavaEntry {
  path: string;
  version: string;
  vendor?: string;
  isInternal?: boolean;
}

export type LaunchStageKey = 'runtime' | 'manifest' | 'assets' | 'loader' | 'java' | 'done' | 'error';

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
  shell?: {
    open?: (url: string) => Promise<void>;
  };
  opener?: {
    openUrl?: (url: string) => Promise<void>;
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
  modules: ClientModule[],
  gameDir = '.opsidian-client',
  quickPlayServer?: string,
  minRamMb?: number,
  options?: {
    autoInstallJava?: boolean;
    requiredJavaVersion?: number;
    autoCleanMods?: boolean;
    inGameNotifications?: boolean;
    mcUiTheme?: string;
    hudModSlugs?: string[];
    width?: number;
    height?: number;
    fullscreen?: boolean;
  }
): TauriLaunchPayload {
  const rawTargetLoader = instance.loader === 'vanilla' ? 'fabric' : instance.loader;
  const targetLoader = isLoaderSupportedForVersion(instance.mcVersion, rawTargetLoader)
    ? rawTargetLoader
    : 'vanilla';
  const profileKey = getProfileKey({ mcVersion: instance.mcVersion, loader: targetLoader });
  const normalizedDir =
    !gameDir || gameDir.trim().toLowerCase() === '.minecraft'
      ? '.opsidian-client'
      : gameDir.trim();
  const cleanQuickPlay = quickPlayServer?.trim() || undefined;
  const clampedMaxMb = Math.max(1024, Math.min(32768, Math.round(instance.ramMb || 2048)));
  const isLowRam = clampedMaxMb <= 2560;
  const defaultMin = isLowRam ? 512 : Math.min(2048, Math.floor(clampedMaxMb / 2));
  const clampedMinMb = Math.max(
    512,
    Math.min(clampedMaxMb, Math.round(isLowRam ? Math.min(minRamMb || defaultMin, 1024) : (minRamMb || defaultMin)))
  );
  return {
    version: instance.mcVersion,
    loader: targetLoader,
    username: account.username,
    accountType: account.type,
    uuid: account.uuid || undefined,
    accessToken: account.type === 'microsoft' ? account.accessToken : undefined,
    quickPlayServer: cleanQuickPlay,
    ramGb: Math.max(1, Math.round((clampedMaxMb / 1024) * 10) / 10),
    ramMb: clampedMaxMb,
    minRamMb: clampedMinMb,
    javaPath: javaPath || 'java',
    gameDir: normalizedDir,
    profileKey,
    jvmArgs,
    mods: instance.mods
      .filter((m: InstalledMod) => m.enabled && Boolean(m.downloadUrl))
      .map((m) => ({
        slug: m.slug,
        title: m.title,
        fileName: m.fileName,
        downloadUrl: m.downloadUrl,
        versionNumber: m.versionNumber,
        enabled: m.enabled,
      })),
    activeModules: modules.filter((m) => m.enabled).map((m) => m.id),
    mcUiTheme: options?.mcUiTheme || 'obsidian_emerald',
    versionBgKey: getVersionBgKey(instance.mcVersion),
    menuKey: 'RSHIFT',
    hudModSlugs: options?.hudModSlugs || [],
    moduleConfigs: modules.map((m) => ({
      id: m.id,
      name: m.name,
      category: m.category,
      enabled: m.enabled,
      scale: m.scale,
      accentColor: m.accentColor,
      position: m.position,
      xPct: m.xPct,
      yPct: m.yPct,
      keybind: m.keybind,
    })),
    autoInstallJava: options?.autoInstallJava ?? true,
    requiredJavaVersion: options?.requiredJavaVersion,
    autoCleanMods: options?.autoCleanMods ?? true,
    inGameNotifications: options?.inGameNotifications ?? true,
    lowRamMode: isLowRam,
    width: options?.width,
    height: options?.height,
    fullscreen: options?.fullscreen,
  };
}

export async function launchMinecraftViaTauri(
  payload: TauriLaunchPayload
): Promise<unknown> {
  try {
    // Matches Rust backend signature: fn launch_minecraft(payload: Value)
    return await tauriInvoke('launch_minecraft', { payload });
  } catch (err) {
    const errText =
      typeof err === 'string'
        ? err
        : err instanceof Error
        ? err.message
        : '';
    // Compatibility fallback if running against an older EXE expecting flat top-level args
    if (/missing required key|invalid args/i.test(errText) && !/payload/i.test(errText)) {
      return await tauriInvoke('launch_minecraft', payload as unknown as Record<string, unknown>);
    }
    throw err;
  }
}

export async function cancelLaunchViaTauri(): Promise<void> {
  if (!isTauriRuntime()) return;
  await tauriInvoke('cancel_launch');
}

export async function openClientDir(
  dir = '.opsidian-client',
  profileKey?: string
): Promise<void> {
  const target = !dir || dir.trim().toLowerCase() === '.minecraft' ? '.opsidian-client' : dir.trim();
  const payload = profileKey ? { dir: target, gameDir: target, profileKey } : { dir: target, gameDir: target };
  try {
    await tauriInvoke('open_client_dir', payload);
  } catch (err) {
    // Fallback for Rust backends exposing open_minecraft_dir with custom directory param
    if (!isTauriRuntime()) throw err;
    await tauriInvoke('open_minecraft_dir', payload);
  }
}

export const openMinecraftDir = openClientDir;

export async function openExternalUrl(url: string): Promise<void> {
  if (typeof window === 'undefined') return;
  const win = window as TauriWindow;

  if (isTauriRuntime()) {
    // Tauri v2 opener plugin global
    if (typeof win.__TAURI__?.opener?.openUrl === 'function') {
      try {
        await win.__TAURI__.opener.openUrl(url);
        return;
      } catch {
        // fall through to other strategies
      }
    }

    // Tauri v1 / v2 shell plugin global
    if (typeof win.__TAURI__?.shell?.open === 'function') {
      try {
        await win.__TAURI__.shell.open(url);
        return;
      } catch {
        // fall through to invoke commands
      }
    }

    // Direct invoke fallbacks for Tauri plugins / custom commands
    const invoke = getInvokeFn();
    if (invoke) {
      const candidates: Array<{ cmd: string; args: Record<string, unknown> }> = [
        { cmd: 'plugin:opener|open_url', args: { url } },
        { cmd: 'plugin:shell|open', args: { path: url } },
        { cmd: 'open_url', args: { url } },
      ];
      for (const candidate of candidates) {
        try {
          await invoke(candidate.cmd, candidate.args);
          return;
        } catch {
          // try next candidate
        }
      }
    }
  }

  // Standard web browser / final fallback
  const opened = window.open(url, '_blank', 'noopener,noreferrer');
  if (!opened) {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  }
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
          isInternal: Boolean(rec.isInternal || rec.is_internal || /opsidian-client[\\/]+runtime/i.test(path)),
        };
      }
      return null;
    })
    .filter((entry): entry is DetectedJavaEntry => entry !== null);
}

export async function installJavaRuntimeViaTauri(
  majorVersion = 21
): Promise<DetectedJavaEntry> {
  let raw: unknown;
  try {
    raw = await tauriInvoke<unknown>('install_java_runtime', { majorVersion });
  } catch {
    // Fallback for Rust backends registering install_java_25
    raw = await tauriInvoke<unknown>('install_java_25', { majorVersion });
  }
  if (typeof raw === 'string') {
    return {
      path: raw,
      version: String(majorVersion),
      vendor: 'Opsidian Runtime (Temurin)',
      isInternal: true,
    };
  }
  const rec = (raw || {}) as Record<string, unknown>;
  const path = typeof rec.path === 'string' ? rec.path : '';
  return {
    path,
    version: String(rec.version || majorVersion),
    vendor: typeof rec.vendor === 'string' ? rec.vendor : 'Opsidian Runtime (Temurin)',
    isInternal: true,
  };
}

export interface MsDeviceCodeStart {
  deviceCode: string;
  userCode: string;
  verificationUri: string;
  interval: number;
  expiresIn: number;
}

export interface MsDeviceCodePollResult {
  status: 'pending' | 'ok' | 'error';
  username?: string;
  uuid?: string;
  accessToken?: string;
  xuid?: string;
  message?: string;
}

export async function startMicrosoftDeviceAuth(
  clientId: string
): Promise<MsDeviceCodeStart> {
  return tauriInvoke<MsDeviceCodeStart>('ms_auth_start', {
    clientId: clientId.trim(),
  });
}

export async function pollMicrosoftDeviceAuth(
  clientId: string,
  deviceCode: string
): Promise<MsDeviceCodePollResult> {
  return tauriInvoke<MsDeviceCodePollResult>('ms_auth_poll', {
    clientId: clientId.trim(),
    deviceCode,
  });
}

export interface UpdateProgressEvent {
  stage?: 'downloading' | 'installing' | 'restarting' | 'error' | string;
  progress?: number;
  message?: string;
}

export async function subscribeUpdateProgress(
  onProgress: (data: UpdateProgressEvent) => void
): Promise<() => void> {
  if (typeof window === 'undefined') return () => undefined;
  const win = window as TauriWindow;
  const listen = win.__TAURI__?.event?.listen;
  if (typeof listen !== 'function') return () => undefined;
  try {
    return await listen<UpdateProgressEvent>('update-progress', (evt) => {
      if (evt?.payload) onProgress(evt.payload);
    });
  } catch {
    return () => undefined;
  }
}

export async function selfUpdateAppViaTauri(params?: {
  downloadUrl?: string;
  fileName?: string;
  version?: string;
  currentVersion?: string;
  assetUpdatedAt?: string;
}): Promise<string> {
  return tauriInvoke<string>('self_update_app', {
    downloadUrl: params?.downloadUrl || null,
    fileName: params?.fileName || null,
    version: params?.version || null,
    currentVersion: params?.currentVersion || null,
    assetUpdatedAt: params?.assetUpdatedAt || null,
  });
}

export interface LatestCrashLogResult {
  found: boolean;
  fileName?: string;
  filePath?: string;
  sourceType?: string;
  modifiedMs?: number;
  content?: string;
  message?: string;
}

export async function readLatestCrashLogViaTauri(
  gameDir = '.opsidian-client',
  profileKey?: string
): Promise<LatestCrashLogResult | null> {
  if (!isTauriRuntime()) return null;
  return tauriInvoke<LatestCrashLogResult>('read_latest_crash_log', {
    gameDir,
    profileKey: profileKey || null,
  });
}

export interface DeleteModJarsResult {
  deleted: string[];
  count: number;
  modsDir: string;
}

export async function deleteModJarsViaTauri(
  keywords: string[],
  gameDir = '.opsidian-client',
  profileKey?: string
): Promise<DeleteModJarsResult | null> {
  if (!isTauriRuntime()) return null;
  return tauriInvoke<DeleteModJarsResult>('delete_mod_jars', {
    keywords,
    gameDir,
    profileKey: profileKey || null,
  });
}

export interface GameCrashedEvent {
  version?: string;
  exitCode?: number | null;
  tail?: string;
  logPath?: string;
}

export async function subscribeGameCrashed(
  onCrash: (data: GameCrashedEvent) => void
): Promise<() => void> {
  if (typeof window === 'undefined') return () => undefined;
  const win = window as TauriWindow;
  const listen = win.__TAURI__?.event?.listen;
  if (typeof listen !== 'function') return () => undefined;
  try {
    return await listen<GameCrashedEvent>('game-crashed', (evt) => {
      if (evt?.payload) onCrash(evt.payload);
    });
  } catch {
    return () => undefined;
  }
}

export interface GameStateEvent {
  state: 'loading' | 'running' | 'stopped';
  version?: string;
  exitCode?: number | null;
  windowReady?: boolean;
}

export async function subscribeGameState(
  onState: (data: GameStateEvent) => void
): Promise<() => void> {
  if (typeof window === 'undefined') return () => undefined;
  const win = window as TauriWindow;
  const listen = win.__TAURI__?.event?.listen;
  if (typeof listen !== 'function') return () => undefined;
  try {
    return await listen<GameStateEvent>('game-state', (evt) => {
      if (evt?.payload) onState(evt.payload);
    });
  } catch {
    return () => undefined;
  }
}

export async function isGameRunningViaTauri(): Promise<boolean> {
  if (!isTauriRuntime()) return false;
  try {
    return Boolean(await tauriInvoke<boolean>('is_game_running'));
  } catch {
    return false;
  }
}
