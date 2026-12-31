import { useEffect, useState } from 'react';
import { Check, Download, ExternalLink, Loader2, Plus, X } from 'lucide-react';
import type {
  CatalogItem,
  CatalogVersion,
  InstalledMod,
  MinecraftInstance,
} from '../types';
import { buildModDownloadUrl, fetchProjectVersions } from '../lib/api';
import { formatBytes, formatNumberCompact, LOADER_LABELS } from '../lib/constants';
import { SafeImage } from './SafeImage';

interface ModDetailModalProps {
  item: CatalogItem;
  activeInstance: MinecraftInstance;
  filterVersion: string;
  filterLoader: string;
  onClose: () => void;
  onInstallMod: (instanceId: string, mod: InstalledMod) => void;
}

export function ModDetailModal({
  item,
  activeInstance,
  filterVersion,
  filterLoader,
  onClose,
  onInstallMod,
}: ModDetailModalProps) {
  const [versions, setVersions] = useState<CatalogVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [matchActiveOnly, setMatchActiveOnly] = useState(Boolean(filterVersion));

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    const targetVer = matchActiveOnly ? filterVersion || activeInstance.mcVersion : '';
    const targetLoader = matchActiveOnly
      ? filterLoader || (activeInstance.loader !== 'vanilla' ? activeInstance.loader : '')
      : '';

    fetchProjectVersions(item.source, item.id, targetVer, targetLoader)
      .then((list) => {
        if (!cancelled) {
          setVersions(list);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Không tải được phiên bản.');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [item.source, item.id, matchActiveOnly, filterVersion, filterLoader, activeInstance.mcVersion, activeInstance.loader]);

  const isInstalledVersion = (verId: string) =>
    activeInstance.mods.some((m) => m.projectId === item.id && m.versionId === verId);

  const handleInstall = (ver: CatalogVersion) => {
    const newMod: InstalledMod = {
      id: `${item.source}:${item.id}:${ver.id}`,
      projectId: item.id,
      slug: item.slug,
      title: item.title,
      author: item.author,
      source: item.source,
      projectType: item.projectType,
      versionId: ver.id,
      versionNumber: ver.versionNumber,
      fileName: ver.fileName,
      downloadUrl: ver.downloadUrl,
      fileSize: ver.fileSize,
      sha1: ver.sha1,
      sha512: ver.sha512,
      iconUrl: item.iconUrl,
      websiteUrl: item.websiteUrl,
      enabled: true,
      installedAt: new Date().toISOString(),
    };
    onInstallMod(activeInstance.id, newMod);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mod-detail-title"
    >
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-xl border border-[#24312e] bg-[#111716] overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#1f2a28]">
          <div className="flex items-start gap-4 min-w-0">
            <SafeImage
              src={item.iconUrl}
              alt={item.title}
              className="h-14 w-14 rounded-lg object-cover shrink-0 bg-[#1a2422]"
              fallbackClassName="h-14 w-14 rounded-lg shrink-0"
              fallbackLabel={item.title}
            />
            <div className="min-w-0 space-y-1">
              <h2
                id="mod-detail-title"
                className="font-display text-xl font-bold text-[#eef2f1] truncate"
              >
                {item.title}
              </h2>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#8ea29e] tabular-nums">
                <span>Tác giả: {item.author}</span>
                <span aria-hidden="true">·</span>
                <span>{item.source === 'curseforge' ? 'CurseForge' : 'Modrinth'}</span>
                <span aria-hidden="true">·</span>
                <span>{formatNumberCompact(item.downloads)} lượt tải</span>
                {item.license && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{item.license}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-2 rounded-md text-[#8da19d] hover:text-white hover:bg-[#1a2422] shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          <p className="text-sm text-[#c1d0cc] leading-relaxed">{item.description}</p>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#1d2725]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMatchActiveOnly(true)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  matchActiveOnly
                    ? 'bg-[#1b2b26] text-emerald-400'
                    : 'text-[#8ea29e] hover:text-white'
                }`}
              >
                Khớp {filterVersion || activeInstance.mcVersion}
                {filterLoader || activeInstance.loader !== 'vanilla'
                  ? ` · ${LOADER_LABELS[(filterLoader || activeInstance.loader) as keyof typeof LOADER_LABELS] || filterLoader}`
                  : ''}
              </button>
              <button
                type="button"
                onClick={() => setMatchActiveOnly(false)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  !matchActiveOnly
                    ? 'bg-[#1b2b26] text-emerald-400'
                    : 'text-[#8ea29e] hover:text-white'
                }`}
              >
                Tất cả phiên bản
              </button>
            </div>

            <a
              href={item.websiteUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9eb2ae] hover:text-emerald-400 transition-colors whitespace-nowrap"
            >
              <span>Xem trên {item.source === 'curseforge' ? 'CurseForge' : 'Modrinth'}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12 text-sm text-[#8ea29e] gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
              <span>Đang tải danh sách phiên bản...</span>
            </div>
          ) : error ? (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
              {error}
            </div>
          ) : versions.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#283633] bg-[#0e1413] p-8 text-center space-y-2">
              <div className="text-sm font-medium text-[#eef2f1]">
                Không có phiên bản khớp bộ lọc hiện tại
              </div>
              <p className="text-xs text-[#899e9a]">
                Chuyển sang mục &ldquo;Tất cả phiên bản&rdquo; để xem toàn bộ tệp phát hành của mod này.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-[#1f2a28]">
              <table className="w-full text-left border-collapse min-w-[540px]">
                <thead>
                  <tr className="border-b border-[#1f2a28] bg-[#0f1413] text-xs font-medium text-[#7f9490]">
                    <th className="py-2.5 px-3.5">Phiên bản</th>
                    <th className="py-2.5 px-3.5">Tương thích</th>
                    <th className="py-2.5 px-3.5 text-right">Dung lượng</th>
                    <th className="py-2.5 px-3.5 text-right">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1a2321] text-xs">
                  {versions.map((ver) => {
                    const installed = isInstalledVersion(ver.id);
                    const isDirectAllowed = ver.downloadUrl.startsWith('https://');
                    return (
                      <tr key={ver.id} className="hover:bg-[#151d1b] transition-colors">
                        <td className="py-3 px-3.5">
                          <div className="font-mono font-medium text-[#eef2f1] tabular-nums">
                            {ver.versionNumber}
                          </div>
                          <div className="text-[11px] text-[#7c918d] truncate max-w-[200px]">
                            {ver.fileName}
                          </div>
                        </td>
                        <td className="py-3 px-3.5 text-[#a1b3af] tabular-nums">
                          {ver.gameVersions.slice(0, 3).join(', ')}
                          {ver.loaders.length > 0 && (
                            <span className="text-[#7e938f]">
                              {' '}· {ver.loaders.slice(0, 2).join(', ')}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3.5 font-mono text-[#9cb0ac] text-right tabular-nums">
                          {formatBytes(ver.fileSize)}
                        </td>
                        <td className="py-3 px-3.5">
                          <div className="flex items-center justify-end gap-2">
                            {isDirectAllowed && (
                              <a
                                href={buildModDownloadUrl(ver.downloadUrl, ver.fileName)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#2a3835] bg-[#161f1d] hover:bg-[#1e2a27] text-[#dce7e4] transition-colors whitespace-nowrap"
                              >
                                <Download className="h-3.5 w-3.5" />
                                <span>Tải .jar</span>
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => handleInstall(ver)}
                              disabled={installed}
                              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap ${
                                installed
                                  ? 'bg-[#172823] text-emerald-400 cursor-default'
                                  : 'bg-emerald-500 hover:bg-emerald-400 text-[#061510]'
                              }`}
                            >
                              {installed ? (
                                <>
                                  <Check className="h-3.5 w-3.5" />
                                  <span>Đã cài</span>
                                </>
                              ) : (
                                <>
                                  <Plus className="h-3.5 w-3.5" />
                                  <span>Cài vào hồ sơ</span>
                                </>
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
