import type {
  CatalogItem,
  CatalogVersion,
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
}

export async function fetchMojangVersions(
  includeSnapshots = false
): Promise<MojangVersionItem[]> {
  const res = await fetch(
    `/api/mojang/versions${includeSnapshots ? '?includeSnapshots=1' : ''}`
  );
  if (!res.ok) throw new Error('Không thể tải danh sách phiên bản Minecraft.');
  const data = (await res.json()) as { versions?: MojangVersionItem[] };
  return data.versions || [];
}

export async function checkClientUpdate(
  currentVersion: string,
  repo?: string
): Promise<ClientUpdateInfo> {
  const url = new URL('/api/client/update', window.location.origin);
  url.searchParams.set('current', currentVersion);
  if (repo && repo.trim()) {
    url.searchParams.set('repo', repo.trim());
  }
  const res = await fetch(url.toString());
  const data = (await res.json()) as ClientUpdateInfo & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Không thể kiểm tra bản cập nhật client.');
  }
  return data;
}

export async function fetchCurseForgeStatus(): Promise<CurseForgeStatus> {
  const res = await fetch('/api/curseforge/status');
  if (!res.ok) {
    return {
      configured: false,
      message: 'Không thể kiểm tra trạng thái CurseForge API.',
    };
  }
  return (await res.json()) as CurseForgeStatus;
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
  const data = (await res.json()) as {
    verified?: boolean;
    username?: string;
    uuid?: string;
    skinUrl?: string;
    error?: string;
  };
  if (!res.ok || !data.verified) {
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
  const endpoint =
    params.source === 'curseforge' ? '/api/curseforge/search' : '/api/modrinth/search';
  const url = new URL(endpoint, window.location.origin);
  if (params.query.trim()) url.searchParams.set('query', params.query.trim());
  if (params.version) url.searchParams.set('version', params.version);
  if (params.loader) url.searchParams.set('loader', params.loader);
  if (params.projectType) url.searchParams.set('projectType', params.projectType);
  if (params.category) url.searchParams.set('category', params.category);
  url.searchParams.set('index', params.sort);
  url.searchParams.set('limit', String(params.limit ?? 20));
  url.searchParams.set('offset', String(params.offset ?? 0));

  const res = await fetch(url.toString());
  const data = (await res.json()) as SearchResponse;
  if (!res.ok && !data.items) {
    throw new Error(data.error || 'Không thể tải danh sách mod.');
  }
  return data;
}

export async function fetchProjectVersions(
  source: ModSource,
  projectId: string,
  version?: string,
  loader?: string
): Promise<CatalogVersion[]> {
  const endpoint =
    source === 'curseforge'
      ? `/api/curseforge/mod/${encodeURIComponent(projectId)}/files`
      : `/api/modrinth/project/${encodeURIComponent(projectId)}/versions`;
  const url = new URL(endpoint, window.location.origin);
  if (version) url.searchParams.set('version', version);
  if (loader && loader !== 'vanilla') url.searchParams.set('loader', loader);

  const res = await fetch(url.toString());
  const data = (await res.json()) as { versions?: CatalogVersion[]; error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Không thể tải các phiên bản của mod.');
  }
  return data.versions || [];
}

export function buildModDownloadUrl(downloadUrl: string, fileName: string): string {
  const params = new URLSearchParams({
    url: downloadUrl,
    filename: fileName,
  });
  return `/api/download-mod?${params.toString()}`;
}

export async function pingMinecraftServer(address: string): Promise<ServerPingResult> {
  const res = await fetch(`/api/server-status/${encodeURIComponent(address.trim())}`);
  const data = (await res.json()) as ServerPingResult & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Không thể kiểm tra máy chủ.');
  }
  return data;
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
