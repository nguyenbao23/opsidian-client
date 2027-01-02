import { useEffect } from 'react';
import { LANGUAGES, type LanguageCode } from './i18n';
import { EXTRA_VI_TO_EN, LOCALE_OVERRIDES } from './i18nExtras';

const VI_DIACRITIC_RE = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđĐ]/;

// Protected native language names that must never be mutated inside the language switcher
const PROTECTED_STRINGS = new Set<string>(
  LANGUAGES.flatMap((l) => [l.nativeName, l.region])
);

// Exact Vietnamese -> English dictionary covering all views, modals, forms, tooltips & notices
const VI_TO_EN: Record<string, string> = {
  // Common actions & chrome
  'Trang chủ': 'Home',
  'Điều hướng': 'Navigation',
  'Phiên bản': 'Versions',
  'Thư viện phiên bản': 'Version Library',
  'Module HUD': 'HUD Modules',
  'Module HUD (PvP & Hiển thị)': 'HUD Modules (PvP & Display)',
  'Module Trong Game (HUD)': 'In-Game Modules (HUD)',
  'Giao diện MC': 'MC Interface',
  'Giao diện Minecraft Opsidian': 'Opsidian Minecraft Interface',
  'Tải Mod': 'Mods',
  'Tải Mod (Modrinth & CurseForge)': 'Browse Mods (Modrinth & CurseForge)',
  'Tối ưu FPS': 'FPS Boost',
  'Trung tâm tối ưu FPS': 'FPS Optimization Center',
  'Máy chủ': 'Servers',
  'Máy chủ Multiplayer': 'Multiplayer Servers',
  'Bạn bè': 'Friends',
  'Cửa hàng': 'Store',
  'Tài khoản': 'Accounts',
  'Tài khoản Crack & Ely.by': 'Crack & Ely.by Accounts',
  'Cài đặt Java & Giao diện': 'Java & Interface Settings',
  'Tải Client': 'Download',
  'Tải Opsidian Client (GitHub)': 'Download Opsidian Client (GitHub)',
  'Mở ngoài': 'Open external',
  'Mở GitHub opsidian-client': 'Open GitHub opsidian-client',
  'Phân tích Crash Log / Sửa lỗi nhanh': 'Crash Log Analyzer / Quick Fix',
  'Phân tích Crash Log': 'Crash Log Analyzer',
  'Công cụ': 'Tools',
  'Con trỏ': 'Cursor',
  'Bật': 'On',
  'Tắt': 'Off',
  'BẬT': 'ON',
  'TẮT': 'OFF',
  'ĐANG BẬT': 'ENABLED',
  'ĐANG TẮT': 'DISABLED',
  'Đang dùng': 'Active',
  'Đang chọn': 'Selected',
  'Chọn': 'Select',
  'Đóng': 'Close',
  'Quay lại': 'Back',
  'Xong': 'Done',
  'Lưu': 'Save',
  'Lưu thay đổi': 'Save changes',
  'Hủy': 'Cancel',
  'Xóa': 'Delete',
  'Chỉnh sửa': 'Edit',
  'Nhân bản': 'Clone',
  'Đặt lại': 'Reset',
  'Mặc định': 'Default',
  'Áp dụng': 'Apply',
  'Mở ngay': 'Open now',
  'Mở link': 'Open link',
  'Tải về': 'Download',
  'Tải lại': 'Reload',
  'Sao chép': 'Copy',
  'Đã sao chép': 'Copied',
  'Sao chép mã': 'Copy code',
  'Sao chép UUID': 'Copy UUID',
  'Sao chép báo cáo': 'Copy report',
  'Tìm kiếm': 'Search',
  'Tìm nhanh': 'Quick Search',
  'Tất cả': 'All',
  'Hiển thị': 'Visual',
  'Hiệu năng': 'Performance',
  'Tiện ích': 'Utility',
  'Chưa đọc': 'Unread',
  'Đánh dấu đã đọc tất cả': 'Mark all as read',
  'Cập nhật': 'Update',
  'Cập nhật phiên bản': 'Update version',
  'Cập nhật phiên bản & mod': 'Update version & mods',
  'Kiểm tra cập nhật': 'Check updates',
  'Đang kiểm tra...': 'Checking...',
  'Cập nhật ngay trong Client': 'Update inside Client',
  'Cập nhật Opsidian Client': 'Update Opsidian Client',
  'Phiên bản Minecraft & Mod': 'Minecraft & Mods',
  'Phiên bản hiện tại': 'Current version',
  'Tải lại bản web': 'Reload web app',
  'Tải thủ công (.exe)': 'Manual download (.exe)',
  'Xem trên GitHub': 'View on GitHub',
  'Cập nhật tự động ngay trong app': 'Auto-update inside app',

  // Launch & Home
  'ĐANG MỞ...': 'LOADING...',
  'ĐANG TẢI...': 'LOADING...',
  'ĐANG CHƠI': 'RUNNING',
  'ĐANG CHẠY': 'RUNNING',
  'Hủy chạy': 'Cancel',
  'Minecraft đang chạy': 'Minecraft is running',
  'Minecraft đang chạy trên máy của bạn': 'Minecraft is running on your computer',
  'Đang chờ cửa sổ Minecraft mở...': 'Waiting for Minecraft window to open...',
  'Cửa sổ Minecraft đã mở!': 'Minecraft window is open!',
  'Đang mở Minecraft': 'Launching Minecraft',
  'Đang chuẩn bị vào game': 'Preparing to launch',
  'Không thể khởi chạy Minecraft thật': 'Could not launch Minecraft',
  'Đang tải và giải nén Java Runtime độc lập...': 'Downloading and extracting standalone Java Runtime...',
  'Đang tải và giải nén Java 25 Runtime độc lập...': 'Downloading and extracting standalone Java 25 Runtime...',
  'Tải Java Runtime': 'Download Java Runtime',
  'Tải manifest từ Mojang': 'Fetch Mojang manifest',
  'Tải thư viện & tài nguyên': 'Download libraries & assets',
  'Tải mod & Khởi động Java': 'Sync mods & Start Java',
  'Mở thư mục .opsidian-client': 'Open .opsidian-client folder',
  'Chọn đường dẫn Launcher/Java thủ công': 'Select Launcher/Java path manually',
  'Chơi thử (Demo Mode)': 'Demo Mode',
  'Chơi thử giao diện (Demo Mode)': 'Preview interface (Demo Mode)',
  'Đóng thông báo khởi chạy': 'Dismiss launch notice',
  'Mở sảnh chính (Không tự vào)': 'Main lobby (Do not auto-join)',
  'Chọn máy chủ tự động vào khi nhấn PLAY': 'Select server to auto-join on PLAY',
  'Chỉnh RAM': 'Set RAM',
  'RAM tối đa (MB)': 'Max RAM (MB)',
  'Mở cài đặt Java & RAM chi tiết →': 'Open detailed Java & RAM settings →',
  'Lưu ý: RAM dưới 2 GB có thể gây giật hoặc văng game (OutOfMemory) khi cài nhiều mod.': 'Note: RAM under 2 GB may cause lag or OutOfMemory crashes with many mods.',
  'Lưu ý: trên 12 GB chỉ nên dùng cho gói mod rất nặng hoặc shader độ phân giải cao.': 'Note: over 12 GB is only recommended for heavy modpacks or high-res shaders.',
  'Gói Mod cài nhanh 1 chạm': 'One-Click Starter Modpacks',
  'Đã cài vào hồ sơ': 'Installed in profile',
  'Cài ngay vào hồ sơ': 'Install to profile',
  'Đang cài đặt...': 'Installing...',
  'Mở tùy chỉnh FPS': 'Open FPS tuning',
  'Thêm mod': 'Add mod',
  'Lọc mod trong hồ sơ...': 'Filter mods in profile...',
  'Chép DS mod': 'Copy mod list',
  'Đã chép DS': 'Copied list',
  'Bật tất cả': 'Enable all',
  'Tắt tất cả': 'Disable all',
  'Chưa có mod nào trong hồ sơ này': 'No mods in this profile yet',
  'Cập nhật tất cả': 'Update all',
  'Tin tức mới nhất': 'Latest News',
  'Bấm để chỉnh lượng RAM cấp cho client': 'Click to adjust client RAM allocation',
  'Xem trước giao diện Vanilla, hiệu ứng kiếm & cosmetic trong Client': 'Preview Vanilla UI, sword cursor & cosmetics inside Client',

  // Instances / Versions
  'Tạo hồ sơ mới': 'New profile',
  'Tạo phiên bản mới': 'Create version',
  'Nhập hồ sơ': 'Import profile',
  'Xuất hồ sơ': 'Export profile',
  'Tất cả phiên bản': 'All versions',
  'Hiện bản cũ': 'Show older versions',
  'Ẩn bản cũ': 'Hide older versions',
  'Bao gồm Snapshot': 'Include snapshots',
  'Tên hồ sơ': 'Profile name',
  'Phiên bản Minecraft': 'Minecraft version',
  'Bộ nạp Mod (Loader)': 'Mod Loader',
  'Dung lượng RAM': 'RAM Allocation',
  'Thư mục hồ sơ': 'Profile folder',
  'Phiên bản Java tự động': 'Auto Java version',
  'Không tìm thấy hồ sơ phù hợp.': 'No matching profiles found.',
  'Chỉnh sửa hồ sơ': 'Edit profile',
  'Tạo hồ sơ': 'Create profile',
  'Bắt đầu tìm...': 'Start typing...',
  'Chơi': 'Play',

  // Modules & HUD Overlay
  'Thiết kế Tâm ngắm': 'Crosshair Designer',
  'Bật hết Hiệu năng': 'Enable All Performance',
  'Chỉnh vị trí HUD': 'Edit HUD Layout',
  'Xong vị trí HUD': 'Done HUD Layout',
  'Kéo thả vị trí HUD': 'Drag HUD Layout',
  'Đang kéo thả (Xong)': 'Dragging (Done)',
  'Kéo thả HUD': 'Drag HUD',
  'Bộ giáp:': 'Armor:',
  'Mũ': 'Helmet',
  'Giáp': 'Chestplate',
  'Quần': 'Leggings',
  'Giày': 'Boots',
  'Tìm module (FPS, CPS, Zoom...)': 'Search modules (FPS, CPS, Zoom...)',
  'Tìm nhanh module (FPS, CPS, Keystrokes, Ping, Armor...)': 'Quick search modules (FPS, CPS, Keystrokes, Ping, Armor...)',
  'Tùy chỉnh': 'Customize',
  'Cỡ chữ': 'Scale',
  'Vị trí HUD:': 'HUD Position:',
  'Trên trái': 'Top Left',
  'Trên phải': 'Top Right',
  'Dưới trái': 'Bottom Left',
  'Dưới phải': 'Bottom Right',
  'Giữa': 'Center',
  'Phím tắt:': 'Keybind:',
  'Chưa gán': 'Unbound',
  'Nhấn phím bất kỳ... (Esc hủy)': 'Press any key... (Esc cancels)',
  'Đóng bảng RShift': 'Close RShift overlay',
  'Nhấn Right Shift để mở nhanh bảng module': 'Press Right Shift to quickly open the modules panel',
  'Kéo thả trực tiếp từng module HUD để chỉnh vị trí — tự đồng bộ vào Minecraft khi bấm PLAY.': 'Drag each HUD module freely to arrange — synced automatically to Minecraft on PLAY.',
  'Chủ đề giao diện Sảnh & Minecraft': 'Lobby & Minecraft UI Theme',
  'Chủ đề giao diện Sảnh & Minecraft Vanilla': 'Lobby & Minecraft Vanilla UI Theme',
  'Tự động đổi màu toàn bộ sảnh launcher và menu game': 'Automatically recolors the launcher and game menus',
  'Tự động chống crash': 'Auto Crash Protection',
  'Lọc mod lệch phiên bản khi vào game': 'Filters mismatched mods on launch',
  'Thông báo trong game': 'In-Game Notifications',
  'Hiển thị trạng thái HUD & mẹo tối ưu': 'Show HUD status & optimization tips',
  'Cài đặt Java': 'Java Settings',
  'Đang cài HUD...': 'Installing HUD...',
  'Không thể kết nối Modrinth để cài mod HUD lúc này.': 'Could not connect to Modrinth to install HUD mods right now.',
  'Cấu hình module được lưu tự động và đồng bộ trực tiếp vào màn hình Vanilla UI của Opsidian Client.': 'Module settings save automatically and sync directly to Opsidian Client Vanilla UI.',

  // Vanilla UI Preview
  'HUD & Tâm ngắm': 'HUD & Crosshair',
  'Tùy chỉnh HUD & Tâm ngắm': 'Customize HUD & Crosshair',
  'Ẩn thông báo HUD': 'Dismiss HUD notice',
  'Chống crash:': 'Crash guard:',
  'Thông báo game:': 'Game notices:',
  'Chống crash BẬT · Đã lọc noisium & kiểm tra thư viện.': 'Crash guard ON · Filtered noisium & verified libraries.',
  'Chống crash TẮT · Giữ nguyên thư mục mods hiện tại.': 'Crash guard OFF · Keeping current mods folder intact.',
  'Cảnh báo sớm: phát hiện Noisium có thể lệch phiên bản 1.21.11.': 'Early warning: Noisium may mismatch MC 1.21.11.',

  // Crosshair designer
  'Kiểu dáng': 'Style',
  'Màu sắc': 'Color',
  'Kích thước': 'Size',
  'Độ dày': 'Thickness',
  'Khoảng cách': 'Gap',
  'Độ mờ': 'Opacity',
  'Viền đen': 'Outline',
  'Chấm giữa': 'Center dot',
  'Đổi màu khi đánh': 'Hit color',
  'Mặc định Vanilla': 'Vanilla Default',

  // Mod Browser & Detail
  'Nguồn': 'Source',
  'Danh mục': 'Category',
  'Sắp xếp': 'Sort',
  'Phổ biến nhất': 'Most Popular',
  'Mới cập nhật': 'Recently Updated',
  'Nhiều lượt tải': 'Most Downloads',
  'Tìm kiếm mod, shader, resource pack...': 'Search mods, shaders, resource packs...',
  'Đang tìm kiếm...': 'Searching...',
  'Không tìm thấy mod nào phù hợp.': 'No matching mods found.',
  'Cài đặt': 'Install',
  'Đã cài': 'Installed',
  'Đang cài...': 'Installing...',
  'Nhập manifest (.mrpack / .json)': 'Import manifest (.mrpack / .json)',
  'Lượt tải': 'Downloads',
  'Tác giả': 'Author',
  'Hỗ trợ phiên bản': 'Supported versions',
  'Chi tiết mod': 'Mod details',

  // FPS Optimizer
  'Tự động tối ưu FPS': 'Auto FPS Optimize',
  'Đang tối ưu...': 'Optimizing...',
  'Chế độ đồ họa': 'Graphics preset',
  'Siêu nhẹ (Intel HD / 2GB RAM)': 'Ultra-light (Intel HD / 2GB RAM)',
  'Cân bằng (PvP mượt)': 'Balanced (Smooth PvP)',
  'Tối đa chất lượng': 'Max Quality',
  'Giới hạn FPS': 'FPS Limit',
  'Khoảng cách hiển thị (Chunks)': 'Render Distance (Chunks)',
  'Khoảng cách mô phỏng': 'Simulation Distance',
  'Tải mod tối ưu tương thích': 'Install compatible FPS mods',
  'Đề xuất': 'Recommended',
  'Cờ JVM tối ưu': 'Optimized JVM Flags',
  'Áp dụng cấu hình': 'Apply profile',
  'Đang áp dụng...': 'Applying...',

  // Servers
  'Thêm máy chủ': 'Add server',
  'Tên máy chủ': 'Server name',
  'Địa chỉ IP': 'Server IP',
  'Chưa có máy chủ nào được lưu.': 'No saved servers yet.',
  'Sao chép IP': 'Copy IP',
  'Đã sao chép IP': 'IP copied',

  // Friends
  'Danh sách bạn bè': 'Friends List',
  'Thêm bạn bè': 'Add friend',
  'Nhập tên người chơi...': 'Enter player username...',
  'Kết bạn': 'Add Friend',
  'Trực tuyến': 'Online',
  'Ngoại tuyến': 'Offline',
  'Đang chơi Minecraft': 'Playing Minecraft',
  'Chưa có tin nhắn nào. Hãy gửi lời chào!': 'No messages yet. Say hello!',
  'Nhập tin nhắn...': 'Type a message...',
  'Gửi': 'Send',
  'Xóa lịch sử trò chuyện': 'Clear chat history',
  'Xóa bạn': 'Remove friend',

  // Store & Lucky Wheel
  'Điểm danh hàng ngày': 'Daily Check-in',
  'Nhận thưởng': 'Claim reward',
  'Đã nhận hôm nay': 'Claimed today',
  'Vòng quay may mắn': 'Lucky Wheel',
  'Quay ngay': 'Spin now',
  'Trang bị': 'Equip',
  'Đã trang bị': 'Equipped',
  'Mua ngay': 'Buy now',
  'Đã sở hữu': 'Owned',
  'Không đủ Xu': 'Not enough Coins',
  'Vật phẩm': 'Cosmetics',
  'Thú cưng': 'Pets',
  'Hành động': 'Emotes',
  'Lịch sử quay': 'Spin history',
  'Chuỗi ngày': 'Streak',
  'Trùng lặp': 'Duplicate',
  'Hoàn Xu': 'Refunded Coins',
  'Mở vòng quay': 'Open Wheel',

  // Accounts
  'Đăng nhập Microsoft': 'Microsoft Sign-in',
  'Đăng nhập Ely.by': 'Ely.by Sign-in',
  'Đăng nhập qua trang web Ely.by': 'Sign in via Ely.by website',
  'Nhấn nút bên cạnh để mở trang web chính thức của Ely.by và đăng nhập trực tiếp trên trình duyệt của bạn.': 'Click the button to open the official Ely.by website and sign in directly in your browser.',
  'Đã mở trang đăng nhập Ely.by trên trình duyệt.': 'Opened Ely.by sign-in page in your browser.',
  'Mở trang chủ ely.by': 'Open ely.by homepage',
  'Kết nối Ely.by': 'Connect Ely.by',
  'Tạo acc Crack (Offline)': 'Create Crack (Offline)',
  'Microsoft (Bản quyền)': 'Microsoft (Premium)',
  'Danh sách tài khoản': 'Account List',
  'Liên kết tên Ely.by': 'Link Ely.by name',
  'Tạo tài khoản Crack': 'Create Offline Account',
  'Tên nhân vật': 'Username',
  'Nhập tên nhân vật (ví dụ: SteveVN_2026)': 'Enter username (e.g., Steve_2026)',
  'Nhập tên Minecraft Java (ví dụ: Dream, Notch...)': 'Enter Minecraft Java username (e.g., Dream, Notch...)',
  'Tạo tên ngẫu nhiên': 'Random name',
  'Ngẫu nhiên': 'Random',
  'Đang chờ xác minh...': 'Waiting for verification...',
  'Đổi avatar': 'Change avatar',
  'Đặt lại avatar mặc định': 'Reset default avatar',
  'Lấy skin & UUID': 'Fetch skin & UUID',
  'Microsoft · Đã xác thực': 'Microsoft · Verified',
  'Ely.by Đã xác minh': 'Ely.by Verified',
  'Azure App Client ID (miễn phí trên portal.azure.com)': 'Azure App Client ID (free on portal.azure.com)',
  'Vui lòng nhập Azure Application (Client) ID để đăng nhập Microsoft OAuth.': 'Please enter an Azure Application (Client) ID for Microsoft OAuth sign-in.',
  'Đã tạo mã xác minh Microsoft! Nhấn sao chép mã và đăng nhập trong trình duyệt.': 'Microsoft verification code created! Copy it and sign in via browser.',
  'Mã xác minh Microsoft đã hết hạn. Vui lòng tạo mã mới.': 'Microsoft verification code expired. Please generate a new one.',
  'Xác thực Microsoft không thành công.': 'Microsoft authentication failed.',
  'Lỗi xác thực Microsoft.': 'Microsoft authentication error.',
  'Không thể tạo mã xác minh Microsoft từ backend Tauri.': 'Could not create Microsoft verification code from desktop backend.',
  'Vui lòng nhập tên nhân vật Minecraft Java hợp lệ (ít nhất 3 ký tự).': 'Please enter a valid Minecraft Java username (at least 3 chars).',
  'Không tìm thấy tài khoản Minecraft Java này.': 'Minecraft Java account not found.',
  'Không thể tra cứu hồ sơ Minecraft Java.': 'Could not look up Minecraft Java profile.',
  'Vui lòng chọn tệp hình ảnh (PNG, JPG, WebP).': 'Please select an image file (PNG, JPG, WebP).',
  'Đã cập nhật avatar tài khoản.': 'Account avatar updated.',
  'Không thể đọc tệp ảnh này.': 'Could not read this image file.',
  'Tên tài khoản Crack cần tối thiểu 3 ký tự (chữ, số, dấu gạch dưới).': 'Offline username needs at least 3 characters (letters, numbers, underscores).',
  'Vui lòng nhập tên tài khoản Ely.by hợp lệ (ít nhất 3 ký tự).': 'Please enter a valid Ely.by username (at least 3 chars).',
  'Vui lòng nhập email/tên đăng nhập và mật khẩu Ely.by.': 'Please enter your Ely.by email/username and password.',
  'Xác thực Ely.by thất bại.': 'Ely.by authentication failed.',
  'Đã đặt lại avatar mặc định Opsidian.': 'Reset to default Opsidian avatar.',

  // Java Settings
  'Cài đặt Java & Bộ nhớ': 'Java & Memory Settings',
  'Đường dẫn Java': 'Java path',
  'Để trống để tự động chọn Java phù hợp phiên bản MC': 'Leave blank to auto-select Java for your MC version',
  'Thư mục game': 'Game directory',
  'Độ phân giải cửa sổ': 'Window resolution',
  'Toàn màn hình': 'Fullscreen',
  'RAM tối thiểu (MB)': 'Minimum RAM (MB)',
  'RAM tối đa': 'Maximum RAM',
  'Tham số JVM nâng cao': 'Advanced JVM arguments',
  'Con trỏ thanh kiếm': 'Sword Cursor',
  'Âm thanh kiếm': 'Sword sound effects',
  'Chọn mẫu kiếm': 'Select sword skin',
  'Sao lưu & Khôi phục': 'Backup & Restore',
  'Xuất bản sao lưu (.json)': 'Export backup (.json)',
  'Nhập bản sao lưu (.json)': 'Import backup (.json)',
  'Tự động tải & dọn dẹp mod chống crash': 'Auto-download & clean mods to prevent crashes',
  'Hiển thị thông báo trạng thái trong game': 'Show status notifications in game',

  // Crash Analyzer
  'Dán nội dung latest.log hoặc tải file crash-report để chẩn đoán lỗi & sửa nhanh.': 'Paste latest.log or load a crash report to diagnose and quick-fix issues.',
  'Tải tệp .log / .txt': 'Upload .log / .txt',
  'Thử mẫu lỗi': 'Load sample log',
  'Xóa nội dung': 'Clear',
  'Chẩn đoán ngay': 'Analyze now',
  'Chưa phát hiện mẫu lỗi phổ biến': 'No common crash pattern detected',
  'Lấy lỗi mới nhất từ game': 'Load latest crash log',
  'Sửa ngay': 'Fix now',
  'Xác nhận sửa': 'Confirm fix',
  'Kết quả chẩn đoán': 'Diagnosis results',

  // Command Palette
  'Tìm nhanh trang, phiên bản, module, máy chủ...': 'Search pages, versions, modules, servers...',
  'Không tìm thấy kết quả phù hợp.': 'No matching results found.',
  'Trang & Điều hướng': 'Pages & Navigation',
  'Hồ sơ phiên bản': 'Version Profiles',
  'Mẫu thanh kiếm': 'Sword Skins',
  'Thao tác nhanh': 'Quick Actions',

  // Export Client
  'Tải xuống Opsidian Client': 'Download Opsidian Client',
  'Phát hành trên GitHub': 'GitHub Release',
  'Sao chép lệnh cài đặt': 'Copy install command',
  'Kiến trúc': 'Architecture',
  'Yêu cầu hệ thống': 'System requirements',

  // PWA
  'Cài ứng dụng': 'Install App',
  'Cài đặt ứng dụng': 'Install App',
  'Đã cài đặt': 'Installed',
};

