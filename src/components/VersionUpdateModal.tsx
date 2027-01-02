import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  ArrowUpCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  Loader2,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import type { ClientUpdateInfo, InstalledMod, MinecraftInstance } from '../types';
import {
  acknowledgeGithubUpdateBaseline,
  checkClientUpdate,
  compareSemver,
  fetchProjectVersions,
} from '../lib/api';
import {
  isTauriRuntime,
  openExternalUrl,
  selfUpdateAppViaTauri,
  subscribeUpdateProgress,
} from '../lib/tauriBridge';
import {
  APP_VERSION,
  compareMcVersionDesc,
  findNewerPatchInSeries,
  getVersionArtwork,
  getVersionEraTitle,
  LOADER_LABELS,
} from '../lib/constants';
import { SafeImage } from './SafeImage';

interface VersionUpdateModalProps {
  open: boolean;
  initialTab?: 'mc' | 'client';
  instances: MinecraftInstance[];
  targetInstanceId: string;
  mcVersions: string[];
  onClose: () => void;
  onSelectTargetInstance: (id: string) => void;
  onUpgradeInstance: (
    instanceId: string,
    newMcVersion: string,
    updatedMods: InstalledMod[],
    coverImage: string
  ) => void;
  initialClientInfo?: ClientUpdateInfo | null;
  onClientInfoChange?: (info: ClientUpdateInfo | null) => void;
}

