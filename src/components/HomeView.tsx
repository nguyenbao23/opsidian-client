import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpCircle,
  Check,
  Copy,
  Download,
  ExternalLink,
  Gamepad2,
  Gauge,
  Globe,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import type {
  FpsConfig,
  InstalledMod,
  JavaSettings,
  MinecraftInstance,
  ModLoader,
  NavView,
  NewsItem,
  PlayerAccount,
  SavedServer,
} from '../types';
import {
  formatBytes,
  getAccountTypeLabel,
  getVersionEraTitle,
  LOADER_LABELS,
  NEWS_ITEMS,
  STARTER_MODPACKS,
} from '../lib/constants';
import { TRANSLATIONS, type LanguageCode } from '../lib/i18n';
import { fetchProjectVersions } from '../lib/api';
import { analyzeInstanceHealth } from '../lib/modAnalyzer';
import {
  formatAutoFpsSummary,
  installModPackBySlugs,
  installModrinthSlugForInstance,
  runAutoFpsOptimize,
  type AutoFpsProgress,
} from '../lib/fpsOptimizer';
import type { LaunchState } from '../lib/tauriBridge';
import { LaunchProgressBar } from './LaunchProgressBar';
import { SafeImage } from './SafeImage';

interface HomeViewProps {
  instances: MinecraftInstance[];
  activeInstance: MinecraftInstance;
  javaSettings: JavaSettings;
  fpsConfig: FpsConfig;
  activeAccount: PlayerAccount;
  servers: SavedServer[];
  lang: LanguageCode;
  readNewsIds: string[];
  onMarkNewsRead: (id: string) => void;
  onMarkAllNewsRead: () => void;
  onSelectInstance: (id: string) => void;
  onNavigate: (view: NavView) => void;
  onToggleMod: (instanceId: string, modId: string) => void;
  onRemoveMod: (instanceId: string, modId: string) => void;
  onInstallMod: (instanceId: string, mod: InstalledMod) => void;
  onSwitchLoader: (instanceId: string, loader: Exclude<ModLoader, 'vanilla'>) => void;
  onSetAllModsEnabled: (instanceId: string, enabled: boolean) => void;
  onFixJavaTarget: (javaTarget: '25' | '21' | '17' | '8') => void;
  onUpdateInstanceRam: (instanceId: string, ramMb: number) => void;
  onOpenCrashAnalyzer: () => void;
  newerPatchVersion?: string | null;
  onOpenUpdater: () => void;
  launchState: LaunchState;
  isGameRunning?: boolean;
  onLaunchInstance: (instance: MinecraftInstance, quickPlayServer?: string) => void;
  onCancelLaunch: () => void;
  onOpenMinecraftDir: () => void;
  onOpenManualJava: () => void;
  onDismissLaunchState: () => void;
}

