export interface CrashDiagnosis {
  id: string;
  severity: 'error' | 'warning' | 'info';
  title: string;
  explanation: string;
  suggestion: string;
  actionType?: 'fix_java' | 'bump_ram' | 'install_mod' | 'remove_mods';
  actionLabel?: string;
  targetJava?: '25' | '21' | '17' | '8';
  modSlug?: string;
  modTitle?: string;
  modKeywords?: string[];
}

const KNOWN_MOD_FIXES: Array<{
  pattern: RegExp;
  slug: string;
  title: string;
  note: string;
}> = [
  {
    pattern: /\bfabric-api\b|\bfabricapi\b|mod\s+'?fabric'?/i,
    slug: 'fabric-api',
    title: 'Fabric API',
    note: 'Thư viện nền tảng bắt buộc cho hầu hết mod Fabric.',
  },
  {
    pattern: /\bindium\b/i,
    slug: 'indium',
    title: 'Indium',
    note: 'Bổ sung API kết xuất giúp các mod tương thích với Sodium.',
  },
  {
    pattern: /\bgeckolib\b/i,
    slug: 'geckolib',
    title: 'GeckoLib',
    note: 'Thư viện hoạt ảnh 3D cho nhiều mod quái, vũ khí và boss.',
  },
  {
    pattern: /\barchitectury\b/i,
    slug: 'architectury-api',
    title: 'Architectury API',
    note: 'Thư viện đa nền tảng dùng chung cho Fabric/Forge/NeoForge.',
  },
  {
    pattern: /\bcloth-config\b|\bclothconfig\b/i,
    slug: 'cloth-config',
    title: 'Cloth Config',
    note: 'Thư viện giao diện cấu hình mod.',
  },
  {
    pattern: /\bplaceholder-api\b/i,
    slug: 'placeholder-api',
    title: 'Placeholder API',
    note: 'Thư viện hiển thị biến/chữ động cho mod giao diện và server.',
  },
  {
    pattern: /\byet_another_config_lib\b|\byacl\b/i,
    slug: 'yacl',
    title: 'YetAnotherConfigLib',
    note: 'Thư viện cấu hình được Zoomify và nhiều mod hiện đại yêu cầu.',
  },
  {
    pattern: /\bfabric-language-kotlin\b/i,
    slug: 'fabric-language-kotlin',
    title: 'Fabric Language Kotlin',
    note: 'Bắt buộc cho các mod viết bằng Kotlin trên Fabric.',
  },
  {
    pattern: /\bferritecore\b|\bferrite-core\b/i,
    slug: 'ferrite-core',
    title: 'FerriteCore',
    note: 'Giảm tiêu thụ RAM để tránh tràn bộ nhớ.',
  },
];

function classVersionToJava(classVer: number): '21' | '17' | '8' | null {
  if (classVer >= 65) return '21';
  if (classVer >= 61) return '17';
  if (classVer === 52) return '8';
  return null;
}

