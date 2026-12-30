import { useState } from 'react';
import { MonitorDown } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-lg bg-violet-500 hover:bg-violet-400 text-white font-semibold transition-colors whitespace-nowrap shrink-0 ${
          compact ? 'w-full px-3 py-2 text-xs' : 'px-4 py-2.5 text-sm'
        }`}
      >
        <MonitorDown className="h-4 w-4 shrink-0" />
        <span>Cài Opsidian lên máy</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-lg border border-violet-500/40 text-violet-300 hover:bg-violet-500/10 font-medium transition-colors whitespace-nowrap shrink-0 ${
            compact ? 'w-full px-3 py-2 text-xs' : 'px-4 py-2 text-xs'
          }`}
        >
          <MonitorDown className="h-4 w-4 shrink-0" />
          <span>Cài trên iPhone/iPad</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
            <div className="w-full max-w-sm rounded-xl border border-[#24313d] bg-[#0f1317] p-6 space-y-3 animate-ops-modal">
              <h3 className="font-display text-lg font-semibold text-white">
                Cài Opsidian Client trên iOS
              </h3>
              <p className="text-sm text-[#a6b9bd] leading-relaxed">
                1. Nhấn nút <strong className="text-white">Chia sẻ</strong> trên thanh Safari.
                <br />
                2. Chọn <strong className="text-white">Thêm vào màn hình chính</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-lg bg-[#1c242e] hover:bg-[#26313f] py-2 text-sm font-medium text-white"
              >
                Đóng
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
