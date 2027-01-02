import type {
  CatalogItem,
  CatalogVersion,
  ClientChangedFile,
  ClientUpdateInfo,
  CurseForgeStatus,
  FpsConfig,
  JavaSettings,
  MinecraftInstance,
  ModSource,
  MojangVersionItem,
  PlayerAccount,
  ProjectType,
  SavedServer,
  ServerPingResult,
} from '../types';
import { getResolvedJvmArgs } from './constants';
import { getFallbackModrinthItems } from './modrinthFallback';

const MODRINTH_API_BASE = 'https://api.modrinth.com/v2';
const MODRINTH_CONNECT_ERROR =
  'Không thể kết nối máy chủ Modrinth, vui lòng thử lại';

export interface SearchParams {
  source: ModSource;
  query: string;
  version: string;
  loader: string;
  projectType: ProjectType;
  category?: string;
  sort: 'relevance' | 'downloads' | 'follows' | 'newest' | 'updated';
  offset?: number;
  limit?: number;
}

export interface SearchResponse {
  items: CatalogItem[];
  totalHits: number;
  configured?: boolean;
  message?: string;
  error?: string;
  isFallback?: boolean;
}

async function safeReadJson<T>(res: Response, fallbackMessage: string): Promise<T> {
  if (!res.ok) {
    throw new Error(fallbackMessage);
  }
  const contentType = res.headers.get('content-type') || '';
  const text = await res.text();
  const trimmed = text.trimStart();
  if (
    !trimmed ||
    trimmed.startsWith('<') ||
    (!contentType.toLowerCase().includes('json') &&
      !trimmed.startsWith('{') &&
      !trimmed.startsWith('['))
  ) {
    throw new Error(fallbackMessage);
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(fallbackMessage);
  }
}

function sanitizeFileName(name: string): string {
  const cleaned = name.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim();
  return cleaned || 'mod.jar';
}

function mapModrinthHit(hit: Record<string, unknown>): CatalogItem {
  const rawType = String(hit.project_type || 'mod');
  const projectType: ProjectType =
    rawType === 'shader' || rawType === 'resourcepack' || rawType === 'modpack'
      ? rawType
      : 'mod';
  const slug = String(hit.slug || hit.project_id || '');
  const categories = Array.isArray(hit.categories) ? hit.categories.map(String) : [];
  return {
    id: String(hit.project_id || slug),
    slug,
    title: String(hit.title || slug),
    description: String(hit.description || ''),
    author: String(hit.author || 'Không rõ'),
    source: 'modrinth',
    projectType,
    downloads: Number(hit.downloads || 0),
    follows: Number(hit.follows || 0),
    iconUrl:
      typeof hit.icon_url === 'string' && hit.icon_url.startsWith('https://')
        ? hit.icon_url
        : undefined,
    categories,
    gameVersions: Array.isArray(hit.versions) ? hit.versions.map(String) : [],
    loaders: categories.filter((c) =>
      ['fabric', 'forge', 'neoforge', 'quilt', 'iris', 'optifine'].includes(c)
    ),
    updatedAt: String(hit.date_modified || hit.date_created || ''),
    websiteUrl: `https://modrinth.com/${projectType}/${encodeURIComponent(slug)}`,
  };
}

const GITHUB_RELEASES_API =
  'https://api.github.com/repos/nguyenbao23/opsidian-client/releases/latest';
const GITHUB_RELEASES_PAGE =
  'https://github.com/nguyenbao23/opsidian-client/releases';
const MOJANG_MANIFEST_URL =
  'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json';

function parseSemverParts(ver: string): number[] {
  return ver
    .replace(/^v/i, '')
    .split(/[^0-9]+/)
    .filter(Boolean)
    .map((n) => Number.parseInt(n, 10) || 0);
}

export function compareSemver(a: string, b: string): number {
  const pa = parseSemverParts(a);
  const pb = parseSemverParts(b);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const da = pa[i] ?? 0;
    const db = pb[i] ?? 0;
    if (da !== db) return da - db;
  }
  return 0;
}

