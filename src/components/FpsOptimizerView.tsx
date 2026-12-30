import { useMemo, useState } from 'react';
import {
  Check,
  Cpu,
  Flame,
  Gauge,
  Loader2,
  Rocket,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import type { FpsConfig, InstalledMod, MinecraftInstance, ModLoader } from '../types';
import { fetchProjectVersions } from '../lib/api';
import {
  FPS_OPTIMIZATION_MODS,
  FPS_PROFILES,
  LOADER_LABELS,
} from '../lib/constants';
import {
  buildInstalledFpsMod,
  formatAutoFpsSummary,
  pickBestCompatibleVersion,
  runAutoFpsOptimize,
} from '../lib/fpsOptimizer';

interface FpsOptimizerViewProps {
  activeInstance: MinecraftInstance;
  fpsConfig: FpsConfig;
  onChangeFpsConfig: (next: FpsConfig) => void;
  onInstallMod: (instanceId: string, mod: InstalledMod) => void;
  onSwitchLoader: (instanceId: string, loader: Exclude<ModLoader, 'vanilla'>) => void;
}

const PROFILE_KEYS: Array<FpsConfig['profile']> = [
  'potato_max',
  'ultra',
  'competitive',
  'balanced',
  'shader',
];

function computeOptimizationScore(cfg: FpsConfig, installedCount: number): number {
  let score = 0;
  // Render / distance (25 pts)
  if (cfg.renderDistance <= 6) score += 10;
  else if (cfg.renderDistance <= 10) score += 6;
  else score += 2;
  if (cfg.simulationDistance <= 6) score += 6;
  else if (cfg.simulationDistance <= 8) score += 3;
  if (cfg.entityDistanceScaling <= 0.75) score += 5;
  if (cfg.blockEntityDistance <= 0.6) score += 4;
  // Visual cuts (25 pts)
  if (!cfg.vsync) score += 4;
  if (cfg.graphicsMode === 'fast') score += 4;
  if (cfg.clouds === 'off') score += 3;
  if (cfg.particles === 'minimal') score += 3;
  if (!cfg.entityShadows) score += 3;
  if (cfg.fogDisabled) score += 2;
  if (!cfg.weatherEffects) score += 2;
  if (!cfg.vignette) score += 2;
  if (cfg.smartAnimations) score += 2;
  // Animations & chunk mode (15 pts)
  if (cfg.chunkUpdateMode === 'threaded' || cfg.chunkUpdateMode === 'async') score += 6;
  if (!cfg.terrainAnimated) score += 3;
  if (!cfg.waterAnimated) score += 3;
  if (!cfg.fireAnimated) score += 3;
  // JVM & System flags (20 pts)
  if (cfg.useStringDeduplication) score += 3;
  if (cfg.useAlwaysPreTouch) score += 3;
  if (cfg.useTieredCompilation) score += 2;
  if (cfg.useCompressedClassPointers) score += 2;
  if (cfg.useExplicitGcDisabled) score += 2;
  if (cfg.useExperimentalVm) score += 2;
  if (cfg.optimizeChunkThreads) score += 2;
  if (cfg.cpuPriority === 'high' || cfg.cpuPriority === 'realtime') score += 2;
  if (cfg.reduceInputLag) score += 2;
  // Optimization mods (15 pts)
  score += Math.min(15, Math.round((installedCount / 12) * 15));
  return Math.max(10, Math.min(100, score));
}

export function FpsOptimizerView({
  activeInstance,
  fpsConfig,
  onChangeFpsConfig,
  onInstallMod,
  onSwitchLoader,
}: FpsOptimizerViewProps) {
  const [installingSlug, setInstallingSlug] = useState<string | null>(null);
  const [batchRunning, setBatchRunning] = useState(false);
  const [batchStatus, setBatchStatus] = useState('');

  const isSlugInstalled = (slug: string) =>
    activeInstance.mods.some(
      (m) =>
        m.slug.toLowerCase() === slug.toLowerCase() ||
        m.title.toLowerCase() === slug.replace(/-/g, ' ').toLowerCase()
    );

  const installedFpsCount = FPS_OPTIMIZATION_MODS.filter((m) =>
    isSlugInstalled(m.slug)
  ).length;

  const optScore = useMemo(
    () => computeOptimizationScore(fpsConfig, installedFpsCount),
    [fpsConfig, installedFpsCount]
  );

  const estimatedMultiplier = (1 + (optScore / 100) * 3.6).toFixed(1);
  const estimatedRamSaved = Math.min(55, Math.round(10 + (installedFpsCount > 0 ? 22 : 0) + (fpsConfig.useStringDeduplication ? 8 : 0) + (fpsConfig.useCompressedClassPointers ? 5 : 0) + (fpsConfig.autoMemoryClean ? 10 : 0)));
  const estimatedFrameTime = Math.max(2.1, (16.6 / Number(estimatedMultiplier))).toFixed(1);

  const installOptimizationMod = async (slug: string, title: string) => {
    const switchedFromVanilla = activeInstance.loader === 'vanilla';
    const loader: Exclude<ModLoader, 'vanilla'> =
      activeInstance.loader === 'vanilla' ? 'fabric' : activeInstance.loader;
    if (switchedFromVanilla) {
      onSwitchLoader(activeInstance.id, 'fabric');
    }
    const versions = await fetchProjectVersions(
      'modrinth',
      slug,
      activeInstance.mcVersion,
      loader
    );
    const best = pickBestCompatibleVersion(versions, activeInstance.mcVersion, loader);
    if (!best) return { ok: false, loader, switchedFromVanilla };
    onInstallMod(activeInstance.id, buildInstalledFpsMod(slug, title, best));
    return { ok: true, loader, switchedFromVanilla };
  };

  const handleInstallSingle = async (slug: string, title: string) => {
    setInstallingSlug(slug);
    setBatchStatus('');
    try {
      const res = await installOptimizationMod(slug, title);
      const switchNote = res.switchedFromVanilla
        ? ` (đã tự chuyển Vanilla → Fabric)`
        : '';
      setBatchStatus(
        res.ok
          ? `Đã cài ${title} cho Minecraft ${activeInstance.mcVersion} (${LOADER_LABELS[res.loader]})${switchNote}.`
          : `Chưa có bản ${title} khớp với ${activeInstance.mcVersion} (${LOADER_LABELS[res.loader]})${switchNote}.`
      );
    } catch {
      setBatchStatus(`Không thể tải ${title} lúc này.`);
    } finally {
      setInstallingSlug(null);
    }
  };

  const handleInstallAllFpsMods = async () => {
    setBatchRunning(true);
    setBatchStatus(
      activeInstance.loader === 'vanilla'
        ? `Đang chuyển Vanilla sang Fabric ${activeInstance.mcVersion} và quét ${FPS_OPTIMIZATION_MODS.length} mod FPS từ Modrinth...`
        : `Đang quét ${FPS_OPTIMIZATION_MODS.length} mod tối ưu FPS cho MC ${activeInstance.mcVersion} (${LOADER_LABELS[activeInstance.loader]})...`
    );
    try {
      const result = await runAutoFpsOptimize(activeInstance, {
        onSwitchLoader,
        onInstallMod,
        onProgress: (p) => {
          setInstallingSlug(
            p.currentModTitle
              ? FPS_OPTIMIZATION_MODS.find((m) => m.title === p.currentModTitle)?.slug || null
              : null
          );
          if (p.phase === 'scanning' && p.currentModTitle) {
            setBatchStatus(
              `Đang kiểm tra Modrinth (${p.current}/${p.total}): ${p.currentModTitle} cho MC ${p.mcVersion} (${LOADER_LABELS[p.targetLoader]})...`
            );
          }
        },
      });
      setBatchStatus(formatAutoFpsSummary(result));
    } catch {
      setBatchStatus('Không thể tải danh sách mod tối ưu FPS từ Modrinth lúc này.');
    } finally {
      setInstallingSlug(null);
      setBatchRunning(false);
    }
  };

  const handleMaxEverything = () => {
    onChangeFpsConfig({
      ...fpsConfig,
      ...FPS_PROFILES.potato_max.values,
      profile: 'potato_max',
      useNuma: true,
      useFastMath: true,
      autoApplyFastJvm: true,
    });
    setBatchStatus('Đã kích hoạt toàn bộ tối ưu đồ họa, hoạt ảnh, chunk và cờ JVM mức cực đại!');
  };

  return (
    <div className="space-y-6 animate-ops-enter">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#f0f4f3] tracking-tight">
            Trung tâm tối ưu FPS cực đại
          </h1>
          <p className="mt-1 text-sm text-[#8da2a5]">
            Cấu hình sâu engine render, cắt giảm hoạt ảnh, ưu tiên CPU, cờ JVM và bộ {FPS_OPTIMIZATION_MODS.length} mod tăng FPS cho <span className="text-white font-medium">{activeInstance.name}</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleMaxEverything}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-violet-500/20 hover:bg-violet-500/30 border border-violet-500/45 text-sm font-semibold text-violet-200 transition-colors whitespace-nowrap shrink-0"
          >
            <Rocket className="h-4 w-4 text-violet-300" />
            <span>Bật tối đa 100%</span>
          </button>

          <button
            type="button"
            onClick={handleInstallAllFpsMods}
            disabled={batchRunning}
            className="ops-cta-sheen inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-sm font-semibold text-[#061510] transition-colors whitespace-nowrap shrink-0"
          >
            {batchRunning ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Đang cài {FPS_OPTIMIZATION_MODS.length} mod...</span>
              </>
            ) : (
              <>
                <Zap className="h-4 w-4 fill-current" />
                <span>Cài toàn bộ mod FPS</span>
              </>
            )}
          </button>
        </div>
      </div>

      {batchStatus && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200 animate-ops-enter">
          {batchStatus}
        </div>
      )}

      {/* Live Optimization Score & Impact Meter */}
      <section className="rounded-xl border border-emerald-500/25 bg-gradient-to-r from-[#0e1918] via-[#0f1317] to-[#141022] p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5 items-center">
          <div className="md:col-span-2 space-y-2.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-xs font-medium text-[#9fb5b8]">
                Điểm tối ưu tổng thể
              </span>
              <span className="font-mono text-2xl font-extrabold text-emerald-400 tabular-nums">
                {optScore}%
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[#1a222d] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-400 to-violet-400 transition-all duration-300"
                style={{ width: `${optScore}%` }}
              />
            </div>
            <div className="text-xs text-[#839aa0]">
              {optScore >= 85
                ? 'Hiệu năng đạt ngưỡng tối đa — sẵn sàng chiến máy yếu lẫn PvP tần số quét cao.'
                : optScore >= 60
                  ? 'Hiệu năng tốt. Bấm "Bật tối đa 100%" hoặc cài thêm mod để tăng khung hình.'
                  : 'Còn nhiều tùy chọn tối ưu chưa bật. Nên bật cắt giảm đồ họa và cờ JVM.'}
            </div>
          </div>

          <div className="rounded-lg border border-[#1f2c33] bg-[#0a0f14]/80 p-3.5">
            <div className="text-[11px] text-[#7f969c]">Ước tính tăng FPS</div>
            <div className="mt-0.5 font-mono text-xl font-bold text-emerald-300 tabular-nums">
              ~{estimatedMultiplier}x
            </div>
            <div className="text-[10px] text-[#6d8289]">
              ~{estimatedFrameTime}ms / khung hình
            </div>
          </div>

          <div className="rounded-lg border border-[#242138] bg-[#0a0f14]/80 p-3.5">
            <div className="text-[11px] text-[#8f89a8]">Tiết kiệm RAM ước tính</div>
            <div className="mt-0.5 font-mono text-xl font-bold text-violet-300 tabular-nums">
              -{estimatedRamSaved}%
            </div>
            <div className="text-[10px] text-[#777394] tabular-nums">
              {installedFpsCount}/{FPS_OPTIMIZATION_MODS.length} mod hiệu năng
            </div>
          </div>
        </div>
      </section>

      {/* 5 FPS Presets */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
        {PROFILE_KEYS.map((key) => {
          const preset = FPS_PROFILES[key];
          const active = fpsConfig.profile === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() =>
                onChangeFpsConfig({ ...fpsConfig, ...preset.values, profile: key })
              }
              className={`ops-card-hover text-left rounded-xl border p-4 space-y-1.5 ${
                active
                  ? 'border-emerald-500/75 bg-[#121e1b]'
                  : 'border-[#202831] bg-[#0f1317] hover:border-[#32404d]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-semibold text-sm text-[#f0f4f3]">
                  {preset.label}
                </span>
                {active && (
                  <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                )}
              </div>
              <p className="text-xs text-[#8da1a5] leading-relaxed">
                {preset.description}
              </p>
            </button>
          );
        })}
      </section>

      {/* Graphics & options.txt Tuning */}
      <section className="rounded-xl border border-[#202831] bg-[#0f1317] p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Gauge className="h-5 w-5 text-emerald-400" />
            <h2 className="font-display text-lg font-semibold text-[#f0f4f3]">
              Cấu hình đồ họa &amp; Render Engine (xuất kèm options.txt)
            </h2>
          </div>
          <span className="font-mono text-xs text-[#8ca0a4] tabular-nums">
            Render {fpsConfig.renderDistance} · Entity {Math.round(fpsConfig.entityDistanceScaling * 100)}% · Block {Math.round(fpsConfig.blockEntityDistance * 100)}%
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-[#9fb2b5]">Render Distance</span>
              <span className="font-mono text-emerald-400 tabular-nums">
                {fpsConfig.renderDistance} chunks
              </span>
            </div>
            <input
              type="range"
              min={2}
              max={24}
              value={fpsConfig.renderDistance}
              onChange={(e) =>
                onChangeFpsConfig({
                  ...fpsConfig,
                  renderDistance: Number(e.target.value),
                })
              }
              className="w-full emerald-slider"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-[#9fb2b5]">Simulation Distance</span>
              <span className="font-mono text-emerald-400 tabular-nums">
                {fpsConfig.simulationDistance} chunks
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={16}
              value={fpsConfig.simulationDistance}
              onChange={(e) =>
                onChangeFpsConfig({
                  ...fpsConfig,
                  simulationDistance: Number(e.target.value),
                })
              }
              className="w-full emerald-slider"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-[#9fb2b5]">Giới hạn FPS tối đa</span>
              <span className="font-mono text-emerald-400 tabular-nums">
                {fpsConfig.maxFps >= 260 ? 'Không giới hạn' : `${fpsConfig.maxFps} FPS`}
              </span>
            </div>
            <input
              type="range"
              min={60}
              max={260}
              step={10}
              value={fpsConfig.maxFps}
              onChange={(e) =>
                onChangeFpsConfig({ ...fpsConfig, maxFps: Number(e.target.value) })
              }
              className="w-full emerald-slider"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-[#9fb2b5]">Khoảng cách thực thể</span>
              <span className="font-mono text-violet-300 tabular-nums">
                {Math.round(fpsConfig.entityDistanceScaling * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={2}
              step={0.25}
              value={fpsConfig.entityDistanceScaling}
              onChange={(e) =>
                onChangeFpsConfig({
                  ...fpsConfig,
                  entityDistanceScaling: Number(e.target.value),
                })
              }
              className="w-full obsidian-slider"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-[#9fb2b5]">Khoảng cách Block Entity (Rương/Bảng)</span>
              <span className="font-mono text-violet-300 tabular-nums">
                {Math.round(fpsConfig.blockEntityDistance * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.25}
              max={1.5}
              step={0.05}
              value={fpsConfig.blockEntityDistance}
              onChange={(e) =>
                onChangeFpsConfig({
                  ...fpsConfig,
                  blockEntityDistance: Number(e.target.value),
                })
              }
              className="w-full obsidian-slider"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-[#9fb2b5]">Biome Blend / Mipmap</span>
              <span className="font-mono text-violet-300 tabular-nums">
                {fpsConfig.biomeBlendRadius === 0 ? 'Tắt' : `${fpsConfig.biomeBlendRadius * 2 + 1}x`} · Mip {fpsConfig.mipmapLevels}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="range"
                min={0}
                max={5}
                value={fpsConfig.biomeBlendRadius}
                onChange={(e) =>
                  onChangeFpsConfig({
                    ...fpsConfig,
                    biomeBlendRadius: Number(e.target.value),
                  })
                }
                className="w-full obsidian-slider"
                aria-label="Biome Blend"
              />
              <input
                type="range"
                min={0}
                max={4}
                value={fpsConfig.mipmapLevels}
                onChange={(e) =>
                  onChangeFpsConfig({
                    ...fpsConfig,
                    mipmapLevels: Number(e.target.value),
                  })
                }
                className="w-full obsidian-slider"
                aria-label="Mipmap Levels"
              />
            </div>
          </div>
        </div>

        {/* Select Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-4 border-t border-[#1e2630]">
          <div className="flex items-center justify-between gap-2 rounded-lg bg-[#0b0e12] border border-[#1d252f] px-3 py-2.5 text-xs">
            <span className="text-[#b8c7c9]">Đồ họa</span>
            <select
              value={fpsConfig.graphicsMode}
              onChange={(e) =>
                onChangeFpsConfig({
                  ...fpsConfig,
                  graphicsMode: e.target.value as FpsConfig['graphicsMode'],
                })
              }
              className="bg-transparent text-emerald-400 font-medium focus:outline-none"
            >
              <option value="fast" className="bg-[#0f1317]">Fast</option>
              <option value="fancy" className="bg-[#0f1317]">Fancy</option>
              <option value="fabulous" className="bg-[#0f1317]">Tối đa</option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-lg bg-[#0b0e12] border border-[#1d252f] px-3 py-2.5 text-xs">
            <span className="text-[#b8c7c9]">Mây</span>
            <select
              value={fpsConfig.clouds}
              onChange={(e) =>
                onChangeFpsConfig({
                  ...fpsConfig,
                  clouds: e.target.value as FpsConfig['clouds'],
                })
              }
              className="bg-transparent text-emerald-400 font-medium focus:outline-none"
            >
              <option value="off" className="bg-[#0f1317]">Tắt</option>
              <option value="fast" className="bg-[#0f1317]">Nhanh</option>
              <option value="fancy" className="bg-[#0f1317]">Đẹp</option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-lg bg-[#0b0e12] border border-[#1d252f] px-3 py-2.5 text-xs">
            <span className="text-[#b8c7c9]">Hạt</span>
            <select
              value={fpsConfig.particles}
              onChange={(e) =>
                onChangeFpsConfig({
                  ...fpsConfig,
                  particles: e.target.value as FpsConfig['particles'],
                })
              }
              className="bg-transparent text-emerald-400 font-medium focus:outline-none"
            >
              <option value="minimal" className="bg-[#0f1317]">Tối thiểu</option>
              <option value="decreased" className="bg-[#0f1317]">Giảm bớt</option>
              <option value="all" className="bg-[#0f1317]">Đầy đủ</option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-lg bg-[#0b0e12] border border-[#1d252f] px-3 py-2.5 text-xs">
            <span className="text-[#b8c7c9]">Tải Chunk</span>
            <select
              value={fpsConfig.chunkUpdateMode}
              onChange={(e) =>
                onChangeFpsConfig({
                  ...fpsConfig,
                  chunkUpdateMode: e.target.value as FpsConfig['chunkUpdateMode'],
                })
              }
              className="bg-transparent text-violet-300 font-medium focus:outline-none"
            >
              <option value="threaded" className="bg-[#0f1317]">Đa luồng</option>
              <option value="async" className="bg-[#0f1317]">Bất đồng bộ</option>
              <option value="semi" className="bg-[#0f1317]">Bán chặn</option>
              <option value="vanilla" className="bg-[#0f1317]">Mặc định</option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-lg bg-[#0b0e12] border border-[#1d252f] px-3 py-2.5 text-xs">
            <span className="text-[#b8c7c9]">Ưu tiên CPU</span>
            <select
              value={fpsConfig.cpuPriority}
              onChange={(e) =>
                onChangeFpsConfig({
                  ...fpsConfig,
                  cpuPriority: e.target.value as FpsConfig['cpuPriority'],
                })
              }
              className="bg-transparent text-violet-300 font-medium focus:outline-none"
            >
              <option value="realtime" className="bg-[#0f1317]">Rất cao</option>
              <option value="high" className="bg-[#0f1317]">Cao</option>
              <option value="normal" className="bg-[#0f1317]">Thường</option>
            </select>
          </div>
        </div>
      </section>

      {/* Animation & Visual Stripping */}
      <section className="rounded-xl border border-[#202831] bg-[#0f1317] p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Flame className="h-5 w-5 text-amber-400" />
          <h2 className="font-display text-lg font-semibold text-[#f0f4f3]">
            Cắt giảm hiệu ứng &amp; Hoạt ảnh thừa
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {(
            [
              { key: 'vsync', label: 'VSync', desc: 'Tắt để giảm độ trễ' },
              { key: 'smoothLighting', label: 'Ánh sáng mượt (AO)', desc: 'Tắt tăng FPS đáng kể' },
              { key: 'entityShadows', label: 'Bóng dưới thực thể', desc: 'Tắt khi PvP đông người' },
              { key: 'weatherEffects', label: 'Hiệu ứng mưa/tuyết', desc: 'Tắt giúp nhìn rõ & mượt' },
              { key: 'vignette', label: 'Viền tối góc (Vignette)', desc: 'Tắt giảm tải fill-rate' },
              { key: 'fogDisabled', label: 'Tắt sương mù (Fog)', desc: 'Nhìn xa & nhẹ GPU' },
              { key: 'smartAnimations', label: 'Smart Animations', desc: 'Chỉ vẽ texture nhìn thấy' },
              { key: 'terrainAnimated', label: 'Hoạt ảnh địa hình', desc: 'Tắt để tăng FPS máy yếu' },
              { key: 'waterAnimated', label: 'Hoạt ảnh nước', desc: 'Tắt nếu card rời yếu' },
              { key: 'fireAnimated', label: 'Hoạt ảnh lửa', desc: 'Tắt để tăng FPS Nether' },
              { key: 'disableAdvancementsToast', label: 'Ẩn Toast thông báo', desc: 'Giảm khựng khung hình' },
              { key: 'lowLatencyAudio', label: 'Âm thanh độ trễ thấp', desc: 'Tối ưu OpenAL mềm' },
            ] as const
          ).map((item) => (
            <label
              key={item.key}
              className="flex items-start justify-between gap-3 rounded-lg border border-[#1d252f] bg-[#0b0e12] p-3.5 cursor-pointer hover:border-[#2e3b49] transition-colors"
            >
              <div>
                <div className="text-xs font-medium text-[#f0f4f3]">{item.label}</div>
                <div className="mt-0.5 text-[11px] text-[#7f9399]">{item.desc}</div>
              </div>
              <input
                type="checkbox"
                checked={fpsConfig[item.key]}
                onChange={(e) =>
                  onChangeFpsConfig({ ...fpsConfig, [item.key]: e.target.checked })
                }
                className="h-4 w-4 mt-0.5 accent-emerald-500 shrink-0"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Deep JVM & Memory Engine Toggles */}
      <section className="rounded-xl border border-[#202831] bg-[#0f1317] p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Cpu className="h-5 w-5 text-violet-400" />
          <h2 className="font-display text-lg font-semibold text-[#f0f4f3]">
            Tối ưu JVM, Bộ nhớ &amp; Độ trễ chuyên sâu
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {(
            [
              { key: 'useStringDeduplication', label: 'String Deduplication', desc: 'Gộp chuỗi trùng, giảm RAM khi cài nhiều mod' },
              { key: 'useAlwaysPreTouch', label: 'AlwaysPreTouch', desc: 'Cấp phát sẵn RAM trước khi vào game' },
              { key: 'useTieredCompilation', label: 'Tiered Compilation', desc: 'Tăng tốc JIT khi mới mở game' },
              { key: 'useCompressedClassPointers', label: 'Compressed Class Pointers', desc: 'Thu gọn con trỏ class trong heap' },
              { key: 'useExplicitGcDisabled', label: 'DisableExplicitGC', desc: 'Chặn lệnh gọi GC thừa gây khựng hình' },
              { key: 'optimizeChunkThreads', label: 'Đa luồng xử lý tham chiếu', desc: 'Tận dụng CPU đa nhân khi load chunk' },
              { key: 'fastBoot', label: 'Khởi động nhanh (FastBoot)', desc: 'Tăng bộ đệm AutoBoxCache cho Java' },
              { key: 'autoMemoryClean', label: 'Dọn rác RAM thông minh', desc: 'Giữ bộ nhớ ổn định khi chơi dài giờ' },
              { key: 'reduceInputLag', label: 'Giảm độ trễ chuột (Raw Input)', desc: 'Phản hồi aim mượt hơn trong PvP' },
              { key: 'useExperimentalVm', label: 'Cờ VM thử nghiệm', desc: 'Mở khóa tinh chỉnh G1/ZGC nâng cao' },
              { key: 'useNuma', label: 'Tối ưu NUMA', desc: 'Hữu ích cho CPU nhiều nhân / máy trạm' },
              { key: 'useLargePages', label: 'UseLargePages', desc: 'Giảm TLB miss (yêu cầu quyền Windows)' },
              { key: 'enableJemallocHint', label: 'Tắt kiểm tra bộ đệm LWJGL', desc: 'Giảm overhead CPU mỗi khung hình' },
              { key: 'disableTelemetry', label: 'Tắt Telemetry Mojang', desc: 'Cắt kết nối nền không cần thiết' },
            ] as const
          ).map((item) => (
            <label
              key={item.key}
              className="flex items-start justify-between gap-3 rounded-lg border border-[#1d252f] bg-[#0b0e12] p-3.5 cursor-pointer hover:border-[#2e3b49] transition-colors"
            >
              <div>
                <div className="text-xs font-medium text-[#f0f4f3]">{item.label}</div>
                <div className="mt-0.5 text-[11px] text-[#7f9399]">{item.desc}</div>
              </div>
              <input
                type="checkbox"
                checked={fpsConfig[item.key]}
                onChange={(e) =>
                  onChangeFpsConfig({ ...fpsConfig, [item.key]: e.target.checked })
                }
                className="h-4 w-4 mt-0.5 accent-violet-500 shrink-0"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Curated 22 FPS Optimization Mod Stack */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4.5 w-4.5 text-emerald-400" />
            <h2 className="font-display text-lg font-semibold text-[#f0f4f3]">
              Bộ {FPS_OPTIMIZATION_MODS.length} mod tăng FPS tối đa ({installedFpsCount}/{FPS_OPTIMIZATION_MODS.length})
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-[#899ea2]">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            <span>Tương thích tự động từ Modrinth</span>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {FPS_OPTIMIZATION_MODS.map((mod) => {
            const installed = isSlugInstalled(mod.slug);
            const busy = installingSlug === mod.slug;
            return (
              <div
                key={mod.slug}
                className="ops-card-hover flex items-center justify-between gap-3 rounded-xl border border-[#202831] bg-[#0f1317] p-4"
              >
                <div className="min-w-0">
                  <div className="font-display text-sm font-semibold text-[#f0f4f3] truncate">
                    {mod.title}
                  </div>
                  <div className="mt-0.5 text-xs text-[#879ba0] line-clamp-2">
                    {mod.role}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={installed || busy}
                  onClick={() => handleInstallSingle(mod.slug, mod.title)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-semibold shrink-0 transition-colors whitespace-nowrap ${
                    installed
                      ? 'bg-[#13241f] text-emerald-400 cursor-default'
                      : 'bg-[#19222b] hover:bg-emerald-500 hover:text-[#061510] text-[#e2ecea]'
                  }`}
                >
                  {busy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : installed ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : null}
                  <span>{installed ? 'Đã cài' : 'Cài'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
