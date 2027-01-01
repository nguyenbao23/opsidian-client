export interface ExportFpsConfig {
  profile: string;
  renderDistance: number;
  simulationDistance: number;
  entityDistanceScaling: number;
  maxFps: number;
  vsync: boolean;
  graphicsMode: string;
  clouds: string;
  particles: string;
  smoothLighting: boolean;
  entityShadows: boolean;
  biomeBlendRadius: number;
  mipmapLevels: number;
  fov: number;
  useElyAuthlib?: boolean;
  chunkUpdateMode?: string;
  blockEntityDistance?: number;
  weatherEffects?: boolean;
  vignette?: boolean;
  smartAnimations?: boolean;
  terrainAnimated?: boolean;
  waterAnimated?: boolean;
  fireAnimated?: boolean;
  fogDisabled?: boolean;
  disableAdvancementsToast?: boolean;
  lowLatencyAudio?: boolean;
}

export interface ExportAccountInfo {
  username: string;
  uuid: string;
  type: 'crack' | 'elyby';
}

export interface ExportInstancePayload {
  name: string;
  description: string;
  mcVersion: string;
  loader: string;
  loaderVersion: string;
  ramMb: number;
  minRamMb: number;
  javaPath: string;
  javaTarget: string;
  username: string;
  accountType?: 'crack' | 'elyby';
  accountUuid?: string;
  accounts?: ExportAccountInfo[];
  resolutionWidth: number;
  resolutionHeight: number;
  fullscreen: boolean;
  jvmArgs: string[];
  fpsConfig?: ExportFpsConfig;
  mods: Array<{
    projectId: string;
    slug: string;
    title: string;
    source: string;
    projectType: string;
    versionId: string;
    versionNumber: string;
    fileName: string;
    downloadUrl: string;
    fileSize: number;
    sha1?: string;
    sha512?: string;
    websiteUrl?: string;
    enabled: boolean;
  }>;
}

export function sanitizeFileName(raw: string, fallback = 'mod.jar'): string {
  const base = raw.split(/[\\/]/).pop() || fallback;
  const cleaned = base
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/\.{2,}/g, '.')
    .replace(/^\.+/, '');
  if (!cleaned) return fallback;
  return cleaned.slice(0, 120);
}

export function escapeJavaString(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r/g, '')
    .replace(/\n/g, ' ');
}

function escapeShellSingle(value: string): string {
  return `'${value.replace(/'/g, "'\\''")}'`;
}

