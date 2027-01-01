import type {
  ClientModule,
  FpsConfig,
  JavaSettings,
  MinecraftInstance,
  PlayerAccount,
  SavedServer,
} from '../types';
import {
  DEFAULT_ACCOUNTS,
  DEFAULT_FPS_CONFIG,
  DEFAULT_INSTANCES,
  DEFAULT_JAVA_SETTINGS,
  DEFAULT_MODULES,
  DEFAULT_SERVERS,
  OPSIDIAN_CLIENT_TAGLINE,
} from './constants';
import { sanitizeInstanceModsForCompat } from './fpsOptimizer';

const INSTANCES_KEY = 'opsidian_instances_v2';
const ACTIVE_INSTANCE_KEY = 'opsidian_active_instance_v2';
const JAVA_SETTINGS_KEY = 'opsidian_java_settings_v2';
const FPS_CONFIG_KEY = 'opsidian_fps_config_v2';
const ACCOUNTS_KEY = 'opsidian_accounts_v2';
const ACTIVE_ACCOUNT_KEY = 'opsidian_active_account_v2';

export function loadInstances(): MinecraftInstance[] {
  try {
    const raw = localStorage.getItem(INSTANCES_KEY);
    if (!raw) return DEFAULT_INSTANCES;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_INSTANCES;
    const autoCleanEnabled = loadJavaSettings().autoCleanMods !== false;
    const migrated = (parsed as MinecraftInstance[]).map((inst) => {
      let nextVersion = inst.mcVersion;
      if (inst.id === 'ops-1214-fabric' && inst.mcVersion === '1.21.4') nextVersion = '1.21.11';
      if (inst.id === 'ops-26-tiny' && inst.mcVersion === '26.1') nextVersion = '26.4.1';
      if (inst.id === 'ops-1204-fabric' && inst.mcVersion === '1.20.4') nextVersion = '1.20.6';
      const nextName = `Opsidian ${nextVersion}`;
      const nextCover = /^1\.19(\.|$)/.test(nextVersion)
        ? '/src/assets/images/mc_ver_119_wild_1798615607210.jpg'
        : inst.coverImage;
      const needsTagline =
        inst.id === 'ops-1214-fabric' ||
        inst.description.includes('Sodium + Lithium + FerriteCore') ||
        /lunar|badlion/i.test(inst.description);
      const rawMods = Array.isArray(inst.mods) ? inst.mods : [];
      const cleanedMods = autoCleanEnabled
        ? sanitizeInstanceModsForCompat(rawMods, nextVersion).mods
        : rawMods;
      return {
        ...inst,
        mcVersion: nextVersion,
        name: nextName,
        coverImage: nextCover,
        description: needsTagline ? OPSIDIAN_CLIENT_TAGLINE : inst.description,
        mods: cleanedMods,
      };
    });
    const existingIds = new Set(migrated.map((i) => i.id));
    const additions = DEFAULT_INSTANCES.filter((def) => !existingIds.has(def.id));
    return [...migrated, ...additions];
  } catch {
    return DEFAULT_INSTANCES;
  }
}

const SHOW_OLDER_VERSIONS_KEY = 'opsidian_show_older_versions_v1';

export function loadShowOlderVersions(): boolean {
  try {
    return localStorage.getItem(SHOW_OLDER_VERSIONS_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveShowOlderVersions(show: boolean): void {
  try {
    localStorage.setItem(SHOW_OLDER_VERSIONS_KEY, show ? '1' : '0');
  } catch {
    // ignore
  }
}

export function saveInstances(instances: MinecraftInstance[]): void {
  try {
    localStorage.setItem(INSTANCES_KEY, JSON.stringify(instances));
  } catch {
    // ignore
  }
}

export function loadActiveInstanceId(instances: MinecraftInstance[]): string {
  try {
    const saved = localStorage.getItem(ACTIVE_INSTANCE_KEY);
    if (saved && instances.some((i) => i.id === saved)) return saved;
  } catch {
    // ignore
  }
  return instances[0]?.id || DEFAULT_INSTANCES[0].id;
}

export function saveActiveInstanceId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_INSTANCE_KEY, id);
  } catch {
    // ignore
  }
}

