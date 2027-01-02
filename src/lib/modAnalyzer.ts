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

  // 6. RAM health check (2 GB RAM mode supported cleanly)
  if (instance.ramMb < 1536) {
    issues.push({
      id: 'low-ram',
      severity: 'warning',
      title: `RAM ${instance.ramMb} MB quá thấp để chạy ổn định`,
      description: 'Khuyến nghị đặt tối thiểu 2048 MB (2 GB) kết hợp chế độ Siêu nhẹ 2GB RAM để tránh lỗi tràn bộ nhớ (OutOfMemory).',
    });
  } else if (instance.ramMb <= 2560 && enabledMods.length >= 12) {
    const missingModernFix = !hasSlugOrTitle('modernfix', 'modernfix');
    issues.push({
      id: 'low-ram-optimized',
      severity: 'info',
      title: `Chế độ 2GB RAM đang bật (${instance.ramMb} MB · ${enabledMods.length} mod)`,
      description: missingModernFix
        ? 'Opsidian tự áp dụng cờ JVM 4M region, giảm render distance và bỏ qua mod nặng RAM (C2ME/VMP). Cài thêm ModernFix sẽ giúp 2GB RAM mượt hơn nữa.'
        : 'Opsidian tự áp dụng cờ JVM siêu nhẹ (-Xms512M, region 4M, gộp chuỗi), tối ưu options.txt và bỏ qua mod nặng RAM (C2ME/VMP) để chạy mượt trên 2GB.',
      ...(missingModernFix
        ? {
            actionType: 'install_mod' as const,
            actionLabel: 'Cài ModernFix',
            modSlug: 'modernfix',
            modTitle: 'ModernFix',
          }
        : {}),
    });
  }

  return issues;
}
