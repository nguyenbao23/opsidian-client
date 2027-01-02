import {
  AlertTriangle,
  CheckCircle2,
  FolderOpen,
  Gamepad2,
  Loader2,
  SlidersHorizontal,
  Square,
  X,
} from 'lucide-react';
import type { LaunchStageKey, LaunchState } from '../lib/tauriBridge';
import { TRANSLATIONS, type LanguageCode } from '../lib/i18n';

interface LaunchProgressBarProps {
  state: LaunchState;
  lang?: LanguageCode;
  onOpenMinecraftDir: () => void;
  onOpenJavaSettings: () => void;
  onOpenDemoMode: () => void;
  onCancelLaunch?: () => void;
  onDismiss: () => void;
}

const STAGE_ORDER: LaunchStageKey[] = ['runtime', 'manifest', 'assets', 'loader', 'java'];

export function LaunchProgressBar({
  state,
  lang = 'vi',
  onOpenMinecraftDir,
  onOpenJavaSettings,
  onOpenDemoMode,
  onCancelLaunch,
  onDismiss,
}: LaunchProgressBarProps) {
  if (!state.active && !state.error && state.stage !== 'done') return null;

  const t = TRANSLATIONS[lang];
  const loaderLabel = state.loaderLabel || 'Fabric';
  const isInstallingRuntime = state.stage === 'runtime';
  const steps: Array<{ key: LaunchStageKey; label: string }> = [
    ...(isInstallingRuntime
      ? [{ key: 'runtime' as LaunchStageKey, label: t.launch.stepRuntime }]
      : []),
    { key: 'manifest', label: t.launch.stepManifest },
    { key: 'assets', label: t.launch.stepAssets },
    { key: 'loader', label: t.launch.stepLoader.replace('{loader}', loaderLabel) },
    { key: 'java', label: t.launch.stepJava },
  ];

  const activeOrder = steps.map((s) => s.key);
  const currentIdx =
    state.stage === 'done'
      ? activeOrder.length
      : activeOrder.indexOf(state.stage) >= 0
      ? activeOrder.indexOf(state.stage)
      : STAGE_ORDER.indexOf(state.stage);

  const isError = state.stage === 'error' || Boolean(state.error);
  const isDone = state.stage === 'done';

  return (
    <div
      className={`rounded-xl border p-4 space-y-3 animate-ops-enter ${
        isError
          ? 'border-rose-500/40 bg-rose-500/10'
          : isDone
          ? 'border-emerald-500/40 bg-emerald-500/10'
          : 'border-emerald-500/35 bg-[#0c1415]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          {isError ? (
            <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0" />
          ) : isDone ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          ) : (
            <Loader2 className="h-4 w-4 text-emerald-400 animate-spin shrink-0" />
          )}
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-semibold text-white truncate">
              {isError
                ? t.launch.failedTitle
                : isDone
                ? `${t.launch.windowOpened}${state.instanceName ? ` (${state.instanceName})` : ''}`
                : isInstallingRuntime
                ? t.launch.installingRuntime
                : `${t.launch.preparing}${state.instanceName ? ` (${state.instanceName})` : ''}...`}
            </div>
            <div
              className={`text-[11px] sm:text-xs leading-relaxed ${
                isError ? 'text-rose-200/90' : 'text-[#a3b8bc]'
              }`}
            >
              {isError ? state.error : state.message}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {state.active && onCancelLaunch && (
            <button
              type="button"
              onClick={onCancelLaunch}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/45 bg-rose-500/15 hover:bg-rose-500/25 px-3 py-1.5 text-xs font-semibold text-rose-200 transition-colors whitespace-nowrap"
            >
              <Square className="h-3 w-3 fill-current" />
              <span>{t.launch.cancelBtn}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            className="p-1 rounded-md text-[#8da2a5] hover:text-white hover:bg-white/10 shrink-0"
            aria-label="Đóng thông báo khởi chạy"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      {!isError && (
        <div className="space-y-2">
          <div className="h-2 rounded-full bg-black/45 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-violet-400 transition-all duration-300"
              style={{ width: `${Math.max(4, Math.min(100, state.progress))}%` }}
            />
          </div>

          <div
            className={`grid grid-cols-2 gap-2 ${
              steps.length >= 5 ? 'sm:grid-cols-5' : 'sm:grid-cols-4'
            }`}
          >
            {steps.map((step, idx) => {
              const completed = isDone || currentIdx > idx;
              const running = !isDone && currentIdx === idx;
              return (
                <div
                  key={step.key}
                  className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                    completed
                      ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-300'
                      : running
                      ? 'border-violet-400/45 bg-violet-500/12 text-violet-200'
                      : 'border-[#1d2732] bg-[#0a0e13] text-[#6d8289]'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                      completed
                        ? 'bg-emerald-400'
                        : running
                        ? 'bg-violet-400 animate-pulse'
                        : 'bg-[#465662]'
                    }`}
                  />
                  <span className="truncate">{step.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Action Buttons on Error */}
      {isError && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onOpenMinecraftDir}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#324354] bg-[#131a22] hover:bg-[#1b2530] px-3 py-1.5 text-xs font-semibold text-[#eaf1f0] transition-colors"
          >
            <FolderOpen className="h-3.5 w-3.5 text-emerald-400" />
            <span>{t.launch.openClientDir}</span>
          </button>
          <button
            type="button"
            onClick={onOpenJavaSettings}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 px-3 py-1.5 text-xs font-semibold text-amber-200 transition-colors"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>{t.launch.manualJava}</span>
          </button>
          <button
            type="button"
            onClick={onOpenDemoMode}
            className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/40 bg-violet-500/15 hover:bg-violet-500/25 px-3 py-1.5 text-xs font-semibold text-violet-200 transition-colors"
          >
            <Gamepad2 className="h-3.5 w-3.5" />
            <span>{t.launch.demoMode}</span>
          </button>
        </div>
      )}
    </div>
  );
}