export function loadJavaSettings(): JavaSettings {
  try {
    const raw = localStorage.getItem(JAVA_SETTINGS_KEY);
    if (!raw) return DEFAULT_JAVA_SETTINGS;
    const merged = { ...DEFAULT_JAVA_SETTINGS, ...(JSON.parse(raw) as Partial<JavaSettings>) };
    if (!merged.gameDir || merged.gameDir.trim().toLowerCase() === '.minecraft') {
      merged.gameDir = '.opsidian-client';
    }
    return merged;
  } catch {
    return DEFAULT_JAVA_SETTINGS;
  }
}

export function saveJavaSettings(settings: JavaSettings): void {
  try {
    localStorage.setItem(JAVA_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function loadFpsConfig(): FpsConfig {
  try {
    const raw = localStorage.getItem(FPS_CONFIG_KEY);
    if (!raw) return DEFAULT_FPS_CONFIG;
    return { ...DEFAULT_FPS_CONFIG, ...(JSON.parse(raw) as Partial<FpsConfig>) };
  } catch {
    return DEFAULT_FPS_CONFIG;
  }
}

export function saveFpsConfig(config: FpsConfig): void {
  try {
    localStorage.setItem(FPS_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // ignore
  }
}

export function loadAccounts(): PlayerAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return DEFAULT_ACCOUNTS;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_ACCOUNTS;
    return parsed as PlayerAccount[];
  } catch {
    return DEFAULT_ACCOUNTS;
  }
}

export function saveAccounts(accounts: PlayerAccount[]): void {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // ignore
  }
}

export function loadActiveAccountId(accounts: PlayerAccount[]): string {
  try {
    const saved = localStorage.getItem(ACTIVE_ACCOUNT_KEY);
    if (saved && accounts.some((a) => a.id === saved)) return saved;
  } catch {
    // ignore
  }
  return accounts[0]?.id || DEFAULT_ACCOUNTS[0].id;
}

export function saveActiveAccountId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_ACCOUNT_KEY, id);
  } catch {
    // ignore
  }
}

const SERVERS_KEY = 'opsidian_servers_v2';

export function loadServers(): SavedServer[] {
  try {
    const raw = localStorage.getItem(SERVERS_KEY);
    if (!raw) return DEFAULT_SERVERS;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_SERVERS;
    return parsed as SavedServer[];
  } catch {
    return DEFAULT_SERVERS;
  }
}

export function saveServers(servers: SavedServer[]): void {
  try {
    localStorage.setItem(SERVERS_KEY, JSON.stringify(servers));
  } catch {
    // ignore
  }
}

const MODULES_KEY = 'opsidian_modules_v1';

export function loadModules(): ClientModule[] {
  try {
    const raw = localStorage.getItem(MODULES_KEY);
    if (!raw) return DEFAULT_MODULES;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_MODULES;
    const byId = new Map((parsed as ClientModule[]).map((m) => [m.id, m]));
    return DEFAULT_MODULES.map((def) => {
      const saved = byId.get(def.id);
      return saved ? { ...def, ...saved } : def;
    });
  } catch {
    return DEFAULT_MODULES;
  }
}

export function saveModules(modules: ClientModule[]): void {
  try {
    localStorage.setItem(MODULES_KEY, JSON.stringify(modules));
  } catch {
    // ignore
  }
}

const READ_NEWS_KEY = 'opsidian_read_news_v1';
const FRIENDS_KEY = 'opsidian_friends_v1';
const WALLET_KEY = 'opsidian_wallet_v1';

export function loadReadNewsIds(): string[] {
  try {
    const raw = localStorage.getItem(READ_NEWS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

export function saveReadNewsIds(ids: string[]): void {
  try {
    localStorage.setItem(READ_NEWS_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

export function loadFriends(fallback: import('../types').FriendEntry[]): import('../types').FriendEntry[] {
  try {
    const raw = localStorage.getItem(FRIENDS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as import('../types').FriendEntry[]) : fallback;
  } catch {
    return fallback;
  }
}

export function saveFriends(friends: import('../types').FriendEntry[]): void {
  try {
    localStorage.setItem(FRIENDS_KEY, JSON.stringify(friends));
  } catch {
    // ignore
  }
}

export function loadWallet(fallback: import('../types').WalletState): import('../types').WalletState {
  try {
    const raw = localStorage.getItem(WALLET_KEY);
    if (!raw) return fallback;
    return { ...fallback, ...(JSON.parse(raw) as Partial<import('../types').WalletState>) };
  } catch {
    return fallback;
  }
}

export function saveWallet(wallet: import('../types').WalletState): void {
  try {
    localStorage.setItem(WALLET_KEY, JSON.stringify(wallet));
  } catch {
    // ignore
  }
}
