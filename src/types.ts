export type ModLoader = 'fabric' | 'forge' | 'neoforge' | 'quilt' | 'vanilla';
export type ModSource = 'modrinth' | 'curseforge';
export type ProjectType = 'mod' | 'shader' | 'resourcepack' | 'modpack';
export type NavView =
  | 'home'
  | 'instances'
  | 'modules'
  | 'browse'
  | 'fps'
  | 'servers'
  | 'friends'
  | 'store'
  | 'accounts'
  | 'gameui'
  | 'java'
  | 'export';

export type AccountType = 'crack' | 'elyby' | 'microsoft';
export type SwordSkin = 'opsidian' | 'netherite' | 'diamond' | 'amethyst';
export type McUiTheme = 'obsidian_emerald' | 'midnight_violet' | 'crimson_nether' | 'frost_diamond';
export type ModuleCategory = 'pvp' | 'hud' | 'visual' | 'performance' | 'utility';

export interface ClientModule {
  id: string;
  name: string;
  category: ModuleCategory;
  description: string;
  enabled: boolean;
  scale: number;
  accentColor: string;
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center';
  xPct?: number;
  yPct?: number;
  keybind?: string;
}

export interface SavedServer {
  id: string;
  name: string;
  address: string;
  note?: string;
}

export interface ServerPingResult {
  online: boolean;
  address: string;
  playersOnline: number;
  playersMax: number;
  version?: string;
  motd?: string;
  icon?: string;
  pingMs?: number;
  software?: string;
}

export interface PlayerAccount {
  id: string;
  username: string;
  uuid: string;
  type: AccountType;
  skinUrl?: string;
  avatarUrl?: string;
  elyVerified?: boolean;
  msVerified?: boolean;
  accessToken?: string;
  xuid?: string;
  createdAt: string;
  lastUsedAt: string;
}

export interface ClientChangedFile {
  filename: string;
  status: string;
  changes: number;
}

export interface ClientUpdateInfo {
  currentVersion: string;
  latestVersion: string;
  hasUpdate: boolean;
  updateReason?: 'release' | 'asset' | 'commit' | 'none';
  versionCompare?: -1 | 0 | 1;
  isAssetNewer?: boolean;
  canAutoUpdate?: boolean;
  hasAssetUpdate?: boolean;
  hasRepoCommitUpdate?: boolean;
  assetUpdatedAt?: string;
  assetSize?: number;
  assetFingerprint?: string;
  latestCommitSha?: string;
  latestCommitShort?: string;
  latestCommitMessage?: string;
  latestCommitDate?: string;
  latestCommitUrl?: string;
  changedFiles?: ClientChangedFile[];
  releaseName: string;
  notes: string;
  publishedAt?: string;
  releaseUrl: string;
  downloadUrl?: string;
  downloadFileName?: string;
  repo: string;
}

export interface InstalledMod {
  id: string;
  projectId: string;
  slug: string;
  title: string;
  author: string;
  source: ModSource;
  projectType: ProjectType;
  versionId: string;
  versionNumber: string;
  fileName: string;
  downloadUrl: string;
  fileSize: number;
  sha1?: string;
  sha512?: string;
  iconUrl?: string;
  websiteUrl?: string;
  enabled: boolean;
  installedAt: string;
}

export interface MinecraftInstance {
  id: string;
  name: string;
  description: string;
  mcVersion: string;
  loader: ModLoader;
  loaderVersion: string;
  coverImage: string;
  ramMb: number;
  mods: InstalledMod[];
  lastPlayed?: string;
  createdAt: string;
}

export type JvmPreset =
  | 'low_ram_2gb'
  | 'balanced'
  | 'aikar'
  | 'zgc'
  | 'shenandoah'
  | 'opsidian_ultra'
  | 'custom';

