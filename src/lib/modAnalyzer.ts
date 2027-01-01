import type {
  JavaSettings,
  MinecraftInstance,
} from '../types';
import { getSuggestedJavaTarget } from './constants';

export interface ModHealthIssue {
  id: string;
  severity: 'warning' | 'info' | 'error';
  title: string;
  description: string;
  actionType?: 'install_mod' | 'fix_java';
  actionLabel?: string;
  modSlug?: string;
  modTitle?: string;
  targetJava?: '25' | '21' | '17' | '8';
}

export function analyzeInstanceHealth(
  instance: MinecraftInstance,
  javaSettings: JavaSettings
): ModHealthIssue[] {
  const issues: ModHealthIssue[] = [];
  const enabledMods = instance.mods.filter((m) => m.enabled);
  const slugs = new Set(enabledMods.map((m) => m.slug.toLowerCase()));
  const titles = new Set(enabledMods.map((m) => m.title.toLowerCase()));

  const hasSlugOrTitle = (slug: string, keyword: string) =>
    slugs.has(slug) || Array.from(titles).some((t) => t.includes(keyword));

  // 1. Java version compatibility check
  const recommendedJava = getSuggestedJavaTarget(instance.mcVersion);
  if (javaSettings.javaTarget !== recommendedJava) {
    issues.push({
      id: 'java-mismatch',
      severity: 'warning',
      title: `Nên dùng Java ${recommendedJava} cho MC ${instance.mcVersion}`,
      description: `Hồ sơ đang chọn Java ${javaSettings.javaTarget}. Đổi sang Java ${recommendedJava} giúp tránh lỗi khởi động và tối ưu FPS tốt hơn.`,
      actionType: 'fix_java',
      actionLabel: `Chuyển sang Java ${recommendedJava}`,
      targetJava: recommendedJava,
    });
  }

  // 2. Fabric API check
  if (
    instance.loader === 'fabric' &&
    enabledMods.length > 0 &&
    !hasSlugOrTitle('fabric-api', 'fabric api')
  ) {
    issues.push({
      id: 'missing-fabric-api',
      severity: 'warning',
      title: 'Thiếu Fabric API',
      description:
        'Đa số mod Fabric (như Sodium extras, Lithium, Iris, Zoomify) cần Fabric API để chạy ổn định.',
      actionType: 'install_mod',
      actionLabel: 'Cài Fabric API',
      modSlug: 'fabric-api',
      modTitle: 'Fabric API',
    });
  }

  // 3. Sodium + Indium compatibility for MC 1.20.x - 1.21.0
  const hasSodium = hasSlugOrTitle('sodium', 'sodium');
  const hasIndium = hasSlugOrTitle('indium', 'indium');
  const needsIndium = /^1\.20(\.|$)|^1\.19(\.|$)|^1\.21$/.test(instance.mcVersion);
  if (instance.loader === 'fabric' && hasSodium && needsIndium && !hasIndium) {
    issues.push({
      id: 'missing-indium',
      severity: 'info',
      title: 'Gợi ý cài thêm Indium cho Sodium',
      description:
        'Trên phiên bản này, Indium giúp các mod kết cấu và shader tương thích hoàn hảo với Sodium.',
      actionType: 'install_mod',
      actionLabel: 'Cài Indium',
      modSlug: 'indium',
      modTitle: 'Indium',
    });
  }

  // 4. OptiFine + Sodium conflict
  const hasOptiFine = Array.from(titles).some((t) => t.includes('optifine'));
  if (hasSodium && hasOptiFine) {
    issues.push({
      id: 'conflict-sodium-optifine',
      severity: 'error',
      title: 'Xung đột Sodium và OptiFine',
      description:
        'Hai mod này không thể chạy chung. Hãy tắt OptiFine và giữ Sodium (cùng Iris nếu dùng shader) để đạt FPS cao nhất.',
    });
  }

  // 5. FerriteCore RAM suggestion when >= 6 mods
  if (enabledMods.length >= 6 && !hasSlugOrTitle('ferrite-core', 'ferrite')) {
    issues.push({
      id: 'recommend-ferrite',
      severity: 'info',
      title: 'Nên thêm FerriteCore để tiết kiệm RAM',
      description:
        'Gói mod của bạn có từ 6 mod trở lên; FerriteCore có thể giảm 30–45% mức tiêu thụ bộ nhớ.',
      actionType: 'install_mod',
      actionLabel: 'Cài FerriteCore',
      modSlug: 'ferrite-core',
      modTitle: 'FerriteCore',
    });
  }

  // 6. Low RAM warning for modded builds
  if (enabledMods.length >= 12 && instance.ramMb < 4096) {
    issues.push({
      id: 'low-ram',
      severity: 'warning',
      title: `RAM ${instance.ramMb} MB hơi thấp cho ${enabledMods.length} mod`,
      description: 'Khuyến nghị tăng tối thiểu lên 4096 MB (4 GB) để tránh khựng hình do GC chạy liên tục.',
    });
  }

  return issues;
}
