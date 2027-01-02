import type {
  ClientModule,
  FpsConfig,
  FriendEntry,
  JavaSettings,
  JvmPreset,
  McUiTheme,
  MinecraftInstance,
  ModLoader,
  NewsItem,
  PlayerAccount,
  SavedServer,
  StoreItem,
  StoreRarity,
  SwordSkin,
  WalletState,
} from '../types';

export const APP_VERSION = '1.2.0';
export const GITHUB_REPO_URL = 'https://github.com/nguyenbao23/opsidian-client';
export const GITHUB_RELEASES_URL = 'https://github.com/nguyenbao23/opsidian-client/releases';
export const DOWNLOAD_PAGE_URL = 'https://opsidian-client-web.nguyenbaokpk123.workers.dev/';

export const ASSETS = {
  heroLandscape: '/src/assets/images/hero_minecraft_landscape_1798614797110.jpg',
  survivalWorld: '/src/assets/images/instance_survival_world_1798614799798.jpg',
  performanceSky: '/src/assets/images/instance_performance_sky_1798614800306.jpg',
  moddedTech: '/src/assets/images/instance_modded_tech_1798614800597.jpg',
  appIcon: '/icon.svg',
  playerAvatar: '/icon.svg',
  ver121Tricky: '/src/assets/images/mc_ver_121_tricky_1798615605060.jpg',
  ver120Trails: '/src/assets/images/mc_ver_120_trails_1798615606326.jpg',
  ver119Wild: '/src/assets/images/mc_ver_119_wild_1798615607210.jpg',
  ver118Caves: '/src/assets/images/mc_ver_118_caves_1798615608744.jpg',
  ver116Nether: '/src/assets/images/mc_ver_116_nether_1798615607626.jpg',
  ver112Classic: '/src/assets/images/mc_ver_112_classic_1798615607780.jpg',
  ver26Tiny: '/src/assets/images/mc_ver_26_tiny_takeover_1798630198135.jpg',
  ver18Pvp: '/src/assets/images/mc_ver_18_bountiful_pvp_1798630199389.jpg',
  ver117Caves: '/src/assets/images/mc_ver_117_caves_part1_1798630198074.jpg',
  ver17River: '/src/assets/images/mc_ver_17_classic_river_1798630199453.jpg',
} as const;

export const COVER_OPTIONS = [
  { id: 'ver26', label: '26 Tiny Takeover', url: ASSETS.ver26Tiny },
  { id: 'ver121', label: '1.21 Tricky Trials', url: ASSETS.ver121Tricky },
  { id: 'ver18', label: '1.8 Bountiful PvP', url: ASSETS.ver18Pvp },
  { id: 'ver120', label: '1.20 Trails & Tales', url: ASSETS.ver120Trails },
  { id: 'ver119', label: '1.19 Wild Update', url: ASSETS.ver119Wild },
  { id: 'ver17', label: '1.7 Classic River', url: ASSETS.ver17River },
  { id: 'ver118', label: '1.18 Caves & Cliffs II', url: ASSETS.ver118Caves },
  { id: 'ver117', label: '1.17 Caves & Cliffs I', url: ASSETS.ver117Caves },
  { id: 'ver116', label: '1.16 Nether Update', url: ASSETS.ver116Nether },
  { id: 'ver112', label: '1.12 World of Color', url: ASSETS.ver112Classic },
];

export function getVersionArtwork(mcVersion: string): string {
  const v = mcVersion.trim();
  if (/^26(\.|$)/.test(v) || /^25w/.test(v)) return ASSETS.ver26Tiny;
  if (/^1\.21(\.|$)/.test(v) || /^24w(1[89]|[2-9]\d)/.test(v)) return ASSETS.ver121Tricky;
  if (/^1\.20(\.|$)/.test(v)) return ASSETS.ver120Trails;
  if (/^1\.19(\.|$)/.test(v)) return ASSETS.ver119Wild;
  if (/^1\.18(\.|$)/.test(v)) return ASSETS.ver118Caves;
  if (/^1\.17(\.|$)/.test(v)) return ASSETS.ver117Caves;
  if (/^1\.16(\.|$)/.test(v)) return ASSETS.ver116Nether;
  if (/^1\.(13|14|15)(\.|$)/.test(v)) return ASSETS.survivalWorld;
  if (/^1\.12(\.|$)/.test(v)) return ASSETS.ver112Classic;
  if (/^1\.8(\.|$)/.test(v)) return ASSETS.ver18Pvp;
  if (/^1\.7(\.|$)/.test(v)) return ASSETS.ver17River;
  return ASSETS.heroLandscape;
}

export function getVersionBgKey(mcVersion: string): string {
  const v = mcVersion.trim();
  if (/^26(\.|$)/.test(v) || /^25w/.test(v)) return 'ver26';
  if (/^1\.21(\.|$)/.test(v) || /^24w(1[89]|[2-9]\d)/.test(v)) return 'ver121';
  if (/^1\.20(\.|$)/.test(v)) return 'ver120';
  if (/^1\.19(\.|$)/.test(v)) return 'ver119';
  if (/^1\.18(\.|$)/.test(v)) return 'ver118';
  if (/^1\.17(\.|$)/.test(v)) return 'ver117';
  if (/^1\.16(\.|$)/.test(v)) return 'ver116';
  if (/^1\.(13|14|15)(\.|$)/.test(v)) return 'survival';
  if (/^1\.12(\.|$)/.test(v)) return 'ver112';
  if (/^1\.8(\.|$)/.test(v)) return 'ver18';
  if (/^1\.7(\.|$)/.test(v)) return 'ver17';
  return 'hero';
}

export function getVersionEraTitle(mcVersion: string): string {
  const v = mcVersion.trim();
  if (/^26/.test(v)) return 'Tiny Takeover';
  if (/^1\.21/.test(v)) return 'Tricky Trials';
  if (/^1\.20/.test(v)) return 'Trails & Tales';
  if (/^1\.19/.test(v)) return 'The Wild Update · Ancient City';
  if (/^1\.18/.test(v)) return 'Caves & Cliffs II';
  if (/^1\.17/.test(v)) return 'Caves & Cliffs I';
  if (/^1\.16/.test(v)) return 'Nether Update';
  if (/^1\.14/.test(v)) return 'Village & Pillage';
  if (/^1\.12/.test(v)) return 'World of Color';
  if (/^1\.8/.test(v)) return 'The Bountiful Update';
  if (/^1\.7/.test(v)) return 'The Update that Changed the World';
  return 'Java Edition';
}

export const LOADER_LABELS: Record<ModLoader, string> = {
  fabric: 'Fabric',
  forge: 'Forge',
  neoforge: 'NeoForge',
  quilt: 'Quilt',
  vanilla: 'Vanilla',
};

export function getVersionMajorKey(mcVersion: string): string | null {
  const v = mcVersion.trim();
  const oneMatch = v.match(/^1\.(\d+)(?:\.\d+)?$/);
  if (oneMatch) return `1.${oneMatch[1]}`;
  const yearMatch = v.match(/^(\d{2,})\.\d+(?:\.\d+)?$/);
  if (yearMatch) return yearMatch[1];
  return null;
}

export function compareMcVersionDesc(a: string, b: string): number {
  const pa = a.trim().split('.').map((n) => Number(n));
  const pb = b.trim().split('.').map((n) => Number(n));
  if (pa.some(Number.isNaN) || pb.some(Number.isNaN)) return 0;
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const da = pa[i] ?? 0;
    const db = pb[i] ?? 0;
    if (da !== db) return db - da;
  }
  return 0;
}

export function filterLatestPerMajor(versions: string[]): string[] {
  const bestByMajor = new Map<string, string>();
  for (const ver of versions) {
    const key = getVersionMajorKey(ver);
    if (!key) continue;
    const prev = bestByMajor.get(key);
    if (!prev || compareMcVersionDesc(ver, prev) < 0) {
      bestByMajor.set(key, ver);
    }
  }
  const seenMajors = new Set<string>();
  const result: string[] = [];
  for (const ver of versions) {
    const key = getVersionMajorKey(ver);
    if (!key) {
      // Snapshots / non-standard entries are kept as-is when included
      result.push(ver);
      continue;
    }
    if (seenMajors.has(key)) continue;
    if (bestByMajor.get(key) === ver) {
      seenMajors.add(key);
      result.push(ver);
    }
  }
  return result;
}

export function filterInstancesLatestPerMajor(
  instances: MinecraftInstance[],
  activeInstanceId?: string
): MinecraftInstance[] {
  const bestVerByMajor = new Map<string, string>();
  for (const inst of instances) {
    const key = getVersionMajorKey(inst.mcVersion);
    if (!key) continue;
    const prev = bestVerByMajor.get(key);
    if (!prev || compareMcVersionDesc(inst.mcVersion, prev) < 0) {
      bestVerByMajor.set(key, inst.mcVersion);
    }
  }
  return instances.filter((inst) => {
    if (activeInstanceId && inst.id === activeInstanceId) return true;
    const key = getVersionMajorKey(inst.mcVersion);
    if (!key) return true;
    return bestVerByMajor.get(key) === inst.mcVersion;
  });
}

export function resolveAccountAvatar(account: Pick<PlayerAccount, 'avatarUrl' | 'skinUrl' | 'type'>): string {
  if (account.avatarUrl && account.avatarUrl.trim()) {
    return account.avatarUrl.trim();
  }
  if ((account.type === 'elyby' || account.type === 'microsoft') && account.skinUrl && account.skinUrl.trim()) {
    return account.skinUrl.trim();
  }
  return ASSETS.playerAvatar;
}

export function getAccountTypeLabel(type: PlayerAccount['type']): string {
  if (type === 'microsoft') return 'Microsoft';
  if (type === 'elyby') return 'Ely.by';
  return 'Crack';
}

export function findNewerPatchInSeries(
  currentVersion: string,
  allVersions: string[]
): string | null {
  const key = getVersionMajorKey(currentVersion);
  if (!key) return null;
  let best: string | null = null;
  for (const ver of allVersions) {
    if (getVersionMajorKey(ver) !== key) continue;
    if (compareMcVersionDesc(ver, currentVersion) < 0) {
      if (!best || compareMcVersionDesc(ver, best) < 0) {
        best = ver;
      }
    }
  }
  return best;
}

export const FALLBACK_MC_VERSIONS = [
  '26.4.1',
  '26.4',
  '26.3',
  '26.2',
  '26.1.2',
  '26.1.1',
  '26.1',
  '1.21.11',
  '1.21.10',
  '1.21.8',
  '1.21.6',
  '1.21.5',
  '1.21.4',
  '1.21.1',
  '1.21',
  '1.20.6',
  '1.20.4',
  '1.20.2',
  '1.20.1',
  '1.19.4',
  '1.19.2',
  '1.18.2',
  '1.17.1',
  '1.16.5',
  '1.15.2',
  '1.14.4',
  '1.13.2',
  '1.12.2',
  '1.11.2',
  '1.10.2',
  '1.9.4',
  '1.8.9',
  '1.7.10',
  '1.6.4',
  '1.5.2',
  '1.4.7',
  '1.3.2',
  '1.2.5',
  '1.1',
  '1.0',
];

