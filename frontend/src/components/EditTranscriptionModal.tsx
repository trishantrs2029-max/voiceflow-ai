import { Loader2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Transcription, TranscriptionUpdatePayload } from '../types/transcription';

interface EditTranscriptionModalProps {
  transcription: Transcription | null;
  onClose: () => void;
  onSave: (id: number, payload: TranscriptionUpdatePayload) => Promise<void>;
}

export function EditTranscriptionModal({
  transcription,
  onClose,
  onSave,
}: EditTranscriptionModalProps) {
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [language, setLanguage] = useState('auto');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (transcription) {
      setTitle(transcription.title);
      setText(transcription.text);
      setLanguage(transcription.language);
      setError(null);
    }
  }, [transcription]);

  if (!transcription) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !text.trim()) {
      setError('Title and transcription text cannot be empty.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave(transcription.id, {
        title: title.trim(),
        text: text.trim(),
        language,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update transcription.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-xl rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 id="edit-modal-title" className="text-lg font-semibold text-slate-900">
            Edit Transcription #{transcription.id}
          </h2>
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
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="edit-title" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Title
            </label>
            <input
              id="edit-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              required
            />
          </div>

          <div>
            <label htmlFor="edit-language" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Language
            </label>
            <select
              id="edit-language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            >
              <option value="auto">Auto-Detect</option>
              <option value="hi-en">Hinglish (hi-en)</option>
              <option value="en">English (en)</option>
              <option value="hi">Hindi (hi)</option>
            </select>
          </div>

          <div>
            <label htmlFor="edit-text" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Transcribed Text
            </label>
            <textarea
              id="edit-text"
              rows={6}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 leading-relaxed focus:border-indigo-500 focus:outline-none"
              required
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/60 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
}
