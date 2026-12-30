import { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  MonitorDown,
  Trash2,
} from 'lucide-react';
import type {
  FpsConfig,
  JavaSettings,
  MinecraftInstance,
  PlayerAccount,
  SavedServer,
} from '../types';
import { buildWebLauncherUrl, exportClientZip } from '../lib/api';
import { formatBytes, getResolvedJvmArgs, LOADER_LABELS } from '../lib/constants';
import { SafeImage } from './SafeImage';
import { PWAInstallButton } from './PWAInstallButton';

interface ExportClientViewProps {
  activeInstance: MinecraftInstance;
  javaSettings: JavaSettings;
  fpsConfig: FpsConfig;
  activeAccount: PlayerAccount;
  accounts: PlayerAccount[];
  servers: SavedServer[];
  onToggleMod: (instanceId: string, modId: string) => void;
  onRemoveMod: (instanceId: string, modId: string) => void;
  onOpenDownloadPage: () => void;
}

type PreviewTab = 'java' | 'options' | 'bat' | 'index';

export function ExportClientView({
  activeInstance,
  javaSettings,
  fpsConfig,
  activeAccount,
  accounts,
  servers,
  onToggleMod,
  onRemoveMod,
  onOpenDownloadPage,
}: ExportClientViewProps) {
  const [bundleJars, setBundleJars] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [previewTab, setPreviewTab] = useState<PreviewTab>('java');
  const [copied, setCopied] = useState(false);
  const [showAdvancedCode, setShowAdvancedCode] = useState(false);

  const enabledMods = activeInstance.mods.filter((m) => m.enabled);
  const totalBytes = enabledMods.reduce((sum, m) => sum + (m.fileSize || 0), 0);
  const jvmArgs = getResolvedJvmArgs(javaSettings, fpsConfig, activeAccount.type);

  const previewCode = useMemo(() => {
    if (previewTab === 'bat') {
      return `@echo off
chcp 65001 >nul
title Opsidian Client - ${activeInstance.name}
javac -encoding UTF-8 OpsidianClient.java
java -Dfile.encoding=UTF-8 OpsidianClient
pause`;
    }
    if (previewTab === 'options') {
      return `# Opsidian Client — options.txt (${fpsConfig.profile})
renderDistance:${fpsConfig.renderDistance}
simulationDistance:${fpsConfig.simulationDistance}
entityDistanceScaling:${fpsConfig.entityDistanceScaling.toFixed(2)}
maxFps:${fpsConfig.maxFps}
enableVsync:${fpsConfig.vsync}
graphicsMode:${fpsConfig.graphicsMode}
renderClouds:${fpsConfig.clouds}
particles:${fpsConfig.particles}
ao:${fpsConfig.smoothLighting}
entityShadows:${fpsConfig.entityShadows}
biomeBlendRadius:${fpsConfig.biomeBlendRadius}
mipmapLevels:${fpsConfig.mipmapLevels}`;
    }
    if (previewTab === 'index') {
      return JSON.stringify(
        {
          formatVersion: 1,
          game: 'minecraft',
          name: `Opsidian - ${activeInstance.name}`,
          dependencies: {
            minecraft: activeInstance.mcVersion,
            ...(activeInstance.loader !== 'vanilla'
              ? { [activeInstance.loader]: activeInstance.loaderVersion || 'latest' }
              : {}),
          },
          files: enabledMods.map((m) => ({
            path: `mods/${m.fileName}`,
            downloads: m.downloadUrl ? [m.downloadUrl] : [],
            fileSize: m.fileSize || 0,
          })),
        },
        null,
        2
      );
    }
    return `// Trich doan OpsidianClient.java (day du trong goi .zip)
public class OpsidianClient extends JFrame {
    private static final String PROFILE_NAME = "${activeInstance.name}";
    private static final String MC_VERSION = "${activeInstance.mcVersion}";
    private static final String MOD_LOADER = "${activeInstance.loader}";
    private static final String DEFAULT_USER = "${activeAccount.username}";
    private static final String DEFAULT_ACCOUNT_TYPE = "${activeAccount.type}";
    private static final int RAM_MAX_MB = ${activeInstance.ramMb};
    private static final int MOD_COUNT = ${enabledMods.length};
    // So co JVM toi uu FPS: ${jvmArgs.length}
}`;
  }, [previewTab, activeInstance, activeAccount, fpsConfig, enabledMods, jvmArgs]);

  const handleExport = async () => {
    setExporting(true);
    setError('');
    setSuccessMsg('');
    try {
      const { blob, filename } = await exportClientZip(
        activeInstance,
        javaSettings,
        fpsConfig,
        activeAccount,
        accounts,
        bundleJars,
        servers
      );
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setSuccessMsg(`Đã tải xuống gói ứng dụng ${filename}. Giải nén rồi chạy run.bat hoặc run.sh.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xuất gói thất bại.');
    } finally {
      setExporting(false);
    }
  };

  const handleCopyPreview = async () => {
    try {
      await navigator.clipboard.writeText(previewCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6 animate-ops-enter">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#f0f4f3] tracking-tight">
            Tải Opsidian Client
          </h1>
          <p className="mt-1 text-sm text-[#8da2a5]">
            Tải ứng dụng Opsidian Client chạy trực tiếp trên máy tính bằng Java hoặc mở trang web tải về riêng biệt.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExport}
          disabled={exporting}
          className="ops-cta-sheen inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 disabled:opacity-60 text-sm font-bold text-[#061510] transition-all whitespace-nowrap shrink-0"
        >
          {exporting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Đang đóng gói...</span>
            </>
          ) : (
            <>
              <Download className="h-4 w-4" />
              <span>Tải Opsidian Java (.zip)</span>
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          {successMsg}
        </div>
      )}

      {/* 3-Step Quick Export Guide */}
      <section className="rounded-xl border border-[#202831] bg-[#0f1317] p-5 space-y-4">
        <h2 className="font-display text-base font-bold text-[#f0f4f3]">
          Cách xuất &amp; chạy trò chơi (3 bước đơn giản)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {[
            {
              step: '01',
              title: 'Chọn phiên bản & mod',
              text: 'Mở tab Phiên bản để chọn bản Minecraft, thêm mod ở tab Tìm mod và chọn tài khoản Crack hoặc Ely.by.',
            },
            {
              step: '02',
              title: 'Xuất gói trò chơi',
              text: 'Bật ô đính kèm sẵn file .jar bên dưới rồi nhấn Tải Opsidian Java (.zip) ở góc trên phải.',
            },
            {
              step: '03',
              title: 'Giải nén & chơi ngay',
              text: 'Giải nén file .zip vừa tải, đảm bảo máy có Java 21 (cho 1.21+), sau đó chạy run.bat (Windows) hoặc run.sh (macOS/Linux).',
            },
          ].map((item) => (
            <div key={item.step} className="rounded-lg border border-[#1c242e] bg-[#0a0d11] p-4 space-y-1.5">
              <div className="font-mono text-[11px] font-bold text-emerald-400">BƯỚC {item.step}</div>
              <div className="font-display text-sm font-semibold text-[#eef4f3]">{item.title}</div>
              <p className="text-[#8ba0a5] leading-relaxed">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Download Channels */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-xl border border-[#202831] bg-[#0f1317] p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#f0f4f3]">
            1. Gói Java Client đầy đủ (.zip)
          </h2>
          <p className="text-sm text-[#92a6ab] leading-relaxed">
            Gồm <code className="font-mono text-xs text-[#e2ecea]">OpsidianClient.java</code> (hỗ trợ Crack &amp; Ely.by), file <code className="font-mono text-xs text-[#e2ecea]">options.txt</code> tối ưu FPS, script <code className="font-mono text-xs text-[#e2ecea]">run.bat / run.sh</code> và danh sách {enabledMods.length} mod ({formatBytes(totalBytes)}).
          </p>
          <label className="flex items-center gap-2.5 rounded-lg border border-[#24303c] bg-[#090c10] px-3.5 py-2.5 cursor-pointer text-xs font-medium text-[#dce7e6]">
            <input
              type="checkbox"
              checked={bundleJars}
              onChange={(e) => setBundleJars(e.target.checked)}
              className="h-4 w-4 accent-emerald-500"
            />
            <span>Đóng gói sẵn file .jar vào thư mục mods/ (tối đa 12 mod / 50MB)</span>
          </label>
          <div className="text-xs text-[#7e9297] tabular-nums">
            Hồ sơ: {activeInstance.name} · MC {activeInstance.mcVersion} · {LOADER_LABELS[activeInstance.loader]} · Tài khoản: {activeAccount.username} · {servers.length} máy chủ
          </div>
        </div>

        <div className="rounded-xl border border-[#202831] bg-[#0f1317] p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#f0f4f3]">
            2. Mở Opsidian như ứng dụng máy tính
          </h2>
          <p className="text-sm text-[#92a6ab] leading-relaxed">
            Tải bộ mở nhanh cửa sổ độc lập (không thanh trình duyệt) cho Windows hoặc macOS/Linux, hoặc cài thẳng PWA từ trình duyệt.
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={buildWebLauncherUrl('windows')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#19222b] hover:bg-[#23303d] border border-[#2a3846] text-xs font-semibold text-[#f0f4f3] transition-colors whitespace-nowrap"
            >
              <MonitorDown className="h-4 w-4 text-emerald-400" />
              <span>Tải bản Windows (.bat)</span>
            </a>
            <a
              href={buildWebLauncherUrl('unix')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#19222b] hover:bg-[#23303d] border border-[#2a3846] text-xs font-semibold text-[#f0f4f3] transition-colors whitespace-nowrap"
            >
              <MonitorDown className="h-4 w-4 text-violet-400" />
              <span>Tải bản macOS/Linux (.sh)</span>
            </a>
          </div>
          <PWAInstallButton />
        </div>
      </section>

      {/* Dedicated Standalone Download Page Banner */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-emerald-500/30 bg-gradient-to-r from-emerald-500/12 via-[#0f171a] to-violet-500/10 p-5">
        <div className="space-y-1">
          <h2 className="font-display text-base font-bold text-[#f3f7f6]">
            Trang web tải về riêng (/download)
          </h2>
          <p className="text-xs text-[#9cb2b5] leading-relaxed">
            Mở trang tải xuống độc lập với hướng dẫn cài đặt 3 bước cho Windows, macOS, Linux và Web App — không hiển thị mã nguồn.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenDownloadPage}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#111920] hover:bg-emerald-500 hover:text-[#061510] border border-emerald-500/40 text-xs font-bold text-emerald-300 transition-colors whitespace-nowrap shrink-0"
        >
          <ExternalLink className="h-4 w-4" />
          <span>Mở trang tải về</span>
        </button>
      </section>

      {/* Collapsed Technical Info (hidden by default so raw source code never clutters UI) */}
      <section className="rounded-xl border border-[#202831] bg-[#0f1317] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowAdvancedCode((prev) => !prev)}
          className="w-full flex items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-[#141a22] transition-colors"
        >
          <span className="flex items-center gap-2.5 text-sm font-medium text-[#b9cbce]">
            <Code2 className="h-4 w-4 text-[#7f9499]" />
            <span>Xem thông tin kỹ thuật gói tải (nâng cao)</span>
          </span>
          <ChevronDown
            className={`h-4 w-4 text-[#7f9499] transition-transform duration-200 ${
              showAdvancedCode ? 'rotate-180 text-emerald-400' : ''
            }`}
          />
        </button>

        {showAdvancedCode && (
          <div className="border-t border-[#1d252f]">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#1d252f] bg-[#0b0e12]">
              <div className="flex flex-wrap items-center gap-1">
                {(
                  [
                    { id: 'java', label: 'OpsidianClient.java' },
                    { id: 'options', label: 'options.txt' },
                    { id: 'bat', label: 'run.bat' },
                    { id: 'index', label: 'modrinth.index.json' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPreviewTab(tab.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-mono transition-colors whitespace-nowrap ${
                      previewTab === tab.id
                        ? 'bg-[#1a2528] text-emerald-400'
                        : 'text-[#8ea2a7] hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleCopyPreview}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-[#9eb2b5] hover:text-emerald-400"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Đã sao chép' : 'Sao chép'}</span>
              </button>
            </div>

            <pre className="p-5 overflow-x-auto text-xs font-mono text-[#c5d6d8] leading-relaxed bg-[#080a0d]">
              {previewCode}
            </pre>
          </div>
        )}
      </section>

      {/* Mod Checklist */}
      {activeInstance.mods.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-[#f0f4f3]">
            Danh sách mod xuất kèm ({enabledMods.length}/{activeInstance.mods.length})
          </h2>
          <div className="overflow-x-auto rounded-xl border border-[#202831] bg-[#0f1317]">
            <table className="w-full text-left border-collapse min-w-[540px]">
              <thead>
                <tr className="border-b border-[#1d252f] text-xs font-medium text-[#7f9499]">
                  <th className="py-3 px-4">Mod</th>
                  <th className="py-3 px-4">Tệp .jar</th>
                  <th className="py-3 px-4">Nguồn</th>
                  <th className="py-3 px-4 text-right">Dung lượng</th>
                  <th className="py-3 px-4 text-right">Tùy chọn</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#181f27] text-sm">
                {activeInstance.mods.map((mod) => (
                  <tr key={mod.id} className="hover:bg-[#141a20]">
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-3">
                        <SafeImage
                          src={mod.iconUrl}
                          alt={mod.title}
                          className="h-8 w-8 rounded object-cover shrink-0 bg-[#1a222b]"
                          fallbackClassName="h-8 w-8 rounded shrink-0"
                          fallbackLabel={mod.title}
                        />
                        <span className="font-medium text-[#f0f4f3] truncate max-w-[200px]">
                          {mod.title}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs text-[#9cb0b4] truncate max-w-[220px]">
                      {mod.fileName}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-[#9eb2b5]">
                      {mod.source === 'curseforge' ? 'CurseForge' : 'Modrinth'}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs text-[#9cb0b4] text-right tabular-nums">
                      {formatBytes(mod.fileSize)}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleMod(activeInstance.id, mod.id)}
                          className={`text-xs font-medium px-2.5 py-1 rounded ${
                            mod.enabled
                              ? 'text-emerald-400 hover:bg-emerald-500/15'
                              : 'text-[#7f9499] hover:bg-[#1c242d]'
                          }`}
                        >
                          {mod.enabled ? 'Đưa vào' : 'Bỏ qua'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveMod(activeInstance.id, mod.id)}
                          className="p-1.5 rounded text-[#8da1a6] hover:text-rose-400 hover:bg-[#26171a]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