export function analyzeCrashLog(rawLog: string): CrashDiagnosis[] {
  const text = rawLog.trim();
  if (!text) return [];
  const findings: CrashDiagnosis[] = [];
  const seen = new Set<string>();

  const push = (d: CrashDiagnosis) => {
    if (seen.has(d.id)) return;
    seen.add(d.id);
    findings.push(d);
  };

  // 1. Out of Memory
  if (/OutOfMemoryError|Java heap space|GC overhead limit exceeded/i.test(text)) {
    push({
      id: 'oom',
      severity: 'error',
      title: 'Tràn bộ nhớ RAM (OutOfMemoryError)',
      explanation: 'JVM đã dùng hết mức RAM tối đa (-Xmx) được cấp cho Minecraft.',
      suggestion: 'Tăng RAM tối đa thêm khoảng 2 GB và bật FerriteCore để tối ưu bộ nhớ.',
      actionType: 'bump_ram',
      actionLabel: 'Tăng RAM hồ sơ (+2 GB)',
    });
  }

  // 2. Java version mismatch (UnsupportedClassVersionError)
  const classMatch = text.match(/class file version (\d+(?:\.\d+)?)/i);
  if (/UnsupportedClassVersionError|compiled by a more recent version of the Java Runtime/i.test(text)) {
    const verNum = classMatch ? Math.floor(Number(classMatch[1])) : 65;
    const targetJava = classVersionToJava(verNum) || '21';
    push({
      id: 'java-version',
      severity: 'error',
      title: `Sai phiên bản Java (cần Java ${targetJava})`,
      explanation: `Một mod hoặc Minecraft yêu cầu bytecode class version ${verNum}, cao hơn Java bạn đang chạy.`,
      suggestion: `Chuyển JDK mục tiêu sang Java ${targetJava} (khuyến nghị Eclipse Temurin JDK ${targetJava}).`,
      actionType: 'fix_java',
      actionLabel: `Chuyển sang Java ${targetJava}`,
      targetJava,
    });
  }

  // 3. OptiFine + Sodium conflict
  if (/optifine/i.test(text) && /sodium/i.test(text)) {
    push({
      id: 'optifine-sodium',
      severity: 'error',
      title: 'Xung đột giữa OptiFine và Sodium',
      explanation: 'Cả hai mod đều thay thế hệ thống kết xuất đồ họa nên không thể chạy cùng nhau.',
      suggestion: 'Tắt hoặc gỡ OptiFine và chỉ giữ Sodium (kèm Iris nếu bạn cần dùng Shader).',
    });
  }

  // 4. Duplicate mod IDs
  if (/Duplicate mod|found duplicate mods|Multiple mods with the same modid/i.test(text)) {
    push({
      id: 'duplicate-mod',
      severity: 'error',
      title: 'Trùng tệp mod trong thư mục mods/',
      explanation: 'Có ít nhất hai file .jar cùng ID mod (thường do copy đè hai phiên bản khác nhau của cùng một mod).',
      suggestion: 'Kiểm tra danh sách mod, xóa bản cũ hơn và chỉ giữ lại đúng 1 file .jar cho mỗi mod.',
    });
  }

  // 5. Missing dependency checks
  if (/Incompatible mod set|requires.*version|Missing mandatory dependencies|ModResolutionException|Unsatisfied dependency/i.test(text)) {
    let matchedKnown = false;
    for (const item of KNOWN_MOD_FIXES) {
      if (item.pattern.test(text)) {
        matchedKnown = true;
        push({
          id: `missing-${item.slug}`,
          severity: 'error',
          title: `Thiếu thư viện: ${item.title}`,
          explanation: item.note,
          suggestion: `Cài thêm ${item.title} đúng phiên bản Minecraft & loader của hồ sơ.`,
          actionType: 'install_mod',
          actionLabel: `Cài ${item.title}`,
          modSlug: item.slug,
          modTitle: item.title,
        });
      }
    }
    if (!matchedKnown) {
      push({
        id: 'generic-dependency',
        severity: 'error',
        title: 'Thiếu mod phụ thuộc hoặc sai phiên bản mod',
        explanation: 'Trình nạp mod (Fabric/Forge/NeoForge) phát hiện một mod yêu cầu phiên bản khác hoặc thiếu thư viện đi kèm.',
        suggestion: 'Đọc các dòng có từ khóa "requires" hoặc "Missing" trong log để cài đúng thư viện còn thiếu.',
      });
    }
  }

  // 6. Mixin error
  if (/MixinApplyError|MixinTransformerError|Critical injection failure/i.test(text)) {
    push({
      id: 'mixin-error',
      severity: 'error',
      title: 'Lỗi xung đột Mixin giữa các mod',
      explanation: 'Hai hoặc nhiều mod cùng chỉnh sửa một đoạn mã lõi của Minecraft theo cách không tương thích.',
      suggestion: 'Cập nhật toàn bộ mod lên bản mới nhất hoặc tắt lần lượt các mod mới thêm gần đây để khoanh vùng.',
    });
  }

  // 7. GPU / OpenGL / GLFW driver crash
  if (/GLFW error|Pixel format not accelerated|GL_INVALID|EXCEPTION_ACCESS_VIOLATION.*(?:ig7icd|nvoglv|atio6axx|opengl)/i.test(text)) {
    push({
      id: 'gpu-driver',
      severity: 'warning',
      title: 'Lỗi Driver đồ họa / OpenGL',
      explanation: 'Minecraft không thể khởi tạo ngữ cảnh OpenGL ổn định trên card đồ họa hiện tại.',
      suggestion: 'Cập nhật driver Intel/NVIDIA/AMD mới nhất, tắt chế độ toàn màn hình nếu bị văng, hoặc kiểm tra shader.',
    });
  }

  // 8. Ely.by / Authlib / Session error
  if (/authlib-injector|Invalid session|Failed to verify username|ely\.by/i.test(text)) {
    push({
      id: 'auth-session',
      severity: 'warning',
      title: 'Lỗi xác thực tài khoản / Ely.by',
      explanation: 'Phiên đăng nhập không hợp lệ hoặc thiếu tệp authlib-injector.jar khi vào máy chủ.',
      suggestion: 'Nếu dùng Ely.by, đảm bảo authlib-injector.jar nằm cạnh launcher. Nếu chơi server crack, hãy tắt chế độ online.',
    });
  }

  // 9. Shader compile error
  if (/Failed to compile shader|Iris.*shaderpack.*error|OptiFine.*shader/i.test(text)) {
    push({
      id: 'shader-error',
      severity: 'warning',
      title: 'Lỗi biên dịch Shader Pack',
      explanation: 'Gói shader đang chọn không tương thích với phiên bản Iris/Sodium hoặc GPU của bạn.',
      suggestion: 'Thử chuyển sang shader nhẹ hơn (như Complementary hoặc MakeUp UltraFast) và cập nhật Iris.',
    });
  }

  // 10. Loader mismatch (Forge mod dropped into Fabric or vice versa)
  if (/mods\.toml.*missing|fabric\.mod\.json.*missing|is not a valid fabric mod|Mod file.*is for Forge|Requires NeoForge/i.test(text)) {
    push({
      id: 'loader-mismatch',
      severity: 'error',
      title: 'Sai nền tảng Mod Loader (Fabric / Forge / NeoForge)',
      explanation: 'Bạn đã cài nhầm file .jar dành cho Forge/NeoForge vào hồ sơ Fabric (hoặc ngược lại).',
      suggestion: 'Gỡ file mod sai loader và tải lại đúng bản dành cho loader của hồ sơ hiện tại từ Modrinth.',
    });
  }

  // 11. Sodium / Iris mismatch
  if (/Incompatible.*iris.*sodium|Iris requires.*Sodium|sodium-extra.*requires.*sodium/i.test(text)) {
    push({
      id: 'sodium-iris-mismatch',
      severity: 'error',
      title: 'Lệch phiên bản giữa Sodium, Iris và Sodium Extra',
      explanation: 'Các mod đồ họa trong hệ sinh thái Sodium yêu cầu cùng một phiên bản nhánh chính.',
      suggestion: 'Cập nhật đồng bộ Sodium, Iris và Sodium Extra cùng lúc lên bản mới nhất cho phiên bản MC hiện tại.',
    });
  }

  // 12. Corrupted config / options.txt / JSON syntax error
  if (/JsonSyntaxException|MalformedJsonException|Failed to load options|Error parsing config/i.test(text)) {
    push({
      id: 'corrupted-config',
      severity: 'warning',
      title: 'Tệp cấu hình bị hỏng hoặc sai cú pháp JSON',
      explanation: 'Một tệp trong thư mục config/ hoặc options.txt bị lỗi khi ghi (ví dụ tắt nóng game hoặc mất điện).',
      suggestion: 'Mở thư mục .opsidian-client/config/, đổi tên tệp config bị báo lỗi để mod tự tạo lại bản sạch.',
    });
  }

  // 13. Corrupted world / region / level.dat
  if (/Failed to load level data|Corrupt.*NBT|ChunkIOError|RegionFile.*corrupt|level\.dat/i.test(text)) {
    push({
      id: 'corrupted-world',
      severity: 'error',
      title: 'Dữ liệu thế giới (save/NBT) bị hỏng',
      explanation: 'Một tệp chunk hoặc level.dat trong thư mục saves/ không thể giải mã.',
      suggestion: 'Sao lưu ngay thư mục saves/ trước khi thử khôi phục bằng file level.dat_old.',
    });
  }

  // 14. Missing Fabric Rendering / Entity Texture Features
  if (/entity_texture_features|entity_model_features/i.test(text) && !seen.has('missing-entity_texture_features')) {
    push({
      id: 'missing-etf',
      severity: 'warning',
      title: 'Thiếu Entity Texture Features (ETF) hoặc EMF',
      explanation: 'Gói tài nguyên/mod mô hình thực thể cần thư viện ETF để hiển thị texture tùy chỉnh.',
      suggestion: 'Cài Entity Texture Features tương thích phiên bản Minecraft hiện tại.',
      actionType: 'install_mod',
      actionLabel: 'Cài ETF',
      modSlug: 'entitytexturefeatures',
      modTitle: 'Entity Texture Features',
    });
  }

  // 15. Fabric mod version mismatch (e.g. 1.21.4 mods loaded on MC 1.21.11)
  const mcLoadMatch = text.match(/Loading Minecraft\s+(1\.21\.(\d+))/i);
  if (mcLoadMatch) {
    const mcVersion = mcLoadMatch[1];
    const mcPatch = Number(mcLoadMatch[2]);
    if (mcPatch >= 10) {
      const outdatedMods: string[] = [];
      const seenModNames = new Set<string>();
      const modLineRe = /^\s*[-|\\\s]+([a-z0-9_.-]+)\s+([^\s]*(?:\+|mc)1\.21\.([0-8])(?:[^\d]|$)[^\s]*)/gim;
      let match: RegExpExecArray | null;
      while ((match = modLineRe.exec(text)) !== null) {
        const modName = match[1].toLowerCase();
        const modVer = match[2];
        if (
          modName.startsWith('fabric-') ||
          modName === 'fabricloader' ||
          modName === 'minecraft' ||
          modName === 'java' ||
          seenModNames.has(modName)
        ) {
          continue;
        }
        seenModNames.add(modName);
        outdatedMods.push(`${modName} (${modVer})`);
      }
      if (outdatedMods.length > 0) {
        const keywords = Array.from(seenModNames);
        push({
          id: 'outdated-fabric-mods',
          severity: 'error',
          title: `Phát hiện ${outdatedMods.length} mod cũ không đúng bản Minecraft ${mcVersion}`,
          explanation: `Log cho thấy hồ sơ đang chạy Minecraft ${mcVersion} nhưng vẫn nạp mod cũ: ${outdatedMods.slice(0, 6).join(', ')}. Mod cũ (đặc biệt bản 1.21.4) rất dễ gây xung đột Mixin hoặc văng game ngay lúc khởi động.`,
          suggestion: 'Gỡ hoặc cập nhật đúng phiên bản Minecraft hiện tại trên Modrinth trước khi bấm PLAY lại.',
          actionType: 'remove_mods',
          actionLabel: 'Gỡ mod lỗi phiên bản',
          modKeywords: keywords,
        });
      }
    }
  }

  // 16. Sodium / Iris missing class or force-disabled Mixin rules
  const forceDisabledMatch = text.match(/Force-disabling mixin '([^']+)' as rule '[^']*' \(added by mods \[([^\]]+)\]\)/i);
  const sodiumClassErr = text.match(/Error loading class:\s*(net\/caffeinemc\/mods\/sodium\/[^\s]+)\s*\(([^)]+)\)/i);
  if (forceDisabledMatch || sodiumClassErr) {
    const culpritMods = forceDisabledMatch
      ? forceDisabledMatch[2].split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
      : [];
    const hasIrisCulprit = culpritMods.includes('iris') || /\biris\b/i.test(text);
    const details: string[] = [];
    if (sodiumClassErr) {
      details.push(`thiếu lớp ${sodiumClassErr[1].split('/').pop()} (${sodiumClassErr[2]})`);
    }
    if (forceDisabledMatch) {
      details.push(`Mixin '${forceDisabledMatch[1]}' bị vô hiệu bởi [${forceDisabledMatch[2]}]`);
    }
    push({
      id: 'sodium-mixin-conflict',
      severity: 'error',
      title: 'Xung đột Mixin giữa Sodium và Iris / mod cũ',
      explanation: `Trình nạp ghi nhận ${details.join(' và ')}. Thường xảy ra khi phiên bản Iris hoặc mod đồ họa lệch bản với Sodium hiện tại.`,
      suggestion: hasIrisCulprit
        ? 'Nếu không dùng Shader (hoặc đang dùng GPU tích hợp đời cũ / 2GB RAM), hãy gỡ Iris để game chạy ổn định với Sodium.'
        : 'Cập nhật đồng bộ Sodium và các mod đồ họa lên bản mới nhất cho phiên bản MC hiện tại.',
      actionType: hasIrisCulprit ? 'remove_mods' : undefined,
      actionLabel: hasIrisCulprit ? 'Gỡ Iris' : undefined,
      modKeywords: hasIrisCulprit ? ['iris'] : undefined,
    });
  }

  // 17. Legacy Intel HD Graphics driver workaround warning (Sodium)
  if (/INTEL_DEPTH_BUFFER_COMPARISON_UNRELIABLE|Intel\(R\)\s*HD Graphics\s*(2000|2500|3000|4000)\b|ig7icd(?:64|32)\.dll|upgrading your graphics driver/i.test(text)) {
    const gpuMatch = text.match(/Intel\(R\)\s*HD Graphics\s*(2000|2500|3000|4000)/i);
    const hasIrisInLog = /\biris\b/i.test(text);
    push({
      id: 'intel-hd-workaround',
      severity: 'warning',
      title: gpuMatch
        ? `Cảnh báo driver Intel HD Graphics ${gpuMatch[1]} đời cũ`
        : 'Cảnh báo tương thích Driver đồ họa (Intel / OpenGL)',
      explanation:
        'Sodium phát hiện lỗi/hạn chế driver OpenGL trên GPU tích hợp đời cũ (như INTEL_DEPTH_BUFFER_COMPARISON_UNRELIABLE). Khi đi cùng Iris Shader hoặc thiếu RAM, game dễ bị văng hoặc treo khi khởi tạo hình ảnh.',
      suggestion:
        'Cập nhật driver đồ họa Intel mới nhất nếu có, và gỡ Iris (nếu không chạy Shader) để giảm tải cho GPU & RAM.',
      actionType: hasIrisInLog ? 'remove_mods' : undefined,
      actionLabel: hasIrisInLog ? 'Gỡ Iris' : undefined,
      modKeywords: hasIrisInLog ? ['iris'] : undefined,
    });
  }

  // 18. ModernFix + ThreadTweak conflict or abrupt stop right after ThreadTweak / MixinExtras
  const hasThreadTweak = /threadtweak/i.test(text);
  const hasModernFix = /modernfix/i.test(text);
  const threadPriorityConflict = /mixin\.perf\.thread_priorities/i.test(text);
  if ((hasThreadTweak && hasModernFix) || threadPriorityConflict) {
    push({
      id: 'threadtweak-modernfix',
      severity: 'warning',
      title: 'Xung đột giữa ThreadTweak và ModernFix',
      explanation: 'Cả ThreadTweak và ModernFix đều can thiệp quyền ưu tiên luồng (thread_priorities) và khởi tạo sớm của Minecraft.',
      suggestion: 'Giữ lại một trong hai hoặc cập nhật ModernFix lên đúng bản Minecraft hiện tại (không dùng bản 1.21.4 trên 1.21.11).',
      actionType: 'remove_mods',
      actionLabel: 'Gỡ ThreadTweak',
      modKeywords: ['threadtweak'],
    });
  }

  // 19. Generic Java bytecode/API crash or silent native exit code
  if (
    !seen.has('sodium-mixin-conflict') &&
    /NoClassDefFoundError|ClassNotFoundException|NoSuchMethodError|NoSuchFieldError|IncompatibleClassChangeError/i.test(text)
  ) {
    push({
      id: 'api-mismatch',
      severity: 'error',
      title: 'Lỗi không tìm thấy lớp/hàm (lệch phiên bản mod hoặc thư viện)',
      explanation: 'Một mod đang gọi đến lớp hoặc hàm không tồn tại trong phiên bản Minecraft / Fabric API / Sodium hiện tại.',
      suggestion: 'Kiểm tra và gỡ mod vừa thêm gần nhất hoặc cập nhật toàn bộ thư viện về đúng bản Minecraft của hồ sơ.',
    });
  }

  if (/(?:exit code|mã lỗi)\s*(?:-1073741819|0xC0000005|-1\b|1\b)|EXCEPTION_ACCESS_VIOLATION/i.test(text)) {
    push({
      id: 'native-exit',
      severity: 'error',
      title: 'Game bị dừng đột ngột (Native crash / Exit code)',
      explanation: 'JVM hoặc thư viện đồ họa (OpenGL/GLFW) bị hệ điều hành đóng đột ngột (thường do driver GPU cũ, xung đột shader/Iris hoặc hết bộ nhớ).',
      suggestion: 'Thử gỡ Iris, đảm bảo không có mod cũ (1.21.4 trên 1.21.11) và kiểm tra thêm file crash-reports/ hoặc hs_err_pid*.log.',
    });
  }

  // 19b. ImmediatelyFast / Remove Reloading Screen (RRLS) black loading screen crash on Intel HD GPUs
  if (/immediatelyfast|\brrls\b|remove-reloading-screen|reloadingscreen/i.test(text)) {
    const culprits: string[] = [];
    if (/immediatelyfast/i.test(text)) culprits.push('immediatelyfast');
    if (/\brrls\b|remove-reloading-screen|reloadingscreen/i.test(text)) culprits.push('rrls');
    push({
      id: 'loading-screen-crash',
      severity: 'warning',
      title: `Nguy cơ văng ngay khi xong màn hình chờ (${culprits.join(', ')})`,
      explanation:
        'Trên GPU tích hợp Intel HD đời cũ (như HD 4000) hoặc máy 2GB RAM, ImmediatelyFast / RRLS rất dễ gây màn hình chờ đen rồi văng game ngay khi chuyển sang màn hình chính (TitleScreen).',
      suggestion:
        'Gỡ ImmediatelyFast / RRLS để game nạp giao diện gốc ổn định cùng Sodium và Lithium.',
      actionType: 'remove_mods',
      actionLabel: `Gỡ ${culprits.join(' & ')}`,
      modKeywords: culprits,
    });
  }

  // 20. Log appears truncated right during early Fabric/Mixin startup
  const tailLines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const lastLine = tailLines[tailLines.length - 1] || '';
  if (
    findings.length === 0 &&
    /Loading Minecraft|ThreadTweak config initialized|Initializing MixinExtras/i.test(text) &&
    !/Stopping!|Minecraft has crashed|---- Minecraft Crash Report ----/i.test(text)
  ) {
    push({
      id: 'truncated-startup-log',
      severity: 'warning',
      title: 'Log dừng giữa chừng lúc khởi động (chưa có stacktrace lỗi)',
      explanation: `Dòng cuối cùng được ghi nhận là: "${lastLine.slice(0, 120)}". Game có thể đã bị văng im lặng (native crash / thiếu RAM / driver GPU) ngay trước khi kịp tạo báo cáo lỗi.`,
      suggestion: 'Kiểm tra thêm file mới nhất trong %appdata%\\.opsidian-client\\crash-reports\\ hoặc %appdata%\\.opsidian-client\\logs\\opsidian-launch.log (hoặc file hs_err_pid*.log nếu có).',
    });
  }

  // Fallback if no known signature matched
  if (findings.length === 0) {
    push({
      id: 'unknown-crash',
      severity: 'info',
      title: 'Chưa phát hiện mẫu lỗi phổ biến',
      explanation: 'Log bạn dán không khớp với các mẫu lỗi RAM, Java, Mixin, phụ thuộc mod hoặc driver quen thuộc.',
      suggestion: 'Hãy thử dán đầy đủ phần "Description:" và "Stacktrace" từ file crash-reports/ hoặc latest.log.',
    });
  }

  return findings;
}
