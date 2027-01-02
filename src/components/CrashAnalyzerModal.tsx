import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import type { InstalledMod, MinecraftInstance } from '../types';
import { analyzeCrashLog, type CrashDiagnosis } from '../lib/crashAnalyzer';
import { resolveModrinthModBySlug } from '../lib/api';
import {
  deleteModJarsViaTauri,
  isTauriRuntime,
  readLatestCrashLogViaTauri,
} from '../lib/tauriBridge';
import { getProfileKey } from '../lib/constants';

interface CrashAnalyzerModalProps {
  open: boolean;
  activeInstance: MinecraftInstance;
  onClose: () => void;
  onFixJavaTarget: (javaTarget: '25' | '21' | '17' | '8') => void;
  onBumpRam: (nextRamMb: number) => void;
  onInstallMod: (instanceId: string, mod: InstalledMod) => void;
  onRemoveMods: (instanceId: string, modKeywords: string[]) => number;
}

const SAMPLE_CRASH = `java.lang.UnsupportedClassVersionError: net/minecraft/client/main/Main has been compiled by a more recent version of the Java Runtime (class file version 65.0)
Incompatible mod set!
  - Mod 'sodium' requires any version of fabric-api, which is missing!
java.lang.OutOfMemoryError: Java heap space`;

export function CrashAnalyzerModal({
  open,
  activeInstance,
  onClose,
  onFixJavaTarget,
  onBumpRam,
  onInstallMod,
  onRemoveMods,
}: CrashAnalyzerModalProps) {
  const [logText, setLogText] = useState('');
  const [results, setResults] = useState<CrashDiagnosis[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loadingLatest, setLoadingLatest] = useState(false);
  const [confirmingFixAll, setConfirmingFixAll] = useState(false);
  const [fixingAll, setFixingAll] = useState(false);
  const [appliedIds, setAppliedIds] = useState<Set<string>>(new Set());
  const [sourceInfo, setSourceInfo] = useState<{
    fileName: string;
    sourceType?: string;
    modifiedMs?: number;
  } | null>(null);
  const [notice, setNotice] = useState('');
  const [noticeTone, setNoticeTone] = useState<'ok' | 'warn'>('ok');
  const [copiedReport, setCopiedReport] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const autoFetchedRef = useRef(false);

  const showNotice = (msg: string, tone: 'ok' | 'warn' = 'ok') => {
    setNotice(msg);
    setNoticeTone(tone);
  };

  const handleAnalyze = useCallback((text: string) => {
    setConfirmingFixAll(false);
    setAppliedIds(new Set());
    setResults(analyzeCrashLog(text));
  }, []);

  const handleLoadLatestLog = useCallback(
    async (silentIfNotTauri = false) => {
      if (!isTauriRuntime()) {
        if (!silentIfNotTauri) {
          showNotice(
            'Tự động đọc file log chỉ hoạt động trên bản desktop (.exe). Trên trình duyệt web, hãy bấm "Tải tệp .log / .txt" hoặc dán log vào ô bên dưới.',
            'warn'
          );
        }
        return;
      }

      setLoadingLatest(true);
      setNotice('');
      setConfirmingFixAll(false);
      try {
        const profileKey = getProfileKey(activeInstance);
        const res = await readLatestCrashLogViaTauri('.opsidian-client', profileKey);
        if (!res || !res.found || !res.content) {
          showNotice(
            res?.message ||
              'Chưa tìm thấy file crash-report hoặc latest.log mới nhất trong .opsidian-client.',
            'warn'
          );
          return;
        }
        setLogText(res.content);
        setSourceInfo({
          fileName: res.fileName || 'latest.log',
          sourceType: res.sourceType,
          modifiedMs: res.modifiedMs,
        });
        const nextResults = analyzeCrashLog(res.content);
        setResults(nextResults);
        setAppliedIds(new Set());

        const actionable = nextResults.filter((r) => Boolean(r.actionType));
        if (actionable.length > 0) {
          showNotice(
            `Đã lấy lỗi mới nhất từ ${res.fileName || 'latest.log'} và phát hiện ${actionable.length} lỗi có thể tự sửa. Bấm "Xác nhận sửa" để áp dụng.`,
            'ok'
          );
        } else {
          showNotice(
            `Đã tự động đọc ${res.fileName || 'latest.log'} và phân tích xong.`,
            'ok'
          );
        }
      } catch (err) {
        const msg =
          typeof err === 'string'
            ? err
            : err instanceof Error
              ? err.message
              : 'Lỗi không xác định.';
        if (/unknown command|not found|read_latest_crash_log/i.test(msg)) {
          showNotice(
            'Bản .exe hiện tại chưa có lệnh tự động đọc file log. Hãy cập nhật bản .exe mới từ GitHub Actions, hoặc bấm "Tải tệp .log / .txt" / dán log thủ công.',
            'warn'
          );
        } else {
          showNotice(`Không thể đọc file log mới nhất: ${msg}`, 'warn');
        }
      } finally {
        setLoadingLatest(false);
      }
    },
    [activeInstance]
  );

  // Auto-fetch newest crash log once each time the modal opens in Tauri
  useEffect(() => {
    if (!open) {
      autoFetchedRef.current = false;
      setConfirmingFixAll(false);
      return;
    }
    if (!autoFetchedRef.current && isTauriRuntime()) {
      autoFetchedRef.current = true;
      void handleLoadLatestLog(true);
    }
  }, [open, handleLoadLatestLog]);

  const actionableFixes = useMemo(
    () => results.filter((r) => Boolean(r.actionType) && !appliedIds.has(r.id)),
    [results, appliedIds]
  );

  const uniqueRemoveKeywords = useMemo(() => {
    const set = new Set<string>();
    for (const item of actionableFixes) {
      if (item.actionType === 'remove_mods' && item.modKeywords) {
        for (const k of item.modKeywords) {
          if (k.trim()) set.add(k.trim().toLowerCase());
        }
      }
    }
    return Array.from(set);
  }, [actionableFixes]);

  if (!open) return null;

  const handleCopyReport = async () => {
    if (results.length === 0) return;
    const summary = [
      `Opsidian Client — Báo cáo chẩn đoán lỗi (MC ${activeInstance.mcVersion} / ${activeInstance.loader})`,
      sourceInfo ? `Nguồn log: ${sourceInfo.fileName}` : '',
      ...results.map(
        (r, i) =>
          `${i + 1}. [${r.severity.toUpperCase()}] ${r.title}\n   - ${r.explanation}\n   - Gợi ý: ${r.suggestion}`
      ),
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(summary);
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = (await file.text()).slice(0, 200_000);
      setLogText(text);
      setSourceInfo({
        fileName: file.name,
        sourceType: 'upload',
        modifiedMs: file.lastModified,
      });
      handleAnalyze(text);
    } catch {
      showNotice('Không thể đọc tệp log này.', 'warn');
    } finally {
      e.target.value = '';
    }
  };

  const applySingleFix = async (item: CrashDiagnosis): Promise<string> => {
    if (item.actionType === 'fix_java' && item.targetJava) {
      onFixJavaTarget(item.targetJava);
      setAppliedIds((prev) => new Set(prev).add(item.id));
      return `Chuyển JDK sang Java ${item.targetJava}`;
    }
    if (item.actionType === 'bump_ram') {
      const nextRam = Math.min(16384, Math.max(4096, activeInstance.ramMb + 2048));
      onBumpRam(nextRam);
      setAppliedIds((prev) => new Set(prev).add(item.id));
      return `Tăng RAM lên ${nextRam} MB`;
    }
    if (item.actionType === 'remove_mods' && item.modKeywords && item.modKeywords.length > 0) {
      const removedFromProfile = onRemoveMods(activeInstance.id, item.modKeywords);
      let deletedFromDisk: string[] = [];
      let diskErr = '';
      if (isTauriRuntime()) {
        try {
          const profileKey = getProfileKey(activeInstance);
          const diskRes = await deleteModJarsViaTauri(item.modKeywords, '.opsidian-client', profileKey);
          if (diskRes?.deleted) deletedFromDisk = diskRes.deleted;
        } catch (err) {
          const msg = typeof err === 'string' ? err : err instanceof Error ? err.message : '';
          diskErr = msg;
        }
      }
      setAppliedIds((prev) => new Set(prev).add(item.id));
      if (removedFromProfile > 0 || deletedFromDisk.length > 0) {
        const parts: string[] = [];
        if (removedFromProfile > 0) parts.push(`gỡ ${removedFromProfile} mod khỏi hồ sơ`);
        if (deletedFromDisk.length > 0) parts.push(`xóa ${deletedFromDisk.length} file .jar trong máy`);
        return parts.join(' & ');
      }
      if (diskErr) {
        return `Không xóa được .jar tự động (cần bản .exe mới) — hãy xóa (${item.modKeywords.join(', ')}) trong .opsidian-client/mods`;
      }
      return `Không tìm thấy (${item.modKeywords.join(', ')}) trong hồ sơ hoặc thư mục mods`;
    }
    if (item.actionType === 'install_mod' && item.modSlug && item.modTitle) {
      const loader = activeInstance.loader === 'vanilla' ? 'fabric' : activeInstance.loader;
      const resolved = await resolveModrinthModBySlug(
        item.modSlug,
        activeInstance.mcVersion,
        loader
      );
      if (!resolved) {
        return `Chưa tìm thấy ${item.modTitle} tương thích nhánh ${activeInstance.mcVersion}`;
      }
      const best = resolved.version;
      onInstallMod(activeInstance.id, {
        id: `modrinth:${item.modSlug}:${best.id}`,
        projectId: item.modSlug,
        slug: item.modSlug,
        title: item.modTitle,
        author: 'Modrinth',
        source: 'modrinth',
        projectType: 'mod',
        versionId: best.id,
        versionNumber: best.versionNumber,
        fileName: best.fileName,
        downloadUrl: best.downloadUrl,
        fileSize: best.fileSize,
        sha1: best.sha1,
        sha512: best.sha512,
        websiteUrl: `https://modrinth.com/mod/${item.modSlug}`,
        enabled: true,
        installedAt: new Date().toISOString(),
      });
      setAppliedIds((prev) => new Set(prev).add(item.id));
      return `Cài ${item.modTitle}${resolved.usedFallbackVersion ? ` (MC ${resolved.matchedMcVersion})` : ''}`;
    }
    return '';
  };

  const handleAction = async (item: CrashDiagnosis) => {
    setNotice('');
    setBusyId(item.id);
    try {
      const summary = await applySingleFix(item);
      if (summary) {
        showNotice(`Đã xử lý: ${summary}.`, /không xóa được|không tìm thấy|chưa tìm thấy/i.test(summary) ? 'warn' : 'ok');
      }
    } catch {
      showNotice(`Không thể áp dụng sửa lỗi "${item.title}" lúc này.`, 'warn');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmFixAll = async () => {
    if (actionableFixes.length === 0) return;
    setFixingAll(true);
    setConfirmingFixAll(false);
    setNotice('');
    const summaries: string[] = [];
    let hasWarning = false;

    try {
      // Combine all remove_mods keywords into a single pass so profile + disk deletion happen once cleanly
      const removeItems = actionableFixes.filter(
        (i) => i.actionType === 'remove_mods' && i.modKeywords?.length
      );
      const otherItems = actionableFixes.filter((i) => i.actionType !== 'remove_mods');

      if (removeItems.length > 0 && uniqueRemoveKeywords.length > 0) {
        const removedFromProfile = onRemoveMods(activeInstance.id, uniqueRemoveKeywords);
        let deletedFiles: string[] = [];
        let diskMissingCmd = false;

        if (isTauriRuntime()) {
          try {
            const profileKey = getProfileKey(activeInstance);
            const diskRes = await deleteModJarsViaTauri(uniqueRemoveKeywords, '.opsidian-client', profileKey);
            if (diskRes?.deleted) deletedFiles = diskRes.deleted;
          } catch {
            diskMissingCmd = true;
          }
        }

        setAppliedIds((prev) => {
          const next = new Set(prev);
          for (const it of removeItems) next.add(it.id);
          return next;
        });

        if (removedFromProfile > 0 || deletedFiles.length > 0) {
          const parts: string[] = [];
          if (removedFromProfile > 0) parts.push(`gỡ ${removedFromProfile} mod khỏi hồ sơ`);
          if (deletedFiles.length > 0) parts.push(`xóa ${deletedFiles.length} file .jar (${deletedFiles.join(', ')})`);
          summaries.push(parts.join(', '));
        } else if (diskMissingCmd) {
          hasWarning = true;
          summaries.push(
            `cần bản .exe mới để tự xóa file .jar (${uniqueRemoveKeywords.join(', ')}) trong .opsidian-client/mods`
          );
        }
      }

      for (const item of otherItems) {
        const s = await applySingleFix(item);
        if (s) {
          summaries.push(s);
          if (/chưa tìm thấy|không/i.test(s)) hasWarning = true;
        }
      }

      if (summaries.length > 0) {
        showNotice(
          `Đã hoàn tất sửa lỗi: ${summaries.join(' • ')}. Bạn có thể bấm PLAY để thử vào game lại.`,
          hasWarning ? 'warn' : 'ok'
        );
      } else {
        showNotice('Đã áp dụng các bản sửa khả dụng cho hồ sơ hiện tại.', 'ok');
      }
    } catch {
      showNotice('Có lỗi xảy ra khi áp dụng sửa tự động.', 'warn');
    } finally {
      setFixingAll(false);
    }
  };

  const formatTime = (ms?: number) => {
    if (!ms) return '';
    try {
      return new Date(ms).toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
      });
    } catch {
      return '';
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Phân tích Crash Log Minecraft"
    >
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-xl border border-[#24313d] bg-[#0f1317] overflow-hidden animate-ops-modal">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1f2833] shrink-0">
          <div className="flex items-center gap-2.5">
            <Wrench className="h-5 w-5 text-emerald-400" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[#f0f4f3]">
                Phân tích Crash Log &amp; Tự sửa lỗi
              </h2>
              <p className="text-xs text-[#85999e]">
                Tự lấy lỗi mới nhất từ <code className="font-mono text-[#dce7e6]">crash-reports/</code> hoặc <code className="font-mono text-[#dce7e6]">latest.log</code>, chẩn đoán và xác nhận sửa ngay.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-1.5 rounded-md text-[#8da2a5] hover:text-white hover:bg-[#1b232d]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={loadingLatest}
                onClick={() => void handleLoadLatestLog(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-xs font-semibold text-emerald-300 disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                {loadingLatest ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                <span>Lấy lỗi mới nhất</span>
              </button>

              <input
                ref={fileRef}
                type="file"
                accept=".log,.txt"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#263340] bg-[#141a22] hover:bg-[#1d2631] text-xs font-medium text-[#e4eeef] transition-colors whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5 text-emerald-400" />
                <span>Tải tệp .log / .txt</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setLogText(SAMPLE_CRASH);
                  setSourceInfo({ fileName: 'mau-loi-demo.log', sourceType: 'sample' });
                  handleAnalyze(SAMPLE_CRASH);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#263340] bg-[#141a22] hover:bg-[#1d2631] text-xs font-medium text-[#b8c8cb] transition-colors whitespace-nowrap"
              >
                <FileText className="h-3.5 w-3.5 text-violet-400" />
                <span>Thử mẫu lỗi</span>
              </button>
            </div>

            {logText && (
              <button
                type="button"
                onClick={() => {
                  setLogText('');
                  setResults([]);
                  setSourceInfo(null);
                  setAppliedIds(new Set());
                  setConfirmingFixAll(false);
                  setNotice('');
                }}
                className="text-xs text-[#80959a] hover:text-white"
              >
                Xóa nội dung
              </button>
            )}
          </div>

          {sourceInfo && (
            <div className="flex items-center gap-2 text-xs text-[#9cb0b4]">
              <FileText className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">
                Nguồn: <span className="font-mono text-[#e4eeef]">{sourceInfo.fileName}</span>
                {sourceInfo.modifiedMs ? ` · cập nhật ${formatTime(sourceInfo.modifiedMs)}` : ''}
              </span>
            </div>
          )}

          <textarea
            rows={5}
            value={logText}
            onChange={(e) => setLogText(e.target.value)}
            onPaste={(e) => {
              const target = e.currentTarget;
              setTimeout(() => {
                setSourceInfo({ fileName: 'Dán thủ công', sourceType: 'paste' });
                handleAnalyze(target.value);
              }, 0);
            }}
            placeholder="Bấm 'Lấy lỗi mới nhất' (bản .exe) hoặc dán nội dung crash-reports/... / logs/latest.log vào đây..."
            className="w-full rounded-lg border border-[#26313d] bg-[#080b0f] p-3.5 text-xs font-mono text-[#d0e0e2] placeholder:text-[#55686e] focus:border-emerald-500 focus:outline-none leading-relaxed"
          />

          <div className="flex flex-wrap items-center justify-end gap-2">
            {actionableFixes.length > 0 && !confirmingFixAll && (
              <button
                type="button"
                disabled={fixingAll}
                onClick={() => setConfirmingFixAll(true)}
                className="ops-cta-sheen inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-sm font-semibold text-[#061510] transition-colors whitespace-nowrap"
              >
                {fixingAll ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ShieldCheck className="h-4 w-4" />
                )}
                <span>Xác nhận sửa ({actionableFixes.length})</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleAnalyze(logText)}
              disabled={!logText.trim()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#2c3b4b] bg-[#141a22] hover:bg-[#1d2631] disabled:opacity-40 text-sm font-semibold text-[#e4eeef] transition-colors whitespace-nowrap"
            >
              <Wrench className="h-4 w-4 text-emerald-400" />
              <span>Chẩn đoán ngay</span>
            </button>
          </div>

          {confirmingFixAll && actionableFixes.length > 0 && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 space-y-3">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" />
                <div className="min-w-0 space-y-1.5">
                  <div className="text-sm font-semibold text-[#f0f4f3]">
                    Xác nhận tự động sửa {actionableFixes.length} mục?
                  </div>
                  <ul className="text-xs text-[#cde2df] space-y-1 list-disc list-inside">
                    {uniqueRemoveKeywords.length > 0 && (
                      <li>
                        Gỡ mod gây lỗi ({uniqueRemoveKeywords.join(', ')}) khỏi hồ sơ{' '}
                        <span className="font-semibold text-white">{activeInstance.name}</span>
                        {isTauriRuntime() ? ' và xóa file .jar tương ứng trong .opsidian-client/mods' : ''}
                      </li>
                    )}
                    {actionableFixes
                      .filter((i) => i.actionType !== 'remove_mods')
                      .map((item) => (
                        <li key={item.id}>{item.actionLabel || item.title}</li>
                      ))}
                  </ul>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmingFixAll(false)}
                  className="px-3 py-1.5 rounded-lg border border-[#2c3b4b] bg-[#10161c] hover:bg-[#1a242e] text-xs font-medium text-[#c8d8da] transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={fixingAll}
                  onClick={() => void handleConfirmFixAll()}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-xs font-semibold text-[#061510] transition-colors"
                >
                  {fixingAll ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                  <span>Xác nhận sửa ngay</span>
                </button>
              </div>
            </div>
          )}

          {notice && (
            <div
              className={`rounded-lg border px-4 py-2.5 text-xs ${
                noticeTone === 'warn'
                  ? 'border-amber-500/35 bg-amber-500/10 text-amber-200'
                  : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
              }`}
            >
              {notice}
            </div>
          )}

          {results.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-[#1e2630]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-semibold text-[#f0f4f3]">
                  Kết quả chẩn đoán ({results.length})
                </h3>
                <button
                  type="button"
                  onClick={() => void handleCopyReport()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#263340] bg-[#141a22] hover:bg-[#1d2631] text-xs font-medium text-[#d4e2e4] transition-colors whitespace-nowrap"
                >
                  {copiedReport ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedReport ? 'Đã chép báo cáo' : 'Sao chép báo cáo'}</span>
                </button>
              </div>
              {results.map((item) => {
                const isApplied = appliedIds.has(item.id);
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-4 space-y-2 ${
                      isApplied
                        ? 'border-emerald-500/35 bg-emerald-500/8'
                        : item.severity === 'error'
                          ? 'border-rose-500/35 bg-rose-500/8'
                          : item.severity === 'warning'
                            ? 'border-amber-500/35 bg-amber-500/8'
                            : 'border-[#25323f] bg-[#131920]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        {isApplied ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" />
                        ) : item.severity === 'info' ? (
                          <CheckCircle2 className="h-4 w-4 text-violet-400 mt-0.5 shrink-0" />
                        ) : (
                          <AlertTriangle
                            className={`h-4 w-4 mt-0.5 shrink-0 ${
                              item.severity === 'error' ? 'text-rose-400' : 'text-amber-400'
                            }`}
                          />
                        )}
                        <div className="min-w-0 space-y-1">
                          <div className="text-sm font-semibold text-[#f0f4f3]">
                            {item.title}
                          </div>
                          <p className="text-xs text-[#b7c5c8] leading-relaxed">
                            {item.explanation}
                          </p>
                          <p className="text-xs text-emerald-300/90 leading-relaxed">
                            Gợi ý: {item.suggestion}
                          </p>
                        </div>
                      </div>

                      {item.actionLabel && (
                        isApplied ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 text-xs font-semibold text-emerald-300 whitespace-nowrap shrink-0">
                            <Check className="h-3.5 w-3.5" />
                            <span>Đã sửa</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === item.id || fixingAll}
                            onClick={() => void handleAction(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0d1218] hover:bg-[#19232e] border border-[#2c3b4b] text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                          >
                            {busyId === item.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                            <span>{item.actionLabel}</span>
                          </button>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
