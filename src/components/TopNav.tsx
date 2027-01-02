import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpCircle,
  Box,
  Check,
  Coins,
  Download,
  ExternalLink,
  FolderKanban,
  Gauge,
  Globe,
  Home,
  Languages,
  Layers,
  Palette,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sword,
  UserCircle2,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { NavView, PlayerAccount } from '../types';
import { DOWNLOAD_PAGE_URL, getAccountTypeLabel, resolveAccountAvatar } from '../lib/constants';
import { LANGUAGES, TRANSLATIONS, type LanguageCode } from '../lib/i18n';
import { OpsidianLogo } from './OpsidianLogo';
import { SafeImage } from './SafeImage';
import { PWAInstallButton } from './PWAInstallButton';

interface TopNavProps {
  activeView: NavView;
  onSelectView: (view: NavView) => void;
  activeAccount: PlayerAccount;
  instancesCount: number;
  coins: number;
  unreadFriendsCount: number;
  hasVersionUpdate: boolean;
  swordCursorEnabled: boolean;
  swordSoundEnabled: boolean;
  lang: LanguageCode;
  onChangeLang: (lang: LanguageCode) => void;
  onToggleSwordCursor: () => void;
  onToggleSwordSound: () => void;
  onOpenCommandPalette: () => void;
  onOpenUpdater: () => void;
  onOpenDownloadPage: () => void;
}

