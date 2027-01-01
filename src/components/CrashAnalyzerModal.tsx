import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Loader2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import type { InstalledMod, MinecraftInstance } from '../types';
import { analyzeCrashLog, type CrashDiagnosis } from '../lib/crashAnalyzer';
import { resolveModrinthModBySlug } from '../lib/api';

interface CrashAnalyzerModalProps {
  open: boolean;
  activeInstance: MinecraftInstance;
  onClose: () => void;
  onFixJavaTarget: (javaTarget: '25' | '21' | '17' | '8') => void;
  onBumpRam: (nextRamMb: number) => void;
  onInstallMod: (instanceId: string, mod: InstalledMod) => void;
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
}: CrashAnalyzerModalProps) {
  const [logText, setLogText] = useState('');
  const [results, setResults] = useState<CrashDiagnosis[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [copiedReport, setCopiedReport] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const handleCopyReport = async () => {
    if (results.length === 0) return;
    const summary = [
      `Opsidian Client — Báo cáo chẩn đoán lỗi (MC ${activeInstance.mcVersion} / ${activeInstance.loader})`,
      ...results.map((r, i) => `${i + 1}. [${r.severity.toUpperCase()}] ${r.title}\n   - ${r.explanation}\n   - Gợi ý: ${r.suggestion}`),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(summary);
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleAnalyze = (text = logText) => {
    setNotice('');
    setResults(analyzeCrashLog(text));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = (await file.text()).slice(0, 200_000);
      setLogText(text);
      handleAnalyze(text);
    } catch {
      setNotice('Không thể đọc tệp log này.');
    } finally {
      e.target.value = '';
    }
  };

  const handleAction = async (item: CrashDiagnosis) => {
    setNotice('');
    if (item.actionType === 'fix_java' && item.targetJava) {
      onFixJavaTarget(item.targetJava);
      setNotice(`Đã chuyển JDK mục tiêu sang Java ${item.targetJava}.`);
      return;
    }
    if (item.actionType === 'bump_ram') {
      const nextRam = Math.min(16384, Math.max(4096, activeInstance.ramMb + 2048));
      onBumpRam(nextRam);
      setNotice(`Đã tăng RAM cho ${activeInstance.name} lên ${nextRam} MB.`);
      return;
    }
    if (item.actionType === 'install_mod' && item.modSlug && item.modTitle) {
      setBusyId(item.id);
      try {
        const loader = activeInstance.loader === 'vanilla' ? 'fabric' : activeInstance.loader;
        const resolved = await resolveModrinthModBySlug(
          item.modSlug,
          activeInstance.mcVersion,
          loader
        );
        if (!resolved) {
          setNotice(`Chưa tìm thấy ${item.modTitle} tương thích nhánh ${activeInstance.mcVersion}.`);
          return;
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
        setNotice(
          `Đã tự động cài ${item.modTitle} vào ${activeInstance.name}${
            resolved.usedFallbackVersion ? ` (bản tương thích MC ${resolved.matchedMcVersion})` : ''
          }.`
        );
      } catch {
        setNotice(`Không thể tải ${item.modTitle} lúc này.`);
      } finally {
        setBusyId(null);
      }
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
                Phân tích Crash Log
              </h2>
              <p className="text-xs text-[#85999e]">
                Dán nội dung <code className="font-mono text-[#dce7e6]">latest.log</code> hoặc tải file crash-report để chẩn đoán lỗi &amp; sửa nhanh.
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
            <div className="flex items-center gap-2">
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
                  setNotice('');
                }}
                className="text-xs text-[#80959a] hover:text-white"
              >
                Xóa nội dung
              </button>
            )}
          </div>

          <textarea
            rows={6}
            value={logText}
            onChange={(e) => setLogText(e.target.value)}
            placeholder="Dán nội dung file crash-reports/... hoặc logs/latest.log vào đây..."
            className="w-full rounded-lg border border-[#26313d] bg-[#080b0f] p-3.5 text-xs font-mono text-[#d0e0e2] placeholder:text-[#55686e] focus:border-emerald-500 focus:outline-none leading-relaxed"
          />

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => handleAnalyze()}
              disabled={!logText.trim()}
              className="ops-cta-sheen inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-sm font-semibold text-[#061510] transition-colors whitespace-nowrap"
            >
              <Wrench className="h-4 w-4" />
              <span>Chẩn đoán ngay</span>
            </button>
          </div>

          {notice && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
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
              {results.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-xl border p-4 space-y-2 ${
                    item.severity === 'error'
                      ? 'border-rose-500/35 bg-rose-500/8'
                      : item.severity === 'warning'
                        ? 'border-amber-500/35 bg-amber-500/8'
                        : 'border-[#25323f] bg-[#131920]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      {item.severity === 'info' ? (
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
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void handleAction(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0d1218] hover:bg-[#19232e] border border-[#2c3b4b] text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
                      >
                        {busyId === item.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        <span>{item.actionLabel}</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
