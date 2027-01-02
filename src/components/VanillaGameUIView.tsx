import { useState } from 'react';
import {
  Award,
  BarChart3,
  Bug,
  Check,
  Coins,
  Crosshair,
  Globe,
  Languages,
  LogOut,
  MessageSquare,
  Palette,
  Play,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  User,
  Wifi,
  X,
} from 'lucide-react';
import type {
  ClientModule,
  McUiTheme,
  MinecraftInstance,
  NavView,
  PlayerAccount,
  SavedServer,
  WalletState,
} from '../types';
import { getAccountTypeLabel, getVersionArtwork, MC_UI_THEMES, resolveAccountAvatar, STORE_ITEMS } from '../lib/constants';
import { LANGUAGES, TRANSLATIONS, type LanguageCode } from '../lib/i18n';
import { SafeImage } from './SafeImage';
import { StoreItemArt } from './StoreItemArt';
import { CrosshairGraphic, loadCrosshairConfig } from './CrosshairDesigner';
import { HudDragCanvas } from './HudDragCanvas';

interface VanillaGameUIViewProps {
  activeInstance: MinecraftInstance;
  activeAccount: PlayerAccount;
  servers: SavedServer[];
  modules: ClientModule[];
  wallet: WalletState;
  uiTheme: McUiTheme;
  lang: LanguageCode;
  onChangeLang: (lang: LanguageCode) => void;
  onChangeUiTheme: (theme: McUiTheme) => void;
  onNavigate: (view: NavView) => void;
  onOpenDownloadPage: () => void;
  onOpenCrashAnalyzer: () => void;
  inGameNotifications?: boolean;
  autoCleanMods?: boolean;
  onToggleInGameNotifications?: (enabled: boolean) => void;
  onToggleAutoCleanMods?: (enabled: boolean) => void;
  onUpdateModule?: (id: string, patch: Partial<ClientModule>) => void;
  onResetModulePositions?: () => void;
  onOpenOpsidianSettings?: () => void;
  onOpenModulesOverlay?: () => void;
}

type ScreenMode =
  | 'title'
  | 'multiplayer'
  | 'pause'
  | 'hud'
  | 'advancements'
  | 'statistics'
  | 'lan'
  | 'language'
  | 'options';

const SAMPLE_ADVANCEMENTS = [
  { title: 'Minecraft', desc: 'The heart and story of the game', done: true },
  { title: 'Stone Age', desc: 'Mine stone with your new pickaxe', done: true },
  { title: 'Acquire Hardware', desc: 'Smelt an iron ingot', done: true },
  { title: 'Diamonds!', desc: 'Acquire diamonds', done: true },
  { title: 'We Need to Go Deeper', desc: 'Build, light and enter a Nether Portal', done: false },
  { title: 'Free the End', desc: 'Defeat the Ender Dragon', done: false },
];