export async function fetchMojangVersions(
  includeSnapshots = false
): Promise<MojangVersionItem[]> {
  try {
    const res = await fetch(MOJANG_MANIFEST_URL, {
      headers: { Accept: 'application/json' },
    });
    const data = await safeReadJson<{
      versions?: Array<{
        id?: string;
        type?: string;
        releaseTime?: string;
        url?: string;
      }>;
    }>(res, 'Không thể tải danh sách phiên bản Minecraft.');
    const list = Array.isArray(data.versions) ? data.versions : [];
    return list
      .filter((v) => v.id && (includeSnapshots || v.type === 'release'))
      .map((v) => {
        const rawType = String(v.type || 'release');
        const safeType: MojangVersionItem['type'] =
          rawType === 'snapshot' || rawType === 'old_beta' || rawType === 'old_alpha'
            ? rawType
            : 'release';
        return {
          id: String(v.id),
          type: safeType,
          releaseTime: String(v.releaseTime || ''),
          url: String(v.url || ''),
        };
      });
  } catch {
    return [];
  }
}

const GITHUB_COMMITS_API =
  'https://api.github.com/repos/nguyenbao23/opsidian-client/commits/main';
const GITHUB_COMPARE_API =
  'https://api.github.com/repos/nguyenbao23/opsidian-client/compare';
const GITHUB_BASELINE_KEY = 'opsidian_gh_update_state_v1';

interface GithubUpdateBaseline {
  lastAssetFingerprint?: string;
  lastAssetUpdatedAt?: string;
  lastReleaseTag?: string;
  lastAppVersion?: string;
  lastCommitSha?: string;
  lastCheckedAt?: string;
}