export const FPS_OPTIMIZATION_MODS: Array<{
  slug: string;
  title: string;
  role: string;
  loaders?: ReadonlyArray<Exclude<ModLoader, 'vanilla'>>;
  minMinor?: number;
  maxMinor?: number;
}> = [
  { slug: 'fabric-api', title: 'Fabric API', role: 'Thư viện nền tảng bắt buộc cho hầu hết mod Fabric', loaders: ['fabric', 'quilt'] },
  { slug: 'cloth-config', title: 'Cloth Config API', role: 'Thư viện cấu hình bắt buộc cho nhiều mod tối ưu' },
  { slug: 'forge-config-api-port', title: 'Forge Config API Port', role: 'Thư viện cấu hình bắt buộc cho More Culling & RRLS', loaders: ['fabric', 'quilt'] },
  { slug: 'sodium', title: 'Sodium', role: 'Tăng FPS GPU vượt trội, thay thế engine render', loaders: ['fabric', 'quilt', 'neoforge'], minMinor: 16 },
  { slug: 'embeddium', title: 'Embeddium', role: 'Bản port Sodium siêu ổn định cho Forge/NeoForge (1.16–1.21)', loaders: ['forge', 'neoforge'], minMinor: 16, maxMinor: 21 },
  { slug: 'indium', title: 'Indium', role: 'Tương thích Fabric Rendering API với Sodium (MC < 1.21.2)', loaders: ['fabric', 'quilt'], minMinor: 16, maxMinor: 20 },
  { slug: 'lithium', title: 'Lithium', role: 'Tối ưu logic vật lý, AI và tick CPU', minMinor: 16 },
  { slug: 'ferrite-core', title: 'FerriteCore', role: 'Giảm 30–45% mức sử dụng RAM', minMinor: 16 },
  { slug: 'immediatelyfast', title: 'ImmediatelyFast', role: 'Tăng tốc render UI, entity và chữ', minMinor: 18 },
  { slug: 'entityculling', title: 'Entity Culling', role: 'Ẩn entity bị khuất sau tường', minMinor: 16 },
  { slug: 'dynamic-fps', title: 'Dynamic FPS', role: 'Giảm tải GPU/CPU khi thu nhỏ cửa sổ', minMinor: 16 },
  { slug: 'modernfix', title: 'ModernFix', role: 'Khởi động nhanh hơn và vá rò rỉ bộ nhớ (1.16–1.21)', minMinor: 16 },
  { slug: 'krypton', title: 'Krypton', role: 'Tối ưu gói tin mạng và giảm độ trễ server', loaders: ['fabric', 'quilt'], minMinor: 16 },
  { slug: 'moreculling', title: 'More Culling', role: 'Tối ưu render mặt khối bị che khuất', minMinor: 19 },
  { slug: 'ksyxis', title: 'Ksyxis', role: 'Tăng tốc nạp thế giới bằng cách bỏ tải chunk thừa', minMinor: 16 },
  { slug: 'badoptimizations', title: 'BadOptimizations', role: 'Cắt giảm tính toán thừa ánh sáng/màu trời', minMinor: 19 },
  { slug: 'memoryleakfix', title: 'Memory Leak Fix', role: 'Sửa rò rỉ bộ nhớ cho MC 1.16–1.20.4', minMinor: 16, maxMinor: 20 },
  { slug: 'lazydfu', title: 'LazyDFU', role: 'Tăng tốc khởi động MC 1.14–1.19.4', minMinor: 14, maxMinor: 19 },
  { slug: 'starlight', title: 'Starlight', role: 'Engine ánh sáng siêu nhanh cho MC 1.17–1.20.4', minMinor: 17, maxMinor: 20 },
  { slug: 'phosphor', title: 'Phosphor', role: 'Tối ưu ánh sáng cho MC 1.14–1.19.4', loaders: ['fabric', 'quilt'], minMinor: 14, maxMinor: 19 },
  { slug: 'scalablelux', title: 'ScalableLux', role: 'Tăng tốc ánh sáng đa luồng cho MC 1.21+', minMinor: 21 },
  { slug: 'clumps', title: 'Clumps', role: 'Gộp ngọc kinh nghiệm chống lag trên mọi phiên bản', minMinor: 14 },
  { slug: 'alternate-current', title: 'Alternate Current', role: 'Giảm mạnh lag Redstone cho mọi phiên bản', minMinor: 16 },
  { slug: 'debugify', title: 'Debugify', role: 'Sửa hàng loạt lỗi tối ưu & lag của Minecraft gốc', minMinor: 18 },
  { slug: 'dashloader', title: 'DashLoader', role: 'Cache tài nguyên giúp mở game nhanh gấp 3 lần', loaders: ['fabric', 'quilt'], minMinor: 18, maxMinor: 20 },
  { slug: 'fastboot', title: 'FastBoot', role: 'Tăng tốc quá trình khởi động game', minMinor: 16, maxMinor: 20 },
  { slug: 'modmenu', title: 'Mod Menu', role: 'Giao diện quản lý cấu hình mod ngay trong game', loaders: ['fabric', 'quilt'], minMinor: 14 },
  { slug: 'vmp-fabric', title: 'Very Many Players', role: 'Ổn định TPS khi đông người chơi', loaders: ['fabric', 'quilt'], minMinor: 18 },
  { slug: 'threadtweak', title: 'ThreadTweak', role: 'Tối ưu lịch luồng CPU, giảm giật khung hình', loaders: ['fabric', 'quilt'], minMinor: 19 },
  { slug: 'rrls', title: 'Remove Reloading Screen', role: 'Nạp tài nguyên nền, không đóng băng màn hình', minMinor: 18 },
  { slug: 'fastquit', title: 'FastQuit', role: 'Thoát thế giới ngay lập tức không chờ lưu lâu', loaders: ['fabric', 'quilt'], minMinor: 19 },
  { slug: 'language-reload', title: 'Language Reload', role: 'Chuyển ngôn ngữ tức thì và tiết kiệm bộ nhớ', loaders: ['fabric', 'quilt'], minMinor: 17 },
  { slug: 'c2me-fabric', title: 'C2ME (Concurrent Chunk Engine)', role: 'Tăng tốc sinh và tải chunk đa luồng (MC 1.18+, yêu cầu RAM >= 4GB)', loaders: ['fabric', 'quilt'], minMinor: 18 },
];

export const JVM_PRESETS: Record<
  JvmPreset,
  { label: string; description: string; args: string[] }
> = {
  low_ram_2gb: {
    label: 'Siêu nhẹ 2GB RAM',
    description: 'Tối ưu riêng cho máy RAM 2GB (-Xms512M -Xmx2048M): heap region 4M, gộp chuỗi tiết kiệm bộ nhớ, tắt AlwaysPreTouch.',
    args: [
      '-XX:+UseG1GC',
      '-XX:+UnlockExperimentalVMOptions',
      '-XX:+DisableExplicitGC',
      '-XX:MaxGCPauseMillis=100',
      '-XX:G1HeapRegionSize=4M',
      '-XX:G1ReservePercent=15',
      '-XX:InitiatingHeapOccupancyPercent=20',
      '-XX:+UseStringDeduplication',
      '-XX:+UseCompressedOops',
      '-XX:+PerfDisableSharedMem',
      '-Ddfu.lazy=true',
      '-Dio.netty.allocator.maxOrder=9',
    ],
  },
  opsidian_ultra: {
    label: 'Opsidian Ultra FPS',
    description: 'Bộ cờ JVM chuyên sâu kết hợp G1GC độ trễ thấp và nạp sẵn bộ nhớ cho khung hình ổn định.',
    args: [
      '-XX:+UseG1GC',
      '-XX:+ParallelRefProcEnabled',
      '-XX:MaxGCPauseMillis=35',
      '-XX:+UnlockExperimentalVMOptions',
      '-XX:+DisableExplicitGC',
      '-XX:+AlwaysPreTouch',
      '-XX:G1NewSizePercent=30',
      '-XX:G1MaxNewSizePercent=40',
      '-XX:G1HeapRegionSize=8M',
      '-XX:G1ReservePercent=20',
      '-XX:G1HeapWastePercent=5',
      '-XX:G1MixedGCCountTarget=4',
      '-XX:InitiatingHeapOccupancyPercent=15',
      '-XX:G1MixedGCLiveThresholdPercent=90',
      '-XX:G1RSetUpdatingPauseTimePercent=5',
      '-XX:SurvivorRatio=32',
      '-XX:+PerfDisableSharedMem',
      '-XX:MaxTenuringThreshold=1',
      '-XX:+OptimizeStringConcat',
      '-XX:+UseCompressedOops',
      '-XX:+UseFastUnorderedTimeStamps',
      '-Dfml.ignoreInvalidMinecraftCertificates=true',
    ],
  },
  aikar: {
    label: "Aikar's Flags",
    description: 'Tiêu chuẩn tối ưu giảm giật lag cho các gói mod lớn và máy chủ dài hạn.',
    args: [
      '-XX:+UseG1GC',
      '-XX:+ParallelRefProcEnabled',
      '-XX:MaxGCPauseMillis=200',
      '-XX:+UnlockExperimentalVMOptions',
      '-XX:+DisableExplicitGC',
      '-XX:+AlwaysPreTouch',
      '-XX:G1NewSizePercent=30',
      '-XX:G1MaxNewSizePercent=40',
      '-XX:G1HeapRegionSize=8M',
      '-XX:G1ReservePercent=20',
      '-XX:G1HeapWastePercent=5',
      '-XX:G1MixedGCCountTarget=4',
      '-XX:InitiatingHeapOccupancyPercent=15',
      '-XX:G1MixedGCLiveThresholdPercent=90',
      '-XX:G1RSetUpdatingPauseTimePercent=5',
      '-XX:SurvivorRatio=32',
      '-XX:+PerfDisableSharedMem',
      '-XX:MaxTenuringThreshold=1',
    ],
  },
  zgc: {
    label: 'ZGC (Độ trễ siêu thấp)',
    description: 'Yêu cầu Java 21 và RAM >= 6GB để loại bỏ khựng khung hình (micro-stutter).',
    args: [
      '-XX:+UseZGC',
      '-XX:+ZGenerational',
      '-XX:+UnlockExperimentalVMOptions',
      '-XX:+AlwaysPreTouch',
      '-XX:+DisableExplicitGC',
    ],
  },
  shenandoah: {
    label: 'Shenandoah GC',
    description: 'Phù hợp cho OpenJDK/Temurin khi chơi modpack nhiều chunk.',
    args: [
      '-XX:+UseShenandoahGC',
      '-XX:ShenandoahGCMode=iu',
      '-XX:+UnlockExperimentalVMOptions',
      '-XX:+DisableExplicitGC',
    ],
  },
  balanced: {
    label: 'Cân bằng (G1GC)',
    description: 'Nhẹ nhàng, tương thích rộng cho mọi máy tính RAM 3GB–6GB.',
    args: [
      '-XX:+UseG1GC',
      '-XX:+ParallelRefProcEnabled',
      '-XX:MaxGCPauseMillis=50',
      '-XX:+UnlockExperimentalVMOptions',
      '-XX:+DisableExplicitGC',
    ],
  },
  custom: {
    label: 'Tùy chỉnh',
    description: 'Tự nhập toàn bộ tham số JVM theo nhu cầu riêng.',
    args: ['-XX:+UseG1GC'],
  },
};