function escapePowerShellSingle(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

function escapeBatchValue(value: string): string {
  return value.replace(/[&|<>^%"\r\n]/g, '');
}

export function buildMinecraftOptionsTxt(fps?: ExportFpsConfig): string {
  const cfg = fps || {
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
  };
  const graphicsCode = cfg.graphicsMode === 'fabulous' ? 2 : cfg.graphicsMode === 'fancy' ? 1 : 0;
  const particlesCode = cfg.particles === 'all' ? 0 : cfg.particles === 'decreased' ? 1 : 2;
  const cloudsCode = cfg.clouds === 'fancy' ? 'true' : cfg.clouds === 'fast' ? 'fast' : 'false';
  const fovValue = Math.max(-1, Math.min(1, (cfg.fov - 70) / 40));

  const chunkCode =
    cfg.chunkUpdateMode === 'vanilla'
      ? 2
      : cfg.chunkUpdateMode === 'semi'
        ? 1
        : 0;
  const extended = fps as ExportFpsConfig | undefined;

  return `# Opsidian Client — Optimized options.txt (${cfg.profile})
renderDistance:${Math.max(2, Math.min(32, Math.round(cfg.renderDistance)))}
simulationDistance:${Math.max(5, Math.min(32, Math.round(cfg.simulationDistance)))}
entityDistanceScaling:${Math.max(0.5, Math.min(5, Number(cfg.entityDistanceScaling) || 0.75)).toFixed(2)}
maxFps:${Math.max(30, Math.min(260, Math.round(cfg.maxFps)))}
enableVsync:${Boolean(cfg.vsync)}
graphicsMode:${graphicsCode}
renderClouds:${cloudsCode}
particles:${particlesCode}
ao:${Boolean(cfg.smoothLighting)}
entityShadows:${Boolean(cfg.entityShadows)}
biomeBlendRadius:${Math.max(0, Math.min(7, Math.round(cfg.biomeBlendRadius)))}
mipmapLevels:${Math.max(0, Math.min(4, Math.round(cfg.mipmapLevels)))}
fov:${fovValue.toFixed(2)}
prioritizeChunkUpdates:${chunkCode}
pauseOnLostFocus:false
maxAnisotropyBit:1
useVbo:true
vignette:${extended?.vignette ?? false}
fancyWeather:${extended?.weatherEffects ?? false}
fog:${extended?.fogDisabled ? 'off' : 'on'}
smartAnimations:${extended?.smartAnimations ?? true}
terrainAnimated:${extended?.terrainAnimated ?? false}
waterAnimated:${extended?.waterAnimated ?? true}
fireAnimated:${extended?.fireAnimated ?? true}
blockEntityDistanceScaling:${Math.max(0.25, Math.min(2, Number(extended?.blockEntityDistance) || 0.5)).toFixed(2)}
showNowPlayingToast:${!(extended?.disableAdvancementsToast ?? true)}
directionalAudio:${!(extended?.lowLatencyAudio ?? true)}
`;
}

export function buildJavaLauncherSource(payload: ExportInstancePayload): string {
  const safeName = escapeJavaString(payload.name);
  const safeVersion = escapeJavaString(payload.mcVersion);
  const safeLoader = escapeJavaString(payload.loader);
  const safeLoaderVer = escapeJavaString(payload.loaderVersion);
  const safeUser = escapeJavaString(payload.username || 'OpsidianPlayer');
  const safeAccType = escapeJavaString(payload.accountType || 'crack');
  const safeUuid = escapeJavaString(payload.accountUuid || '');
  const safeJavaTarget = escapeJavaString(payload.javaTarget || '21');
  const safeJvmFlags = payload.jvmArgs.map((a) => `"${escapeJavaString(a)}"`).join(', ');
  const enabledMods = payload.mods.filter((m) => m.enabled);
  const useElyAgent = Boolean(payload.accountType === 'elyby' || payload.fpsConfig?.useElyAuthlib);

  return `import javax.swing.*;
import javax.swing.border.EmptyBorder;
import java.awt.*;
import java.io.*;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.time.Duration;
import java.util.*;
import java.util.List;

/**
 * OpsidianClient — Trình khởi chạy Minecraft Java Client tối ưu FPS
 * Hỗ trợ: Tài khoản Crack (Offline) & Ely.by (authlib-injector)
 * Biên dịch & chạy: javac -encoding UTF-8 OpsidianClient.java && java OpsidianClient
 */
public class OpsidianClient extends JFrame {
    private static final String PROFILE_NAME = "${safeName}";
    private static final String MC_VERSION = "${safeVersion}";
    private static final String MOD_LOADER = "${safeLoader}";
    private static final String LOADER_VERSION = "${safeLoaderVer}";
    private static final String DEFAULT_USER = "${safeUser}";
    private static final String DEFAULT_ACCOUNT_TYPE = "${safeAccType}";
    private static final String DEFAULT_UUID = "${safeUuid}";
    private static final String JAVA_TARGET = "${safeJavaTarget}";
    private static final boolean ELY_AGENT = ${useElyAgent};
    private static final int RAM_MIN_MB = ${Math.max(512, Math.min(payload.minRamMb, 32768))};
    private static final int RAM_MAX_MB = ${Math.max(512, Math.min(payload.ramMb, 32768))};
    private static final int RES_WIDTH = ${Math.max(640, Math.min(payload.resolutionWidth, 7680))};
    private static final int RES_HEIGHT = ${Math.max(480, Math.min(payload.resolutionHeight, 4320))};
    private static final boolean FULLSCREEN = ${Boolean(payload.fullscreen)};
    private static final String[] JVM_FLAGS = new String[] { ${safeJvmFlags} };
    private static final int MOD_COUNT = ${enabledMods.length};

    private static final Set<String> ALLOWED_HOSTS = Set.of(
        "cdn.modrinth.com",
        "edge.forgecdn.net",
        "mediafilez.forgecdn.net",
        "media.forgecdn.net",
        "launchermeta.mojang.com",
        "piston-meta.mojang.com",
        "authserver.ely.by"
    );

    private final Color bgVoid = new Color(7, 9, 11);
    private final Color bgSurface = new Color(15, 19, 23);
    private final Color borderCol = new Color(34, 41, 51);
    private final Color emerald = new Color(16, 185, 129);
    private final Color violet = new Color(139, 92, 246);
    private final Color textPrimary = new Color(240, 244, 243);
    private final Color textMuted = new Color(148, 163, 168);

    private final JTextArea logArea = new JTextArea();
    private final JTextField userField = new JTextField(DEFAULT_USER);
    private final JComboBox<String> accountTypeBox = new JComboBox<>(new String[] { "Crack (Offline)", "Ely.by" });
    private final JButton downloadModsBtn = new JButton("Tải toàn bộ Mod");
    private final JButton checkJavaBtn = new JButton("Kiểm tra Java");
    private final JButton applyFpsBtn = new JButton("Áp dụng options.txt FPS");
    private final JButton launchBtn = new JButton("Chơi ngay");

    private final HttpClient http = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(15))
        .followRedirects(HttpClient.Redirect.NEVER)
        .build();

    public OpsidianClient() {
        super("Opsidian Client — " + PROFILE_NAME);
        setDefaultCloseOperation(WindowConstants.EXIT_ON_CLOSE);
        setSize(900, 590);
        setMinimumSize(new Dimension(740, 500));
        setLocationRelativeTo(null);
        getContentPane().setBackground(bgVoid);
        setLayout(new BorderLayout());

        if ("elyby".equalsIgnoreCase(DEFAULT_ACCOUNT_TYPE)) {
            accountTypeBox.setSelectedIndex(1);
        }

        JPanel root = new JPanel(new BorderLayout(16, 16));
        root.setBackground(bgVoid);
        root.setBorder(new EmptyBorder(24, 24, 24, 24));

        JPanel header = new JPanel(new BorderLayout(12, 6));
        header.setBackground(bgVoid);
        JLabel title = new JLabel("OPSIDIAN CLIENT  ·  " + PROFILE_NAME);
        title.setForeground(textPrimary);
        title.setFont(new Font("SansSerif", Font.BOLD, 24));
        JLabel subtitle = new JLabel(
            "Minecraft " + MC_VERSION + "  ·  " + MOD_LOADER.toUpperCase()
                + (LOADER_VERSION.isEmpty() ? "" : " " + LOADER_VERSION)
                + "  ·  RAM " + RAM_MIN_MB + "MB–" + RAM_MAX_MB + "MB"
                + "  ·  " + MOD_COUNT + " mod"
        );
        subtitle.setForeground(textMuted);
        subtitle.setFont(new Font("SansSerif", Font.PLAIN, 13));
        header.add(title, BorderLayout.NORTH);
        header.add(subtitle, BorderLayout.SOUTH);
        root.add(header, BorderLayout.NORTH);

        JPanel controls = new JPanel(new FlowLayout(FlowLayout.LEFT, 10, 8));
        controls.setBackground(bgSurface);
        controls.setBorder(BorderFactory.createCompoundBorder(
            BorderFactory.createLineBorder(borderCol, 1),
            new EmptyBorder(10, 12, 10, 12)
        ));

        JLabel userLbl = new JLabel("Tài khoản:");
        userLbl.setForeground(textMuted);
        userField.setPreferredSize(new Dimension(140, 34));
        userField.setBackground(bgVoid);
        userField.setForeground(textPrimary);
        userField.setCaretColor(emerald);
        userField.setBorder(BorderFactory.createCompoundBorder(
            BorderFactory.createLineBorder(borderCol, 1),
            new EmptyBorder(4, 8, 4, 8)
        ));

        accountTypeBox.setBackground(bgVoid);
        accountTypeBox.setForeground(textPrimary);
        accountTypeBox.setPreferredSize(new Dimension(130, 34));

        styleButton(launchBtn, emerald, new Color(6, 20, 15), true);
        styleButton(downloadModsBtn, new Color(25, 32, 40), textPrimary, false);
        styleButton(applyFpsBtn, violet, Color.WHITE, false);
        styleButton(checkJavaBtn, new Color(25, 32, 40), textPrimary, false);

        controls.add(userLbl);
        controls.add(userField);
        controls.add(accountTypeBox);
        controls.add(downloadModsBtn);
        controls.add(applyFpsBtn);
        controls.add(checkJavaBtn);
        controls.add(launchBtn);

        logArea.setEditable(false);
        logArea.setBackground(bgSurface);
        logArea.setForeground(new Color(218, 228, 232));
        logArea.setFont(new Font("Monospaced", Font.PLAIN, 12));
        logArea.setBorder(new EmptyBorder(12, 12, 12, 12));
        JScrollPane scroll = new JScrollPane(logArea);
        scroll.setBorder(BorderFactory.createLineBorder(borderCol, 1));
        scroll.getViewport().setBackground(bgSurface);

        JPanel center = new JPanel(new BorderLayout(12, 12));
        center.setBackground(bgVoid);
        center.add(controls, BorderLayout.NORTH);
        center.add(scroll, BorderLayout.CENTER);
        root.add(center, BorderLayout.CENTER);

        add(root, BorderLayout.CENTER);

        downloadModsBtn.addActionListener(e -> runAsync(this::downloadAllMods));
        checkJavaBtn.addActionListener(e -> runAsync(this::checkJavaAndMojang));
        applyFpsBtn.addActionListener(e -> runAsync(this::applyOptionsTxt));
        launchBtn.addActionListener(e -> runAsync(this::prepareLaunch));

        appendLog("Chào mừng tới Opsidian Client!");
        appendLog("Hồ sơ: " + PROFILE_NAME + " | Minecraft " + MC_VERSION + " (" + MOD_LOADER + ")");
        appendLog("Tài khoản mặc định: " + DEFAULT_USER + " (" + DEFAULT_ACCOUNT_TYPE.toUpperCase() + ")");
        appendLog("Java khuyến nghị: Java " + JAVA_TARGET);
        appendLog("Nhấn 'Tải toàn bộ Mod' để đồng bộ file .jar vào ./mods/ trước khi khởi chạy.");
    }

    private void styleButton(JButton btn, Color bg, Color fg, boolean bold) {
        btn.setBackground(bg);
        btn.setForeground(fg);
        btn.setFocusPainted(false);
        btn.setOpaque(true);
        btn.setBorderPainted(false);
        btn.setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
        btn.setFont(new Font("SansSerif", bold ? Font.BOLD : Font.PLAIN, 12));
        btn.setBorder(new EmptyBorder(8, 13, 8, 13));
    }

    private void appendLog(String line) {
        SwingUtilities.invokeLater(() -> {
            logArea.append(line + "\\n");
            logArea.setCaretPosition(logArea.getDocument().getLength());
        });
    }

    private void runAsync(Runnable task) {
        new Thread(task, "opsidian-worker").start();
    }

    private void applyOptionsTxt() {
        Path src = Paths.get("options.txt");
        if (!Files.exists(src)) {
            appendLog("Không tìm thấy file options.txt trong thư mục Opsidian.");
            return;
        }
        String userHome = System.getProperty("user.home");
        String os = System.getProperty("os.name").toLowerCase(Locale.ROOT);
        Path mcDir = os.contains("win")
            ? Paths.get(System.getenv().getOrDefault("APPDATA", userHome), ".minecraft")
            : os.contains("mac")
                ? Paths.get(userHome, "Library", "Application Support", "minecraft")
                : Paths.get(userHome, ".minecraft");
        try {
            Files.createDirectories(mcDir);
            Path dest = mcDir.resolve("options.txt");
            Files.copy(src, dest, StandardCopyOption.REPLACE_EXISTING);
            appendLog("Đã áp dụng cấu hình tối ưu FPS -> " + dest.toAbsolutePath());
        } catch (IOException ex) {
            appendLog("Không thể sao chép options.txt: " + ex.getMessage());
        }
    }

    private void checkJavaAndMojang() {
        appendLog("\\n--- Kiểm tra Java & Mojang ---");
        appendLog("Java hiện tại: " + System.getProperty("java.version") + " (" + System.getProperty("java.vendor") + ")");
        appendLog("Hệ điều hành: " + System.getProperty("os.name") + " " + System.getProperty("os.arch"));
        try {
            HttpRequest req = HttpRequest.newBuilder(URI.create("https://launchermeta.mojang.com/mc/game/version_manifest_v2.json"))
                .timeout(Duration.ofSeconds(15))
                .GET()
                .build();
            HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() == 200) {
                boolean found = res.body().contains("\\"id\\": \\"" + MC_VERSION + "\\"")
                    || res.body().contains("\\"id\\":\\"" + MC_VERSION + "\\"");
                appendLog("Mojang API: OK (" + (found ? "Đã xác nhận " + MC_VERSION : "Chưa thấy " + MC_VERSION) + ")");
            } else {
                appendLog("Mojang API trả về mã HTTP " + res.statusCode());
            }
        } catch (Exception ex) {
            appendLog("Lỗi kết nối Mojang API: " + ex.getMessage());
        }
    }

    private boolean isAllowedUri(URI uri) {
        if (!"https".equalsIgnoreCase(uri.getScheme())) return false;
        if (uri.getHost() == null) return false;
        return ALLOWED_HOSTS.contains(uri.getHost().toLowerCase(Locale.ROOT));
    }

    private HttpResponse<InputStream> fetchAllowlisted(String urlStr, int hops) throws Exception {
        if (hops > 4) throw new IOException("Quá nhiều chuyển hướng HTTP");
        URI uri = URI.create(urlStr);
        if (!isAllowedUri(uri)) {
            throw new SecurityException("Tên miền ngoài danh sách cho phép: " + uri.getHost());
        }
        HttpRequest req = HttpRequest.newBuilder(uri)
            .header("User-Agent", "OpsidianClient/2.0.0")
            .timeout(Duration.ofSeconds(30))
            .GET()
            .build();
        HttpResponse<InputStream> res = http.send(req, HttpResponse.BodyHandlers.ofInputStream());
        int code = res.statusCode();
        if (code == 301 || code == 302 || code == 303 || code == 307 || code == 308) {
            String next = res.headers().firstValue("Location").orElse("");
            res.body().close();
            if (next.isEmpty()) throw new IOException("Thiếu Location header");
            return fetchAllowlisted(uri.resolve(next).toString(), hops + 1);
        }
        return res;
    }

    private void downloadAllMods() {
        Path manifest = Paths.get("mods_manifest.tsv");
        if (!Files.exists(manifest)) {
            appendLog("Không tìm thấy mods_manifest.tsv.");
            return;
        }
        Path modsDir = Paths.get("mods");
        try {
            Files.createDirectories(modsDir);
            List<String> lines = Files.readAllLines(manifest, StandardCharsets.UTF_8);
            int ok = 0;
            for (String line : lines) {
                if (line.trim().isEmpty() || line.startsWith("#")) continue;
                String[] parts = line.split("\\t");
                if (parts.length < 3) continue;
                String title = parts[0];
                String fileName = Paths.get(parts[1]).getFileName().toString().replaceAll("[^a-zA-Z0-9._-]", "_");
                String url = parts[2].trim();
                Path target = modsDir.resolve(fileName).normalize();
                if (Files.exists(target) && Files.size(target) > 0) {
                    appendLog("[Đã có] " + title + " -> mods/" + fileName);
                    ok++;
                    continue;
                }
                if (url.isEmpty()) {
                    appendLog("[Bỏ qua] " + title + " (không có link trực tiếp)");
                    continue;
                }
                appendLog("[Đang tải] " + title + " ...");
                try {
                    HttpResponse<InputStream> res = fetchAllowlisted(url, 0);
                    if (res.statusCode() != 200) {
                        appendLog("  Lỗi HTTP " + res.statusCode());
                        res.body().close();
                        continue;
                    }
                    try (InputStream in = res.body()) {
                        Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
                    }
                    appendLog("  Xong -> mods/" + fileName);
                    ok++;
                } catch (Exception ex) {
                    appendLog("  Thất bại: " + ex.getMessage());
                }
            }
            appendLog("Hoàn tất đồng bộ " + ok + " mod vào ./mods/");
        } catch (IOException ex) {
            appendLog("Lỗi đọc manifest: " + ex.getMessage());
        }
    }

    private void prepareLaunch() {
        String user = userField.getText().trim();
        if (user.isEmpty()) user = DEFAULT_USER;
        boolean isEly = accountTypeBox.getSelectedIndex() == 1;
        String uuid = DEFAULT_UUID.isEmpty()
            ? UUID.nameUUIDFromBytes(("OfflinePlayer:" + user).getBytes(StandardCharsets.UTF_8)).toString()
            : DEFAULT_UUID;

        StringBuilder cmd = new StringBuilder();
        cmd.append("java -Xms").append(RAM_MIN_MB).append("M -Xmx").append(RAM_MAX_MB).append("M ");
        if (isEly || ELY_AGENT) {
            cmd.append("-javaagent:authlib-injector.jar=ely.by ");
        }
        for (String flag : JVM_FLAGS) {
            cmd.append(flag).append(" ");
        }
        cmd.append("-Dopsidian.profile=\\"").append(PROFILE_NAME).append("\\" ");
        cmd.append("--version ").append(MC_VERSION);
        cmd.append(" --username ").append(user);
        cmd.append(" --uuid ").append(uuid);
        cmd.append(" --width ").append(RES_WIDTH).append(" --height ").append(RES_HEIGHT);
        if (FULLSCREEN) cmd.append(" --fullscreen");

        appendLog("\\n--- Lệnh khởi chạy Opsidian Client (" + (isEly ? "Ely.by" : "Crack/Offline") + ") ---");
        appendLog(cmd.toString());
        if (isEly) {
            appendLog("Gợi ý Ely.by: Tải authlib-injector.jar đặt cạnh launcher để hiển thị skin & đăng nhập máy chủ hỗ trợ Ely.by.");
        }
        appendLog("Đã sẵn sàng dán tham số JVM trên vào Prism Launcher / Modrinth App / HMCL / PCL2.");
    }

    public static void main(String[] args) {
        if (GraphicsEnvironment.isHeadless()) {
            System.out.println("Opsidian Client: " + PROFILE_NAME + " (" + MC_VERSION + " / " + MOD_LOADER + ")");
            System.out.println("RAM: " + RAM_MIN_MB + "MB - " + RAM_MAX_MB + "MB | Mods: " + MOD_COUNT);
            return;
        }
        SwingUtilities.invokeLater(() -> new OpsidianClient().setVisible(true));
    }
}
`;
}

export function buildModsManifestTsv(payload: ExportInstancePayload): string {
  const header = '# title\tfileName\tdownloadUrl\tsource\tsha1';
  const rows = payload.mods
    .filter((m) => m.enabled)
    .map((m) => {
      const safeTitle = m.title.replace(/[\t\r\n]/g, ' ');
      const safeFile = sanitizeFileName(m.fileName || `${m.slug}.jar`);
      const safeUrl = (m.downloadUrl || '').replace(/[\t\r\n]/g, '');
      const safeSource = (m.source || 'modrinth').replace(/[\t\r\n]/g, '');
      const safeSha1 = (m.sha1 || '').replace(/[\t\r\n]/g, '');
      return `${safeTitle}\t${safeFile}\t${safeUrl}\t${safeSource}\t${safeSha1}`;
    });
  return [header, ...rows].join('\n') + '\n';
}

export function buildRunBat(payload: ExportInstancePayload): string {
  const safeName = escapeBatchValue(payload.name);
  return `@echo off
chcp 65001 >nul
title Opsidian Client - ${safeName}
echo ============================================
echo   OPSIDIAN CLIENT - ${safeName}
echo ============================================
where javac >nul 2>nul
if errorlevel 1 (
  echo [LOI] Khong tim thay JDK (javac). Hay cai Eclipse Temurin JDK ${escapeBatchValue(payload.javaTarget || '21')}!
  pause
  exit /b 1
)
echo Dang bien dich OpsidianClient.java...
javac -encoding UTF-8 OpsidianClient.java
if errorlevel 1 (
  echo [LOI] Bien dich that bai.
  pause
  exit /b 1
)
echo Dang khoi chay Opsidian Client...
where javaw >nul 2>nul
if errorlevel 1 (
  java -Dfile.encoding=UTF-8 OpsidianClient
  pause
) else (
  start "" javaw -Dfile.encoding=UTF-8 OpsidianClient
)
`;
}

export function buildRunSh(payload: ExportInstancePayload): string {
  const safeName = escapeShellSingle(payload.name);
  return `#!/usr/bin/env bash
set -euo pipefail
echo "============================================"
echo "  OPSIDIAN CLIENT - "${safeName}
echo "============================================"
if ! command -v javac >/dev/null 2>&1; then
  echo "[LỖI] Không tìm thấy JDK (javac). Hãy cài OpenJDK/Temurin ${payload.javaTarget || '21'}!"
  exit 1
fi
echo "Đang biên dịch OpsidianClient.java..."
javac -encoding UTF-8 OpsidianClient.java
echo "Đang khởi chạy Opsidian Client..."
exec java -Dfile.encoding=UTF-8 OpsidianClient
`;
}

export function buildDownloadModsPs1(payload: ExportInstancePayload): string {
  const lines = payload.mods
    .filter((m) => m.enabled && m.downloadUrl && m.downloadUrl.startsWith('https://'))
    .map((m) => {
      const safeFile = escapePowerShellSingle(sanitizeFileName(m.fileName || `${m.slug}.jar`));
      const safeUrl = escapePowerShellSingle(m.downloadUrl);
      const safeTitle = escapePowerShellSingle(m.title);
      return `Write-Host "Dang tai: " ${safeTitle}\nInvoke-WebRequest -Uri ${safeUrl} -OutFile (Join-Path $modsDir ${safeFile}) -UseBasicParsing`;
    });

  return `$ErrorActionPreference = "Stop"
$modsDir = Join-Path $PSScriptRoot "mods"
New-Item -ItemType Directory -Force -Path $modsDir | Out-Null
${lines.length > 0 ? lines.join('\n') : 'Write-Host "Khong co mod nao co lien ket tai truc tiep."'}
Write-Host "Hoan tat! Tat ca mod da duoc tai vao $modsDir"
`;
}

export function buildDownloadModsSh(payload: ExportInstancePayload): string {
  const lines = payload.mods
    .filter((m) => m.enabled && m.downloadUrl && m.downloadUrl.startsWith('https://'))
    .map((m) => {
      const safeFile = sanitizeFileName(m.fileName || `${m.slug}.jar`);
      return `echo "Đang tải: "${escapeShellSingle(m.title)}\ncurl -fL --proto '=https' -o ${escapeShellSingle(`mods/${safeFile}`)} ${escapeShellSingle(m.downloadUrl)}`;
    });

  return `#!/usr/bin/env bash
set -euo pipefail
mkdir -p mods
${lines.length > 0 ? lines.join('\n') : 'echo "Không có mod nào có liên kết tải trực tiếp."'}
echo "Hoàn tất! Đã tải mod vào thư mục ./mods/"
`;
}

export function buildModrinthIndexJson(payload: ExportInstancePayload): string {
  const loaderKey =
    payload.loader === 'fabric'
      ? 'fabric-loader'
      : payload.loader === 'forge'
        ? 'forge'
        : payload.loader === 'neoforge'
          ? 'neoforge'
          : payload.loader === 'quilt'
            ? 'quilt-loader'
            : '';

  const dependencies: Record<string, string> = {
    minecraft: payload.mcVersion,
  };
  if (loaderKey && payload.loaderVersion) {
    dependencies[loaderKey] = payload.loaderVersion;
  }

  const files = payload.mods
    .filter((m) => m.enabled && m.downloadUrl && m.downloadUrl.startsWith('https://'))
    .map((m) => {
      const hashes: Record<string, string> = {};
      if (m.sha1) hashes.sha1 = m.sha1;
      if (m.sha512) hashes.sha512 = m.sha512;
      const folder =
        m.projectType === 'shader'
          ? 'shaderpacks'
          : m.projectType === 'resourcepack'
            ? 'resourcepacks'
            : 'mods';
      return {
        path: `${folder}/${sanitizeFileName(m.fileName || `${m.slug}.jar`)}`,
        hashes,
        downloads: [m.downloadUrl],
        fileSize: m.fileSize || 0,
      };
    });

  return JSON.stringify(
    {
      formatVersion: 1,
      game: 'minecraft',
      versionId: '2.0.0',
      name: `Opsidian - ${payload.name}`,
      summary: payload.description || `Hồ sơ Opsidian Client (${payload.mcVersion} ${payload.loader})`,
      files,
      dependencies,
    },
    null,
    2
  );
}

export function buildReadmeVi(payload: ExportInstancePayload): string {
  const modRows = payload.mods
    .filter((m) => m.enabled)
    .map((m) => `- **${m.title}** (${m.source}) — \`${sanitizeFileName(m.fileName)}\` (${m.versionNumber})`)
    .join('\n');

  return `# Opsidian Client — ${payload.name}

## Thông tin cấu hình
- **Minecraft:** ${payload.mcVersion}
- **Mod Loader:** ${payload.loader.toUpperCase()} ${payload.loaderVersion || ''}
- **Java khuyến nghị:** Java ${payload.javaTarget}
- **RAM:** ${payload.minRamMb}MB – ${payload.ramMb}MB
- **Độ phân giải:** ${payload.resolutionWidth}×${payload.resolutionHeight}${payload.fullscreen ? ' (Toàn màn hình)' : ''}
- **Tài khoản mặc định:** ${payload.username} (${(payload.accountType || 'crack').toUpperCase()})

## Cách chạy trên máy tính
1. Giải nén file \`.zip\` này vào một thư mục riêng.
2. Cài **JDK ${payload.javaTarget}** (ví dụ Eclipse Temurin).
3. Chạy:
   - **Windows:** nhấn đúp vào \`run.bat\`
   - **macOS / Linux:** \`chmod +x run.sh && ./run.sh\`
4. Trong cửa sổ **Opsidian Client**:
   - Nhấn **Tải toàn bộ Mod** để tải tự động file \`.jar\` về \`./mods/\`.
   - Nhấn **Áp dụng options.txt FPS** để tối ưu đồ họa tăng FPS tối đa.
   - Danh sách máy chủ đã lưu được xuất kèm trong \`servers.json\`.
   - Nếu dùng tài khoản **Ely.by**, đặt thêm file \`authlib-injector.jar\` cạnh launcher để kích hoạt skin và đăng nhập.

## Tham số JVM tối ưu FPS
\`\`\`
-Xms${payload.minRamMb}M -Xmx${payload.ramMb}M ${payload.jvmArgs.join(' ')}
\`\`\`

## Danh sách Mod (${payload.mods.filter((m) => m.enabled).length})
${modRows || '_Chưa có mod nào trong hồ sơ này._'}
`;
}

export function buildStandaloneWebBootstrapBat(appUrl: string): string {
  const safeUrl = appUrl.startsWith('http://') || appUrl.startsWith('https://')
    ? appUrl.replace(/[&|<>^%"\r\n]/g, '')
    : 'http://localhost:3000';
  return `@echo off
chcp 65001 >nul
title Opsidian Client Desktop Shortcut
echo Dang mo Opsidian Client o che do cua so ung dung...
where msedge >nul 2>nul
if not errorlevel 1 (
  start "" msedge --app="${safeUrl}"
  exit /b 0
)
where chrome >nul 2>nul
if not errorlevel 1 (
  start "" chrome --app="${safeUrl}"
  exit /b 0
)
start "" "${safeUrl}"
`;
}

export function buildStandaloneWebBootstrapSh(appUrl: string): string {
  const safeUrl = appUrl.startsWith('http://') || appUrl.startsWith('https://')
    ? escapeShellSingle(appUrl)
    : escapeShellSingle('http://localhost:3000');
  return `#!/usr/bin/env bash
set -euo pipefail
URL=${safeUrl}
if command -v google-chrome >/dev/null 2>&1; then
  exec google-chrome --app="$URL" >/dev/null 2>&1 &
elif command -v chromium >/dev/null 2>&1; then
  exec chromium --app="$URL" >/dev/null 2>&1 &
elif command -v open >/dev/null 2>&1; then
  open "$URL"
elif command -v xdg-open >/dev/null 2>&1; then
  xdg-open "$URL"
else
  echo "Mở đường dẫn sau trên trình duyệt: $URL"
fi
`;
}
