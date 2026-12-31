import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  KeyRound,
  Loader2,
  Plus,
  Search,
  Upload,
} from 'lucide-react';
import type {
  CatalogItem,
  CurseForgeStatus,
  InstalledMod,
  MinecraftInstance,
  ModSource,
  ProjectType,
} from '../types';
import {
  fetchCurseForgeStatus,
  fetchProjectVersions,
  searchMods,
} from '../lib/api';
import { formatNumberCompact, LOADER_LABELS } from '../lib/constants';
import { SafeImage } from './SafeImage';
import { ModDetailModal } from './ModDetailModal';

interface ModBrowserViewProps {
  activeInstance: MinecraftInstance;
  mcVersions: string[];
  showOlderVersions: boolean;
  onToggleShowOlderVersions: (next: boolean) => void;
  onInstallMod: (instanceId: string, mod: InstalledMod) => void;
  onImportManifestMods: (instanceId: string, mods: InstalledMod[]) => void;
}

const PROJECT_TYPES: Array<{ id: ProjectType; label: string }> = [
  { id: 'mod', label: 'Mod' },
  { id: 'shader', label: 'Shader' },
  { id: 'resourcepack', label: 'Resource Pack' },
  { id: 'modpack', label: 'Modpack' },
];

const SORT_OPTIONS = [
  { id: 'downloads', label: 'Tải nhiều nhất' },
  { id: 'relevance', label: 'Liên quan nhất' },
  { id: 'follows', label: 'Yêu thích nhất' },
  { id: 'updated', label: 'Mới cập nhật' },
  { id: 'newest', label: 'Mới phát hành' },
] as const;

const MODRINTH_CATEGORIES = [
  { id: '', label: 'Tất cả' },
  { id: 'optimization', label: 'Tối ưu FPS' },
  { id: 'utility', label: 'Tiện ích' },
  { id: 'adventure', label: 'Phiêu lưu' },
  { id: 'decoration', label: 'Trang trí' },
  { id: 'technology', label: 'Công nghệ' },
  { id: 'magic', label: 'Ma thuật' },
  { id: 'worldgen', label: 'Thế giới' },
  { id: 'mobs', label: 'Quái & Boss' },
  { id: 'storage', label: 'Lưu trữ' },
] as const;

