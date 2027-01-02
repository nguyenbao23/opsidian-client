import type { ClientModule, InstalledMod, MinecraftInstance, ModLoader } from '../types';
import { resolveModrinthModBySlug } from './api';
import { buildInstalledFpsMod } from './fpsOptimizer';

export interface HudModMapping {
  slug: string;
  title: string;
  moduleIds: string[];
  role: string;
}

/**
 * Real lightweight Modrinth client mods that bring Opsidian's HUD & PvP modules
 * into live Minecraft across every supported version (1.20.x – 1.21.11+).
 */
export const HUD_MODULE_MODS: ReadonlyArray<HudModMapping> = [
  {
    slug: 'fpsdisplay',
    title: 'FPS Display',
    moduleIds: ['fps'],
    role: 'Hiển thị số khung hình FPS nhỏ gọn kiểu Badlion/Lunar trên góc màn hình.',
  },
  {
    slug: 'simple-hud-enhanced',
    title: 'Simple HUD Enhanced',
    moduleIds: ['fps', 'coords', 'direction', 'clock', 'biome_display', 'memory'],
    role: 'HUD tổng hợp hiển thị FPS, tọa độ, hướng nhìn, đồng hồ, biome và RAM.',
  },
  {
    slug: 'sodium-extra',
    title: 'Sodium Extra (FPS & Coords HUD)',
    moduleIds: ['fps', 'coords', 'ping'],
    role: 'Hiển thị FPS, tọa độ X/Y/Z và tối ưu hiệu ứng nhẹ trên màn hình game.',
  },
  {
    slug: 'ukus-armor-hud',
    title: "uku's Armor HUD",
    moduleIds: ['armor'],
    role: 'Hiển thị độ bền mũ, giáp, quần, giày ngay cạnh hotbar.',
  },
  {
    slug: 'evergreenhud',
    title: 'EvergreenHUD (FPS/CPS/Keystrokes)',
    moduleIds: ['cps', 'keystrokes', 'ping', 'coords', 'fps'],
    role: 'Bộ HUD đa năng kiểu Lunar Client gồm FPS, CPS, Keystrokes, Ping và Tọa độ.',
  },
  {
    slug: 'appleskin',
    title: 'AppleSkin',
    moduleIds: ['items', 'scoreboard'],
    role: 'Hiển thị độ no (saturation) và máu hồi phục dự kiến trên thanh thức ăn.',
  },
  {
    slug: 'status-effect-bars',
    title: 'Status Effect Bars',
    moduleIds: ['potions', 'potion_timer_bar'],
    role: 'Thanh thời gian cạn dần dưới từng biểu tượng hiệu ứng thuốc.',
  },
  {
    slug: 'zoomify',
    title: 'Zoomify (Smooth Zoom)',
    moduleIds: ['zoom'],
    role: 'Phóng to mượt mà bằng phím C kết hợp cuộn chuột.',
  },
  {
    slug: 'gamma-utils',
    title: 'Gamma Utils (Fullbright)',
    moduleIds: ['fullbright'],
    role: 'Bật/tắt sáng tối đa trong hang động và Nether bằng phím G.',
  },
  {
    slug: 'betterf3',
    title: 'BetterF3',
    moduleIds: ['coords', 'fps', 'memory', 'biome_display'],
    role: 'Làm gọn và tô màu bảng thông số F3 theo phong cách hiện đại.',
  },
];

export function getHudSlugsForModules(modules: ClientModule[]): HudModMapping[] {
  const enabledIds = new Set(modules.filter((m) => m.enabled).map((m) => m.id));
  const matched = HUD_MODULE_MODS.filter((entry) =>
    entry.moduleIds.some((id) => enabledIds.has(id))
  );
  return matched.length > 0 ? matched : HUD_MODULE_MODS.slice(0, 3);
}

export interface HudInstallSummary {
  mcVersion: string;
  targetLoader: Exclude<ModLoader, 'vanilla'>;
  switchedFromVanilla: boolean;
  added: string[];
  skippedExisting: string[];
  unavailable: string[];
}

export async function installHudModulesForInstance(
  instance: MinecraftInstance,
  modules: ClientModule[],
  callbacks: {
    onSwitchLoader: (instanceId: string, nextLoader: Exclude<ModLoader, 'vanilla'>) => void;
    onInstallMod: (instanceId: string, mod: InstalledMod) => void;
    onProgress?: (current: number, total: number, title: string) => void;
  }
): Promise<HudInstallSummary> {
  const switchedFromVanilla = instance.loader === 'vanilla';
  const targetLoader: Exclude<ModLoader, 'vanilla'> =
    instance.loader === 'vanilla' ? 'fabric' : instance.loader;
  if (switchedFromVanilla) {
    callbacks.onSwitchLoader(instance.id, 'fabric');
  }

  const mcVersion = instance.mcVersion.trim();
  const candidates = getHudSlugsForModules(modules);
  const existingKeys = new Set(
    instance.mods.flatMap((m) => [
      (m.slug || '').toLowerCase(),
      (m.projectId || '').toLowerCase(),
    ])
  );

  const added: string[] = [];
  const skippedExisting: string[] = [];
  const unavailable: string[] = [];

  for (let i = 0; i < candidates.length; i++) {
    const entry = candidates[i];
    callbacks.onProgress?.(i + 1, candidates.length, entry.title);
    if (existingKeys.has(entry.slug.toLowerCase())) {
      skippedExisting.push(entry.title);
      continue;
    }
    try {
      const resolved = await resolveModrinthModBySlug(entry.slug, mcVersion, targetLoader);
      if (resolved && !resolved.usedFallbackVersion) {
        callbacks.onInstallMod(
          instance.id,
          buildInstalledFpsMod(entry.slug, entry.title, resolved.version)
        );
        added.push(entry.title);
      } else {
        // Strict exact version check so older MC jars never crash newer MC versions
        unavailable.push(entry.title);
      }
    } catch {
      unavailable.push(entry.title);
    }
  }

  return {
    mcVersion,
    targetLoader,
    switchedFromVanilla,
    added,
    skippedExisting,
    unavailable,
  };
}
