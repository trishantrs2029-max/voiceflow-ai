import { Check, Copy, Info, Loader2, Sparkles, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { RecordingStatus } from '../types/transcription';

interface LiveTranscriptionDisplayProps {
  partialText: string;
  finalText: string;
  detectedLanguage: string | null;
  status: RecordingStatus;
  savedId: number | null;
  onClear: () => void;
}

export function LiveTranscriptionDisplay({
  partialText,
  finalText,
  detectedLanguage,
  status,
  savedId,
  onClear,
}: LiveTranscriptionDisplayProps) {
  const [copied, setCopied] = useState(false);

  const displayText = finalText || partialText;
  const isRecordingOrPaused = status === 'recording' || status === 'paused';
  const isFinalizing = status === 'finalizing';

  const handleCopy = async () => {
    if (!displayText) return;
    try {
      await navigator.clipboard.writeText(displayText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5 bg-slate-50/70">
        <div className="flex items-center gap-2.5">
          <Sparkles className="h-4 w-4 text-indigo-600" />
          <h2 className="text-sm font-semibold text-slate-900">
            {finalText ? 'Final Transcription' : 'Live Transcription'}
          </h2>
          {detectedLanguage && (
            <span className="rounded-md bg-indigo-50 border border-indigo-100 px-2 py-0.5 text-[11px] font-medium uppercase text-indigo-700">
              {detectedLanguage}
            </span>
          )}
          {savedId !== null && (
            <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
              Saved #{savedId}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!displayText}
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy
              </>
            )}
          </button>
          <button
            type="button"
            disabled={!displayText || isRecordingOrPaused || isFinalizing}
            onClick={onClear}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-rose-600 hover:border-rose-200 disabled:opacity-40 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear
          </button>
        </div>
      </div>

      <div className="p-5 sm:p-6 min-h-[220px] flex flex-col justify-between">
        {isFinalizing ? (
          <div className="flex flex-col items-center justify-center py-10 text-center gap-3">
            <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
            <p className="text-sm font-medium text-slate-700">
              Running final high-accuracy transcription pass...
            </p>
            {partialText && (
              <p className="text-sm text-slate-500 max-w-xl">{partialText}</p>
            )}
          </div>
        ) : displayText ? (
          <div className="space-y-3">
            <p className="text-base leading-relaxed text-slate-800 whitespace-pre-wrap">
              {displayText}
            </p>
            {isRecordingOrPaused && !finalText && (
              <p className="inline-flex items-center gap-1.5 text-xs text-indigo-600 font-medium">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-600 animate-ping" />
                Updating incrementally as you speak...
              </p>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <p className="text-sm font-medium text-slate-600">
              {status === 'recording'
                ? 'Listening to your microphone... speak in English, Hindi, or Hinglish.'
                : 'Click "Start Recording" above to begin real-time transcription.'}
            </p>
            <p className="mt-1.5 text-xs text-slate-400 max-w-md">
              Example: &ldquo;Aaj ka sprint review 4 PM ko hai, please update your tickets.&rdquo;
            </p>
          </div>
        )}

        <div className="mt-6 flex items-start gap-2 rounded-lg bg-slate-50 border border-slate-200/70 px-3 py-2 text-[11px] text-slate-500">
          <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-400" />
          <span>
            Note: Whisper is an encoder-decoder model, so live previews update in ~2-second audio chunks and are finalized with a full pass when you stop recording.
          </span>
        </div>
      </div>
    </div>
  );
}
