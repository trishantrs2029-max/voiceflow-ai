import { Check, Clock, Copy, Globe, X } from 'lucide-react';
import { useState } from 'react';
import type { Transcription } from '../types/transcription';

interface ViewTranscriptionModalProps {
  transcription: Transcription | null;
  onClose: () => void;
}

export function ViewTranscriptionModal({
  transcription,
  onClose,
}: ViewTranscriptionModalProps) {
  const [copied, setCopied] = useState(false);

  if (!transcription) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(transcription.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="view-modal-title"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-4">
          <div>
            <div className="text-xs font-mono text-slate-400 mb-0.5">
              Transcription #{transcription.id}
            </div>
            <h2 id="view-modal-title" className="text-lg font-semibold text-slate-900">
              {transcription.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-indigo-50 border border-indigo-100 px-2.5 py-1 font-medium uppercase text-indigo-700">
              <Globe className="h-3.5 w-3.5" />
              {transcription.language}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
              <Clock className="h-3.5 w-3.5" />
              {transcription.duration.toFixed(1)}s
            </span>
            <span className="text-slate-400">
              Created {new Date(transcription.created_at).toLocaleString()}
            </span>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 max-h-80 overflow-y-auto">
            <p className="text-sm leading-relaxed text-slate-800 whitespace-pre-wrap">
              {transcription.text}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/60 px-6 py-3.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-600" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy Text
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
