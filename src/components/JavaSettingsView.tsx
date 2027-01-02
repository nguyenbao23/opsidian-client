import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FolderOpen,
  Loader2,
  RotateCcw,
  Search,
  Bell,
  ShieldCheck,
  Sparkles,
  Sword,
  Upload,
} from 'lucide-react';
import type {
  FpsConfig,
  JavaSettings,
  JvmPreset,
  MinecraftInstance,
  PlayerAccount,
  SwordSkin,
} from '../types';
import {
  DEFAULT_JAVA_SETTINGS,
  getResolvedJvmArgs,
  getSuggestedJavaTarget,
  JVM_PRESETS,
  SWORD_SKINS,
} from '../lib/constants';
import {
  detectJavaInstallations,
  installJavaRuntimeViaTauri,
  isTauriRuntime,
  openMinecraftDir,
  subscribeLaunchProgress,
  tauriInvoke,
  type DetectedJavaEntry,
} from '../lib/tauriBridge';

interface JavaSettingsViewProps {
  settings: JavaSettings;
  fpsConfig: FpsConfig;
  activeInstance: MinecraftInstance;
  activeAccount: PlayerAccount;
  focusJavaSignal?: number;
  onChange: (next: JavaSettings) => void;
  onUpdateInstanceRam: (instanceId: string, ramMb: number) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => Promise<string>;
}

const PRESET_ORDER: JvmPreset[] = [
  'low_ram_2gb',
  'opsidian_ultra',
  'aikar',
  'zgc',
  'shenandoah',
  'balanced',
  'custom',
];

