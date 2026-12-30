import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  Gauge,
  Loader2,
  MonitorDown,
  ShieldCheck,
  Sparkles,
  Sword,
  UserCircle2,
} from 'lucide-react';
import type {
  FpsConfig,
  JavaSettings,
  MinecraftInstance,
  PlayerAccount,
  SavedServer,
} from '../types';
import { buildWebLauncherUrl, exportClientZip } from '../lib/api';
import { ASSETS, OPSIDIAN_CLIENT_TAGLINE } from '../lib/constants';
import { SafeImage } from './SafeImage';
import { PWAInstallButton } from './PWAInstallButton';

interface DownloadPageProps {
  activeInstance: MinecraftInstance;
  javaSettings: JavaSettings;
  fpsConfig: FpsConfig;
  activeAccount: PlayerAccount;
  accounts: PlayerAccount[];
  servers: SavedServer[];
  enabledModulesCount: number;
  onBackToLauncher: () => void;
}

export function DownloadPage({
  activeInstance,
  javaSettings,
  fpsConfig,
  activeAccount,
  accounts,
  servers,
  enabledModulesCount,
  onBackToLauncher,
}: DownloadPageProps) {
  const [downloading, setDownloading] = useState(false);
  const [bundleJars, setBundleJars] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  const handleDownloadFull = async () => {
    setDownloading(true);
    setStatusMsg('');
    setError('');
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
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setStatusMsg(`Đã tải xuống thành công: ${filename}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải gói cài đặt lúc này.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07090b] text-[#f0f4f3] relative overflow-x-hidden">
      {/* Subtle Ambient Aurora */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="animate-aurora absolute -top-32 left-1/4 h-[520px] w-[520px] rounded-full bg-emerald-500/10 blur-[120px]" />
        <div className="animate-aurora absolute bottom-0 right-1/4 h-[460px] w-[460px] rounded-full bg-violet-600/12 blur-[120px]" />
      </div>

      {/* Standalone Top Header */}
      <header className="relative z-10 border-b border-[#1b222c] bg-[#0b0e12]/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-violet-500 text-[#06100d]">
              <Sword className="h-5 w-5 stroke-[2.2]" />
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight">
              Opsidian Client
            </span>
          </div>

          <button
            type="button"
            onClick={onBackToLauncher}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#263340] bg-[#121922] hover:bg-[#1a2430] text-xs font-semibold text-white transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Mở Launcher</span>
          </button>
        </div>
      </header>

      <main className="relative z-10 max-w-6xl mx-auto px-5 py-12 space-y-14">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-3xl border border-[#243240] min-h-[380px] flex items-center">
          <SafeImage
            src={ASSETS.heroLandscape}
            alt="Opsidian Client"
            className="absolute inset-0 h-full w-full object-cover"
            fallbackClassName="absolute inset-0 h-full w-full"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#07090b]/95 via-[#07090b]/78 to-[#07090b]/40" />

          <div className="relative z-10 p-8 sm:p-12 lg:p-14 max-w-2xl space-y-5">
            <div className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
              Trang tải về chính thức
            </div>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.08]">
              Tải Opsidian Client
            </h1>
            <p className="text-sm sm:text-base text-[#c5d4d6] leading-relaxed">
              {OPSIDIAN_CLIENT_TAGLINE}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleDownloadFull}
                disabled={downloading}
                className="ops-cta-sheen inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 disabled:opacity-60 text-sm font-bold text-[#061510] transition-all whitespace-nowrap"
              >
                {downloading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Đang chuẩn bị bộ cài...</span>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    <span>Tải bản đầy đủ (.zip)</span>
                  </>
                )}
              </button>

              <a
                href={buildWebLauncherUrl('windows')}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#131a23]/90 hover:bg-[#1d2735] border border-[#2c3a49] text-sm font-semibold text-white transition-colors whitespace-nowrap"
              >
                <MonitorDown className="h-4 w-4 text-emerald-400" />
                <span>Windows App</span>
              </a>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-[#b5c6c9] cursor-pointer">
              <input
                type="checkbox"
                checked={bundleJars}
                onChange={(e) => setBundleJars(e.target.checked)}
                className="h-3.5 w-3.5 accent-emerald-500"
              />
              <span>Đính kèm sẵn file mod .jar của hồ sơ {activeInstance.name}</span>
            </label>

            {statusMsg && (
              <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-4 py-2.5 text-sm text-emerald-200 inline-flex items-center gap-2">
                <Check className="h-4 w-4" />
                <span>{statusMsg}</span>
              </div>
            )}
            {error && (
              <div className="rounded-lg border border-rose-500/35 bg-rose-500/15 px-4 py-2.5 text-sm text-rose-200">
                {error}
              </div>
            )}
          </div>
        </section>

        {/* Platform Cards */}
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-white">
            Chọn phiên bản phù hợp thiết bị của bạn
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="ops-card-hover rounded-2xl border border-[#202831] bg-[#0f1317] p-6 space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <h3 className="font-display text-lg font-bold text-white">
                  Windows (Java &amp; Desktop)
                </h3>
                <p className="text-xs text-[#8da2a5] leading-relaxed">
                  Gói khởi chạy tối ưu FPS cho Windows 10/11 kèm tự động tải mod và cấu hình đồ họa sẵn.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleDownloadFull}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-xs font-bold text-[#061510]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Gói Java (.zip)</span>
                </button>
                <a
                  href={buildWebLauncherUrl('windows')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#19222c] hover:bg-[#23303e] text-xs font-semibold text-white"
                >
                  <span>Shortcut (.bat)</span>
                </a>
              </div>
            </div>

            <div className="ops-card-hover rounded-2xl border border-[#202831] bg-[#0f1317] p-6 space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <h3 className="font-display text-lg font-bold text-white">
                  macOS &amp; Linux
                </h3>
                <p className="text-xs text-[#8da2a5] leading-relaxed">
                  Hỗ trợ OpenJDK/Temurin, đi kèm tệp khởi động nhanh dành riêng cho macOS và các bản Linux phổ biến.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={buildWebLauncherUrl('unix')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-500 hover:bg-violet-400 text-xs font-bold text-white"
                >
                  <MonitorDown className="h-3.5 w-3.5" />
                  <span>Tải bản (.sh)</span>
                </a>
              </div>
            </div>

            <div className="ops-card-hover rounded-2xl border border-[#202831] bg-[#0f1317] p-6 space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <h3 className="font-display text-lg font-bold text-white">
                  Cài thẳng ứng dụng Web
                </h3>
                <p className="text-xs text-[#8da2a5] leading-relaxed">
                  Chạy Opsidian Client như một phần mềm độc lập không thanh trình duyệt trên máy tính.
                </p>
              </div>
              <PWAInstallButton />
            </div>
          </div>
        </section>

        {/* Highlights */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: Sparkles, title: `${enabledModulesCount}+ Module HUD`, desc: 'Keystrokes, CPS, Combo, Zoom, Freelook, 1.7 Animations.' },
            { icon: Gauge, title: 'Siêu tối ưu FPS', desc: 'Tích hợp sẵn cấu hình đồ họa nhẹ và cờ JVM giảm giật lag.' },
            { icon: UserCircle2, title: 'Crack & Ely.by', desc: 'Tạo nhiều tài khoản offline hoặc xác thực Ely.by an toàn.' },
            { icon: ShieldCheck, title: 'Modrinth & CurseForge', desc: 'Tìm kiếm, kiểm tra cập nhật và phân tích lỗi Crash Log.' },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="rounded-xl border border-[#202831] bg-[#0f1317] p-5 space-y-2">
                <Icon className="h-5 w-5 text-emerald-400" />
                <div className="font-display text-sm font-bold text-white">{feat.title}</div>
                <p className="text-xs text-[#879ba0] leading-relaxed">{feat.desc}</p>
              </div>
            );
          })}
        </section>

        {/* Simple 3-Step Guide */}
        <section className="rounded-2xl border border-[#202831] bg-[#0f1317] p-7 space-y-5">
          <h2 className="font-display text-xl font-bold text-white">
            Hướng dẫn cài đặt trong 3 bước
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
            {[
              { step: '01', title: 'Tải gói cài đặt', text: 'Nhấn nút Tải bản đầy đủ (.zip) phía trên để nhận trọn bộ Opsidian Client.' },
              { step: '02', title: 'Giải nén & mở file chạy', text: 'Giải nén vào thư mục riêng, sau đó mở run.bat (Windows) hoặc run.sh (macOS/Linux).' },
              { step: '03', title: 'Vào game & chiến', text: 'Chọn tài khoản Crack/Ely.by, đồng bộ mod chỉ với 1 nhấn và tận hưởng FPS cao.' },
            ].map((s) => (
              <div key={s.step} className="space-y-1.5">
                <div className="font-mono text-xs font-bold text-emerald-400">{s.step}</div>
                <div className="font-display font-semibold text-white">{s.title}</div>
                <p className="text-xs text-[#8da2a5] leading-relaxed">{s.text}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
