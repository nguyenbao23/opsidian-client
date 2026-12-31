import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  MessageSquare,
  Search,
  Send,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import type { FriendEntry, PlayerAccount, WalletState } from '../types';
import { ASSETS, STORE_ITEMS } from '../lib/constants';
import { SafeImage } from './SafeImage';

interface FriendsViewProps {
  activeAccount: PlayerAccount;
  friends: FriendEntry[];
  wallet: WalletState;
  onAddFriend: (username: string) => void;
  onRemoveFriend: (friendId: string) => void;
  onSendMessage: (friendId: string, text: string) => void;
  onMarkFriendRead: (friendId: string) => void;
  onClearChat: (friendId: string) => void;
}

export function FriendsView({
  activeAccount,
  friends,
  wallet,
  onAddFriend,
  onRemoveFriend,
  onSendMessage,
  onMarkFriendRead,
  onClearChat,
}: FriendsViewProps) {
  const [selectedId, setSelectedId] = useState<string>(friends[0]?.id || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [newFriendName, setNewFriendName] = useState('');
  const [draft, setDraft] = useState('');
  const [addError, setAddError] = useState('');
  const [addSuccess, setAddSuccess] = useState('');

  const filteredFriends = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return friends;
    return friends.filter((f) => f.username.toLowerCase().includes(q));
  }, [friends, searchQuery]);

  const activeFriend =
    friends.find((f) => f.id === selectedId) || filteredFriends[0] || null;

  const ownedEmotes = useMemo(
    () =>
      STORE_ITEMS.filter(
        (item) => item.category === 'emote' && wallet.ownedItemIds.includes(item.id)
      ),
    [wallet.ownedItemIds]
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setAddError('');
    setAddSuccess('');
    const trimmed = newFriendName.trim();
    if (trimmed.length < 3 || trimmed.length > 16 || !/^[a-zA-Z0-9_]+$/.test(trimmed)) {
      setAddError('Tên người chơi cần 3–16 ký tự (chữ, số hoặc dấu gạch dưới).');
      return;
    }
    if (friends.some((f) => f.username.toLowerCase() === trimmed.toLowerCase())) {
      setAddError(`${trimmed} đã có trong danh sách bạn bè.`);
      return;
    }
    onAddFriend(trimmed);
    setNewFriendName('');
    setAddSuccess(`Đã kết bạn với ${trimmed}.`);
    setTimeout(() => setAddSuccess(''), 2500);
  };

  const handleSelectFriend = (friend: FriendEntry) => {
    setSelectedId(friend.id);
    if (friend.unread > 0) onMarkFriendRead(friend.id);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFriend) return;
    const text = draft.trim();
    if (!text) return;
    onSendMessage(activeFriend.id, text);
    setDraft('');
  };

  const totalUnread = friends.reduce((sum, f) => sum + f.unread, 0);

  return (
    <div className="space-y-6 animate-ops-enter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#f0f4f3] tracking-tight">
            Bạn bè &amp; Nhắn tin ({friends.length})
          </h1>
          <p className="mt-1 text-sm text-[#8da2a5]">
            Kết bạn theo tên người chơi, trò chuyện trực tiếp và gửi nhanh hành động bạn đã sở hữu trong Cửa hàng.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#9cb2b6]">
          <Users className="h-4 w-4 text-emerald-400" />
          <span>
            {friends.filter((f) => f.status !== 'offline').length} đang online
            {totalUnread > 0 ? ` · ${totalUnread} tin chưa đọc` : ''}
          </span>
        </div>
      </div>

      {/* Add Friend Form */}
      <form
        onSubmit={handleAdd}
        className="rounded-xl border border-[#202831] bg-[#0f1317] p-4 space-y-2.5"
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <UserPlus className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#73888e]" />
            <input
              type="text"
              value={newFriendName}
              onChange={(e) => setNewFriendName(e.target.value)}
              placeholder="Nhập tên người chơi để kết bạn (vd: ShadowPvP, AlexVN...)"
              className="w-full rounded-lg border border-[#26313d] bg-[#090c10] pl-10 pr-4 py-2.5 text-sm text-[#f0f4f3] placeholder:text-[#5c6f75] focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="ops-cta-sheen inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-sm font-semibold text-[#061510] transition-colors whitespace-nowrap shrink-0"
          >
            <UserPlus className="h-4 w-4" />
            <span>Kết bạn</span>
          </button>
        </div>
        {addError && <p className="text-xs text-rose-400">{addError}</p>}
        {addSuccess && (
          <p className="inline-flex items-center gap-1.5 text-xs text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{addSuccess}</span>
          </p>
        )}
      </form>

      {/* Two-Column Social Chat Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-4 min-h-[480px]">
        {/* Left: Friend List */}
        <aside className="rounded-xl border border-[#202831] bg-[#0f1317] flex flex-col overflow-hidden">
          <div className="p-3 border-b border-[#1c242e]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#70858b]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm trong danh sách bạn bè..."
                className="w-full rounded-lg border border-[#232f3d] bg-[#090c10] pl-8 pr-3 py-2 text-xs text-[#f0f4f3] placeholder:text-[#5c6f75] focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1 max-h-[420px]">
            {filteredFriends.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#7e9297]">
                Chưa tìm thấy bạn bè nào. Hãy nhập tên ở trên để kết bạn!
              </div>
            ) : (
              filteredFriends.map((friend) => {
                const isSelected = activeFriend?.id === friend.id;
                const lastMsg = friend.messages[friend.messages.length - 1];
                return (
                  <button
                    key={friend.id}
                    type="button"
                    onClick={() => handleSelectFriend(friend)}
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-left transition-colors ${
                      isSelected
                        ? 'bg-emerald-500/15 border border-emerald-500/35'
                        : 'border border-transparent hover:bg-[#151c24]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative shrink-0">
                        <SafeImage
                          src={ASSETS.appIcon}
                          alt={friend.username}
                          className="h-9 w-9 rounded-lg object-cover bg-[#18212b]"
                          fallbackClassName="h-9 w-9 rounded-lg"
                          fallbackLabel={friend.username}
                        />
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#0f1317] ${
                            friend.status === 'ingame'
                              ? 'bg-emerald-400'
                              : friend.status === 'online'
                              ? 'bg-sky-400'
                              : 'bg-slate-500'
                          }`}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#eef4f3] truncate">
                          {friend.username}
                        </div>
                        <div className="text-[11px] text-[#7f9499] truncate">
                          {lastMsg
                            ? `${lastMsg.sender === 'me' ? 'Bạn: ' : ''}${lastMsg.text}`
                            : friend.status === 'ingame'
                            ? `Đang chơi MC ${friend.playingVersion || '1.21.11'}`
                            : friend.status === 'online'
                            ? 'Trực tuyến'
                            : 'Ngoại tuyến'}
                        </div>
                      </div>
                    </div>

                    {friend.unread > 0 && (
                      <span className="h-5 min-w-5 px-1.5 rounded-full bg-emerald-500 text-[10px] font-bold text-[#061510] flex items-center justify-center shrink-0 tabular-nums">
                        {friend.unread}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right: Direct Messages */}
        <section className="rounded-xl border border-[#202831] bg-[#0f1317] flex flex-col overflow-hidden min-h-[460px]">
          {activeFriend ? (
            <>
              <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-[#1c242e] bg-[#0b0e12]">
                <div className="flex items-center gap-3 min-w-0">
                  <SafeImage
                    src={ASSETS.appIcon}
                    alt={activeFriend.username}
                    className="h-9 w-9 rounded-lg object-cover shrink-0"
                    fallbackClassName="h-9 w-9 rounded-lg shrink-0"
                    fallbackLabel={activeFriend.username}
                  />
                  <div className="min-w-0">
                    <div className="font-display text-sm font-bold text-white truncate">
                      {activeFriend.username}
                    </div>
                    <div className="text-[11px] text-emerald-400">
                      {activeFriend.status === 'ingame'
                        ? `Đang chơi Opsidian ${activeFriend.playingVersion || '1.21.11'}`
                        : activeFriend.status === 'online'
                        ? 'Đang hoạt động'
                        : 'Ngoại tuyến'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {activeFriend.messages.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onClearChat(activeFriend.id)}
                      className="px-2.5 py-1.5 rounded-md text-xs text-[#8ea3a8] hover:text-white hover:bg-[#1a222b] transition-colors"
                    >
                      Xóa tin
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onRemoveFriend(activeFriend.id);
                      setSelectedId('');
                    }}
                    className="p-2 rounded-md text-[#8ea3a8] hover:text-rose-400 hover:bg-[#26171a] transition-colors"
                    title="Hủy kết bạn"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Message Feed */}
              <div className="flex-1 overflow-y-auto p-5 space-y-3 max-h-[340px]">
                {activeFriend.messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center py-10 text-[#7d9297] space-y-2">
                    <MessageSquare className="h-7 w-7 opacity-60" />
                    <p className="text-xs">
                      Hãy gửi lời chào đầu tiên tới <span className="text-[#dce7e6] font-medium">{activeFriend.username}</span>!
                    </p>
                  </div>
                ) : (
                  activeFriend.messages.map((msg) => {
                    const isMe = msg.sender === 'me';
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                      >
                        <div className="text-[10px] text-[#73888d] mb-1 px-1">
                          {isMe ? activeAccount.username : activeFriend.username} · {msg.sentAt}
                        </div>
                        <div
                          className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                            isMe
                              ? 'bg-emerald-500 text-[#061510] font-medium rounded-br-sm'
                              : 'bg-[#18212b] text-[#e8f1f0] border border-[#253240] rounded-bl-sm'
                          }`}
                        >
                          {msg.text}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Quick Owned Emote Actions */}
              {ownedEmotes.length > 0 && (
                <div className="px-4 py-2 border-t border-[#182029] bg-[#0c1015] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  <Sparkles className="h-3.5 w-3.5 text-amber-400 shrink-0 mr-1" />
                  {ownedEmotes.map((emote) => (
                    <button
                      key={emote.id}
                      type="button"
                      onClick={() =>
                        onSendMessage(activeFriend.id, `[Hành động: ${emote.name}]`)
                      }
                      className="px-2.5 py-1 rounded-md border border-[#253240] bg-[#131a23] hover:border-emerald-500/50 hover:text-emerald-300 text-[11px] font-medium text-[#b9cbce] whitespace-nowrap shrink-0 transition-colors"
                    >
                      {emote.name}
                    </button>
                  ))}
                </div>
              )}

              {/* Composer */}
              <form
                onSubmit={handleSend}
                className="p-3.5 border-t border-[#1c242e] bg-[#0b0e12] flex items-center gap-2.5"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Nhắn tin cho ${activeFriend.username}...`}
                  className="flex-1 rounded-lg border border-[#26313d] bg-[#07090b] px-3.5 py-2.5 text-sm text-[#f0f4f3] placeholder:text-[#5c6f75] focus:border-emerald-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-sm font-semibold text-[#061510] transition-colors shrink-0"
                >
                  <Send className="h-4 w-4" />
                  <span className="hidden sm:inline">Gửi</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center space-y-2 text-[#7f9499]">
              <Users className="h-8 w-8 opacity-60" />
              <div className="text-sm font-medium text-[#cbd9db]">Chọn một người bạn để bắt đầu nhắn tin</div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
