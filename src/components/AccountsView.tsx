import { useRef, useState } from 'react';
import { Camera, Check, Loader2, RotateCcw, ShieldCheck, Shuffle, Trash2, UserPlus } from 'lucide-react';
import type { PlayerAccount } from '../types';
import { authenticateElyBy } from '../lib/api';
import { generateOfflineUuid, RANDOM_GAMER_NAMES, resolveAccountAvatar } from '../lib/constants';
import { SafeImage } from './SafeImage';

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
  const [tab, setTab] = useState<'crack' | 'elyby'>('crack');
  const [crackName, setCrackName] = useState('');
  const [elyUser, setElyUser] = useState('');
  const [elyPassword, setElyPassword] = useState('');
  const [elyMode, setElyMode] = useState<'auth' | 'username'>('auth');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [avatarTargetId, setAvatarTargetId] = useState<string | null>(null);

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
          Tài khoản Crack &amp; Ely.by
        </h1>
        <p className="mt-1 text-sm text-[#8da2a5]">
          Tạo nhiều tài khoản Crack (Offline) hoặc kết nối Ely.by để dùng skin và đăng nhập máy chủ hỗ trợ authlib-injector.
        </p>
      </div>

      {/* Add Account Panel */}
      <section className="rounded-xl border border-[#202831] bg-[#0f1317] p-6 space-y-5">
        <div className="inline-flex items-center p-1 rounded-lg bg-[#090c10] border border-[#1d252f]">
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

        {tab === 'crack' ? (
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
                    ? acc.type === 'elyby'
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
                          acc.type === 'elyby' ? 'text-violet-400' : 'text-emerald-400'
                        }`}
                      >
                        {acc.type === 'elyby'
                          ? acc.elyVerified
                            ? 'Ely.by Đã xác minh'
                            : 'Ely.by'
                          : 'Crack'}
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-[#7f9499] truncate tabular-nums">
                      UUID: {acc.uuid}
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
