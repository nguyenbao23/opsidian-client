import { useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Coins,
  Gift,
  PawPrint,
  Search,
  Shirt,
  Sparkles,
} from 'lucide-react';
import type { NavView, StoreCategory, StoreItem, StoreRarity, WalletState } from '../types';
import { STORE_ITEMS } from '../lib/constants';
import { StoreItemArt } from './StoreItemArt';

interface StoreViewProps {
  wallet: WalletState;
  onBuyItem: (item: StoreItem) => void;
  onEquipItem: (item: StoreItem) => void;
  onClaimDaily: () => void;
  onNavigate: (view: NavView) => void;
}

const RARITY_STYLES: Record<StoreRarity, { label: string; border: string; text: string; bg: string }> = {
  common: { label: 'Phổ thông', border: 'border-[#2b3847]', text: 'text-[#a8bcc0]', bg: 'from-[#172029]/80' },
  rare: { label: 'Hiếm', border: 'border-sky-500/40', text: 'text-sky-300', bg: 'from-sky-500/12' },
  epic: { label: 'Sử thi', border: 'border-violet-500/45', text: 'text-violet-300', bg: 'from-violet-500/15' },
  legendary: { label: 'Huyền thoại', border: 'border-amber-400/50', text: 'text-amber-300', bg: 'from-amber-500/18' },
};

type FilterTab = 'all' | StoreCategory | 'owned';

export function StoreView({
  wallet,
  onBuyItem,
  onEquipItem,
  onClaimDaily,
  onNavigate,
}: StoreViewProps) {
  const [tab, setTab] = useState<FilterTab>('all');
  const [query, setQuery] = useState('');

  const today = new Date().toISOString().slice(0, 10);
  const canClaimDaily = wallet.lastDailyClaimDate !== today;
  const secondsInCurrentMinute = wallet.secondsPlayedInGame % 60;
  const minutesEarnedTotal = Math.floor(wallet.secondsPlayedInGame / 60);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return STORE_ITEMS.filter((item) => {
      if (tab === 'owned' && !wallet.ownedItemIds.includes(item.id)) return false;
      if (tab !== 'all' && tab !== 'owned' && item.category !== tab) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [tab, query, wallet.ownedItemIds]);

  const equippedEmote = STORE_ITEMS.find((i) => i.id === wallet.equippedEmoteId);
  const equippedCosmetic = STORE_ITEMS.find((i) => i.id === wallet.equippedCosmeticId);
  const equippedPet = STORE_ITEMS.find((i) => i.id === wallet.equippedPetId);

  const isEquipped = (item: StoreItem) =>
    (item.category === 'emote' && wallet.equippedEmoteId === item.id) ||
    (item.category === 'cosmetic' && wallet.equippedCosmeticId === item.id) ||
    (item.category === 'pet' && wallet.equippedPetId === item.id);

  return (
    <div className="space-y-6 animate-ops-enter">
      {/* Header Banner + Live Coin Balance */}
      <section className="relative overflow-hidden rounded-2xl border border-amber-500/25 bg-gradient-to-r from-[#13191d] via-[#171321] to-[#0f171a] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <div className="text-xs font-semibold uppercase tracking-widest text-amber-400">
            Cửa hàng Opsidian · 1 phút chơi = +1 Xu
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            Đổi Xu lấy Hành động, Cosmetic &amp; Pet
          </h1>
          <p className="text-sm text-[#a6bac0] leading-relaxed">
            Mở màn hình <span className="text-emerald-300 font-medium">Giao diện MC (PLAY)</span> để tự động tích lũy 1 Xu mỗi phút chơi thực tế. Tất cả vật phẩm mua bằng Xu đều miễn phí và hiển thị trực tiếp trong game.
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

      {/* Currently Equipped Loadout */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {[
          { label: 'Hành động đang dùng', item: equippedEmote, emptyIcon: Sparkles },
          { label: 'Cosmetic đang mặc', item: equippedCosmetic, emptyIcon: Shirt },
          { label: 'Pet đi theo', item: equippedPet, emptyIcon: PawPrint },
        ].map(({ label, item, emptyIcon: EmptyIcon }) => (
          <div
            key={label}
            className="rounded-xl border border-[#202831] bg-[#0f1317] p-4 flex items-center gap-3.5"
          >
            <div className="h-14 w-14 rounded-lg bg-[#090c10] border border-[#1d2732] flex items-center justify-center shrink-0">
              {item ? (
                <StoreItemArt
                  kind={item.iconKind}
                  accent={item.accent}
                  secondary={item.secondary}
                  className="h-11 w-11"
                />
              ) : (
                <EmptyIcon className="h-5 w-5 text-[#5c7178]" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-[11px] text-[#7d9297]">{label}</div>
              <div className="font-display text-sm font-bold text-[#f0f4f3] truncate">
                {item ? item.name : 'Chưa trang bị'}
              </div>
              {item && (
                <div className={`text-[10px] font-medium ${RARITY_STYLES[item.rarity].text}`}>
                  {RARITY_STYLES[item.rarity].label}
                </div>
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

        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#70858b]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm hành động, cánh, pet..."
            className="w-full rounded-lg border border-[#202831] bg-[#0f1317] pl-9 pr-3 py-2 text-xs text-[#f0f4f3] placeholder:text-[#5c6f75] focus:border-emerald-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Store Items Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredItems.map((item) => {
          const rarity = RARITY_STYLES[item.rarity];
          const owned = wallet.ownedItemIds.includes(item.id);
          const equipped = isEquipped(item);
          const canAfford = wallet.coins >= item.price;

          return (
            <article
              key={item.id}
              className={`ops-card-hover rounded-2xl border ${rarity.border} bg-[#0f1317] overflow-hidden flex flex-col justify-between`}
            >
              <div className={`relative h-36 bg-gradient-to-b ${rarity.bg} to-[#0c1015] flex items-center justify-center p-4`}>
                <span className={`absolute top-2.5 left-3 text-[10px] font-bold uppercase tracking-wider ${rarity.text}`}>
                  {rarity.label}
                </span>
                <span className="absolute top-2.5 right-3 text-[10px] uppercase tracking-wider text-[#7f9499]">
                  {item.category === 'emote' ? 'Hành động' : item.category === 'cosmetic' ? 'Cosmetic' : 'Pet'}
                </span>
                <StoreItemArt
                  kind={item.iconKind}
                  accent={item.accent}
                  secondary={item.secondary}
                  className="h-22 w-22 transition-transform duration-300 hover:scale-110"
                />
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
    </div>
  );
}
