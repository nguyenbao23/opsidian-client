import type { CatalogVersion, InstalledMod, MinecraftInstance, ModLoader } from '../types';
import { resolveModrinthModBySlug } from './api';
import { FPS_OPTIMIZATION_MODS, LOADER_LABELS } from './constants';

export interface AutoFpsProgress {
  phase: 'switching_loader' | 'scanning' | 'done';
  mcVersion: string;
  targetLoader: Exclude<ModLoader, 'vanilla'>;
  switchedFromVanilla: boolean;
  current: number;
  total: number;
  currentModTitle?: string;
  added: string[];
  skippedExisting: string[];
  unavailable: string[];
  fallbackMatched: string[];
}

export interface AutoFpsCallbacks {
  onSwitchLoader: (instanceId: string, nextLoader: Exclude<ModLoader, 'vanilla'>) => void;
  onInstallMod: (instanceId: string, mod: InstalledMod) => void;
  onProgress?: (progress: AutoFpsProgress) => void;
}

export function buildInstalledFpsMod(
  slug: string,
  title: string,
  best: CatalogVersion
): InstalledMod {
  return {
    id: `modrinth:${slug}:${best.id}`,
    projectId: slug,
    slug,
    title,
    author: 'Modrinth',
    source: 'modrinth',
    projectType: 'mod',
    versionId: best.id,
    versionNumber: best.versionNumber,
    fileName: best.fileName,
    downloadUrl: best.downloadUrl,
    fileSize: best.fileSize,
    sha1: best.sha1,
    sha512: best.sha512,
    websiteUrl: `https://modrinth.com/mod/${slug}`,
    enabled: true,
    installedAt: new Date().toISOString(),
  };
}

export interface SingleSlugInstallOutcome {
  ok: boolean;
  loader: Exclude<ModLoader, 'vanilla'>;
  switchedFromVanilla: boolean;
  matchedMcVersion?: string;
  usedFallbackVersion?: boolean;
}

export const MOD_DEPENDENCY_MAP: Record<string, ReadonlyArray<{ slug: string; title: string }>> = {
  fastquit: [{ slug: 'cloth-config', title: 'Cloth Config API' }],
  moreculling: [
    { slug: 'cloth-config', title: 'Cloth Config API' },
    { slug: 'forge-config-api-port', title: 'Forge Config API Port' },
  ],
  rrls: [{ slug: 'forge-config-api-port', title: 'Forge Config API Port' }],
};

export function isIncompatibleFabricMod(mod: InstalledMod, mcVersion: string): boolean {
  const slug = (mod.slug || mod.projectId || '').toLowerCase();
  const title = (mod.title || '').toLowerCase();
  const fileName = (mod.fileName || '').toLowerCase();
  const ver = (mod.versionNumber || '').toLowerCase();

  // Noisium has no official 1.21.11 build (2.7.0+mc1.21.6 crashes Fabric 1.21.11)
  const isNoisium =
    slug === 'noisium' || fileName.includes('noisium') || title.includes('noisium');
  if (isNoisium && (mcVersion.trim() === '1.21.11' || /1\.21\.6\b/.test(`${fileName} ${ver}`))) {
    return true;
  }

  // Flag outdated Fabric mods targeting 1.21.0–1.21.8 on MC 1.21.10+ (e.g. enhancedblockentities 0.11.3+1.21.4, modernfix 5.20.3+mc1.21.4)
  if (/^1\.21\.1\d/.test(mcVersion.trim())) {
    const combined = `${fileName} ${ver}`;
    const targetsOld121 = /(?:\+|mc)1\.21\.[0-8](?:[^\d]|$)/.test(combined);
    const isKnownCrasherOn12111 =
      slug === 'enhancedblockentities' ||
      slug === 'modernfix' ||
      fileName.includes('enhancedblockentities') ||
      fileName.includes('modernfix');
    if (targetsOld121 && (isKnownCrasherOn12111 || !combined.includes('1.21.1'))) {
      return true;
    }
  }

  return false;
}

