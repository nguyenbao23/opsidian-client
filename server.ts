import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import JSZip from 'jszip';
import {
  buildDownloadModsPs1,
  buildDownloadModsSh,
  buildJavaLauncherSource,
  buildMinecraftOptionsTxt,
  buildModrinthIndexJson,
  buildModsManifestTsv,
  buildReadmeVi,
  buildRunBat,
  buildRunSh,
  buildStandaloneWebBootstrapBat,
  buildStandaloneWebBootstrapSh,
  sanitizeFileName,
  type ExportInstancePayload,
} from './server/javaTemplate.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODRINTH_API = 'https://api.modrinth.com/v2';
const CURSEFORGE_API = 'https://api.curseforge.com/v1';
const MOJANG_MANIFEST_URL = 'https://launchermeta.mojang.com/mc/game/version_manifest_v2.json';
const ELYBY_AUTH_URL = 'https://authserver.ely.by/auth/authenticate';
const ELYBY_SKIN_HOST = 'https://skinsystem.ely.by/skins';
const USER_AGENT = 'OpsidianClient/2.0.0 (https://opsidian.local)';

const ALLOWED_DOWNLOAD_HOSTS = new Set([
  'cdn.modrinth.com',
  'edge.forgecdn.net',
  'mediafilez.forgecdn.net',
  'media.forgecdn.net',
]);

const CURSEFORGE_CLASS_IDS: Record<string, number> = {
  mod: 6,
  resourcepack: 12,
  modpack: 4471,
  shader: 6552,
};

const CURSEFORGE_LOADER_IDS: Record<string, number> = {
  forge: 1,
  fabric: 4,
  quilt: 5,
  neoforge: 6,
};

function isAllowedDownloadUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    return ALLOWED_DOWNLOAD_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

async function fetchAllowlistedStream(
  rawUrl: string,
  maxBytes: number,
  timeoutMs = 15000,
  hops = 0
): Promise<{ response: globalThis.Response; finalUrl: string }> {
  if (hops > 4) {
    throw new Error('Quá nhiều chuyển hướng tải xuống.');
  }
  if (!isAllowedDownloadUrl(rawUrl)) {
    throw new Error('Địa chỉ tải xuống không nằm trong danh sách CDN được phép.');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(rawUrl, {
      redirect: 'manual',
      headers: { 'User-Agent': USER_AGENT },
      signal: controller.signal,
    });
    if (
      response.status === 301 ||
      response.status === 302 ||
      response.status === 303 ||
      response.status === 307 ||
      response.status === 308
    ) {
      const location = response.headers.get('location');
      if (!location) {
        throw new Error('Phản hồi chuyển hướng thiếu Location header.');
      }
      const nextUrl = new URL(location, rawUrl).toString();
      clearTimeout(timer);
      return await fetchAllowlistedStream(nextUrl, maxBytes, timeoutMs, hops + 1);
    }
    const contentLength = Number(response.headers.get('content-length') || '0');
    if (contentLength > maxBytes) {
      throw new Error('Kích thước tệp vượt quá giới hạn cho phép.');
    }
    return { response, finalUrl: rawUrl };
  } finally {
    clearTimeout(timer);
  }
}

function getQueryString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function getQueryInt(value: unknown, fallback: number, min: number, max: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(n)));
}

let mojangCache: {
  fetchedAt: number;
  versions: Array<{ id: string; type: string; releaseTime: string }>;
} | null = null;

function mapModrinthHit(hit: Record<string, unknown>) {
  const projectType = String(hit.project_type || 'mod');
  const slug = String(hit.slug || hit.project_id || '');
  const pathSegment =
    projectType === 'shader'
      ? 'shader'
      : projectType === 'resourcepack'
        ? 'resourcepack'
        : projectType === 'modpack'
          ? 'modpack'
          : 'mod';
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
    iconUrl: typeof hit.icon_url === 'string' && hit.icon_url.startsWith('https://') ? hit.icon_url : undefined,
    categories: Array.isArray(hit.categories) ? hit.categories.map(String) : [],
    gameVersions: Array.isArray(hit.versions) ? hit.versions.map(String) : [],
    loaders: Array.isArray(hit.categories)
      ? hit.categories
          .map(String)
          .filter((c) => ['fabric', 'forge', 'neoforge', 'quilt', 'iris', 'optifine'].includes(c))
      : [],
    updatedAt: String(hit.date_modified || hit.date_created || ''),
    websiteUrl: `https://modrinth.com/${pathSegment}/${encodeURIComponent(slug)}`,
    license: typeof hit.license === 'string' ? hit.license : undefined,
  };
}

