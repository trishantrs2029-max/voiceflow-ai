import { AlertTriangle, Globe, Loader2, Mic, Pause, Play, Square, WifiOff } from 'lucide-react';
import type { LanguageOption, RecordingStatus } from '../types/transcription';

interface RecordingControlsProps {
  status: RecordingStatus;
  durationSeconds: number;
  language: LanguageOption;
  onLanguageChange: (language: LanguageOption) => void;
  onStart: () => void;
  onStop: () => void;
  onPause: () => void;
  onResume: () => void;
  errorMessage: string | null;
  wsDisconnected: boolean;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const STATUS_BADGES: Record<
  RecordingStatus,
  { label: string; dotClass: string; badgeClass: string }
> = {
  idle: {
    label: 'Ready',
    dotClass: 'bg-slate-400',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  requesting_mic: {
    label: 'Requesting Mic...',
    dotClass: 'bg-amber-500 animate-pulse',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  connecting: {
    label: 'Connecting...',
    dotClass: 'bg-indigo-500 animate-pulse',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  recording: {
    label: 'Recording Live',
    dotClass: 'bg-rose-500 animate-pulse',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  paused: {
    label: 'Paused',
    dotClass: 'bg-amber-500',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  finalizing: {
    label: 'Finalizing...',
    dotClass: 'bg-indigo-600 animate-pulse',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  error: {
    label: 'Error',
    dotClass: 'bg-rose-600',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
};

export function RecordingControls({
  status,
  durationSeconds,
  language,
  onLanguageChange,
  onStart,
  onStop,
  onPause,
  onResume,
  errorMessage,
  wsDisconnected,
}: RecordingControlsProps) {
  const badge = STATUS_BADGES[status];
  const isRecording = status === 'recording';
  const isPaused = status === 'paused';
  const isActive = isRecording || isPaused;
  const isBusy = status === 'requesting_mic' || status === 'connecting' || status === 'finalizing';

  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-xs p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${badge.badgeClass}`}
          >
            <span className={`h-2 w-2 rounded-full ${badge.dotClass}`} />
            {badge.label}
          </span>
          <div
            className="font-mono text-lg font-semibold text-slate-900 tabular-nums"
            aria-label="Recording duration"
          >
            {formatDuration(durationSeconds)}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-slate-400" />
          <label htmlFor="language-select" className="text-xs font-medium text-slate-600">
            Language:
          </label>
          <select
            id="language-select"
            value={language}
            disabled={isActive || isBusy}
            onChange={(e) => onLanguageChange(e.target.value as LanguageOption)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none disabled:opacity-60"
          >
            <option value="auto">Auto-Detect (Multilingual)</option>
            <option value="hi-en">Hinglish (Hindi + English)</option>
            <option value="en">English</option>
            <option value="hi">Hindi (हिन्दी)</option>
          </select>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-3">
        {!isActive ? (
          <button
            type="button"
            disabled={isBusy}
            onClick={onStart}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {isBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Mic className="h-4 w-4" />
            )}
            {status === 'finalizing'
              ? 'Processing Final Transcript...'
              : isBusy
                ? 'Starting...'
                : 'Start Recording'}
          </button>
        ) : (
          <>
            {isRecording ? (
              <button
                type="button"
                onClick={onPause}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Pause className="h-4 w-4 text-amber-600" />
                Pause
              </button>
            ) : (
              <button
                type="button"
                onClick={onResume}
                className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors cursor-pointer"
              >
                <Play className="h-4 w-4" />
                Resume
              </button>
            )}

            <button
              type="button"
              onClick={onStop}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-rose-700 transition-colors cursor-pointer"
            >
              <Square className="h-4 w-4 fill-current" />
              Stop &amp; Save
            </button>
          </>
        )}
      </div>

      {/* Error & Disconnection Alerts */}
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      {wsDisconnected && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <WifiOff className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
          <span>
            WebSocket connection was interrupted. Any captured text remains visible below.
          </span>
        </div>
      )}
    </div>
  );
}