export function TopNav({
  activeView,
  onSelectView,
  activeAccount,
  instancesCount,
  coins,
  unreadFriendsCount,
  hasVersionUpdate,
  swordCursorEnabled,
  swordSoundEnabled,
  lang,
  onChangeLang,
  onToggleSwordCursor,
  onToggleSwordSound,
  onOpenCommandPalette,
  onOpenUpdater,
  onOpenDownloadPage,
}: TopNavProps) {
  const t = TRANSLATIONS[lang];
  const [langOpen, setLangOpen] = useState(false);
  const [langSearch, setLangSearch] = useState('');
  const langRef = useRef<HTMLDivElement>(null);

  const currentLang = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];

  const filteredLangs = useMemo(() => {
    const q = langSearch.trim().toLowerCase();
    if (!q) return LANGUAGES;
    return LANGUAGES.filter(
      (l) =>
        l.nativeName.toLowerCase().includes(q) ||
        l.region.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q) ||
        l.flag.toLowerCase().includes(q)
    );
  }, [langSearch]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    if (langOpen) {
      document.addEventListener('mousedown', onClickOutside);
      return () => document.removeEventListener('mousedown', onClickOutside);
    }
  }, [langOpen]);

  const navItems: Array<{ id: NavView; label: string; icon: typeof Home }> = [
    { id: 'home', label: t.nav.home, icon: Home },
    { id: 'instances', label: t.nav.instances, icon: FolderKanban },
    { id: 'modules', label: t.nav.modules, icon: Layers },
    { id: 'gameui', label: t.nav.gameui, icon: Palette },
    { id: 'browse', label: t.nav.browse, icon: Download },
    { id: 'fps', label: t.nav.fps, icon: Gauge },
    { id: 'servers', label: t.nav.servers, icon: Globe },
    { id: 'friends', label: t.nav.friends, icon: Users },
    { id: 'store', label: t.nav.store, icon: ShoppingBag },
    { id: 'accounts', label: t.nav.accounts, icon: UserCircle2 },
    { id: 'java', label: t.nav.java, icon: SlidersHorizontal },
    { id: 'export', label: t.nav.export, icon: Box },
  ];

  return (
    <header
      className="sticky top-0 z-30 w-full backdrop-blur-md border-b transition-colors duration-300"
      style={{ backgroundColor: 'var(--ops-header)', borderColor: 'var(--ops-border)' }}
    >
      {/* Primary Brand & Quick Utility Bar */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onSelectView('home')}
          className="group flex items-center gap-2.5 shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          <OpsidianLogo
            className="h-9 w-9 shrink-0 rounded-xl transition-transform duration-200 group-hover:scale-105"
            style={{ boxShadow: '0 0 18px var(--ops-logo-glow)' }}
          />
          <span className="font-display text-base sm:text-lg font-extrabold tracking-tight text-[#f3f7f6] whitespace-nowrap">
            Opsidian Client
          </span>
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#1f2935] bg-[#0f141a] hover:border-[#324354] text-xs text-[#8fa4a9] hover:text-white transition-colors whitespace-nowrap"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden md:inline">{t.common.search}</span>
            <span className="font-mono text-[10px] text-[#6a7f86]">Ctrl+K</span>
          </button>

          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label={t.common.search}
            className="sm:hidden p-2 rounded-lg border border-[#1f2935] bg-[#0f141a] text-[#a5b8bc] hover:text-white"
          >
            <Search className="h-4 w-4" />
          </button>

          {/* 16-Language Switcher Dropdown */}
          <div className="relative" ref={langRef}>
            <button
              type="button"
              onClick={() => {
                setLangOpen((prev) => !prev);
                setLangSearch('');
              }}
              aria-label={t.common.language}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#1f2935] bg-[#0f141a] hover:border-emerald-500/50 text-xs font-medium text-[#dce6e8] transition-colors whitespace-nowrap shrink-0"
            >
              <Languages className="h-3.5 w-3.5 text-emerald-400" />
              <span className="font-mono text-[11px]" data-no-translate="true">{currentLang.flag}</span>
              <span className="hidden lg:inline" data-no-translate="true">{currentLang.nativeName}</span>
            </button>

            {langOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-xl border border-[#283545] bg-[#0d1218]/98 backdrop-blur-xl shadow-2xl overflow-hidden z-50 animate-ops-modal">
                <div className="p-2.5 border-b border-[#1d2732]">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#70868d]" />
                    <input
                      type="text"
                      value={langSearch}
                      onChange={(e) => setLangSearch(e.target.value)}
                      placeholder={t.common.searchLang}
                      autoFocus
                      className="w-full rounded-lg border border-[#232f3d] bg-[#080b0f] pl-8 pr-2.5 py-1.5 text-xs text-[#f0f4f3] placeholder:text-[#5c7178] focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div className="max-h-72 overflow-y-auto p-1.5 space-y-0.5">
                  {filteredLangs.map((item) => {
                    const selected = item.code === lang;
                    return (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => {
                          onChangeLang(item.code);
                          setLangOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-xs transition-colors ${
                          selected
                            ? 'bg-emerald-500/18 text-emerald-300'
                            : 'text-[#d2dedf] hover:bg-[#161f29]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#18222c] text-[#a7bcc0] shrink-0">
                            {item.flag}
                          </span>
                          <span className="truncate" data-no-translate="true">
                            <span className="block font-medium">{item.nativeName}</span>
                            <span className="block text-[10px] text-[#788e94]">{item.region}</span>
                          </span>
                        </span>
                        {selected && <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="hidden md:flex items-center rounded-lg border border-[#1f2935] bg-[#0f141a] p-0.5">
            <button
              type="button"
              onClick={onToggleSwordCursor}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                swordCursorEnabled
                  ? 'bg-emerald-500/18 text-emerald-300'
                  : 'text-[#879ba0] hover:text-white'
              }`}
              title={t.common.sword}
            >
              <Sword className="h-3.5 w-3.5" />
              <span>{t.common.sword}</span>
            </button>
            <button
              type="button"
              onClick={onToggleSwordSound}
              aria-label="Audio"
              className={`p-1.5 rounded-md transition-colors ${
                swordSoundEnabled
                  ? 'text-violet-300 hover:bg-violet-500/15'
                  : 'text-[#6c7f85] hover:text-white'
              }`}
            >
              {swordSoundEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => onSelectView('store')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/20 text-xs font-mono font-bold text-amber-300 transition-colors whitespace-nowrap shrink-0 tabular-nums"
            title={t.ui.coinsStoreTip}
          >
            <Coins className="h-3.5 w-3.5 text-amber-400" />
            <span>{coins.toLocaleString('vi-VN')}</span>
          </button>

          <button
            type="button"
            onClick={onOpenUpdater}
            className={`relative p-2 rounded-lg border transition-colors shrink-0 ${
              hasVersionUpdate
                ? 'border-emerald-500/50 bg-emerald-500/12 text-emerald-300 hover:bg-emerald-500/20'
                : 'border-[#1f2935] bg-[#0f141a] text-[#9eb2b6] hover:border-[#324354] hover:text-white'
            }`}
            title={hasVersionUpdate ? t.ui.updateAvailableTip : t.ui.updateVersionTip}
            aria-label={t.ui.updateVersionTip}
          >
            <ArrowUpCircle className="h-4 w-4" />
            {hasVersionUpdate && (
              <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#090c10]" />
            )}
          </button>

          <a
            href={DOWNLOAD_PAGE_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              e.preventDefault();
              onOpenDownloadPage();
            }}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500 hover:text-[#061510] text-xs font-semibold text-emerald-300 transition-colors whitespace-nowrap shrink-0"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>{t.common.downloadPage}</span>
          </a>

          <div className="hidden xl:block">
            <PWAInstallButton compact />
          </div>

          <button
            type="button"
            onClick={() => onSelectView('accounts')}
            className="inline-flex items-center gap-2 rounded-lg border border-[#1f2935] bg-[#0f141a] hover:border-[#324354] pl-1.5 pr-2.5 py-1 transition-colors shrink-0"
            title={`${activeAccount.username} (${getAccountTypeLabel(activeAccount.type)})`}
          >
            <SafeImage
              src={resolveAccountAvatar(activeAccount)}
              alt={activeAccount.username}
              className="h-6 w-6 rounded-md object-cover shrink-0 bg-[#1a222b]"
              fallbackClassName="h-6 w-6 rounded-md shrink-0"
              fallbackLabel={activeAccount.username}
            />
            <span className="hidden sm:inline text-xs font-semibold text-[#eaf1f0] max-w-[110px] truncate">
              {activeAccount.username}
            </span>
          </button>
        </div>
      </div>

      {/* Horizontal Top Tabs Row */}
      <nav
        aria-label="Navigation"
        className="border-t transition-colors duration-300"
        style={{ backgroundColor: 'var(--ops-nav)', borderColor: 'var(--ops-border-soft)' }}
      >
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 flex items-center gap-1 overflow-x-auto no-scrollbar">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'export') {
                    onOpenDownloadPage();
                    return;
                  }
                  onSelectView(item.id);
                }}
                className={`relative flex items-center gap-1.5 px-3 py-2.5 text-xs sm:text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                  active
                    ? 'text-emerald-400'
                    : 'text-[#8ea3a8] hover:text-[#eef4f3]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
                {item.id === 'instances' && (
                  <span className="font-mono text-[10px] text-[#6f858b] tabular-nums">
                    {instancesCount}
                  </span>
                )}
                {item.id === 'friends' && unreadFriendsCount > 0 && (
                  <span className="h-4 min-w-4 px-1 rounded-full bg-emerald-500 text-[9px] font-bold text-[#061510] flex items-center justify-center tabular-nums">
                    {unreadFriendsCount}
                  </span>
                )}
                {item.id === 'export' && (
                  <ExternalLink className="h-3 w-3 shrink-0 opacity-70" />
                )}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-gradient-to-r from-emerald-400 to-violet-400"
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