export function VersionUpdateModal({
  open,
  initialTab = 'mc',
  instances,
  targetInstanceId,
  mcVersions,
  onClose,
  onSelectTargetInstance,
  onUpgradeInstance,
  initialClientInfo = null,
  onClientInfoChange,
}: VersionUpdateModalProps) {
  const [tab, setTab] = useState<'mc' | 'client'>(initialTab);
  const [selectedVer, setSelectedVer] = useState('');
  const [updateMods, setUpdateMods] = useState(true);
  const [upgrading, setUpgrading] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [progressPct, setProgressPct] = useState(0);
  const [resultMsg, setResultMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Client release update state (always checks nguyenbao23/opsidian-client)
  const [checkingClient, setCheckingClient] = useState(false);
  const [clientInfo, setClientInfo] = useState<ClientUpdateInfo | null>(initialClientInfo);
  const [clientErr, setClientErr] = useState('');
  const [selfUpdating, setSelfUpdating] = useState(false);
  const [selfUpdatePct, setSelfUpdatePct] = useState(0);
  const [selfUpdateMsg, setSelfUpdateMsg] = useState('');
  const inDesktopApp = isTauriRuntime();

  const instance = useMemo(
    () => instances.find((i) => i.id === targetInstanceId) || instances[0],
    [instances, targetInstanceId]
  );

  const newerInSeries = useMemo(
    () => (instance ? findNewerPatchInSeries(instance.mcVersion, mcVersions) : null),
    [instance, mcVersions]
  );

  const latestOverall = mcVersions[0] || '26.4.1';
  const hasNewerOverall =
    instance && compareMcVersionDesc(latestOverall, instance.mcVersion) < 0;

  const versionCmp: -1 | 0 | 1 = useMemo(() => {
    if (!clientInfo) return 0;
    if (
      clientInfo.versionCompare === -1 ||
      clientInfo.versionCompare === 0 ||
      clientInfo.versionCompare === 1
    ) {
      return clientInfo.versionCompare;
    }
    const c = compareSemver(clientInfo.latestVersion, clientInfo.currentVersion || APP_VERSION);
    return c > 0 ? 1 : c < 0 ? -1 : 0;
  }, [clientInfo]);

  const canAutoUpdate = useMemo(() => {
    if (!clientInfo || !clientInfo.downloadUrl) return false;
    if (versionCmp < 0) return false;
    if (typeof clientInfo.canAutoUpdate === 'boolean') {
      return clientInfo.canAutoUpdate && clientInfo.hasUpdate;
    }
    if (versionCmp > 0) return true;
    return Boolean(clientInfo.hasAssetUpdate && clientInfo.isAssetNewer !== false);
  }, [clientInfo, versionCmp]);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setResultMsg('');
      setErrorMsg('');
      setProgressText('');
      setProgressPct(0);
      setClientErr('');
      setSelfUpdating(false);
      setSelfUpdatePct(0);
      setSelfUpdateMsg('');
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!open || !inDesktopApp) return;
    let unsub: (() => void) | undefined;
    subscribeUpdateProgress((evt) => {
      if (typeof evt.progress === 'number') setSelfUpdatePct(evt.progress);
      if (evt.message) setSelfUpdateMsg(evt.message);
      if (evt.stage === 'error') setSelfUpdating(false);
    }).then((fn) => {
      unsub = fn;
    });
    return () => {
      unsub?.();
    };
  }, [open, inDesktopApp]);

  useEffect(() => {
    if (open && initialClientInfo) {
      setClientInfo(initialClientInfo);
    }
  }, [open, initialClientInfo]);

  useEffect(() => {
    if (!open || tab !== 'client' || clientInfo || checkingClient) return;
    let active = true;
    setCheckingClient(true);
    setClientErr('');
    checkClientUpdate(APP_VERSION)
      .then((info) => {
        if (active) {
          setClientInfo(info);
          onClientInfoChange?.(info);
        }
      })
      .catch((err) => {
        if (active) {
          setClientErr(
            typeof err === 'string' && err.trim()
              ? err.trim()
              : err instanceof Error
                ? err.message
                : 'Không thể kiểm tra bản cập nhật.'
          );
        }
      })
      .finally(() => {
        if (active) setCheckingClient(false);
      });
    return () => {
      active = false;
    };
  }, [open, tab]);

  useEffect(() => {
    if (!instance) return;
    if (newerInSeries) {
      setSelectedVer(newerInSeries);
    } else if (hasNewerOverall) {
      setSelectedVer(latestOverall);
    } else {
      setSelectedVer(instance.mcVersion);
    }
  }, [instance, newerInSeries, hasNewerOverall, latestOverall]);

  if (!open || !instance) return null;

  const versionOptions = mcVersions.includes(instance.mcVersion)
    ? mcVersions
    : [instance.mcVersion, ...mcVersions];

  const handleRunMcUpgrade = async () => {
    if (!selectedVer) return;
    setUpgrading(true);
    setResultMsg('');
    setErrorMsg('');
    setProgressPct(8);
    setProgressText(`Đang chuẩn bị cập nhật ${instance.name} sang MC ${selectedVer}...`);

    try {
      let nextMods: InstalledMod[] = instance.mods.map((m) => ({ ...m }));
      let upgradedModsCount = 0;
      let skippedModsCount = 0;

      if (updateMods && nextMods.length > 0) {
        const loader = instance.loader === 'vanilla' ? undefined : instance.loader;
        const modrinthIndexes = nextMods
          .map((m, idx) => ({ m, idx }))
          .filter(({ m }) => m.source === 'modrinth' && Boolean(m.projectId));

        for (let i = 0; i < modrinthIndexes.length; i++) {
          const { m, idx } = modrinthIndexes[i];
          setProgressText(`Đang cập nhật mod (${i + 1}/${modrinthIndexes.length}): ${m.title}...`);
          setProgressPct(Math.round(12 + ((i + 1) / Math.max(1, modrinthIndexes.length)) * 80));
          try {
            const versions = await fetchProjectVersions('modrinth', m.projectId, selectedVer, loader);
            const best = versions[0];
            if (best) {
              nextMods[idx] = {
                ...m,
                id: `modrinth:${m.projectId}:${best.id}`,
                versionId: best.id,
                versionNumber: best.versionNumber,
                fileName: best.fileName,
                downloadUrl: best.downloadUrl,
                fileSize: best.fileSize,
                sha1: best.sha1,
                sha512: best.sha512,
                installedAt: new Date().toISOString(),
              };
              upgradedModsCount++;
            } else {
              skippedModsCount++;
            }
          } catch {
            skippedModsCount++;
          }
        }
      }

      const nextCover = getVersionArtwork(selectedVer);
      onUpgradeInstance(instance.id, selectedVer, nextMods, nextCover);
      setProgressPct(100);
      setProgressText('Hoàn tất cập nhật!');
      setResultMsg(
        updateMods && instance.mods.length > 0
          ? `Đã cập nhật "${instance.name}" sang Minecraft ${selectedVer} · Tự động cập nhật ${upgradedModsCount} mod tương thích${skippedModsCount > 0 ? ` (${skippedModsCount} mod giữ nguyên do chưa có bản cho ${selectedVer})` : ''}.`
          : `Đã cập nhật "${instance.name}" sang Minecraft ${selectedVer}.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Cập nhật phiên bản thất bại.');
    } finally {
      setUpgrading(false);
    }
  };

  const handleCheckClient = async () => {
    setCheckingClient(true);
    setClientErr('');
    setClientInfo(null);
    try {
      const info = await checkClientUpdate(APP_VERSION);
      setClientInfo(info);
      onClientInfoChange?.(info);
    } catch (err) {
      setClientErr(
        typeof err === 'string' && err.trim()
          ? err.trim()
          : err instanceof Error
            ? err.message
            : 'Không thể kiểm tra bản cập nhật.'
      );
    } finally {
      setCheckingClient(false);
    }
  };

  const handleAcknowledgeChange = () => {
    if (!clientInfo) return;
    acknowledgeGithubUpdateBaseline(clientInfo);
    const hasNewerTag = versionCmp > 0;
    const updated: ClientUpdateInfo = {
      ...clientInfo,
      hasUpdate: hasNewerTag,
      hasAssetUpdate: false,
      hasRepoCommitUpdate: false,
      versionCompare: versionCmp,
      isAssetNewer: hasNewerTag && Boolean(clientInfo.downloadUrl),
      canAutoUpdate: hasNewerTag && Boolean(clientInfo.downloadUrl),
      changedFiles: [],
      updateReason: hasNewerTag ? 'release' : 'none',
    };
    setClientInfo(updated);
    onClientInfoChange?.(updated);
  };

  const handleSelfUpdateWindows = async () => {
    if (!canAutoUpdate || !clientInfo) {
      setClientErr(
        versionCmp < 0
          ? `Đã chặn tải đè ngược: bản trên GitHub (v${clientInfo?.latestVersion || ''}) cũ hơn phiên bản đang chạy (v${APP_VERSION}).`
          : `Đã là phiên bản mới nhất (v${APP_VERSION}), không cần tải đè lại.`
      );
      return;
    }
    setSelfUpdating(true);
    setClientErr('');
    setSelfUpdatePct(3);
    setSelfUpdateMsg('Đang kết nối GitHub để tải bản cập nhật...');
    try {
      const msg = await selfUpdateAppViaTauri({
        downloadUrl: clientInfo.downloadUrl,
        fileName: clientInfo.downloadFileName,
        version: clientInfo.latestVersion,
        currentVersion: APP_VERSION,
        assetUpdatedAt: clientInfo.assetUpdatedAt,
      });
      acknowledgeGithubUpdateBaseline(clientInfo);
      setSelfUpdatePct(100);
      setSelfUpdateMsg(msg || 'Đang tự động cài đặt và mở lại Opsidian Client...');
    } catch (err) {
      setSelfUpdating(false);
      const rawErr =
        typeof err === 'string' && err.trim()
          ? err.trim()
          : err instanceof Error && err.message.trim()
            ? err.message.trim()
            : '';
      if (/not found/i.test(rawErr) && /self_update_app/i.test(rawErr)) {
        setClientErr(
          'Bản .exe hiện tại trên máy bạn là bản cũ chưa có tính năng tự cập nhật trong app. Đang mở trình duyệt để tải bản .exe mới — từ bản sau nút này sẽ tự động cập nhật hoàn toàn!'
        );
        if (clientInfo?.downloadUrl) {
          void openExternalUrl(clientInfo.downloadUrl);
        }
      } else {
        setClientErr(
          rawErr ||
            'Không thể tự cập nhật trực tiếp. Bạn có thể bấm tải thủ công hoặc cập nhật lại bản cài .exe mới nhất.'
        );
      }
    }
  };

  const handleReloadWebApp = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.update().catch(() => undefined)));
      }
    } catch {
      // ignore
    }
    window.location.reload();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/78 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Cập nhật phiên bản"
    >
      <div className="w-full max-w-xl rounded-2xl border border-[#24313d] bg-[#0e1217] overflow-hidden shadow-2xl animate-ops-modal">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1d2631] bg-[#0b0e12]">
          <div className="flex items-center gap-2.5">
            <ArrowUpCircle className="h-5 w-5 text-emerald-400" />
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-[#f0f4f3]">
                Cập nhật ngay trong Client
              </h2>
              <p className="text-[11px] text-[#7f9499]">
                Opsidian Client v{APP_VERSION} · Nâng cấp Minecraft &amp; Mod hoặc bản cài mới
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8da2a5] hover:text-white hover:bg-[#1a222b]"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#090c10] border border-[#1d252f]">
            <button
              type="button"
              onClick={() => setTab('mc')}
              className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                tab === 'mc'
                  ? 'bg-emerald-500 text-[#061510]'
                  : 'text-[#9ab0b3] hover:text-white'
              }`}
            >
              Phiên bản Minecraft &amp; Mod
            </button>
            <button
              type="button"
              onClick={() => setTab('client')}
              className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                tab === 'client'
                  ? 'bg-violet-500 text-white'
                  : 'text-[#9ab0b3] hover:text-white'
              }`}
            >
              Cập nhật Opsidian Client
            </button>
          </div>
        </div>

        <div className="p-6 space-y-4">
          {tab === 'mc' ? (
            <>
              {/* Instance picker */}
              <div>
                <label className="block text-xs font-medium text-[#9fb2b5] mb-1.5">
                  Chọn hồ sơ muốn cập nhật
                </label>
                <select
                  value={instance.id}
                  onChange={(e) => onSelectTargetInstance(e.target.value)}
                  disabled={upgrading}
                  className="w-full rounded-lg border border-[#26313d] bg-[#090c10] px-3 py-2.5 text-sm text-[#f0f4f3] focus:border-emerald-500 focus:outline-none"
                >
                  {instances.map((inst) => (
                    <option key={inst.id} value={inst.id}>
                      {inst.name} — MC {inst.mcVersion} ({LOADER_LABELS[inst.loader]}, {inst.mods.length} mod)
                    </option>
                  ))}
                </select>
              </div>

              {/* Quick upgrade preview */}
              <div className="flex items-center gap-3.5 rounded-xl border border-[#1f2934] bg-[#090c10] p-3.5">
                <SafeImage
                  src={getVersionArtwork(selectedVer || instance.mcVersion)}
                  alt={selectedVer}
                  className="h-14 w-11 rounded-lg object-cover shrink-0 border border-[#2b3947]"
                  fallbackClassName="h-14 w-11 rounded-lg shrink-0"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-sm font-mono font-semibold tabular-nums">
                    <span className="text-[#9cb1b5]">MC {instance.mcVersion}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-emerald-300">MC {selectedVer || instance.mcVersion}</span>
                  </div>
                  <div className="text-xs text-[#7e9398]">
                    {getVersionEraTitle(selectedVer || instance.mcVersion)} · {LOADER_LABELS[instance.loader]}
                  </div>
                </div>
              </div>

              {/* Smart shortcuts */}
              <div className="flex flex-wrap gap-2">
                {newerInSeries && (
                  <button
                    type="button"
                    disabled={upgrading}
                    onClick={() => setSelectedVer(newerInSeries)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      selectedVer === newerInSeries
                        ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                        : 'border-[#26313d] bg-[#131922] text-[#c5d4d6] hover:border-emerald-500/40'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Bản mới nhất cùng dòng: {newerInSeries}</span>
                  </button>
                )}
                {hasNewerOverall && latestOverall !== newerInSeries && (
                  <button
                    type="button"
                    disabled={upgrading}
                    onClick={() => setSelectedVer(latestOverall)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      selectedVer === latestOverall
                        ? 'border-violet-500/60 bg-violet-500/15 text-violet-300'
                        : 'border-[#26313d] bg-[#131922] text-[#c5d4d6] hover:border-violet-500/40'
                    }`}
                  >
                    <ArrowUpCircle className="h-3.5 w-3.5" />
                    <span>Mới nhất từ Mojang: {latestOverall}</span>
                  </button>
                )}
              </div>

              {/* Manual version dropdown */}
              <div>
                <label className="block text-xs font-medium text-[#9fb2b5] mb-1.5">
                  Hoặc chọn phiên bản đích bất kỳ
                </label>
                <select
                  value={selectedVer}
                  onChange={(e) => setSelectedVer(e.target.value)}
                  disabled={upgrading}
                  className="w-full rounded-lg border border-[#26313d] bg-[#090c10] px-3 py-2.5 text-sm font-mono text-[#f0f4f3] focus:border-emerald-500 focus:outline-none tabular-nums"
                >
                  {versionOptions.map((ver) => (
                    <option key={ver} value={ver}>
                      {ver}
                      {ver === instance.mcVersion ? ' (hiện tại)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Auto-update mods option */}
              <label className="flex items-start gap-2.5 rounded-lg border border-[#1d2732] bg-[#0b1015] p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={updateMods}
                  disabled={upgrading}
                  onChange={(e) => setUpdateMods(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-emerald-500 shrink-0"
                />
                <span className="text-xs text-[#c7d6d8] leading-relaxed">
                  Tự động kiểm tra và cập nhật <strong className="text-white">{instance.mods.length} mod</strong> (Modrinth) sang bản tương thích với MC {selectedVer}.
                </span>
              </label>

              {upgrading && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-emerald-300">
                    <span className="inline-flex items-center gap-2 truncate">
                      <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                      <span className="truncate">{progressText}</span>
                    </span>
                    <span className="font-mono tabular-nums">{progressPct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#1a222b] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all duration-300"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              )}

              {resultMsg && (
                <div className="flex items-start gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200 leading-relaxed">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-400" />
                  <span>{resultMsg}</span>
                </div>
              )}

              {errorMsg && (
                <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                  {errorMsg}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#1d2631]">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-[#9cb0b4] hover:text-white hover:bg-[#1a222b]"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={handleRunMcUpgrade}
                  disabled={upgrading || !selectedVer}
                  className="ops-cta-sheen inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-sm font-semibold text-[#061510]"
                >
                  {upgrading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ArrowUpCircle className="h-4 w-4" />
                  )}
                  <span>
                    {selectedVer === instance.mcVersion
                      ? 'Làm mới & cập nhật mod'
                      : `Cập nhật lên ${selectedVer}`}
                  </span>
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="rounded-xl border border-[#1f2934] bg-[#090c10] p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-[#80959a]">Phiên bản hiện tại</div>
                  <div className="font-display text-xl font-bold text-white font-mono tabular-nums">
                    v{APP_VERSION}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCheckClient}
                    disabled={checkingClient}
                    className="inline-flex items-center gap-2 rounded-lg bg-violet-500 hover:bg-violet-400 disabled:opacity-60 px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap transition-colors"
                  >
                    {checkingClient ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3.5 w-3.5" />
                    )}
                    <span>Kiểm tra cập nhật</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleReloadWebApp}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#2a3848] bg-[#131922] hover:bg-[#1b2430] px-3 py-2 text-xs font-semibold text-[#dce7e8] transition-colors"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Tải lại bản web</span>
                  </button>
                </div>
              </div>

              {checkingClient && !clientInfo && !clientErr && (
                <div className="flex items-center gap-2 rounded-lg border border-[#1f2934] bg-[#0b1015] px-3.5 py-3 text-xs text-[#9fb2b5]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-violet-400" />
                  <span>Đang kiểm tra bản phát hành mới nhất...</span>
                </div>
              )}

              {clientErr && (
                <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200 leading-relaxed">
                  {clientErr}
                </div>
              )}

              {clientInfo && (
                <div
                  className={`rounded-xl border p-4 space-y-3 ${
                    canAutoUpdate
                      ? 'border-emerald-500/45 bg-emerald-500/10'
                      : clientInfo.updateReason === 'commit'
                        ? 'border-violet-500/35 bg-violet-500/10'
                        : 'border-[#22303e] bg-[#0b1015]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-display text-sm font-bold text-white">
                        {clientInfo.updateReason === 'release' && versionCmp > 0
                          ? `Có bản mới: v${clientInfo.latestVersion}`
                          : clientInfo.updateReason === 'asset' && canAutoUpdate
                            ? `File .exe trên GitHub vừa được cập nhật!`
                            : clientInfo.updateReason === 'commit'
                              ? `Phát hiện thay đổi file trên GitHub (main)`
                              : versionCmp < 0
                                ? `Bản trên GitHub (v${clientInfo.latestVersion}) cũ hơn bản hiện tại (v${clientInfo.currentVersion})`
                                : `Đang khớp bản mới nhất trên GitHub (v${clientInfo.currentVersion})`}
                      </div>
                      <div className="text-xs text-[#95aab0] mt-0.5">
                        {clientInfo.releaseName}
                        {clientInfo.assetUpdatedAt
                          ? ` · File cập nhật ${new Date(clientInfo.assetUpdatedAt).toLocaleString('vi-VN')}`
                          : clientInfo.publishedAt
                            ? ` · ${new Date(clientInfo.publishedAt).toLocaleDateString('vi-VN')}`
                            : ''}
                        {clientInfo.assetSize
                          ? ` · ${(clientInfo.assetSize / (1024 * 1024)).toFixed(1)} MB`
                          : ''}
                      </div>
                    </div>
                    {(canAutoUpdate || clientInfo.updateReason === 'commit') && (
                      <span
                        className={`text-[11px] font-bold shrink-0 ${
                          canAutoUpdate ? 'text-emerald-300' : 'text-violet-300'
                        }`}
                      >
                        {clientInfo.updateReason === 'asset'
                          ? 'File mới'
                          : clientInfo.updateReason === 'commit'
                            ? 'Đã sửa'
                            : 'Mới'}
                      </span>
                    )}
                  </div>

                  {/* Latest commit status (tracks edits on GitHub even without new release tag) */}
                  {clientInfo.latestCommitSha && (
                    <div className="rounded-lg border border-[#22303e] bg-black/30 px-3 py-2 text-[11px] space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[#9eb4ba]">
                        <span className="truncate">
                          <span className="font-mono text-violet-300">{clientInfo.latestCommitShort}</span>
                          {' · '}
                          <span className="text-[#dce7e8]">{clientInfo.latestCommitMessage}</span>
                        </span>
                        {clientInfo.latestCommitDate && (
                          <span className="shrink-0 font-mono text-[10px] text-[#7a9096]">
                            {new Date(clientInfo.latestCommitDate).toLocaleString('vi-VN')}
                          </span>
                        )}
                      </div>
                      {clientInfo.changedFiles && clientInfo.changedFiles.length > 0 && (
                        <div className="border-t border-[#1e2934] pt-1.5 space-y-1">
                          <div className="text-[10px] font-semibold text-emerald-300">
                            File vừa thay đổi ({clientInfo.changedFiles.length}):
                          </div>
                          <div className="max-h-24 overflow-y-auto space-y-0.5 pr-1">
                            {clientInfo.changedFiles.map((f) => (
                              <div
                                key={f.filename}
                                className="flex items-center justify-between gap-2 font-mono text-[10px]"
                              >
                                <span className="truncate text-[#cad7da]">{f.filename}</span>
                                <span
                                  className={`shrink-0 ${
                                    f.status === 'added'
                                      ? 'text-emerald-400'
                                      : f.status === 'removed'
                                        ? 'text-rose-400'
                                        : 'text-amber-300'
                                  }`}
                                >
                                  {f.status === 'added'
                                    ? 'thêm'
                                    : f.status === 'removed'
                                      ? 'xóa'
                                      : 'sửa'}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {clientInfo.notes && (
                    <pre className="max-h-24 overflow-y-auto whitespace-pre-wrap rounded-lg bg-black/35 p-2.5 text-[11px] text-[#c8d7da] font-sans">
                      {clientInfo.notes}
                    </pre>
                  )}

                  {selfUpdating && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-emerald-300">
                        <span className="inline-flex items-center gap-2 truncate">
                          <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                          <span className="truncate">{selfUpdateMsg || 'Đang cập nhật tự động...'}</span>
                        </span>
                        <span className="font-mono tabular-nums">{selfUpdatePct}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-[#1a222b] overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all duration-300"
                          style={{ width: `${Math.max(4, selfUpdatePct)}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    {inDesktopApp && (
                      <button
                        type="button"
                        onClick={handleSelfUpdateWindows}
                        disabled={selfUpdating || !canAutoUpdate}
                        title={
                          canAutoUpdate
                            ? undefined
                            : versionCmp < 0
                              ? `Bản trên GitHub (v${clientInfo.latestVersion}) cũ hơn bản đang chạy (v${clientInfo.currentVersion})`
                              : `Bạn đang dùng phiên bản mới nhất (v${clientInfo.currentVersion})`
                        }
                        className={
                          canAutoUpdate || selfUpdating
                            ? 'ops-cta-sheen inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 px-4 py-2 text-xs font-semibold text-[#061510]'
                            : 'inline-flex items-center gap-1.5 rounded-lg border border-[#263543] bg-[#161e27] px-4 py-2 text-xs font-semibold text-[#7f9499] cursor-not-allowed'
                        }
                      >
                        {selfUpdating ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : canAutoUpdate ? (
                          <ArrowUpCircle className="h-3.5 w-3.5" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {selfUpdating
                            ? 'Đang tự động cập nhật...'
                            : canAutoUpdate
                              ? 'Cập nhật tự động ngay trong app'
                              : 'Đã là phiên bản mới nhất'}
                        </span>
                      </button>
                    )}
                    {clientInfo.downloadUrl && versionCmp >= 0 && (
                      <a
                        href={clientInfo.downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => {
                          e.preventDefault();
                          void openExternalUrl(clientInfo.downloadUrl!);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
                          inDesktopApp || !canAutoUpdate
                            ? 'border border-[#2c3b4b] bg-[#131922] hover:bg-[#1c2633] text-[#d7e2e4]'
                            : 'bg-emerald-500 hover:bg-emerald-400 text-[#061510]'
                        }`}
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>
                          {inDesktopApp
                            ? 'Tải thủ công (.exe)'
                            : canAutoUpdate
                              ? `Tải ${clientInfo.downloadFileName || 'bản cập nhật (.exe)'}`
                              : 'Tải lại (.exe)'}
                        </span>
                      </a>
                    )}
                    <a
                      href={clientInfo.latestCommitUrl || clientInfo.releaseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        e.preventDefault();
                        void openExternalUrl(clientInfo.latestCommitUrl || clientInfo.releaseUrl);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#2c3b4b] bg-[#131922] hover:bg-[#1c2633] px-3.5 py-2 text-xs font-medium text-[#d7e2e4]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Xem trên GitHub</span>
                    </a>
                    {(clientInfo.hasAssetUpdate || clientInfo.hasRepoCommitUpdate) && (
                      <button
                        type="button"
                        onClick={handleAcknowledgeChange}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#2c3b4b] bg-[#131922] hover:bg-[#1c2633] px-3 py-2 text-xs font-medium text-[#9fb2b5] hover:text-white"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Đánh dấu đã xem</span>
                      </button>
                    )}
                  </div>

                  {!inDesktopApp && (
                    <p className="text-[11px] text-[#83999f] leading-relaxed">
                      Mẹo: khi dùng bản desktop Windows (.exe), bạn có thể bấm nút cập nhật tự động ngay trong app — tự tải nền, gỡ cờ chặn Windows và mở lại mà không cần tải thủ công.
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
