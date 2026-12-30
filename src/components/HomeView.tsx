import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Download,
  ExternalLink,
  Gauge,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Wrench,
  Zap,
} from 'lucide-react';
import type {
  FpsConfig,
  InstalledMod,
  JavaSettings,
  MinecraftInstance,
  NavView,
  PlayerAccount,
} from '../types';
import {
  formatBytes,
  getVersionEraTitle,
  LOADER_LABELS,
  STARTER_MODPACKS,
} from '../lib/constants';
import { TRANSLATIONS, type LanguageCode } from '../lib/i18n';
import { buildModDownloadUrl, fetchProjectVersions } from '../lib/api';
import { analyzeInstanceHealth } from '../lib/modAnalyzer';
import { SafeImage } from './SafeImage';

interface HomeViewProps {
  instances: MinecraftInstance[];
  activeInstance: MinecraftInstance;
  javaSettings: JavaSettings;
  fpsConfig: FpsConfig;
  activeAccount: PlayerAccount;
  lang: LanguageCode;
  onSelectInstance: (id: string) => void;
  onNavigate: (view: NavView) => void;
  onToggleMod: (instanceId: string, modId: string) => void;
  onRemoveMod: (instanceId: string, modId: string) => void;
  onInstallMod: (instanceId: string, mod: InstalledMod) => void;
  onSetAllModsEnabled: (instanceId: string, enabled: boolean) => void;
  onFixJavaTarget: (javaTarget: '21' | '17' | '8') => void;
  onOpenCrashAnalyzer: () => void;
}