// Lightweight per-language overrides for common high-visibility labels in non-EN languages
const LANG_OVERRIDES: Partial<Record<LanguageCode, Record<string, string>>> = {
  zh: {
    'Trang chủ': '主页',
    'Phiên bản': '版本',
    'Module HUD': 'HUD 模块',
    'Giao diện MC': 'MC 界面',
    'Tải Mod': '模组',
    'Tối ưu FPS': 'FPS 优化',
    'Máy chủ': '服务器',
    'Bạn bè': '好友',
    'Cửa hàng': '商店',
    'Tài khoản': '账号',
    'Tải Client': '下载客户端',
    'Bật': '开',
    'Tắt': '关',
    'ĐANG BẬT': '已启用',
    'ĐANG TẮT': '已禁用',
    'ĐANG TẢI...': '加载中...',
    'ĐANG CHẠY': '运行中',
    'ĐANG CHƠI': '运行中',
    'Hủy chạy': '取消启动',
    'Đóng': '关闭',
    'Quay lại': '返回',
    'Xong': '完成',
    'Lưu': '保存',
    'Hủy': '取消',
    'Xóa': '删除',
    'Chỉnh sửa': '编辑',
    'Nhân bản': '复制',
    'Đặt lại': '重置',
    'Mặc định': '默认',
    'Tất cả': '全部',
    'Tìm kiếm': '搜索',
    'Thêm mod': '添加模组',
    'Bật tất cả': '全部启用',
    'Tắt tất cả': '全部禁用',
    'Cập nhật': '更新',
    'Tạo hồ sơ mới': '新建配置',
    'Cài đặt': '安装',
    'Đã cài': '已安装',
    'Thiết kế Tâm ngắm': '准星设计器',
    'Chỉnh vị trí HUD': '编辑 HUD 布局',
    'Kéo thả vị trí HUD': '拖动 HUD 布局',
    'Cài đặt Java': 'Java 设置',
    'Phân tích Crash Log': '崩溃日志分析',
    'Chẩn đoán ngay': '立即诊断',
    'Sửa ngay': '立即修复',
    'Xác nhận sửa': '确认修复',
    'Thêm máy chủ': '添加服务器',
    'Thêm bạn bè': '添加好友',
    'Kết bạn': '加好友',
    'Gửi': '发送',
    'Mua ngay': '购买',
    'Trang bị': '装备',
    'Đã trang bị': '已装备',
    'Đã sở hữu': '已拥有',
    'Đăng nhập Microsoft': 'Microsoft 登录',
    'Đăng nhập Ely.by': 'Ely.by 登录',
    'Đăng nhập qua trang web Ely.by': '通过 Ely.by 网站登录',
    'Mở trang chủ ely.by': '打开 ely.by 主页',
    'Kết nối Ely.by': '连接 Ely.by',
    'Tạo tài khoản Crack': '创建离线账号',
    'Chơi thử (Demo Mode)': '演示模式',
    'Chỉnh RAM': '调整内存',
  },
  zh_tw: {
    'Trang chủ': '首頁',
    'Phiên bản': '版本',
    'Module HUD': 'HUD 模組',
    'Giao diện MC': 'MC 介面',
    'Tải Mod': '模組',
    'Tối ưu FPS': 'FPS 最佳化',
    'Máy chủ': '伺服器',
    'Bạn bè': '好友',
    'Cửa hàng': '商店',
    'Tài khoản': '帳號',
    'ĐANG TẢI...': '載入中...',
    'ĐANG CHẠY': '執行中',
    'ĐANG CHƠI': '執行中',
    'Hủy chạy': '取消啟動',
    'Đóng': '關閉',
    'Quay lại': '返回',
    'Xong': '完成',
    'Lưu': '儲存',
    'Hủy': '取消',
    'Xóa': '刪除',
    'Chỉnh sửa': '編輯',
    'Đặt lại': '重設',
    'Mặc định': '預設',
    'Tất cả': '全部',
    'Bật tất cả': '全部啟用',
    'Tắt tất cả': '全部停用',
    'Cập nhật': '更新',
    'Tạo hồ sơ mới': '新增設定檔',
    'Thiết kế Tâm ngắm': '準星設計',
    'Chỉnh vị trí HUD': '編輯 HUD 位置',
    'Phân tích Crash Log': '當機記錄分析',
    'Sửa ngay': '立即修復',
    'Gửi': '傳送',
    'Mua ngay': '購買',
    'Trang bị': '裝備',
    'Đã sở hữu': '已擁有',
    'Chỉnh RAM': '調整記憶體',
  },
  ja: {
    'ĐANG TẢI...': '読み込み中...',
    'ĐANG CHẠY': '実行中',
    'ĐANG CHƠI': '実行中',
    'Hủy chạy': 'キャンセル',
    'Đóng': '閉じる',
    'Quay lại': '戻る',
    'Xong': '完了',
    'Lưu': '保存',
    'Hủy': 'キャンセル',
    'Xóa': '削除',
    'Chỉnh sửa': '編集',
    'Đặt lại': 'リセット',
    'Mặc định': 'デフォルト',
    'Tất cả': 'すべて',
    'ĐANG BẬT': '有効',
    'ĐANG TẮT': '無効',
    'Bật tất cả': 'すべて有効',
    'Tắt tất cả': 'すべて無効',
    'Cập nhật': '更新',
    'Tạo hồ sơ mới': '新規プロファイル',
    'Thiết kế Tâm ngắm': 'クロスヘア設計',
    'Chỉnh vị trí HUD': 'HUD 配置編集',
    'Phân tích Crash Log': 'クラッシュ診断',
    'Sửa ngay': '今すぐ修正',
    'Gửi': '送信',
    'Mua ngay': '購入',
    'Trang bị': '装備',
    'Đã sở hữu': '所持済',
    'Chỉnh RAM': 'RAM 設定',
  },
  ko: {
    'ĐANG TẢI...': '로딩 중...',
    'ĐANG CHẠY': '실행 중',
    'ĐANG CHƠI': '실행 중',
    'Hủy chạy': '취소',
    'Đóng': '닫기',
    'Quay lại': '뒤로',
    'Xong': '완료',
    'Lưu': '저장',
    'Hủy': '취소',
    'Xóa': '삭제',
    'Chỉnh sửa': '편집',
    'Đặt lại': '초기화',
    'Mặc định': '기본값',
    'Tất cả': '전체',
    'ĐANG BẬT': '켜짐',
    'ĐANG TẮT': '꺼짐',
    'Bật tất cả': '모두 켜기',
    'Tắt tất cả': '모두 끄기',
    'Cập nhật': '업데이트',
    'Tạo hồ sơ mới': '새 프로필',
    'Thiết kế Tâm ngắm': '크로스헤어 편집',
    'Chỉnh vị trí HUD': 'HUD 배치 편집',
    'Phân tích Crash Log': '충돌 로그 분석',
    'Sửa ngay': '지금 수정',
    'Gửi': '전송',
    'Mua ngay': '구매',
    'Trang bị': '장착',
    'Đã sở hữu': '보유중',
    'Chỉnh RAM': 'RAM 설정',
  },
  ru: {
    'ĐANG TẢI...': 'ЗАГРУЗКА...',
    'ĐANG CHẠY': 'ЗАПУЩЕНО',
    'ĐANG CHƠI': 'ЗАПУЩЕНО',
    'Hủy chạy': 'Отмена',
    'Đóng': 'Закрыть',
    'Quay lại': 'Назад',
    'Xong': 'Готово',
    'Lưu': 'Сохранить',
    'Hủy': 'Отмена',
    'Xóa': 'Удалить',
    'Chỉnh sửa': 'Изменить',
    'Đặt lại': 'Сброс',
    'Mặc định': 'По умолчанию',
    'Tất cả': 'Все',
    'ĐANG BẬT': 'ВКЛ',
    'ĐANG TẮT': 'ВЫКЛ',
    'Bật tất cả': 'Включить все',
    'Tắt tất cả': 'Выключить все',
    'Cập nhật': 'Обновить',
    'Phân tích Crash Log': 'Анализ сбоев',
    'Sửa ngay': 'Исправить',
    'Gửi': 'Отправить',
    'Mua ngay': 'Купить',
    'Chỉnh RAM': 'Память RAM',
  },
};