export const FPS_PROFILES: Record<
  FpsConfig['profile'],
  { label: string; description: string; values: Partial<FpsConfig> }
> = {
  potato_max: {
    label: 'Cực Đại FPS (Potato PC)',
    description: 'Bật toàn bộ cắt giảm đồ họa, tắt hoạt ảnh/sương mù/thời tiết và ưu tiên CPU cao nhất.',
    values: {
      renderDistance: 4,
      simulationDistance: 5,
      entityDistanceScaling: 0.5,
      blockEntityDistance: 0.35,
      maxFps: 260,
      vsync: false,
      graphicsMode: 'fast',
      clouds: 'off',
      particles: 'minimal',
      smoothLighting: false,
      entityShadows: false,
      biomeBlendRadius: 0,
      mipmapLevels: 0,
      chunkUpdateMode: 'threaded',
      weatherEffects: false,
      vignette: false,
      smartAnimations: true,
      terrainAnimated: false,
      waterAnimated: false,
      fireAnimated: false,
      fogDisabled: true,
      fastBoot: true,
      autoMemoryClean: true,
      cpuPriority: 'high',
      reduceInputLag: true,
      disableAdvancementsToast: true,
      lowLatencyAudio: true,
      useStringDeduplication: true,
      useAlwaysPreTouch: true,
      useTieredCompilation: true,
      enableJemallocHint: true,
      disableTelemetry: true,
      useCompressedClassPointers: true,
      useExplicitGcDisabled: true,
      useExperimentalVm: true,
      optimizeChunkThreads: true,
      enableAsyncLightEngine: true,
      reduceLeafRendering: true,
      disableEntityOutline: true,
      throttleOffscreenHud: true,
      lazyDfuInit: true,
      compactNetworkPackets: true,
      useParallelGcFallback: true,
      preloadShaderCache: true,
    },
  },
  ultra: {
    label: 'Siêu FPS (Máy yếu)',
    description: 'Ưu tiên tốc độ khung hình tối đa, tắt mây, bóng thực thể và giảm hạt.',
    values: {
      renderDistance: 6,
      simulationDistance: 5,
      entityDistanceScaling: 0.5,
      blockEntityDistance: 0.5,
      maxFps: 260,
      vsync: false,
      graphicsMode: 'fast',
      clouds: 'off',
      particles: 'minimal',
      smoothLighting: false,
      entityShadows: false,
      biomeBlendRadius: 0,
      mipmapLevels: 0,
      chunkUpdateMode: 'threaded',
      weatherEffects: false,
      vignette: false,
      smartAnimations: true,
      fogDisabled: true,
      fastBoot: true,
      autoMemoryClean: true,
      cpuPriority: 'high',
      reduceInputLag: true,
      enableAsyncLightEngine: true,
      reduceLeafRendering: true,
      disableEntityOutline: true,
      throttleOffscreenHud: true,
      lazyDfuInit: true,
      compactNetworkPackets: true,
      preloadShaderCache: true,
    },
  },
  competitive: {
    label: 'PvP Competitive',
    description: 'Cân bằng tầm nhìn rõ nét và độ trễ thấp, tắt VSync, FOV 95.',
    values: {
      renderDistance: 10,
      simulationDistance: 6,
      entityDistanceScaling: 0.75,
      blockEntityDistance: 0.75,
      maxFps: 260,
      vsync: false,
      graphicsMode: 'fast',
      clouds: 'off',
      particles: 'decreased',
      smoothLighting: true,
      entityShadows: false,
      biomeBlendRadius: 1,
      mipmapLevels: 2,
      fov: 95,
      chunkUpdateMode: 'async',
      weatherEffects: false,
      vignette: false,
      smartAnimations: true,
      terrainAnimated: true,
      waterAnimated: true,
      fireAnimated: true,
      fogDisabled: false,
      cpuPriority: 'high',
      reduceInputLag: true,
      lowLatencyAudio: true,
    },
  },
  balanced: {
    label: 'Cân bằng đẹp mắt',
    description: 'Giữ ánh sáng mượt và màu sinh thái tự nhiên mà vẫn nhẹ máy.',
    values: {
      renderDistance: 12,
      simulationDistance: 8,
      entityDistanceScaling: 1.0,
      blockEntityDistance: 1.0,
      maxFps: 180,
      vsync: false,
      graphicsMode: 'fancy',
      clouds: 'fast',
      particles: 'decreased',
      smoothLighting: true,
      entityShadows: true,
      biomeBlendRadius: 2,
      mipmapLevels: 3,
      fov: 85,
      chunkUpdateMode: 'semi',
      weatherEffects: true,
      vignette: true,
      smartAnimations: true,
      terrainAnimated: true,
      waterAnimated: true,
      fireAnimated: true,
      fogDisabled: false,
      cpuPriority: 'normal',
      reduceInputLag: false,
    },
  },
  shader: {
    label: 'Sẵn sàng Shader',
    description: 'Tối ưu nền cho Iris/Sodium kết hợp shader mượt mà.',
    values: {
      renderDistance: 14,
      simulationDistance: 8,
      entityDistanceScaling: 1.0,
      blockEntityDistance: 1.0,
      maxFps: 144,
      vsync: false,
      graphicsMode: 'fancy',
      clouds: 'off',
      particles: 'all',
      smoothLighting: true,
      entityShadows: false,
      biomeBlendRadius: 3,
      mipmapLevels: 4,
      fov: 80,
      chunkUpdateMode: 'async',
      weatherEffects: true,
      vignette: true,
      smartAnimations: true,
      terrainAnimated: true,
      waterAnimated: true,
      fireAnimated: true,
      fogDisabled: false,
      cpuPriority: 'high',
      reduceInputLag: false,
    },
  },
};

export const DEFAULT_FPS_CONFIG: FpsConfig = {
  profile: 'ultra',
  renderDistance: 8,
  simulationDistance: 6,
  entityDistanceScaling: 0.75,
  maxFps: 260,
  vsync: false,
  graphicsMode: 'fast',
  clouds: 'off',
  particles: 'minimal',
  smoothLighting: false,
  entityShadows: false,
  biomeBlendRadius: 0,
  mipmapLevels: 0,
  fov: 90,
  autoApplyFastJvm: true,
  useStringDeduplication: true,
  useAlwaysPreTouch: true,
  useNuma: false,
  useTieredCompilation: true,
  useFastMath: true,
  enableJemallocHint: true,
  disableTelemetry: true,
  useElyAuthlib: false,
  chunkUpdateMode: 'threaded',
  blockEntityDistance: 0.5,
  weatherEffects: false,
  vignette: false,
  smartAnimations: true,
  terrainAnimated: false,
  waterAnimated: true,
  fireAnimated: true,
  fogDisabled: true,
  fastBoot: true,
  autoMemoryClean: true,
  cpuPriority: 'high',
  reduceInputLag: true,
  disableAdvancementsToast: true,
  lowLatencyAudio: true,
  useCompressedClassPointers: true,
  useExplicitGcDisabled: true,
  useLargePages: false,
  useExperimentalVm: true,
  optimizeChunkThreads: true,
  enableAsyncLightEngine: true,
  reduceLeafRendering: true,
  disableEntityOutline: true,
  throttleOffscreenHud: true,
  lazyDfuInit: true,
  compactNetworkPackets: true,
  useParallelGcFallback: false,
  preloadShaderCache: true,
};

export const OPSIDIAN_DATA_DIR = '.opsidian-client';
export const OPSIDIAN_DATA_PATH_LABEL = '%appdata%\\.opsidian-client';

export const DEFAULT_JAVA_SETTINGS: JavaSettings = {
  username: 'OpsidianUser',
  javaPath: 'java',
  javaTarget: '25',
  ramMb: 4096,
  minRamMb: 2048,
  resolutionWidth: 1280,
  resolutionHeight: 720,
  fullscreen: false,
  jvmPreset: 'opsidian_ultra',
  customJvmArgs: '',
  gameDir: OPSIDIAN_DATA_DIR,
  swordCursorEnabled: true,
  swordSoundEnabled: true,
  swordSkin: 'opsidian',
  mcUiTheme: 'obsidian_emerald',
  autoCleanMods: true,
  inGameNotifications: true,
};

export const MC_UI_THEMES: Record<
  McUiTheme,
  {
    label: string;
    description: string;
    accent: string;
    accentSecondary: string;
    panelBg: string;
    border: string;
    buttonBg: string;
  }
> = {
  obsidian_emerald: {
    label: 'Obsidian Emerald',
    description: 'Màu đen hắc diện thạch kết hợp lục bảo đặc trưng của Opsidian Client.',
    accent: '#10b981',
    accentSecondary: '#8b5cf6',
    panelBg: 'rgba(11, 15, 20, 0.86)',
    border: 'rgba(16, 185, 129, 0.35)',
    buttonBg: 'rgba(16, 185, 129, 0.16)',
  },
  midnight_violet: {
    label: 'Midnight Violet',
    description: 'Sắc tím Ender hiện đại, nổi bật trên màn hình tối và shader đêm.',
    accent: '#a855f7',
    accentSecondary: '#38bdf8',
    panelBg: 'rgba(14, 10, 24, 0.88)',
    border: 'rgba(168, 85, 247, 0.38)',
    buttonBg: 'rgba(168, 85, 247, 0.18)',
  },
  crimson_nether: {
    label: 'Crimson Nether',
    description: 'Phong cách Nether đỏ rực kiểu PvP cường độ cao.',
    accent: '#f43f5e',
    accentSecondary: '#fb923c',
    panelBg: 'rgba(20, 10, 14, 0.88)',
    border: 'rgba(244, 63, 94, 0.38)',
    buttonBg: 'rgba(244, 63, 94, 0.18)',
  },
  frost_diamond: {
    label: 'Frost Diamond',
    description: 'Xanh băng kim cương sắc nét, độ tương phản cao dễ đọc.',
    accent: '#22d3ee',
    accentSecondary: '#60a5fa',
    panelBg: 'rgba(8, 16, 24, 0.88)',
    border: 'rgba(34, 211, 238, 0.36)',
    buttonBg: 'rgba(34, 211, 238, 0.16)',
  },
};

export const OPSIDIAN_CLIENT_TAGLINE =
  'Trình khởi chạy Minecraft Java thế hệ mới — tích hợp 54 module PvP/HUD chuyên sâu, giao diện Vanilla tùy biến, tối ưu FPS tối đa, hỗ trợ tài khoản Crack & Ely.by cùng kho Modrinth & CurseForge.';