export function VanillaGameUIView({
  activeInstance,
  activeAccount,
  servers,
  modules,
  wallet,
  uiTheme,
  lang,
  onChangeLang,
  onChangeUiTheme,
  onNavigate,
  onOpenDownloadPage,
  onOpenCrashAnalyzer,
  inGameNotifications = true,
  autoCleanMods = true,
  onToggleInGameNotifications,
  onToggleAutoCleanMods,
  onUpdateModule,
  onResetModulePositions,
  onOpenOpsidianSettings,
  onOpenModulesOverlay,
}: VanillaGameUIViewProps) {
  const [screen, setScreen] = useState<ScreenMode>('title');
  const [joiningServer, setJoiningServer] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [hudToastDismissed, setHudToastDismissed] = useState(false);
  const [hudEditMode, setHudEditMode] = useState(true);
  const [bgTilt, setBgTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });
  const [lanMode, setLanMode] = useState<'Survival' | 'Creative' | 'Adventure' | 'Spectator'>('Survival');
  const [lanCheats, setLanCheats] = useState(false);

  const t = TRANSLATIONS[lang];
  const theme = MC_UI_THEMES[uiTheme] || MC_UI_THEMES.obsidian_emerald;
  const enabledModules = modules.filter((m) => m.enabled);
  const currentLangObj = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];
  const secondsProgress = wallet.secondsPlayedInGame % 60;
  const equippedPet = STORE_ITEMS.find((i) => i.id === wallet.equippedPetId);
  const equippedCosmetic = STORE_ITEMS.find((i) => i.id === wallet.equippedCosmeticId);
  const equippedEmote = STORE_ITEMS.find((i) => i.id === wallet.equippedEmoteId);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => {
      setNotice((prev) => (prev === msg ? '' : prev));
    }, 3200);
  };

  return (
    <div className="space-y-6 animate-ops-enter">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#f0f4f3] tracking-tight">
            {t.nav.gameui} — Opsidian Client
          </h1>
          <p className="mt-1 text-sm text-[#8da2a5]">{t.mc.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-lg bg-[#0f1317] border border-[#202831]">
          {(
            [
              { id: 'title', label: t.mc.titleMode },
              { id: 'multiplayer', label: t.mc.multiplayerMode },
              { id: 'pause', label: t.mc.pauseMode },
              { id: 'hud', label: t.ui.hudAndCrosshair },
              { id: 'language', label: `${t.common.language} (16)` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setScreen(item.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                screen === item.id
                  ? 'bg-emerald-500 text-[#061510]'
                  : 'text-[#9eb2b7] hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Redesigned Minecraft Screen */}
      <section
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return;
          const nx = (e.clientX - rect.left) / rect.width - 0.5;
          const ny = (e.clientY - rect.top) / rect.height - 0.5;
          setBgTilt({ rx: -ny * 3.2, ry: nx * 4.2 });
        }}
        onPointerLeave={() => setBgTilt({ rx: 0, ry: 0 })}
        className="relative overflow-hidden rounded-2xl border min-h-[540px] flex flex-col justify-between p-5 sm:p-8 shadow-2xl"
        style={{ borderColor: theme.border }}
      >
        <div
          className="absolute -inset-4 transition-transform duration-500 ease-out will-change-transform"
          style={{
            transform: `perspective(1200px) rotateX(${bgTilt.rx}deg) rotateY(${bgTilt.ry}deg) scale(1.06)`,
          }}
        >
          <SafeImage
            src={getVersionArtwork(activeInstance.mcVersion)}
            alt={`Không gian 3D Minecraft ${activeInstance.mcVersion}`}
            className="h-full w-full object-cover"
            fallbackClassName="h-full w-full"
          />
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#05080c]/88 via-[#070b11]/45 to-[#05080c]/60"
        />

        {/* Top Bar inside Minecraft */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div
            className="inline-flex items-center gap-2.5 rounded-lg px-3 py-1.5 border backdrop-blur-md text-xs font-medium text-white"
            style={{ background: theme.panelBg, borderColor: theme.border }}
          >
            <SafeImage
              src={resolveAccountAvatar(activeAccount)}
              alt={activeAccount.username}
              className="h-6 w-6 rounded object-cover"
              fallbackClassName="h-6 w-6 rounded"
              fallbackLabel={activeAccount.username}
            />
            <span>{activeAccount.username}</span>
            <span style={{ color: theme.accent }}>
              {getAccountTypeLabel(activeAccount.type)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Live +1 Xu / 60s Playtime Tracker */}
            <button
              type="button"
              onClick={() => onNavigate('store')}
              className="inline-flex items-center gap-2 rounded-lg px-3 py-1.5 border border-amber-400/35 bg-black/60 backdrop-blur-md text-xs text-amber-200 hover:brightness-110 transition-all"
              title="1 phút chơi trong game = +1 Xu"
            >
              <Coins className="h-3.5 w-3.5 text-amber-400" />
              <span className="font-mono font-bold tabular-nums">{wallet.coins} Xu</span>
              <span className="w-12 h-1.5 rounded-full bg-white/15 overflow-hidden">
                <span
                  className="block h-full bg-amber-400 transition-all duration-500"
                  style={{ width: `${(secondsProgress / 60) * 100}%` }}
                />
              </span>
              <span className="font-mono text-[10px] text-amber-300/85 tabular-nums">
                {secondsProgress}s
              </span>
            </button>

            <button
              type="button"
              onClick={() => setScreen('language')}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 border backdrop-blur-md text-xs font-medium text-white hover:brightness-125 transition-all"
              style={{ background: theme.panelBg, borderColor: theme.border }}
              title={t.common.language}
            >
              <Languages className="h-3.5 w-3.5" style={{ color: theme.accent }} />
              <span className="font-mono">{currentLangObj.flag}</span>
              <span className="hidden sm:inline">{currentLangObj.nativeName}</span>
            </button>

            <div
              className="rounded-lg px-3 py-1.5 border backdrop-blur-md font-mono text-xs text-white tabular-nums"
              style={{ background: theme.panelBg, borderColor: theme.border }}
            >
              MC {activeInstance.mcVersion} · {enabledModules.length} Modules
            </div>
          </div>
        </div>

        {/* Equipped Store Loadout Floating Preview */}
        {(equippedPet || equippedCosmetic || equippedEmote) && (
          <div className="relative z-10 mt-3 self-end flex items-center gap-2 rounded-xl border border-white/12 bg-black/55 backdrop-blur-md px-3 py-1.5">
            {equippedCosmetic && (
              <div className="flex items-center gap-1.5 text-[11px] text-[#e5f0f0]" title={equippedCosmetic.name}>
                <StoreItemArt kind={equippedCosmetic.iconKind} accent={equippedCosmetic.accent} secondary={equippedCosmetic.secondary} className="h-6 w-6" />
                <span className="hidden md:inline">{equippedCosmetic.name}</span>
              </div>
            )}
            {equippedPet && (
              <div className="flex items-center gap-1.5 text-[11px] text-[#e5f0f0]" title={equippedPet.name}>
                <StoreItemArt kind={equippedPet.iconKind} accent={equippedPet.accent} secondary={equippedPet.secondary} className="h-6 w-6" />
                <span className="hidden md:inline">{equippedPet.name}</span>
              </div>
            )}
            {equippedEmote && (
              <button
                type="button"
                onClick={() => showNotice(`Đang thực hiện hành động: ${equippedEmote.name}`)}
                className="flex items-center gap-1.5 text-[11px] text-emerald-300 hover:text-emerald-200 pl-1"
                title={`Dùng hành động ${equippedEmote.name}`}
              >
                <StoreItemArt kind={equippedEmote.iconKind} accent={equippedEmote.accent} secondary={equippedEmote.secondary} className="h-6 w-6" />
                <span className="hidden sm:inline">{equippedEmote.name}</span>
              </button>
            )}
          </div>
        )}

        {/* Transient In-Game Notice */}
        {inGameNotifications && notice && (
          <div className="relative z-20 mx-auto mt-3 rounded-lg border border-emerald-400/45 bg-[#091513]/95 backdrop-blur px-4 py-2 text-xs font-medium text-emerald-200 animate-ops-modal">
            {notice}
          </div>
        )}

        {/* Corner In-Game Toast / HUD Overlay */}
        {inGameNotifications && !hudToastDismissed && (
          <div
            className="absolute top-16 right-4 sm:right-6 z-20 w-[260px] sm:w-[290px] rounded-xl border p-3 backdrop-blur-md shadow-xl animate-ops-enter"
            style={{ background: theme.panelBg, borderColor: theme.border }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldCheck className="h-4 w-4 shrink-0" style={{ color: theme.accent }} />
                <div className="text-[11px] font-bold text-white truncate">
                  Opsidian HUD · Sẵn sàng
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHudToastDismissed(true)}
                className="text-white/50 hover:text-white transition-colors"
                aria-label="Ẩn thông báo HUD"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mt-1.5 space-y-1 text-[10px] text-white/80 leading-relaxed">
              <div>
                MC <span className="font-mono font-semibold text-white">{activeInstance.mcVersion}</span> · RAM{' '}
                <span className="font-mono font-semibold text-emerald-300">
                  {(activeInstance.ramMb / 1024).toFixed(1)} GB
                </span>{' '}
                · {activeInstance.mods.filter((m) => m.enabled).length} mod
              </div>
              <div className="text-white/65">
                {autoCleanMods
                  ? 'Chống crash BẬT · Đã lọc noisium & kiểm tra thư viện.'
                  : 'Chống crash TẮT · Giữ nguyên thư mục mods hiện tại.'}
              </div>
              {activeInstance.mods.some(
                (m) => m.enabled && `${m.slug} ${m.fileName}`.toLowerCase().includes('noisium')
              ) && (
                <div className="text-amber-300 font-medium">
                  Cảnh báo sớm: phát hiện Noisium có thể lệch phiên bản 1.21.11.
                </div>
              )}
            </div>
          </div>
        )}

        {/* TITLE SCREEN */}
        {screen === 'title' && (
          <div className="relative z-10 flex flex-col items-center text-center my-6 space-y-5">
            <div className="space-y-1.5">
              <div
                className="font-display text-4xl sm:text-6xl font-extrabold tracking-tight text-white drop-shadow-lg"
                style={{ textShadow: `0 0 40px ${theme.accent}55` }}
              >
                OPSIDIAN CLIENT
              </div>
              <div className="text-xs sm:text-sm font-medium tracking-widest uppercase" style={{ color: theme.accent }}>
                Minecraft Java Edition · {activeInstance.mcVersion}
              </div>
            </div>

            <div className="w-full max-w-sm space-y-2.5">
              <button
                type="button"
                onClick={onOpenDownloadPage}
                className="ops-cta-sheen w-full py-3 rounded-xl font-display font-bold text-sm tracking-wide text-[#06100d] transition-all duration-200 hover:scale-[1.015] shadow-lg flex items-center justify-center gap-2"
                style={{ background: `linear-gradient(90deg, ${theme.accent}, ${theme.accentSecondary})` }}
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{t.mc.singleplayer}</span>
              </button>

              <button
                type="button"
                onClick={() => setScreen('multiplayer')}
                className="w-full py-2.5 rounded-xl border border-white/15 backdrop-blur-xl font-display font-semibold text-sm text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] hover:brightness-125 hover:scale-[1.01] transition-all duration-200"
                style={{ background: theme.panelBg, borderColor: theme.border }}
              >
                {t.mc.multiplayer} ({servers.length})
              </button>

              <button
                type="button"
                onClick={() => setScreen('pause')}
                className="w-full py-2.5 rounded-xl border backdrop-blur-xl font-display font-semibold text-sm text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] hover:brightness-125 hover:scale-[1.01] transition-all duration-200"
                style={{ background: theme.panelBg, borderColor: theme.border }}
              >
                {t.mc.realms}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => (onOpenModulesOverlay ? onOpenModulesOverlay() : onNavigate('modules'))}
                  className="py-2.5 px-2.5 rounded-xl border backdrop-blur-xl font-display font-semibold text-xs text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] hover:brightness-125 hover:scale-[1.01] transition-all duration-200 flex items-center justify-center gap-1.5"
                  style={{ background: theme.buttonBg, borderColor: theme.border }}
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: theme.accent }} />
                  <span className="truncate">{t.ui.modulesRShift}</span>
                </button>
                <button
                  type="button"
                  onClick={() => (onOpenOpsidianSettings ? onOpenOpsidianSettings() : setScreen('options'))}
                  className="py-2.5 px-2.5 rounded-xl border backdrop-blur-xl font-display font-semibold text-xs text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] hover:brightness-125 hover:scale-[1.01] transition-all duration-200 flex items-center justify-center gap-1.5"
                  style={{ background: theme.buttonBg, borderColor: theme.border }}
                >
                  <Settings2 className="h-3.5 w-3.5 shrink-0" style={{ color: theme.accentSecondary }} />
                  <span className="truncate">{t.ui.opsidianSettings}</span>
                </button>
              </div>

              <div className="grid grid-cols-[44px_1fr_1fr] gap-2">
                <button
                  type="button"
                  onClick={() => setScreen('language')}
                  title={t.common.language}
                  className="py-2.5 rounded-xl border backdrop-blur-xl text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] hover:brightness-125 transition-all flex items-center justify-center"
                  style={{ background: theme.panelBg, borderColor: theme.border }}
                >
                  <Languages className="h-4 w-4" style={{ color: theme.accent }} />
                </button>
                <button
                  type="button"
                  onClick={() => setScreen('options')}
                  className="py-2.5 rounded-xl border backdrop-blur-xl text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] hover:brightness-125 transition-all flex items-center justify-center gap-1.5"
                  style={{ background: theme.panelBg, borderColor: theme.border }}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>{t.mc.options}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="py-2.5 rounded-xl border backdrop-blur-xl text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] hover:brightness-125 transition-all flex items-center justify-center gap-1.5"
                  style={{ background: theme.panelBg, borderColor: theme.border }}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>{t.mc.quitGame}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* FULL VANILLA PAUSE MENU (1:1 complete button layout) */}
        {screen === 'pause' && (
          <div
            className="relative z-10 w-full max-w-md mx-auto my-6 rounded-2xl border p-5 sm:p-6 backdrop-blur-md space-y-2.5 text-center shadow-2xl"
            style={{ background: theme.panelBg, borderColor: theme.border }}
          >
            <h2 className="font-display text-xl font-bold text-white pb-1">
              {t.mc.gamePaused}
            </h2>

            {/* Back to Game */}
            <button
              type="button"
              onClick={() => setScreen('title')}
              className="w-full py-2.5 rounded-lg text-sm font-bold text-[#06100d] transition-transform hover:scale-[1.01]"
              style={{ background: `linear-gradient(90deg, ${theme.accent}, ${theme.accentSecondary})` }}
            >
              {t.mc.backToGame}
            </button>

            {/* Row 1: Advancements | Statistics */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setScreen('advancements')}
                className="py-2.5 px-3 rounded-lg border text-xs font-semibold text-white hover:brightness-125 transition-all flex items-center justify-center gap-1.5"
                style={{ background: 'rgba(255,255,255,0.04)', borderColor: theme.border }}
              >
                <Award className="h-3.5 w-3.5 shrink-0" style={{ color: theme.accent }} />
                <span className="truncate">{t.mc.advancements}</span>
              </button>
              <button
                type="button"
                onClick={() => setScreen('statistics')}
                className="py-2.5 px-3 rounded-lg border text-xs font-semibold text-white hover:brightness-125 transition-all flex items-center justify-center gap-1.5"
                style={{ background: 'rgba(255,255,255,0.04)', borderColor: theme.border }}
              >
                <BarChart3 className="h-3.5 w-3.5 shrink-0" style={{ color: theme.accent }} />
                <span className="truncate">{t.mc.statistics}</span>
              </button>
            </div>

            {/* Row 2: Give Feedback | Report Bugs */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => showNotice(t.mc.feedbackToast)}
                className="py-2.5 px-3 rounded-lg border text-xs font-semibold text-white hover:brightness-125 transition-all flex items-center justify-center gap-1.5"
                style={{ background: 'rgba(255,255,255,0.04)', borderColor: theme.border }}
              >
                <MessageSquare className="h-3.5 w-3.5 shrink-0 text-sky-300" />
                <span className="truncate">{t.mc.giveFeedback}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  showNotice(t.mc.bugToast);
                  onOpenCrashAnalyzer();
                }}
                className="py-2.5 px-3 rounded-lg border text-xs font-semibold text-white hover:brightness-125 transition-all flex items-center justify-center gap-1.5"
                style={{ background: 'rgba(255,255,255,0.04)', borderColor: theme.border }}
              >
                <Bug className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                <span className="truncate">{t.mc.reportBugs}</span>
              </button>
            </div>

            {/* Row 3: Options... | Open to LAN */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setScreen('options')}
                className="py-2.5 px-3 rounded-lg border text-xs font-semibold text-white hover:brightness-125 transition-all flex items-center justify-center gap-1.5"
                style={{ background: 'rgba(255,255,255,0.04)', borderColor: theme.border }}
              >
                <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{t.mc.options}</span>
              </button>
              <button
                type="button"
                onClick={() => setScreen('lan')}
                className="py-2.5 px-3 rounded-lg border text-xs font-semibold text-white hover:brightness-125 transition-all flex items-center justify-center gap-1.5"
                style={{ background: 'rgba(255,255,255,0.04)', borderColor: theme.border }}
              >
                <Wifi className="h-3.5 w-3.5 shrink-0" style={{ color: theme.accent }} />
                <span className="truncate">{t.mc.openToLan}</span>
              </button>
            </div>

            {/* Row 4: Modules (RShift) | Opsidian Settings */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => (onOpenModulesOverlay ? onOpenModulesOverlay() : onNavigate('modules'))}
                className="py-2.5 px-3 rounded-xl border text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] hover:brightness-125 transition-all flex items-center justify-center gap-1.5"
                style={{ background: theme.buttonBg, borderColor: theme.border }}
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: theme.accent }} />
                <span className="truncate">{t.ui.modulesRShift}</span>
              </button>
              <button
                type="button"
                onClick={() => (onOpenOpsidianSettings ? onOpenOpsidianSettings() : setScreen('options'))}
                className="py-2.5 px-3 rounded-xl border text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] hover:brightness-125 transition-all flex items-center justify-center gap-1.5"
                style={{ background: theme.buttonBg, borderColor: theme.border }}
              >
                <Settings2 className="h-3.5 w-3.5 shrink-0" style={{ color: theme.accentSecondary }} />
                <span className="truncate">{t.ui.opsidianSettings}</span>
              </button>
            </div>

            {/* Row 5: Player Reporting | Switch Account */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setScreen('multiplayer')}
                className="py-2 px-3 rounded-lg border text-xs font-medium text-white/90 hover:brightness-125 transition-all flex items-center justify-center gap-1.5"
                style={{ borderColor: theme.border }}
              >
                <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-rose-300" />
                <span className="truncate">{t.mc.socialInteractions}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('accounts')}
                className="py-2 px-3 rounded-lg border text-xs font-medium text-white/90 hover:brightness-125 transition-all flex items-center justify-center gap-1.5"
                style={{ borderColor: theme.border }}
              >
                <User className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{t.mc.switchAccount}</span>
              </button>
            </div>

            {/* Save and Quit to Title */}
            <button
              type="button"
              onClick={() => setScreen('title')}
              className="w-full py-2.5 rounded-lg border text-xs font-semibold text-white hover:bg-rose-500/20 hover:border-rose-400/50 transition-colors mt-1"
              style={{ borderColor: theme.border }}
            >
              {t.mc.saveAndQuit}
            </button>
          </div>
        )}

        {/* MULTIPLAYER */}
        {screen === 'multiplayer' && (
          <div className="relative z-10 w-full max-w-2xl mx-auto my-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <Globe className="h-4 w-4" style={{ color: theme.accent }} />
                <span>{t.mc.serverListTitle}</span>
              </h2>
              <button
                type="button"
                onClick={() => setScreen('pause')}
                className="text-xs text-white/85 hover:text-white"
              >
                {t.common.back}
              </button>
            </div>
            <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
              {servers.map((srv) => (
                <button
                  key={srv.id}
                  type="button"
                  onClick={() => {
                    setJoiningServer(srv.name);
                    setTimeout(() => setJoiningServer(null), 1800);
                  }}
                  className="w-full flex items-center justify-between gap-3 rounded-xl border px-4 py-3 backdrop-blur-md text-left hover:brightness-125 transition-all"
                  style={{ background: theme.panelBg, borderColor: theme.border }}
                >
                  <div>
                    <div className="font-display text-sm font-semibold text-white">{srv.name}</div>
                    <div className="font-mono text-xs" style={{ color: theme.accent }}>{srv.address}</div>
                  </div>
                  <span className="text-xs font-semibold text-white">
                    {joiningServer === srv.name ? t.mc.connecting : t.mc.join}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* HUD & CUSTOM CROSSHAIR */}
        {screen === 'hud' && (() => {
          const crosshair = loadCrosshairConfig();
          if (onUpdateModule) {
            return (
              <div className="relative z-10 flex-1 my-4">
                <HudDragCanvas
                  mcVersion={activeInstance.mcVersion}
                  modules={modules}
                  crosshair={crosshair}
                  editMode={hudEditMode}
                  onUpdateModule={onUpdateModule}
                  onToggleEditMode={() => setHudEditMode((v) => !v)}
                  onResetPositions={onResetModulePositions}
                  minHeightClass="min-h-[380px] sm:min-h-[420px]"
                  accentColor={theme.accent}
                />
              </div>
            );
          }
          const activeIds = new Set(enabledModules.map((m) => m.id));
          const showFps = activeIds.has('fps') || enabledModules.some((m) => m.name.toLowerCase().includes('fps'));
          const showCps = activeIds.has('cps') || enabledModules.some((m) => m.name.toLowerCase().includes('cps'));
          const showCoords =
            activeIds.has('coords') ||
            enabledModules.some((m) => m.name.toLowerCase().includes('coord') || m.name.toLowerCase().includes('tọa độ'));
          const showKeystrokes =
            activeIds.has('keystrokes') || enabledModules.some((m) => m.name.toLowerCase().includes('keystroke'));
          const showArmor =
            activeIds.has('armor') ||
            enabledModules.some((m) => m.name.toLowerCase().includes('armor') || m.name.toLowerCase().includes('giáp'));

          return (
            <div className="relative z-10 flex-1 min-h-[360px] flex items-center justify-center my-4 rounded-xl border border-white/10 bg-[#070a0f]/35 overflow-hidden">
              {/* Top-left HUD cluster */}
              <div className="absolute top-3 left-3 flex flex-col gap-1.5 text-[11px] font-mono">
                {showFps && (
                  <span
                    className="rounded px-2 py-1 border text-white tabular-nums"
                    style={{ background: theme.panelBg, borderColor: theme.border }}
                  >
                    FPS: <strong style={{ color: theme.accent }}>240</strong>
                  </span>
                )}
                {showCps && (
                  <span
                    className="rounded px-2 py-1 border text-white tabular-nums"
                    style={{ background: theme.panelBg, borderColor: theme.border }}
                  >
                    CPS: <strong style={{ color: theme.accent }}>12</strong> | <strong>8</strong>
                  </span>
                )}
                {showCoords && (
                  <span
                    className="rounded px-2 py-1 border text-white/90 tabular-nums"
                    style={{ background: theme.panelBg, borderColor: theme.border }}
                  >
                    XYZ: 142 / 71 / -308
                  </span>
                )}
              </div>

              {/* Top-right summary */}
              <div
                className="absolute top-3 right-3 rounded-lg border px-2.5 py-1.5 text-[11px] text-white/85 flex items-center gap-2"
                style={{ background: theme.panelBg, borderColor: theme.border }}
              >
                <Crosshair className="h-3.5 w-3.5" style={{ color: theme.accent }} />
                <span className="tabular-nums">{enabledModules.length}/{modules.length} module bật</span>
              </div>

              {/* Center live custom crosshair */}
              <div className="flex flex-col items-center gap-3 pointer-events-none">
                <CrosshairGraphic config={crosshair} scale={1.5} />
              </div>

              {/* Bottom-left Keystrokes */}
              {showKeystrokes && (
                <div className="absolute bottom-3 left-3 grid grid-cols-3 gap-1 w-[92px] text-[10px] font-mono font-bold text-white">
                  <span />
                  <span className="rounded border py-1 text-center" style={{ background: theme.panelBg, borderColor: theme.border }}>W</span>
                  <span />
                  <span className="rounded border py-1 text-center" style={{ background: theme.panelBg, borderColor: theme.border }}>A</span>
                  <span className="rounded border py-1 text-center" style={{ background: theme.panelBg, borderColor: theme.border }}>S</span>
                  <span className="rounded border py-1 text-center" style={{ background: theme.panelBg, borderColor: theme.border }}>D</span>
                  <span className="col-span-3 rounded border py-1 text-center text-white/75" style={{ background: theme.panelBg, borderColor: theme.border }}>SPACE</span>
                </div>
              )}

              {/* Bottom-right Armor + customize action */}
              <div className="absolute bottom-3 right-3 flex flex-col items-end gap-2">
                {showArmor && (
                  <div
                    className="rounded-lg border px-2.5 py-1.5 text-[11px] font-mono text-white/90 tabular-nums"
                    style={{ background: theme.panelBg, borderColor: theme.border }}
                  >
                    Giáp: 20/20 · Netherite
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('modules')}
                  className="rounded-lg px-3 py-1.5 text-xs font-semibold text-[#06100d] transition-opacity hover:opacity-90 whitespace-nowrap"
                  style={{ background: theme.accent }}
                >
                  {t.ui.customHudBtn}
                </button>
              </div>
            </div>
          );
        })()}

        {/* ADVANCEMENTS */}
        {screen === 'advancements' && (
          <div
            className="relative z-10 w-full max-w-xl mx-auto my-6 rounded-2xl border p-5 backdrop-blur-md space-y-3"
            style={{ background: theme.panelBg, borderColor: theme.border }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <Award className="h-4.5 w-4.5" style={{ color: theme.accent }} />
                <span>{t.mc.advancements}</span>
              </h2>
              <button type="button" onClick={() => setScreen('pause')} className="text-xs text-white/80 hover:text-white">
                {t.common.done}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SAMPLE_ADVANCEMENTS.map((adv) => (
                <div
                  key={adv.title}
                  className="rounded-lg border p-3 text-left flex items-start gap-2.5"
                  style={{
                    borderColor: adv.done ? theme.accent : 'rgba(255,255,255,0.12)',
                    background: adv.done ? theme.buttonBg : 'rgba(0,0,0,0.28)',
                  }}
                >
                  <Check className={`h-4 w-4 mt-0.5 shrink-0 ${adv.done ? 'text-emerald-400' : 'text-white/25'}`} />
                  <div>
                    <div className="text-xs font-bold text-white">{adv.title}</div>
                    <div className="text-[11px] text-white/70">{adv.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* STATISTICS */}
        {screen === 'statistics' && (
          <div
            className="relative z-10 w-full max-w-lg mx-auto my-6 rounded-2xl border p-5 backdrop-blur-md space-y-3"
            style={{ background: theme.panelBg, borderColor: theme.border }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <BarChart3 className="h-4.5 w-4.5" style={{ color: theme.accent }} />
                <span>{t.mc.statistics}</span>
              </h2>
              <button type="button" onClick={() => setScreen('pause')} className="text-xs text-white/80 hover:text-white">
                {t.common.done}
              </button>
            </div>
            <div className="divide-y divide-white/10 text-xs">
              {[
                { k: 'MC Version', v: activeInstance.mcVersion },
                { k: 'Enabled Modules', v: `${enabledModules.length} / ${modules.length}` },
                { k: 'Installed Mods', v: String(activeInstance.mods.length) },
                { k: 'Saved Servers', v: String(servers.length) },
                { k: 'Language', v: `${currentLangObj.nativeName} (${currentLangObj.mcLocale})` },
                { k: 'Allocated RAM', v: `${(activeInstance.ramMb / 1024).toFixed(1)} GB` },
              ].map((row) => (
                <div key={row.k} className="flex items-center justify-between py-2.5">
                  <span className="text-white/75">{row.k}</span>
                  <span className="font-mono font-semibold text-white tabular-nums">{row.v}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* OPEN TO LAN */}
        {screen === 'lan' && (
          <div
            className="relative z-10 w-full max-w-sm mx-auto my-6 rounded-2xl border p-6 backdrop-blur-md space-y-4 text-center"
            style={{ background: theme.panelBg, borderColor: theme.border }}
          >
            <h2 className="font-display text-lg font-bold text-white">{t.mc.lanTitle}</h2>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  const order = ['Survival', 'Creative', 'Adventure', 'Spectator'] as const;
                  setLanMode(order[(order.indexOf(lanMode) + 1) % order.length]);
                }}
                className="w-full py-2.5 rounded-lg border text-xs font-semibold text-white"
                style={{ borderColor: theme.border, background: 'rgba(255,255,255,0.05)' }}
              >
                {t.mc.gameMode}: {lanMode}
              </button>
              <button
                type="button"
                onClick={() => setLanCheats((v) => !v)}
                className="w-full py-2.5 rounded-lg border text-xs font-semibold text-white"
                style={{ borderColor: theme.border, background: 'rgba(255,255,255,0.05)' }}
              >
                {t.mc.allowCheats}: {lanCheats ? 'ON' : 'OFF'}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  showNotice(t.mc.lanToast);
                  setScreen('pause');
                }}
                className="py-2.5 rounded-lg text-xs font-bold text-[#06100d]"
                style={{ background: theme.accent }}
              >
                {t.mc.startLanWorld}
              </button>
              <button
                type="button"
                onClick={() => setScreen('pause')}
                className="py-2.5 rounded-lg border text-xs font-semibold text-white"
                style={{ borderColor: theme.border }}
              >
                {t.common.back}
              </button>
            </div>
          </div>
        )}

        {/* OPTIONS */}
        {screen === 'options' && (
          <div
            className="relative z-10 w-full max-w-md mx-auto my-6 rounded-2xl border p-6 backdrop-blur-md space-y-3 text-center"
            style={{ background: theme.panelBg, borderColor: theme.border }}
          >
            <h2 className="font-display text-lg font-bold text-white">{t.mc.options}</h2>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setScreen('language')}
                className="py-2.5 rounded-lg border text-xs font-semibold text-white flex items-center justify-center gap-1.5"
                style={{ background: theme.buttonBg, borderColor: theme.border }}
              >
                <Languages className="h-3.5 w-3.5" style={{ color: theme.accent }} />
                <span>{t.common.language}...</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('fps')}
                className="py-2.5 rounded-lg border text-xs font-semibold text-white"
                style={{ borderColor: theme.border }}
              >
                Video / FPS...
              </button>
              <button
                type="button"
                onClick={() => onNavigate('modules')}
                className="py-2.5 rounded-lg border text-xs font-semibold text-white"
                style={{ borderColor: theme.border }}
              >
                {t.mc.opsidianModules}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('java')}
                className="py-2.5 rounded-lg border text-xs font-semibold text-white"
                style={{ borderColor: theme.border }}
              >
                Java / Controls...
              </button>
            </div>
            <button
              type="button"
              onClick={() => setScreen('pause')}
              className="w-full py-2.5 rounded-lg text-xs font-bold text-[#06100d]"
              style={{ background: theme.accent }}
            >
              {t.common.done}
            </button>
          </div>
        )}

        {/* LANGUAGE PICKER (16 LANGUAGES) */}
        {screen === 'language' && (
          <div
            className="relative z-10 w-full max-w-2xl mx-auto my-6 rounded-2xl border p-5 backdrop-blur-md space-y-4"
            style={{ background: theme.panelBg, borderColor: theme.border }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <Languages className="h-4.5 w-4.5" style={{ color: theme.accent }} />
                <span>{t.common.language} ({LANGUAGES.length})</span>
              </h2>
              <button
                type="button"
                onClick={() => setScreen('pause')}
                className="text-xs font-semibold px-3 py-1 rounded-md text-[#06100d]"
                style={{ background: theme.accent }}
              >
                {t.common.done}
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-[280px] overflow-y-auto pr-1">
              {LANGUAGES.map((item) => {
                const selected = item.code === lang;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => onChangeLang(item.code)}
                    className="rounded-lg border px-3 py-2.5 text-left transition-all hover:brightness-125"
                    style={{
                      borderColor: selected ? theme.accent : 'rgba(255,255,255,0.12)',
                      background: selected ? theme.buttonBg : 'rgba(0,0,0,0.32)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-[10px] font-bold text-white/70">{item.flag}</span>
                      {selected && <Check className="h-3.5 w-3.5 text-emerald-400" />}
                    </div>
                    <div className="mt-1 text-xs font-bold text-white truncate" data-no-translate="true">{item.nativeName}</div>
                    <div className="text-[10px] text-white/60 truncate" data-no-translate="true">{item.mcLocale}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Bottom Bar */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/75">
          <div className="flex flex-wrap items-center gap-3">
            <span>Opsidian Client · {theme.label} · {currentLangObj.nativeName}</span>
            {onToggleAutoCleanMods && (
              <button
                type="button"
                onClick={() => onToggleAutoCleanMods(!autoCleanMods)}
                className="underline decoration-dotted hover:text-white transition-colors"
              >
                Chống crash: {autoCleanMods ? 'BẬT' : 'TẮT'}
              </button>
            )}
            {onToggleInGameNotifications && (
              <button
                type="button"
                onClick={() => {
                  const next = !inGameNotifications;
                  if (next) setHudToastDismissed(false);
                  onToggleInGameNotifications(next);
                }}
                className="underline decoration-dotted hover:text-white transition-colors"
              >
                Thông báo game: {inGameNotifications ? 'BẬT' : 'TẮT'}
              </button>
            )}
          </div>
          <span>{t.mc.footerHint}</span>
        </div>
      </section>

      {/* Theme Picker */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-emerald-400" />
            <h2 className="font-display text-lg font-semibold text-[#f0f4f3]">
              Chủ đề giao diện Sảnh & Minecraft Vanilla
            </h2>
          </div>
          <span className="text-xs text-[#879ba0]">
            Tự động đổi màu toàn bộ sảnh launcher và menu game
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {(Object.keys(MC_UI_THEMES) as McUiTheme[]).map((key) => {
            const themeOption = MC_UI_THEMES[key];
            const active = uiTheme === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onChangeUiTheme(key)}
                className={`ops-card-hover text-left rounded-xl border p-4 space-y-2 transition-colors ${
                  active ? '' : 'border-[#202831] bg-[#0f1317] hover:border-[#334252]'
                }`}
                style={
                  active
                    ? {
                        borderColor: themeOption.accent,
                        backgroundColor: themeOption.buttonBg,
                      }
                    : undefined
                }
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-5 w-5 rounded-full shrink-0"
                      style={{ background: `linear-gradient(135deg, ${themeOption.accent}, ${themeOption.accentSecondary})` }}
                    />
                    <span className="font-display text-sm font-semibold text-[#f0f4f3] truncate">
                      {themeOption.label}
                    </span>
                  </div>
                  {active && (
                    <Check
                      className="h-4 w-4 shrink-0"
                      style={{ color: themeOption.accent }}
                    />
                  )}
                </div>
                <p className="text-xs text-[#879ba0] leading-relaxed">{themeOption.description}</p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
