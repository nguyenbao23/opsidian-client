import type {
  ClientModule,
  FpsConfig,
  JavaSettings,
  JvmPreset,
  McUiTheme,
  MinecraftInstance,
  ModLoader,
  PlayerAccount,
  SavedServer,
  SwordSkin,
} from '../types';

export const ASSETS = {
  heroLandscape: '/src/assets/images/hero_minecraft_landscape_1798614797110.jpg',
  survivalWorld: '/src/assets/images/instance_survival_world_1798614799798.jpg',
  performanceSky: '/src/assets/images/instance_performance_sky_1798614800306.jpg',
  moddedTech: '/src/assets/images/instance_modded_tech_1798614800597.jpg',
  playerAvatar: '/src/assets/images/player_avatar_cube_1798614798847.jpg',
  ver121Tricky: '/src/assets/images/mc_ver_121_tricky_1798615605060.jpg',
  ver120Trails: '/src/assets/images/mc_ver_120_trails_1798615606326.jpg',
  ver119Wild: '/assets/aistudio/image_ebdf3020.png',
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

export function getVersionEraTitle(mcVersion: string): string {
  const v = mcVersion.trim();
  if (/^26/.test(v)) return 'Tiny Takeover';
  if (/^1\.21/.test(v)) return 'Tricky Trials';
  if (/^1\.20/.test(v)) return 'Trails & Tales';
  if (/^1\.19/.test(v)) return 'The Wild Update';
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

export const FALLBACK_MC_VERSIONS = [
  '1.21.4',
  '1.21.3',
  '1.21.2',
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
  '1.12.2',
  '1.8.9',
];

export const FPS_OPTIMIZATION_MODS = [
  { slug: 'sodium', title: 'Sodium', role: 'Tăng FPS GPU vượt trội, thay thế engine render' },
  { slug: 'lithium', title: 'Lithium', role: 'Tối ưu logic vật lý, AI và tick CPU' },
  { slug: 'ferrite-core', title: 'FerriteCore', role: 'Giảm 30–45% mức sử dụng RAM' },
  { slug: 'immediatelyfast', title: 'ImmediatelyFast', role: 'Tăng tốc render UI, entity và chữ' },
  { slug: 'entityculling', title: 'Entity Culling', role: 'Ẩn entity bị khuất sau tường' },
  { slug: 'modernfix', title: 'ModernFix', role: 'Khởi động nhanh hơn và vá rò rỉ bộ nhớ' },
  { slug: 'krypton', title: 'Krypton', role: 'Tối ưu gói mạng khi chơi server' },
  { slug: 'dynamic-fps', title: 'Dynamic FPS', role: 'Giảm tải GPU/CPU khi thu nhỏ cửa sổ' },
  { slug: 'moreculling', title: 'More Culling', role: 'Tối ưu render mặt khối bị che khuất' },
  { slug: 'badoptimizations', title: 'BadOptimizations', role: 'Cắt giảm tính toán thừa ánh sáng/màu trời' },
  { slug: 'enhanced-block-entities', title: 'Enhanced Block Entities', role: 'Tăng FPS rương, bảng, giường, chuông' },
  { slug: 'noisium', title: 'Noisium', role: 'Tăng tốc sinh thế giới và tải chunk' },
  { slug: 'c2me-fabric', title: 'C2ME', role: 'Đa luồng hóa tải chunk trên CPU nhiều nhân' },
  { slug: 'indium', title: 'Indium', role: 'Tương thích shader/mod đồ họa với Sodium' },
  { slug: 'vmp-fabric', title: 'Very Many Players', role: 'Ổn định TPS khi đông người chơi' },
  { slug: 'scalablelux', title: 'ScalableLux', role: 'Tăng tốc tính toán ánh sáng đa luồng siêu nhanh' },
  { slug: 'memoryleakfix', title: 'MemoryLeakFix', role: 'Vá triệt để rò rỉ RAM khi chơi lâu' },
  { slug: 'threadtweak', title: 'ThreadTweak', role: 'Tối ưu lịch luồng CPU, giảm giật khung hình' },
  { slug: 'rrls', title: 'Remove Reloading Screen', role: 'Nạp tài nguyên nền, không đóng băng màn hình' },
  { slug: 'fastquit', title: 'FastQuit', role: 'Thoát thế giới ngay lập tức không chờ lưu lâu' },
  { slug: 'language-reload', title: 'Language Reload', role: 'Chuyển ngôn ngữ tức thì và tiết kiệm bộ nhớ' },
  { slug: 'dashloader', title: 'DashLoader', role: 'Cache tài nguyên giúp khởi động game nhanh gấp 4 lần' },
];

export const JVM_PRESETS: Record<
  JvmPreset,
  { label: string; description: string; args: string[] }
> = {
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
};

export const DEFAULT_JAVA_SETTINGS: JavaSettings = {
  username: 'OpsidianUser',
  javaPath: 'java',
  javaTarget: '21',
  ramMb: 4096,
  minRamMb: 2048,
  resolutionWidth: 1280,
  resolutionHeight: 720,
  fullscreen: false,
  jvmPreset: 'opsidian_ultra',
  customJvmArgs: '',
  gameDir: '.minecraft',
  swordCursorEnabled: true,
  swordSoundEnabled: true,
  swordSkin: 'opsidian',
  mcUiTheme: 'obsidian_emerald',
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
  'Trình khởi chạy Minecraft Java thế hệ mới — tích hợp hơn 26 module PvP/HUD chuyên sâu, giao diện Vanilla tùy biến, tối ưu FPS tối đa, hỗ trợ tài khoản Crack & Ely.by cùng kho Modrinth & CurseForge.';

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
    description: 'Đầy đủ Keystrokes, CPS, Combo, Armor, Low Fire và 1.7 Animations.',
    enabledIds: ['fps', 'cps', 'keystrokes', 'ping', 'armor', 'togglesprint', 'crosshair', 'combo', 'items', 'scoreboard', 'lowfire', 'oldanim', 'fullbright', 'zoom', 'freelook', 'entityopt'],
  },
  {
    id: 'bedwars',
    label: 'BedWars / SkyWars',
    description: 'Tập trung tầm nhìn rõ, phóng to, đếm tài nguyên và FPS ổn định.',
    enabledIds: ['fps', 'cps', 'keystrokes', 'ping', 'armor', 'togglesprint', 'crosshair', 'scoreboard', 'lowfire', 'zoom', 'fullbright', 'weather', 'entityopt'],
  },
  {
    id: 'survival',
    label: 'Survival Clean',
    description: 'Gọn nhẹ cho sinh tồn: Tọa độ, la bàn, thuốc, đồng hồ và tối ưu FPS.',
    enabledIds: ['fps', 'coords', 'direction', 'potions', 'clock', 'memory', 'zoom', 'fullbright', 'entityopt'],
  },
  {
    id: 'minimal',
    label: 'Siêu tối giản',
    description: 'Chỉ giữ lại FPS, Ping và Tâm ngắm.',
    enabledIds: ['fps', 'ping', 'crosshair', 'entityopt'],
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
    description: 'Bộ 9 mod tối ưu render, CPU và RAM dành cho máy tầm trung và yếu.',
    slugs: [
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
    name: 'Opsidian 1.21.4',
    description: OPSIDIAN_CLIENT_TAGLINE,
    mcVersion: '1.21.4',
    loader: 'fabric',
    loaderVersion: '0.16.10',
    coverImage: ASSETS.ver121Tricky,
    ramMb: 4096,
    mods: [],
    createdAt: '2026-12-20T00:00:00.000Z',
  },
  {
    id: 'ops-26-tiny',
    name: 'Opsidian 26.1',
    description: 'Phiên bản mới nhất với thế giới sinh động và hiệu năng tối đa.',
    mcVersion: '26.1',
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
    name: 'Opsidian 1.20.4',
    description: 'Rừng anh đào Trails & Tales nhẹ nhàng với Shader và HUD sắc nét.',
    mcVersion: '1.20.4',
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
  accountType?: 'crack' | 'elyby'
): string[] {
  const args = new Set<string>();
  const baseArgs =
    settings.jvmPreset === 'custom'
      ? []
      : JVM_PRESETS[settings.jvmPreset].args;

  for (const flag of baseArgs) args.add(flag);

  if (fps) {
    if (fps.useStringDeduplication) args.add('-XX:+UseStringDeduplication');
    if (fps.useAlwaysPreTouch) args.add('-XX:+AlwaysPreTouch');
    if (fps.useNuma) args.add('-XX:+UseNUMA');
    if (fps.useTieredCompilation) args.add('-XX:+TieredCompilation');
    if (fps.useFastMath) args.add('-Djava.awt.headless=false');
    if (fps.enableJemallocHint) args.add('-Dorg.lwjgl.util.NoChecks=true');
    if (fps.disableTelemetry) args.add('-Dminecraft.telemetry.disabled=true');
    if (fps.useCompressedClassPointers) args.add('-XX:+UseCompressedClassPointers');
    if (fps.useExplicitGcDisabled) args.add('-XX:+DisableExplicitGC');
    if (fps.useLargePages) args.add('-XX:+UseLargePages');
    if (fps.useExperimentalVm) args.add('-XX:+UnlockExperimentalVMOptions');
    if (fps.optimizeChunkThreads) args.add('-XX:+ParallelRefProcEnabled');
    if (fps.fastBoot) args.add('-XX:AutoBoxCacheMax=20000');
    if (fps.reduceInputLag) args.add('-Dorg.lwjgl.input.Mouse.allowNegativeMouseCoords=true');
    if (fps.lowLatencyAudio) args.add('-Dorg.lwjgl.openal.libname=soft_oal');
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

export function getSuggestedJavaTarget(mcVersion: string): '21' | '17' | '8' {
  const match = mcVersion.match(/^1\.(\d+)/);
  if (!match) return '21';
  const minor = Number(match[1]);
  if (minor >= 21) return '21';
  if (minor === 20) {
    const patchMatch = mcVersion.match(/^1\.20\.(\d+)/);
    if (patchMatch && Number(patchMatch[1]) >= 5) return '21';
    return '17';
  }
  if (minor >= 17) return '17';
  return '8';
}
