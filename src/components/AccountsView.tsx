import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  ExternalLink,
  KeyRound,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type { PlayerAccount } from '../types';
import { authenticateElyBy } from '../lib/api';
import {
  generateOfflineUuid,
  getAccountTypeLabel,
  RANDOM_GAMER_NAMES,
  resolveAccountAvatar,
} from '../lib/constants';
import {
  isTauriRuntime,
  openExternalUrl,
  pollMicrosoftDeviceAuth,
  startMicrosoftDeviceAuth,
  type MsDeviceCodeStart,
} from '../lib/tauriBridge';
import { SafeImage } from './SafeImage';

const MS_CLIENT_ID_KEY = 'opsidian_ms_client_id_v1';

interface AccountsViewProps {
  accounts: PlayerAccount[];
  activeAccountId: string;
  onSelectAccount: (id: string) => void;
  onAddAccount: (account: PlayerAccount) => void;
  onUpdateAccount: (id: string, patch: Partial<PlayerAccount>) => void;
  onDeleteAccount: (id: string) => void;
}

export function AccountsView({
  accounts,
  activeAccountId,
  onSelectAccount,
  onAddAccount,
  onUpdateAccount,
  onDeleteAccount,
}: AccountsViewProps) {
  const [tab, setTab] = useState<'microsoft' | 'crack' | 'elyby'>('microsoft');
  const [crackName, setCrackName] = useState('');
  const [elyUser, setElyUser] = useState('');
  const [elyPassword, setElyPassword] = useState('');
  const [elyMode, setElyMode] = useState<'auth' | 'username'>('auth');
  const [msClientId, setMsClientId] = useState<string>(() => {
    try {
      return localStorage.getItem(MS_CLIENT_ID_KEY) || '';
    } catch {
      return '';
    }
  });
  const [msDevice, setMsDevice] = useState<MsDeviceCodeStart | null>(null);
  const [msPolling, setMsPolling] = useState(false);
  const [msLookupName, setMsLookupName] = useState('');
  const [msLookingUp, setMsLookingUp] = useState(false);
  const [copiedUuidId, setCopiedUuidId] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pollTimerRef = useRef<number | null>(null);
  const [avatarTargetId, setAvatarTargetId] = useState<string | null>(null);

  const stopMsPolling = () => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    setMsPolling(false);
  };

  useEffect(() => {
    return () => {
      if (pollTimerRef.current !== null) {
        window.clearInterval(pollTimerRef.current);
      }
    };
  }, []);

  const handleStartMsAuth = async () => {
    setError('');
    setNotice('');
    stopMsPolling();
    const cleanId = msClientId.trim();
    if (!cleanId) {
      setError('Vui lòng nhập Azure Application (Client) ID để đăng nhập Microsoft OAuth.');
      return;
    }
    try {
      localStorage.setItem(MS_CLIENT_ID_KEY, cleanId);
    } catch {
      // ignore
    }
    if (!isTauriRuntime()) {
      setError(
        'Đăng nhập Microsoft OAuth (Device Code → Xbox Live → Minecraft Services) chỉ chạy trực tiếp trong ứng dụng Desktop (.exe) để tránh chặn CORS của trình duyệt.'
      );
      return;
    }
    setLoading(true);
    try {
      const start = await startMicrosoftDeviceAuth(cleanId);
      setMsDevice(start);
      setMsPolling(true);
      setNotice('Đã tạo mã xác minh Microsoft! Nhấn sao chép mã và đăng nhập trong trình duyệt.');
      void openExternalUrl(start.verificationUri || 'https://www.microsoft.com/link');

      const intervalMs = Math.max(4, start.interval || 5) * 1000;
      const deadline = Date.now() + Math.max(60, start.expiresIn || 600) * 1000;

      pollTimerRef.current = window.setInterval(() => {
        if (Date.now() > deadline) {
          stopMsPolling();
          setMsDevice(null);
          setError('Mã xác minh Microsoft đã hết hạn. Vui lòng tạo mã mới.');
          return;
        }
        void pollMicrosoftDeviceAuth(cleanId, start.deviceCode)
          .then((res) => {
            if (res.status === 'pending') return;
            stopMsPolling();
            setMsDevice(null);
            if (res.status === 'ok' && res.username && res.uuid && res.accessToken) {
              const dashedUuid = res.uuid.includes('-')
                ? res.uuid
                : res.uuid.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
              const account: PlayerAccount = {
                id: `ms-${Date.now()}`,
                username: res.username,
                uuid: dashedUuid,
                type: 'microsoft',
                skinUrl: `https://mc-heads.net/avatar/${encodeURIComponent(dashedUuid)}/128`,
                msVerified: true,
                accessToken: res.accessToken,
                xuid: res.xuid,
                createdAt: new Date().toISOString(),
                lastUsedAt: new Date().toISOString(),
              };
              onAddAccount(account);
              setNotice(`Đăng nhập Microsoft thành công! Chào mừng ${res.username}.`);
            } else {
              setError(res.message || 'Xác thực Microsoft không thành công.');
            }
          })
          .catch((err) => {
            stopMsPolling();
            setMsDevice(null);
            setError(err instanceof Error ? err.message : 'Lỗi xác thực Microsoft.');
          });
      }, intervalMs);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể tạo mã xác minh Microsoft từ backend Tauri.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLookupJavaProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = msLookupName.trim().replace(/[^a-zA-Z0-9_]/g, '').slice(0, 16);
    if (clean.length < 3) {
      setError('Vui lòng nhập tên nhân vật Minecraft Java hợp lệ (ít nhất 3 ký tự).');
      return;
    }
    setMsLookingUp(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch(`https://playerdb.co/api/player/minecraft/${encodeURIComponent(clean)}`);
      if (!res.ok) throw new Error('Không tìm thấy tài khoản Minecraft Java này.');
      const data = (await res.json()) as {
        success?: boolean;
        data?: { player?: { username?: string; id?: string; avatar?: string } };
      };
      const player = data?.data?.player;
      if (!data.success || !player?.username || !player?.id) {
        throw new Error('Không tìm thấy tài khoản Minecraft Java này.');
      }
      const account: PlayerAccount = {
        id: `ms-preview-${Date.now()}`,
        username: player.username,
        uuid: player.id,
        type: 'microsoft',
        skinUrl: `https://mc-heads.net/avatar/${encodeURIComponent(player.id)}/128`,
        msVerified: false,
        createdAt: new Date().toISOString(),
        lastUsedAt: new Date().toISOString(),
      };
      onAddAccount(account);
      setMsLookupName('');
      setNotice(
        `Đã liên kết hồ sơ skin & UUID "${player.username}" (chưa xác thực OAuth — để vào server bản quyền hãy đăng nhập bằng mã Device Code).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tra cứu hồ sơ Minecraft Java.');
    } finally {
      setMsLookingUp(false);
    }
  };

  const handleCopyUuid = (id: string, uuid: string) => {
    void navigator.clipboard?.writeText(uuid).catch(() => {});
    setCopiedUuidId(id);
    window.setTimeout(() => setCopiedUuidId((prev) => (prev === id ? null : prev)), 1500);
  };

  const handleTriggerAvatarUpload = (accountId: string) => {
    setAvatarTargetId(accountId);
    fileInputRef.current?.click();
  };

  const handleAvatarFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !avatarTargetId) return;
    if (!file.type.startsWith('image/')) {
      setError('Vui lòng chọn tệp hình ảnh (PNG, JPG, WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const img = new Image();
      img.onload = () => {
        const size = 128;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const compressed = canvas.toDataURL('image/png', 0.9);
        onUpdateAccount(avatarTargetId, { avatarUrl: compressed });
        setError('');
        setNotice('Đã cập nhật avatar tài khoản.');
        setAvatarTargetId(null);
      };
      img.onerror = () => {
        setError('Không thể đọc tệp ảnh này.');
        setAvatarTargetId(null);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleAddCrack = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    const clean = crackName.trim().replace(/[^a-zA-Z0-9_]/g, '').slice(0, 16);
    if (clean.length < 3) {
      setError('Tên tài khoản Crack cần tối thiểu 3 ký tự (chữ, số, dấu gạch dưới).');
      return;
    }
    const account: PlayerAccount = {
      id: `crack-${Date.now()}`,
      username: clean,
      uuid: generateOfflineUuid(clean),
      type: 'crack',
      createdAt: new Date().toISOString(),
      lastUsedAt: new Date().toISOString(),
    };
    onAddAccount(account);
    setCrackName('');
    setNotice(`Đã tạo tài khoản Crack "${clean}".`);
  };

  const handleAddElyBy = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (elyMode === 'username') {
      const clean = elyUser.trim().replace(/[^a-zA-Z0-9_]/g, '').slice(0, 20);
      if (clean.length < 3) {
        setError('Vui lòng nhập tên tài khoản Ely.by hợp lệ (ít nhất 3 ký tự).');
        return;
      }
      const account: PlayerAccount = {
        id: `ely-${Date.now()}`,
        username: clean,
        uuid: generateOfflineUuid(clean),
        type: 'elyby',
        skinUrl: `/api/auth/elyby/skin/${encodeURIComponent(clean)}`,
        elyVerified: false,
        createdAt: new Date().toISOString(),
        lastUsedAt: new Date().toISOString(),
      };
      onAddAccount(account);
      setElyUser('');
      setNotice(`Đã thêm tài khoản Ely.by "${clean}" (tự động gắn authlib-injector khi xuất Client).`);
      return;
    }

    if (!elyUser.trim() || !elyPassword) {
      setError('Vui lòng nhập email/tên đăng nhập và mật khẩu Ely.by.');
      return;
    }
    setLoading(true);
    try {
      const res = await authenticateElyBy(elyUser.trim(), elyPassword);
      const account: PlayerAccount = {
        id: `ely-${Date.now()}`,
        username: res.username,
        uuid: res.uuid || generateOfflineUuid(res.username),
        type: 'elyby',
        skinUrl: `/api/auth/elyby/skin/${encodeURIComponent(res.username)}`,
        elyVerified: true,
        createdAt: new Date().toISOString(),
        lastUsedAt: new Date().toISOString(),
      };
      onAddAccount(account);
      setElyUser('');
      setElyPassword('');
      setNotice(`Đăng nhập Ely.by thành công với tài khoản "${res.username}". Mật khẩu không được lưu lại.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xác thực Ely.by thất bại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl animate-ops-enter">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#f0f4f3] tracking-tight">
          Tài khoản Microsoft, Ely.by &amp; Crack
        </h1>
        <p className="mt-1 text-sm text-[#8da2a5]">
          Đăng nhập Microsoft bản quyền (OAuth Device Code), kết nối Ely.by hoặc tạo tài khoản Crack (Offline) cho máy chủ riêng.
        </p>
      </div>

      {/* Add Account Panel */}
      <section className="rounded-xl border border-[#202831] bg-[#0f1317] p-6 space-y-5">
        <div className="inline-flex flex-wrap items-center p-1 rounded-lg bg-[#090c10] border border-[#1d252f] gap-1">
          <button
            type="button"
            onClick={() => {
              setTab('microsoft');
              setError('');
              setNotice('');
            }}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'microsoft'
                ? 'bg-sky-500 text-[#04121b]'
                : 'text-[#9ab0b3] hover:text-white'
            }`}
          >
            Microsoft (Bản quyền)
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('crack');
              setError('');
              setNotice('');
            }}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'crack'
                ? 'bg-emerald-500 text-[#061510]'
                : 'text-[#9ab0b3] hover:text-white'
            }`}
          >
            Tạo acc Crack (Offline)
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('elyby');
              setError('');
              setNotice('');
            }}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'elyby'
                ? 'bg-violet-500 text-white'
                : 'text-[#9ab0b3] hover:text-white'
            }`}
          >
            Kết nối Ely.by
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-200">
            {error}
          </div>
        )}
        {notice && (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-200">
            {notice}
          </div>
        )}

        {tab === 'microsoft' ? (
          <div className="space-y-5">
            {/* Official OAuth Device Code Flow */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={msClientId}
                  onChange={(e) => setMsClientId(e.target.value)}
                  placeholder="Azure App Client ID (miễn phí trên portal.azure.com)"
                  className="flex-1 rounded-lg border border-[#26313d] bg-[#090c10] px-4 py-2.5 text-sm font-mono text-[#f0f4f3] placeholder:text-[#5c6f75] focus:border-sky-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handleStartMsAuth()}
                  disabled={loading || msPolling}
                  className="ops-cta-sheen inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-sm font-semibold text-[#04121b] transition-colors whitespace-nowrap"
                >
                  {loading || msPolling ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <KeyRound className="h-4 w-4" />
                  )}
                  <span>{msPolling ? 'Đang chờ xác minh...' : 'Đăng nhập Microsoft'}</span>
                </button>
                {msPolling && (
                  <button
                    type="button"
                    onClick={() => {
                      stopMsPolling();
                      setMsDevice(null);
                    }}
                    className="px-3.5 py-2.5 rounded-lg border border-[#2a3846] bg-[#141a22] text-xs font-medium text-[#dce7e8] hover:bg-[#1e2733] whitespace-nowrap"
                  >
                    Hủy
                  </button>
                )}
              </div>

              {msDevice && (
                <div className="rounded-xl border border-sky-500/45 bg-sky-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs text-sky-200">
                      Mở trình duyệt tại <span className="font-mono underline">microsoft.com/link</span> và nhập mã:
                    </div>
                    <div className="font-mono text-2xl font-bold tracking-widest text-white tabular-nums">
                      {msDevice.userCode}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(msDevice.userCode).catch(() => {});
                        setCopiedCode(true);
                        window.setTimeout(() => setCopiedCode(false), 1500);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-xs font-semibold text-[#04121b] whitespace-nowrap"
                    >
                      {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copiedCode ? 'Đã sao chép' : 'Sao chép mã'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void openExternalUrl(msDevice.verificationUri || 'https://www.microsoft.com/link')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-sky-400/40 bg-[#0d1822] text-xs font-medium text-sky-200 hover:bg-sky-500/20 whitespace-nowrap"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Mở link</span>
                    </button>
                  </div>
                </div>
              )}

              <p className="text-xs text-[#80959a] leading-relaxed">
                Dùng chuẩn OAuth 2.0 Device Code (giống Prism Launcher / Modrinth App, không cần mật khẩu hay client secret). Không lưu thông tin nhạy cảm lên server trung gian.
                {' '}
                <button
                  type="button"
                  onClick={() =>
                    void openExternalUrl('https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade')
                  }
                  className="text-sky-400 hover:underline"
                >
                  Lấy Azure Client ID miễn phí →
                </button>
              </p>
            </div>

            {/* Quick Mojang UUID / Skin preview lookup */}
            <form onSubmit={handleLookupJavaProfile} className="pt-4 border-t border-[#1d252f] space-y-2.5">
              <div className="text-xs font-medium text-[#b5c6ca]">
                Liên kết nhanh Skin &amp; UUID bản quyền (chưa xác thực OAuth)
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={msLookupName}
                  onChange={(e) => setMsLookupName(e.target.value)}
                  placeholder="Nhập tên Minecraft Java (ví dụ: Dream, Notch...)"
                  maxLength={16}
                  className="flex-1 rounded-lg border border-[#26313d] bg-[#090c10] px-4 py-2 text-sm font-mono text-[#f0f4f3] placeholder:text-[#5c6f75] focus:border-sky-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={msLookingUp}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 disabled:opacity-60 text-xs font-semibold text-sky-300 transition-colors whitespace-nowrap"
                >
                  {msLookingUp ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserPlus className="h-3.5 w-3.5" />}
                  <span>Lấy skin &amp; UUID</span>
                </button>
              </div>
            </form>
          </div>
        ) : tab === 'crack' ? (
          <form onSubmit={handleAddCrack} className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={crackName}
                onChange={(e) => setCrackName(e.target.value)}
                placeholder="Nhập tên nhân vật (ví dụ: SteveVN_2026)"
                maxLength={16}
                className="flex-1 rounded-lg border border-[#26313d] bg-[#090c10] px-4 py-2.5 text-sm font-mono text-[#f0f4f3] placeholder:text-[#5c6f75] focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  const base =
                    RANDOM_GAMER_NAMES[
                      Math.floor(Math.random() * RANDOM_GAMER_NAMES.length)
                    ];
                  const num = Math.floor(10 + Math.random() * 89);
                  setCrackName(`${base}${num}`.slice(0, 16));
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#26313d] bg-[#141a22] hover:bg-[#1e2733] text-xs font-medium text-[#dce7e8] transition-colors whitespace-nowrap"
                title="Tạo tên ngẫu nhiên"
              >
                <Shuffle className="h-3.5 w-3.5" />
                <span>Ngẫu nhiên</span>
              </button>
              <button
                type="submit"
                className="ops-cta-sheen inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-sm font-semibold text-[#061510] transition-colors whitespace-nowrap"
              >
                <UserPlus className="h-4 w-4" />
                <span>Tạo tài khoản Crack</span>
              </button>
            </div>
            <p className="text-xs text-[#80959a]">
              Tài khoản Crack tự động tạo UUID Offline chuẩn Java để lưu dữ liệu thế giới ổn định.
            </p>
          </form>
        ) : (
          <form onSubmit={handleAddElyBy} className="space-y-4">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => setElyMode('auth')}
                className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
                  elyMode === 'auth'
                    ? 'bg-[#211b36] text-violet-300'
                    : 'text-[#8ea1a6] hover:text-white'
                }`}
              >
                Xác thực trực tiếp Ely.by
              </button>
              <button
                type="button"
                onClick={() => setElyMode('username')}
                className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
                  elyMode === 'username'
                    ? 'bg-[#211b36] text-violet-300'
                    : 'text-[#8ea1a6] hover:text-white'
                }`}
              >
                Chỉ liên kết tên người dùng
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={elyUser}
                onChange={(e) => setElyUser(e.target.value)}
                placeholder={elyMode === 'auth' ? 'Email hoặc tên đăng nhập Ely.by' : 'Tên tài khoản Ely.by'}
                className="rounded-lg border border-[#26313d] bg-[#090c10] px-4 py-2.5 text-sm text-[#f0f4f3] placeholder:text-[#5c6f75] focus:border-violet-500 focus:outline-none"
              />
              {elyMode === 'auth' && (
                <input
                  type="password"
                  value={elyPassword}
                  onChange={(e) => setElyPassword(e.target.value)}
                  placeholder="Mật khẩu Ely.by (không lưu trữ)"
                  className="rounded-lg border border-[#26313d] bg-[#090c10] px-4 py-2.5 text-sm text-[#f0f4f3] placeholder:text-[#5c6f75] focus:border-violet-500 focus:outline-none"
                />
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs text-[#899ea4]">
                <ShieldCheck className="h-4 w-4 text-violet-400" />
                <span>Mật khẩu chỉ gửi HTTPS tới authserver.ely.by, không lưu trên máy hoặc server.</span>
              </span>
              <button
                type="submit"
                disabled={loading}
                className="ops-cta-sheen inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-500 hover:bg-violet-400 disabled:opacity-60 text-sm font-semibold text-white transition-colors whitespace-nowrap"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
                <span>{elyMode === 'auth' ? 'Đăng nhập Ely.by' : 'Liên kết tên Ely.by'}</span>
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Hidden file input for avatar uploads */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={handleAvatarFileSelected}
      />

      {/* Account List */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-[#f0f4f3]">
          Danh sách tài khoản ({accounts.length})
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {accounts.map((acc) => {
            const isActive = acc.id === activeAccountId;
            return (
              <div
                key={acc.id}
                className={`ops-card-hover flex items-center justify-between gap-4 rounded-xl border p-4 ${
                  isActive
                    ? acc.type === 'microsoft'
                      ? 'border-sky-500/70 bg-[#101c26]'
                      : acc.type === 'elyby'
                      ? 'border-violet-500/70 bg-[#171324]'
                      : 'border-emerald-500/70 bg-[#111e1a]'
                    : 'border-[#202831] bg-[#0f1317]'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="relative group/avatar shrink-0">
                    <SafeImage
                      src={resolveAccountAvatar(acc)}
                      alt={acc.username}
                      className="h-12 w-12 rounded-lg object-cover bg-[#192028]"
                      fallbackClassName="h-12 w-12 rounded-lg"
                      fallbackLabel={acc.username}
                    />
                    <button
                      type="button"
                      onClick={() => handleTriggerAvatarUpload(acc.id)}
                      title="Đổi avatar"
                      aria-label={`Đổi avatar cho ${acc.username}`}
                      className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/60 text-white opacity-0 group-hover/avatar:opacity-100 focus-visible:opacity-100 transition-opacity"
                    >
                      <Camera className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-display font-semibold text-base text-[#f0f4f3] truncate">
                        {acc.username}
                      </span>
                      <span
                        className={`text-xs font-medium shrink-0 ${
                          acc.type === 'microsoft'
                            ? 'text-sky-400'
                            : acc.type === 'elyby'
                            ? 'text-violet-400'
                            : 'text-emerald-400'
                        }`}
                      >
                        {acc.type === 'microsoft'
                          ? acc.msVerified
                            ? 'Microsoft · Đã xác thực'
                            : 'Microsoft (Skin/UUID)'
                          : acc.type === 'elyby'
                          ? acc.elyVerified
                            ? 'Ely.by Đã xác minh'
                            : 'Ely.by'
                          : getAccountTypeLabel(acc.type)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#7f9499] truncate tabular-nums">
                      <span className="truncate">UUID: {acc.uuid}</span>
                      <button
                        type="button"
                        onClick={() => handleCopyUuid(acc.id, acc.uuid)}
                        className="text-[#7f9499] hover:text-white shrink-0"
                        title="Sao chép UUID"
                        aria-label={`Sao chép UUID ${acc.username}`}
                      >
                        {copiedUuidId === acc.id ? (
                          <Check className="h-3 w-3 text-emerald-400" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleTriggerAvatarUpload(acc.id)}
                    className="p-2 rounded-md text-[#8da1a6] hover:text-emerald-400 hover:bg-[#162320] transition-colors"
                    title="Đổi avatar"
                    aria-label={`Đổi avatar ${acc.username}`}
                  >
                    <Camera className="h-4 w-4" />
                  </button>
                  {acc.avatarUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateAccount(acc.id, { avatarUrl: undefined });
                        setNotice('Đã đặt lại avatar mặc định Opsidian.');
                      }}
                      className="p-2 rounded-md text-[#8da1a6] hover:text-amber-300 hover:bg-[#231f16] transition-colors"
                      title="Đặt lại avatar mặc định"
                      aria-label={`Đặt lại avatar ${acc.username}`}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectAccount(acc.id)}
                    disabled={isActive}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#1a2924] text-emerald-400 cursor-default'
                        : 'bg-[#19212a] hover:bg-[#24303c] text-[#eef4f3]'
                    }`}
                  >
                    {isActive && <Check className="h-3.5 w-3.5" />}
                    <span>{isActive ? 'Đang dùng' : 'Chọn'}</span>
                  </button>
                  {accounts.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteAccount(acc.id)}
                      className="p-2 rounded-md text-[#8da1a6] hover:text-rose-400 hover:bg-[#261719] transition-colors"
                      aria-label={`Xóa tài khoản ${acc.username}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