export const DEFAULT_MODULES: ClientModule[] = [
  { id: 'fps', name: 'FPS Display', category: 'hud', description: 'Hiển thị số khung hình mỗi giây trực tiếp trên màn hình.', enabled: true, scale: 1, accentColor: '#10b981', position: 'top-left' },
  { id: 'cps', name: 'CPS Counter', category: 'pvp', description: 'Đo tốc độ nhấn chuột trái / phải khi giao tranh PvP.', enabled: true, scale: 1, accentColor: '#10b981', position: 'top-left' },
  { id: 'keystrokes', name: 'Keystrokes', category: 'pvp', description: 'Hiển thị phím W/A/S/D, Space và LMB/RMB theo thời gian thực.', enabled: true, scale: 1, accentColor: '#10b981', position: 'top-left' },
  { id: 'ping', name: 'Ping Display', category: 'hud', description: 'Theo dõi độ trễ kết nối tới máy chủ đang chơi.', enabled: true, scale: 1, accentColor: '#22d3ee', position: 'top-right' },
  { id: 'coords', name: 'Coordinates', category: 'hud', description: 'Hiển thị tọa độ X / Y / Z, hướng nhìn và Biome gọn gàng.', enabled: true, scale: 1, accentColor: '#10b981', position: 'top-left' },
  { id: 'armor', name: 'Armor Status', category: 'pvp', description: 'Xem nhanh độ bền mũ, giáp, quần, giày mà không cần mở túi.', enabled: true, scale: 1, accentColor: '#a855f7', position: 'bottom-right' },
  { id: 'potions', name: 'Potion Effects', category: 'hud', description: 'Hiển thị hiệu ứng thuốc và thời gian còn lại không bị che màn hình.', enabled: true, scale: 1, accentColor: '#a855f7', position: 'bottom-left' },
  { id: 'togglesprint', name: 'ToggleSprint / Sneak', category: 'pvp', description: 'Bật/tắt chạy nhanh và cúi tự động chỉ bằng một phím.', enabled: true, scale: 1, accentColor: '#10b981', position: 'bottom-left', keybind: 'Ctrl' },
  { id: 'crosshair', name: 'Custom Crosshair', category: 'visual', description: 'Tùy chỉnh hình dáng, độ dày và màu sắc tâm ngắm.', enabled: true, scale: 1, accentColor: '#10b981', position: 'center' },
  { id: 'direction', name: 'Direction HUD', category: 'hud', description: 'Thanh la bàn gọn nhẹ hiển thị hướng N / S / E / W.', enabled: false, scale: 1, accentColor: '#38bdf8', position: 'top-right' },
  { id: 'combo', name: 'Combo Counter', category: 'pvp', description: 'Đếm chuỗi đòn đánh liên tiếp trúng đối thủ.', enabled: true, scale: 1, accentColor: '#f43f5e', position: 'top-right' },
  { id: 'reach', name: 'Reach Display', category: 'pvp', description: 'Hiển thị khoảng cách block của cú đánh gần nhất.', enabled: false, scale: 1, accentColor: '#fb923c', position: 'top-right' },
  { id: 'clock', name: 'Clock & Day', category: 'hud', description: 'Xem giờ thực tế và số ngày sinh tồn trong thế giới.', enabled: false, scale: 1, accentColor: '#94a3b8', position: 'top-right' },
  { id: 'memory', name: 'Memory Usage', category: 'performance', description: 'Hiển thị lượng RAM JVM đang sử dụng.', enabled: false, scale: 1, accentColor: '#a855f7', position: 'top-right' },
  { id: 'items', name: 'Item Counter', category: 'pvp', description: 'Đếm nhanh số lượng ngọc Ender, táo vàng và bình máu.', enabled: true, scale: 1, accentColor: '#facc15', position: 'bottom-right' },
  { id: 'scoreboard', name: 'Clean Scoreboard', category: 'hud', description: 'Ẩn số đỏ rối mắt và làm mờ nền bảng điểm máy chủ.', enabled: true, scale: 1, accentColor: '#10b981', position: 'top-right' },
  { id: 'freelook', name: 'Freelook (360°)', category: 'utility', description: 'Xoay góc nhìn 360° quanh nhân vật mà không đổi hướng chạy.', enabled: true, scale: 1, accentColor: '#10b981', position: 'center', keybind: 'Left Alt' },
  { id: 'zoom', name: 'Smooth Zoom', category: 'utility', description: 'Phóng to mượt mà kết hợp cuộn chuột để chỉnh độ zoom.', enabled: true, scale: 1, accentColor: '#22d3ee', position: 'center', keybind: 'C' },
  { id: 'fullbright', name: 'Fullbright', category: 'visual', description: 'Tăng độ sáng tối đa trong hang động và Nether.', enabled: true, scale: 1, accentColor: '#fde047', position: 'center', keybind: 'G' },
  { id: 'lowfire', name: 'Low Fire Overlay', category: 'pvp', description: 'Hạ thấp lửa cháy màn hình khi PvP để giữ tầm nhìn rõ.', enabled: true, scale: 1, accentColor: '#fb923c', position: 'center' },
  { id: 'oldanim', name: '1.7 Old Animations', category: 'pvp', description: 'Khôi phục hoạt ảnh đỡ kiếm, ăn và đập block kiểu 1.7.', enabled: true, scale: 1, accentColor: '#a855f7', position: 'center' },
  { id: 'hitcolor', name: 'Custom Hit Color', category: 'visual', description: 'Đổi màu chớp sáng khi đánh trúng người chơi/quái.', enabled: false, scale: 1, accentColor: '#f43f5e', position: 'center' },
  { id: 'motionblur', name: 'Motion Blur', category: 'visual', description: 'Làm mượt chuyển động góc quay camera khi di chuyển nhanh.', enabled: false, scale: 1, accentColor: '#38bdf8', position: 'center' },
  { id: 'timechanger', name: 'Time Changer', category: 'visual', description: 'Khóa thời gian hiển thị Ban ngày / Hoàng hôn / Nửa đêm.', enabled: false, scale: 1, accentColor: '#facc15', position: 'center' },
  { id: 'weather', name: 'Clear Weather', category: 'performance', description: 'Ẩn hiệu ứng mưa tuyết giúp nhìn rõ và tăng FPS.', enabled: true, scale: 1, accentColor: '#22d3ee', position: 'center' },
  { id: 'entityopt', name: 'Smart Entity Culling', category: 'performance', description: 'Tự bỏ vẽ entity/khối bị tường che khuất để kéo FPS.', enabled: true, scale: 1, accentColor: '#10b981', position: 'center' },
  { id: 'attack_indicator', name: 'Attack Cooldown Bar', category: 'pvp', description: 'Thanh nạp đòn đánh PvP 1.9+ ngay dưới tâm ngắm giúp canh crit chuẩn.', enabled: true, scale: 1, accentColor: '#10b981', position: 'center' },
  { id: 'no_hurtcam', name: 'No HurtCam', category: 'pvp', description: 'Giảm rung màn hình khi nhận sát thương để giữ tâm ngắm ổn định.', enabled: true, scale: 1, accentColor: '#f43f5e', position: 'center' },
  { id: 'cps_graph', name: 'CPS Graph', category: 'pvp', description: 'Biểu đồ nhịp click chuột trái / phải trực quan theo thời gian thực.', enabled: false, scale: 1, accentColor: '#22d3ee', position: 'top-left' },
  { id: 'hit_counter', name: 'Hit Counter', category: 'pvp', description: 'Thống kê tổng số đòn đánh trúng đối thủ trong phiên chơi hiện tại.', enabled: false, scale: 1, accentColor: '#fb923c', position: 'top-right' },
  { id: 'sprint_indicator', name: 'Sprint Velocity', category: 'pvp', description: 'Hiển thị tốc độ di chuyển (m/s) và trạng thái W-Tap khi giao tranh.', enabled: false, scale: 1, accentColor: '#10b981', position: 'bottom-left' },
  { id: 'biome_display', name: 'Biome Display', category: 'hud', description: 'Hiển thị tên quần xã sinh vật (Biome) hiện tại ngay trên HUD.', enabled: true, scale: 1, accentColor: '#10b981', position: 'top-left' },
  { id: 'server_address', name: 'Server IP Display', category: 'hud', description: 'Ghi tên miền máy chủ đang kết nối ở góc màn hình khi quay video.', enabled: false, scale: 1, accentColor: '#38bdf8', position: 'top-right' },
  { id: 'pack_display', name: 'Resource Pack Display', category: 'hud', description: 'Hiển thị tên gói texture pack đang kích hoạt trong game.', enabled: false, scale: 1, accentColor: '#a855f7', position: 'bottom-left' },
  { id: 'playtime', name: 'Session Playtime', category: 'utility', description: 'Đồng hồ đếm thời gian đã chơi liên tục trong phiên hiện tại.', enabled: false, scale: 1, accentColor: '#94a3b8', position: 'top-right' },
  { id: 'waypoint', name: 'Waypoints & Death Mark', category: 'utility', description: 'Lưu tọa độ nhà, hầm mỏ và tự đánh dấu vị trí tử vong.', enabled: true, scale: 1, accentColor: '#22d3ee', position: 'center', keybind: 'B' },
  { id: 'auto_gg', name: 'Auto GG', category: 'utility', description: 'Tự động gửi lời chúc GG sau mỗi ván minigame kết thúc.', enabled: false, scale: 1, accentColor: '#facc15', position: 'center' },
  { id: 'block_outline', name: 'Custom Block Outline', category: 'visual', description: 'Đổi màu viền và hiệu ứng phát sáng của khối đang nhắm tới.', enabled: true, scale: 1, accentColor: '#a855f7', position: 'center' },
  { id: 'damage_tint', name: 'Low Health Vignette', category: 'visual', description: 'Cảnh báo viền màn hình đỏ nhẹ khi máu giảm dưới 4 tim.', enabled: true, scale: 1, accentColor: '#f43f5e', position: 'center' },
  { id: 'shiny_pots', name: 'Enchanted Potion Glint', category: 'visual', description: 'Khôi phục ánh lấp lánh đẹp mắt cho bình thuốc và táo vàng.', enabled: false, scale: 1, accentColor: '#a855f7', position: 'center' },
  { id: 'item_physics', name: 'Item Physics 3D', category: 'visual', description: 'Vật phẩm rơi xuống đất nằm nghiêng chân thực thay vì xoay lơ lửng.', enabled: true, scale: 1, accentColor: '#38bdf8', position: 'center' },
  { id: 'particle_limiter', name: 'Particle Limiter', category: 'performance', description: 'Giới hạn số hạt nổ, khói và ma thuật tối đa để tránh tụt FPS đột ngột.', enabled: true, scale: 1, accentColor: '#10b981', position: 'center' },
  { id: 'totem_counter', name: 'Totem Counter', category: 'pvp', description: 'Đếm nhanh số Totem of Undying còn lại trong túi và tay phụ khi Crystal PvP.', enabled: true, scale: 1, accentColor: '#facc15', position: 'bottom-right' },
  { id: 'arrow_counter', name: 'Arrow Counter', category: 'pvp', description: 'Hiển thị tổng số mũi tên hiện có ngay cạnh tâm ngắm hoặc hotbar.', enabled: false, scale: 1, accentColor: '#94a3b8', position: 'bottom-right' },
  { id: 'entity_health', name: 'Target Health Bar', category: 'pvp', description: 'Hiện thanh máu gọn nhẹ của người chơi hoặc boss đang nhắm tới.', enabled: true, scale: 1, accentColor: '#f43f5e', position: 'top-right' },
  { id: 'armor_enchant', name: 'Enchantment Shimmer', category: 'visual', description: 'Làm nổi bật hoặc tắt ánh phù phép trên giáp để tăng độ rõ khi PvP.', enabled: false, scale: 1, accentColor: '#a855f7', position: 'center' },
  { id: 'potion_timer_bar', name: 'Potion Progress Bar', category: 'hud', description: 'Hiển thị thanh thời gian cạn dần dưới từng biểu tượng thuốc.', enabled: true, scale: 1, accentColor: '#a855f7', position: 'bottom-left' },
  { id: 'block_info', name: 'Look-At Block Info', category: 'hud', description: 'Hiện tên khối, công cụ đào tối ưu và độ cứng khi nhìn vào block.', enabled: false, scale: 1, accentColor: '#10b981', position: 'top-right' },
  { id: 'chat_timestamps', name: 'Chat Timestamps', category: 'hud', description: 'Tự thêm giờ gửi [HH:mm] phía trước mỗi tin nhắn trong khung chat.', enabled: true, scale: 1, accentColor: '#38bdf8', position: 'bottom-left' },
  { id: 'compact_chat', name: 'Compact Chat', category: 'utility', description: 'Gộp các dòng tin nhắn trùng lặp thành (x2), (x3) giúp khung chat gọn hơn.', enabled: true, scale: 1, accentColor: '#10b981', position: 'bottom-left' },
  { id: 'fov_changer', name: 'Static FOV Lock', category: 'visual', description: 'Giữ nguyên góc nhìn FOV ổn định khi uống Speed hoặc kéo cung.', enabled: false, scale: 1, accentColor: '#22d3ee', position: 'center' },
  { id: 'chunk_border_toggle', name: 'Quick Chunk Borders', category: 'utility', description: 'Bật/tắt đường biên chunk nhanh chỉ bằng một phím tắt.', enabled: false, scale: 1, accentColor: '#facc15', position: 'center', keybind: 'F9' },
  { id: 'memory_cleaner', name: 'Auto RAM Cleaner', category: 'performance', description: 'Tự động thu dọn bộ nhớ rác khi RAM vượt ngưỡng để tránh giật đứng hình.', enabled: true, scale: 1, accentColor: '#10b981', position: 'top-right' },
  { id: 'screenshot_share', name: 'Quick Screenshot', category: 'utility', description: 'Chụp màn hình không nén và tự sao chép ảnh vào clipboard ngay lập tức.', enabled: true, scale: 1, accentColor: '#a855f7', position: 'center', keybind: 'F2' },
  { id: 'hitboxes', name: 'Smart Hitboxes', category: 'pvp', description: 'Hiển thị hộp va chạm tinh gọn có màu nổi bật khi giao tranh PvP.', enabled: false, scale: 1, accentColor: '#f43f5e', position: 'center', keybind: 'F3+B' },
  { id: 'crystal_optimizer', name: 'Crystal Optimizer', category: 'pvp', description: 'Giảm độ trễ xử lý đặt/phá End Crystal khi kết nối ping cao.', enabled: false, scale: 1, accentColor: '#a855f7', position: 'center' },
  { id: 'shield_status', name: 'Shield Status HUD', category: 'pvp', description: 'Hiển thị trạng thái sẵn sàng hoặc thời gian hồi khiên (cooldown).', enabled: true, scale: 1, accentColor: '#38bdf8', position: 'bottom-left' },
  { id: 'pearl_cooldown', name: 'Ender Pearl Timer', category: 'pvp', description: 'Đếm ngược chính xác thời gian ném ngọc Ender tiếp theo ngay trên HUD.', enabled: true, scale: 1, accentColor: '#10b981', position: 'bottom-right' },
  { id: 'bow_charge', name: 'Bow Charge Ring', category: 'pvp', description: 'Vòng cung nạp lực kéo cung/nỏ quanh tâm ngắm giúp bắn chuẩn.', enabled: false, scale: 1, accentColor: '#facc15', position: 'center' },
  { id: 'nametag_bg', name: 'Clean Nametags', category: 'visual', description: 'Làm mờ nền tên người chơi và tăng độ tương phản dễ nhìn từ xa.', enabled: true, scale: 1, accentColor: '#10b981', position: 'center' },
  { id: 'minimap_hud', name: 'Compact Minimap', category: 'hud', description: 'Bản đồ nhỏ gọn góc màn hình hỗ trợ định hướng nhanh trong sinh tồn.', enabled: false, scale: 1, accentColor: '#10b981', position: 'top-right' },
  { id: 'key_display_cps', name: 'Space & Sprint Keys', category: 'hud', description: 'Hiển thị thêm trạng thái phím Space và Shift/Ctrl cạnh Keystrokes.', enabled: false, scale: 1, accentColor: '#22d3ee', position: 'top-left' },
  { id: 'fps_boost_chunks', name: 'Lazy Chunk Builder', category: 'performance', description: 'Ưu tiên xây dựng chunk gần trước giúp loại bỏ giật khi chạy nhanh.', enabled: true, scale: 1, accentColor: '#10b981', position: 'top-right' },
  { id: 'entity_interpolation', name: 'Smooth Entity Motion', category: 'performance', description: 'Nội suy mượt chuyển động quái/người chơi ở server TPS thấp.', enabled: true, scale: 1, accentColor: '#22d3ee', position: 'center' },
  { id: 'ram_graph', name: 'Live RAM Sparkline', category: 'performance', description: 'Biểu đồ nhỏ theo dõi mức tiêu thụ và thu dọn rác RAM thời gian thực.', enabled: false, scale: 1, accentColor: '#a855f7', position: 'top-right' },
  { id: 'gpu_profiler', name: 'Frame Time Graph', category: 'performance', description: 'Theo dõi độ ổn định thời gian khung hình (ms) để phát hiện drop FPS.', enabled: false, scale: 1, accentColor: '#10b981', position: 'top-right' },
  { id: 'borderless_fullscreen', name: 'Borderless Window', category: 'utility', description: 'Chế độ toàn màn hình không viền giúp Alt+Tab tức thì không đen màn.', enabled: true, scale: 1, accentColor: '#38bdf8', position: 'center', keybind: 'F11' },
  { id: 'auto_reconnect', name: 'Auto Reconnect', category: 'utility', description: 'Tự động kết nối lại máy chủ sau 5 giây nếu rớt mạng đột ngột.', enabled: true, scale: 1, accentColor: '#10b981', position: 'bottom-left' },
  { id: 'fast_place', name: 'Smart Block Preview', category: 'utility', description: 'Xem trước hướng đặt cầu thang, piston và khối redstone chính xác hơn.', enabled: false, scale: 1, accentColor: '#fb923c', position: 'center' },
  { id: 'chat_filter', name: 'Spam Filter', category: 'utility', description: 'Tự động ẩn tin nhắn quảng cáo lặp lại và làm dịu màu thông báo.', enabled: true, scale: 1, accentColor: '#10b981', position: 'bottom-left' },
];