export function JavaSettingsView({
  settings,
  fpsConfig,
  activeInstance,
  activeAccount,
  focusJavaSignal = 0,
  onChange,
  onUpdateInstanceRam,
  onExportBackup,
  onImportBackup,
}: JavaSettingsViewProps) {
  const [copied, setCopied] = useState(false);
  const [slashCount, setSlashCount] = useState(0);
  const [isSlashing, setIsSlashing] = useState(false);
  const [backupMsg, setBackupMsg] = useState('');
  const [detectingJava, setDetectingJava] = useState(false);
  const [installingJava25, setInstallingJava25] = useState(false);
  const [javaInstallPct, setJavaInstallPct] = useState(0);
  const [detectedJavas, setDetectedJavas] = useState<DetectedJavaEntry[]>([]);
  const [javaMsg, setJavaMsg] = useState('');
  const [javaErr, setJavaErr] = useState('');
  const backupInputRef = useRef<HTMLInputElement>(null);
  const javaPathInputRef = useRef<HTMLInputElement>(null);
  const currentSkin = SWORD_SKINS[settings.swordSkin] || SWORD_SKINS.opsidian;

  useEffect(() => {
    if (focusJavaSignal > 0 && javaPathInputRef.current) {
      javaPathInputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      javaPathInputRef.current.focus();
      javaPathInputRef.current.select();
    }
  }, [focusJavaSignal]);

  const handleDetectJava = async () => {
    setDetectingJava(true);
    setJavaMsg('');
    setJavaErr('');
    if (!isTauriRuntime()) {
      setDetectingJava(false);
      setJavaErr(
        'Tính năng quét C:\\Program Files\\Java và Eclipse Adoptium chỉ hoạt động khi chạy bản desktop Tauri (.exe). Bạn vẫn có thể nhập đường dẫn java.exe thủ công bên dưới.'
      );
      return;
    }
    try {
      const list = await detectJavaInstallations();
      setDetectedJavas(list);
      if (list.length === 0) {
        setJavaErr(
          'Không tìm thấy Java trong C:\\Program Files\\Java hoặc Eclipse Adoptium. Hãy chọn đường dẫn thủ công bên dưới.'
        );
      } else {
        const first = list[0];
        const vNum = Number(first.version);
        const nextTarget: '25' | '21' | '17' | '8' =
          vNum >= 25 ? '25' : vNum >= 21 ? '21' : vNum >= 17 ? '17' : '8';
        onChange({ ...settings, javaPath: first.path, javaTarget: nextTarget });
        setJavaMsg(
          `Đã tìm thấy ${list.length} bản Java và ưu tiên chọn: Java ${first.version}${
            first.isInternal ? ' (Runtime nội bộ)' : ''
          }.`
        );
      }
    } catch (err) {
      setJavaErr(
        err instanceof Error
          ? err.message
          : 'Không thể gọi lệnh detect_java từ backend Rust.'
      );
    } finally {
      setDetectingJava(false);
    }
  };

  const handleInstallJava25 = async () => {
    setInstallingJava25(true);
    setJavaInstallPct(5);
    setJavaErr('');
    setJavaMsg('Đang kết nối Adoptium để tải Java 25 Runtime độc lập vào %appdata%\\.opsidian-client\\runtime...');
    if (!isTauriRuntime()) {
      setInstallingJava25(false);
      setJavaInstallPct(0);
      setJavaMsg('');
      setJavaErr(
        'Tính năng tự tải và giải nén Java 25 Runtime độc lập chỉ hoạt động trên bản desktop Windows (.exe). Khi bấm PLAY trên ứng dụng .exe, hệ thống sẽ tự tải nếu máy chưa có Java 22+.'
      );
      return;
    }
    let unlisten: (() => void) | null = null;
    try {
      unlisten = await subscribeLaunchProgress((evt) => {
        if ((evt.stage || '').toLowerCase().includes('runtime')) {
          if (typeof evt.progress === 'number') setJavaInstallPct(evt.progress);
          if (evt.message) setJavaMsg(evt.message);
        }
      });
      const installed = await installJavaRuntimeViaTauri(25);
      setJavaInstallPct(100);
      if (installed.path) {
        const vNum = Number(installed.version) || 25;
        const nextTarget: '25' | '21' | '17' | '8' = vNum >= 25 ? '25' : vNum >= 21 ? '21' : '17';
        onChange({ ...settings, javaPath: installed.path, javaTarget: nextTarget });
        setDetectedJavas((prev) => [
          installed,
          ...prev.filter((item) => item.path !== installed.path),
        ]);
      }
      setJavaMsg(
        `Đã cài đặt Java ${installed.version} Runtime độc lập tại %appdata%\\.opsidian-client\\runtime và đặt làm mặc định.`
      );
    } catch (err) {
      setJavaErr(
        err instanceof Error
          ? err.message
          : 'Không thể tải Java 25 Runtime tự động. Vui lòng kiểm tra kết nối mạng.'
      );
    } finally {
      if (unlisten) unlisten();
      setInstallingJava25(false);
    }
  };

  const handlePickManualJava = async () => {
    setJavaErr('');
    if (isTauriRuntime()) {
      try {
        const picked = await tauriInvoke<string>('pick_java_path');
        if (picked && typeof picked === 'string') {
          onChange({ ...settings, javaPath: picked });
          setJavaMsg(`Đã chọn đường dẫn Java: ${picked}`);
          return;
        }
      } catch {
        // Fallback to focusing the manual input field
      }
    }
    javaPathInputRef.current?.focus();
    javaPathInputRef.current?.select();
    setJavaMsg('Bạn có thể nhập trực tiếp đường dẫn java.exe hoặc thư mục Launcher vào ô bên trên.');
  };

  const handleOpenMcDir = async () => {
    setJavaErr('');
    try {
      await openMinecraftDir('.opsidian-client');
      setJavaMsg('Đã mở thư mục dữ liệu riêng .opsidian-client (%appdata%\\.opsidian-client).');
    } catch (err) {
      setJavaErr(
        err instanceof Error
          ? err.message
          : 'Chỉ hỗ trợ mở thư mục .opsidian-client khi chạy trong Tauri (.exe).'
      );
    }
  };

  const suggestedJava = getSuggestedJavaTarget(activeInstance.mcVersion);
  const resolvedFlags = getResolvedJvmArgs(settings, fpsConfig, activeAccount.type, activeInstance.ramMb);
  const previewMinRam =
    activeInstance.ramMb <= 2560
      ? Math.min(settings.minRamMb, 512)
      : Math.min(settings.minRamMb, activeInstance.ramMb);
  const previewCommand = `${settings.javaPath || 'java'} -Xms${previewMinRam}M -Xmx${activeInstance.ramMb}M ${resolvedFlags.join(' ')} -jar OpsidianClient.jar --version ${
    activeInstance.mcVersion
  } --username ${activeAccount.username} --width ${settings.resolutionWidth} --height ${
    settings.resolutionHeight
  }${settings.fullscreen ? ' --fullscreen' : ''}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(previewCommand);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6 max-w-4xl animate-ops-enter">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#f0f4f3] tracking-tight">
            Cài đặt Java &amp; Giao diện
          </h1>
          <p className="mt-1 text-sm text-[#8da2a5]">
            Cấu hình JDK, RAM, bộ cờ JVM tối ưu FPS và tùy chọn con trỏ kiếm cho Opsidian Client.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onChange(DEFAULT_JAVA_SETTINGS)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#24303c] bg-[#0f1317] hover:bg-[#192029] text-xs font-medium text-[#c5d4d6] transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Khôi phục mặc định</span>
        </button>
      </div>

      {/* Anti-Crash Mod Guard & In-Game Notifications Toggles */}
      <section className="rounded-xl border border-[#202831] bg-[#0f1317] p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-4.5 w-4.5 text-emerald-400" />
          <div>
            <h2 className="font-display text-base font-semibold text-[#f0f4f3]">
              Chống crash mod &amp; Thông báo trong game
            </h2>
            <p className="text-xs text-[#7f9499]">
              Hai công tắc độc lập giúp kiểm soát việc tự động sửa mod và thông báo nổi bên trong game.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="flex items-start justify-between gap-4 rounded-xl border border-[#1d252f] bg-[#0b0e12] p-4">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#f0f4f3]">
                <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>Tự động tải &amp; dọn dẹp mod chống crash</span>
              </div>
              <p className="text-xs text-[#879ba0] leading-relaxed">
                {settings.autoCleanMods !== false
                  ? 'Đang BẬT: Trước khi bấm PLAY sẽ tự tải thư viện thiếu (cloth-config, forge-config-api-port) và dọn mod sai phiên bản như noisium 1.21.6 trên hồ sơ 1.21.11.'
                  : 'Đang TẮT: Giữ nguyên toàn bộ thư mục mods hiện có, không tự tải thêm hay xóa bớt bất kỳ mod nào.'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.autoCleanMods !== false}
              aria-label="Tự động tải và dọn dẹp mod chống crash"
              onClick={() =>
                onChange({ ...settings, autoCleanMods: settings.autoCleanMods === false })
              }
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                settings.autoCleanMods !== false
                  ? 'border-emerald-400/60 bg-emerald-500'
                  : 'border-[#33414f] bg-[#1a222b]'
              }`}
            >
              <span
                className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition-transform ${
                  settings.autoCleanMods !== false ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          <div className="flex items-start justify-between gap-4 rounded-xl border border-[#1d252f] bg-[#0b0e12] p-4">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#f0f4f3]">
                <Bell className="h-4 w-4 text-violet-400 shrink-0" />
                <span>Thông báo trạng thái &amp; cảnh báo trong game</span>
              </div>
              <p className="text-xs text-[#879ba0] leading-relaxed">
                {settings.inGameNotifications !== false
                  ? 'Đang BẬT: Hiển thị lớp phủ thông báo góc màn hình khi mở Opsidian Client, vừa sửa/dọn mod, báo FPS/RAM tối ưu hoặc cảnh báo sớm xung đột.'
                  : 'Đang TẮT: Ẩn toàn bộ thông báo nổi bên trong giao diện game.'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.inGameNotifications !== false}
              aria-label="Thông báo trạng thái và cảnh báo trong game"
              onClick={() =>
                onChange({
                  ...settings,
                  inGameNotifications: settings.inGameNotifications === false,
                })
              }
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                settings.inGameNotifications !== false
                  ? 'border-violet-400/60 bg-violet-500'
                  : 'border-[#33414f] bg-[#1a222b]'
              }`}
            >
              <span
                className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition-transform ${
                  settings.inGameNotifications !== false ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* Sword Cursor Preferences */}
      <section className="rounded-xl border border-[#202831] bg-[#0f1317] p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Sword className="h-4.5 w-4.5 text-emerald-400" />
          <h2 className="font-display text-base font-semibold text-[#f0f4f3]">
            Con trỏ thanh kiếm &amp; Hiệu ứng chém
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="flex items-center justify-between gap-3 rounded-lg border border-[#1d252f] bg-[#0b0e12] px-4 py-3 cursor-pointer text-sm text-[#e0eaec]">
            <div>
              <div className="font-medium">Bật con trỏ thanh kiếm Opsidian</div>
              <div className="text-xs text-[#7f9499]">Nhấn chuột trái để chém kèm tia sáng</div>
            </div>
            <input
              type="checkbox"
              checked={settings.swordCursorEnabled}
              onChange={(e) =>
                onChange({ ...settings, swordCursorEnabled: e.target.checked })
              }
              className="h-4 w-4 accent-emerald-500"
            />
          </label>

          <label className="flex items-center justify-between gap-3 rounded-lg border border-[#1d252f] bg-[#0b0e12] px-4 py-3 cursor-pointer text-sm text-[#e0eaec]">
            <div>
              <div className="font-medium">Âm thanh khi chém</div>
              <div className="text-xs text-[#7f9499]">Hiệu ứng âm thanh lưỡi kiếm kim loại nhẹ</div>
            </div>
            <input
              type="checkbox"
              checked={settings.swordSoundEnabled}
              onChange={(e) =>
                onChange({ ...settings, swordSoundEnabled: e.target.checked })
              }
              className="h-4 w-4 accent-violet-500"
            />
          </label>
        </div>

        <div className="space-y-2 pt-2 border-t border-[#1b232c]">
          <div className="text-xs font-medium text-[#9fb2b5]">
            Chọn mẫu thanh kiếm
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {(Object.keys(SWORD_SKINS) as SwordSkin[]).map((skinKey) => {
              const skin = SWORD_SKINS[skinKey];
              const active = settings.swordSkin === skinKey;
              return (
                <button
                  key={skinKey}
                  type="button"
                  onClick={() => onChange({ ...settings, swordSkin: skinKey })}
                  className={`ops-card-hover flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                    active
                      ? 'border-emerald-500/80 bg-[#131e1b]'
                      : 'border-[#1d252f] bg-[#0b0e12] hover:border-[#32404f]'
                  }`}
                >
                  <span
                    className="h-5 w-5 rounded-full shrink-0"
                    style={{
                      background: `linear-gradient(135deg, ${skin.tip}, ${skin.mid}, ${skin.base})`,
                    }}
                  />
                  <span className="text-xs font-medium text-[#e6eeef] truncate">
                    {skin.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Sword Slash Preview Pad */}
        <button
          type="button"
          onClick={() => {
            setSlashCount((c) => c + 1);
            setIsSlashing(false);
            requestAnimationFrame(() => setIsSlashing(true));
          }}
          className="relative w-full overflow-hidden rounded-xl border border-[#1f2934] bg-[#080b0f] hover:border-emerald-500/40 px-5 py-5 flex items-center justify-between gap-4 text-left transition-colors"
        >
          <div className="space-y-1 min-w-0">
            <div className="text-xs font-semibold text-[#f0f4f3]">
              Thử vung kiếm: {currentSkin.label}
            </div>
            <div className="text-[11px] text-[#7f9499]">
              Nhấn vào đây để xem góc lưỡi kiếm và ánh sáng {slashCount > 0 ? `· Đã vung ${slashCount} lần` : ''}
            </div>
          </div>

          <div className="relative h-14 w-24 shrink-0 flex items-center justify-center">
            <div
              className="absolute inset-0 rounded-full opacity-25 blur-xl"
              style={{ background: currentSkin.mid }}
            />
            <svg
              width="52"
              height="52"
              viewBox="0 0 36 36"
              fill="none"
              className={isSlashing ? 'sword-slashing' : ''}
              onAnimationEnd={() => setIsSlashing(false)}
              style={{ transformOrigin: '26px 26px' }}
            >
              <defs>
                <linearGradient id={`previewBlade-${settings.swordSkin}`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor={currentSkin.tip} />
                  <stop offset="52%" stopColor={currentSkin.mid} />
                  <stop offset="100%" stopColor={currentSkin.base} />
                </linearGradient>
              </defs>
              <path
                d="M2 2 L11 4 L25 18 L21 22 L7 8 L2 2Z"
                fill={`url(#previewBlade-${settings.swordSkin})`}
                stroke="#07090b"
                strokeWidth="1.2"
              />
              <path d="M18 25 L26 17 L28 19 L20 27 Z" fill={currentSkin.guard} stroke="#07090b" strokeWidth="1" />
              <path d="M23 23 L29 29 L27 31 L21 25 Z" fill="#1e1b29" stroke="#07090b" strokeWidth="1" />
              <circle cx="29" cy="30" r="2.2" fill={currentSkin.pommel} stroke="#07090b" strokeWidth="1" />
            </svg>
          </div>
        </button>
      </section>

      {/* Java Runtime */}
      <section className="rounded-xl border border-[#202831] bg-[#0f1317] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-base font-semibold text-[#f0f4f3]">
            Java Runtime &amp; RAM
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDetectJava}
              disabled={detectingJava || installingJava25}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/45 bg-emerald-500/12 hover:bg-emerald-500/22 disabled:opacity-60 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition-colors whitespace-nowrap"
            >
              {detectingJava ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Search className="h-3.5 w-3.5" />
              )}
              <span>Tự động tìm Java</span>
            </button>
            <button
              type="button"
              onClick={handleInstallJava25}
              disabled={installingJava25 || detectingJava}
              className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/50 bg-violet-500/15 hover:bg-violet-500/25 disabled:opacity-60 px-3 py-1.5 text-xs font-semibold text-violet-200 transition-colors whitespace-nowrap"
            >
              {installingJava25 ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              <span>
                {installingJava25
                  ? `Đang tải Java 25 (${javaInstallPct}%)...`
                  : 'Tự động tải Java 25 (Khuyên dùng cho 1.21.11)'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleOpenMcDir}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2b3947] bg-[#141a22] hover:bg-[#1d2632] px-3 py-1.5 text-xs font-medium text-[#d5e2e4] transition-colors whitespace-nowrap"
            >
              <FolderOpen className="h-3.5 w-3.5 text-emerald-400" />
              <span>Mở thư mục .opsidian-client</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-xs font-medium text-[#9fb2b5]">
                Đường dẫn thực thi Java
              </label>
              <button
                type="button"
                onClick={handlePickManualJava}
                className="text-[11px] font-medium text-violet-300 hover:text-violet-200 transition-colors whitespace-nowrap"
              >
                Chọn đường dẫn Launcher/Java thủ công
              </button>
            </div>
            <input
              ref={javaPathInputRef}
              type="text"
              value={settings.javaPath}
              onChange={(e) => onChange({ ...settings, javaPath: e.target.value })}
              placeholder="C:\\Program Files\\Java\\jdk-21\\bin\\java.exe"
              className="w-full rounded-lg border border-[#26313d] bg-[#090c10] px-3.5 py-2.5 text-sm font-mono text-[#f0f4f3] focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-col justify-end">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-[#9fb2b5]">Phiên bản JDK mục tiêu</span>
              <span className="text-[#7e9297]">Khuyến nghị: Java {suggestedJava}</span>
            </div>
            <div className="inline-flex items-center p-1 rounded-lg bg-[#090c10] border border-[#202934] w-fit">
              {(['25', '21', '17', '8'] as const).map((ver) => (
                <button
                  key={ver}
                  type="button"
                  onClick={() => onChange({ ...settings, javaTarget: ver })}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-mono font-medium transition-colors tabular-nums ${
                    settings.javaTarget === ver
                      ? 'bg-emerald-500 text-[#061510]'
                      : 'text-[#9ab0b3] hover:text-white'
                  }`}
                >
                  Java {ver}
                </button>
              ))}
            </div>
          </div>
        </div>

        {javaMsg && (
          <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
            {javaMsg}
          </div>
        )}
        {javaErr && (
          <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200 leading-relaxed">
            {javaErr}
          </div>
        )}

        {detectedJavas.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-medium text-[#9fb2b5]">
              Các bản Java phát hiện trên máy ({detectedJavas.length})
            </div>
            <div className="flex flex-wrap gap-2">
              {detectedJavas.map((jdk) => {
                const selected = settings.javaPath === jdk.path;
                return (
                  <button
                    key={jdk.path}
                    type="button"
                    onClick={() => {
                      const vNum = Number(jdk.version);
                      const nextTarget: '25' | '21' | '17' | '8' =
                        vNum >= 25 ? '25' : vNum >= 21 ? '21' : vNum >= 17 ? '17' : '8';
                      onChange({ ...settings, javaPath: jdk.path, javaTarget: nextTarget });
                    }}
                    className={`rounded-lg border px-3 py-1.5 text-left text-xs transition-colors ${
                      selected
                        ? 'border-emerald-500/70 bg-emerald-500/15 text-emerald-200'
                        : 'border-[#25313e] bg-[#0b0e12] text-[#c5d4d6] hover:border-[#3c4d5e]'
                    }`}
                  >
                    <span className="font-semibold">Java {jdk.version}</span>
                    {jdk.isInternal ? (
                      <span className="ml-1.5 text-[10px] font-semibold text-violet-300">· Nội bộ</span>
                    ) : null}
                    {jdk.vendor ? <span className="text-[#889ea4]"> · {jdk.vendor}</span> : null}
                    <span className="block font-mono text-[10px] text-[#788e94] truncate max-w-[320px]">
                      {jdk.path}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="space-y-4 pt-3 border-t border-[#1c242d]">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#9fb2b5]">RAM tối đa cho {activeInstance.name} (-Xmx)</span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onUpdateInstanceRam(activeInstance.id, 2048);
                    onChange({
                      ...settings,
                      ramMb: 2048,
                      minRamMb: 512,
                      jvmPreset: 'low_ram_2gb',
                    });
                    setJavaErr('');
                    setJavaMsg(
                      'Đã bật chế độ Siêu nhẹ 2GB RAM (-Xms512M -Xmx2048M, region 4M, gộp chuỗi tiết kiệm RAM).'
                    );
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-cyan-500/40 bg-cyan-500/10 px-2 py-0.5 text-[11px] font-medium text-cyan-300 hover:bg-cyan-500/20 transition-colors whitespace-nowrap"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>Tối ưu 2GB RAM</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const enabledMods = activeInstance.mods.filter((m) => m.enabled);
                    const hasShader = enabledMods.some((m) => {
                      const hay = `${m.slug} ${m.title} ${m.fileName}`.toLowerCase();
                      return m.projectType === 'shader' || hay.includes('iris') || hay.includes('oculus') || hay.includes('shader');
                    });
                    let recommended = 4096;
                    let reason = 'nhẹ (≤15 mod)';
                    if (hasShader || enabledMods.length > 45) {
                      recommended = 8192;
                      reason = hasShader ? 'có shader' : `nhiều mod (${enabledMods.length} mod)`;
                    } else if (enabledMods.length > 15) {
                      recommended = 6144;
                      reason = `vừa (${enabledMods.length} mod)`;
                    }
                    onUpdateInstanceRam(activeInstance.id, recommended);
                    onChange({
                      ...settings,
                      ramMb: recommended,
                      minRamMb: Math.min(settings.minRamMb, Math.max(1024, Math.floor(recommended / 2))),
                    });
                    setJavaErr('');
                    setJavaMsg(`Đã tự tối ưu RAM lên ${recommended / 1024} GB cho hồ sơ ${reason}.`);
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/20 transition-colors whitespace-nowrap"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>Gợi ý RAM tự động</span>
                </button>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={1024}
                    max={32768}
                    step={256}
                    value={activeInstance.ramMb}
                    onChange={(e) => {
                      const raw = Number(e.target.value);
                      if (!Number.isFinite(raw)) return;
                      const nextRam = Math.max(1024, Math.min(32768, Math.round(raw)));
                      onUpdateInstanceRam(activeInstance.id, nextRam);
                      onChange({
                        ...settings,
                        ramMb: nextRam,
                        minRamMb: Math.min(settings.minRamMb, nextRam),
                      });
                    }}
                    aria-label="Nhập RAM tối đa (MB)"
                    className="w-20 rounded-md border border-[#2a3644] bg-[#090c10] px-2 py-1 font-mono text-xs text-emerald-300 text-right tabular-nums focus:border-emerald-500 focus:outline-none"
                  />
                  <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                    MB ({(activeInstance.ramMb / 1024).toFixed(1)} GB)
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[2, 4, 6, 8, 12, 16, 24].map((gb) => {
                const mb = gb * 1024;
                const active = activeInstance.ramMb === mb;
                return (
                  <button
                    key={gb}
                    type="button"
                    onClick={() => {
                      onUpdateInstanceRam(activeInstance.id, mb);
                      onChange({
                        ...settings,
                        ramMb: mb,
                        minRamMb: Math.min(settings.minRamMb, mb),
                      });
                    }}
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

            <input
              type="range"
              min={1024}
              max={24576}
              step={512}
              value={Math.min(24576, activeInstance.ramMb)}
              onChange={(e) => {
                const nextRam = Number(e.target.value);
                onUpdateInstanceRam(activeInstance.id, nextRam);
                onChange({
                  ...settings,
                  ramMb: nextRam,
                  minRamMb: Math.min(settings.minRamMb, nextRam),
                });
              }}
              className="w-full emerald-slider"
            />
            {activeInstance.ramMb < 1536 && (
              <p className="text-[11px] text-amber-300">
                Cảnh báo: RAM dưới 1.5 GB dễ bị lỗi hết bộ nhớ (OutOfMemory). Hãy chọn tối thiểu 2 GB và bật chế độ Siêu nhẹ 2GB RAM.
              </p>
            )}
            {activeInstance.ramMb >= 1536 && activeInstance.ramMb <= 2560 && (
              <p className="text-[11px] text-emerald-300">
                Chế độ 2GB RAM đang bật: tự dùng -Xms512M, G1HeapRegionSize=4M, gộp chuỗi tiết kiệm RAM, giảm render distance và bỏ qua mod nặng (C2ME/VMP) để chạy mượt.
              </p>
            )}
            {activeInstance.ramMb > 12288 && (
              <p className="text-[11px] text-amber-300">
                Lưu ý: cấp quá 12 GB chỉ nên dùng cho gói mod nặng hoặc shader độ phân giải cao.
              </p>
            )}
          </div>

          <div>
            <div className="flex justify-between text-xs mb-2">
              <span className="text-[#9fb2b5]">RAM khởi đầu (-Xms)</span>
              <span className="font-mono text-[#d4e2e4] tabular-nums">
                {Math.min(settings.minRamMb, activeInstance.ramMb)} MB ({(Math.min(settings.minRamMb, activeInstance.ramMb) / 1024).toFixed(1)} GB)
              </span>
            </div>
            <input
              type="range"
              min={512}
              max={Math.max(1024, activeInstance.ramMb)}
              step={512}
              value={Math.min(settings.minRamMb, activeInstance.ramMb)}
              onChange={(e) => onChange({ ...settings, minRamMb: Number(e.target.value) })}
              className="w-full obsidian-slider"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-3 border-t border-[#1c242d]">
          <div>
            <label className="block text-xs font-medium text-[#9fb2b5] mb-1.5">
              Chiều rộng (px)
            </label>
            <input
              type="number"
              min={640}
              max={7680}
              value={settings.resolutionWidth}
              onChange={(e) =>
                onChange({
                  ...settings,
                  resolutionWidth: Math.max(640, Number(e.target.value) || 1280),
                })
              }
              className="w-full rounded-lg border border-[#26313d] bg-[#090c10] px-3 py-2 text-sm font-mono text-[#f0f4f3] tabular-nums focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#9fb2b5] mb-1.5">
              Chiều cao (px)
            </label>
            <input
              type="number"
              min={480}
              max={4320}
              value={settings.resolutionHeight}
              onChange={(e) =>
                onChange({
                  ...settings,
                  resolutionHeight: Math.max(480, Number(e.target.value) || 720),
                })
              }
              className="w-full rounded-lg border border-[#26313d] bg-[#090c10] px-3 py-2 text-sm font-mono text-[#f0f4f3] tabular-nums focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div className="flex items-end col-span-2 sm:col-span-1">
            <label className="flex items-center gap-2.5 w-full rounded-lg border border-[#26313d] bg-[#090c10] px-3.5 py-2 cursor-pointer text-sm text-[#dce5e6]">
              <input
                type="checkbox"
                checked={settings.fullscreen}
                onChange={(e) => onChange({ ...settings, fullscreen: e.target.checked })}
                className="h-4 w-4 accent-emerald-500"
              />
              <span>Toàn màn hình</span>
            </label>
          </div>
        </div>
      </section>

      {/* JVM Flags Presets */}
      <section className="rounded-xl border border-[#202831] bg-[#0f1317] p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-[#f0f4f3]">
          Bộ tham số JVM tối ưu FPS
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {PRESET_ORDER.map((presetId) => {
            const preset = JVM_PRESETS[presetId];
            const active = settings.jvmPreset === presetId;
            return (
              <button
                key={presetId}
                type="button"
                onClick={() => onChange({ ...settings, jvmPreset: presetId })}
                className={`ops-card-hover text-left rounded-lg border p-3.5 ${
                  active
                    ? 'border-emerald-500/75 bg-[#121e1b]'
                    : 'border-[#1d252f] bg-[#0b0e12] hover:border-[#32404e]'
                }`}
              >
                <div className="text-sm font-semibold text-[#f0f4f3]">
                  {preset.label}
                </div>
                <div className="mt-1 text-xs text-[#85999e] leading-relaxed">
                  {preset.description}
                </div>
              </button>
            );
          })}
        </div>

        <div>
          <label className="block text-xs font-medium text-[#9fb2b5] mb-1.5">
            {settings.jvmPreset === 'custom'
              ? 'Tham số JVM tùy chỉnh'
              : 'Tham số bổ sung (tùy chọn)'}
          </label>
          <textarea
            rows={2}
            value={settings.customJvmArgs}
            onChange={(e) => onChange({ ...settings, customJvmArgs: e.target.value })}
            placeholder="-Dfml.readTimeout=120"
            className="w-full rounded-lg border border-[#26313d] bg-[#090c10] px-3.5 py-2.5 text-xs font-mono text-[#f0f4f3] placeholder:text-[#55686e] focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div className="rounded-lg border border-[#1d252f] bg-[#090c10] p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#8ba0a4]">
              Xem trước lệnh khởi chạy đầy đủ ({resolvedFlags.length} cờ JVM)
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 hover:text-emerald-300"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Đã sao chép' : 'Sao chép'}</span>
            </button>
          </div>
          <pre className="text-xs font-mono text-[#b9ccc9] whitespace-pre-wrap break-all leading-relaxed">
            {previewCommand}
          </pre>
        </div>
      </section>

      {/* Full Launcher Backup & Restore */}
      <section className="rounded-xl border border-[#202831] bg-[#0f1317] p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold text-[#f0f4f3]">
            Sao lưu &amp; Khôi phục dữ liệu
          </h2>
          <p className="mt-1 text-xs text-[#879ba0]">
            Xuất toàn bộ hồ sơ, danh sách mod, máy chủ, cấu hình FPS và tài khoản (không bao gồm mật khẩu) thành 1 file JSON để chuyển sang máy khác.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              onExportBackup();
              setBackupMsg('Đã tải xuống bản sao lưu JSON của Opsidian Client.');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#16202a] hover:bg-[#1f2d3b] border border-[#2a3846] text-xs font-semibold text-[#f0f4f3] transition-colors whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5 text-emerald-400" />
            <span>Xuất bản sao lưu (.json)</span>
          </button>

          <input
            ref={backupInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              try {
                const msg = await onImportBackup(file);
                setBackupMsg(msg);
              } catch (err) {
                setBackupMsg(err instanceof Error ? err.message : 'Không thể khôi phục tệp sao lưu.');
              } finally {
                e.target.value = '';
              }
            }}
          />
          <button
            type="button"
            onClick={() => backupInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#16202a] hover:bg-[#1f2d3b] border border-[#2a3846] text-xs font-semibold text-[#f0f4f3] transition-colors whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5 text-violet-400" />
            <span>Khôi phục từ tệp (.json)</span>
          </button>
        </div>

        {backupMsg && (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-200">
            {backupMsg}
          </div>
        )}
      </section>
    </div>
  );
}
