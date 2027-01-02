import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  ClientModule,
  ClientUpdateInfo,
  FpsConfig,
  FriendEntry,
  InstalledMod,
  JavaSettings,
  MinecraftInstance,
  ModLoader,
  NavView,
  PlayerAccount,
  SavedServer,
  StoreItem,
  SwordSkin,
  WalletState,
} from './types';
import {
  APP_VERSION,
  DEFAULT_FRIENDS,
  DEFAULT_MODULES,
  DEFAULT_WALLET,
  FALLBACK_MC_VERSIONS,
  filterLatestPerMajor,
  findNewerPatchInSeries,
  getProfileKey,
  getRequiredJavaVersion,
  getResolvedJvmArgs,
  getSuggestedJavaTarget,
  DOWNLOAD_PAGE_URL,
  LOADER_LABELS,
  MC_UI_THEMES,
  NEWS_ITEMS,
} from './lib/constants';
import {
  buildTauriLaunchPayload,
  cancelLaunchViaTauri,
  isGameRunningViaTauri,
  isTauriRuntime,
  launchMinecraftViaTauri,
  openExternalUrl,
  openMinecraftDir,
  subscribeGameCrashed,
  subscribeGameState,
  subscribeLaunchProgress,
  type LaunchStageKey,
  type LaunchState,
} from './lib/tauriBridge';
import { loadLanguage, saveLanguage, TRANSLATIONS, type LanguageCode } from './lib/i18n';
import { useRuntimeTranslation } from './lib/i18nRuntime';
import { checkClientUpdate, fetchMojangVersions, resolveModrinthModBySlug } from './lib/api';
import { getHudSlugsForModules } from './lib/hudModules';
import {
  buildInstalledFpsMod,
  MOD_DEPENDENCY_MAP,
  sanitizeInstanceModsForCompat,
} from './lib/fpsOptimizer';
import {
  loadAccounts,
  loadActiveAccountId,
  loadActiveInstanceId,
  loadFpsConfig,
  loadFriends,
  loadInstances,
  loadJavaSettings,
  loadModules,
  loadReadNewsIds,
  loadServers,
  loadShowOlderVersions,
  loadWallet,
  saveAccounts,
  saveActiveAccountId,
  saveActiveInstanceId,
  saveFpsConfig,
  saveFriends,
  saveInstances,
  saveJavaSettings,
  saveModules,
  saveReadNewsIds,
  saveServers,
  saveShowOlderVersions,
  saveWallet,
} from './lib/storage';
import { SwordCursor } from './components/SwordCursor';
import { CommandPalette } from './components/CommandPalette';
import { CrashAnalyzerModal } from './components/CrashAnalyzerModal';
import { VersionUpdateModal } from './components/VersionUpdateModal';
import { OpsidianModulesOverlay, type OverlayTab } from './components/OpsidianModulesOverlay';
import { TopNav } from './components/TopNav';
import { HomeView } from './components/HomeView';
import { InstancesView } from './components/InstancesView';
import { ModulesView } from './components/ModulesView';
import { VanillaGameUIView } from './components/VanillaGameUIView';
import { ModBrowserView } from './components/ModBrowserView';
import { FpsOptimizerView } from './components/FpsOptimizerView';
import { ServersView } from './components/ServersView';
import { FriendsView } from './components/FriendsView';
import { StoreView } from './components/StoreView';
import type { SpinRollResult } from './components/LuckyWheelModal';
import { AccountsView } from './components/AccountsView';
import { JavaSettingsView } from './components/JavaSettingsView';
import { ExportClientView } from './components/ExportClientView';

