import type { CatalogVersion, InstalledMod, MinecraftInstance, ModLoader } from '../types';
import { fetchProjectVersions } from './api';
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
}

export interface AutoFpsCallbacks {
  onSwitchLoader: (instanceId: string, nextLoader: Exclude<ModLoader, 'vanilla'>) => void;
  onInstallMod: (instanceId: string, mod: InstalledMod) => void;
  onProgress?: (progress: AutoFpsProgress) => void;
}

const VERSION_TYPE_RANK: Record<string, number> = {
  release: 0,
  beta: 1,
  alpha: 2,
};

export function pickBestCompatibleVersion(
  versions: CatalogVersion[],
  mcVersion: string,
  loader: Exclude<ModLoader, 'vanilla'>
): CatalogVersion | null {
  const compatible = versions.filter((v) => {
    const matchesGameVersion =
      v.gameVersions.length === 0 || v.gameVersions.includes(mcVersion);
    const matchesLoader =
      v.loaders.length === 0 ||
      v.loaders.map((l) => l.toLowerCase()).includes(loader.toLowerCase());
    return matchesGameVersion && matchesLoader && Boolean(v.downloadUrl);
  });

  if (compatible.length === 0) return null;

  compatible.sort((a, b) => {
    const rankA = VERSION_TYPE_RANK[a.versionType] ?? 3;
    const rankB = VERSION_TYPE_RANK[b.versionType] ?? 3;
    if (rankA !== rankB) return rankA - rankB;
    return b.publishedAt.localeCompare(a.publishedAt);
  });

  return compatible[0];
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

export async function runAutoFpsOptimize(
  instance: MinecraftInstance,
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
    total: FPS_OPTIMIZATION_MODS.length,
    added: [],
    skippedExisting: [],
    unavailable: [],
  };

  if (switchedFromVanilla) {
    callbacks.onSwitchLoader(instance.id, 'fabric');
    callbacks.onProgress?.({ ...progress });
  }

  progress.phase = 'scanning';
  const installedSlugs = new Set(
    instance.mods.map((m) => (m.slug || m.projectId || '').toLowerCase())
  );

  for (let i = 0; i < FPS_OPTIMIZATION_MODS.length; i++) {
    const mod = FPS_OPTIMIZATION_MODS[i];
    progress.current = i + 1;
    progress.currentModTitle = mod.title;
    callbacks.onProgress?.({
      ...progress,
      added: [...progress.added],
      skippedExisting: [...progress.skippedExisting],
      unavailable: [...progress.unavailable],
    });

    if (installedSlugs.has(mod.slug.toLowerCase())) {
      progress.skippedExisting.push(mod.title);
      continue;
    }

    try {
      const versions = await fetchProjectVersions(
        'modrinth',
        mod.slug,
        mcVersion,
        targetLoader
      );
      const best = pickBestCompatibleVersion(versions, mcVersion, targetLoader);
      if (best) {
        callbacks.onInstallMod(instance.id, buildInstalledFpsMod(mod.slug, mod.title, best));
        installedSlugs.add(mod.slug.toLowerCase());
        progress.added.push(mod.title);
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
  };
  callbacks.onProgress?.(finalResult);
  return finalResult;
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
  if (result.unavailable.length > 0) {
    parts.push(`${result.unavailable.length} mod chưa hỗ trợ bản này`);
  }
  return `${prefix}Hoàn tất — ${parts.join(', ')}.`;
}