export function ModBrowserView({
  activeInstance,
  mcVersions,
  showOlderVersions,
  onToggleShowOlderVersions,
  onInstallMod,
  onImportManifestMods,
}: ModBrowserViewProps) {
  const [source, setSource] = useState<ModSource>('modrinth');
  const [projectType, setProjectType] = useState<ProjectType>('mod');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [version, setVersion] = useState(activeInstance.mcVersion);
  const [loader, setLoader] = useState(
    activeInstance.loader === 'vanilla' ? '' : activeInstance.loader
  );
  const [sort, setSort] = useState<
    'relevance' | 'downloads' | 'follows' | 'newest' | 'updated'
  >('downloads');
  const [category, setCategory] = useState('');
  const [offset, setOffset] = useState(0);

  const [items, setItems] = useState<CatalogItem[]>([]);
  const [totalHits, setTotalHits] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isFallback, setIsFallback] = useState(false);
  const [cfStatus, setCfStatus] = useState<CurseForgeStatus | null>(null);
  const [selectedItem, setSelectedItem] = useState<CatalogItem | null>(null);
  const [quickInstallingId, setQuickInstallingId] = useState<string | null>(null);
  const [manifestMessage, setManifestMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const pageSize = 18;

  useEffect(() => {
    setVersion(activeInstance.mcVersion);
    setLoader(activeInstance.loader === 'vanilla' ? '' : activeInstance.loader);
  }, [activeInstance.id, activeInstance.mcVersion, activeInstance.loader]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
      setOffset(0);
    }, 320);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    fetchCurseForgeStatus().then(setCfStatus).catch(() => {});
  }, []);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError('');
    setIsFallback(false);
    try {
      const effectiveLoader =
        projectType === 'mod'
          ? loader
          : projectType === 'shader'
            ? ''
            : '';
      const result = await searchMods({
        source,
        query: debouncedQuery,
        version: projectType === 'resourcepack' ? '' : version,
        loader: effectiveLoader,
        projectType,
        category: source === 'modrinth' && projectType === 'mod' ? category : undefined,
        sort,
        limit: pageSize,
        offset,
      });
      setItems(result.items || []);
      setTotalHits(result.totalHits || 0);
      setIsFallback(Boolean(result.isFallback));
      if (result.error) setError(result.error);
      if (source === 'curseforge' && result.configured === false) {
        setCfStatus({
          configured: false,
          message: result.message || 'Chưa cấu hình CURSEFORGE_API_KEY trên máy chủ.',
        });
      }
    } catch {
      setItems([]);
      setTotalHits(0);
      setIsFallback(false);
      setError('Không thể kết nối máy chủ Modrinth, vui lòng thử lại');
    } finally {
      setLoading(false);
    }
  }, [source, debouncedQuery, version, loader, projectType, category, sort, offset]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const isProjectInstalled = (projectId: string) =>
    activeInstance.mods.some((m) => m.projectId === projectId);

  const handleQuickInstall = async (item: CatalogItem) => {
    setQuickInstallingId(item.id);
    setError('');
    try {
      const versions = await fetchProjectVersions(
        item.source,
        item.id,
        projectType === 'resourcepack' ? undefined : version,
        projectType === 'mod' ? loader : undefined
      );
      const best = versions[0];
      if (!best) {
        setSelectedItem(item);
        return;
      }
      onInstallMod(activeInstance.id, {
        id: `${item.source}:${item.id}:${best.id}`,
        projectId: item.id,
        slug: item.slug,
        title: item.title,
        author: item.author,
        source: item.source,
        projectType: item.projectType,
        versionId: best.id,
        versionNumber: best.versionNumber,
        fileName: best.fileName,
        downloadUrl: best.downloadUrl,
        fileSize: best.fileSize,
        sha1: best.sha1,
        sha512: best.sha512,
        iconUrl: item.iconUrl,
        websiteUrl: item.websiteUrl,
        enabled: true,
        installedAt: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể cài mod này.');
    } finally {
      setQuickInstallingId(null);
    }
  };

  const handleImportManifest = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setManifestMessage('');
    try {
      const text = await file.text();
      const json = JSON.parse(text) as Record<string, unknown>;
      const imported: InstalledMod[] = [];

      // Support Modrinth index JSON
      if (Array.isArray(json.files)) {
        for (const entry of json.files as Array<Record<string, unknown>>) {
          const downloads = Array.isArray(entry.downloads) ? entry.downloads.map(String) : [];
          const filePath = String(entry.path || 'mod.jar');
          const fileName = filePath.split('/').pop() || 'mod.jar';
          const url = downloads.find((u) => u.startsWith('https://')) || '';
          const hashes = (entry.hashes || {}) as Record<string, unknown>;
          imported.push({
            id: `modrinth:import:${fileName}`,
            projectId: fileName,
            slug: fileName.replace(/\.jar$/i, ''),
            title: fileName.replace(/\.jar$/i, ''),
            author: 'Nhập từ manifest',
            source: 'modrinth',
            projectType: filePath.startsWith('shaderpacks/')
              ? 'shader'
              : filePath.startsWith('resourcepacks/')
                ? 'resourcepack'
                : 'mod',
            versionId: String(hashes.sha1 || 'imported'),
            versionNumber: 'manifest',
            fileName,
            downloadUrl: url,
            fileSize: Number(entry.fileSize || 0),
            sha1: typeof hashes.sha1 === 'string' ? hashes.sha1 : undefined,
            sha512: typeof hashes.sha512 === 'string' ? hashes.sha512 : undefined,
            enabled: true,
            installedAt: new Date().toISOString(),
          });
        }
      }

      if (imported.length > 0) {
        onImportManifestMods(activeInstance.id, imported);
        setManifestMessage(`Đã nhập ${imported.length} mục từ ${file.name}.`);
      } else {
        setManifestMessage('Tệp JSON không chứa danh sách files hợp lệ (hỗ trợ modrinth.index.json).');
      }
    } catch {
      setManifestMessage('Không thể đọc tệp JSON. Hãy kiểm tra định dạng tệp.');
    } finally {
      e.target.value = '';
    }
  };

  const curseForgeNeedsKey = source === 'curseforge' && items.length === 0 && !loading && cfStatus && !cfStatus.configured;
  const totalPages = Math.max(1, Math.ceil(totalHits / pageSize));
  const currentPage = Math.floor(offset / pageSize) + 1;

  return (
    <div className="space-y-6 animate-ops-enter">
      {/* Header + Source Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#f0f4f3] tracking-tight">
            Kho Mod &amp; Tài nguyên
          </h1>
          <p className="mt-1 text-sm text-[#8da2a5]">
            Đang cài vào hồ sơ <span className="text-[#f0f4f3] font-medium">{activeInstance.name}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{activeInstance.mcVersion}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{LOADER_LABELS[activeInstance.loader]}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center p-1 rounded-lg bg-[#0f1317] border border-[#202831]">
            <button
              type="button"
              onClick={() => {
                setSource('modrinth');
                setOffset(0);
              }}
              className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                source === 'modrinth'
                  ? 'bg-emerald-500 text-[#061510]'
                  : 'text-[#9eb0ac] hover:text-white'
              }`}
            >
              Modrinth
            </button>
            <button
              type="button"
              onClick={() => {
                setSource('curseforge');
                setOffset(0);
              }}
              className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                source === 'curseforge'
                  ? 'bg-amber-500 text-[#181003]'
                  : 'text-[#9eb0ac] hover:text-white'
              }`}
            >
              CurseForge
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleImportManifest}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#141a22] hover:bg-[#1e2733] border border-[#26313d] text-xs font-medium text-[#dce7e6] transition-colors whitespace-nowrap shrink-0"
            title="Nhập modrinth.index.json"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Nhập JSON</span>
          </button>
        </div>
      </div>

      {manifestMessage && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          {manifestMessage}
        </div>
      )}

      {/* Search & Filters */}
      <div className="rounded-xl border border-[#202831] bg-[#0f1317] p-4 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#70858b]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                source === 'curseforge'
                  ? 'Tìm mod trên CurseForge (Sodium, Create, JEI...)'
                  : 'Tìm mod trên Modrinth (Sodium, Iris, Lithium, Create...)'
              }
              className="w-full rounded-lg border border-[#26313d] bg-[#090c10] pl-10 pr-4 py-2.5 text-sm text-[#f0f4f3] placeholder:text-[#5c6f75] focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div className="hidden xl:flex items-center gap-1 shrink-0">
            {['Sodium', 'Iris', 'Lithium', 'Xaero', 'Voice Chat', 'AppleSkin'].map((kw) => (
              <button
                key={kw}
                type="button"
                onClick={() => {
                  setQuery(kw);
                  setDebouncedQuery(kw);
                  setOffset(0);
                }}
                className="px-2.5 py-2 rounded-lg border border-[#222d39] bg-[#0b0f14] hover:border-emerald-500/45 text-[11px] font-medium text-[#9eb2b7] hover:text-emerald-300 transition-colors whitespace-nowrap"
              >
                {kw}
              </button>
            ))}
          </div>

          <select
            value={version}
            onChange={(e) => {
              setVersion(e.target.value);
              setOffset(0);
            }}
            aria-label="Lọc phiên bản Minecraft"
            className="rounded-lg border border-[#26313d] bg-[#090c10] px-3 py-2.5 text-sm font-mono text-[#f0f4f3] focus:border-emerald-500 focus:outline-none tabular-nums"
          >
            <option value="">Mọi phiên bản</option>
            {(version && !mcVersions.includes(version)
              ? [version, ...mcVersions]
              : mcVersions
            ).map((ver) => (
              <option key={ver} value={ver}>
                MC {ver}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => onToggleShowOlderVersions(!showOlderVersions)}
            className={`rounded-lg border px-3 py-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              showOlderVersions
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                : 'border-[#26313d] bg-[#090c10] text-[#9eb2b6] hover:text-white'
            }`}
          >
            {showOlderVersions ? 'Ẩn bản cũ' : 'Hiện bản cũ'}
          </button>

          <select
            value={loader}
            onChange={(e) => {
              setLoader(e.target.value);
              setOffset(0);
            }}
            aria-label="Lọc Mod Loader"
            className="rounded-lg border border-[#26313d] bg-[#090c10] px-3 py-2.5 text-sm text-[#f0f4f3] focus:border-emerald-500 focus:outline-none"
          >
            <option value="">Mọi loader</option>
            <option value="fabric">Fabric</option>
            <option value="forge">Forge</option>
            <option value="neoforge">NeoForge</option>
            <option value="quilt">Quilt</option>
          </select>

          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as typeof sort);
              setOffset(0);
            }}
            aria-label="Sắp xếp kết quả"
            className="rounded-lg border border-[#26313d] bg-[#090c10] px-3 py-2.5 text-sm text-[#f0f4f3] focus:border-emerald-500 focus:outline-none"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1">
            {PROJECT_TYPES.map((type) => (
              <button
                key={type.id}
                type="button"
                onClick={() => {
                  setProjectType(type.id);
                  if (type.id !== 'mod') setCategory('');
                  setOffset(0);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  projectType === type.id
                    ? 'bg-emerald-500/18 text-emerald-400'
                    : 'text-[#8ea2a7] hover:text-white'
                }`}
              >
                {type.label}
              </button>
            ))}
          </div>

          {!loading && !curseForgeNeedsKey && totalHits > 0 && (
            <div className="text-xs text-[#7f9499] tabular-nums">
              {totalHits.toLocaleString('vi-VN')} kết quả từ{' '}
              {source === 'curseforge' ? 'CurseForge' : 'Modrinth'}
            </div>
          )}
        </div>

        {source === 'modrinth' && projectType === 'mod' && (
          <div className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-[#1b232c]">
            {MODRINTH_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id || 'all'}
                  type="button"
                  onClick={() => {
                    setCategory(cat.id);
                    setOffset(0);
                  }}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#211b36] text-violet-300 border border-violet-500/40'
                      : 'bg-[#0b0e12] text-[#8da2a5] border border-[#1d252f] hover:text-white hover:border-[#2e3b49]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* CurseForge API Key Setup Notice */}
      {curseForgeNeedsKey ? (
        <div className="rounded-xl border border-amber-500/30 bg-[#17150f] p-6 sm:p-8 space-y-5">
          <div className="flex items-start gap-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400 shrink-0">
              <KeyRound className="h-5 w-5" />
            </span>
            <div className="space-y-2 max-w-2xl">
              <h2 className="font-display text-xl font-semibold text-[#f5efe2]">
                Cần khóa API CurseForge để tìm và tải trực tiếp
              </h2>
              <p className="text-sm text-[#c7beab] leading-relaxed">
                CurseForge yêu cầu khóa API chính thức từ máy chủ để truy vấn kho mod và tải file <code className="font-mono text-xs text-[#f5efe2]">.jar</code>. Trong khi đó, bạn vẫn có thể mở trang tìm kiếm CurseForge trực tiếp hoặc chuyển sang Modrinth (không cần khóa).
              </p>
              <ol className="list-decimal list-inside text-sm text-[#b8af9c] space-y-1 pt-1">
                <li>
                  Lấy API key miễn phí tại{' '}
                  <a
                    href="https://console.curseforge.com/"
                    target="_blank"
                    rel="noreferrer"
                    className="text-amber-400 hover:underline"
                  >
                    console.curseforge.com
                  </a>
                </li>
                <li>
                  Thêm biến môi trường <code className="font-mono text-xs text-[#f5efe2]">CURSEFORGE_API_KEY</code> vào phần Settings → Secrets rồi khởi động lại máy chủ.
                </li>
              </ol>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => setSource('modrinth')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-sm font-semibold text-[#061510] transition-colors whitespace-nowrap"
            >
              <span>Tìm trên Modrinth ngay</span>
            </button>
            <a
              href={`https://www.curseforge.com/minecraft/search?class=mc-mods&search=${encodeURIComponent(query)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-amber-500/40 text-sm font-medium text-amber-300 hover:bg-amber-500/10 transition-colors whitespace-nowrap"
            >
              <span>Mở CurseForge trên web</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-44 rounded-xl border border-[#202831] bg-[#0f1317] p-5 flex flex-col justify-between animate-pulse"
            >
              <div className="flex items-start gap-3.5">
                <div className="h-12 w-12 rounded-lg bg-[#1a222b] shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-2/3 rounded bg-[#1a222b]" />
                  <div className="h-3 w-full rounded bg-[#151c24]" />
                  <div className="h-3 w-4/5 rounded bg-[#151c24]" />
                </div>
              </div>
              <div className="h-8 w-full rounded bg-[#151c24]" />
            </div>
          ))}
        </div>
      ) : error && items.length === 0 ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-center space-y-3">
          <div className="text-sm font-medium text-rose-200">{error}</div>
          <button
            type="button"
            onClick={loadCatalog}
            className="px-4 py-2 rounded-lg bg-[#1a222b] hover:bg-[#24303c] text-xs font-medium text-white transition-colors"
          >
            Thử lại
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#283340] bg-[#0c1014] p-12 text-center space-y-3">
          <h3 className="font-display text-lg font-semibold text-[#f0f4f3]">
            Không tìm thấy mod phù hợp
          </h3>
          <p className="text-sm text-[#899ea2]">
            Thử bỏ bộ lọc phiên bản/danh mục hoặc tìm bằng từ khóa ngắn hơn (ví dụ: Sodium, Iris, Create, JEI).
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setVersion('');
              setLoader('');
              setCategory('');
              setOffset(0);
            }}
            className="px-4 py-2 rounded-lg bg-[#1a222b] hover:bg-[#24303c] text-xs font-medium text-[#f0f4f3] transition-colors"
          >
            Đặt lại bộ lọc
          </button>
        </div>
      ) : (
        <>
          {error && (
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5 text-sm">
                <div className="font-semibold text-amber-200">{error}</div>
                {isFallback && (
                  <div className="text-xs text-amber-200/80">
                    Đang hiển thị danh sách mod gợi ý dự phòng để bạn tham khảo.
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={loadCatalog}
                className="px-3.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-xs font-semibold text-amber-100 transition-colors whitespace-nowrap"
              >
                Thử lại
              </button>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {items.map((item, idx) => {
              const installed = isProjectInstalled(item.id);
              const isBusy = quickInstallingId === item.id;
              return (
                <article
                  key={`${item.source}:${item.id}`}
                  style={{ animationDelay: `${Math.min(idx, 8) * 28}ms` }}
                  className="animate-ops-enter ops-card-hover flex flex-col rounded-xl border border-[#202831] bg-[#0f1317] hover:border-[#344352] transition-colors p-5 gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <SafeImage
                      src={item.iconUrl}
                      alt={item.title}
                      className="h-12 w-12 rounded-lg object-cover shrink-0 bg-[#1a222b]"
                      fallbackClassName="h-12 w-12 rounded-lg shrink-0"
                      fallbackLabel={item.title}
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <button
                        type="button"
                        onClick={() => setSelectedItem(item)}
                        className="font-display text-base font-semibold text-[#f0f4f3] hover:text-emerald-400 transition-colors text-left truncate block w-full"
                      >
                        {item.title}
                      </button>
                      <div className="flex items-center gap-1.5 text-xs text-[#7f9499] truncate tabular-nums">
                        <span className="truncate">{item.author}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatNumberCompact(item.downloads)} tải</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-[#95a9ae] line-clamp-2 flex-1 leading-relaxed">
                    {item.description || 'Chưa có mô tả cho dự án này.'}
                  </p>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#1b232c]">
                    <button
                      type="button"
                      onClick={() => setSelectedItem(item)}
                      className="text-xs font-medium text-[#9eb2b7] hover:text-white transition-colors whitespace-nowrap"
                    >
                      Chọn phiên bản
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleQuickInstall(item)}
                        disabled={installed || isBusy}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                          installed
                            ? 'bg-[#13241f] text-emerald-400 cursor-default'
                            : 'bg-emerald-500 hover:bg-emerald-400 text-[#061510]'
                        }`}
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : installed ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" />
                        )}
                        <span>{installed ? 'Đã thêm' : 'Thêm'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedItem(item)}
                        aria-label={`Tải tệp ${item.title}`}
                        title="Tải file .jar"
                        className="p-1.5 rounded-md border border-[#26313d] text-[#9cb0b4] hover:text-emerald-400 hover:bg-[#162320] transition-colors"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between gap-4 pt-2">
              <div className="text-xs text-[#859a96] tabular-nums">
                Trang {currentPage} / {totalPages}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={offset === 0}
                  onClick={() => setOffset(Math.max(0, offset - pageSize))}
                  className="px-3.5 py-2 rounded-lg border border-[#24312e] bg-[#111716] hover:bg-[#182220] disabled:opacity-40 text-xs font-medium text-[#eef2f1] transition-colors whitespace-nowrap"
                >
                  Trang trước
                </button>
                <button
                  type="button"
                  disabled={offset + pageSize >= totalHits}
                  onClick={() => setOffset(offset + pageSize)}
                  className="px-3.5 py-2 rounded-lg border border-[#24312e] bg-[#111716] hover:bg-[#182220] disabled:opacity-40 text-xs font-medium text-[#eef2f1] transition-colors whitespace-nowrap"
                >
                  Trang sau
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {selectedItem && (
        <ModDetailModal
          item={selectedItem}
          activeInstance={activeInstance}
          filterVersion={version}
          filterLoader={loader}
          onClose={() => setSelectedItem(null)}
          onInstallMod={onInstallMod}
        />
      )}
    </div>
  );
}