export function sanitizeInstanceModsForCompat(
  mods: InstalledMod[],
  mcVersion: string
): { mods: InstalledMod[]; removedTitles: string[] } {
  const removedTitles: string[] = [];
  const nextMods = mods.filter((m) => {
    if (isIncompatibleFabricMod(m, mcVersion)) {
      removedTitles.push(m.title || m.fileName || m.slug);
      return false;
    }
    return true;
  });
  return { mods: nextMods, removedTitles };
}

/**
 * Shared one-call helper to switch Vanilla -> Fabric and install a Modrinth mod
 * strictly matching the exact Minecraft version via https://api.modrinth.com/v2/project/{slug}/version.
 * Automatically installs required config libraries (cloth-config, forge-config-api-port) when needed.
 */
export async function installModrinthSlugForInstance(
  instance: MinecraftInstance,
  slug: string,
  title: string,
  callbacks: Pick<AutoFpsCallbacks, 'onSwitchLoader' | 'onInstallMod'>
): Promise<SingleSlugInstallOutcome> {
  const switchedFromVanilla = instance.loader === 'vanilla';
  const targetLoader: Exclude<ModLoader, 'vanilla'> =
    instance.loader === 'vanilla' ? 'fabric' : instance.loader;

  if (switchedFromVanilla) {
    callbacks.onSwitchLoader(instance.id, 'fabric');
  }

  const mcVersion = instance.mcVersion.trim();
  const resolved = await resolveModrinthModBySlug(slug, mcVersion, targetLoader);
  if (!resolved) {
    return { ok: false, loader: targetLoader, switchedFromVanilla };
  }

  // Install missing required dependencies first (exact MC version only)
  const deps = MOD_DEPENDENCY_MAP[slug.toLowerCase()] || [];
  for (const dep of deps) {
    const already = instance.mods.some(
      (m) => (m.slug || m.projectId || '').toLowerCase() === dep.slug
    );
    if (!already) {
      try {
        const depResolved = await resolveModrinthModBySlug(dep.slug, mcVersion, targetLoader);
        if (depResolved) {
          callbacks.onInstallMod(
            instance.id,
            buildInstalledFpsMod(dep.slug, dep.title, depResolved.version)
          );
        }
      } catch {
        // non-blocking
      }
    }
  }

  callbacks.onInstallMod(instance.id, buildInstalledFpsMod(slug, title, resolved.version));
  return {
    ok: true,
    loader: targetLoader,
    switchedFromVanilla,
    matchedMcVersion: resolved.matchedMcVersion,
    usedFallbackVersion: resolved.usedFallbackVersion,
  };
}

export async function installModPackBySlugs(
  instance: MinecraftInstance,
  slugs: ReadonlyArray<{ slug: string; title: string }>,
  callbacks: AutoFpsCallbacks
): Promise<AutoFpsProgress> {
  const mcVersion = instance.mcVersion.trim();
  const switchedFromVanilla = instance.loader === 'vanilla';
  const targetLoader: Exclude<ModLoader, 'vanilla'> =
    instance.loader === 'vanilla' ? 'fabric' : instance.loader;

  const progress: AutoFpsProgress = {
    phase: switchedFromVanilla ? 'switching_loader' : 'scanning',
    mcVersion,
    targetLoader,
    switchedFromVanilla,
    current: 0,
    total: slugs.length,
    added: [],
    skippedExisting: [],
    unavailable: [],
    fallbackMatched: [],
  };

  if (switchedFromVanilla) {
    callbacks.onSwitchLoader(instance.id, 'fabric');
    callbacks.onProgress?.({ ...progress });
  }

  progress.phase = 'scanning';
  const installedSlugs = new Set(
    instance.mods.map((m) => (m.slug || m.projectId || '').toLowerCase())
  );

  for (let i = 0; i < slugs.length; i++) {
    const mod = slugs[i];
    progress.current = i + 1;
    progress.currentModTitle = mod.title;
    callbacks.onProgress?.({
      ...progress,
      added: [...progress.added],
      skippedExisting: [...progress.skippedExisting],
      unavailable: [...progress.unavailable],
      fallbackMatched: [...progress.fallbackMatched],
    });

    if (installedSlugs.has(mod.slug.toLowerCase())) {
      progress.skippedExisting.push(mod.title);
      continue;
    }

    try {
      const resolved = await resolveModrinthModBySlug(mod.slug, mcVersion, targetLoader);
      if (resolved) {
        callbacks.onInstallMod(instance.id, buildInstalledFpsMod(mod.slug, mod.title, resolved.version));
        installedSlugs.add(mod.slug.toLowerCase());
        progress.added.push(mod.title);
        if (resolved.usedFallbackVersion) {
          progress.fallbackMatched.push(`${mod.title} (${resolved.matchedMcVersion})`);
        }
      } else {
        progress.unavailable.push(mod.title);
      }
    } catch {
      progress.unavailable.push(mod.title);
    }
  }

  progress.phase = 'done';
  progress.currentModTitle = undefined;
  const finalResult: AutoFpsProgress = {
    ...progress,
    added: [...progress.added],
    skippedExisting: [...progress.skippedExisting],
    unavailable: [...progress.unavailable],
    fallbackMatched: [...progress.fallbackMatched],
  };
  callbacks.onProgress?.(finalResult);
  return finalResult;
}

