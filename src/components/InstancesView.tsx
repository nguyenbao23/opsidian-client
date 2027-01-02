import { useRef, useState } from 'react';
import {
  ArrowUpCircle,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileDown,
  FileUp,
  Gamepad2,
  Loader2,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { MinecraftInstance, ModLoader, NavView } from '../types';
import {
  COVER_OPTIONS,
  filterInstancesLatestPerMajor,
  findNewerPatchInSeries,
  getVersionArtwork,
  getVersionEraTitle,
  LOADER_LABELS,
} from '../lib/constants';
import type { LaunchState } from '../lib/tauriBridge';
import { TRANSLATIONS, type LanguageCode } from '../lib/i18n';
import { LaunchProgressBar } from './LaunchProgressBar';
import { SafeImage } from './SafeImage';

interface InstancesViewProps {
  instances: MinecraftInstance[];
  activeInstanceId: string;
  lang?: LanguageCode;
  mcVersions: string[];
  allMcVersions: string[];
  totalMcVersionsCount: number;
  showOlderVersions: boolean;
  onToggleShowOlderVersions: (next: boolean) => void;
  includeSnapshots: boolean;
  onToggleSnapshots: (next: boolean) => void;
  onSelectInstance: (id: string) => void;
  onCreateInstance: (data: Omit<MinecraftInstance, 'id' | 'mods' | 'createdAt'>) => void;
  onUpdateInstance: (id: string, data: Omit<MinecraftInstance, 'id' | 'mods' | 'createdAt'>) => void;
  onCloneInstance: (id: string) => void;
  onDeleteInstance: (id: string) => void;
  onOpenUpdater: (instanceId: string, tab?: 'mc' | 'client') => void;
  onNavigate: (view: NavView) => void;
  launchState: LaunchState;
  isGameRunning?: boolean;
  onLaunchInstance: (instance: MinecraftInstance) => void;
  onCancelLaunch: () => void;
  onOpenMinecraftDir: () => void;
  onOpenManualJava: () => void;
  onDismissLaunchState: () => void;
  onImportInstance?: (instance: MinecraftInstance) => void;
}

const LOADER_OPTIONS: ModLoader[] = ['fabric', 'forge', 'neoforge', 'quilt', 'vanilla'];

export function InstancesView({
  instances,
  activeInstanceId,
  lang = 'vi',
  mcVersions,
  allMcVersions,
  totalMcVersionsCount,
  showOlderVersions,
  onToggleShowOlderVersions,
  includeSnapshots,
  onToggleSnapshots,
  onSelectInstance,
  onCreateInstance,
  onUpdateInstance,
  onCloneInstance,
  onDeleteInstance,
  onOpenUpdater,
  onNavigate,
  launchState,
  isGameRunning = false,
  onLaunchInstance,
  onCancelLaunch,
  onOpenMinecraftDir,
  onOpenManualJava,
  onDismissLaunchState,
  onImportInstance,
}: InstancesViewProps) {
  const t = TRANSLATIONS[lang];
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [mcVersion, setMcVersion] = useState(mcVersions[0] || '1.21.11');
  const [loader, setLoader] = useState<ModLoader>('fabric');
  const [ramMb, setRamMb] = useState(4096);
  const [coverImage, setCoverImage] = useState(getVersionArtwork('1.21.11'));
  const [formError, setFormError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loaderFilter, setLoaderFilter] = useState<'all' | ModLoader>('all');
  const [sortBy, setSortBy] = useState<'default' | 'name' | 'mods' | 'ram'>('default');
  const [ioNotice, setIoNotice] = useState('');
  const importRef = useRef<HTMLInputElement>(null);

  const handleExportProfile = (inst: MinecraftInstance) => {
    const payload = {
      format: 'opsidian-profile-v1',
      exportedAt: new Date().toISOString(),
      instance: {
        name: inst.name,
        description: inst.description,
        mcVersion: inst.mcVersion,
        loader: inst.loader,
        loaderVersion: inst.loaderVersion,
        ramMb: inst.ramMb,
        coverImage: inst.coverImage,
        mods: inst.mods,
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = inst.name.replace(/[^a-zA-Z0-9_-]+/g, '-').toLowerCase() || 'profile';
    a.href = url;
    a.download = `${safeName}-${inst.mcVersion}.opsidian.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setIoNotice(`Đã xuất hồ sơ "${inst.name}" (${inst.mods.length} mod) ra file .opsidian.json.`);
  };

  const handleImportProfileFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onImportInstance) return;
    try {
      const parsed = JSON.parse(await file.text()) as {
        format?: string;
        instance?: Partial<MinecraftInstance>;
      };
      if (parsed.format !== 'opsidian-profile-v1' || !parsed.instance?.mcVersion) {
        setIoNotice('Tệp không phải hồ sơ .opsidian.json hợp lệ.');
        return;
      }
      const src = parsed.instance;
      const imported: MinecraftInstance = {
        id: `inst-imp-${Date.now()}`,
        name: String(src.name || `Imported ${src.mcVersion}`),
        description: String(src.description || `Nhập từ ${file.name}`),
        mcVersion: String(src.mcVersion),
        loader:
          src.loader === 'fabric' ||
          src.loader === 'forge' ||
          src.loader === 'neoforge' ||
          src.loader === 'quilt' ||
          src.loader === 'vanilla'
            ? src.loader
            : 'fabric',
        loaderVersion: String(src.loaderVersion || ''),
        coverImage: String(src.coverImage || getVersionArtwork(String(src.mcVersion))),
        ramMb: Number(src.ramMb) >= 1024 ? Number(src.ramMb) : 4096,
        mods: Array.isArray(src.mods) ? src.mods : [],
        createdAt: new Date().toISOString(),
      };
      onImportInstance(imported);
      setIoNotice(`Đã nhập hồ sơ "${imported.name}" (${imported.mods.length} mod) thành công!`);
    } catch {
      setIoNotice('Không thể đọc tệp JSON hồ sơ.');
    } finally {
      e.target.value = '';
    }
  };

  const baseInstances = showOlderVersions
    ? instances
    : filterInstancesLatestPerMajor(instances, activeInstanceId);

  const hiddenOlderInstancesCount = Math.max(0, instances.length - baseInstances.length);
  const hiddenOlderMojangCount = Math.max(0, totalMcVersionsCount - mcVersions.length);

  const filteredInstances = baseInstances
    .filter((inst) => {
      if (loaderFilter !== 'all' && inst.loader !== loaderFilter) return false;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        inst.name.toLowerCase().includes(q) ||
        inst.mcVersion.toLowerCase().includes(q) ||
        getVersionEraTitle(inst.mcVersion).toLowerCase().includes(q)
      );
    })
    .slice()
    .sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name, 'vi');
      if (sortBy === 'mods') return b.mods.length - a.mods.length;
      if (sortBy === 'ram') return b.ramMb - a.ramMb;
      return 0;
    });

  const modalVersionOptions = mcVersions.includes(mcVersion)
    ? mcVersions
    : [mcVersion, ...mcVersions];

  const handleVersionChange = (ver: string) => {
    setMcVersion(ver);
    setCoverImage(getVersionArtwork(ver));
  };

  const openEditModal = (inst: MinecraftInstance) => {
    setEditingId(inst.id);
    setName(inst.name);
    setDescription(inst.description);
    setMcVersion(inst.mcVersion);
    setLoader(inst.loader);
    setRamMb(inst.ramMb);
    setCoverImage(inst.coverImage);
    setFormError('');
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setFormError('Vui lòng nhập tên hồ sơ.');
      return;
    }
    const payload = {
      name: trimmed,
      description:
        description.trim() ||
        `Minecraft ${mcVersion} (${getVersionEraTitle(mcVersion)}) trên nền ${LOADER_LABELS[loader]}.`,
      mcVersion,
      loader,
      loaderVersion: '',
      ramMb,
      coverImage,
    };
    if (editingId) {
      onUpdateInstance(editingId, payload);
    } else {
      onCreateInstance(payload);
    }
    setEditingId(null);
    setName('');
    setDescription('');
    setFormError('');
    setShowModal(false);
  };

  return (
    <div className="space-y-6 animate-ops-enter">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#f0f4f3] tracking-tight">
            Thư viện phiên bản ({baseInstances.length})
          </h1>
          <p className="mt-1 text-sm text-[#8da2a5]">
            {showOlderVersions
              ? `Đang hiện tất cả ${mcVersions.length} phiên bản Java từ Mojang (bao gồm bản vá cũ).`
              : `Chỉ hiện bản mới nhất của mỗi dòng (${mcVersions.length} dòng phiên bản, vd: 26.4.1, 1.21.11, 1.8.9).`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onToggleShowOlderVersions(!showOlderVersions)}
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              showOlderVersions
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                : 'border-[#232d39] bg-[#0f1317] text-[#c5d4d6] hover:border-[#364759] hover:text-white'
            }`}
          >
            {showOlderVersions ? (
              <EyeOff className="h-3.5 w-3.5" />
            ) : (
              <Eye className="h-3.5 w-3.5" />
            )}
            <span>
              {showOlderVersions
                ? 'Ẩn phiên bản cũ'
                : hiddenOlderMojangCount > 0 || hiddenOlderInstancesCount > 0
                ? `Hiện phiên bản cũ (+${hiddenOlderMojangCount})`
                : 'Hiện phiên bản cũ'}
            </span>
          </button>

          <label className="inline-flex items-center gap-2 rounded-lg border border-[#232d39] bg-[#0f1317] px-3 py-2 text-xs text-[#c5d4d6] cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={includeSnapshots}
              onChange={(e) => onToggleSnapshots(e.target.checked)}
              className="h-3.5 w-3.5 accent-violet-500"
            />
            <span>Hiện Snapshot</span>
          </label>

          <button
            type="button"
            onClick={() => onOpenUpdater(activeInstanceId, 'mc')}
            className="inline-flex items-center gap-2 rounded-lg border border-violet-500/45 bg-violet-500/12 hover:bg-violet-500/22 px-3 py-2 text-xs font-semibold text-violet-200 transition-colors whitespace-nowrap"
          >
            <ArrowUpCircle className="h-3.5 w-3.5" />
            <span>Cập nhật phiên bản</span>
          </button>

          {onImportInstance && (
            <>
              <input
                ref={importRef}
                type="file"
                accept=".json"
                onChange={handleImportProfileFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => importRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-lg border border-[#232d39] bg-[#0f1317] hover:border-emerald-500/45 px-3 py-2 text-xs font-medium text-[#c5d4d6] hover:text-white transition-colors whitespace-nowrap"
              >
                <FileUp className="h-3.5 w-3.5 text-emerald-400" />
                <span>Nhập hồ sơ</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => {
              const first = mcVersions[0] || '1.21.11';
              setEditingId(null);
              setName('');
              setDescription('');
              setMcVersion(first);
              setLoader('fabric');
              setRamMb(4096);
              setCoverImage(getVersionArtwork(first));
              setFormError('');
              setShowModal(true);
            }}
            className="ops-cta-sheen inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-sm font-semibold text-[#061510] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Tạo phiên bản</span>
          </button>
        </div>
      </div>

      {ioNotice && (
        <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200 flex items-center justify-between gap-2">
          <span>{ioNotice}</span>
          <button
            type="button"
            onClick={() => setIoNotice('')}
            className="text-emerald-300/80 hover:text-white"
            aria-label="Đóng thông báo"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <LaunchProgressBar
        state={launchState}
        lang={lang}
        onOpenMinecraftDir={onOpenMinecraftDir}
        onOpenJavaSettings={onOpenManualJava}
        onOpenDemoMode={() => onNavigate('gameui')}
        onCancelLaunch={onCancelLaunch}
        onDismiss={onDismissLaunchState}
      />

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#73888e]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm phiên bản (1.21, 1.19, 1.8.9...)"
            className="w-full rounded-lg border border-[#202831] bg-[#0f1317] pl-9 pr-3 py-2 text-sm text-[#f0f4f3] placeholder:text-[#5f7379] focus:border-emerald-500 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', ...LOADER_OPTIONS] as const).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setLoaderFilter(opt)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                loaderFilter === opt
                  ? 'bg-emerald-500 text-[#061510]'
                  : 'bg-[#0f1317] border border-[#202831] text-[#9eb2b6] hover:text-white'
              }`}
            >
              {opt === 'all' ? 'Tất cả' : LOADER_LABELS[opt]}
            </button>
          ))}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'default' | 'name' | 'mods' | 'ram')}
            aria-label="Sắp xếp hồ sơ"
            className="rounded-lg border border-[#202831] bg-[#0f1317] px-2.5 py-1.5 text-xs text-[#c5d4d6] focus:border-emerald-500 focus:outline-none"
          >
            <option value="default">Mặc định</option>
            <option value="name">Tên A–Z</option>
            <option value="mods">Nhiều mod nhất</option>
            <option value="ram">RAM cao nhất</option>
          </select>
        </div>
      </div>

      {/* 5-Column Vertical Poster Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
        {filteredInstances.map((instance, idx) => {
          const isActive = instance.id === activeInstanceId;
          const newerPatch = findNewerPatchInSeries(instance.mcVersion, allMcVersions);
          return (
            <article
              key={instance.id}
              style={{ animationDelay: `${idx * 20}ms` }}
              className="animate-ops-enter group flex flex-col gap-2"
            >
              <button
                type="button"
                onClick={() => onSelectInstance(instance.id)}
                className={`relative aspect-[3/4] overflow-hidden rounded-xl border-2 bg-[#0a0d11] text-left transition-all duration-300 focus-visible:outline-none ${
                  isActive
                    ? 'border-emerald-400 shadow-[0_0_24px_rgba(16,185,129,0.28)]'
                    : 'border-[#1d2630] group-hover:border-[#3b4f61]'
                }`}
              >
                <SafeImage
                  src={instance.coverImage}
                  alt={`Ảnh đại diện ${instance.name}`}
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                  fallbackClassName="h-full w-full"
                />
                {newerPatch && (
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenUpdater(instance.id, 'mc');
                    }}
                    className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-emerald-500/95 px-2 py-0.5 text-[10px] font-bold text-[#061510] shadow-md hover:bg-emerald-400 transition-colors"
                    title={`Có bản mới ${newerPatch}`}
                  >
                    <ArrowUpCircle className="h-3 w-3" />
                    <span>{newerPatch}</span>
                  </span>
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 via-black/25 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"
                />
                <span className="pointer-events-none absolute bottom-2.5 left-3 right-3 text-[11px] font-medium text-white/95 opacity-0 group-hover:opacity-100 transition-opacity truncate">
                  {getVersionEraTitle(instance.mcVersion)} · {LOADER_LABELS[instance.loader]}
                </span>
              </button>

              <div className="flex items-center justify-between gap-2 px-0.5">
                <button
                  type="button"
                  onClick={() => onSelectInstance(instance.id)}
                  className={`font-display text-sm font-semibold truncate text-left transition-colors ${
                    isActive
                      ? 'text-emerald-300'
                      : 'text-[#e8efef] hover:text-white'
                  }`}
                >
                  {instance.name}
                </button>
                <div className="flex items-center gap-0.5 shrink-0">
                  {launchState.active && isActive && !isGameRunning ? (
                    <span
                      title={t.launch.waitingWindow}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/40 text-[10px] font-bold text-emerald-200 whitespace-nowrap shrink-0"
                    >
                      <Loader2 className="h-2.5 w-2.5 animate-spin text-emerald-300" />
                      <span>{t.launch.loadingBtn}</span>
                    </span>
                  ) : isGameRunning && isActive ? (
                    <span
                      title={t.launch.runningTooltip}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/45 text-[10px] font-bold text-emerald-200 whitespace-nowrap shrink-0"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span>{t.launch.runningBtn}</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={isGameRunning || launchState.active}
                      onClick={() => {
                        onSelectInstance(instance.id);
                        onLaunchInstance(instance);
                      }}
                      title={isGameRunning ? t.launch.runningTooltip : `${t.common.play} ${instance.name}`}
                      className="p-1 rounded-md text-emerald-400 hover:bg-emerald-500/15 disabled:opacity-35 transition-colors shrink-0"
                    >
                      <Play
                        className={`h-3.5 w-3.5 ${isActive ? 'fill-emerald-400' : ''}`}
                      />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onSelectInstance(instance.id);
                      onNavigate('gameui');
                    }}
                    title="Chơi thử giao diện (Demo Mode)"
                    className="p-1 rounded-md text-[#859aa0] hover:text-violet-300 hover:bg-violet-500/15 transition-colors shrink-0"
                  >
                    <Gamepad2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-1 px-0.5">
                <button
                  type="button"
                  onClick={() => {
                    onSelectInstance(instance.id);
                    onNavigate('browse');
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8ba1a6] hover:text-emerald-400 transition-colors whitespace-nowrap"
                >
                  <Download className="h-3 w-3" />
                  <span>{instance.mods.length} mod</span>
                </button>

                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => onOpenUpdater(instance.id, 'mc')}
                    className={`p-1 rounded transition-colors ${
                      newerPatch
                        ? 'text-emerald-400 hover:bg-emerald-500/15'
                        : 'text-[#7f9499] hover:text-emerald-400 hover:bg-[#162320]'
                    }`}
                    title={newerPatch ? `Cập nhật lên ${newerPatch}` : 'Cập nhật phiên bản & mod'}
                  >
                    <ArrowUpCircle className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(instance)}
                    className="p-1 rounded text-[#7f9499] hover:text-emerald-400 hover:bg-[#162320]"
                    title="Chỉnh sửa"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportProfile(instance)}
                    className="p-1 rounded text-[#7f9499] hover:text-emerald-400 hover:bg-[#162320]"
                    title="Xuất hồ sơ (.opsidian.json)"
                  >
                    <FileDown className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onCloneInstance(instance.id)}
                    className="p-1 rounded text-[#7f9499] hover:text-white hover:bg-[#19222b]"
                    title="Nhân bản"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                  {instances.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteInstance(instance.id)}
                      className="p-1 rounded text-[#7f9499] hover:text-rose-400 hover:bg-[#26171a]"
                      title="Xóa"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {filteredInstances.length === 0 && (
        <div className="rounded-xl border border-dashed border-[#27323f] bg-[#0b0e12] p-10 text-center text-sm text-[#85999e]">
          Không tìm thấy phiên bản nào khớp bộ lọc.
        </div>
      )}

      {/* Create Instance Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-xl border border-[#24313d] bg-[#0f1317] overflow-hidden animate-ops-modal">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#1f2833]">
              <h2 className="font-display text-lg font-semibold text-[#f0f4f3]">
                {editingId ? 'Chỉnh sửa hồ sơ Minecraft' : 'Thêm phiên bản Minecraft mới'}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-md text-[#8da2a5] hover:text-white hover:bg-[#1b232d]"
                aria-label="Đóng"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#9fb2b5] mb-1.5">
                  Tên hồ sơ
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ví dụ: PvP 1.8.9 hoặc Skyblock 1.21.4"
                  className="w-full rounded-lg border border-[#26313d] bg-[#090c10] px-3.5 py-2.5 text-sm text-[#f0f4f3] placeholder:text-[#5c6f75] focus:border-emerald-500 focus:outline-none"
                />
                {formError && <p className="mt-1 text-xs text-rose-400">{formError}</p>}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#9fb2b5] mb-1.5">
                  Mô tả ngắn (tùy chọn)
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ghi chú về gói mod hoặc mục đích hồ sơ..."
                  className="w-full rounded-lg border border-[#26313d] bg-[#090c10] px-3.5 py-2 text-sm text-[#f0f4f3] placeholder:text-[#5c6f75] focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="block text-xs font-medium text-[#9fb2b5]">
                      Phiên bản Mojang ({modalVersionOptions.length})
                    </label>
                    <button
                      type="button"
                      onClick={() => onToggleShowOlderVersions(!showOlderVersions)}
                      className="text-[11px] font-medium text-emerald-400 hover:text-emerald-300 transition-colors whitespace-nowrap"
                    >
                      {showOlderVersions ? 'Chỉ bản mới nhất' : 'Hiện bản cũ'}
                    </button>
                  </div>
                  <select
                    value={mcVersion}
                    onChange={(e) => handleVersionChange(e.target.value)}
                    className="w-full rounded-lg border border-[#26313d] bg-[#090c10] px-3 py-2.5 text-sm font-mono text-[#f0f4f3] focus:border-emerald-500 focus:outline-none tabular-nums"
                  >
                    {modalVersionOptions.map((ver) => (
                      <option key={ver} value={ver}>
                        {ver}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#9fb2b5] mb-1.5">
                    RAM ({ramMb} MB)
                  </label>
                  <input
                    type="range"
                    min={2048}
                    max={16384}
                    step={512}
                    value={ramMb}
                    onChange={(e) => setRamMb(Number(e.target.value))}
                    className="w-full mt-3 emerald-slider"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#9fb2b5] mb-1.5">
                  Mod Loader
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {LOADER_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setLoader(opt)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                        loader === opt
                          ? 'bg-emerald-500 text-[#061510]'
                          : 'bg-[#19222b] text-[#9eb1b5] hover:text-white'
                      }`}
                    >
                      {LOADER_LABELS[opt]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#9fb2b5] mb-1.5">
                  Ảnh đại diện phiên bản (tự khớp theo bản cập nhật)
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {COVER_OPTIONS.map((cover) => (
                    <button
                      key={cover.id}
                      type="button"
                      onClick={() => setCoverImage(cover.url)}
                      className={`overflow-hidden rounded-lg border-2 transition-colors ${
                        coverImage === cover.url
                          ? 'border-emerald-500'
                          : 'border-transparent hover:border-[#344252]'
                      }`}
                      title={cover.label}
                    >
                      <SafeImage
                        src={cover.url}
                        alt={cover.label}
                        className="aspect-[4/3] w-full object-cover"
                        fallbackClassName="aspect-[4/3] w-full"
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#1f2833]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-[#9cb0b4] hover:text-white hover:bg-[#1a222b]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-sm font-semibold text-[#061510]"
                >
                  {editingId ? 'Lưu thay đổi' : 'Tạo hồ sơ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