export interface FpsConfig {
  profile: 'potato_max' | 'ultra' | 'competitive' | 'balanced' | 'shader';
  renderDistance: number;
  simulationDistance: number;
  entityDistanceScaling: number;
  maxFps: number;
  vsync: boolean;
  graphicsMode: 'fast' | 'fancy' | 'fabulous';
  clouds: 'off' | 'fast' | 'fancy';
  particles: 'minimal' | 'decreased' | 'all';
  smoothLighting: boolean;
  entityShadows: boolean;
  biomeBlendRadius: number;
  mipmapLevels: number;
  fov: number;
  autoApplyFastJvm: boolean;
  useStringDeduplication: boolean;
  useAlwaysPreTouch: boolean;
  useNuma: boolean;
  useTieredCompilation: boolean;
  useFastMath: boolean;
  enableJemallocHint: boolean;
  disableTelemetry: boolean;
  useElyAuthlib: boolean;
  // Extended Extreme FPS controls
  chunkUpdateMode: 'threaded' | 'async' | 'semi' | 'vanilla';
  blockEntityDistance: number;
  weatherEffects: boolean;
  vignette: boolean;
  smartAnimations: boolean;
  terrainAnimated: boolean;
  waterAnimated: boolean;
  fireAnimated: boolean;
  fogDisabled: boolean;
  fastBoot: boolean;
  autoMemoryClean: boolean;
  cpuPriority: 'realtime' | 'high' | 'normal';
  reduceInputLag: boolean;
  disableAdvancementsToast: boolean;
  lowLatencyAudio: boolean;
  useCompressedClassPointers: boolean;
  useExplicitGcDisabled: boolean;
  useLargePages: boolean;
  useExperimentalVm: boolean;
  optimizeChunkThreads: boolean;
  enableAsyncLightEngine: boolean;
  reduceLeafRendering: boolean;
  disableEntityOutline: boolean;
  throttleOffscreenHud: boolean;
  lazyDfuInit: boolean;
  compactNetworkPackets: boolean;
  useParallelGcFallback: boolean;
  preloadShaderCache: boolean;
}

export interface JavaSettings {
  username: string;
  javaPath: string;
  javaTarget: '25' | '21' | '17' | '8';
  ramMb: number;
  minRamMb: number;
  resolutionWidth: number;
  resolutionHeight: number;
  fullscreen: boolean;
  jvmPreset: JvmPreset;
  customJvmArgs: string;
  gameDir: string;
  swordCursorEnabled: boolean;
  swordSoundEnabled: boolean;
  swordSkin: SwordSkin;
  mcUiTheme: McUiTheme;
  autoCleanMods: boolean;
  inGameNotifications: boolean;
}

export interface CatalogItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  author: string;
  source: ModSource;
  projectType: ProjectType;
  downloads: number;
  follows: number;
  iconUrl?: string;
  categories: string[];
  gameVersions: string[];
  loaders: string[];
  updatedAt: string;
  websiteUrl: string;
  license?: string;
}

export interface CatalogVersion {
  id: string;
  name: string;
  versionNumber: string;
  versionType: 'release' | 'beta' | 'alpha';
  gameVersions: string[];
  loaders: string[];
  publishedAt: string;
  downloads: number;
  fileName: string;
  downloadUrl: string;
  fileSize: number;
  sha1?: string;
  sha512?: string;
  changelog?: string;
  dependenciesCount: number;
}

export interface MojangVersionItem {
  id: string;
  type: 'release' | 'snapshot' | 'old_beta' | 'old_alpha';
  releaseTime: string;
}

export interface CurseForgeStatus {
  configured: boolean;
  message: string;
}

export interface NewsItem {
  id: string;
  title: string;
  badge: string;
  summary: string;
  content: string;
  image: string;
  date: string;
  actionView?: NavView;
  actionLabel?: string;
}

export interface FriendMessage {
  id: string;
  sender: 'me' | 'them';
  text: string;
  sentAt: string;
}

export interface FriendEntry {
  id: string;
  username: string;
  status: 'online' | 'ingame' | 'offline';
  playingVersion?: string;
  unread: number;
  messages: FriendMessage[];
  createdAt: string;
}

export type StoreCategory = 'emote' | 'cosmetic' | 'pet';
export type StoreRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface StoreItem {
  id: string;
  name: string;
  category: StoreCategory;
  rarity: StoreRarity;
  price: number;
  description: string;
  accent: string;
  secondary: string;
  iconKind: string;
}

export interface SpinHistoryEntry {
  id: string;
  itemId: string;
  rarity: StoreRarity;
  isDuplicate: boolean;
  refundCoins: number;
  rolledAt: string;
}

export interface WalletState {
  coins: number;
  secondsPlayedInGame: number;
  ownedItemIds: string[];
  equippedEmoteId?: string;
  equippedCosmeticId?: string;
  equippedPetId?: string;
  lastDailyClaimDate?: string;
  dailyStreak: number;
  luckyKeys?: number;
  spinHistory?: SpinHistoryEntry[];
}
