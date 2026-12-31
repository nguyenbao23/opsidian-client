import { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Clock,
  Coins,
  Gift,
  Maximize2,
  PackageOpen,
  Pause,
  PawPrint,
  Play,
  RotateCcw,
  Search,
  Shirt,
  Sparkles,
  X,
} from 'lucide-react';
import type { NavView, StoreCategory, StoreItem, StoreRarity, WalletState } from '../types';
import {
  LUCKY_SPIN_PRICE_1,
  LUCKY_SPIN_PRICE_10,
  LUCKY_WHEEL_RATES,
  STORE_ITEMS,
} from '../lib/constants';
import type { PreviewHandle } from '../lib/store3dEngine';
import { StoreItem3D } from './StoreItem3D';
import { LuckyWheelModal, type SpinRollResult } from './LuckyWheelModal';

interface StoreViewProps {
  wallet: WalletState;
  onBuyItem: (item: StoreItem) => void;
  onEquipItem: (item: StoreItem) => void;
  onClaimDaily: () => void;
  onCommitSpins: (results: SpinRollResult[], spinCost: number) => void;
  onNavigate: (view: NavView) => void;
}

const RARITY_STYLES: Record<StoreRarity, { label: string; border: string; text: string; bg: string }> = {
  common: { label: 'Phổ thông', border: 'border-[#2b3847]', text: 'text-[#a8bcc0]', bg: 'from-[#172029]/85' },
  rare: { label: 'Hiếm', border: 'border-sky-500/40', text: 'text-sky-300', bg: 'from-sky-500/14' },
  epic: { label: 'Sử thi', border: 'border-violet-500/45', text: 'text-violet-300', bg: 'from-violet-500/16' },
  legendary: { label: 'Huyền thoại', border: 'border-amber-400/50', text: 'text-amber-300', bg: 'from-amber-500/20' },
};

type FilterTab = 'all' | StoreCategory | 'owned';