function readGithubBaseline(): GithubUpdateBaseline {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(GITHUB_BASELINE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as GithubUpdateBaseline;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeGithubBaseline(next: GithubUpdateBaseline): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GITHUB_BASELINE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
}

export function acknowledgeGithubUpdateBaseline(info: ClientUpdateInfo): void {
  const prev = readGithubBaseline();
  writeGithubBaseline({
    lastAssetFingerprint: info.assetFingerprint || prev.lastAssetFingerprint,
    lastAssetUpdatedAt: info.assetUpdatedAt || prev.lastAssetUpdatedAt,
    lastReleaseTag: info.latestVersion || prev.lastReleaseTag,
    lastAppVersion: info.currentVersion || prev.lastAppVersion,
    lastCommitSha: info.latestCommitSha || prev.lastCommitSha,
    lastCheckedAt: new Date().toISOString(),
  });
}

export async function checkClientUpdate(
  currentVersion: string
): Promise<ClientUpdateInfo> {
  try {
    const baseline = readGithubBaseline();

    const [releaseResult, commitResult] = await Promise.allSettled([
      fetch(GITHUB_RELEASES_API, {
        headers: { Accept: 'application/vnd.github+json' },
      }),
      fetch(GITHUB_COMMITS_API, {
        headers: { Accept: 'application/vnd.github+json' },
      }),
    ]);

    // 1. Parse latest commit on main (detects edits even without creating a new Release)
    let latestCommitSha: string | undefined;
    let latestCommitShort: string | undefined;
    let latestCommitMessage: string | undefined;
    let latestCommitDate: string | undefined;
    let latestCommitUrl: string | undefined;
    let hasRepoCommitUpdate = false;
    let changedFiles: ClientChangedFile[] = [];

    if (commitResult.status === 'fulfilled' && commitResult.value.ok) {
      try {
        const cData = (await commitResult.value.json()) as {
          sha?: string;
          html_url?: string;
          commit?: {
            message?: string;
            committer?: { date?: string };
            author?: { date?: string };
          };
        };
        if (typeof cData.sha === 'string' && cData.sha.trim()) {
          latestCommitSha = cData.sha.trim();
          latestCommitShort = latestCommitSha.slice(0, 7);
          const rawMsg = String(cData.commit?.message || '').split('\n')[0].trim();
          latestCommitMessage = rawMsg || 'Cập nhật file trên repository';
          latestCommitDate =
            cData.commit?.committer?.date || cData.commit?.author?.date || undefined;
          latestCommitUrl = typeof cData.html_url === 'string' ? cData.html_url : undefined;

          if (baseline.lastCommitSha && baseline.lastCommitSha !== latestCommitSha) {
            hasRepoCommitUpdate = true;
            // Fetch exact changed files list between last-seen commit and latest commit
            try {
              const cmpRes = await fetch(
                `${GITHUB_COMPARE_API}/${encodeURIComponent(baseline.lastCommitSha)}...${encodeURIComponent(latestCommitSha)}`,
                { headers: { Accept: 'application/vnd.github+json' } }
              );
              if (cmpRes.ok) {
                const cmpData = (await cmpRes.json()) as {
                  files?: Array<{ filename?: string; status?: string; changes?: number }>;
                };
                if (Array.isArray(cmpData.files)) {
                  changedFiles = cmpData.files
                    .filter((f) => typeof f.filename === 'string')
                    .slice(0, 12)
                    .map((f) => ({
                      filename: String(f.filename),
                      status: String(f.status || 'modified'),
                      changes: Number(f.changes || 0),
                    }));
                }
              }
            } catch {
              // ignore compare error
            }
          }
        }
      } catch {
        // ignore commit parse error
      }
    }

    // 2. Parse latest release & asset fingerprint (detects overwritten .exe under same tag)
    if (releaseResult.status === 'rejected') {
      if (latestCommitSha) {
        if (!baseline.lastCommitSha) {
          writeGithubBaseline({
            ...baseline,
            lastCommitSha: latestCommitSha,
            lastCheckedAt: new Date().toISOString(),
          });
        }
        return {
          repo: 'nguyenbao23/opsidian-client',
          currentVersion,
          latestVersion: currentVersion,
          hasUpdate: hasRepoCommitUpdate,
          updateReason: hasRepoCommitUpdate ? 'commit' : 'none',
          versionCompare: 0,
          isAssetNewer: false,
          canAutoUpdate: false,
          hasRepoCommitUpdate,
          latestCommitSha,
          latestCommitShort,
          latestCommitMessage,
          latestCommitDate,
          latestCommitUrl,
          changedFiles,
          releaseName: hasRepoCommitUpdate
            ? 'Có thay đổi file mới trên GitHub (main)'
            : 'Chưa kết nối được GitHub Releases',
          releaseUrl: latestCommitUrl || GITHUB_RELEASES_PAGE,
          notes: latestCommitMessage || '',
          publishedAt: latestCommitDate || '',
        };
      }
      throw new Error('Không thể kết nối GitHub để kiểm tra cập nhật, vui lòng thử lại.');
    }

    const res = releaseResult.value;
    if (res.status === 404) {
      if (!baseline.lastCommitSha && latestCommitSha) {
        writeGithubBaseline({
          ...baseline,
          lastCommitSha: latestCommitSha,
          lastCheckedAt: new Date().toISOString(),
        });
      }
      return {
        repo: 'nguyenbao23/opsidian-client',
        currentVersion,
        latestVersion: currentVersion,
        hasUpdate: hasRepoCommitUpdate,
        updateReason: hasRepoCommitUpdate ? 'commit' : 'none',
        versionCompare: 0,
        isAssetNewer: false,
        canAutoUpdate: false,
        hasRepoCommitUpdate,
        latestCommitSha,
        latestCommitShort,
        latestCommitMessage,
        latestCommitDate,
        latestCommitUrl,
        changedFiles,
        releaseName: hasRepoCommitUpdate
          ? 'Có thay đổi file mới trên GitHub (main)'
          : 'Chưa có bản phát hành chính thức trên GitHub Releases',
        releaseUrl: latestCommitUrl || GITHUB_RELEASES_PAGE,
        notes: hasRepoCommitUpdate
          ? `Commit mới nhất: ${latestCommitMessage}`
          : 'Repository hiện chưa có bản release nào được gắn tag. Hệ thống vẫn tự theo dõi thay đổi file trên nhánh main.',
        publishedAt: latestCommitDate || '',
      };
    }

    const data = await safeReadJson<{
      tag_name?: string;
      name?: string;
      html_url?: string;
      body?: string;
      published_at?: string;
      assets?: Array<{
        id?: number;
        name?: string;
        size?: number;
        updated_at?: string;
        digest?: string;
        browser_download_url?: string;
      }>;
    }>(res, 'Không thể kiểm tra bản cập nhật từ GitHub lúc này, vui lòng thử lại.');

    const rawTag = String(data.tag_name || data.name || currentVersion).trim();
    const latestVersion = rawTag.replace(/^v/i, '') || currentVersion;
    const rawCmp = compareSemver(latestVersion, currentVersion);
    const versionCompare: -1 | 0 | 1 = rawCmp > 0 ? 1 : rawCmp < 0 ? -1 : 0;
    const hasVersionBump = versionCompare > 0;
    const assets = Array.isArray(data.assets) ? data.assets : [];
    const exeAsset =
      assets.find(
        (a) => typeof a.name === 'string' && /(setup|installer).*\.exe$/i.test(a.name)
      ) ||
      assets.find((a) => typeof a.name === 'string' && /\.exe$/i.test(a.name)) ||
      assets.find(
        (a) => typeof a.name === 'string' && /\.(msi|zip|dmg|AppImage)$/i.test(a.name)
      ) ||
      assets[0];

    const assetFingerprint = exeAsset
      ? `${exeAsset.id || ''}:${exeAsset.updated_at || ''}:${exeAsset.size || 0}:${exeAsset.digest || ''}`
      : undefined;
    const remoteUpdatedMs = exeAsset?.updated_at ? Date.parse(exeAsset.updated_at) : 0;
    const baselineUpdatedMs = baseline.lastAssetUpdatedAt
      ? Date.parse(baseline.lastAssetUpdatedAt)
      : 0;
    const validRemoteMs = Number.isFinite(remoteUpdatedMs) ? remoteUpdatedMs : 0;
    const validBaselineMs = Number.isFinite(baselineUpdatedMs) ? baselineUpdatedMs : 0;

    // Refresh baseline silently if app was upgraded past previous baseline or baseline lacks tag/timestamp metadata
    const appUpgradedSinceBaseline = Boolean(
      baseline.lastAppVersion && compareSemver(currentVersion, baseline.lastAppVersion) > 0
    );
    const baselineMatchesReleaseTag = Boolean(
      baseline.lastReleaseTag && compareSemver(latestVersion, baseline.lastReleaseTag) === 0
    );

    const hasSameTagNewerAsset = Boolean(
      versionCompare === 0 &&
        exeAsset?.browser_download_url &&
        assetFingerprint &&
        !appUpgradedSinceBaseline &&
        baselineMatchesReleaseTag &&
        baseline.lastAssetFingerprint &&
        baseline.lastAssetFingerprint !== assetFingerprint &&
        validBaselineMs > 0 &&
        validRemoteMs > validBaselineMs
    );

    const isAssetNewer =
      versionCompare < 0
        ? false
        : versionCompare > 0
          ? Boolean(exeAsset?.browser_download_url)
          : hasSameTagNewerAsset;

    const hasAssetUpdate = versionCompare === 0 && hasSameTagNewerAsset;
    const canAutoUpdate = Boolean(
      exeAsset?.browser_download_url && (hasVersionBump || hasAssetUpdate)
    );

    // Save/refresh baseline snapshot so future older builds or tag mismatches never trigger fake updates
    if (
      !baseline.lastAssetFingerprint ||
      !baseline.lastAssetUpdatedAt ||
      !baseline.lastReleaseTag ||
      !baseline.lastAppVersion ||
      !baseline.lastCommitSha ||
      appUpgradedSinceBaseline ||
      versionCompare < 0
    ) {
      writeGithubBaseline({
        lastAssetFingerprint: appUpgradedSinceBaseline
          ? assetFingerprint
          : baseline.lastAssetFingerprint || assetFingerprint,
        lastAssetUpdatedAt: appUpgradedSinceBaseline
          ? exeAsset?.updated_at
          : baseline.lastAssetUpdatedAt || exeAsset?.updated_at,
        lastReleaseTag: appUpgradedSinceBaseline
          ? latestVersion
          : baseline.lastReleaseTag || latestVersion,
        lastAppVersion: currentVersion,
        lastCommitSha: baseline.lastCommitSha || latestCommitSha,
        lastCheckedAt: new Date().toISOString(),
      });
    }

    const hasUpdate = hasVersionBump || hasAssetUpdate || hasRepoCommitUpdate;
    const updateReason: ClientUpdateInfo['updateReason'] = hasVersionBump
      ? 'release'
      : hasAssetUpdate
        ? 'asset'
        : hasRepoCommitUpdate
          ? 'commit'
          : 'none';

    return {
      repo: 'nguyenbao23/opsidian-client',
      currentVersion,
      latestVersion,
      hasUpdate,
      updateReason,
      versionCompare,
      isAssetNewer,
      canAutoUpdate,
      hasAssetUpdate,
      hasRepoCommitUpdate,
      assetUpdatedAt: exeAsset?.updated_at,
      assetSize: typeof exeAsset?.size === 'number' ? exeAsset.size : undefined,
      assetFingerprint,
      latestCommitSha,
      latestCommitShort,
      latestCommitMessage,
      latestCommitDate,
      latestCommitUrl,
      changedFiles,
      releaseName: String(data.name || `Opsidian Client v${latestVersion}`),
      releaseUrl: String(data.html_url || GITHUB_RELEASES_PAGE),
      downloadUrl:
        exeAsset && typeof exeAsset.browser_download_url === 'string'
          ? exeAsset.browser_download_url
          : undefined,
      downloadFileName:
        exeAsset && typeof exeAsset.name === 'string' ? exeAsset.name : undefined,
      notes: typeof data.body === 'string' ? data.body : '',
      publishedAt: typeof data.published_at === 'string' ? data.published_at : '',
    };
  } catch (err) {
    throw new Error(
      err instanceof Error && err.message && !err.message.includes('<!doctype')
        ? err.message
        : 'Không thể kết nối GitHub để kiểm tra cập nhật, vui lòng thử lại.'
    );
  }
}

export async function fetchCurseForgeStatus(): Promise<CurseForgeStatus> {
  return {
    configured: false,
    message:
      'Đang chế độ Client độc lập — CurseForge tự động tìm kiếm dự phòng qua Modrinth.',
  };
}

export async function authenticateElyBy(
  username: string,
  password: string
): Promise<{ verified: boolean; username: string; uuid: string; skinUrl: string }> {
  const res = await fetch('/api/auth/elyby/authenticate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const data = await safeReadJson<{
    verified?: boolean;
    username?: string;
    uuid?: string;
    skinUrl?: string;
    error?: string;
  }>(res, 'Đăng nhập Ely.by thất bại.');
  if (!data.verified) {
    throw new Error(data.error || 'Đăng nhập Ely.by thất bại.');
  }
  return {
    verified: true,
    username: data.username || username,
    uuid: data.uuid || '',
    skinUrl: data.skinUrl || '',
  };
}

export async function searchMods(params: SearchParams): Promise<SearchResponse> {
  const allowedTypes = new Set<ProjectType>(['mod', 'shader', 'resourcepack', 'modpack']);
  const safeType: ProjectType = allowedTypes.has(params.projectType)
    ? params.projectType
    : 'mod';
  const allowedSort = new Set(['relevance', 'downloads', 'follows', 'newest', 'updated']);
  const safeSort = allowedSort.has(params.sort) ? params.sort : 'downloads';
  const limit = Math.min(Math.max(params.limit ?? 20, 1), 50);
  const offset = Math.max(params.offset ?? 0, 0);

  const facets: string[][] = [[`project_type:${safeType}`]];
  if (params.version) {
    facets.push([`versions:${params.version}`]);
  }
  if (safeType === 'mod' && params.loader && params.loader !== 'vanilla') {
    facets.push([`categories:${params.loader}`]);
  }
  if (
    safeType === 'shader' &&
    params.loader &&
    ['iris', 'optifine'].includes(params.loader)
  ) {
    facets.push([`categories:${params.loader}`]);
  }
  if (params.category) {
    facets.push([`categories:${params.category}`]);
  }

  const url = new URL(`${MODRINTH_API_BASE}/search`);
  if (params.query.trim()) url.searchParams.set('query', params.query.trim());
  url.searchParams.set('facets', JSON.stringify(facets));
  url.searchParams.set('index', safeSort);
  url.searchParams.set('limit', String(limit));
  url.searchParams.set('offset', String(offset));

  try {
    const res = await fetch(url.toString(), {
      headers: {
        Accept: 'application/json',
      },
    });
    const data = await safeReadJson<{
      hits?: Array<Record<string, unknown>>;
      total_hits?: number;
    }>(res, MODRINTH_CONNECT_ERROR);

    const items = Array.isArray(data.hits) ? data.hits.map(mapModrinthHit) : [];
    const isCfFallback = params.source === 'curseforge';
    return {
      items,
      totalHits: Number(data.total_hits ?? items.length),
      configured: true,
      isFallback: isCfFallback,
      error: isCfFallback
        ? 'CurseForge API chưa khả dụng trực tiếp — đang hiển thị kết quả tương đương từ Modrinth.'
        : undefined,
    };
  } catch {
    const fallbackItems = getFallbackModrinthItems({
      projectType: safeType,
      loader: params.loader,
      category: params.category,
      query: params.query,
    });
    return {
      items: fallbackItems,
      totalHits: fallbackItems.length,
      error: MODRINTH_CONNECT_ERROR,
      isFallback: true,
    };
  }
}

export interface ResolvedModResult {
  version: CatalogVersion;
  matchedMcVersion: string;
  usedFallbackVersion: boolean;
}

/**
 * Shared direct Modrinth slug resolver (never calls internal /api/...).
 * Calls https://api.modrinth.com/v2/project/{slug}/version filtered strictly by
 * loader and exact Minecraft version (e.g. "1.21.11") to prevent Fabric
 * "Incompatible mods found" crashes caused by mismatched game_versions.
 */
export async function resolveModrinthModBySlug(
  slug: string,
  mcVersion: string,
  loader: string = 'fabric'
): Promise<ResolvedModResult | null> {
  const safeSlug = encodeURIComponent(slug.trim());
  const exactMcVersion = mcVersion.trim();
  if (!safeSlug || !exactMcVersion) return null;

  const targetLoader = !loader || loader === 'vanilla' ? 'fabric' : loader.toLowerCase();
  const supportedLoaders = ['fabric', 'forge', 'neoforge', 'quilt', 'iris', 'optifine'];
  const url = new URL(`${MODRINTH_API_BASE}/project/${safeSlug}/version`);
  if (supportedLoaders.includes(targetLoader)) {
    url.searchParams.set('loaders', JSON.stringify([targetLoader]));
  }
  url.searchParams.set('game_versions', JSON.stringify([exactMcVersion]));

  const res = await fetch(url.toString(), {
    headers: {
      Accept: 'application/json',
    },
  });
  const rawVersions = await safeReadJson<Array<Record<string, unknown>>>(
    res,
    MODRINTH_CONNECT_ERROR
  );

  const rankType = (t: string) => (t === 'release' ? 0 : t === 'beta' ? 1 : 2);
  const mapped: CatalogVersion[] = rawVersions
    .map((v): CatalogVersion | null => {
      const files = Array.isArray(v.files)
        ? (v.files as Array<Record<string, unknown>>)
        : [];
      const primaryFile = files.find((f) => Boolean(f.primary)) || files[0];
      if (!primaryFile || typeof primaryFile.url !== 'string') return null;
      const hashes = (primaryFile.hashes || {}) as Record<string, unknown>;
      const gameVersions = Array.isArray(v.game_versions)
        ? v.game_versions.map(String)
        : [];
      const loaders = Array.isArray(v.loaders)
        ? v.loaders.map((l) => String(l).toLowerCase())
        : [];
      if (
        supportedLoaders.includes(targetLoader) &&
        !loaders.includes(targetLoader)
      ) {
        return null;
      }

      const rawVersionType = String(v.version_type || 'release').toLowerCase();
      const versionType: 'release' | 'beta' | 'alpha' =
        rawVersionType === 'alpha' || rawVersionType === 'beta'
          ? rawVersionType
          : 'release';

      return {
        id: String(v.id || ''),
        name: String(v.name || v.version_number || ''),
        versionNumber: String(v.version_number || ''),
        versionType,
        gameVersions,
        loaders,
        publishedAt: String(v.date_published || ''),
        downloads: Number(v.downloads || 0),
        fileName: sanitizeFileName(String(primaryFile.filename || `${slug}.jar`)),
        downloadUrl: String(primaryFile.url),
        fileSize: Number(primaryFile.size || 0),
        sha1: typeof hashes.sha1 === 'string' ? hashes.sha1 : undefined,
        sha512: typeof hashes.sha512 === 'string' ? hashes.sha512 : undefined,
        dependenciesCount: Array.isArray(v.dependencies) ? v.dependencies.length : 0,
      };
    })
    .filter((item): item is CatalogVersion => item !== null);

  if (mapped.length === 0) return null;

  // Strictly match exact Minecraft version only (never install mismatched builds like 1.21.6 on 1.21.11)
  const exactMatches = mapped
    .filter((v) => v.gameVersions.includes(exactMcVersion))
    .sort((a, b) => {
      const typeDiff = rankType(a.versionType) - rankType(b.versionType);
      if (typeDiff !== 0) return typeDiff;
      return (b.publishedAt || '').localeCompare(a.publishedAt || '');
    });

  if (exactMatches.length > 0) {
    return {
      version: exactMatches[0],
      matchedMcVersion: exactMcVersion,
      usedFallbackVersion: false,
    };
  }

  return null;
}

export async function fetchProjectVersions(
  source: ModSource,
  projectId: string,
  version?: string,
  loader?: string
): Promise<CatalogVersion[]> {
  if (source === 'modrinth') {
    const safeId = encodeURIComponent(projectId.trim());
    if (!safeId) throw new Error('Thiếu mã dự án Modrinth.');

    const url = new URL(`${MODRINTH_API_BASE}/project/${safeId}/version`);
    if (version) url.searchParams.set('game_versions', JSON.stringify([version]));
    const supportedLoaders = ['fabric', 'forge', 'neoforge', 'quilt', 'iris', 'optifine'];
    if (loader && supportedLoaders.includes(loader.toLowerCase())) {
      url.searchParams.set('loaders', JSON.stringify([loader.toLowerCase()]));
    }

    try {
      const res = await fetch(url.toString(), {
        headers: {
          Accept: 'application/json',
        },
      });
      const rawVersions = await safeReadJson<Array<Record<string, unknown>>>(
        res,
        MODRINTH_CONNECT_ERROR
      );
      const rankType = (t: string) => (t === 'release' ? 0 : t === 'beta' ? 1 : 2);

      return rawVersions
        .map((v): CatalogVersion | null => {
          const files = Array.isArray(v.files)
            ? (v.files as Array<Record<string, unknown>>)
            : [];
          const primaryFile = files.find((f) => Boolean(f.primary)) || files[0];
          if (!primaryFile || typeof primaryFile.url !== 'string') return null;
          const hashes = (primaryFile.hashes || {}) as Record<string, unknown>;
          const gameVersions = Array.isArray(v.game_versions)
            ? v.game_versions.map(String)
            : [];
          const loaders = Array.isArray(v.loaders)
            ? v.loaders.map((l) => String(l).toLowerCase())
            : [];

          const rawVersionType = String(v.version_type || 'release').toLowerCase();
          const versionType: 'release' | 'beta' | 'alpha' =
            rawVersionType === 'alpha' || rawVersionType === 'beta'
              ? rawVersionType
              : 'release';

          return {
            id: String(v.id || ''),
            name: String(v.name || v.version_number || ''),
            versionNumber: String(v.version_number || ''),
            versionType,
            gameVersions,
            loaders,
            publishedAt: String(v.date_published || ''),
            downloads: Number(v.downloads || 0),
            fileName: sanitizeFileName(String(primaryFile.filename || 'mod.jar')),
            downloadUrl: String(primaryFile.url),
            fileSize: Number(primaryFile.size || 0),
            sha1: typeof hashes.sha1 === 'string' ? hashes.sha1 : undefined,
            sha512: typeof hashes.sha512 === 'string' ? hashes.sha512 : undefined,
            dependenciesCount: Array.isArray(v.dependencies) ? v.dependencies.length : 0,
          };
        })
        .filter((item): item is CatalogVersion => item !== null)
        .sort((a, b) => {
          const typeDiff = rankType(a.versionType) - rankType(b.versionType);
          if (typeDiff !== 0) return typeDiff;
          return (b.publishedAt || '').localeCompare(a.publishedAt || '');
        });
    } catch {
      throw new Error(MODRINTH_CONNECT_ERROR);
    }
  }

  try {
    const url = new URL(
      `/api/curseforge/mod/${encodeURIComponent(projectId)}/files`,
      window.location.origin
    );
    if (version) url.searchParams.set('version', version);
    if (loader && loader !== 'vanilla') url.searchParams.set('loader', loader);

    const res = await fetch(url.toString());
    const data = await safeReadJson<{ versions?: CatalogVersion[]; error?: string }>(
      res,
      'Không thể tải các phiên bản của mod.'
    );
    return data.versions || [];
  } catch {
    throw new Error('Không thể tải các phiên bản của mod.');
  }
}

export function buildModDownloadUrl(downloadUrl: string, fileName: string): string {
  const params = new URLSearchParams({
    url: downloadUrl,
    filename: fileName,
  });
  return `/api/download-mod?${params.toString()}`;
}

function stripMcColorCodes(text: string): string {
  return text.replace(/§[0-9a-fk-or]/gi, '').replace(/\s+/g, ' ').trim();
}

export async function pingMinecraftServer(address: string): Promise<ServerPingResult> {
  const cleanAddress = address.trim().toLowerCase();
  if (!cleanAddress) {
    throw new Error('Thiếu địa chỉ máy chủ.');
  }
  const startedAt = performance.now();
  const res = await fetch(
    `https://api.mcsrvstat.us/3/${encodeURIComponent(cleanAddress)}`,
    {
      headers: {
        Accept: 'application/json',
      },
    }
  );
  const elapsedMs = Math.max(12, Math.round(performance.now() - startedAt));
  const data = await safeReadJson<{
    online?: boolean;
    players?: { online?: number; max?: number };
    version?: string;
    software?: string;
    motd?: { clean?: string[]; raw?: string[] };
    icon?: string;
  }>(res, 'Không thể kiểm tra trạng thái máy chủ lúc này.');

  const motdLines = data.motd?.clean || data.motd?.raw || [];
  const motdText = motdLines.length > 0 ? stripMcColorCodes(motdLines.join(' ')) : undefined;

  return {
    online: Boolean(data.online),
    address: cleanAddress,
    playersOnline: Number(data.players?.online ?? 0),
    playersMax: Number(data.players?.max ?? 0),
    version: typeof data.version === 'string' ? stripMcColorCodes(data.version) : undefined,
    software: typeof data.software === 'string' ? data.software : undefined,
    motd: motdText,
    icon:
      typeof data.icon === 'string' && data.icon.startsWith('data:image/')
        ? data.icon
        : undefined,
    pingMs: data.online ? elapsedMs : undefined,
  };
}

export function buildWebLauncherUrl(os: 'windows' | 'unix'): string {
  return `/api/download-web-launcher?os=${os}`;
}

export async function exportClientZip(
  instance: MinecraftInstance,
  settings: JavaSettings,
  fpsConfig: FpsConfig,
  activeAccount: PlayerAccount,
  accounts: PlayerAccount[],
  bundleJars: boolean,
  servers: SavedServer[] = []
): Promise<{ blob: Blob; filename: string }> {
  const jvmArgs = getResolvedJvmArgs(settings, fpsConfig, activeAccount.type);
  const res = await fetch('/api/export-client', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: instance.name,
      description: instance.description,
      mcVersion: instance.mcVersion,
      loader: instance.loader,
      loaderVersion: instance.loaderVersion,
      ramMb: instance.ramMb || settings.ramMb,
      minRamMb: Math.min(settings.minRamMb, instance.ramMb || settings.ramMb),
      javaPath: settings.javaPath,
      javaTarget: settings.javaTarget,
      username: activeAccount.username || settings.username,
      accountType: activeAccount.type,
      accountUuid: activeAccount.uuid,
      accounts: accounts.map((a) => ({
        username: a.username,
        uuid: a.uuid,
        type: a.type,
      })),
      servers,
      resolutionWidth: settings.resolutionWidth,
      resolutionHeight: settings.resolutionHeight,
      fullscreen: settings.fullscreen,
      jvmArgs,
      fpsConfig,
      mods: instance.mods,
      bundleJars,
    }),
  });
  if (!res.ok) {
    let msg = 'Không thể xuất gói Opsidian Client.';
    try {
      const errData = (await res.json()) as { error?: string };
      if (errData.error) msg = errData.error;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }
  const blob = await res.blob();
  const disposition = res.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="([^"]+)"/);
  const filename = match ? match[1] : `OpsidianClient-${instance.mcVersion}.zip`;
  return { blob, filename };
}