export async function runAutoFpsOptimize(
  instance: MinecraftInstance,
  callbacks: AutoFpsCallbacks
): Promise<AutoFpsProgress> {
  const mcVersion = instance.mcVersion.trim();
  const minorMatch = mcVersion.match(/^1\.(\d+)/);
  const minor = /^26(\.|$)/.test(mcVersion) ? 26 : minorMatch ? Number(minorMatch[1]) : 21;
  const fabricSupported = minor >= 14;

  // Classic versions like 1.8.9 / 1.12.2 cannot run Fabric; leave as-is cleanly
  if (!fabricSupported && (instance.loader === 'vanilla' || instance.loader === 'fabric' || instance.loader === 'quilt')) {
    const empty: AutoFpsProgress = {
      phase: 'done',
      mcVersion,
      targetLoader: 'fabric',
      switchedFromVanilla: false,
      current: 0,
      total: 0,
      added: [],
      skippedExisting: [],
      unavailable: [`MC ${mcVersion} không hỗ trợ Fabric Loader (hãy dùng Forge hoặc chơi Vanilla với giao diện Opsidian).`],
      fallbackMatched: [],
    };
    callbacks.onProgress?.(empty);
    return empty;
  }

  const targetLoader: Exclude<ModLoader, 'vanilla'> =
    instance.loader === 'vanilla' ? 'fabric' : instance.loader;
  const isLowRam = (instance.ramMb || 2048) <= 2560;

  const eligible = FPS_OPTIMIZATION_MODS.filter((mod) => {
    if (mod.loaders && !mod.loaders.includes(targetLoader)) return false;
    if (typeof mod.minMinor === 'number' && minor < mod.minMinor) return false;
    if (typeof mod.maxMinor === 'number' && minor > mod.maxMinor) return false;
    if (isLowRam && (mod.slug === 'c2me-fabric' || mod.slug === 'vmp-fabric' || mod.slug === 'iris')) {
      return false;
    }
    return true;
  });

  return installModPackBySlugs(instance, eligible, callbacks);
}

export function formatAutoFpsSummary(result: AutoFpsProgress): string {
  const loaderLabel = LOADER_LABELS[result.targetLoader];
  const prefix = result.switchedFromVanilla
    ? `Đã tự chuyển hồ sơ từ Vanilla sang ${loaderLabel} ${result.mcVersion}. `
    : `MC ${result.mcVersion} (${loaderLabel}): `;
  const parts = [`đã thêm mới ${result.added.length} mod tối ưu FPS`];
  if (result.skippedExisting.length > 0) {
    parts.push(`đã có sẵn ${result.skippedExisting.length} mod`);
  }
  if (result.fallbackMatched.length > 0) {
    parts.push(`khớp nhánh gần nhất cho ${result.fallbackMatched.length} mod`);
  }
  if (result.unavailable.length > 0) {
    parts.push(`bỏ qua ${result.unavailable.length} mod chưa có bản đúng MC ${result.mcVersion}`);
  }
  return `${prefix}Hoàn tất — ${parts.join(', ')}.`;
}