export function HomeView({
  instances,
  activeInstance,
  javaSettings,
  fpsConfig,
  activeAccount,
  servers,
  lang,
  readNewsIds,
  onMarkNewsRead,
  onMarkAllNewsRead,
  onSelectInstance,
  onNavigate,
  onToggleMod,
  onRemoveMod,
  onInstallMod,
  onSwitchLoader,
  onSetAllModsEnabled,
  onFixJavaTarget,
  onUpdateInstanceRam,
  onOpenCrashAnalyzer,
  newerPatchVersion,
  onOpenUpdater,
  launchState,
  isGameRunning = false,
  onLaunchInstance,
  onCancelLaunch,
  onOpenMinecraftDir,
  onOpenManualJava,
  onDismissLaunchState,
}: HomeViewProps) {
  const t = TRANSLATIONS[lang];
  const [quickPlayServer, setQuickPlayServer] = useState<string>(() => {
    try {
      return localStorage.getItem('opsidian_quick_play_server_v1') || '';
    } catch {
      return '';
    }
  });
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);
  const [installingPackId, setInstallingPackId] = useState<string | null>(null);
  const [installedPackIds, setInstalledPackIds] = useState<string[]>([]);
  const [fixingIssueId, setFixingIssueId] = useState<string | null>(null);
  const [autoFpsRunning, setAutoFpsRunning] = useState(false);
  const [autoFpsProgress, setAutoFpsProgress] = useState<AutoFpsProgress | null>(null);
  const [statusNotice, setStatusNotice] = useState('');
  const [ramPanelOpen, setRamPanelOpen] = useState(false);
  const [modFilter, setModFilter] = useState('');
  const [checkingUpdates, setCheckingUpdates] = useState(false);
  const [updatingAll, setUpdatingAll] = useState(false);
  const [copiedModList, setCopiedModList] = useState(false);
  const [availableUpdates, setAvailableUpdates] = useState<
    Record<string, { versionId: string; versionNumber: string; fileName: string; downloadUrl: string; fileSize: number; sha1?: string; sha512?: string }>
  >({});

  const handleCopyModList = async () => {
    if (activeInstance.mods.length === 0) return;
    const lines = [
      `**${activeInstance.name}** (MC ${activeInstance.mcVersion} · ${LOADER_LABELS[activeInstance.loader]} · ${activeInstance.mods.length} mod)`,
      ...activeInstance.mods.map(
        (m) => `- [${m.enabled ? 'x' : ' '}] ${m.title} (${m.versionNumber || m.fileName})${m.websiteUrl ? ` — ${m.websiteUrl}` : ''}`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedModList(true);
      setStatusNotice(`Đã sao chép danh sách ${activeInstance.mods.length} mod (định dạng Markdown).`);
      setTimeout(() => setCopiedModList(false), 1800);
    } catch {
      // ignore
    }
  };

  const unreadNewsCount = NEWS_ITEMS.filter((n) => !readNewsIds.includes(n.id)).length;

  const enabledModsCount = activeInstance.mods.filter((m) => m.enabled).length;
  const healthIssues = analyzeInstanceHealth(activeInstance, javaSettings);
  const updateCount = Object.keys(availableUpdates).length;
  const filteredMods = activeInstance.mods.filter((m) => {
    const q = modFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      m.title.toLowerCase().includes(q) ||
      m.author.toLowerCase().includes(q) ||
      m.fileName.toLowerCase().includes(q)
    );
  });

  const handleInstallPack = async (packId: string) => {
    const pack = STARTER_MODPACKS.find((p) => p.id === packId);
    if (!pack || installingPackId) return;
    setInstallingPackId(packId);
    setStatusNotice(`Đang cài đặt ${pack.title} cho Minecraft ${activeInstance.mcVersion}...`);
    try {
      const result = await installModPackBySlugs(activeInstance, pack.slugs, {
        onSwitchLoader,
        onInstallMod,
        onProgress: (p) => {
          if (p.phase === 'scanning' && p.currentModTitle) {
            setStatusNotice(
              `Đang cài ${pack.title} (${p.current}/${p.total}): ${p.currentModTitle}...`
            );
          }
        },
      });
      setInstalledPackIds((prev) => (prev.includes(packId) ? prev : [...prev, packId]));
      const totalReady = result.added.length + result.skippedExisting.length;
      const fallbackNote =
        result.fallbackMatched.length > 0
          ? ` (${result.fallbackMatched.length} mod dùng bản tương thích gần nhất)`
          : '';
      const switchNote = result.switchedFromVanilla
        ? ' · Đã tự chuyển Vanilla → Fabric'
        : '';
      setStatusNotice(
        `Đã cài thành công ${pack.title}: ${result.added.length} mod mới (${totalReady}/${result.total} mod sẵn sàng)${fallbackNote}${switchNote}.`
      );
    } catch {
      setStatusNotice(`Không thể kết nối máy chủ Modrinth để cài ${pack.title}, vui lòng thử lại.`);
    } finally {
      setInstallingPackId(null);
    }
  };

  const handleFixIssue = async (issueId: string) => {
    const issue = healthIssues.find((i) => i.id === issueId);
    if (!issue) return;
    if (issue.actionType === 'fix_java' && issue.targetJava) {
      onFixJavaTarget(issue.targetJava);
      setStatusNotice(`Đã tự động đổi sang Java ${issue.targetJava}.`);
      return;
    }
    if (issue.actionType === 'install_mod' && issue.modSlug && issue.modTitle) {
      setFixingIssueId(issueId);
      try {
        const res = await installModrinthSlugForInstance(
          activeInstance,
          issue.modSlug,
          issue.modTitle,
          { onSwitchLoader, onInstallMod }
        );
        setStatusNotice(
          res.ok
            ? `Đã tự động cài ${issue.modTitle}${res.usedFallbackVersion && res.matchedMcVersion ? ` (bản tương thích MC ${res.matchedMcVersion})` : ''}.`
            : `Chưa tìm thấy ${issue.modTitle} tương thích nhánh ${activeInstance.mcVersion}.`
        );
      } catch {
        setStatusNotice(`Không thể cài ${issue.modTitle} lúc này.`);
      } finally {
        setFixingIssueId(null);
      }
    }
  };

  const handleCheckUpdates = async () => {
    const modrinthMods = activeInstance.mods.filter((m) => m.source === 'modrinth' && m.projectId);
    if (modrinthMods.length === 0) {
      setStatusNotice('Chưa có mod Modrinth nào để kiểm tra cập nhật.');
      return;
    }
    setCheckingUpdates(true);
    setStatusNotice(`Đang kiểm tra cập nhật cho ${modrinthMods.length} mod Modrinth...`);
    const found: typeof availableUpdates = {};
    const loader = activeInstance.loader === 'vanilla' ? undefined : activeInstance.loader;
    for (const mod of modrinthMods.slice(0, 20)) {
      try {
        const versions = await fetchProjectVersions(
          'modrinth',
          mod.projectId,
          activeInstance.mcVersion,
          loader
        );
        const latest = versions[0];
        if (latest && latest.id && latest.id !== mod.versionId && latest.versionNumber !== mod.versionNumber) {
          found[mod.projectId] = {
            versionId: latest.id,
            versionNumber: latest.versionNumber,
            fileName: latest.fileName,
            downloadUrl: latest.downloadUrl,
            fileSize: latest.fileSize,
            sha1: latest.sha1,
            sha512: latest.sha512,
          };
        }
      } catch {
        // skip failed mod lookup
      }
    }
    setAvailableUpdates(found);
    setCheckingUpdates(false);
    const total = Object.keys(found).length;
    setStatusNotice(
      total > 0
        ? `Phát hiện ${total} mod có phiên bản mới tương thích với MC ${activeInstance.mcVersion}.`
        : `Tất cả ${modrinthMods.length} mod Modrinth đều đã ở bản mới nhất cho MC ${activeInstance.mcVersion}.`
    );
  };

  const handleApplyAllUpdates = () => {
    const entries = Object.entries(availableUpdates);
    if (entries.length === 0) return;
    setUpdatingAll(true);
    let updated = 0;
    for (const [projectId, latest] of entries) {
      const existing = activeInstance.mods.find((m) => m.projectId === projectId);
      if (!existing) continue;
      onInstallMod(activeInstance.id, {
        ...existing,
        id: `modrinth:${projectId}:${latest.versionId}`,
        versionId: latest.versionId,
        versionNumber: latest.versionNumber,
        fileName: latest.fileName,
        downloadUrl: latest.downloadUrl,
        fileSize: latest.fileSize,
        sha1: latest.sha1,
        sha512: latest.sha512,
        installedAt: new Date().toISOString(),
      });
      updated++;
    }
    setAvailableUpdates({});
    setUpdatingAll(false);
    setStatusNotice(`Đã cập nhật ${updated} mod lên phiên bản mới nhất.`);
  };

  const handleAutoOptimizeFps = async () => {
    if (autoFpsRunning) return;
    setAutoFpsRunning(true);
    setStatusNotice('');
    try {
      const result = await runAutoFpsOptimize(activeInstance, {
        onSwitchLoader,
        onInstallMod,
        onProgress: (p) => setAutoFpsProgress(p),
      });
      setStatusNotice(formatAutoFpsSummary(result));
    } catch {
      setStatusNotice('Không thể tự động tối ưu FPS từ Modrinth lúc này.');
    } finally {
      setAutoFpsRunning(false);
    }
  };

  return (
    <div className="space-y-8 animate-ops-enter">
      {/* Opsidian Client Cinematic Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-[#24303c] bg-[#0f1317] min-h-[360px] flex items-end group">
        <SafeImage
          src={activeInstance.coverImage}
          alt={activeInstance.name}
          className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          fallbackClassName="absolute inset-0 h-full w-full"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#07090b] via-[#07090b]/68 to-[#07090b]/25"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#07090b]/94 via-[#07090b]/58 to-violet-950/20"
        />

        <div className="relative z-10 w-full p-6 sm:p-8 lg:p-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#c0d1d4] tabular-nums">
              <span>{getVersionEraTitle(activeInstance.mcVersion)}</span>
              <span aria-hidden="true">·</span>
              <span>{activeInstance.name}</span>
              <span aria-hidden="true">·</span>
              <span>MC {activeInstance.mcVersion}</span>
              <span aria-hidden="true">·</span>
              <span>{LOADER_LABELS[activeInstance.loader]}</span>
              <span aria-hidden="true">·</span>
              <span>
                {activeAccount.username} ({getAccountTypeLabel(activeAccount.type)})
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white text-balance leading-[1.08]">
              Opsidian Client
            </h1>

            <p className="text-sm sm:text-base text-[#cbd8da] max-w-xl leading-relaxed">
              {t.heroTagline}
            </p>

            {/* Lunar Client-inspired Quick Play Server Selector */}
            {servers.length > 0 && (
              <div className="inline-flex items-center gap-2 rounded-lg border border-[#2a3846] bg-[#0b1016]/85 backdrop-blur-sm px-2.5 py-1.5 text-xs text-[#cfe0e2] max-w-full">
                <Globe className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                <span className="text-[#8ba2a8] whitespace-nowrap">{t.ui.quickPlay}</span>
                <select
                  aria-label="Chọn máy chủ tự động vào khi nhấn PLAY"
                  value={quickPlayServer}
                  onChange={(e) => {
                    const next = e.target.value;
                    setQuickPlayServer(next);
                    try {
                      localStorage.setItem('opsidian_quick_play_server_v1', next);
                    } catch {
                      // ignore
                    }
                  }}
                  className="bg-transparent text-xs font-medium text-white focus:outline-none max-w-[200px] sm:max-w-[240px] cursor-pointer"
                >
                  <option value="" className="bg-[#0e141a] text-[#dce7e8]">
                    {t.ui.openMainLobby}
                  </option>
                  {servers.map((srv) => (
                    <option key={srv.id} value={srv.address} className="bg-[#0e141a] text-white">
                      {srv.name} ({srv.address})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 min-w-0 justify-start lg:justify-end">
            <button
              type="button"
              onClick={() => onNavigate('modules')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#141922]/90 hover:bg-[#1e2634] border border-[#2f3d4d] text-sm font-medium text-[#eef4f3] transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-4 w-4 text-emerald-400" />
              <span>{t.common.modules}</span>
            </button>

            <button
              type="button"
              onClick={onOpenCrashAnalyzer}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#141922]/90 hover:bg-[#1e2634] border border-[#2f3d4d] text-sm font-medium text-[#eef4f3] transition-colors whitespace-nowrap shrink-0"
            >
              <Wrench className="h-4 w-4 text-amber-400" />
              <span>{t.common.crashFix}</span>
            </button>

            <button
              type="button"
              onClick={handleAutoOptimizeFps}
              disabled={autoFpsRunning}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#141922]/90 hover:bg-[#1e2634] disabled:opacity-75 border border-[#2f3d4d] text-sm font-medium text-[#eef4f3] transition-colors whitespace-nowrap shrink-0"
              title={`Tự động tải mod tăng FPS tương thích MC ${activeInstance.mcVersion} (${LOADER_LABELS[activeInstance.loader === 'vanilla' ? 'fabric' : activeInstance.loader]}) từ Modrinth`}
            >
              {autoFpsRunning ? (
                <Loader2 className="h-4 w-4 text-violet-400 animate-spin" />
              ) : (
                <Gauge className="h-4 w-4 text-violet-400" />
              )}
              <span>
                {autoFpsRunning && autoFpsProgress
                  ? `${autoFpsProgress.current}/${autoFpsProgress.total} mod...`
                  : t.common.fpsBoost}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenUpdater}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                newerPatchVersion
                  ? 'bg-emerald-500/18 hover:bg-emerald-500/28 border-emerald-400/50 text-emerald-200'
                  : 'bg-[#141922]/90 hover:bg-[#1e2634] border-[#2f3d4d] text-[#eef4f3]'
              }`}
            >
              <ArrowUpCircle className="h-4 w-4 text-emerald-400" />
              <span>{newerPatchVersion ? `${t.ui.update} ${newerPatchVersion}` : t.ui.update}</span>
            </button>

            {launchState.active && !isGameRunning ? (
              <div className="inline-flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled
                  title={t.launch.waitingWindow}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-500/20 border border-emerald-400/45 text-sm font-extrabold tracking-wide text-emerald-200 cursor-wait whitespace-nowrap shrink-0"
                >
                  <Loader2 className="h-4 w-4 animate-spin text-emerald-300" />
                  <span>{t.launch.loadingBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={onCancelLaunch}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/55 text-sm font-bold text-rose-200 transition-colors whitespace-nowrap shrink-0"
                >
                  <X className="h-4 w-4" />
                  <span>{t.launch.cancelBtn}</span>
                </button>
              </div>
            ) : isGameRunning ? (
              <button
                type="button"
                disabled
                title={t.launch.runningTooltip}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-emerald-500/20 border border-emerald-400/55 text-sm font-extrabold tracking-wide text-emerald-200 cursor-default whitespace-nowrap shrink-0"
              >
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <span>{t.launch.runningBtn}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onLaunchInstance(activeInstance, quickPlayServer || undefined)}
                className="ops-cta-sheen inline-flex items-center gap-2 px-7 py-2.5 rounded-lg bg-gradient-to-r from-emerald-500 to-emerald-400 hover:from-emerald-400 hover:to-teal-300 text-sm font-extrabold tracking-wide text-[#061510] transition-all whitespace-nowrap shrink-0"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{t.common.play}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('gameui')}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg bg-[#0d1218]/90 hover:bg-[#19212c] border border-[#2a3848] text-xs font-semibold text-[#c5d6d9] transition-colors whitespace-nowrap shrink-0"
              title="Xem trước giao diện Vanilla, hiệu ứng kiếm & cosmetic trong Client"
            >
              <Gamepad2 className="h-3.5 w-3.5 text-emerald-400" />
              <span>{t.ui.demoMode}</span>
            </button>
          </div>
        </div>
      </section>

      <LaunchProgressBar
        state={launchState}
        lang={lang}
        onOpenMinecraftDir={onOpenMinecraftDir}
        onOpenJavaSettings={onOpenManualJava}
        onOpenDemoMode={() => onNavigate('gameui')}
        onCancelLaunch={onCancelLaunch}
        onDismiss={onDismissLaunchState}
      />

      {autoFpsRunning && autoFpsProgress && (
        <div className="rounded-xl border border-violet-500/35 bg-violet-500/10 p-4 space-y-2.5 animate-ops-enter">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-2 font-semibold text-violet-200">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-violet-400" />
              <span>
                {autoFpsProgress.switchedFromVanilla
                  ? `Đã chuyển Vanilla → Fabric · `
                  : ''}
                Đang lọc Modrinth cho MC {autoFpsProgress.mcVersion} ({LOADER_LABELS[autoFpsProgress.targetLoader]})
                {autoFpsProgress.currentModTitle ? ` — ${autoFpsProgress.currentModTitle}` : ''}
              </span>
            </span>
            <span className="font-mono text-violet-300 tabular-nums">
              {autoFpsProgress.current}/{autoFpsProgress.total} · +{autoFpsProgress.added.length} mod
            </span>
          </div>
          <div className="h-2 rounded-full bg-black/40 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-violet-500 to-emerald-400 transition-all duration-300"
              style={{
                width: `${Math.round((autoFpsProgress.current / Math.max(1, autoFpsProgress.total)) * 100)}%`,
              }}
            />
          </div>
        </div>
      )}

      {statusNotice && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200 animate-ops-enter">
          <span>{statusNotice}</span>
          {autoFpsProgress?.phase === 'done' && (
            <button
              type="button"
              onClick={() => onNavigate('fps')}
              className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 px-3 py-1 text-xs font-semibold text-emerald-200 whitespace-nowrap"
            >
              <Gauge className="h-3.5 w-3.5" />
              <span>{t.ui.openFpsTuning}</span>
            </button>
          )}
        </div>
      )}

      {/* Smart Health Check Alerts */}
      {healthIssues.length > 0 && (
        <section className="space-y-2.5">
          {healthIssues.slice(0, 3).map((issue) => (
            <div
              key={issue.id}
              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border px-4 py-3.5 ${
                issue.severity === 'error'
                  ? 'border-rose-500/35 bg-rose-500/10'
                  : issue.severity === 'warning'
                    ? 'border-amber-500/35 bg-amber-500/10'
                    : 'border-violet-500/30 bg-violet-500/8'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <AlertTriangle
                  className={`h-4.5 w-4.5 mt-0.5 shrink-0 ${
                    issue.severity === 'error'
                      ? 'text-rose-400'
                      : issue.severity === 'warning'
                        ? 'text-amber-400'
                        : 'text-violet-400'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#f0f4f3]">
                    {issue.title}
                  </div>
                  <div className="text-xs text-[#b7c5c8]">{issue.description}</div>
                </div>
              </div>

              {issue.actionLabel && (
                <button
                  type="button"
                  disabled={fixingIssueId === issue.id}
                  onClick={() => void handleFixIssue(issue.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#11171f] hover:bg-[#1b2430] border border-[#2f3d4c] text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
                >
                  {fixingIssueId === issue.id && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>{issue.actionLabel}</span>
                </button>
              )}
            </div>
          ))}
        </section>
      )}

      {/* Metrics Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-[#202831] rounded-xl bg-[#0f1317] divide-y lg:divide-y-0 lg:divide-x divide-[#1f2731]">
        <div className="p-5">
          <div className="text-xs text-[#869ba0]">{t.metrics.version}</div>
          <div className="mt-1 font-mono text-xl font-semibold text-[#f0f4f3] tabular-nums">
            {activeInstance.mcVersion}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-[#869ba0]">{t.metrics.fpsProfile}</div>
          <div className="mt-1 font-display text-xl font-semibold text-emerald-400">
            {fpsConfig.maxFps >= 260 ? 'MAX' : `${fpsConfig.maxFps} FPS`}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-[#869ba0]">{t.metrics.activeMods}</div>
          <div className="mt-1 font-mono text-xl font-semibold text-[#f0f4f3] tabular-nums">
            {enabledModsCount}
            <span className="text-sm font-normal text-[#74888d]">
              {' '}/ {activeInstance.mods.length}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setRamPanelOpen((prev) => !prev)}
          className={`p-5 text-left transition-colors hover:bg-[#151b22] ${
            ramPanelOpen ? 'bg-[#151b22]' : ''
          }`}
          title="Bấm để chỉnh lượng RAM cấp cho client"
        >
          <div className="flex items-center justify-between gap-2 text-xs text-[#869ba0]">
            <span>{t.metrics.ramJava}</span>
            <span className="text-[11px] font-medium text-violet-300">
              {ramPanelOpen ? t.ui.close : t.ui.editRam}
            </span>
          </div>
          <div className="mt-1 font-mono text-xl font-semibold text-violet-300 tabular-nums">
            {(activeInstance.ramMb / 1024).toFixed(1)}G · J{javaSettings.javaTarget}
          </div>
        </button>
      </section>

      {ramPanelOpen && (
        <section className="rounded-xl border border-violet-500/35 bg-[#0f1317] p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-semibold text-[#f0f4f3]">
                Giới hạn RAM cho <span className="text-violet-300">{activeInstance.name}</span>
              </div>
              <div className="text-xs text-[#869ba0]">
                Áp dụng trực tiếp khi mở game (-Xms{Math.min(javaSettings.minRamMb, activeInstance.ramMb)}M / -Xmx{activeInstance.ramMb}M).
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1024}
                max={32768}
                step={256}
                value={activeInstance.ramMb}
                onChange={(e) => {
                  const raw = Number(e.target.value);
                  if (!Number.isFinite(raw)) return;
                  onUpdateInstanceRam(activeInstance.id, Math.max(1024, Math.min(32768, raw)));
                }}
                aria-label="RAM tối đa (MB)"
                className="w-24 rounded-lg border border-[#2a3644] bg-[#090c10] px-2.5 py-1.5 font-mono text-xs text-white text-right tabular-nums focus:border-emerald-500 focus:outline-none"
              />
              <span className="text-xs font-mono text-[#94a8ad]">MB ({(activeInstance.ramMb / 1024).toFixed(1)} GB)</span>
            </div>
          </div>

          <input
            type="range"
            min={1024}
            max={24576}
            step={512}
            value={Math.min(24576, activeInstance.ramMb)}
            onChange={(e) => onUpdateInstanceRam(activeInstance.id, Number(e.target.value))}
            className="w-full emerald-slider"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {[2, 4, 6, 8, 12, 16].map((gb) => {
                const mb = gb * 1024;
                const active = activeInstance.ramMb === mb;
                return (
                  <button
                    key={gb}
                    type="button"
                    onClick={() => onUpdateInstanceRam(activeInstance.id, mb)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-mono font-semibold transition-colors ${
                      active
                        ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                        : 'border-[#25313e] bg-[#141a21] text-[#b8c7c9] hover:border-[#394b5e] hover:text-white'
                    }`}
                  >
                    {gb} GB
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('java')}
              className="text-xs font-medium text-emerald-300 hover:text-emerald-200"
            >
              Mở cài đặt Java &amp; RAM chi tiết →
            </button>
          </div>
          {activeInstance.ramMb < 2048 && (
            <p className="text-xs text-amber-300">
              Lưu ý: RAM dưới 2 GB có thể gây giật hoặc văng game (OutOfMemory) khi cài nhiều mod.
            </p>
          )}
          {activeInstance.ramMb > 12288 && (
            <p className="text-xs text-amber-300">
              Lưu ý: trên 12 GB chỉ nên dùng cho gói mod rất nặng hoặc shader độ phân giải cao.
            </p>
          )}
        </section>
      )}

      {/* Latest News Section */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-[#f0f4f3]">
            {t.ui.latestNews}{' '}
            {unreadNewsCount > 0 && (
              <span className="text-sm font-medium text-[#8ba1a6] tabular-nums">
                ({unreadNewsCount} {t.ui.unread})
              </span>
            )}
          </h2>
          {unreadNewsCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllNewsRead}
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300 transition-colors"
            >
              {t.ui.markAllRead}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {NEWS_ITEMS.map((item) => {
            const isUnread = !readNewsIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onMarkNewsRead(item.id);
                  setSelectedNews(item);
                }}
                className="ops-card-hover group relative overflow-hidden rounded-2xl border border-[#24303e] hover:border-emerald-500/45 bg-[#0f1317] aspect-[16/7.5] min-h-[168px] text-left flex items-end p-5"
              >
                <SafeImage
                  src={item.image}
                  alt={item.title}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  fallbackClassName="absolute inset-0 h-full w-full"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#05080b]/95 via-[#070b10]/60 to-[#070b10]/20"
                />
                {isUnread && (
                  <span
                    aria-label="Chưa đọc"
                    className="absolute top-3 left-3 h-3.5 w-3.5 rounded-full bg-emerald-400 ring-4 ring-emerald-400/20"
                  />
                )}
                <div className="relative z-10 flex items-end justify-between gap-4 w-full">
                  <div className="space-y-1 max-w-md">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-300">
                      {item.badge} · {item.date}
                    </div>
                    <h3 className="font-display text-lg sm:text-xl font-extrabold text-white leading-tight">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[#cbd8da] line-clamp-2">
                      {item.summary}
                    </p>
                  </div>
                  <span className="h-8 w-8 rounded-full bg-white text-[#07100c] flex items-center justify-center shrink-0 transition-transform group-hover:translate-x-0.5">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* News Reader Modal */}
      {selectedNews && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl rounded-2xl border border-[#283544] bg-[#0f1317] overflow-hidden animate-ops-modal">
            <div className="relative h-48 overflow-hidden bg-[#0a0d11]">
              <SafeImage
                src={selectedNews.image}
                alt={selectedNews.title}
                className="h-full w-full object-cover"
                fallbackClassName="h-full w-full"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0f1317] via-[#0f1317]/40 to-transparent" />
              <button
                type="button"
                onClick={() => setSelectedNews(null)}
                aria-label="Đóng"
                className="absolute top-3 right-3 h-8 w-8 rounded-lg bg-black/65 hover:bg-black text-white flex items-center justify-center"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-1">
                <div className="text-[11px] font-bold uppercase tracking-widest text-emerald-400">
                  {selectedNews.badge} · {selectedNews.date}
                </div>
                <h2 className="font-display text-2xl font-bold text-white">
                  {selectedNews.title}
                </h2>
              </div>
              <p className="text-sm text-[#c6d5d7] leading-relaxed">
                {selectedNews.content}
              </p>
              <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#1d2732]">
                <button
                  type="button"
                  onClick={() => setSelectedNews(null)}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-[#9eb2b6] hover:text-white hover:bg-[#1a222b]"
                >
                  Đóng
                </button>
                {selectedNews.actionView && (
                  <button
                    type="button"
                    onClick={() => {
                      const dest = selectedNews.actionView!;
                      setSelectedNews(null);
                      onNavigate(dest);
                    }}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-xs font-bold text-[#061510]"
                  >
                    <span>{selectedNews.actionLabel || 'Mở ngay'}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* One-Click Starter Modpacks */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-xl font-semibold text-[#f0f4f3]">
            {t.ui.quickModpacks}
          </h2>
          <span className="text-xs text-[#80959a]">
            {t.ui.autoMatchMc} {activeInstance.mcVersion}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {STARTER_MODPACKS.map((pack) => {
            const busy = installingPackId === pack.id;
            const allPresent = pack.slugs.every((s) =>
              activeInstance.mods.some(
                (m) => (m.slug || m.projectId || '').toLowerCase() === s.slug.toLowerCase()
              )
            );
            const done = installedPackIds.includes(pack.id) || allPresent;
            return (
              <div
                key={pack.id}
                className="ops-card-hover flex flex-col justify-between gap-4 rounded-xl border border-[#202831] bg-[#0f1317] p-5"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-emerald-400" />
                    <h3 className="font-display text-base font-semibold text-[#f0f4f3]">
                      {pack.title}
                    </h3>
                  </div>
                  <p className="text-xs text-[#8da1a6] leading-relaxed">
                    {pack.description}
                  </p>
                  <div className="text-[11px] font-mono text-[#73878c] tabular-nums">
                    {pack.slugs.length} mod tuyển chọn từ Modrinth
                  </div>
                </div>

                <button
                  type="button"
                  disabled={Boolean(installingPackId)}
                  onClick={() => void handleInstallPack(pack.id)}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-60 ${
                    done && !busy
                      ? 'bg-emerald-500/20 border border-emerald-500/45 text-emerald-300 hover:bg-emerald-500/30'
                      : 'bg-[#18222a] hover:bg-emerald-500 hover:text-[#061510] text-[#f0f4f3]'
                  }`}
                >
                  {busy ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>{t.ui.installing}</span>
                    </>
                  ) : done ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>{t.ui.installed}</span>
                    </>
                  ) : (
                    <>
                      <Download className="h-3.5 w-3.5" />
                      <span>{t.ui.installNow}</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Active Version Quick Card (full poster grid lives in dedicated Phiên bản tab) */}
      <section className="rounded-xl border border-[#202831] bg-[#0f1317] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="h-20 w-16 rounded-lg overflow-hidden border border-emerald-500/50 bg-[#090d11] shrink-0">
            <SafeImage
              src={activeInstance.coverImage}
              alt={activeInstance.name}
              className="h-full w-full object-cover"
              fallbackClassName="h-full w-full"
            />
          </div>
          <div className="min-w-0 space-y-1">
            <div className="text-xs text-[#7f9499]">{t.common.activeVersion}</div>
            <div className="font-display text-lg font-bold text-[#f0f4f3] truncate">
              {activeInstance.name}
            </div>
            <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#91a6ab] tabular-nums">
              <span>{getVersionEraTitle(activeInstance.mcVersion)}</span>
              <span aria-hidden="true">·</span>
              <span>{LOADER_LABELS[activeInstance.loader]}</span>
              <span aria-hidden="true">·</span>
              <span>{instances.length}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('instances')}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#162028] hover:bg-emerald-500 hover:text-[#061510] border border-[#2b3b48] text-sm font-semibold text-[#eaf1f0] transition-colors whitespace-nowrap shrink-0"
        >
          <span>{t.common.switchVersion}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </section>

      {/* Active Profile Mods */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold text-[#f0f4f3]">
            Mod trong {activeInstance.name}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            {activeInstance.mods.length > 0 && (
              <>
                <button
                  type="button"
                  disabled={checkingUpdates}
                  onClick={() => void handleCheckUpdates()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#141920] hover:bg-[#1c232d] border border-[#242f3b] text-xs font-medium text-[#d8e6e8] transition-colors whitespace-nowrap shrink-0"
                >
                  <RefreshCw className={`h-3.5 w-3.5 text-emerald-400 ${checkingUpdates ? 'animate-spin' : ''}`} />
                  <span>{checkingUpdates ? t.ui.checking : t.ui.checkUpdates}</span>
                </button>
                {updateCount > 0 && (
                  <button
                    type="button"
                    disabled={updatingAll}
                    onClick={handleApplyAllUpdates}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-xs font-semibold text-[#061510] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{t.ui.updateAll} ({updateCount})</span>
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#141920] hover:bg-[#1c232d] border border-[#242f3b] text-xs font-medium text-[#f0f4f3] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{t.ui.addMod}</span>
            </button>
          </div>
        </div>

        {activeInstance.mods.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#70858b]" />
              <input
                type="text"
                value={modFilter}
                onChange={(e) => setModFilter(e.target.value)}
                placeholder={t.ui.filterMods}
                className="w-full rounded-lg border border-[#202831] bg-[#0f1317] pl-9 pr-3 py-2 text-xs text-[#f0f4f3] placeholder:text-[#5c6f75] focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => void handleCopyModList()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#202831] bg-[#0f1317] hover:bg-[#17222b] text-[#b4c8ca] hover:text-emerald-300 transition-colors whitespace-nowrap"
              >
                {copiedModList ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copiedModList ? t.ui.copiedList : t.ui.copyList}</span>
              </button>
              <button
                type="button"
                onClick={() => onSetAllModsEnabled(activeInstance.id, true)}
                className="px-2.5 py-1.5 rounded-md border border-[#202831] bg-[#0f1317] hover:bg-[#17222b] text-[#b4c8ca] hover:text-emerald-400 transition-colors whitespace-nowrap"
              >
                {t.ui.enableAll}
              </button>
              <button
                type="button"
                onClick={() => onSetAllModsEnabled(activeInstance.id, false)}
                className="px-2.5 py-1.5 rounded-md border border-[#202831] bg-[#0f1317] hover:bg-[#17222b] text-[#b4c8ca] hover:text-white transition-colors whitespace-nowrap"
              >
                {t.ui.disableAll}
              </button>
            </div>
          </div>
        )}

        {activeInstance.mods.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#283340] bg-[#0c1014] p-10 text-center space-y-3">
            <h3 className="font-display text-lg font-semibold text-[#f0f4f3]">
              Hồ sơ chưa có mod
            </h3>
            <p className="text-sm text-[#899ea2] max-w-md mx-auto">
              Chọn 1 trong 3 gói Mod cài nhanh ở trên hoặc tìm trực tiếp trên Modrinth &amp; CurseForge.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('fps')}
                className="ops-cta-sheen inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-sm font-semibold text-[#061510]"
              >
                <Gauge className="h-4 w-4" />
                <span>Cài gói tăng FPS</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('browse')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#161c24] hover:bg-[#1f2833] border border-[#283442] text-sm font-medium text-[#f0f4f3]"
              >
                <Download className="h-4 w-4" />
                <span>Mở kho Mod</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[#202831] bg-[#0f1317]">
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-[#1f2731] text-xs font-medium text-[#80959a]">
                  <th className="py-3 px-4">Mod</th>
                  <th className="py-3 px-4">Nguồn</th>
                  <th className="py-3 px-4">Phiên bản</th>
                  <th className="py-3 px-4 text-right">Dung lượng</th>
                  <th className="py-3 px-4 text-right">Trạng thái</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#192028] text-sm">
                {filteredMods.map((mod) => {
                  const updateInfo = availableUpdates[mod.projectId];
                  return (
                  <tr key={mod.id} className="hover:bg-[#141a20] transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <SafeImage
                          src={mod.iconUrl}
                          alt={mod.title}
                          className="h-9 w-9 rounded-md object-cover shrink-0 bg-[#1a222b]"
                          fallbackClassName="h-9 w-9 rounded-md shrink-0"
                          fallbackLabel={mod.title}
                        />
                        <div className="min-w-0">
                          <div className="font-medium text-[#f0f4f3] truncate max-w-[260px]">
                            {mod.title}
                          </div>
                          <div className="text-xs text-[#7f9499] truncate max-w-[260px]">
                            {mod.author}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#a5b7ba]">
                      {mod.source === 'curseforge' ? 'CurseForge' : 'Modrinth'}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#b8c8cb] tabular-nums">
                      <div>{mod.versionNumber}</div>
                      {updateInfo && (
                        <div className="text-[11px] text-emerald-400">
                          Mới: {updateInfo.versionNumber}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#9db1b5] text-right tabular-nums">
                      {formatBytes(mod.fileSize)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onToggleMod(activeInstance.id, mod.id)}
                        className={`text-xs font-medium px-2.5 py-1 rounded-md transition-colors whitespace-nowrap ${
                          mod.enabled
                            ? 'text-emerald-400 hover:bg-emerald-500/15'
                            : 'text-[#7f9499] hover:bg-[#1c242d]'
                        }`}
                      >
                        {mod.enabled ? 'Đang bật' : 'Đã tắt'}
                      </button>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        {mod.downloadUrl && (
                          <a
                            href={mod.downloadUrl}
                            target="_blank"
                            rel="noreferrer"
                            download={mod.fileName}
                            className="p-2 rounded-md text-[#9eb2b5] hover:text-emerald-400 hover:bg-[#182321]"
                            title="Tải trực tiếp file .jar"
                          >
                            <Download className="h-4 w-4" />
                          </a>
                        )}
                        {mod.websiteUrl && (
                          <a
                            href={mod.websiteUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="p-2 rounded-md text-[#9eb2b5] hover:text-white hover:bg-[#1a222b]"
                            title="Mở trang gốc"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => onRemoveMod(activeInstance.id, mod.id)}
                          className="p-2 rounded-md text-[#9eb2b5] hover:text-rose-400 hover:bg-[#26171a]"
                          title="Gỡ mod"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
