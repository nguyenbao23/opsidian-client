export interface CrashDiagnosis {
  id: string;
  severity: 'error' | 'warning' | 'info';
  title: string;
  explanation: string;
  suggestion: string;
  actionType?: 'fix_java' | 'bump_ram' | 'install_mod';
  actionLabel?: string;
  targetJava?: '25' | '21' | '17' | '8';
  modSlug?: string;
  modTitle?: string;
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
