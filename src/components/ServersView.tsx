import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Globe,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type { SavedServer, ServerPingResult } from '../types';
import { pingMinecraftServer } from '../lib/api';

interface ServersViewProps {
  servers: SavedServer[];
  onAddServer: (server: SavedServer) => void;
  onRemoveServer: (id: string) => void;
}

export function ServersView({
  servers,
  onAddServer,
  onRemoveServer,
}: ServersViewProps) {
  const [statuses, setStatuses] = useState<Record<string, ServerPingResult>>({});
  const [loadingMap, setLoadingMap] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');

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
            Máy chủ Multiplayer
          </h1>
          <p className="mt-1 text-sm text-[#8da2a5]">
            Kiểm tra trạng thái trực tiếp, số người đang online và sao chép IP máy chủ. Danh sách này cũng được xuất kèm trong <code className="font-mono text-xs text-[#dce7e6]">servers.json</code>.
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

      {/* Add Server Form */}
      <form
        onSubmit={handleAdd}
        className="rounded-xl border border-[#202831] bg-[#0f1317] p-5 space-y-3"
      >
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Tên máy chủ"
            className="rounded-lg border border-[#26313d] bg-[#090c10] px-3.5 py-2.5 text-sm text-[#f0f4f3] placeholder:text-[#5c6f75] focus:border-emerald-500 focus:outline-none"
          />
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Địa chỉ IP (vd: mc.hypixel.net)"
            className="rounded-lg border border-[#26313d] bg-[#090c10] px-3.5 py-2.5 text-sm font-mono text-[#f0f4f3] placeholder:text-[#5c6f75] focus:border-emerald-500 focus:outline-none"
          />
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ghi chú (Survival, PvP...)"
            className="rounded-lg border border-[#26313d] bg-[#090c10] px-3.5 py-2.5 text-sm text-[#f0f4f3] placeholder:text-[#5c6f75] focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="submit"
            className="ops-cta-sheen inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-sm font-semibold text-[#061510] transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Thêm máy chủ</span>
          </button>
        </div>
        {formError && <p className="text-xs text-rose-400">{formError}</p>}
      </form>

      {/* Server Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {servers.map((srv) => {
          const st = statuses[srv.id];
          const busy = Boolean(loadingMap[srv.id]);
          return (
            <article
              key={srv.id}
              className="ops-card-hover rounded-xl border border-[#202831] bg-[#0f1317] p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3.5 min-w-0">
                  {st?.icon ? (
                    <img
                      src={st.icon}
                      alt={srv.name}
                      className="h-12 w-12 rounded-lg object-cover shrink-0 bg-[#182028]"
                    />
                  ) : (
                    <div className="h-12 w-12 rounded-lg bg-[#161e27] flex items-center justify-center text-[#7f9499] shrink-0">
                      <Globe className="h-5 w-5" />
                    </div>
                  )}
                  <div className="min-w-0 space-y-1">
                    <h2 className="font-display text-base font-semibold text-[#f0f4f3] truncate">
                      {srv.name}
                    </h2>
                    <div className="font-mono text-xs text-emerald-400 truncate">
                      {srv.address}
                    </div>
                    <div className="text-xs text-[#879ba0] line-clamp-1">
                      {st?.motd || srv.note || 'Máy chủ Minecraft Java'}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  {busy ? (
                    <span className="text-xs text-[#869ba0]">Đang ping...</span>
                  ) : st?.online ? (
                    <div className="space-y-0.5">
                      <div className="text-xs font-semibold text-emerald-400">
                        Online
                      </div>
                      <div className="font-mono text-xs text-[#d6e4e6] tabular-nums">
                        {st.playersOnline.toLocaleString('vi-VN')} /{' '}
                        {st.playersMax.toLocaleString('vi-VN')}
                      </div>
                    </div>
                  ) : (
                    <span className="text-xs font-medium text-[#7e9297]">
                      Offline
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#1c242d]">
                <div className="text-xs text-[#7e9297] truncate max-w-[200px]">
                  {st?.version || srv.note || 'Java Edition'}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopyIp(srv.id, srv.address)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#18212b] hover:bg-[#222f3c] text-xs font-medium text-[#f0f4f3] whitespace-nowrap"
                  >
                    {copiedId === srv.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedId === srv.id ? 'Đã chép IP' : 'Sao chép IP'}</span>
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
            </article>
          );
        })}
      </div>
    </div>
  );
}