export const MODULE_PRESETS: Array<{
  id: string;
  label: string;
  description: string;
  enabledIds: string[];
}> = [
  {
    id: 'pvp_pro',
    label: 'PvP Pro',
    description: 'Đầy đủ Keystrokes, CPS, Combo, Armor, Attack Bar, No HurtCam & Low Fire.',
    enabledIds: ['fps', 'cps', 'keystrokes', 'ping', 'armor', 'togglesprint', 'crosshair', 'combo', 'items', 'scoreboard', 'lowfire', 'oldanim', 'attack_indicator', 'no_hurtcam', 'fullbright', 'zoom', 'freelook', 'entityopt', 'particle_limiter'],
  },
  {
    id: 'bedwars',
    label: 'BedWars / SkyWars',
    description: 'Tập trung tầm nhìn rõ, phóng to, đếm tài nguyên và FPS ổn định.',
    enabledIds: ['fps', 'cps', 'keystrokes', 'ping', 'armor', 'togglesprint', 'crosshair', 'scoreboard', 'lowfire', 'no_hurtcam', 'zoom', 'fullbright', 'weather', 'entityopt', 'particle_limiter', 'auto_gg'],
  },
  {
    id: 'survival',
    label: 'Survival Clean',
    description: 'Gọn nhẹ cho sinh tồn: Tọa độ, Biome, Waypoints, thuốc, đồng hồ & tối ưu FPS.',
    enabledIds: ['fps', 'coords', 'biome_display', 'direction', 'potions', 'clock', 'memory', 'waypoint', 'item_physics', 'zoom', 'fullbright', 'entityopt'],
  },
  {
    id: 'ultra_fps_pack',
    label: 'Siêu Tối Ưu FPS',
    description: 'Bật toàn bộ module hiệu năng, tắt hiệu ứng thừa và theo dõi khung hình.',
    enabledIds: ['fps', 'ping', 'crosshair', 'entityopt', 'particle_limiter', 'weather', 'fps_boost_chunks', 'entity_interpolation', 'memory_cleaner', 'ram_graph', 'gpu_profiler', 'lowfire', 'no_hurtcam'],
  },
  {
    id: 'minimal',
    label: 'Siêu tối giản',
    description: 'Chỉ giữ lại FPS, Ping, Tâm ngắm và tối ưu hạt.',
    enabledIds: ['fps', 'ping', 'crosshair', 'entityopt', 'particle_limiter'],
  },
];

export const SWORD_SKINS: Record<
  SwordSkin,
  { label: string; tip: string; mid: string; base: string; guard: string; pommel: string }
> = {
  opsidian: {
    label: 'Opsidian Emerald',
    tip: '#a7f3d0',
    mid: '#10b981',
    base: '#7c3aed',
    guard: '#a78bfa',
    pommel: '#10b981',
  },
  netherite: {
    label: 'Netherite Crimson',
    tip: '#fed7aa',
    mid: '#f43f5e',
    base: '#3f1d2e',
    guard: '#fb7185',
    pommel: '#f97316',
  },
  diamond: {
    label: 'Diamond Frost',
    tip: '#e0f2fe',
    mid: '#22d3ee',
    base: '#0284c7',
    guard: '#38bdf8',
    pommel: '#67e8f9',
  },
  amethyst: {
    label: 'Amethyst Royal',
    tip: '#fef08a',
    mid: '#a855f7',
    base: '#581c87',
    guard: '#fbbf24',
    pommel: '#c084fc',
  },
};