export function StoreView({
  wallet,
  onBuyItem,
  onEquipItem,
  onClaimDaily,
  onCommitSpins,
  onNavigate,
}: StoreViewProps) {
  const [tab, setTab] = useState<FilterTab>('all');
  const [rarityFilter, setRarityFilter] = useState<'all' | StoreRarity>('all');
  const [sortBy, setSortBy] = useState<'default' | 'price_asc' | 'price_desc' | 'rarity_desc'>('default');
  const [query, setQuery] = useState('');
  const [inspectedItem, setInspectedItem] = useState<StoreItem | null>(null);
  const [inspectAutoRotate, setInspectAutoRotate] = useState(true);
  const [wheelOpen, setWheelOpen] = useState(false);
  const inspectorHandleRef = useRef<PreviewHandle | null>(null);

  const today = new Date().toISOString().slice(0, 10);
  const canClaimDaily = wallet.lastDailyClaimDate !== today;
  const secondsInCurrentMinute = wallet.secondsPlayedInGame % 60;
  const minutesEarnedTotal = Math.floor(wallet.secondsPlayedInGame / 60);

  const collectionPct = STORE_ITEMS.length > 0
    ? Math.min(100, Math.round((wallet.ownedItemIds.length / STORE_ITEMS.length) * 100))
    : 0;

  const RARITY_RANK: Record<StoreRarity, number> = {
    common: 1,
    rare: 2,
    epic: 3,
    legendary: 4,
  };

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return STORE_ITEMS.filter((item) => {
      if (tab === 'owned' && !wallet.ownedItemIds.includes(item.id)) return false;
      if (tab !== 'all' && tab !== 'owned' && item.category !== tab) return false;
      if (rarityFilter !== 'all' && item.rarity !== rarityFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    })
      .slice()
      .sort((a, b) => {
        if (sortBy === 'price_asc') return a.price - b.price;
        if (sortBy === 'price_desc') return b.price - a.price;
        if (sortBy === 'rarity_desc') return RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity] || b.price - a.price;
        return 0;
      });
  }, [tab, rarityFilter, sortBy, query, wallet.ownedItemIds]);

  const equippedEmote = STORE_ITEMS.find((i) => i.id === wallet.equippedEmoteId);
  const equippedCosmetic = STORE_ITEMS.find((i) => i.id === wallet.equippedCosmeticId);
  const equippedPet = STORE_ITEMS.find((i) => i.id === wallet.equippedPetId);

  const isEquipped = (item: StoreItem) =>
    (item.category === 'emote' && wallet.equippedEmoteId === item.id) ||
    (item.category === 'cosmetic' && wallet.equippedCosmeticId === item.id) ||
    (item.category === 'pet' && wallet.equippedPetId === item.id);

  const inspectOwned = inspectedItem ? wallet.ownedItemIds.includes(inspectedItem.id) : false;
  const inspectEquipped = inspectedItem ? isEquipped(inspectedItem) : false;
  const inspectAfford = inspectedItem ? wallet.coins >= inspectedItem.price : false;

  return (
    <div className="space-y-6 animate-ops-enter">
      {/* Header Banner + Live Coin Balance */}
      <section className="relative overflow-hidden rounded-2xl border border-amber-500/25 bg-gradient-to-r from-[#13191d] via-[#171321] to-[#0f171a] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <div className="text-xs font-semibold uppercase tracking-widest text-amber-400">
            Cửa hàng Opsidian 3D · 1 phút chơi = +1 Xu
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            Đổi Xu lấy Hành động, Cosmetic &amp; Pet 3D
          </h1>
          <p className="text-sm text-[#a6bac0] leading-relaxed">
            Kéo chuột trực tiếp trên mọi khung xem trước để xoay 360° nhân vật Steve 3D, trang phục đang đeo hoặc thú cưng voxel độc lập.
          </p>
          <div className="pt-1 flex flex-wrap items-center gap-3 text-xs">
            <div className="inline-flex items-center gap-2 rounded-lg border border-[#2a3644] bg-[#0b1015]/80 px-3 py-2 text-[#d7e5e6]">
              <Clock className="h-3.5 w-3.5 text-emerald-400" />
              <span className="tabular-nums">
                Đã chơi: <strong className="text-white">{minutesEarnedTotal} phút</strong> ({secondsInCurrentMinute}/60s tới +1 Xu)
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('gameui')}
              className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
            >
              Vào game cày Xu ngay →
            </button>
          </div>
          <div className="pt-2 max-w-sm space-y-1">
            <div className="flex justify-between text-[11px] text-[#9eb2b7] tabular-nums">
              <span>Tiến độ sưu tập</span>
              <span className="font-mono text-emerald-300">
                {wallet.ownedItemIds.length}/{STORE_ITEMS.length} ({collectionPct}%)
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[#1a222d] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-violet-400 to-amber-400 transition-all duration-300"
                style={{ width: `${collectionPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
          <div className="rounded-xl border border-amber-400/35 bg-[#0b0e12]/90 px-5 py-3.5 flex items-center gap-3">
            <Coins className="h-7 w-7 text-amber-400 shrink-0" />
            <div>
              <div className="text-[11px] uppercase tracking-wider text-[#9db0b5]">Số dư của bạn</div>
              <div className="font-mono text-2xl font-extrabold text-amber-300 tabular-nums leading-none mt-0.5">
                {wallet.coins.toLocaleString('vi-VN')} Xu
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={!canClaimDaily}
            onClick={onClaimDaily}
            className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
              canClaimDaily
                ? 'ops-cta-sheen bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-[#1b1202]'
                : 'bg-[#1a222c] text-[#7b9096] cursor-not-allowed'
            }`}
          >
            <Gift className="h-4 w-4" />
            <span>
              {canClaimDaily
                ? `Điểm danh +15 Xu (Chuỗi ${wallet.dailyStreak + 1})`
                : `Đã nhận hôm nay (Chuỗi ${wallet.dailyStreak})`}
            </span>
          </button>
        </div>
      </section>

      {/* Opsidian Mystery Chest Highlight Banner */}
      <section className="rounded-2xl border border-violet-500/35 bg-gradient-to-r from-[#160e29] via-[#121626] to-[#0a1b19] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-violet-300">
            <PackageOpen className="h-4 w-4 text-amber-300" />
            <span>
              Rương May mắn · Phổ thông {LUCKY_WHEEL_RATES.common}% · Hiếm{' '}
              {LUCKY_WHEEL_RATES.rare}% · Sử thi {LUCKY_WHEEL_RATES.epic}% · Huyền thoại{' '}
              {LUCKY_WHEEL_RATES.legendary}%
            </span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-white">
            Mở rương Opsidian bằng Xu để săn Emote, Cosmetic &amp; Pet 3D
          </h2>
          <p className="text-xs text-[#9cb0b8]">
            Giá mở: <strong className="text-amber-300">Mở 1 rương = {LUCKY_SPIN_PRICE_1} Xu</strong> ·{' '}
            <strong className="text-amber-300">Mở 10 rương = {LUCKY_SPIN_PRICE_10} Xu</strong> (tiết kiệm 10 Xu). Vật phẩm trùng tự hoàn Xu!
          </p>
        </div>

        <button
          type="button"
          onClick={() => setWheelOpen(true)}
          className="ops-cta-sheen inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-amber-400 hover:brightness-110 text-white text-sm font-extrabold shadow-lg shadow-violet-900/35 whitespace-nowrap shrink-0"
        >
          <PackageOpen className="h-4 w-4" />
          <span>Mở Rương</span>
        </button>
      </section>

      {/* Currently Equipped Loadout with Live Mini 3D Previews */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {[
          { label: 'Hành động đang dùng', item: equippedEmote, emptyIcon: Sparkles },
          { label: 'Cosmetic đang mặc', item: equippedCosmetic, emptyIcon: Shirt },
          { label: 'Pet đi theo', item: equippedPet, emptyIcon: PawPrint },
        ].map(({ label, item, emptyIcon: EmptyIcon }) => (
          <div
            key={label}
            className="rounded-xl border border-[#202831] bg-[#0f1317] p-3.5 flex items-center gap-3.5"
          >
            <div className="h-16 w-16 rounded-lg bg-[#090c10] border border-[#1d2732] overflow-hidden flex items-center justify-center shrink-0">
              {item ? (
                <StoreItem3D
                  category={item.category}
                  kind={item.iconKind}
                  accent={item.accent}
                  secondary={item.secondary}
                  className="h-16 w-16"
                  interactive={false}
                />
              ) : (
                <EmptyIcon className="h-5 w-5 text-[#5c7178]" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] text-[#7d9297]">{label}</div>
              <div className="font-display text-sm font-bold text-[#f0f4f3] truncate">
                {item ? item.name : 'Chưa trang bị'}
              </div>
              {item && (
                <button
                  type="button"
                  onClick={() => {
                    setInspectedItem(item);
                    setInspectAutoRotate(true);
                  }}
                  className={`text-[10px] font-medium hover:underline ${RARITY_STYLES[item.rarity].text}`}
                >
                  {RARITY_STYLES[item.rarity].label} · Xem 3D →
                </button>
              )}
            </div>
          </div>
        ))}
      </section>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `Tất cả (${STORE_ITEMS.length})` },
              { id: 'emote', label: 'Hành động' },
              { id: 'cosmetic', label: 'Cosmetic' },
              { id: 'pet', label: 'Pet' },
              { id: 'owned', label: `Đã sở hữu (${wallet.ownedItemIds.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                tab === item.id
                  ? 'bg-emerald-500 text-[#061510]'
                  : 'bg-[#0f1317] border border-[#202831] text-[#9eb2b7] hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={rarityFilter}
            onChange={(e) => setRarityFilter(e.target.value as 'all' | StoreRarity)}
            aria-label="Lọc theo độ hiếm"
            className="rounded-lg border border-[#202831] bg-[#0f1317] px-2.5 py-2 text-xs text-[#d5e3e5] focus:border-emerald-500 focus:outline-none"
          >
            <option value="all">Mọi độ hiếm</option>
            <option value="common">Phổ thông</option>
            <option value="rare">Hiếm</option>
            <option value="epic">Sử thi</option>
            <option value="legendary">Huyền thoại</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as 'default' | 'price_asc' | 'price_desc' | 'rarity_desc')
            }
            aria-label="Sắp xếp vật phẩm"
            className="rounded-lg border border-[#202831] bg-[#0f1317] px-2.5 py-2 text-xs text-[#d5e3e5] focus:border-emerald-500 focus:outline-none"
          >
            <option value="default">Mặc định</option>
            <option value="rarity_desc">Độ hiếm cao → thấp</option>
            <option value="price_asc">Giá thấp → cao</option>
            <option value="price_desc">Giá cao → thấp</option>
          </select>

          <div className="relative w-full sm:w-56">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#70858b]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm hành động, cánh, sói..."
              className="w-full rounded-lg border border-[#202831] bg-[#0f1317] pl-9 pr-3 py-2 text-xs text-[#f0f4f3] placeholder:text-[#5c6f75] focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Store Items Grid — Live 3D Interactive Previews */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredItems.map((item) => {
          const rarity = RARITY_STYLES[item.rarity];
          const owned = wallet.ownedItemIds.includes(item.id);
          const equipped = isEquipped(item);
          const canAfford = wallet.coins >= item.price;

          return (
            <article
              key={item.id}
              className={`rounded-2xl border ${rarity.border} bg-[#0f1317] overflow-hidden flex flex-col justify-between transition-colors hover:border-opacity-90`}
            >
              <div className={`relative h-52 bg-gradient-to-b ${rarity.bg} via-[#0c1118] to-[#080b0f] overflow-hidden`}>
                <span className={`pointer-events-none absolute top-2.5 left-3 z-10 text-[10px] font-bold uppercase tracking-wider ${rarity.text}`}>
                  {rarity.label}
                </span>
                <span className="pointer-events-none absolute top-2.5 right-3 z-10 text-[10px] uppercase tracking-wider text-[#90a5ab]">
                  {item.category === 'emote' ? 'Steve 3D' : item.category === 'cosmetic' ? 'Trang bị 3D' : 'Pet 3D'}
                </span>

                <StoreItem3D
                  category={item.category}
                  kind={item.iconKind}
                  accent={item.accent}
                  secondary={item.secondary}
                  className="w-full h-full"
                />

                <button
                  type="button"
                  onClick={() => {
                    setInspectedItem(item);
                    setInspectAutoRotate(true);
                  }}
                  title="Phóng to xoay 360°"
                  className="absolute bottom-2.5 right-2.5 z-10 p-1.5 rounded-md bg-[#0a0f15]/85 hover:bg-emerald-500 text-[#c9dadd] hover:text-[#061510] border border-white/10 transition-colors"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="p-4 flex flex-col gap-3 flex-1 justify-between">
                <div className="space-y-1">
                  <h2 className="font-display text-sm font-bold text-[#f0f4f3] truncate">
                    {item.name}
                  </h2>
                  <p className="text-xs text-[#899ea3] leading-relaxed line-clamp-2">
                    {item.description}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#1b232c]">
                  {owned ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                      <Check className="h-3.5 w-3.5" />
                      <span>Đã sở hữu</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-mono text-sm font-bold text-amber-300 tabular-nums">
                      <Coins className="h-3.5 w-3.5 text-amber-400" />
                      <span>{item.price}</span>
                    </span>
                  )}

                  {owned ? (
                    <button
                      type="button"
                      onClick={() => onEquipItem(item)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        equipped
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-[#1a222c] hover:bg-emerald-500 hover:text-[#061510] text-[#dce7e6]'
                      }`}
                    >
                      {equipped ? 'Đang dùng' : 'Trang bị'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyItem(item)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                        canAfford
                          ? 'bg-amber-400 hover:bg-amber-300 text-[#1b1202]'
                          : 'bg-[#1a222c] text-[#6d8288] cursor-not-allowed'
                      }`}
                    >
                      {canAfford ? 'Mua ngay' : 'Thiếu Xu'}
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Expanded 3D Inspector Modal (portaled to body, no backdrop-blur over WebGL) */}
      {inspectedItem &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/82"
            role="dialog"
            aria-modal="true"
            aria-label={`Xem trước 3D: ${inspectedItem.name}`}
            onClick={() => setInspectedItem(null)}
          >
          <div
            className={`relative w-full max-w-2xl rounded-2xl border ${RARITY_STYLES[inspectedItem.rarity].border} bg-[#0b0f14] overflow-hidden shadow-2xl animate-ops-modal`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top title overlay */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#1c2632] bg-[#090d12]">
              <div className="min-w-0">
                <div className={`text-[10px] font-bold uppercase tracking-wider ${RARITY_STYLES[inspectedItem.rarity].text}`}>
                  {RARITY_STYLES[inspectedItem.rarity].label} ·{' '}
                  {inspectedItem.category === 'emote'
                    ? 'Hành động Steve 3D'
                    : inspectedItem.category === 'cosmetic'
                    ? 'Trang phục trên Steve 3D'
                    : 'Thú cưng 3D độc lập'}
                </div>
                <h2 className="font-display text-lg font-bold text-white truncate">
                  {inspectedItem.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInspectedItem(null)}
                className="p-2 rounded-lg text-[#92a7ac] hover:text-white hover:bg-[#19222d]"
                aria-label="Đóng"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Unobstructed 3D Center Stage */}
            <div className={`relative h-[360px] sm:h-[420px] bg-gradient-to-b ${RARITY_STYLES[inspectedItem.rarity].bg} via-[#0b1017] to-[#070a0e]`}>
              <StoreItem3D
                category={inspectedItem.category}
                kind={inspectedItem.iconKind}
                accent={inspectedItem.accent}
                secondary={inspectedItem.secondary}
                className="w-full h-full"
                autoRotate={inspectAutoRotate}
                allowZoom
                handleRef={inspectorHandleRef}
              />

              {/* Compact Bottom Control Dock */}
              <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-xl border border-white/12 bg-[#0b1016]/92 px-3 py-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => setInspectAutoRotate((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[#dce7e8] hover:bg-[#1a2430] whitespace-nowrap"
                >
                  {inspectAutoRotate ? <Pause className="h-3.5 w-3.5 text-emerald-400" /> : <Play className="h-3.5 w-3.5 text-emerald-400" />}
                  <span>{inspectAutoRotate ? 'Tạm dừng xoay' : 'Tự xoay'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => inspectorHandleRef.current?.resetView()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[#dce7e8] hover:bg-[#1a2430] whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Góc mặc định</span>
                </button>
              </div>
            </div>

            {/* Footer info + buy/equip action */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 border-t border-[#1c2632] bg-[#090d12]">
              <div className="space-y-0.5">
                <p className="text-xs text-[#9cb0b5] leading-relaxed">
                  {inspectedItem.description}
                </p>
                <p className="text-[11px] text-[#6d8288]">
                  Kéo chuột để xoay 360° · Cuộn chuột để phóng to / thu nhỏ
                </p>
              </div>

              {inspectOwned ? (
                <button
                  type="button"
                  onClick={() => onEquipItem(inspectedItem)}
                  className={`px-5 py-2.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                    inspectEquipped
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-emerald-500 hover:bg-emerald-400 text-[#061510]'
                  }`}
                >
                  {inspectEquipped ? 'Đang trang bị' : 'Trang bị ngay'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!inspectAfford}
                  onClick={() => onBuyItem(inspectedItem)}
                  className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                    inspectAfford
                      ? 'bg-amber-400 hover:bg-amber-300 text-[#1b1202]'
                      : 'bg-[#1a222c] text-[#6d8288] cursor-not-allowed'
                  }`}
                >
                  <Coins className="h-3.5 w-3.5" />
                  <span>{inspectAfford ? `Mua (${inspectedItem.price} Xu)` : `Thiếu ${inspectedItem.price - wallet.coins} Xu`}</span>
                </button>
              )}
            </div>
          </div>
        </div>,
          document.body
        )}
      {wheelOpen && (
        <LuckyWheelModal
          wallet={wallet}
          onClose={() => setWheelOpen(false)}
          onCommitSpins={onCommitSpins}
          onEquipItem={onEquipItem}
        />
      )}
    </div>
  );
}