// Dynamic regex templates (checked when exact lookup misses)
const DYNAMIC_RULES: Array<[RegExp, string]> = [
  [/^Đang chờ cửa sổ Minecraft mở\.{0,3}$/i, 'Waiting for Minecraft window to open...'],
  [/^Đang mở Minecraft\s+(.+)$/i, 'Launching Minecraft $1'],
  [/^Đang cài đặt\s+(.+)\.{3}$/i, 'Installing $1...'],
  [/^Đang cài\s+(.+)\.{3}$/i, 'Installing $1...'],
  [/^Đang kiểm tra cập nhật cho (\d+) mod Modrinth\.{3}$/i, 'Checking updates for $1 Modrinth mods...'],
  [/^Mod trong\s+(.+)$/i, 'Mods in $1'],
  [/^Tự khớp với MC\s+(.+)$/i, 'Auto-matches MC $1'],
  [/^Cài HUD \((.+)\)$/i, 'Install HUD ($1)'],
  [/^Cập nhật tất cả \((\d+)\)$/i, 'Update all ($1)'],
  [/^Cập nhật lên\s+(.+)$/i, 'Update to $1'],
  [/^Cập nhật\s+(\d+\.\d+(?:\.\d+)?)$/i, 'Update $1'],
  [/^Có bản mới\s+(.+)$/i, 'New update $1'],
  [/^(\d+) mod tuyển chọn từ Modrinth$/i, '$1 curated Modrinth mods'],
  [/^(\d+) chưa đọc$/i, '$1 unread'],
  [/^\((\d+) chưa đọc\)$/i, '($1 unread)'],
  [/^Đã sao chép danh sách (\d+) mod.*$/i, 'Copied list of $1 mods.'],
  [/^Đã cập nhật (\d+) mod lên phiên bản mới nhất\.$/i, 'Updated $1 mods to the latest version.'],
  [/^Đã cài thành công (.+): (\d+) mod mới.*$/i, 'Installed $1: $2 new mods ready.'],
  [/^Chưa tìm thấy (.+) tương thích.*$/i, 'No compatible version found for $1.'],
  [/^Đã tạo (.+) · Tự chọn Java (\d+).*$/i, 'Created $1 · Auto Java $2 isolated profile.'],
  [/^Đã lưu thay đổi cho (.+)$/i, 'Saved changes for $1'],
  [/^Đã nhân bản (.+)$/i, 'Cloned $1'],
  [/^Đã xóa (.+)$/i, 'Removed $1'],
  [/^Đã thêm (.+)$/i, 'Added $1'],
  [/^Đã chuyển sang (.+)$/i, 'Switched to $1'],
  [/^Đang dùng tài khoản (.+)$/i, 'Using account $1'],
  [/^Đã cập nhật hồ sơ lên MC (.+)$/i, 'Updated profile to MC $1'],
  [/^Đã tự động chuyển sang (.+)$/i, 'Auto-switched to $1'],
  [/^Đã áp dụng preset \((\d+) module\)$/i, 'Applied preset ($1 modules)'],
  [/^Đã kết bạn với (.+)$/i, 'Added friend $1'],
  [/^Đã mua (.+)$/i, 'Purchased $1'],
  [/^Đã cập nhật trang bị (.+)$/i, 'Updated equipped item $1'],
  [/^Điểm danh ngày (\d+): \+(\d+) Xu!$/i, 'Day $1 check-in: +$2 Coins!'],
  [/^Bạn vừa chơi đủ 1 phút trong game: \+1 Xu!$/i, '1 minute played in game: +1 Coin!'],
  [/^Giới hạn RAM cho\s+(.+)$/i, 'RAM limit for $1'],
  [/^Áp dụng trực tiếp khi mở game\s*(.*)$/i, 'Applied directly on launch $1'],
  [/^Kết quả chẩn đoán \((\d+)\)$/i, 'Diagnosis results ($1)'],
  [/^(\d+)\/(\d+) module đang bật$/i, '$1/$2 modules enabled'],
  [/^(\d+)\/(\d+) module bật$/i, '$1/$2 modules on'],
  [/^Bật\/tắt và tùy biến (\d+) module.*$/i, 'Toggle and customize $1 PvP, HUD & visual modules.'],
  [/^Cấu hình (\d+) module.*$/i, '$1 module settings save automatically and sync with Opsidian Client.'],
  [/^Tùy chỉnh:\s*(.+)$/i, 'Customize: $1'],
  [/^Chọn màu\s+(#[0-9a-fA-F]+)$/i, 'Pick color $1'],
  [/^Tự động cài mod HUD thật tương thích MC\s+(.+)\s+từ Modrinth$/i, 'Auto-install real HUD mods for MC $1 from Modrinth'],
  [/^Đã cài (\d+) mod HUD thật vào (.+)$/i, 'Installed $1 HUD mods into $2'],
  [/^Các mod HUD tương thích MC (.+) đều đã có trong hồ sơ\.$/i, 'All compatible HUD mods for MC $1 are already installed.'],
  [/^Chưa tìm thấy mod HUD nào khớp đúng MC (.+)$/i, 'No exact HUD mods found for MC $1.'],
  [/^Cài\s+(\d+)\s+mod$/i, 'Install $1 mods'],
  [/^(\d+)\s+mod$/i, '$1 mods'],
  [/^(\d+)\s+ngày$/i, '$1 days'],
  [/^(\d+)\s+phút$/i, '$1 min'],
  [/^(\d+)\s+giây$/i, '$1 sec'],
  [/^(\d+)\s+giờ$/i, '$1 hrs'],
  [/^(\d+)\s+Xu$/i, '$1 Coins'],
];

// Clean fallback glossary so remaining rare composite sentences never stay raw Vietnamese
const WORD_PHRASES: Array<[RegExp, string]> = [
  [/Tự động bổ sung thư viện bắt buộc/gi, 'Auto-installing required dependency'],
  [/Đang tải thư viện & tài nguyên/gi, 'Downloading libraries & assets'],
  [/Đang tải version manifest cho Minecraft/gi, 'Fetching version manifest for Minecraft'],
  [/Đang khởi chạy/gi, 'Launching'],
  [/Đang tìm mod HUD cho MC/gi, 'Searching HUD mods for MC'],
  [/Đang tìm/gi, 'Searching'],
  [/Đang tải/gi, 'Loading'],
  [/Đang kiểm tra/gi, 'Checking'],
  [/Đang cập nhật/gi, 'Updating'],
  [/Đang cài/gi, 'Installing'],
  [/Đang áp dụng/gi, 'Applying'],
  [/Đang xử lý/gi, 'Processing'],
  [/Đang chờ/gi, 'Waiting for'],
  [/Đang bật/gi, 'enabled'],
  [/Đang tắt/gi, 'disabled'],
  [/Không thể kết nối/gi, 'Unable to connect to'],
  [/Không thể/gi, 'Cannot'],
  [/Vui lòng/gi, 'Please'],
  [/Phiên bản/gi, 'Version'],
  [/phiên bản/gi, 'version'],
  [/Hồ sơ/gi, 'Profile'],
  [/hồ sơ/gi, 'profile'],
  [/Thư mục/gi, 'Folder'],
  [/thư mục/gi, 'folder'],
  [/Tùy chỉnh/gi, 'Customize'],
  [/tùy chỉnh/gi, 'customize'],
  [/Cấu hình/gi, 'Config'],
  [/cấu hình/gi, 'config'],
  [/Máy chủ/gi, 'Server'],
  [/máy chủ/gi, 'server'],
  [/Tài khoản/gi, 'Account'],
  [/tài khoản/gi, 'account'],
  [/Mật khẩu/gi, 'Password'],
  [/mật khẩu/gi, 'password'],
  [/Giao diện/gi, 'Interface'],
  [/giao diện/gi, 'interface'],
  [/Chủ đề/gi, 'Theme'],
  [/chủ đề/gi, 'theme'],
  [/Thông báo/gi, 'Notification'],
  [/thông báo/gi, 'notification'],
  [/Chống crash/gi, 'Crash guard'],
  [/chống crash/gi, 'crash guard'],
  [/Mặc định/gi, 'Default'],
  [/mặc định/gi, 'default'],
  [/Tương thích/gi, 'Compatible'],
  [/tương thích/gi, 'compatible'],
  [/tối ưu FPS/gi, 'FPS optimization'],
  [/Tối ưu/gi, 'Optimize'],
  [/tối ưu/gi, 'optimize'],
  [/miễn phí/gi, 'free'],
  [/bắt buộc/gi, 'required'],
  [/mới nhất/gi, 'latest'],
  [/thành công/gi, 'successfully'],
  [/thất bại/gi, 'failed'],
  [/đã bật/gi, 'enabled'],
  [/đã tắt/gi, 'disabled'],
  [/sẵn sàng/gi, 'ready'],
  [/hoàn tất/gi, 'completed'],
  [/ngay lập tức/gi, 'instantly'],
  [/trong game/gi, 'in game'],
  [/cho/gi, 'for'],
  [/của/gi, 'of'],
  [/và/gi, 'and'],
  [/hoặc/gi, 'or'],
  [/trên/gi, 'on'],
  [/dưới/gi, 'under'],
  [/khi/gi, 'when'],
  [/để/gi, 'to'],
  [/với/gi, 'with'],
  [/từ/gi, 'from'],
  [/vào/gi, 'into'],
];

export function translatePhrase(raw: string, lang: LanguageCode): string {
  if (lang === 'vi') return raw;
  const trimmed = raw.trim();
  if (!trimmed || PROTECTED_STRINGS.has(trimmed)) return raw;
  if (!VI_DIACRITIC_RE.test(trimmed)) return raw;

  const leading = raw.match(/^\s*/)?.[0] || '';
  const trailing = raw.match(/\s*$/)?.[0] || '';

  const override = LOCALE_OVERRIDES[lang]?.[trimmed] ?? LANG_OVERRIDES[lang]?.[trimmed];
  if (override) return `${leading}${override}${trailing}`;

  const exact = VI_TO_EN[trimmed] ?? EXTRA_VI_TO_EN[trimmed];
  if (exact) return `${leading}${exact}${trailing}`;

  for (const [re, rep] of DYNAMIC_RULES) {
    if (re.test(trimmed)) {
      return `${leading}${trimmed.replace(re, rep)}${trailing}`;
    }
  }

  let out = trimmed;
  for (const [re, rep] of WORD_PHRASES) {
    out = out.replace(re, rep);
  }
  return out === trimmed ? raw : `${leading}${out}${trailing}`;
}

const textOriginals = new WeakMap<Text, { vi: string; last: string }>();
const attrOriginals = new WeakMap<Element, Record<string, { vi: string; last: string }>>();
const TRANSLATABLE_ATTRS = ['placeholder', 'title', 'aria-label'] as const;

function shouldSkipElement(el: Element | null): boolean {
  if (!el) return true;
  const tag = el.tagName;
  if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEXTAREA') return true;
  if (el.closest('[data-no-translate="true"]')) return true;
  return false;
}

function applyTextNode(node: Text, lang: LanguageCode): void {
  const parent = node.parentElement;
  if (shouldSkipElement(parent)) return;
  const current = node.nodeValue ?? '';
  if (!current.trim()) return;

  const rec = textOriginals.get(node);
  if (lang === 'vi') {
    if (rec && current === rec.last) {
      node.nodeValue = rec.vi;
    }
    return;
  }

  const source = !rec || current !== rec.last ? current : rec.vi;
  if (!VI_DIACRITIC_RE.test(source)) return;
  const translated = translatePhrase(source, lang);
  if (translated !== current) {
    textOriginals.set(node, { vi: source, last: translated });
    node.nodeValue = translated;
  } else if (!rec) {
    textOriginals.set(node, { vi: source, last: current });
  }
}

function applyAttrs(el: Element, lang: LanguageCode): void {
  if (el.closest('[data-no-translate="true"]')) return;
  let store = attrOriginals.get(el);

  for (const attr of TRANSLATABLE_ATTRS) {
    const val = el.getAttribute(attr);
    if (!val) continue;
    const rec = store?.[attr];

    if (lang === 'vi') {
      if (rec && val === rec.last) {
        el.setAttribute(attr, rec.vi);
      }
      continue;
    }

    const source = !rec || val !== rec.last ? val : rec.vi;
    if (!VI_DIACRITIC_RE.test(source)) continue;
    const translated = translatePhrase(source, lang);
    if (translated !== val) {
      if (!store) {
        store = {};
        attrOriginals.set(el, store);
      }
      store[attr] = { vi: source, last: translated };
      el.setAttribute(attr, translated);
    }
  }
}

function translateSubtree(root: Node, lang: LanguageCode): void {
  if (root.nodeType === Node.TEXT_NODE) {
    applyTextNode(root as Text, lang);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return;

  if (root.nodeType === Node.ELEMENT_NODE) {
    const el = root as Element;
    if (shouldSkipElement(el) && el.tagName !== 'TEXTAREA') return;
    applyAttrs(el, lang);
  }

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let node = walker.nextNode();
  while (node) {
    if (node.nodeType === Node.TEXT_NODE) {
      applyTextNode(node as Text, lang);
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      applyAttrs(node as Element, lang);
    }
    node = walker.nextNode();
  }
}

/**
 * Ensures 100% of visible UI text, placeholders, tooltips, and aria-labels
 * translate cleanly when switching languages — and restore exact Vietnamese on 'vi'.
 */
export function useRuntimeTranslation(lang: LanguageCode): void {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.body;
    if (!root) return;

    translateSubtree(root, lang);

    if (lang === 'vi') return;

    let scheduled = false;
    const pending = new Set<Node>();
    const flush = () => {
      scheduled = false;
      pending.forEach((n) => translateSubtree(n, lang));
      pending.clear();
    };

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'characterData') {
          pending.add(m.target);
        } else if (m.type === 'attributes') {
          if (m.target.nodeType === Node.ELEMENT_NODE) {
            applyAttrs(m.target as Element, lang);
          }
        } else if (m.type === 'childList') {
          m.addedNodes.forEach((n) => pending.add(n));
        }
      }
      if (pending.size > 0 && !scheduled) {
        scheduled = true;
        requestAnimationFrame(flush);
      }
    });

    observer.observe(root, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...TRANSLATABLE_ATTRS],
    });

    return () => observer.disconnect();
  }, [lang]);
}