export const DEFAULT_SERVERS: SavedServer[] = [
  { id: 'srv-hypixel', name: 'Hypixel Network', address: 'mc.hypixel.net', note: 'BedWars · SkyBlock · PvP' },
  { id: 'srv-cubecraft', name: 'CubeCraft Games', address: 'play.cubecraft.net', note: 'EggWars · Lucky Islands' },
  { id: 'srv-wynncraft', name: 'Wynncraft RPG', address: 'play.wynncraft.com', note: 'MMORPG quy mô lớn' },
  { id: 'srv-minevn', name: 'MineVN', address: 'play.minevn.net', note: 'Cộng đồng Việt Nam' },
  { id: 'srv-heromc', name: 'HeroMC', address: 'heromc.net', note: 'Minigame · Survival VN' },
  { id: 'srv-2b2t', name: '2b2t Anarchy', address: '2b2t.org', note: 'Anarchy cổ điển' },
];

export const STARTER_MODPACKS = [
  {
    id: 'pack-ultra-fps',
    title: 'Gói Siêu FPS',
    description: 'Bộ mod tối ưu render, CPU, RAM kèm đầy đủ thư viện phụ thuộc Fabric.',
    slugs: [
      { slug: 'fabric-api', title: 'Fabric API' },
      { slug: 'cloth-config', title: 'Cloth Config API' },
      { slug: 'forge-config-api-port', title: 'Forge Config API Port' },
      { slug: 'sodium', title: 'Sodium' },
      { slug: 'lithium', title: 'Lithium' },
      { slug: 'ferrite-core', title: 'FerriteCore' },
      { slug: 'immediatelyfast', title: 'ImmediatelyFast' },
      { slug: 'entityculling', title: 'Entity Culling' },
      { slug: 'modernfix', title: 'ModernFix' },
      { slug: 'moreculling', title: 'More Culling' },
      { slug: 'dynamic-fps', title: 'Dynamic FPS' },
      { slug: 'krypton', title: 'Krypton' },
    ],
  },
  {
    id: 'pack-shader',
    title: 'Gói Đồ họa & Shader',
    description: 'Kết hợp Sodium + Iris + Indium + Complementary Shaders mượt mà.',
    slugs: [
      { slug: 'sodium', title: 'Sodium' },
      { slug: 'iris', title: 'Iris Shaders' },
      { slug: 'indium', title: 'Indium' },
      { slug: 'lithium', title: 'Lithium' },
      { slug: 'ferrite-core', title: 'FerriteCore' },
      { slug: 'immediatelyfast', title: 'ImmediatelyFast' },
    ],
  },
  {
    id: 'pack-pvp',
    title: 'Gói PvP Competitive',
    description: 'Tập trung FPS cao, độ trễ thấp, phóng to Zoomify và AppleSkin.',
    slugs: [
      { slug: 'fabric-api', title: 'Fabric API' },
      { slug: 'sodium', title: 'Sodium' },
      { slug: 'lithium', title: 'Lithium' },
      { slug: 'entityculling', title: 'Entity Culling' },
      { slug: 'immediatelyfast', title: 'ImmediatelyFast' },
      { slug: 'dynamic-fps', title: 'Dynamic FPS' },
      { slug: 'zoomify', title: 'Zoomify' },
      { slug: 'appleskin', title: 'AppleSkin' },
    ],
  },
] as const;

export const RANDOM_GAMER_NAMES = [
  'KuroBlade',
  'OpsidianVN',
  'EmeraldKnight',
  'ShadowCraft',
  'VoidRunner',
  'VietStorm',
  'FrostMiner',
  'NetherFox',
  'SkyVortex',
  'CrystalPvP',
];

export function generateOfflineUuid(username: string): string {
  const input = `OfflinePlayer:${username || 'Player'}`;
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  let h3 = 0x9e3779b9 ^ input.length;
  let h4 = 0x85ebca6b ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
    h3 = Math.imul(h3 ^ ch, 2246822507);
    h4 = Math.imul(h4 ^ ch, 3266489909);
  }
  const hex = [h1, h2, h3, h4]
    .map((n) => (n >>> 0).toString(16).padStart(8, '0'))
    .join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-3${hex.slice(13, 16)}-${((parseInt(hex.slice(16, 18), 16) & 0x3f) | 0x80)
    .toString(16)
    .padStart(2, '0')}${hex.slice(18, 20)}-${hex.slice(20, 32)}`;
}

export const DEFAULT_ACCOUNTS: PlayerAccount[] = [
  {
    id: 'acc-crack-default',
    username: 'OpsidianUser',
    uuid: generateOfflineUuid('OpsidianUser'),
    type: 'crack',
    createdAt: '2026-12-01T00:00:00.000Z',
    lastUsedAt: '2026-12-29T00:00:00.000Z',
  },
];

export const DEFAULT_INSTANCES: MinecraftInstance[] = [
  {
    id: 'ops-1214-fabric',
    name: 'Opsidian 1.21.11',
    description: OPSIDIAN_CLIENT_TAGLINE,
    mcVersion: '1.21.11',
    loader: 'fabric',
    loaderVersion: '0.16.10',
    coverImage: ASSETS.ver121Tricky,
    ramMb: 4096,
    mods: [],
    createdAt: '2026-12-20T00:00:00.000Z',
  },
  {
    id: 'ops-26-tiny',
    name: 'Opsidian 26.4.1',
    description: 'Phiên bản mới nhất với thế giới sinh động và hiệu năng tối đa.',
    mcVersion: '26.4.1',
    loader: 'fabric',
    loaderVersion: '0.16.10',
    coverImage: ASSETS.ver26Tiny,
    ramMb: 4096,
    mods: [],
    createdAt: '2026-12-28T00:00:00.000Z',
  },
  {
    id: 'ops-189-pvp',
    name: 'Opsidian 1.8.9',
    description: 'Huyền thoại PvP BedWars, SkyWars và Hypixel mượt mà 300+ FPS.',
    mcVersion: '1.8.9',
    loader: 'forge',
    loaderVersion: '11.15.1.2318',
    coverImage: ASSETS.ver18Pvp,
    ramMb: 3072,
    mods: [],
    createdAt: '2026-12-18T00:00:00.000Z',
  },
  {
    id: 'ops-1204-fabric',
    name: 'Opsidian 1.20.6',
    description: 'Rừng anh đào Trails & Tales nhẹ nhàng với Shader và HUD sắc nét.',
    mcVersion: '1.20.6',
    loader: 'fabric',
    loaderVersion: '0.16.9',
    coverImage: ASSETS.ver120Trails,
    ramMb: 4096,
    mods: [],
    createdAt: '2026-12-15T00:00:00.000Z',
  },
  {
    id: 'ops-1194-fabric',
    name: 'Opsidian 1.19.4',
    description: 'Khám phá Deep Dark & Ancient City tối ưu ánh sáng và âm thanh.',
    mcVersion: '1.19.4',
    loader: 'fabric',
    loaderVersion: '0.15.11',
    coverImage: ASSETS.ver119Wild,
    ramMb: 4096,
    mods: [],
    createdAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'ops-1710-classic',
    name: 'Opsidian 1.7.10',
    description: 'Phiên bản PvP cổ điển được ưa chuộng cho các máy chủ Practice.',
    mcVersion: '1.7.10',
    loader: 'forge',
    loaderVersion: '10.13.4.1614',
    coverImage: ASSETS.ver17River,
    ramMb: 3072,
    mods: [],
    createdAt: '2026-12-09T00:00:00.000Z',
  },
  {
    id: 'ops-1182-fabric',
    name: 'Opsidian 1.18.2',
    description: 'Đỉnh núi hùng vĩ Caves & Cliffs II với tầm nhìn xa ổn định.',
    mcVersion: '1.18.2',
    loader: 'fabric',
    loaderVersion: '0.15.11',
    coverImage: ASSETS.ver118Caves,
    ramMb: 4096,
    mods: [],
    createdAt: '2026-12-08T00:00:00.000Z',
  },
  {
    id: 'ops-1165-fabric',
    name: 'Opsidian 1.16.5',
    description: 'Nether Update hoàn hảo cho speedrun và sinh tồn cổ điển.',
    mcVersion: '1.16.5',
    loader: 'fabric',
    loaderVersion: '0.15.11',
    coverImage: ASSETS.ver116Nether,
    ramMb: 3072,
    mods: [],
    createdAt: '2026-12-05T00:00:00.000Z',
  },
  {
    id: 'ops-1171-fabric',
    name: 'Opsidian 1.17.1',
    description: 'Caves & Cliffs Part I với Amethyst, Dê núi và Axolotl.',
    mcVersion: '1.17.1',
    loader: 'fabric',
    loaderVersion: '0.15.11',
    coverImage: ASSETS.ver117Caves,
    ramMb: 4096,
    mods: [],
    createdAt: '2026-12-03T00:00:00.000Z',
  },
  {
    id: 'ops-1122-forge',
    name: 'Opsidian 1.12.2',
    description: 'World of Color huyền thoại cho modpack lớn và máy cấu hình thấp.',
    mcVersion: '1.12.2',
    loader: 'forge',
    loaderVersion: '14.23.5.2860',
    coverImage: ASSETS.ver112Classic,
    ramMb: 3072,
    mods: [],
    createdAt: '2026-12-01T00:00:00.000Z',
  },
];

export function formatNumberCompact(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return String(value);
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${bytes} B`;
}

