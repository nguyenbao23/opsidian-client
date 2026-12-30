import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Globe,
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

export function ServersView({
  servers,
  onAddServer,
  onRemoveServer,
}: ServersViewProps) {
  const [statuses, setStatuses] = useState<Record<string, ServerPingResult>>({});
  const [loadingMap, setLoadingMap] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');

  const filteredServers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return servers;
    return servers.filter(
      (srv) =>
        srv.name.toLowerCase().includes(q) ||
        srv.address.toLowerCase().includes(q) ||
        (srv.note || '').toLowerCase().includes(q)
    );
  }, [servers, searchQuery]);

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
          <p className="mt-1 text-sm text-[#8da2a5]">
            Kiểm tra trạng thái trực tiếp, số người đang online và sao chép nhanh IP. Danh sách cũng được xuất kèm trong <code className="font-mono text-xs text-[#dce7e6]">servers.json</code>.
          </p>
        </div>

        <button
          type="button"
          onClick={pingAll}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#151c24] hover:bg-[#1e2732] border border-[#283340] text-sm font-medium text-[#f0f4f3] transition-colors whitespace-nowrap shrink-0"
        >
          <RefreshCw className="h-4 w-4 text-emerald-400" />
          <span>Làm mới tất cả</span>
        </button>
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