function mapCurseForgeMod(mod: Record<string, unknown>, projectType: string) {
  const authors = Array.isArray(mod.authors) ? mod.authors : [];
  const primaryAuthor = authors[0] as Record<string, unknown> | undefined;
  const logo = mod.logo as Record<string, unknown> | undefined;
  const links = mod.links as Record<string, unknown> | undefined;
  const categories = Array.isArray(mod.categories) ? mod.categories : [];
  const latestIndexes = Array.isArray(mod.latestFilesIndexes) ? mod.latestFilesIndexes : [];
  const gameVersions = Array.from(
    new Set(
      latestIndexes
        .map((i) => String((i as Record<string, unknown>).gameVersion || ''))
        .filter(Boolean)
    )
  );
  const loaderNameMap: Record<number, string> = {
    1: 'forge',
    4: 'fabric',
    5: 'quilt',
    6: 'neoforge',
  };
  const loaders = Array.from(
    new Set(
      latestIndexes
        .map((i) => loaderNameMap[Number((i as Record<string, unknown>).modLoader)])
        .filter(Boolean)
    )
  );

  const logoUrl =
    logo && typeof logo.thumbnailUrl === 'string' && logo.thumbnailUrl.startsWith('https://')
      ? logo.thumbnailUrl
      : logo && typeof logo.url === 'string' && logo.url.startsWith('https://')
        ? logo.url
        : undefined;

  const websiteUrl =
    links && typeof links.websiteUrl === 'string' && links.websiteUrl.startsWith('https://')
      ? links.websiteUrl
      : `https://www.curseforge.com/minecraft/mc-mods/${encodeURIComponent(String(mod.slug || ''))}`;

  return {
    id: String(mod.id || ''),
    slug: String(mod.slug || mod.id || ''),
    title: String(mod.name || 'Không tên'),
    description: String(mod.summary || ''),
    author: primaryAuthor ? String(primaryAuthor.name || 'Không rõ') : 'Không rõ',
    source: 'curseforge',
    projectType,
    downloads: Number(mod.downloadCount || 0),
    follows: Number(mod.thumbsUpCount || 0),
    iconUrl: logoUrl,
    categories: categories.map((c) => String((c as Record<string, unknown>).name || '')).filter(Boolean),
    gameVersions,
    loaders,
    updatedAt: String(mod.dateModified || mod.dateReleased || ''),
    websiteUrl,
  };
}