export function getResolvedJvmArgs(
  settings: JavaSettings,
  fps?: FpsConfig,
  accountType?: PlayerAccount['type'],
  ramMbOverride?: number
): string[] {
  const effectiveRamMb = ramMbOverride ?? settings.ramMb ?? 4096;
  const isLowRam = effectiveRamMb <= 2560;
  const args = new Set<string>();
  const baseArgs =
    settings.jvmPreset === 'custom'
      ? []
      : JVM_PRESETS[settings.jvmPreset].args;

  for (const flag of baseArgs) {
    if (isLowRam && (flag === '-XX:+AlwaysPreTouch' || flag === '-XX:G1HeapRegionSize=8M')) {
      continue;
    }
    args.add(flag);
  }

  if (isLowRam) {
    args.add('-XX:G1HeapRegionSize=4M');
    args.add('-XX:+UseStringDeduplication');
    args.add('-XX:+UseCompressedOops');
    args.add('-Ddfu.lazy=true');
    args.add('-Dio.netty.allocator.maxOrder=9');
  }

  const hasGcFlag = (set: Set<string>) =>
    Array.from(set).some((f) =>
      ['-XX:+UseG1GC', '-XX:+UseZGC', '-XX:+UseShenandoahGC', '-XX:+UseParallelGC'].includes(f)
    );

  if (fps) {
    if (fps.useStringDeduplication) args.add('-XX:+UseStringDeduplication');
    if (fps.useAlwaysPreTouch && !isLowRam) args.add('-XX:+AlwaysPreTouch');
    if (fps.useNuma && !isLowRam) args.add('-XX:+UseNUMA');
    if (fps.useTieredCompilation) args.add('-XX:+TieredCompilation');
    if (fps.useFastMath) args.add('-Djava.awt.headless=false');
    if (fps.enableJemallocHint) args.add('-Dorg.lwjgl.util.NoChecks=true');
    if (fps.disableTelemetry) args.add('-Dminecraft.telemetry.disabled=true');
    if (fps.useCompressedClassPointers) args.add('-XX:+UseCompressedClassPointers');
    if (fps.useExplicitGcDisabled) args.add('-XX:+DisableExplicitGC');
    if (fps.useLargePages && !isLowRam) args.add('-XX:+UseLargePages');
    if (fps.useExperimentalVm) args.add('-XX:+UnlockExperimentalVMOptions');
    if (fps.optimizeChunkThreads) args.add('-XX:+ParallelRefProcEnabled');
    if (fps.fastBoot) args.add('-XX:AutoBoxCacheMax=20000');
    if (fps.reduceInputLag) args.add('-Dorg.lwjgl.input.Mouse.allowNegativeMouseCoords=true');
    if (fps.lowLatencyAudio) args.add('-Dorg.lwjgl.openal.libname=soft_oal');
    if (fps.enableAsyncLightEngine) args.add('-Dopsidian.light.async=true');
    if (fps.reduceLeafRendering) args.add('-Dopsidian.cull.leaves=true');
    if (fps.disableEntityOutline) args.add('-Dopsidian.outline.disabled=true');
    if (fps.throttleOffscreenHud) args.add('-Dopsidian.hud.throttle=true');
    if (fps.lazyDfuInit) args.add('-Ddfu.lazy=true');
    if (fps.compactNetworkPackets) args.add('-Dio.netty.allocator.maxOrder=9');
    // Only add ParallelGC if no other GC flag is already selected (multiple GCs crash Java)
    if (fps.useParallelGcFallback && !hasGcFlag(args)) args.add('-XX:+UseParallelGC');
    if (fps.preloadShaderCache && !isLowRam) args.add('-Dopsidian.shader.preload=true');
    if (fps.useElyAuthlib || accountType === 'elyby') {
      args.add('-javaagent:authlib-injector.jar=ely.by');
    }
  } else if (accountType === 'elyby') {
    args.add('-javaagent:authlib-injector.jar=ely.by');
  }

  const extra = settings.customJvmArgs
    .split(/\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  for (const flag of extra) args.add(flag);

  return Array.from(args);
}

export function getRequiredJavaVersion(
  mcVersion: string,
  mods?: ReadonlyArray<{ slug?: string; projectId?: string; fileName?: string; enabled?: boolean }>
): number {
  const hasC2me = Boolean(
    mods?.some((m) => {
      if (m.enabled === false) return false;
      const hay = `${m.slug || ''} ${m.projectId || ''} ${m.fileName || ''}`.toLowerCase();
      return hay.includes('c2me');
    })
  );
  const v = mcVersion.trim();
  if (/^26(\.|$)/.test(v) || /^25w/.test(v)) return 25;
  const match = v.match(/^1\.(\d+)/);
  if (!match) return hasC2me ? 25 : 21;
  const minor = Number(match[1]);
  if (hasC2me) return 25;
  if (minor >= 21) return 21;
  if (minor === 20) {
    const patchMatch = v.match(/^1\.20\.(\d+)/);
    if (patchMatch && Number(patchMatch[1]) >= 5) return 21;
    return 17;
  }
  if (minor >= 17) return 17;
  return 8;
}

export function getSuggestedJavaTarget(mcVersion: string): '25' | '21' | '17' | '8' {
  const req = getRequiredJavaVersion(mcVersion);
  if (req >= 25) return '25';
  if (req >= 21) return '21';
  if (req >= 17) return '17';
  return '8';
}

export function getMcMinorVersion(mcVersion: string): number {
  const v = mcVersion.trim();
  if (/^26(\.|$)/.test(v) || /^25w/.test(v)) return 26;
  const match = v.match(/^1\.(\d+)/);
  return match ? Number(match[1]) : 21;
}

export function isLoaderSupportedForVersion(mcVersion: string, loader: ModLoader): boolean {
  if (loader === 'vanilla') return true;
  const minor = getMcMinorVersion(mcVersion);
  if (loader === 'fabric' || loader === 'quilt') return minor >= 14;
  if (loader === 'neoforge') return minor >= 20;
  return minor >= 7;
}

/**
 * Isolated per-version/loader profile folder key under .opsidian-client/profiles/<profileKey>/
 * so multiple versions (1.8.9, 1.20.1, 1.21.11...) never collide on mods, config, or saves.
 */
export function getProfileKey(instance: { mcVersion: string; loader: string }): string {
  const ver = (instance.mcVersion || '1.21.11').trim().replace(/[^a-zA-Z0-9._-]/g, '_');
  const rawLoader = (instance.loader || 'fabric').trim().toLowerCase();
  const effectiveLoader = isLoaderSupportedForVersion(ver, rawLoader as ModLoader)
    ? rawLoader
    : 'vanilla';
  return `${ver}-${effectiveLoader}`;
}

export const NEWS_ITEMS: NewsItem[] = [
  {
    id: 'news-advent-2026',
    title: 'Chuỗi điểm danh cuối năm 2026',
    badge: 'SỰ KIỆN XU',
    summary: 'Đăng nhập mỗi ngày và chơi trong game (1 phút = 1 Xu) để nhận thưởng Cosmetic, Emote & Pet miễn phí.',
    content:
      'Chào mừng mùa sự kiện 2026 trên Opsidian Client! Mỗi phút bạn mở màn hình trò chơi, hệ thống sẽ tự cộng +1 Xu trực tiếp vào ví. Kết hợp điểm danh hàng ngày tại Cửa hàng để tích lũy chuỗi thưởng +15 Xu mỗi ngày và mở khóa Cánh Rồng Lục Bảo, Rồng Ender Mini cùng nhiều hành động độc quyền.',
    image: ASSETS.ver26Tiny,
    date: '30/12/2026',
    actionView: 'store',
    actionLabel: 'Mở Cửa hàng & Nhận Xu',
  },
  {
    id: 'news-mc-264',
    title: 'Phiên bản mới 26.4.1 đã sẵn sàng',
    badge: 'CẬP NHẬT MỚI',
    summary: 'Hỗ trợ đầy đủ dòng 26.4.1 và 1.21.11, mặc định lọc bản vá mới nhất cho gọn nhẹ và dễ chọn.',
    content:
      'Opsidian Client đã đồng bộ trực tiếp với danh sách Mojang mới nhất, bao gồm 26.4.1, 1.21.11, 1.20.6, 1.19.4 (Ancient City) và 1.8.9. Bạn có thể bật nút Hiện phiên bản cũ bất cứ lúc nào nếu cần quay lại các bản vá trước đó.',
    image: ASSETS.ver121Tricky,
    date: '29/12/2026',
    actionView: 'instances',
    actionLabel: 'Xem Phiên bản',
  },
  {
    id: 'news-54-modules',
    title: 'Nâng cấp lên 54 Module PvP & HUD',
    badge: 'MODULE MỚI',
    summary: 'Bổ sung Totem Counter, Target Health Bar, Armor Icons 4 chất liệu, Compact Chat và Auto RAM Cleaner.',
    content:
      'Kho module trong game vừa được bổ sung thêm 12 tính năng thực chiến mới, nâng tổng số lên 54 module. Đặc biệt phần Armor Status đã đổi sang hiển thị hình ảnh mũ, giáp, quần, giày trực quan (Netherite, Diamond, Iron, Gold) kèm thanh độ bền rõ nét.',
    image: ASSETS.ver119Wild,
    date: '28/12/2026',
    actionView: 'modules',
    actionLabel: 'Mở Module HUD',
  },
  {
    id: 'news-friends-chat',
    title: 'Ra mắt Hệ thống Bạn bè & Nhắn tin',
    badge: 'CỘNG ĐỒNG',
    summary: 'Kết bạn theo tên người chơi, trò chuyện trực tiếp và gửi nhanh hành động bạn đã sở hữu trong Cửa hàng.',
    content:
      'Mục Bạn bè mới cho phép bạn thêm nhanh đồng đội theo username, theo dõi trạng thái trực tuyến và phiên bản họ đang chơi, cũng như nhắn tin và khoe các hành động (Emote) mới mua bằng Xu.',
    image: ASSETS.ver120Trails,
    date: '27/12/2026',
    actionView: 'friends',
    actionLabel: 'Mở Bạn bè',
  },
];

export const LUCKY_SPIN_PRICE_1 = 20;
export const LUCKY_SPIN_PRICE_10 = 190;

export const LUCKY_WHEEL_RATES: Record<StoreRarity, number> = {
  common: 71,    // Cao nhất
  rare: 20,      // Cao nhì
  epic: 7,       // Sử thi
  legendary: 2,  // Huyền thoại
};

export const LUCKY_DUPE_REFUND: Record<StoreRarity, number> = {
  common: 10,
  rare: 25,
  epic: 60,
  legendary: 150,
};

export const STORE_ITEMS: StoreItem[] = [
  // 9 Hành động (Emotes) — Steve 3D chuyển động chuẩn Minecraft
  { id: 'emote-wave', name: 'Vẫy tay chào', category: 'emote', rarity: 'common', price: 85, description: 'Cử chỉ chào hỏi thân thiện khi gặp đồng đội ở sảnh.', accent: '#10b981', secondary: '#a7f3d0', iconKind: 'wave' },
  { id: 'emote-clap', name: 'Vỗ tay chúc mừng', category: 'emote', rarity: 'common', price: 110, description: 'Hai tay Steve vỗ chạm sát vào nhau kèm tia sáng sau pha clutch.', accent: '#38bdf8', secondary: '#bae6fd', iconKind: 'clap' },
  { id: 'emote-salute', name: 'Chào Hiệp sĩ Opsidian', category: 'emote', rarity: 'common', price: 135, description: 'Đứng nghiêm giơ tay phải chào kiểu chỉ huy kèm sóng sáng nhẹ.', accent: '#10b981', secondary: '#34d399', iconKind: 'salute' },
  { id: 'emote-bow', name: 'Cúi chào Hiệp sĩ', category: 'emote', rarity: 'rare', price: 240, description: 'Động tác cúi đầu lịch lãm trước mỗi trận duel PvP.', accent: '#a855f7', secondary: '#e9d5ff', iconKind: 'bow' },
  { id: 'emote-victory', name: 'Nhảy Victory', category: 'emote', rarity: 'rare', price: 290, description: 'Ăn mừng chiến thắng BedWars & SkyWars đầy năng lượng.', accent: '#facc15', secondary: '#fef08a', iconKind: 'victory' },
  { id: 'emote-dab', name: 'Dab Huyền Thoại', category: 'emote', rarity: 'rare', price: 320, description: 'Tung cú Dab kinh điển kèm chùm tia sáng ăn mừng cực chất.', accent: '#ec4899', secondary: '#a855f7', iconKind: 'dab' },
  { id: 'emote-sit', name: 'Thiền Định Hắc Diện', category: 'emote', rarity: 'epic', price: 540, description: 'Lơ lửng ngồi thiền giữa vòng rune tím Opsidian xoay quanh.', accent: '#a855f7', secondary: '#38bdf8', iconKind: 'sit' },
  { id: 'emote-sword-dance', name: 'Múa kiếm Obsidian', category: 'emote', rarity: 'epic', price: 620, description: 'Xoay đại kiếm hắc diện ánh lục bảo kèm vệt sáng vòng cung.', accent: '#10b981', secondary: '#8b5cf6', iconKind: 'sword_dance' },
  { id: 'emote-fireworks', name: 'Tung Hoa Lửa', category: 'emote', rarity: 'legendary', price: 1150, description: 'Bắn chùm pháo hoa lục bảo tím rực rỡ quanh nhân vật.', accent: '#f43f5e', secondary: '#facc15', iconKind: 'fireworks' },

  // 11 Cosmetic (phong cách Opsidian sắc nét trên Steve 3D chính thức)
  { id: 'cos-backpack', name: 'Balo Thám Hiểm Opsidian', category: 'cosmetic', rarity: 'common', price: 120, description: 'Balo gia cố hắc diện treo đèn tinh thể tím, cuốc Opsidian gài chéo và túi ngủ buộc sau lưng.', accent: '#8b5cf6', secondary: '#c084fc', iconKind: 'backpack' },
  { id: 'cos-scarf-void', name: 'Khăn Choàng Gió Opsidian', category: 'cosmetic', rarity: 'common', price: 145, description: 'Khăn quàng hắc diện viền ánh tím với dải đuôi 3 đốt tung bay theo gió.', accent: '#7c3aed', secondary: '#22d3ee', iconKind: 'scarf_void' },
  { id: 'cos-cloak-void', name: 'Áo choàng Void Opsidian', category: 'cosmetic', rarity: 'rare', price: 260, description: 'Áo choàng đá hắc diện khắc ấn Opsidian tím xanh, cầu vai đính đá và vệt năng lượng bay phấp phới.', accent: '#8b5cf6', secondary: '#38bdf8', iconKind: 'cloak_void' },
  { id: 'cos-cloak-nether', name: 'Áo choàng Crimson Opsidian', category: 'cosmetic', rarity: 'rare', price: 290, description: 'Áo choàng hắc diện rực mạch dung nham đỏ cam, viền rune phát sáng cùng cầu vai giáp sắt.', accent: '#f43f5e', secondary: '#fb923c', iconKind: 'cloak_nether' },
  { id: 'cos-cat-ears', name: 'Tai Mèo Opsidian', category: 'cosmetic', rarity: 'rare', price: 250, description: 'Bờm tai mèo đá hắc diện lõi thạch anh tím phát sáng, đính khuyên tinh thể và hạt tia tím.', accent: '#a855f7', secondary: '#f472b6', iconKind: 'cat_ears' },
  { id: 'cos-obsidian-horns', name: 'Sừng Quỷ Hắc Diện', category: 'cosmetic', rarity: 'epic', price: 560, description: 'Cặp sừng hắc diện uốn cong khắc vòng rune tím phát sáng hai bên đầu Steve.', accent: '#a855f7', secondary: '#f43f5e', iconKind: 'obsidian_horns' },
  { id: 'cos-shield-back', name: 'Khiên Opsidian Đeo Lưng', category: 'cosmetic', rarity: 'epic', price: 590, description: 'Tấm khiên đại chiến hắc diện đính lõi pha lê ngọc lục bảo đeo chéo sau lưng.', accent: '#10b981', secondary: '#a855f7', iconKind: 'shield_back' },
  { id: 'cos-crown', name: 'Vương miện Hắc Diện', category: 'cosmetic', rarity: 'epic', price: 680, description: 'Vương miện vàng xen chóp gai đá hắc diện, viền đá quý và viên ngọc lơ lửng tự xoay phía trên.', accent: '#facc15', secondary: '#10b981', iconKind: 'crown' },
  { id: 'cos-aura-diamond', name: 'Hào quang Rift Opsidian', category: 'cosmetic', rarity: 'epic', price: 720, description: 'Hai vòng rune bát giác hắc diện xoay ngược chiều kèm mảnh pha lê tím – xanh băng bay quanh Steve.', accent: '#22d3ee', secondary: '#a855f7', iconKind: 'aura' },
  { id: 'cos-angel-wings', name: 'Cánh Seraph Opsidian', category: 'cosmetic', rarity: 'legendary', price: 1180, description: 'Cánh lông vũ bạch kim phát sáng gắn khung giáp hắc diện, kèm vầng hào quang xoay trên đầu Steve.', accent: '#e0f2fe', secondary: '#38bdf8', iconKind: 'angel_wings' },
  { id: 'cos-wings-emerald', name: 'Cánh Rồng Lục Bảo Opsidian', category: 'cosmetic', rarity: 'legendary', price: 1380, description: 'Đôi cánh xương hắc diện 2 khớp vỗ rộng với màng năng lượng ngọc lục bảo – tím cực ngầu sau lưng.', accent: '#10b981', secondary: '#a855f7', iconKind: 'wings' },

  // 12 Pet (mô hình 3D voxel độc lập, chi tiết & hoạt ảnh sống động)
  { id: 'pet-wolf', name: 'Sói Con', category: 'pet', rarity: 'common', price: 95, description: 'Sói con Minecraft lông mịn, tai vểnh, lưỡi hồng, vòng cổ thẻ vàng và đuôi bông vẫy liên tục.', accent: '#ef4444', secondary: '#f8fafc', iconKind: 'wolf' },
  { id: 'pet-cat', name: 'Mèo Mướp', category: 'pet', rarity: 'common', price: 115, description: 'Mèo mướp vằn nâu đủ mặt, ria mép, chuông cổ vàng và đuôi 3 đốt uốn lượn đáng yêu.', accent: '#c69358', secondary: '#10b981', iconKind: 'cat' },
  { id: 'pet-slime', name: 'Slime Pha Lê', category: 'pet', rarity: 'common', price: 105, description: 'Chú slime xanh trong suốt nổi bọt khí, đội mầm tinh thể tím Opsidian nhảy tưng tưng.', accent: '#4ade80', secondary: '#bbf7d0', iconKind: 'slime' },
  { id: 'pet-bee', name: 'Ong Mật Opsidian', category: 'pet', rarity: 'common', price: 130, description: 'Chú ong mập ú sọc vàng đen, cánh mỏng rung tít, râu vểnh và bụi phấn tím – vàng bay theo.', accent: '#facc15', secondary: '#a855f7', iconKind: 'bee' },
  { id: 'pet-allay', name: 'Allay Tiên Xanh', category: 'pet', rarity: 'rare', price: 280, description: 'Tinh linh Allay ôm mảnh thạch anh tím phát sáng, mái tóc bồng bềnh và cánh tiên vỗ nhịp nhàng.', accent: '#38bdf8', secondary: '#a5f3fc', iconKind: 'allay' },
  { id: 'pet-fox', name: 'Cáo Tuyết', category: 'pet', rarity: 'rare', price: 260, description: 'Cáo tuyết chân đen, khăn cổ băng giá, ngậm quả mọng Opsidian phát sáng giữa bông tuyết rơi.', accent: '#e2e8f0', secondary: '#38bdf8', iconKind: 'fox' },
  { id: 'pet-axolotl', name: 'Axolotl Ngọc', category: 'pet', rarity: 'rare', price: 300, description: 'Axolotl hồng 4 chân bơi lội, mang 3 nhánh hồng vẫy nhẹ, vây lưng trong suốt và bong bóng nước.', accent: '#f472b6', secondary: '#fbcfe8', iconKind: 'axolotl' },
  { id: 'pet-panda', name: 'Gấu Trúc Bé', category: 'pet', rarity: 'rare', price: 330, description: 'Gấu trúc mập ú ôm cành trúc xanh ngọc, tai tròn đen nháy và dáng lắc lư đáng yêu.', accent: '#f8fafc', secondary: '#22c55e', iconKind: 'panda' },
  { id: 'pet-phantom', name: 'Dơi Phantom Mini', category: 'pet', rarity: 'epic', price: 580, description: 'Phantom khung xương 2 khớp cánh sải rộng, mắt lục bảo phát sáng và tàn linh tím bay theo đuôi.', accent: '#6366f1', secondary: '#a5b4fc', iconKind: 'phantom' },
  { id: 'pet-golem', name: 'Golem Sắt Tí Hon', category: 'pet', rarity: 'epic', price: 640, description: 'Golem đá phủ rêu mang lõi rune tím Opsidian, cầm hoa anh túc nhiều cánh giữa lá rơi.', accent: '#cbd5e1', secondary: '#f43f5e', iconKind: 'golem' },
  { id: 'pet-warden', name: 'Warden Tí Hon', category: 'pet', rarity: 'epic', price: 760, description: 'Warden sculk mini với cặp sừng rung cảm biến xanh ngọc và trái tim linh hồn phát sáng giữa lồng ngực.', accent: '#06b6d4', secondary: '#22d3ee', iconKind: 'warden' },
  { id: 'pet-dragon', name: 'Rồng Ender Mini', category: 'pet', rarity: 'legendary', price: 1450, description: 'Rồng hắc diện vảy nổi, hàm dưới đóng mở, cánh màng 2 khớp, đuôi mũi giáo và tia lửa Ender.', accent: '#a855f7', secondary: '#10b981', iconKind: 'dragon' },
];

export const DEFAULT_FRIENDS: FriendEntry[] = [
  {
    id: 'fr-opsidian-vn',
    username: 'OpsidianVN',
    status: 'ingame',
    playingVersion: '1.21.11',
    unread: 1,
    createdAt: '2026-12-28T08:00:00.000Z',
    messages: [
      {
        id: 'msg-welcome-1',
        sender: 'them',
        text: 'Chào mừng tới Opsidian Client! Vào BedWars 1.8.9 hoặc sinh tồn 1.21.11 chung nhé.',
        sentAt: '09:12',
      },
    ],
  },
  {
    id: 'fr-kuro-blade',
    username: 'KuroBlade',
    status: 'online',
    unread: 0,
    createdAt: '2026-12-27T15:30:00.000Z',
    messages: [
      {
        id: 'msg-kuro-1',
        sender: 'them',
        text: 'Đang cày xu trong game để mua Cánh Rồng Lục Bảo đây!',
        sentAt: '18:40',
      },
    ],
  },
  {
    id: 'fr-emerald-knight',
    username: 'EmeraldKnight',
    status: 'ingame',
    playingVersion: '26.4.1',
    unread: 0,
    createdAt: '2026-12-26T10:00:00.000Z',
    messages: [],
  },
];

export const DEFAULT_WALLET: WalletState = {
  coins: 40,
  secondsPlayedInGame: 0,
  ownedItemIds: ['emote-wave'],
  equippedEmoteId: 'emote-wave',
  dailyStreak: 0,
  luckyKeys: 0,
  spinHistory: [],
};
