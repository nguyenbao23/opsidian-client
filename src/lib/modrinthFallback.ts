import type { CatalogItem, ProjectType } from '../types';

export const FALLBACK_MODRINTH_ITEMS: CatalogItem[] = [
  {
    id: 'AANobbMI',
    slug: 'sodium',
    title: 'Sodium',
    description:
      'Mod tối ưu render mạnh mẽ nhất cho Minecraft, giúp tăng FPS vượt trội và giảm giật khung hình.',
    author: 'jellysquid3',
    source: 'modrinth',
    projectType: 'mod',
    downloads: 92000000,
    follows: 42000,
    categories: ['optimization', 'fabric', 'neoforge'],
    gameVersions: ['1.21.11', '1.21.4', '1.21.1', '1.20.4', '1.20.1', '1.19.4', '1.18.2'],
    loaders: ['fabric', 'neoforge'],
    updatedAt: '2026-12-01T00:00:00.000Z',
    websiteUrl: 'https://modrinth.com/mod/sodium',
  },
  {
    id: 'gvQqBUqZ',
    slug: 'lithium',
    title: 'Lithium',
    description:
      'Tối ưu logic game, AI mob và vật lý mà không làm thay đổi cơ chế gốc của Minecraft.',
    author: 'jellysquid3',
    source: 'modrinth',
    projectType: 'mod',
    downloads: 54000000,
    follows: 24000,
    categories: ['optimization', 'fabric', 'neoforge'],
    gameVersions: ['1.21.11', '1.21.4', '1.21.1', '1.20.4', '1.20.1', '1.19.4', '1.18.2'],
    loaders: ['fabric', 'neoforge'],
    updatedAt: '2026-12-01T00:00:00.000Z',
    websiteUrl: 'https://modrinth.com/mod/lithium',
  },
  {
    id: 'P7dR8mSH',
    slug: 'fabric-api',
    title: 'Fabric API',
    description:
      'Thư viện nền tảng thiết yếu bắt buộc cho hầu hết các mod trên nền Fabric Loader.',
    author: 'modmuss50',
    source: 'modrinth',
    projectType: 'mod',
    downloads: 135000000,
    follows: 38000,
    categories: ['library', 'utility', 'fabric'],
    gameVersions: ['1.21.11', '1.21.4', '1.21.1', '1.20.4', '1.20.1', '1.19.4', '1.18.2', '1.16.5'],
    loaders: ['fabric'],
    updatedAt: '2026-12-01T00:00:00.000Z',
    websiteUrl: 'https://modrinth.com/mod/fabric-api',
  },
  {
    id: 'YL57xq9U',
    slug: 'iris',
    title: 'Iris Shaders',
    description:
      'Hỗ trợ Shader hiện đại tương thích hoàn hảo với Sodium, mang lại đồ họa đẹp và FPS ổn định.',
    author: 'coderbot',
    source: 'modrinth',
    projectType: 'mod',
    downloads: 61000000,
    follows: 29000,
    categories: ['optimization', 'decoration', 'fabric', 'neoforge'],
    gameVersions: ['1.21.11', '1.21.4', '1.21.1', '1.20.4', '1.20.1', '1.19.4', '1.18.2'],
    loaders: ['fabric', 'neoforge'],
    updatedAt: '2026-12-01T00:00:00.000Z',
    websiteUrl: 'https://modrinth.com/mod/iris',
  },
  {
    id: 'uXXizFIs',
    slug: 'ferrite-core',
    title: 'FerriteCore',
    description:
      'Giảm đáng kể lượng RAM tiêu thụ khi chơi Minecraft hoặc chạy bộ mod nặng.',
    author: 'malte0811',
    source: 'modrinth',
    projectType: 'mod',
    downloads: 64000000,
    follows: 19000,
    categories: ['optimization', 'fabric', 'forge', 'neoforge'],
    gameVersions: ['1.21.11', '1.21.4', '1.21.1', '1.20.4', '1.20.1', '1.19.2', '1.18.2', '1.16.5'],
    loaders: ['fabric', 'forge', 'neoforge'],
    updatedAt: '2026-12-01T00:00:00.000Z',
    websiteUrl: 'https://modrinth.com/mod/ferrite-core',
  },
  {
    id: 'NNAgCjsB',
    slug: 'entityculling',
    title: 'Entity Culling',
    description:
      'Bỏ qua việc vẽ entity và block-entity bị che khuất sau tường để tăng mạnh FPS.',
    author: 'tr7zw',
    source: 'modrinth',
    projectType: 'mod',
    downloads: 48000000,
    follows: 18500,
    categories: ['optimization', 'fabric', 'forge', 'neoforge'],
    gameVersions: ['1.21.11', '1.21.4', '1.21.1', '1.20.4', '1.20.1', '1.19.2', '1.18.2'],
    loaders: ['fabric', 'forge', 'neoforge'],
    updatedAt: '2026-12-01T00:00:00.000Z',
    websiteUrl: 'https://modrinth.com/mod/entityculling',
  },
  {
    id: '5ZwdcRci',
    slug: 'immediatelyfast',
    title: 'ImmediatelyFast',
    description:
      'Tối ưu hóa tốc độ vẽ HUD, chữ, entity và GUI trong chế độ immediate mode.',
    author: 'RK_01',
    source: 'modrinth',
    projectType: 'mod',
    downloads: 34000000,
    follows: 14000,
    categories: ['optimization', 'fabric', 'forge', 'neoforge'],
    gameVersions: ['1.21.11', '1.21.4', '1.21.1', '1.20.4', '1.20.1', '1.19.4'],
    loaders: ['fabric', 'forge', 'neoforge'],
    updatedAt: '2026-12-01T00:00:00.000Z',
    websiteUrl: 'https://modrinth.com/mod/immediatelyfast',
  },
  {
    id: 'mOgUt4GM',
    slug: 'modmenu',
    title: 'Mod Menu',
    description:
      'Thêm giao diện danh sách mod gọn đẹp để xem thông tin và cấu hình trực tiếp trong game.',
    author: 'Prospector',
    source: 'modrinth',
    projectType: 'mod',
    downloads: 68000000,
    follows: 22000,
    categories: ['utility', 'fabric'],
    gameVersions: ['1.21.11', '1.21.4', '1.21.1', '1.20.4', '1.20.1', '1.19.4', '1.18.2'],
    loaders: ['fabric'],
    updatedAt: '2026-12-01T00:00:00.000Z',
    websiteUrl: 'https://modrinth.com/mod/modmenu',
  },
  {
    id: 'PtjYWJkn',
    slug: 'sodium-extra',
    title: 'Sodium Extra',
    description:
      'Bổ sung nhiều tùy chọn đồ họa nâng cao cho Sodium như tắt hạt, hiệu ứng sương mù và FPS counter.',
    author: 'FlashyReese',
    source: 'modrinth',
    projectType: 'mod',
    downloads: 36000000,
    follows: 12000,
    categories: ['optimization', 'utility', 'fabric', 'neoforge'],
    gameVersions: ['1.21.11', '1.21.4', '1.21.1', '1.20.4', '1.20.1'],
    loaders: ['fabric', 'neoforge'],
    updatedAt: '2026-12-01T00:00:00.000Z',
    websiteUrl: 'https://modrinth.com/mod/sodium-extra',
  },
  {
    id: 'LNytGWDc',
    slug: 'create',
    title: 'Create',
    description:
      'Mod công nghệ cơ khí sáng tạo với bánh răng, băng chuyền, tàu hỏa và máy móc tự động hóa sống động.',
    author: 'simibubi',
    source: 'modrinth',
    projectType: 'mod',
    downloads: 31000000,
    follows: 28000,
    categories: ['technology', 'decoration', 'forge', 'neoforge', 'fabric'],
    gameVersions: ['1.21.1', '1.20.1', '1.19.2', '1.18.2'],
    loaders: ['forge', 'neoforge', 'fabric'],
    updatedAt: '2026-11-15T00:00:00.000Z',
    websiteUrl: 'https://modrinth.com/mod/create',
  },
  {
    id: 'HVnmMxH1',
    slug: 'complementary-reimagined',
    title: 'Complementary Shaders - Reimagined',
    description:
      'Gói shader nổi tiếng giữ trọn phong cách Minecraft nhưng thêm ánh sáng, mặt nước và bóng đổ tuyệt đẹp.',
    author: 'EminGT',
    source: 'modrinth',
    projectType: 'shader',
    downloads: 42000000,
    follows: 26000,
    categories: ['iris', 'optifine'],
    gameVersions: ['1.21.11', '1.21.4', '1.21.1', '1.20.4', '1.20.1', '1.19.4', '1.18.2'],
    loaders: ['iris', 'optifine'],
    updatedAt: '2026-12-01T00:00:00.000Z',
    websiteUrl: 'https://modrinth.com/shader/complementary-reimagined',
  },
  {
    id: 'Q1vvjJYV',
    slug: 'bsl-shaders',
    title: 'BSL Shaders',
    description:
      'Shader nhẹ nhàng, màu sắc ấm áp và tùy biến sâu phù hợp cả chụp ảnh lẫn chơi sinh tồn hằng ngày.',
    author: 'CaptTatsu',
    source: 'modrinth',
    projectType: 'shader',
    downloads: 29000000,
    follows: 16500,
    categories: ['iris', 'optifine'],
    gameVersions: ['1.21.11', '1.21.4', '1.21.1', '1.20.4', '1.20.1'],
    loaders: ['iris', 'optifine'],
    updatedAt: '2026-11-20T00:00:00.000Z',
    websiteUrl: 'https://modrinth.com/shader/bsl-shaders',
  },
  {
    id: '50dA9Sha',
    slug: 'fresh-animations',
    title: 'Fresh Animations',
    description:
      'Gói tài nguyên nâng cấp hoạt ảnh sinh vật trong Minecraft mượt mà và biểu cảm hơn.',
    author: 'FreshLX',
    source: 'modrinth',
    projectType: 'resourcepack',
    downloads: 38000000,
    follows: 27000,
    categories: ['mobs', 'decoration'],
    gameVersions: ['1.21.11', '1.21.4', '1.21.1', '1.20.4', '1.20.1'],
    loaders: [],
    updatedAt: '2026-11-25T00:00:00.000Z',
    websiteUrl: 'https://modrinth.com/resourcepack/fresh-animations',
  },
  {
    id: '1KVo5zza',
    slug: 'fabulously-optimized',
    title: 'Fabulously Optimized',
    description:
      'Bộ modpack Fabric tối ưu FPS toàn diện và hỗ trợ đầy đủ tính năng giống OptiFine.',
    author: 'robotkoer',
    source: 'modrinth',
    projectType: 'modpack',
    downloads: 18500000,
    follows: 19000,
    categories: ['optimization', 'fabric'],
    gameVersions: ['1.21.11', '1.21.4', '1.21.1', '1.20.4', '1.20.1'],
    loaders: ['fabric'],
    updatedAt: '2026-12-01T00:00:00.000Z',
    websiteUrl: 'https://modrinth.com/modpack/fabulously-optimized',
  },
];

export function getFallbackModrinthItems(opts: {
  projectType?: ProjectType;
  loader?: string;
  category?: string;
  query?: string;
}): CatalogItem[] {
  const q = (opts.query || '').trim().toLowerCase();
  const typeFiltered = FALLBACK_MODRINTH_ITEMS.filter(
    (item) => !opts.projectType || item.projectType === opts.projectType
  );
  const loaderFiltered =
    opts.projectType === 'mod' && opts.loader && opts.loader !== 'vanilla'
      ? typeFiltered.filter(
          (item) => item.loaders.length === 0 || item.loaders.includes(opts.loader!)
        )
      : typeFiltered;
  const catFiltered = opts.category
    ? loaderFiltered.filter((item) => item.categories.includes(opts.category!))
    : loaderFiltered;
  const queryFiltered = q
    ? catFiltered.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.slug.toLowerCase().includes(q)
      )
    : catFiltered;

  if (queryFiltered.length > 0) return queryFiltered;
  if (catFiltered.length > 0) return catFiltered;
  if (typeFiltered.length > 0) return typeFiltered;
  return FALLBACK_MODRINTH_ITEMS;
}