function createApp() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Live Mojang official versions (ALL releases + optional snapshots)
  app.get('/api/mojang/versions', async (req: Request, res: Response) => {
    try {
      const includeSnapshots = getQueryString(req.query.includeSnapshots) === '1';
      const now = Date.now();
      if (!mojangCache || now - mojangCache.fetchedAt >= 30 * 60 * 1000) {
        const response = await fetch(MOJANG_MANIFEST_URL, {
          headers: { 'User-Agent': USER_AGENT },
        });
        if (!response.ok) {
          throw new Error(`Mojang API returned ${response.status}`);
        }
        const data = (await response.json()) as {
          versions?: Array<{ id: string; type: string; releaseTime: string }>;
        };
        mojangCache = {
          fetchedAt: now,
          versions: (data.versions || []).map((v) => ({
            id: String(v.id),
            type: String(v.type),
            releaseTime: String(v.releaseTime),
          })),
        };
      }
      const filtered = mojangCache.versions.filter((v) =>
        includeSnapshots ? v.type === 'release' || v.type === 'snapshot' : v.type === 'release'
      );
      return res.json({ versions: filtered });
    } catch (error) {
      return res.status(502).json({
        error: 'Không thể tải danh sách phiên bản từ Mojang.',
        details: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  // In-client update checker fixed to https://github.com/nguyenbao23/opsidian-client
  app.get('/api/client/update', async (req: Request, res: Response) => {
    const currentRaw = getQueryString(req.query.current).replace(/^v/i, '').trim() || '1.0.0';
    const repo = 'nguyenbao23/opsidian-client';

    const compareSemver = (a: string, b: string): number => {
      const pa = a.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
      const pb = b.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
      for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
        const diff = (pa[i] || 0) - (pb[i] || 0);
        if (diff !== 0) return diff;
      }
      return 0;
    };

    try {
      const apiUrl = `https://api.github.com/repos/${repo}/releases/latest`;
      const response = await fetch(apiUrl, {
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'application/vnd.github+json',
        },
      });
      if (response.status === 404) {
        return res.status(404).json({
          error: `Chưa tìm thấy bản phát hành nào trên GitHub (${repo}).`,
        });
      }
      if (!response.ok) {
        throw new Error(`GitHub API trả về mã ${response.status}`);
      }
      const data = (await response.json()) as {
        tag_name?: string;
        name?: string;
        body?: string;
        published_at?: string;
        html_url?: string;
        assets?: Array<{ name?: string; browser_download_url?: string }>;
      };
      const tag = String(data.tag_name || '').trim() || `v${currentRaw}`;
      const latestVersion = tag.replace(/^v/i, '');
      const assets = Array.isArray(data.assets) ? data.assets : [];
      const exeAsset =
        assets.find((a) => typeof a.name === 'string' && /setup.*\.exe$/i.test(a.name)) ||
        assets.find((a) => typeof a.name === 'string' && /\.exe$/i.test(a.name)) ||
        assets[0];

      return res.json({
        currentVersion: currentRaw,
        latestVersion,
        hasUpdate: compareSemver(latestVersion, currentRaw) > 0,
        releaseName: String(data.name || tag),
        notes: String(data.body || '').slice(0, 2000),
        publishedAt: data.published_at ? String(data.published_at) : undefined,
        releaseUrl: String(data.html_url || `https://github.com/${repo}/releases`),
        downloadUrl: exeAsset?.browser_download_url ? String(exeAsset.browser_download_url) : undefined,
        downloadFileName: exeAsset?.name ? String(exeAsset.name) : undefined,
        repo,
      });
    } catch (error) {
      return res.status(502).json({
        error: 'Không thể kết nối GitHub Releases lúc này.',
        details: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  // Ely.by real authentication proxy (password is forwarded over HTTPS and NEVER stored or logged)
  app.post('/api/auth/elyby/authenticate', async (req: Request, res: Response) => {
    try {
      const body = req.body as { username?: string; password?: string; clientToken?: string };
      const username = String(body?.username || '').trim();
      const password = String(body?.password || '');
      if (!username || !password) {
        return res.status(400).json({ error: 'Vui lòng nhập email/tên đăng nhập và mật khẩu Ely.by.' });
      }
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      try {
        const authRes = await fetch(ELYBY_AUTH_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': USER_AGENT,
          },
          body: JSON.stringify({
            username,
            password,
            clientToken: typeof body.clientToken === 'string' && body.clientToken ? body.clientToken : 'opsidian-client',
            requestUser: true,
          }),
          signal: controller.signal,
        });
        const data = (await authRes.json().catch(() => ({}))) as {
          error?: string;
          errorMessage?: string;
          selectedProfile?: { id?: string; name?: string };
        };
        if (!authRes.ok) {
          return res.status(authRes.status === 401 || authRes.status === 403 ? 401 : 400).json({
            error: data.errorMessage || 'Đăng nhập Ely.by không thành công. Kiểm tra tài khoản hoặc mật khẩu.',
          });
        }
        const profileName = String(data.selectedProfile?.name || username);
        const profileId = String(data.selectedProfile?.id || '');
        const formattedUuid =
          profileId.length === 32
            ? `${profileId.slice(0, 8)}-${profileId.slice(8, 12)}-${profileId.slice(12, 16)}-${profileId.slice(16, 20)}-${profileId.slice(20)}`
            : profileId;

        return res.json({
          verified: true,
          username: profileName,
          uuid: formattedUuid,
          skinUrl: `${ELYBY_SKIN_HOST}/${encodeURIComponent(profileName)}.png`,
        });
      } finally {
        clearTimeout(timer);
      }
    } catch {
      return res.status(502).json({
        error: 'Không thể kết nối tới máy chủ xác thực Ely.by.',
      });
    }
  });

  // Ely.by skin existence check (no password needed)
  app.get('/api/auth/elyby/skin/:username', async (req: Request, res: Response) => {
    const username = String(req.params.username || '').trim();
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
      return res.status(400).json({ error: 'Tên tài khoản Ely.by không hợp lệ.' });
    }
    const url = `${ELYBY_SKIN_HOST}/${encodeURIComponent(username)}.png`;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const skinRes = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: controller.signal });
        if (!skinRes.ok) {
          return res.status(404).json({ exists: false, message: 'Không tìm thấy skin Ely.by công khai cho tên này.' });
        }
        const buf = Buffer.from(await skinRes.arrayBuffer());
        res.setHeader('Content-Type', 'image/png');
        res.setHeader('Cache-Control', 'public, max-age=300');
        return res.send(buf);
      } finally {
        clearTimeout(timer);
      }
    } catch {
      return res.status(502).json({ exists: false });
    }
  });

  // Modrinth search proxy
  app.get('/api/modrinth/search', async (req: Request, res: Response) => {
    try {
      const query = getQueryString(req.query.query);
      const version = getQueryString(req.query.version);
      const loader = getQueryString(req.query.loader);
      const projectType = getQueryString(req.query.projectType) || 'mod';
      const category = getQueryString(req.query.category);
      const sort = getQueryString(req.query.index) || 'downloads';
      const limit = getQueryInt(req.query.limit, 24, 1, 50);
      const offset = getQueryInt(req.query.offset, 0, 0, 500);

      const allowedTypes = new Set(['mod', 'shader', 'resourcepack', 'modpack']);
      const safeType = allowedTypes.has(projectType) ? projectType : 'mod';
      const allowedSort = new Set(['relevance', 'downloads', 'follows', 'newest', 'updated']);
      const safeSort = allowedSort.has(sort) ? sort : 'downloads';

      const facets: string[][] = [[`project_type:${safeType}`]];
      if (version) facets.push([`versions:${version}`]);
      if (safeType === 'mod' && loader && loader !== 'vanilla') {
        facets.push([`categories:${loader}`]);
      }
      if (safeType === 'shader' && loader && ['iris', 'optifine'].includes(loader)) {
        facets.push([`categories:${loader}`]);
      }
      if (category) facets.push([`categories:${category}`]);

      const url = new URL(`${MODRINTH_API}/search`);
      if (query) url.searchParams.set('query', query);
      url.searchParams.set('facets', JSON.stringify(facets));
      url.searchParams.set('index', safeSort);
      url.searchParams.set('limit', String(limit));
      url.searchParams.set('offset', String(offset));

      const response = await fetch(url.toString(), {
        headers: { 'User-Agent': USER_AGENT },
      });
      if (!response.ok) {
        return res.status(response.status).json({
          error: `Modrinth API phản hồi lỗi (${response.status}).`,
        });
      }
      const data = (await response.json()) as {
        hits?: Array<Record<string, unknown>>;
        total_hits?: number;
        offset?: number;
        limit?: number;
      };
      return res.json({
        items: (data.hits || []).map(mapModrinthHit),
        totalHits: Number(data.total_hits || 0),
        offset: Number(data.offset || 0),
        limit: Number(data.limit || limit),
      });
    } catch (error) {
      return res.status(502).json({
        error: 'Không thể kết nối tới Modrinth API.',
        details: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  // Modrinth project versions
  app.get('/api/modrinth/project/:id/versions', async (req: Request, res: Response) => {
    try {
      const id = encodeURIComponent(String(req.params.id || '').trim());
      if (!id) return res.status(400).json({ error: 'Thiếu mã dự án Modrinth.' });
      const version = getQueryString(req.query.version);
      const loader = getQueryString(req.query.loader);

      const url = new URL(`${MODRINTH_API}/project/${id}/version`);
      if (version) url.searchParams.set('game_versions', JSON.stringify([version]));
      if (loader && ['fabric', 'forge', 'neoforge', 'quilt', 'iris', 'optifine'].includes(loader)) {
        url.searchParams.set('loaders', JSON.stringify([loader]));
      }

      const response = await fetch(url.toString(), {
        headers: { 'User-Agent': USER_AGENT },
      });
      if (!response.ok) {
        return res.status(response.status).json({
          error: `Không tải được danh sách phiên bản Modrinth (${response.status}).`,
        });
      }
      const rawVersions = (await response.json()) as Array<Record<string, unknown>>;
      const rankType = (t: string) => (t === 'release' ? 0 : t === 'beta' ? 1 : 2);
      const versions = rawVersions
        .map((v) => {
          const files = Array.isArray(v.files) ? (v.files as Array<Record<string, unknown>>) : [];
          const primaryFile = files.find((f) => Boolean(f.primary)) || files[0];
          if (!primaryFile || typeof primaryFile.url !== 'string') return null;
          const hashes = (primaryFile.hashes || {}) as Record<string, unknown>;
          const gameVersions = Array.isArray(v.game_versions) ? v.game_versions.map(String) : [];
          const loaders = Array.isArray(v.loaders) ? v.loaders.map((l) => String(l).toLowerCase()) : [];
          if (version && gameVersions.length > 0 && !gameVersions.includes(version)) return null;
          if (
            loader &&
            ['fabric', 'forge', 'neoforge', 'quilt', 'iris', 'optifine'].includes(loader) &&
            loaders.length > 0 &&
            !loaders.includes(loader.toLowerCase())
          ) {
            return null;
          }
          return {
            id: String(v.id || ''),
            name: String(v.name || v.version_number || ''),
            versionNumber: String(v.version_number || ''),
            versionType: String(v.version_type || 'release'),
            gameVersions,
            loaders,
            publishedAt: String(v.date_published || ''),
            downloads: Number(v.downloads || 0),
            fileName: sanitizeFileName(String(primaryFile.filename || 'mod.jar')),
            downloadUrl: String(primaryFile.url),
            fileSize: Number(primaryFile.size || 0),
            sha1: typeof hashes.sha1 === 'string' ? hashes.sha1 : undefined,
            sha512: typeof hashes.sha512 === 'string' ? hashes.sha512 : undefined,
            changelog: typeof v.changelog === 'string' ? v.changelog.slice(0, 1200) : '',
            dependenciesCount: Array.isArray(v.dependencies) ? v.dependencies.length : 0,
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null)
        .sort((a, b) => {
          const r = rankType(a.versionType) - rankType(b.versionType);
          if (r !== 0) return r;
          return b.publishedAt.localeCompare(a.publishedAt);
        })
        .slice(0, 30);

      return res.json({ versions });
    } catch (error) {
      return res.status(502).json({
        error: 'Lỗi khi truy vấn phiên bản từ Modrinth.',
        details: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  // CurseForge status (never leaks key)
  app.get('/api/curseforge/status', (_req: Request, res: Response) => {
    const configured = Boolean(process.env.CURSEFORGE_API_KEY && process.env.CURSEFORGE_API_KEY.trim().length > 0);
    return res.json({
      configured,
      message: configured
        ? 'Đã kết nối CurseForge Core API trên máy chủ.'
        : 'Chưa cấu hình CURSEFORGE_API_KEY trên máy chủ. Thêm khóa tại Settings → Secrets để tìm kiếm và tải trực tiếp từ CurseForge.',
    });
  });

  // CurseForge search proxy
  app.get('/api/curseforge/search', async (req: Request, res: Response) => {
    const apiKey = process.env.CURSEFORGE_API_KEY?.trim();
    if (!apiKey) {
      return res.json({
        configured: false,
        items: [],
        totalHits: 0,
        message: 'Cần cấu hình CURSEFORGE_API_KEY trong Settings → Secrets để bật tìm kiếm trực tiếp từ CurseForge.',
      });
    }

    try {
      const query = getQueryString(req.query.query);
      const version = getQueryString(req.query.version);
      const loader = getQueryString(req.query.loader);
      const projectType = getQueryString(req.query.projectType) || 'mod';
      const sort = getQueryString(req.query.index) || 'downloads';
      const limit = getQueryInt(req.query.limit, 24, 1, 50);
      const offset = getQueryInt(req.query.offset, 0, 0, 500);

      const classId = CURSEFORGE_CLASS_IDS[projectType] || 6;
      const sortFieldMap: Record<string, number> = {
        relevance: 1,
        downloads: 6,
        follows: 2,
        updated: 3,
        newest: 11,
      };

      const url = new URL(`${CURSEFORGE_API}/mods/search`);
      url.searchParams.set('gameId', '432');
      url.searchParams.set('classId', String(classId));
      url.searchParams.set('pageSize', String(limit));
      url.searchParams.set('index', String(offset));
      url.searchParams.set('sortField', String(sortFieldMap[sort] || 6));
      url.searchParams.set('sortOrder', 'desc');
      if (query) url.searchParams.set('searchFilter', query);
      if (version) url.searchParams.set('gameVersion', version);
      if (projectType === 'mod' && loader && CURSEFORGE_LOADER_IDS[loader]) {
        url.searchParams.set('modLoaderType', String(CURSEFORGE_LOADER_IDS[loader]));
      }

      const response = await fetch(url.toString(), {
        headers: {
          Accept: 'application/json',
          'x-api-key': apiKey,
          'User-Agent': USER_AGENT,
        },
      });
      if (!response.ok) {
        return res.status(response.status).json({
          configured: true,
          items: [],
          totalHits: 0,
          error: `CurseForge API phản hồi lỗi (${response.status}). Kiểm tra lại CURSEFORGE_API_KEY.`,
        });
      }
      const data = (await response.json()) as {
        data?: Array<Record<string, unknown>>;
        pagination?: { totalCount?: number };
      };
      return res.json({
        configured: true,
        items: (data.data || []).map((item) => mapCurseForgeMod(item, projectType)),
        totalHits: Number(data.pagination?.totalCount || 0),
        offset,
        limit,
      });
    } catch (error) {
      return res.status(502).json({
        configured: true,
        items: [],
        totalHits: 0,
        error: 'Không thể kết nối tới CurseForge API.',
        details: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  // CurseForge mod files
  app.get('/api/curseforge/mod/:id/files', async (req: Request, res: Response) => {
    const apiKey = process.env.CURSEFORGE_API_KEY?.trim();
    if (!apiKey) {
      return res.status(503).json({
        configured: false,
        error: 'Chưa cấu hình CURSEFORGE_API_KEY trên máy chủ.',
      });
    }
    const modId = String(req.params.id || '').trim();
    if (!/^\d+$/.test(modId)) {
      return res.status(400).json({ error: 'Mã mod CurseForge không hợp lệ.' });
    }
    try {
      const version = getQueryString(req.query.version);
      const loader = getQueryString(req.query.loader);

      const url = new URL(`${CURSEFORGE_API}/mods/${modId}/files`);
      url.searchParams.set('pageSize', '25');
      if (version) url.searchParams.set('gameVersion', version);
      if (loader && CURSEFORGE_LOADER_IDS[loader]) {
        url.searchParams.set('modLoaderType', String(CURSEFORGE_LOADER_IDS[loader]));
      }

      const response = await fetch(url.toString(), {
        headers: {
          Accept: 'application/json',
          'x-api-key': apiKey,
          'User-Agent': USER_AGENT,
        },
      });
      if (!response.ok) {
        return res.status(response.status).json({
          error: `Không tải được tệp từ CurseForge (${response.status}).`,
        });
      }
      const data = (await response.json()) as { data?: Array<Record<string, unknown>> };
      const versions = (data.data || []).map((f) => {
        const hashes = Array.isArray(f.hashes) ? (f.hashes as Array<{ algo?: number; value?: string }>) : [];
        const sha1Obj = hashes.find((h) => h.algo === 1);
        const releaseType = Number(f.releaseType || 1);
        const gameVersions = Array.isArray(f.gameVersions) ? f.gameVersions.map(String) : [];
        const loaders = gameVersions
          .map((g) => g.toLowerCase())
          .filter((g) => ['fabric', 'forge', 'neoforge', 'quilt'].includes(g));
        return {
          id: String(f.id || ''),
          name: String(f.displayName || f.fileName || ''),
          versionNumber: String(f.displayName || f.fileName || ''),
          versionType: releaseType === 2 ? 'beta' : releaseType === 3 ? 'alpha' : 'release',
          gameVersions: gameVersions.filter((g) => /^\d+\.\d+/.test(g)),
          loaders,
          publishedAt: String(f.fileDate || ''),
          downloads: Number(f.downloadCount || 0),
          fileName: sanitizeFileName(String(f.fileName || 'mod.jar')),
          downloadUrl: typeof f.downloadUrl === 'string' ? f.downloadUrl : '',
          fileSize: Number(f.fileLength || 0),
          sha1: sha1Obj?.value,
          dependenciesCount: Array.isArray(f.dependencies) ? f.dependencies.length : 0,
        };
      });
      return res.json({ versions });
    } catch (error) {
      return res.status(502).json({
        error: 'Lỗi khi tải danh sách tệp từ CurseForge.',
        details: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  // Safe allowlisted mod file download proxy
  app.get('/api/download-mod', async (req: Request, res: Response) => {
    const rawUrl = getQueryString(req.query.url);
    const rawFile = getQueryString(req.query.filename) || 'mod.jar';
    if (!rawUrl || !isAllowedDownloadUrl(rawUrl)) {
      return res.status(400).json({ error: 'Liên kết tải xuống không hợp lệ hoặc không được hỗ trợ.' });
    }
    const safeName = sanitizeFileName(rawFile, 'mod.jar');
    try {
      const { response } = await fetchAllowlistedStream(rawUrl, 80 * 1024 * 1024, 25000);
      if (!response.ok) {
        return res.status(response.status).json({ error: `CDN phản hồi lỗi ${response.status}.` });
      }
      const buffer = Buffer.from(await response.arrayBuffer());
      res.setHeader('Content-Type', 'application/java-archive');
      res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
      res.setHeader('Content-Length', String(buffer.length));
      return res.send(buffer);
    } catch (error) {
      return res.status(502).json({
        error: 'Không thể tải tệp mod từ CDN.',
        details: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  // Quick downloadable desktop web-app shortcut launcher
  app.get('/api/download-web-launcher', (req: Request, res: Response) => {
    const os = getQueryString(req.query.os) === 'unix' ? 'unix' : 'windows';
    const configuredUrl = process.env.APP_URL?.trim();
    const fallbackHost = req.headers.host || `localhost:${PORT}`;
    const proto = req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
    const targetUrl =
      configuredUrl && /^https?:\/\//.test(configuredUrl)
        ? configuredUrl
        : `${proto}://${fallbackHost}`;

    if (os === 'unix') {
      const script = buildStandaloneWebBootstrapSh(targetUrl);
      res.setHeader('Content-Type', 'text/x-shellscript; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="OpsidianClient-Desktop.sh"');
      return res.send(script);
    }
    const script = buildStandaloneWebBootstrapBat(targetUrl);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="OpsidianClient-Desktop.bat"');
    return res.send(script);
  });

  // Safe public Minecraft server status lookup (blocks IP literals and local domains)
  app.get('/api/server-status/:address', async (req: Request, res: Response) => {
    const raw = String(req.params.address || '').trim().toLowerCase();
    // Require valid public domain name (optional :port) — reject IPs, localhost, and private suffixes
    const match = raw.match(/^([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+)(?::(\d{1,5}))?$/);
    if (!match) {
      return res.status(400).json({ error: 'Địa chỉ máy chủ không hợp lệ (ví dụ: mc.hypixel.net).' });
    }
    const host = match[1];
    const port = match[2] ? Number(match[2]) : undefined;
    if (
      /^\d+\.\d+\.\d+\.\d+$/.test(host) ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host.endsWith('.localhost') ||
      (port !== undefined && (port < 1 || port > 65535))
    ) {
      return res.status(400).json({ error: 'Chỉ hỗ trợ kiểm tra tên miền máy chủ Minecraft công khai.' });
    }
    const target = port ? `${host}:${port}` : host;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      const apiRes = await fetch(`https://api.mcsrvstat.us/3/${encodeURIComponent(target)}`, {
        headers: { 'User-Agent': USER_AGENT },
        signal: controller.signal,
      });
      if (!apiRes.ok) {
        return res.status(502).json({ online: false, address: target, playersOnline: 0, playersMax: 0 });
      }
      const data = (await apiRes.json()) as {
        online?: boolean;
        players?: { online?: number; max?: number };
        version?: string;
        motd?: { clean?: string[] };
        icon?: string;
      };
      const icon =
        typeof data.icon === 'string' && data.icon.startsWith('data:image/png;base64,')
          ? data.icon
          : undefined;
      return res.json({
        online: Boolean(data.online),
        address: target,
        playersOnline: Number(data.players?.online || 0),
        playersMax: Number(data.players?.max || 0),
        version: typeof data.version === 'string' ? data.version : undefined,
        motd: Array.isArray(data.motd?.clean) ? data.motd.clean.join(' ').trim() : undefined,
        icon,
      });
    } catch {
      return res.json({
        online: false,
        address: target,
        playersOnline: 0,
        playersMax: 0,
      });
    } finally {
      clearTimeout(timer);
    }
  });

  // Build real downloadable Opsidian Client ZIP package
  app.post('/api/export-client', async (req: Request, res: Response) => {
    try {
      const body = req.body as Partial<ExportInstancePayload> & {
        bundleJars?: boolean;
        servers?: Array<{ name?: string; address?: string; note?: string }>;
      };
      if (!body || typeof body.name !== 'string' || !body.mcVersion) {
        return res.status(400).json({ error: 'Thiếu thông tin hồ sơ để xuất Opsidian Client.' });
      }
      const payload: ExportInstancePayload = {
        name: body.name.slice(0, 80),
        description: String(body.description || '').slice(0, 240),
        mcVersion: String(body.mcVersion).replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 32),
        loader: ['fabric', 'forge', 'neoforge', 'quilt', 'vanilla'].includes(String(body.loader))
          ? String(body.loader)
          : 'fabric',
        loaderVersion: String(body.loaderVersion || '').replace(/[^a-zA-Z0-9._+-]/g, '').slice(0, 40),
        ramMb: Math.max(1024, Math.min(32768, Number(body.ramMb) || 4096)),
        minRamMb: Math.max(512, Math.min(16384, Number(body.minRamMb) || 2048)),
        javaPath: String(body.javaPath || 'java').slice(0, 160),
        javaTarget: ['8', '17', '21'].includes(String(body.javaTarget)) ? String(body.javaTarget) : '21',
        username: String(body.username || 'OpsidianPlayer').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 24) || 'OpsidianPlayer',
        accountType: body.accountType === 'elyby' ? 'elyby' : 'crack',
        accountUuid: String(body.accountUuid || '').replace(/[^a-fA-F0-9-]/g, '').slice(0, 36),
        accounts: Array.isArray(body.accounts) ? body.accounts.slice(0, 25) : [],
        resolutionWidth: Math.max(640, Math.min(7680, Number(body.resolutionWidth) || 1280)),
        resolutionHeight: Math.max(480, Math.min(4320, Number(body.resolutionHeight) || 720)),
        fullscreen: Boolean(body.fullscreen),
        jvmArgs: Array.isArray(body.jvmArgs)
          ? body.jvmArgs.map((a) => String(a).trim()).filter(Boolean).slice(0, 60)
          : [],
        fpsConfig: body.fpsConfig,
        mods: Array.isArray(body.mods) ? body.mods.slice(0, 200) : [],
      };

      const zip = new JSZip();
      zip.file('OpsidianClient.java', buildJavaLauncherSource(payload));
      zip.file('options.txt', buildMinecraftOptionsTxt(payload.fpsConfig));
      zip.file('run.bat', buildRunBat(payload));
      zip.file('run.sh', buildRunSh(payload), { unixPermissions: '755' });
      zip.file('download_mods.ps1', buildDownloadModsPs1(payload));
      zip.file('download_mods.sh', buildDownloadModsSh(payload), { unixPermissions: '755' });
      zip.file('mods_manifest.tsv', buildModsManifestTsv(payload));
      zip.file('modrinth.index.json', buildModrinthIndexJson(payload));
      zip.file('accounts_config.json', JSON.stringify(payload.accounts || [], null, 2));
      if (Array.isArray(body.servers) && body.servers.length > 0) {
        const cleanServers = body.servers.slice(0, 50).map((s) => ({
          name: String(s.name || '').slice(0, 60),
          address: String(s.address || '').slice(0, 120),
          note: String(s.note || '').slice(0, 120),
        }));
        zip.file('servers.json', JSON.stringify(cleanServers, null, 2));
      }
      zip.file('instance.json', JSON.stringify(payload, null, 2));
      zip.file('README_VI.md', buildReadmeVi(payload));

      const bundleWarnings: string[] = [];
      if (body.bundleJars) {
        const modsFolder = zip.folder('mods');
        const shaderFolder = zip.folder('shaderpacks');
        const resourceFolder = zip.folder('resourcepacks');
        let totalBundledBytes = 0;
        const maxTotalBytes = 50 * 1024 * 1024;
        let bundledCount = 0;

        for (const mod of payload.mods) {
          if (!mod.enabled || !mod.downloadUrl) continue;
          if (bundledCount >= 12) {
            bundleWarnings.push('Đã đóng gói 12 mod đầu tiên để giữ dung lượng ZIP gọn nhẹ; chạy OpsidianClient hoặc download_mods để tải phần còn lại.');
            break;
          }
          if (!isAllowedDownloadUrl(mod.downloadUrl)) {
            bundleWarnings.push(`Bỏ qua đóng gói trực tiếp: ${mod.title} (liên kết ngoài danh sách CDN).`);
            continue;
          }
          try {
            const { response } = await fetchAllowlistedStream(mod.downloadUrl, 18 * 1024 * 1024, 12000);
            if (!response.ok) {
              bundleWarnings.push(`Không tải được ${mod.title} (HTTP ${response.status}).`);
              continue;
            }
            const buf = Buffer.from(await response.arrayBuffer());
            if (totalBundledBytes + buf.length > maxTotalBytes) {
              bundleWarnings.push(`Dừng đóng gói thêm tại ${mod.title} (đã chạm giới hạn 50MB).`);
              break;
            }
            const fileName = sanitizeFileName(mod.fileName || `${mod.slug}.jar`);
            const targetFolder =
              mod.projectType === 'shader'
                ? shaderFolder
                : mod.projectType === 'resourcepack'
                  ? resourceFolder
                  : modsFolder;
            targetFolder?.file(fileName, buf);
            totalBundledBytes += buf.length;
            bundledCount++;
          } catch {
            bundleWarnings.push(`Không thể đóng gói tự động ${mod.title}.`);
          }
        }
      }

      if (bundleWarnings.length > 0) {
        zip.file('BUNDLE_NOTES.txt', bundleWarnings.join('\n') + '\n');
      }

      const zipBuffer = await zip.generateAsync({
        type: 'nodebuffer',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 },
      });
      const safeSlug = sanitizeFileName(
        `OpsidianClient-${payload.name.replace(/\s+/g, '-')}-${payload.mcVersion}.zip`,
        'OpsidianClient.zip'
      );

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${safeSlug}"`);
      res.setHeader('Content-Length', String(zipBuffer.length));
      return res.send(zipBuffer);
    } catch (error) {
      return res.status(500).json({
        error: 'Không thể tạo gói Opsidian Client ZIP.',
        details: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  return app;
}

async function start() {
  const app = createApp();
  const isProduction = process.env.NODE_ENV === 'production';

  if (isProduction) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        return res.sendFile(indexFile);
      }
      return res.status(404).send('Build output not found.');
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    // In Vite 8 middleware mode with HMR/WS disabled, /@vite/client still
    // attempts to connect to :24678 and throws an unhandled rejection.
    // Patch only the dev /@vite/client transport connect() to a no-op while
    // preserving createHotContext, updateStyle, and removeStyle exports.
    app.use((req, res, next) => {
      if (req.url === '/@vite/client' || req.url?.startsWith('/@vite/client?')) {
        const chunks: Buffer[] = [];
        const origWrite = res.write.bind(res);
        const origEnd = res.end.bind(res);
        res.write = ((chunk: unknown) => {
          if (chunk) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
          }
          return true;
        }) as typeof res.write;
        res.end = ((chunk?: unknown) => {
          if (chunk) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
          }
          res.write = origWrite;
          res.end = origEnd;
          let body = Buffer.concat(chunks).toString('utf8');
          body = body
            .replace(
              'async connect(handlers) {',
              'async connect() { return;'
            )
            .replace(
              'ws.send(JSON.stringify(data));',
              'ws?.send(JSON.stringify(data));'
            );
          const out = Buffer.from(body, 'utf8');
          res.setHeader('Content-Length', String(out.length));
          return origEnd(out);
        }) as typeof res.end;
      }
      return next();
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Opsidian Client server running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start Opsidian Client server:', err);
  process.exit(1);
});