export function HomeView({
  instances,
  activeInstance,
  javaSettings,
  fpsConfig,
  activeAccount,
  lang,
  onSelectInstance,
  onNavigate,
  onToggleMod,
  onRemoveMod,
  onInstallMod,
  onSetAllModsEnabled,
  onFixJavaTarget,
  onOpenCrashAnalyzer,
}: HomeViewProps) {
  const t = TRANSLATIONS[lang];
  const [installingPackId, setInstallingPackId] = useState<string | null>(null);
  const [fixingIssueId, setFixingIssueId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState('');
  const [modFilter, setModFilter] = useState('');
  const [checkingUpdates, setCheckingUpdates] = useState(false);
  const [updatingAll, setUpdatingAll] = useState(false);
  const [availableUpdates, setAvailableUpdates] = useState<
    Record<string, { versionId: string; versionNumber: string; fileName: string; downloadUrl: string; fileSize: number; sha1?: string; sha512?: string }>
  >({});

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

  const installBySlug = async (slug: string, title: string) => {
    const loader = activeInstance.loader === 'vanilla' ? 'fabric' : activeInstance.loader;
    const versions = await fetchProjectVersions(
      'modrinth',
      slug,
      activeInstance.mcVersion,
      loader
    );
    const best = versions[0];
    if (!best) return false;
    onInstallMod(activeInstance.id, {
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
    });
    return true;
  };

  const handleInstallPack = async (packId: string) => {
    const pack = STARTER_MODPACKS.find((p) => p.id === packId);
    if (!pack) return;
    setInstallingPackId(packId);
    setStatusNotice(`Đang cài ${pack.title} cho Minecraft ${activeInstance.mcVersion}...`);
    let added = 0;
    for (const mod of pack.slugs) {
      const exists = activeInstance.mods.some((m) => m.slug.toLowerCase() === mod.slug);
      if (exists) continue;
      try {
        const ok = await installBySlug(mod.slug, mod.title);
        if (ok) added++;
      } catch {
        // continue
      }
    }
    setInstallingPackId(null);
    setStatusNotice(`Hoàn tất ${pack.title}: đã thêm mới ${added} mod tương thích.`);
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
        const ok = await installBySlug(issue.modSlug, issue.modTitle);
        setStatusNotice(
          ok
            ? `Đã tự động cài ${issue.modTitle}.`
            : `Chưa tìm thấy ${issue.modTitle} khớp với ${activeInstance.mcVersion}.`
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
                {activeAccount.username} ({activeAccount.type === 'elyby' ? 'Ely.by' : 'Crack'})
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white text-balance leading-[1.08]">
              Opsidian Client
            </h1>

            <p className="text-sm sm:text-base text-[#cbd8da] max-w-xl leading-relaxed">
              {t.heroTagline}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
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
              onClick={() => onNavigate('fps')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#141922]/90 hover:bg-[#1e2634] border border-[#2f3d4d] text-sm font-medium text-[#eef4f3] transition-colors whitespace-nowrap shrink-0"
            >
              <Gauge className="h-4 w-4 text-violet-400" />
              <span>{t.common.fpsBoost}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('gameui')}
              className="ops-cta-sheen inline-flex items-center gap-2 px-7 py-2.5 rounded-lg bg-gradient-to-r from-emerald-500 to-emerald-400 hover:from-emerald-400 hover:to-teal-300 text-sm font-extrabold tracking-wide text-[#061510] transition-all whitespace-nowrap shrink-0"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>{t.common.play}</span>
            </button>
          </div>
        </div>
      </section>

      {statusNotice && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200 animate-ops-enter">
          {statusNotice}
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
        <div className="p-5">
          <div className="text-xs text-[#869ba0]">{t.metrics.ramJava}</div>
          <div className="mt-1 font-mono text-xl font-semibold text-violet-300 tabular-nums">
            {(activeInstance.ramMb / 1024).toFixed(1)}G · J{javaSettings.javaTarget}
          </div>
        </div>
      </section>

      {/* One-Click Starter Modpacks */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-xl font-semibold text-[#f0f4f3]">
            Gói Mod cài nhanh 1 chạm
          </h2>
          <span className="text-xs text-[#80959a]">
            Tự khớp với MC {activeInstance.mcVersion}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {STARTER_MODPACKS.map((pack) => {
            const busy = installingPackId === pack.id;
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
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#18222a] hover:bg-emerald-500 hover:text-[#061510] disabled:opacity-60 text-xs font-semibold text-[#f0f4f3] transition-colors whitespace-nowrap"
                >
                  {busy ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Đang cài...</span>
                    </>
                  ) : (
                    <>
                      <Download className="h-3.5 w-3.5" />
                      <span>Cài ngay vào hồ sơ</span>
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
                  <span>{checkingUpdates ? 'Đang kiểm tra...' : 'Kiểm tra cập nhật'}</span>
                </button>
                {updateCount > 0 && (
                  <button
                    type="button"
                    disabled={updatingAll}
                    onClick={handleApplyAllUpdates}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-xs font-semibold text-[#061510] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Cập nhật tất cả ({updateCount})</span>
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
              <span>Thêm mod</span>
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
                placeholder="Lọc mod trong hồ sơ..."
                className="w-full rounded-lg border border-[#202831] bg-[#0f1317] pl-9 pr-3 py-2 text-xs text-[#f0f4f3] placeholder:text-[#5c6f75] focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => onSetAllModsEnabled(activeInstance.id, true)}
                className="px-2.5 py-1.5 rounded-md border border-[#202831] bg-[#0f1317] hover:bg-[#17222b] text-[#b4c8ca] hover:text-emerald-400 transition-colors whitespace-nowrap"
              >
                Bật tất cả
              </button>
              <button
                type="button"
                onClick={() => onSetAllModsEnabled(activeInstance.id, false)}
                className="px-2.5 py-1.5 rounded-md border border-[#202831] bg-[#0f1317] hover:bg-[#17222b] text-[#b4c8ca] hover:text-white transition-colors whitespace-nowrap"
              >
                Tắt tất cả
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
                            href={buildModDownloadUrl(mod.downloadUrl, mod.fileName)}
                            className="p-2 rounded-md text-[#9eb2b5] hover:text-emerald-400 hover:bg-[#182321]"
                            title="Tải file .jar"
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