export default function App() {
  const [instances, setInstances] = useState<MinecraftInstance[]>(() => loadInstances());
  const [activeInstanceId, setActiveInstanceId] = useState<string>(() =>
    loadActiveInstanceId(loadInstances())
  );
  const [accounts, setAccounts] = useState<PlayerAccount[]>(() => loadAccounts());
  const [activeAccountId, setActiveAccountId] = useState<string>(() =>
    loadActiveAccountId(loadAccounts())
  );
  const [servers, setServers] = useState<SavedServer[]>(() => loadServers());
  const [javaSettings, setJavaSettings] = useState<JavaSettings>(() => loadJavaSettings());
  const [fpsConfig, setFpsConfig] = useState<FpsConfig>(() => loadFpsConfig());
  const [modules, setModules] = useState<ClientModule[]>(() => loadModules());
  const [readNewsIds, setReadNewsIds] = useState<string[]>(() => loadReadNewsIds());
  const [friends, setFriends] = useState<FriendEntry[]>(() => loadFriends(DEFAULT_FRIENDS));
  const [wallet, setWallet] = useState<WalletState>(() => loadWallet(DEFAULT_WALLET));
  const [lang, setLang] = useState<LanguageCode>(() => loadLanguage());
  const t = TRANSLATIONS[lang];
  useRuntimeTranslation(lang);
  const [activeView, setActiveView] = useState<NavView>('home');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [overlayOpen, setOverlayOpen] = useState(false);
  const [overlayTab, setOverlayTab] = useState<OverlayTab>('modules');
  const [crashOpen, setCrashOpen] = useState(false);
  const [updaterOpen, setUpdaterOpen] = useState(false);
  const [updaterTab, setUpdaterTab] = useState<'mc' | 'client'>('mc');
  const [updaterTargetId, setUpdaterTargetId] = useState<string>('');
  const [mcVersions, setMcVersions] = useState<string[]>(FALLBACK_MC_VERSIONS);
  const [includeSnapshots, setIncludeSnapshots] = useState(false);
  const [showOlderVersions, setShowOlderVersions] = useState<boolean>(() =>
    loadShowOlderVersions()
  );
  const [toast, setToast] = useState<string | null>(null);
  const [focusJavaSignal, setFocusJavaSignal] = useState(0);
  const [launchState, setLaunchState] = useState<LaunchState>({
    active: false,
    stage: 'manifest',
    progress: 0,
    message: '',
  });
  const [isGameRunning, setIsGameRunning] = useState(false);
  const windowReadyRef = useRef(false);
  const doneTimerRef = useRef<number | null>(null);

  const visibleMcVersions = useMemo(
    () => (showOlderVersions ? mcVersions : filterLatestPerMajor(mcVersions)),
    [mcVersions, showOlderVersions]
  );

  const unreadFriendsCount = friends.reduce((sum, f) => sum + f.unread, 0);

  const activeInstance =
    instances.find((i) => i.id === activeInstanceId) || instances[0];
  const activeAccount =
    accounts.find((a) => a.id === activeAccountId) || accounts[0];
  const activeNewerPatch = useMemo(
    () => findNewerPatchInSeries(activeInstance.mcVersion, mcVersions),
    [activeInstance.mcVersion, mcVersions]
  );

  useEffect(() => saveInstances(instances), [instances]);
  useEffect(() => saveActiveInstanceId(activeInstanceId), [activeInstanceId]);
  useEffect(() => saveAccounts(accounts), [accounts]);
  useEffect(() => saveActiveAccountId(activeAccountId), [activeAccountId]);
  useEffect(() => saveServers(servers), [servers]);
  useEffect(() => saveJavaSettings(javaSettings), [javaSettings]);
  useEffect(() => saveFpsConfig(fpsConfig), [fpsConfig]);
  useEffect(() => saveModules(modules), [modules]);
  useEffect(() => saveReadNewsIds(readNewsIds), [readNewsIds]);
  useEffect(() => saveFriends(friends), [friends]);
  useEffect(() => saveWallet(wallet), [wallet]);
  useEffect(() => saveShowOlderVersions(showOlderVersions), [showOlderVersions]);
  useEffect(() => {
    saveLanguage(lang);
    document.documentElement.lang = lang.replace('_', '-');
  }, [lang]);

  // Live playtime coin earning: 1 minute inside the game view = +1 Xu
  useEffect(() => {
    if (activeView !== 'gameui') return;
    const timer = setInterval(() => {
      setWallet((prev) => {
        const nextSec = prev.secondsPlayedInGame + 1;
        const earnedMinute = nextSec > 0 && nextSec % 60 === 0;
        if (earnedMinute) {
          setToast('Bạn vừa chơi đủ 1 phút trong game: +1 Xu!');
          setTimeout(() => {
            setToast((t) => (t === 'Bạn vừa chơi đủ 1 phút trong game: +1 Xu!' ? null : t));
          }, 2800);
        }
        return {
          ...prev,
          secondsPlayedInGame: nextSec,
          coins: earnedMinute ? prev.coins + 1 : prev.coins,
        };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [activeView]);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.pathname === '/download') {
      window.history.replaceState({}, '', '/');
    }
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.uiTheme = javaSettings.mcUiTheme || 'obsidian_emerald';
    }
  }, [javaSettings.mcUiTheme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (e.code === 'ShiftRight' && !isTyping && !e.repeat) {
        e.preventDefault();
        setOverlayTab('modules');
        setOverlayOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setPaletteOpen(false);
        setOverlayOpen(false);
        setCrashOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    let active = true;
    let unlisten: (() => void) | null = null;
    void subscribeGameCrashed((evt) => {
      if (!active) return;
      setIsGameRunning(false);
      windowReadyRef.current = false;
      setLaunchState((prev) =>
        prev.active
          ? { active: false, stage: 'manifest', progress: 0, message: '' }
          : prev
      );
      const ver = evt.version || activeInstance.mcVersion;
      const codeText =
        typeof evt.exitCode === 'number' ? ` (${evt.exitCode})` : '';
      showToast(
        t.launch.crashedToast
          .replace('{version}', ver)
          .replace('{code}', codeText)
      );
      setCrashOpen(true);
    }).then((fn) => {
      if (!active) {
        fn();
      } else {
        unlisten = fn;
      }
    });
    return () => {
      active = false;
      if (unlisten) unlisten();
    };
  }, [activeInstance.mcVersion, t.launch.crashedToast]);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    let active = true;
    let unlisten: (() => void) | null = null;
    void isGameRunningViaTauri().then((running) => {
      if (active) {
        windowReadyRef.current = running;
        setIsGameRunning(running);
      }
    });
    void subscribeGameState((evt) => {
      if (!active) return;
      if (evt.state === 'loading') {
        windowReadyRef.current = false;
        setIsGameRunning(false);
        setLaunchState((prev) => ({
          ...prev,
          active: true,
          stage: 'java',
          progress: Math.max(prev.progress, 94),
          message: t.launch.waitingWindow,
        }));
      } else if (evt.state === 'running') {
        windowReadyRef.current = true;
        setIsGameRunning(true);
        if (doneTimerRef.current !== null) {
          window.clearTimeout(doneTimerRef.current);
        }
        setLaunchState((prev) => ({
          ...prev,
          active: false,
          stage: 'done',
          progress: 100,
          message: t.launch.windowOpened,
        }));
        const ver = evt.version || activeInstance.mcVersion;
        showToast(t.launch.windowReadyToast.replace('{version}', ver));
        doneTimerRef.current = window.setTimeout(() => {
          setLaunchState((curr) =>
            curr.stage === 'done'
              ? { active: false, stage: 'manifest', progress: 0, message: '' }
              : curr
          );
          doneTimerRef.current = null;
        }, 4000);
      } else {
        windowReadyRef.current = false;
        setIsGameRunning(false);
        setLaunchState((prev) =>
          prev.active
            ? { active: false, stage: 'manifest', progress: 0, message: '' }
            : prev
        );
      }
    }).then((fn) => {
      if (!active) {
        fn();
      } else {
        unlisten = fn;
      }
    });
    return () => {
      active = false;
      if (doneTimerRef.current !== null) {
        window.clearTimeout(doneTimerRef.current);
      }
      if (unlisten) unlisten();
    };
  }, [activeInstance.mcVersion, t.launch.waitingWindow, t.launch.windowOpened, t.launch.windowReadyToast]);

  useEffect(() => {
    fetchMojangVersions(includeSnapshots)
      .then((list) => {
        if (list.length > 0) {
          setMcVersions(list.map((v) => v.id));
        }
      })
      .catch(() => {
        // fallback versions remain active
      });
  }, [includeSnapshots]);

  const [githubUpdateInfo, setGithubUpdateInfo] = useState<ClientUpdateInfo | null>(null);
  const notifiedGhKeyRef = useRef<string>('');

  useEffect(() => {
    let active = true;
    const checkGithubSilently = async () => {
      try {
        const info = await checkClientUpdate(APP_VERSION);
        if (!active) return;
        setGithubUpdateInfo(info);
        if (info.hasUpdate) {
          const alertKey = `${info.updateReason || ''}:${info.assetFingerprint || ''}:${info.latestCommitSha || ''}`;
          if (notifiedGhKeyRef.current !== alertKey) {
            notifiedGhKeyRef.current = alertKey;
            const msg =
              info.updateReason === 'asset'
                ? `File .exe trên GitHub vừa cập nhật (${info.downloadFileName || 'Opsidian Client'})! Nhấn mũi tên cập nhật phía trên.`
                : info.updateReason === 'commit'
                  ? `Phát hiện thay đổi file trên GitHub (${info.latestCommitShort || 'main'}): ${info.latestCommitMessage || ''}`
                  : `Có bản phát hành mới v${info.latestVersion} trên GitHub!`;
            setToast(msg);
            setTimeout(() => {
              setToast((curr) => (curr === msg ? null : curr));
            }, 6000);
          }
        }
      } catch {
        // silent background check
      }
    };

    const startTimer = setTimeout(() => {
      void checkGithubSilently();
    }, 2500);
    const interval = setInterval(() => {
      void checkGithubSilently();
    }, 10 * 60 * 1000);

    return () => {
      active = false;
      clearTimeout(startTimer);
      clearInterval(interval);
    };
  }, []);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2800);
  };

  const syncJavaForMcVersion = (mcVersion: string) => {
    const suggested = getSuggestedJavaTarget(mcVersion);
    setJavaSettings((prev) => {
      if (prev.javaTarget === suggested) return prev;
      return {
        ...prev,
        javaTarget: suggested,
        // Clear stale manual javaPath when switching major Java versions so Tauri auto-picks the matching JDK
        javaPath: '',
      };
    });
  };

  const handleSelectInstanceWithJava = (id: string) => {
    setActiveInstanceId(id);
    const target = instances.find((i) => i.id === id);
    if (target) {
      syncJavaForMcVersion(target.mcVersion);
    }
  };

  const handleCreateInstance = (
    data: Omit<MinecraftInstance, 'id' | 'mods' | 'createdAt'>
  ) => {
    const newId = `ops-${Date.now()}`;
    const next: MinecraftInstance = {
      ...data,
      id: newId,
      mods: [],
      createdAt: new Date().toISOString(),
    };
    setInstances((prev) => [next, ...prev]);
    setActiveInstanceId(newId);
    syncJavaForMcVersion(next.mcVersion);
    const suggested = getSuggestedJavaTarget(next.mcVersion);
    showToast(`Đã tạo ${next.name} · Tự chọn Java ${suggested} & tách thư mục profiles/${getProfileKey(next)}`);
  };

  const handleUpdateInstance = (
    id: string,
    data: Omit<MinecraftInstance, 'id' | 'mods' | 'createdAt'>
  ) => {
    setInstances((prev) =>
      prev.map((inst) => (inst.id === id ? { ...inst, ...data } : inst))
    );
    if (id === activeInstanceId) {
      syncJavaForMcVersion(data.mcVersion);
    }
    showToast(`Đã lưu thay đổi cho ${data.name}`);
  };

  const handleCloneInstance = (id: string) => {
    const source = instances.find((i) => i.id === id);
    if (!source) return;
    const newId = `ops-${Date.now()}`;
    const copy: MinecraftInstance = {
      ...source,
      id: newId,
      name: `${source.name} (Bản sao)`,
      mods: source.mods.map((m) => ({ ...m })),
      createdAt: new Date().toISOString(),
    };
    setInstances((prev) => [copy, ...prev]);
    setActiveInstanceId(newId);
    showToast(`Đã nhân bản ${source.name}`);
  };

  const handleDeleteInstance = (id: string) => {
    if (instances.length <= 1) return;
    const target = instances.find((i) => i.id === id);
    const remaining = instances.filter((i) => i.id !== id);
    setInstances(remaining);
    if (activeInstanceId === id) {
      setActiveInstanceId(remaining[0].id);
    }
    if (target) showToast(`Đã xóa ${target.name}`);
  };

  const handleAddAccount = (account: PlayerAccount) => {
    setAccounts((prev) => [account, ...prev]);
    setActiveAccountId(account.id);
    setJavaSettings((prev) => ({ ...prev, username: account.username }));
    showToast(`Đang dùng tài khoản ${account.username}`);
  };

  const handleUpdateAccount = (id: string, patch: Partial<PlayerAccount>) => {
    setAccounts((prev) =>
      prev.map((acc) => (acc.id === id ? { ...acc, ...patch } : acc))
    );
    showToast(patch.avatarUrl === undefined && 'avatarUrl' in patch ? 'Đã đặt lại avatar mặc định' : 'Đã cập nhật tài khoản');
  };

  const openUpdater = (instanceId?: string, tab: 'mc' | 'client' = 'mc') => {
    setUpdaterTargetId(instanceId || activeInstance.id);
    setUpdaterTab(tab);
    setUpdaterOpen(true);
  };

  const handleUpgradeInstance = (
    instanceId: string,
    newMcVersion: string,
    updatedMods: InstalledMod[],
    coverImage: string
  ) => {
    setInstances((prev) =>
      prev.map((inst) =>
        inst.id === instanceId
          ? { ...inst, mcVersion: newMcVersion, mods: updatedMods, coverImage }
          : inst
      )
    );
    showToast(`Đã cập nhật hồ sơ lên MC ${newMcVersion}`);
  };

  const handleSwitchInstanceLoader = (
    instanceId: string,
    nextLoader: Exclude<ModLoader, 'vanilla'>
  ) => {
    setInstances((prev) =>
      prev.map((inst) =>
        inst.id === instanceId && inst.loader !== nextLoader
          ? { ...inst, loader: nextLoader, loaderVersion: '' }
          : inst
      )
    );
    showToast(`Đã tự động chuyển sang ${nextLoader === 'fabric' ? 'Fabric' : nextLoader}`);
  };

  const launchCancelRef = useRef(false);

  const handleDismissLaunchState = () => {
    setLaunchState({
      active: false,
      stage: 'manifest',
      progress: 0,
      message: '',
    });
  };

  const handleCancelLaunch = () => {
    launchCancelRef.current = true;
    windowReadyRef.current = false;
    setIsGameRunning(false);
    setLaunchState({
      active: false,
      stage: 'manifest',
      progress: 0,
      message: '',
    });
    showToast(t.launch.cancelledToast);
    void cancelLaunchViaTauri().catch(() => {
      // Safe fallback when running in browser or older EXE without cancel_launch
    });
  };

  const handleOpenManualJava = () => {
    setActiveView('java');
    setFocusJavaSignal((n) => n + 1);
  };

  const handleOpenMinecraftDir = async () => {
    const profileKey = getProfileKey(activeInstance);
    try {
      await openMinecraftDir('.opsidian-client', profileKey);
      showToast(`Đã mở thư mục hồ sơ .opsidian-client/profiles/${profileKey}`);
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : 'Mở thư mục .opsidian-client chỉ khả dụng trong ứng dụng desktop Tauri (.exe)'
      );
    }
  };

  const handleLaunchInstance = async (target: MinecraftInstance, quickPlayServer?: string) => {
    setActiveInstanceId(target.id);
    const loaderKey = target.loader === 'vanilla' ? 'fabric' : target.loader;
    const loaderLabel = LOADER_LABELS[loaderKey];

    // If running in a regular web browser, keep smooth fallback to in-client Demo Mode
    if (!isTauriRuntime()) {
      setActiveView('gameui');
      showToast(t.launch.launchingToast);
      return;
    }

    windowReadyRef.current = false;

    launchCancelRef.current = false;
    setLaunchState({
      active: true,
      stage: 'manifest',
      progress: 12,
      message: `Đang tải version manifest cho Minecraft ${target.mcVersion}...`,
      instanceName: target.name,
      loaderLabel,
    });

    let unlisten: (() => void) | null = null;
    try {
      unlisten = await subscribeLaunchProgress((evt) => {
        if (launchCancelRef.current) return;
        const rawStage = (evt.stage || '').toLowerCase();
        const nextStage: LaunchStageKey = rawStage.includes('runtime')
          ? 'runtime'
          : rawStage.includes('java')
          ? 'java'
          : rawStage.includes('fabric') || rawStage.includes('loader')
          ? 'loader'
          : rawStage.includes('asset') || rawStage.includes('lib')
          ? 'assets'
          : 'manifest';
        setLaunchState((prev) => ({
          ...prev,
          active: true,
          stage: nextStage,
          progress: typeof evt.progress === 'number' ? evt.progress : prev.progress,
          message: evt.message || prev.message,
        }));
      });

      const autoCleanEnabled = javaSettings.autoCleanMods !== false;
      const inGameNotifyEnabled = javaSettings.inGameNotifications !== false;
      let launchMods: InstalledMod[] = [...target.mods];
      let removedTitles: string[] = [];
      const addedDeps: string[] = [];

      // Auto-repair profile mods ONLY when toggle "Tự động tải & dọn dẹp mod chống crash" is ON
      if (autoCleanEnabled) {
        const cleaned = sanitizeInstanceModsForCompat(target.mods, target.mcVersion);
        launchMods = [...cleaned.mods];
        removedTitles = cleaned.removedTitles;

        if (loaderKey === 'fabric') {
          const presentKeys = new Set(
            launchMods
              .filter((m) => m.enabled)
              .flatMap((m) => [
                (m.slug || '').toLowerCase(),
                (m.projectId || '').toLowerCase(),
                (m.fileName || '').toLowerCase(),
              ])
          );
          const hasModKey = (slug: string) => {
            const compact = slug.replace(/-/g, '');
            for (const k of presentKeys) {
              if (k === slug || k.includes(slug) || k.includes(compact)) return true;
            }
            return false;
          };
          const neededDeps = new Map<string, string>();
          for (const mod of launchMods) {
            if (!mod.enabled) continue;
            const slug = (mod.slug || mod.projectId || '').toLowerCase();
            const deps = MOD_DEPENDENCY_MAP[slug];
            if (deps) {
              for (const dep of deps) {
                if (!hasModKey(dep.slug)) {
                  neededDeps.set(dep.slug, dep.title);
                }
              }
            }
          }
          for (const [depSlug, depTitle] of neededDeps.entries()) {
            setLaunchState((prev) => ({
              ...prev,
              stage: 'loader',
              progress: 72,
              message: `Đang tự động bổ sung thư viện bắt buộc ${depTitle} cho MC ${target.mcVersion}...`,
            }));
            try {
              const resolved = await resolveModrinthModBySlug(depSlug, target.mcVersion, 'fabric');
              if (resolved) {
                const depMod = buildInstalledFpsMod(depSlug, depTitle, resolved.version);
                launchMods.push(depMod);
                presentKeys.add(depSlug);
                presentKeys.add(depMod.fileName.toLowerCase());
                addedDeps.push(depTitle);
              }
            } catch {
              // Rust backend also has a safety-net dependency resolver
            }
          }
        }

        if (removedTitles.length > 0 || addedDeps.length > 0) {
          setInstances((prev) =>
            prev.map((inst) => (inst.id === target.id ? { ...inst, mods: launchMods } : inst))
          );
          if (inGameNotifyEnabled) {
            const parts: string[] = [];
            if (addedDeps.length > 0) parts.push(`đã tự tải ${addedDeps.join(', ')}`);
            if (removedTitles.length > 0) parts.push(`đã dọn ${removedTitles.join(', ')}`);
            showToast(`Chống crash: ${parts.join(' · ')}`);
          }
        }
      }

      const targetForLaunch: MinecraftInstance = {
        ...target,
        mods: launchMods,
      };

      const requiredJavaVersion = getRequiredJavaVersion(target.mcVersion, launchMods);
      const isLowRam = targetForLaunch.ramMb <= 2560;
      const effectiveMinRamMb = isLowRam
        ? Math.min(javaSettings.minRamMb || 512, 512)
        : javaSettings.minRamMb;
      const resolvedJvmArgs = getResolvedJvmArgs(
        javaSettings,
        fpsConfig,
        activeAccount.type,
        targetForLaunch.ramMb
      );
      const payload = buildTauriLaunchPayload(
        targetForLaunch,
        activeAccount,
        javaSettings.javaPath,
        resolvedJvmArgs,
        modules,
        javaSettings.gameDir || '.opsidian-client',
        quickPlayServer,
        effectiveMinRamMb,
        {
          autoInstallJava: true,
          requiredJavaVersion,
          autoCleanMods: autoCleanEnabled,
          inGameNotifications: inGameNotifyEnabled,
          mcUiTheme: javaSettings.mcUiTheme || 'obsidian_emerald',
          hudModSlugs: getHudSlugsForModules(modules).map((m) => m.slug),
          width: javaSettings.resolutionWidth,
          height: javaSettings.resolutionHeight,
          fullscreen: javaSettings.fullscreen,
        }
      );

      // Show progressive 4-step feedback into .opsidian-client while Rust executes
      const stageTimer1 = window.setTimeout(() => {
        setLaunchState((prev) =>
          prev.active && prev.stage === 'manifest'
            ? {
                ...prev,
                stage: 'assets',
                progress: 38,
                message: `Đang tải thư viện & tài nguyên MC ${target.mcVersion} vào .opsidian-client...`,
              }
            : prev
        );
      }, 800);
      const stageTimer2 = window.setTimeout(() => {
        setLaunchState((prev) =>
          prev.active && (prev.stage === 'manifest' || prev.stage === 'assets')
            ? {
                ...prev,
                stage: 'loader',
                progress: 66,
                message: `Đang cài ${loaderLabel} Loader vào .opsidian-client...`,
              }
            : prev
        );
      }, 1750);
      const stageTimer3 = window.setTimeout(() => {
        setLaunchState((prev) =>
          prev.active && prev.stage !== 'done' && prev.stage !== 'error'
            ? {
                ...prev,
                stage: 'java',
                progress: 88,
                message: `Đang tải ${payload.mods.length} mod (.jar) vào .opsidian-client/mods & khởi động Java (${payload.javaPath})...`,
              }
            : prev
        );
      }, 2700);

      try {
        if (launchCancelRef.current) return;
        await launchMinecraftViaTauri(payload);
        if (launchCancelRef.current) return;
        // Keep the launcher in "ĐANG TẢI..." until Rust's Win32 window detector
        // emits game-state="running" after the actual Minecraft window opens.
        if (!windowReadyRef.current) {
          setLaunchState((prev) => ({
            ...prev,
            active: true,
            stage: 'java',
            progress: Math.max(prev.progress, 94),
            message: t.launch.waitingWindow,
          }));
        }
      } finally {
        window.clearTimeout(stageTimer1);
        window.clearTimeout(stageTimer2);
        window.clearTimeout(stageTimer3);
      }
    } catch (err) {
      if (launchCancelRef.current) return;
      const message =
        typeof err === 'string' && err.trim()
          ? err.trim()
          : err instanceof Error && err.message.trim()
          ? err.message.trim()
          : 'Backend Rust (launch_minecraft) chưa phản hồi hoặc gặp lỗi khi khởi chạy Java.';
      setLaunchState({
        active: false,
        stage: 'error',
        progress: 0,
        message: '',
        error: message,
        instanceName: target.name,
        loaderLabel,
      });
    } finally {
      if (unlisten) unlisten();
    }
  };

  const handleDeleteAccount = (id: string) => {
    if (accounts.length <= 1) return;
    const remaining = accounts.filter((a) => a.id !== id);
    setAccounts(remaining);
    if (activeAccountId === id) {
      setActiveAccountId(remaining[0].id);
      setJavaSettings((prev) => ({ ...prev, username: remaining[0].username }));
    }
    showToast('Đã xóa tài khoản');
  };

  const handleSelectAccount = (id: string) => {
    const found = accounts.find((a) => a.id === id);
    if (!found) return;
    setActiveAccountId(id);
    setJavaSettings((prev) => ({ ...prev, username: found.username }));
    showToast(`Đã chuyển sang ${found.username}`);
  };

  const handleInstallMod = (instanceId: string, mod: InstalledMod) => {
    setInstances((prev) =>
      prev.map((inst) => {
        if (inst.id !== instanceId) return inst;
        const filtered = inst.mods.filter((m) => m.projectId !== mod.projectId);
        return { ...inst, mods: [mod, ...filtered] };
      })
    );
    showToast(`Đã thêm ${mod.title}`);
  };

  const handleImportManifestMods = (instanceId: string, mods: InstalledMod[]) => {
    setInstances((prev) =>
      prev.map((inst) => {
        if (inst.id !== instanceId) return inst;
        const existingNames = new Set(inst.mods.map((m) => m.fileName));
        const additions = mods.filter((m) => !existingNames.has(m.fileName));
        return { ...inst, mods: [...additions, ...inst.mods] };
      })
    );
    showToast(`Đã nhập ${mods.length} mod từ manifest`);
  };

  const handleToggleMod = (instanceId: string, modId: string) => {
    setInstances((prev) =>
      prev.map((inst) => {
        if (inst.id !== instanceId) return inst;
        return {
          ...inst,
          mods: inst.mods.map((m) =>
            m.id === modId ? { ...m, enabled: !m.enabled } : m
          ),
        };
      })
    );
  };

  const handleRemoveMod = (instanceId: string, modId: string) => {
    setInstances((prev) =>
      prev.map((inst) => {
        if (inst.id !== instanceId) return inst;
        return {
          ...inst,
          mods: inst.mods.filter((m) => m.id !== modId),
        };
      })
    );
    showToast('Đã gỡ mod khỏi hồ sơ');
  };

  const handleSetAllModsEnabled = (instanceId: string, enabled: boolean) => {
    setInstances((prev) =>
      prev.map((inst) =>
        inst.id === instanceId
          ? { ...inst, mods: inst.mods.map((m) => ({ ...m, enabled })) }
          : inst
      )
    );
    showToast(enabled ? 'Đã bật toàn bộ mod trong hồ sơ' : 'Đã tắt toàn bộ mod trong hồ sơ');
  };

  const handleUpdateInstanceRam = (instanceId: string, ramMb: number) => {
    const safeMax = Math.max(1024, Math.min(32768, Math.round(ramMb)));
    setInstances((prev) =>
      prev.map((inst) => (inst.id === instanceId ? { ...inst, ramMb: safeMax } : inst))
    );
    setJavaSettings((prev) => ({
      ...prev,
      ramMb: safeMax,
      minRamMb: safeMax <= 2560 ? Math.min(prev.minRamMb, 512) : Math.min(prev.minRamMb, safeMax),
    }));
  };

  const handleExportBackup = () => {
    const backup = {
      format: 'opsidian-backup-v1',
      exportedAt: new Date().toISOString(),
      instances,
      activeInstanceId,
      accounts,
      activeAccountId,
      servers,
      javaSettings,
      fpsConfig,
      modules,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `opsidian-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = async (file: File): Promise<string> => {
    const text = await file.text();
    const parsed = JSON.parse(text) as Record<string, unknown>;
    if (parsed.format !== 'opsidian-backup-v1') {
      throw new Error('Tệp JSON không phải bản sao lưu hợp lệ của Opsidian Client.');
    }
    let restoredParts = 0;
    if (Array.isArray(parsed.instances) && parsed.instances.length > 0) {
      const nextInstances = parsed.instances as MinecraftInstance[];
      setInstances(nextInstances);
      const nextActive =
        typeof parsed.activeInstanceId === 'string' &&
        nextInstances.some((i) => i.id === parsed.activeInstanceId)
          ? parsed.activeInstanceId
          : nextInstances[0].id;
      setActiveInstanceId(nextActive);
      restoredParts++;
    }
    if (Array.isArray(parsed.accounts) && parsed.accounts.length > 0) {
      const nextAccounts = parsed.accounts as PlayerAccount[];
      setAccounts(nextAccounts);
      const nextAccId =
        typeof parsed.activeAccountId === 'string' &&
        nextAccounts.some((a) => a.id === parsed.activeAccountId)
          ? parsed.activeAccountId
          : nextAccounts[0].id;
      setActiveAccountId(nextAccId);
      restoredParts++;
    }
    if (Array.isArray(parsed.servers)) {
      setServers(parsed.servers as SavedServer[]);
      restoredParts++;
    }
    if (parsed.javaSettings && typeof parsed.javaSettings === 'object') {
      setJavaSettings((prev) => ({ ...prev, ...(parsed.javaSettings as Partial<JavaSettings>) }));
      restoredParts++;
    }
    if (parsed.fpsConfig && typeof parsed.fpsConfig === 'object') {
      setFpsConfig((prev) => ({ ...prev, ...(parsed.fpsConfig as Partial<FpsConfig>) }));
      restoredParts++;
    }
    if (Array.isArray(parsed.modules) && parsed.modules.length > 0) {
      setModules(parsed.modules as ClientModule[]);
      restoredParts++;
    }
    if (restoredParts === 0) {
      throw new Error('Bản sao lưu không có dữ liệu hợp lệ để khôi phục.');
    }
    showToast('Đã khôi phục dữ liệu Opsidian Client');
    return `Đã khôi phục thành công ${restoredParts} mục cấu hình từ ${file.name}.`;
  };

  const handleSelectSwordSkin = (skin: SwordSkin) => {
    setJavaSettings((prev) => ({ ...prev, swordSkin: skin, swordCursorEnabled: true }));
    showToast('Đã đổi mẫu thanh kiếm');
  };

  const handleAddServer = (server: SavedServer) => {
    setServers((prev) => [server, ...prev]);
    showToast(`Đã thêm máy chủ ${server.name}`);
  };

  const handleRemoveServer = (id: string) => {
    setServers((prev) => prev.filter((s) => s.id !== id));
    showToast('Đã xóa máy chủ');
  };

  const handleToggleModule = (id: string) => {
    setModules((prev) =>
      prev.map((m) => (m.id === id ? { ...m, enabled: !m.enabled } : m))
    );
  };

  const handleUpdateModule = (id: string, patch: Partial<ClientModule>) => {
    setModules((prev) =>
      prev.map((m) => (m.id === id ? { ...m, ...patch } : m))
    );
  };

  const handleApplyModulePreset = (enabledIds: string[]) => {
    const enabledSet = new Set(enabledIds);
    setModules((prev) =>
      prev.map((m) => ({ ...m, enabled: enabledSet.has(m.id) }))
    );
    showToast(`Đã áp dụng preset (${enabledIds.length} module)`);
  };

  const handleResetModules = () => {
    setModules(DEFAULT_MODULES.map((m) => ({ ...m })));
    showToast('Đã đặt lại tất cả module về mặc định');
  };

  const handleResetModulePositions = () => {
    setModules((prev) =>
      prev.map((m) => ({ ...m, xPct: undefined, yPct: undefined }))
    );
    showToast('Đã đặt lại vị trí các module HUD về mặc định');
  };

  const openOverlay = (tab: OverlayTab = 'modules') => {
    setOverlayTab(tab);
    setOverlayOpen(true);
  };

  const handleMarkNewsRead = (id: string) => {
    setReadNewsIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const handleMarkAllNewsRead = () => {
    setReadNewsIds(NEWS_ITEMS.map((item) => item.id));
    showToast('Đã đánh dấu tất cả tin tức là đã đọc');
  };

  const handleAddFriend = (username: string) => {
    const trimmed = username.trim();
    if (!trimmed) return;
    if (friends.some((f) => f.username.toLowerCase() === trimmed.toLowerCase())) {
      showToast(`${trimmed} đã có trong danh sách bạn bè`);
      return;
    }
    const newFriend: FriendEntry = {
      id: `friend-${Date.now()}`,
      username: trimmed,
      status: 'online',
      unread: 0,
      messages: [
        {
          id: `msg-${Date.now()}`,
          sender: 'them',
          text: `Chào ${activeAccount.username}! Đã kết bạn trên Opsidian Client.`,
          sentAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        },
      ],
      createdAt: new Date().toISOString(),
    };
    setFriends((prev) => [newFriend, ...prev]);
    showToast(`Đã kết bạn với ${trimmed}`);
  };

  const handleRemoveFriend = (friendId: string) => {
    setFriends((prev) => prev.filter((f) => f.id !== friendId));
    showToast('Đã xóa bạn bè khỏi danh sách');
  };

  const handleSendMessage = (friendId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const nowTime = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    setFriends((prev) =>
      prev.map((f) =>
        f.id === friendId
          ? {
              ...f,
              unread: 0,
              messages: [
                ...f.messages,
                {
                  id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  sender: 'me',
                  text: trimmed,
                  sentAt: nowTime,
                },
              ],
            }
          : f
      )
    );
  };

  const handleMarkFriendRead = (friendId: string) => {
    setFriends((prev) =>
      prev.map((f) => (f.id === friendId && f.unread > 0 ? { ...f, unread: 0 } : f))
    );
  };

  const handleClearChat = (friendId: string) => {
    setFriends((prev) =>
      prev.map((f) => (f.id === friendId ? { ...f, unread: 0, messages: [] } : f))
    );
    showToast('Đã xóa lịch sử trò chuyện');
  };

  const handleBuyItem = (item: StoreItem) => {
    if (wallet.ownedItemIds.includes(item.id)) return;
    if (wallet.coins < item.price) {
      showToast(`Cần thêm ${item.price - wallet.coins} Xu để mua ${item.name}`);
      return;
    }
    setWallet((prev) => {
      const next: WalletState = {
        ...prev,
        coins: prev.coins - item.price,
        ownedItemIds: [...prev.ownedItemIds, item.id],
      };
      if (item.category === 'emote' && !prev.equippedEmoteId) next.equippedEmoteId = item.id;
      if (item.category === 'cosmetic' && !prev.equippedCosmeticId) next.equippedCosmeticId = item.id;
      if (item.category === 'pet' && !prev.equippedPetId) next.equippedPetId = item.id;
      return next;
    });
    showToast(`Đã mua ${item.name} (-${item.price} Xu)`);
  };

  const handleEquipItem = (item: StoreItem) => {
    if (!wallet.ownedItemIds.includes(item.id)) return;
    setWallet((prev) => {
      if (item.category === 'emote') {
        return {
          ...prev,
          equippedEmoteId: prev.equippedEmoteId === item.id ? undefined : item.id,
        };
      }
      if (item.category === 'cosmetic') {
        return {
          ...prev,
          equippedCosmeticId: prev.equippedCosmeticId === item.id ? undefined : item.id,
        };
      }
      return {
        ...prev,
        equippedPetId: prev.equippedPetId === item.id ? undefined : item.id,
      };
    });
    showToast(`Đã cập nhật trang bị ${item.name}`);
  };

  const handleClaimDaily = () => {
    const today = new Date().toISOString().slice(0, 10);
    if (wallet.lastDailyClaimDate === today) {
      showToast('Hôm nay bạn đã nhận thưởng điểm danh rồi');
      return;
    }
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const nextStreak = wallet.lastDailyClaimDate === yesterday ? wallet.dailyStreak + 1 : 1;
    setWallet((prev) => ({
      ...prev,
      coins: prev.coins + 15,
      lastDailyClaimDate: today,
      dailyStreak: nextStreak,
    }));
    showToast(`Điểm danh ngày ${nextStreak}: +15 Xu!`);
  };

  const handleCommitSpins = (results: SpinRollResult[], spinCost: number) => {
    setWallet((prev) => {
      if (prev.coins < spinCost) return prev;
      const owned = new Set(prev.ownedItemIds);
      let refundTotal = 0;
      const newHistory = results.map((r, i) => {
        if (!r.isDuplicate) owned.add(r.item.id);
        refundTotal += r.refundCoins;
        return {
          id: `spin-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          itemId: r.item.id,
          rarity: r.rarity,
          isDuplicate: r.isDuplicate,
          refundCoins: r.refundCoins,
          rolledAt: new Date().toISOString(),
        };
      });
      return {
        ...prev,
        coins: prev.coins - spinCost + refundTotal,
        ownedItemIds: Array.from(owned),
        spinHistory: [...newHistory, ...(prev.spinHistory ?? [])].slice(0, 30),
      };
    });
  };

  const openDownloadPage = () => {
    void openExternalUrl(DOWNLOAD_PAGE_URL);
  };

  return (
    <div
      className="relative min-h-screen text-[#f0f4f3] flex flex-col overflow-x-hidden transition-colors duration-300"
      style={{ backgroundColor: 'var(--ops-bg)' }}
    >
      {/* Subtle Ambient Theme Aurora Backdrop */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          className="animate-aurora absolute -top-40 left-1/4 h-[520px] w-[520px] rounded-full blur-[120px] transition-colors duration-500"
          style={{ backgroundColor: 'var(--ops-aurora-1)' }}
        />
        <div
          className="animate-aurora absolute bottom-0 right-1/6 h-[460px] w-[460px] rounded-full blur-[120px] transition-colors duration-500"
          style={{ backgroundColor: 'var(--ops-aurora-2)', animationDelay: '-6s' }}
        />
      </div>

      {/* Custom Opsidian Sword Cursor */}
      <SwordCursor
        enabled={javaSettings.swordCursorEnabled}
        soundEnabled={javaSettings.swordSoundEnabled}
        skin={javaSettings.swordSkin || 'opsidian'}
      />

      {/* Global Ctrl+K Command Palette */}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        instances={instances}
        modules={modules}
        servers={servers}
        onNavigate={setActiveView}
        onSelectInstance={setActiveInstanceId}
        onSelectSwordSkin={handleSelectSwordSkin}
        onToggleModule={handleToggleModule}
        onCopyServerIp={(address) => {
          void navigator.clipboard?.writeText(address).catch(() => {});
          showToast(`Đã sao chép IP máy chủ: ${address}`);
        }}
        onOpenCrashAnalyzer={() => setCrashOpen(true)}
        onOpenDownloadPage={openDownloadPage}
      />

      {/* Crash Log Analyzer Modal */}
      <CrashAnalyzerModal
        open={crashOpen}
        activeInstance={activeInstance}
        onClose={() => setCrashOpen(false)}
        onFixJavaTarget={(target) =>
          setJavaSettings((prev) => ({ ...prev, javaTarget: target }))
        }
        onBumpRam={(nextRam) => handleUpdateInstanceRam(activeInstance.id, nextRam)}
        onInstallMod={handleInstallMod}
        onRemoveMods={(instanceId, modKeywords) => {
          const needles = modKeywords.map((k) => k.toLowerCase());
          const targetInst = instances.find((inst) => inst.id === instanceId);
          if (!targetInst) return 0;
          const matching = targetInst.mods.filter((m) => {
            const haystack = `${m.slug} ${m.fileName} ${m.title}`.toLowerCase();
            return needles.some((k) => haystack.includes(k));
          });
          if (matching.length === 0) return 0;
          const removeIds = new Set(matching.map((m) => m.id));
          setInstances((prev) =>
            prev.map((inst) =>
              inst.id === instanceId
                ? { ...inst, mods: inst.mods.filter((m) => !removeIds.has(m.id)) }
                : inst
            )
          );
          showToast(`Đã gỡ ${matching.length} mod gây lỗi khỏi hồ sơ`);
          return matching.length;
        }}
      />

      {/* In-Client Version & App Updater Modal */}
      <VersionUpdateModal
        open={updaterOpen}
        initialTab={updaterTab}
        instances={instances}
        targetInstanceId={updaterTargetId || activeInstance.id}
        mcVersions={mcVersions}
        initialClientInfo={githubUpdateInfo}
        onClientInfoChange={setGithubUpdateInfo}
        onClose={() => setUpdaterOpen(false)}
        onSelectTargetInstance={setUpdaterTargetId}
        onUpgradeInstance={handleUpgradeInstance}
      />

      {/* Right Shift Modules / Drag-HUD / Opsidian Settings Overlay */}
      <OpsidianModulesOverlay
        open={overlayOpen}
        initialTab={overlayTab}
        activeInstance={activeInstance}
        modules={modules}
        uiTheme={javaSettings.mcUiTheme || 'obsidian_emerald'}
        autoCleanMods={javaSettings.autoCleanMods !== false}
        inGameNotifications={javaSettings.inGameNotifications !== false}
        onClose={() => setOverlayOpen(false)}
        onToggleModule={handleToggleModule}
        onUpdateModule={handleUpdateModule}
        onResetPositions={handleResetModulePositions}
        onChangeUiTheme={(theme) => {
          setJavaSettings((prev) => ({ ...prev, mcUiTheme: theme }));
          showToast(`Đã áp dụng chủ đề ${MC_UI_THEMES[theme]?.label || theme} cho toàn bộ sảnh & giao diện MC`);
        }}
        onToggleAutoCleanMods={(enabled) =>
          setJavaSettings((prev) => ({ ...prev, autoCleanMods: enabled }))
        }
        onToggleInGameNotifications={(enabled) =>
          setJavaSettings((prev) => ({ ...prev, inGameNotifications: enabled }))
        }
        onNavigate={setActiveView}
      />

      <TopNav
        activeView={activeView}
        onSelectView={setActiveView}
        activeAccount={activeAccount}
        instancesCount={instances.length}
        coins={wallet.coins}
        unreadFriendsCount={unreadFriendsCount}
        hasVersionUpdate={Boolean(activeNewerPatch || githubUpdateInfo?.hasUpdate)}
        swordCursorEnabled={javaSettings.swordCursorEnabled}
        swordSoundEnabled={javaSettings.swordSoundEnabled}
        lang={lang}
        onChangeLang={setLang}
        onToggleSwordCursor={() =>
          setJavaSettings((prev) => ({
            ...prev,
            swordCursorEnabled: !prev.swordCursorEnabled,
          }))
        }
        onToggleSwordSound={() =>
          setJavaSettings((prev) => ({
            ...prev,
            swordSoundEnabled: !prev.swordSoundEnabled,
          }))
        }
        onOpenCommandPalette={() => setPaletteOpen(true)}
        onOpenUpdater={() =>
          openUpdater(
            activeInstance.id,
            githubUpdateInfo?.hasUpdate ? 'client' : activeNewerPatch ? 'mc' : 'client'
          )
        }
        onOpenDownloadPage={openDownloadPage}
      />

      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 max-w-[1440px] w-full mx-auto">
          {activeView === 'home' && (
            <HomeView
              instances={instances}
              activeInstance={activeInstance}
              javaSettings={javaSettings}
              fpsConfig={fpsConfig}
              activeAccount={activeAccount}
              servers={servers}
              lang={lang}
              readNewsIds={readNewsIds}
              onMarkNewsRead={handleMarkNewsRead}
              onMarkAllNewsRead={handleMarkAllNewsRead}
              onSelectInstance={handleSelectInstanceWithJava}
              onNavigate={setActiveView}
              onToggleMod={handleToggleMod}
              onRemoveMod={handleRemoveMod}
              onInstallMod={handleInstallMod}
              onSwitchLoader={handleSwitchInstanceLoader}
              onSetAllModsEnabled={handleSetAllModsEnabled}
              onFixJavaTarget={(target) =>
                setJavaSettings((prev) => ({ ...prev, javaTarget: target }))
              }
              onUpdateInstanceRam={handleUpdateInstanceRam}
              onOpenCrashAnalyzer={() => setCrashOpen(true)}
              newerPatchVersion={activeNewerPatch}
              onOpenUpdater={() => openUpdater(activeInstance.id, 'mc')}
              launchState={launchState}
              isGameRunning={isGameRunning}
              onLaunchInstance={handleLaunchInstance}
              onCancelLaunch={handleCancelLaunch}
              onOpenMinecraftDir={handleOpenMinecraftDir}
              onOpenManualJava={handleOpenManualJava}
              onDismissLaunchState={handleDismissLaunchState}
            />
          )}

          {activeView === 'instances' && (
            <InstancesView
              instances={instances}
              activeInstanceId={activeInstance.id}
              lang={lang}
              mcVersions={visibleMcVersions}
              allMcVersions={mcVersions}
              totalMcVersionsCount={mcVersions.length}
              showOlderVersions={showOlderVersions}
              onToggleShowOlderVersions={setShowOlderVersions}
              includeSnapshots={includeSnapshots}
              onToggleSnapshots={setIncludeSnapshots}
              onSelectInstance={handleSelectInstanceWithJava}
              onCreateInstance={handleCreateInstance}
              onUpdateInstance={handleUpdateInstance}
              onCloneInstance={handleCloneInstance}
              onDeleteInstance={handleDeleteInstance}
              onOpenUpdater={openUpdater}
              onNavigate={setActiveView}
              launchState={launchState}
              isGameRunning={isGameRunning}
              onLaunchInstance={handleLaunchInstance}
              onCancelLaunch={handleCancelLaunch}
              onOpenMinecraftDir={handleOpenMinecraftDir}
              onOpenManualJava={handleOpenManualJava}
              onDismissLaunchState={handleDismissLaunchState}
              onImportInstance={(inst) => {
                setInstances((prev) => [inst, ...prev]);
                setActiveInstanceId(inst.id);
                showToast(`Đã nhập hồ sơ "${inst.name}" (${inst.mods.length} mod)`);
              }}
            />
          )}

          {activeView === 'modules' && (
            <ModulesView
              modules={modules}
              activeInstance={activeInstance}
              onToggleModule={handleToggleModule}
              onUpdateModule={handleUpdateModule}
              onApplyPreset={handleApplyModulePreset}
              onResetModules={handleResetModules}
              onSwitchLoader={handleSwitchInstanceLoader}
              onInstallMod={handleInstallMod}
              onShowToast={showToast}
              onResetPositions={handleResetModulePositions}
              onOpenOverlay={(tab) => openOverlay(tab || 'modules')}
            />
          )}

          {activeView === 'gameui' && (
            <VanillaGameUIView
              activeInstance={activeInstance}
              activeAccount={activeAccount}
              servers={servers}
              modules={modules}
              wallet={wallet}
              uiTheme={javaSettings.mcUiTheme || 'obsidian_emerald'}
              lang={lang}
              onChangeLang={setLang}
              onChangeUiTheme={(theme) => {
                setJavaSettings((prev) => ({ ...prev, mcUiTheme: theme }));
                showToast(`Đã áp dụng chủ đề ${MC_UI_THEMES[theme]?.label || theme} cho toàn bộ sảnh & giao diện MC`);
              }}
              onNavigate={setActiveView}
              onOpenDownloadPage={openDownloadPage}
              onOpenCrashAnalyzer={() => setCrashOpen(true)}
              inGameNotifications={javaSettings.inGameNotifications !== false}
              autoCleanMods={javaSettings.autoCleanMods !== false}
              onToggleInGameNotifications={(enabled) =>
                setJavaSettings((prev) => ({ ...prev, inGameNotifications: enabled }))
              }
              onToggleAutoCleanMods={(enabled) =>
                setJavaSettings((prev) => ({ ...prev, autoCleanMods: enabled }))
              }
              onUpdateModule={handleUpdateModule}
              onResetModulePositions={handleResetModulePositions}
              onOpenOpsidianSettings={() => openOverlay('settings')}
              onOpenModulesOverlay={() => openOverlay('modules')}
            />
          )}

          {activeView === 'browse' && (
            <ModBrowserView
              activeInstance={activeInstance}
              mcVersions={visibleMcVersions}
              showOlderVersions={showOlderVersions}
              onToggleShowOlderVersions={setShowOlderVersions}
              onInstallMod={handleInstallMod}
              onImportManifestMods={handleImportManifestMods}
            />
          )}

          {activeView === 'fps' && (
            <FpsOptimizerView
              activeInstance={activeInstance}
              fpsConfig={fpsConfig}
              onChangeFpsConfig={setFpsConfig}
              onInstallMod={handleInstallMod}
              onSwitchLoader={handleSwitchInstanceLoader}
            />
          )}

          {activeView === 'servers' && (
            <ServersView
              servers={servers}
              onAddServer={handleAddServer}
              onRemoveServer={handleRemoveServer}
            />
          )}

          {activeView === 'friends' && (
            <FriendsView
              activeAccount={activeAccount}
              friends={friends}
              wallet={wallet}
              onAddFriend={handleAddFriend}
              onRemoveFriend={handleRemoveFriend}
              onSendMessage={handleSendMessage}
              onMarkFriendRead={handleMarkFriendRead}
              onClearChat={handleClearChat}
            />
          )}

          {activeView === 'store' && (
            <StoreView
              wallet={wallet}
              onBuyItem={handleBuyItem}
              onEquipItem={handleEquipItem}
              onClaimDaily={handleClaimDaily}
              onCommitSpins={handleCommitSpins}
              onNavigate={setActiveView}
            />
          )}

          {activeView === 'accounts' && (
            <AccountsView
              accounts={accounts}
              activeAccountId={activeAccount.id}
              onSelectAccount={handleSelectAccount}
              onAddAccount={handleAddAccount}
              onUpdateAccount={handleUpdateAccount}
              onDeleteAccount={handleDeleteAccount}
            />
          )}

          {activeView === 'java' && (
            <JavaSettingsView
              settings={javaSettings}
              fpsConfig={fpsConfig}
              activeInstance={activeInstance}
              activeAccount={activeAccount}
              focusJavaSignal={focusJavaSignal}
              onChange={setJavaSettings}
              onUpdateInstanceRam={handleUpdateInstanceRam}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
            />
          )}

          {activeView === 'export' && (
            <ExportClientView
              activeInstance={activeInstance}
              javaSettings={javaSettings}
              fpsConfig={fpsConfig}
              activeAccount={activeAccount}
              accounts={accounts}
              servers={servers}
              onToggleMod={handleToggleMod}
              onRemoveMod={handleRemoveMod}
              onOpenDownloadPage={openDownloadPage}
            />
          )}
        </main>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-lg border border-emerald-500/40 bg-[#101c1a]/95 backdrop-blur px-4 py-2.5 text-sm font-medium text-emerald-200 shadow-lg animate-ops-modal"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
