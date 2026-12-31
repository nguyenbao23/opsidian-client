import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  FileDown,
  Globe,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import type { SavedServer, ServerPingResult } from '../types';
import { ASSETS } from '../lib/constants';
import { pingMinecraftServer } from '../lib/api';
import { SafeImage } from './SafeImage';

interface ServersViewProps {
  servers: SavedServer[];
  onAddServer: (server: SavedServer) => void;
  onRemoveServer: (id: string) => void;
}

const SERVER_BANNERS = [
  ASSETS.ver121Tricky,
  ASSETS.ver26Tiny,
  ASSETS.ver119Wild,
  ASSETS.ver120Trails,
  ASSETS.ver18Pvp,
  ASSETS.ver116Nether,
  ASSETS.ver118Caves,
  ASSETS.ver112Classic,
];

const PINNED_KEY = 'opsidian_pinned_servers_v1';

type ServerFilter = 'all' | 'pinned' | 'online' | 'pvp' | 'survival';

function loadPinnedServerIds(): string[] {
  try {
    const raw = localStorage.getItem(PINNED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function ServersView({
  servers,
  onAddServer,
  onRemoveServer,
}: ServersViewProps) {
  const [statuses, setStatuses] = useState<Record<string, ServerPingResult>>({});
  const [loadingMap, setLoadingMap] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<ServerFilter>('all');
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => loadPinnedServerIds());
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');

  const togglePin = (id: string) => {
    setPinnedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(PINNED_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleExportServersJson = () => {
    const blob = new Blob([JSON.stringify(servers, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'servers.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const onlineStats = useMemo(() => {
    let onlineCount = 0;
    let totalPlayers = 0;
    for (const srv of servers) {
      const st = statuses[srv.id];
      if (st?.online) {
        onlineCount++;
        totalPlayers += st.playersOnline;
      }
    }
    return { onlineCount, totalPlayers };
  }, [servers, statuses]);

  const filteredServers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return servers
      .filter((srv) => {
        if (filter === 'pinned' && !pinnedIds.includes(srv.id)) return false;
        if (filter === 'online' && !statuses[srv.id]?.online) return false;
        const meta = `${srv.name} ${srv.address} ${srv.note || ''} ${statuses[srv.id]?.motd || ''}`.toLowerCase();
        if (filter === 'pvp' && !/(pvp|bedwars|skywars|practice|kit|duel|minigame|cpvp|hypixel|hoplite)/i.test(meta)) {
          return false;
        }
        if (filter === 'survival' && !/(survival|smp|skyblock|rpg|towny|earth|lifesteal|factions)/i.test(meta)) {
          return false;
        }
        if (!q) return true;
        return meta.includes(q);
      })
      .slice()
      .sort((a, b) => {
        const pa = pinnedIds.includes(a.id) ? 0 : 1;
        const pb = pinnedIds.includes(b.id) ? 0 : 1;
        if (pa !== pb) return pa - pb;
        return (statuses[b.id]?.playersOnline || 0) - (statuses[a.id]?.playersOnline || 0);
      });
  }, [servers, searchQuery, filter, pinnedIds, statuses]);

  const pingOne = useCallback(async (server: SavedServer) => {
    setLoadingMap((prev) => ({ ...prev, [server.id]: true }));
    try {
      const result = await pingMinecraftServer(server.address);
      setStatuses((prev) => ({ ...prev, [server.id]: result }));
    } catch {
      setStatuses((prev) => ({
        ...prev,
        [server.id]: {
          online: false,
          address: server.address,
          playersOnline: 0,
          playersMax: 0,
        },
      }));
    } finally {
      setLoadingMap((prev) => ({ ...prev, [server.id]: false }));
    }
  }, []);

  const pingAll = useCallback(() => {
    servers.forEach((srv) => {
      void pingOne(srv);
    });
  }, [servers, pingOne]);

  useEffect(() => {
    pingAll();
  }, [pingAll]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const cleanAddr = address.trim().toLowerCase();
    if (!cleanAddr.includes('.') || /\s/.test(cleanAddr)) {
      setFormError('Vui lòng nhập tên miền máy chủ hợp lệ (ví dụ: play.example.net).');
      return;
    }
    const newServer: SavedServer = {
      id: `srv-${Date.now()}`,
      name: name.trim() || cleanAddr,
      address: cleanAddr,
      note: note.trim(),
    };
    onAddServer(newServer);
    setName('');
    setAddress('');
    setNote('');
  };

  const handleCopyIp = async (id: string, ip: string) => {
    try {
      await navigator.clipboard.writeText(ip);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6 animate-ops-enter">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#f0f4f3] tracking-tight">
            Máy chủ nổi bật ({servers.length})
          </h1>
          <p className="mt-1 text-sm text-[#8da2a5] tabular-nums">
            Ping trực tiếp qua mcsrvstat.us ({onlineStats.onlineCount}/{servers.length} máy chủ online · {onlineStats.totalPlayers.toLocaleString('vi-VN')} người đang chơi).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportServersJson}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#0f1317] hover:bg-[#1a222b] border border-[#24303c] text-xs font-medium text-[#d2e0e2] transition-colors whitespace-nowrap"
          >
            <FileDown className="h-3.5 w-3.5 text-emerald-400" />
            <span>Xuất servers.json</span>
          </button>

          <button
            type="button"
            onClick={pingAll}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#151c24] hover:bg-[#1e2732] border border-[#283340] text-sm font-medium text-[#f0f4f3] transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-4 w-4 text-emerald-400" />
            <span>Làm mới tất cả</span>
          </button>
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: 'all', label: `Tất cả (${servers.length})` },
            { id: 'pinned', label: `Đã ghim (${pinnedIds.length})` },
            { id: 'online', label: `Đang Online (${onlineStats.onlineCount})` },
            { id: 'pvp', label: 'PvP / Minigame' },
            { id: 'survival', label: 'Survival / SMP' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              filter === tab.id
                ? 'bg-emerald-500 text-[#061510]'
                : 'bg-[#0f1317] border border-[#202831] text-[#9eb2b6] hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search & Add Server Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-3">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#73888e]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Tìm trong ${servers.length} máy chủ...`}
            className="w-full h-full rounded-xl border border-[#202831] bg-[#0f1317] pl-10 pr-4 py-3 text-sm text-[#f0f4f3] placeholder:text-[#5c6f75] focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <form
          onSubmit={handleAdd}
          className="rounded-xl border border-[#202831] bg-[#0f1317] p-3 space-y-2"
        >
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Tên máy chủ"
              className="rounded-lg border border-[#26313d] bg-[#090c10] px-3 py-2 text-xs text-[#f0f4f3] placeholder:text-[#5c6f75] focus:border-emerald-500 focus:outline-none"
            />
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Địa chỉ IP (mc.hypixel.net)"
              className="rounded-lg border border-[#26313d] bg-[#090c10] px-3 py-2 text-xs font-mono text-[#f0f4f3] placeholder:text-[#5c6f75] focus:border-emerald-500 focus:outline-none"
            />
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Thể loại (BedWars, RPG...)"
              className="rounded-lg border border-[#26313d] bg-[#090c10] px-3 py-2 text-xs text-[#f0f4f3] placeholder:text-[#5c6f75] focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="submit"
              className="ops-cta-sheen inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-xs font-bold text-[#061510] transition-colors whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Thêm máy chủ</span>
            </button>
          </div>
          {formError && <p className="text-xs text-rose-400">{formError}</p>}
        </form>
      </div>

      {/* Visual Featured Server Banner Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredServers.map((srv, idx) => {
          const st = statuses[srv.id];
          const busy = Boolean(loadingMap[srv.id]);
          const banner = SERVER_BANNERS[idx % SERVER_BANNERS.length];
          return (
            <article
              key={srv.id}
              className="ops-card-hover group rounded-2xl border border-[#202831] bg-[#0f1317] overflow-hidden flex flex-col justify-between"
            >
              <div className="relative h-36 overflow-hidden bg-[#0a0d11]">
                <SafeImage
                  src={banner}
                  alt={srv.name}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  fallbackClassName="h-full w-full"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0f1317] via-[#0f1317]/35 to-transparent" />
                <div className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-black/65 backdrop-blur-sm border border-white/10 font-mono text-[11px] tabular-nums">
                  {busy ? (
                    <span className="text-[#cbd8da]">Đang ping...</span>
                  ) : st?.online ? (
                    <span className="text-emerald-400 font-semibold">
                      ● {st.playersOnline.toLocaleString('vi-VN')} Online
                    </span>
                  ) : (
                    <span className="text-[#9eb0b5]">Offline</span>
                  )}
                </div>
              </div>

              <div className="p-4 flex flex-col gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  {st?.icon ? (
                    <img
                      src={st.icon}
                      alt={srv.name}
                      className="h-10 w-10 rounded-lg object-cover shrink-0 bg-[#182028] -mt-7 relative z-10 border border-[#253240]"
                    />
                  ) : (
                    <div className="h-10 w-10 rounded-lg bg-[#161e27] border border-[#253240] flex items-center justify-center text-emerald-400 shrink-0 -mt-7 relative z-10">
                      <Globe className="h-5 w-5" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-base font-bold text-[#f0f4f3] truncate">
                      {srv.name}
                    </h2>
                    <div className="font-mono text-xs text-emerald-400 truncate">
                      {srv.address}
                    </div>
                  </div>
                </div>

                <div className="text-xs text-[#879ba0] line-clamp-1">
                  {st?.motd || srv.note || 'Máy chủ Minecraft Java Edition'}
                </div>

                {(st?.version || st?.software || st?.pingMs) && (
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#7c9297] font-mono tabular-nums">
                    {st?.version && <span className="truncate max-w-[140px]">{st.version}</span>}
                    {st?.version && st?.pingMs && <span aria-hidden="true">·</span>}
                    {st?.pingMs && (
                      <span className={st.pingMs < 180 ? 'text-emerald-400' : 'text-amber-300'}>
                        {st.pingMs} ms
                      </span>
                    )}
                    {st?.software && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{st.software}</span>
                      </>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#1c242d]">
                  <button
                    type="button"
                    onClick={() => handleCopyIp(srv.id, srv.address)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#18212b] hover:bg-emerald-500 hover:text-[#061510] text-xs font-semibold text-[#f0f4f3] transition-colors whitespace-nowrap"
                  >
                    {copiedId === srv.id ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedId === srv.id ? 'Đã chép IP' : 'Sao chép IP'}</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => togglePin(srv.id)}
                      className={`p-1.5 rounded-md transition-colors ${
                        pinnedIds.includes(srv.id)
                          ? 'text-amber-400 bg-amber-500/12'
                          : 'text-[#8da1a6] hover:text-amber-300 hover:bg-[#1e1d17]'
                      }`}
                      title={pinnedIds.includes(srv.id) ? 'Bỏ ghim' : 'Ghim lên đầu'}
                    >
                      <Pin className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void pingOne(srv)}
                      className="p-1.5 rounded-md text-[#8da1a6] hover:text-emerald-400 hover:bg-[#162320]"
                      title="Kiểm tra lại"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveServer(srv.id)}
                      className="p-1.5 rounded-md text-[#8da1a6] hover:text-rose-400 hover:bg-[#26171a]"
                      title="Xóa"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
