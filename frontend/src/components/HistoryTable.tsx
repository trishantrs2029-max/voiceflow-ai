import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Eye,
  FileText,
  Loader2,
  Trash2,
} from 'lucide-react';
import type { Transcription } from '../types/transcription';

interface HistoryTableProps {
  items: Transcription[];
  loading: boolean;
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (page: number) => void;
  onView: (item: Transcription) => void;
  onEdit: (item: Transcription) => void;
  onDelete: (item: Transcription) => void;
  onStartRecording: () => void;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function HistoryTable({
  items,
  loading,
  page,
  totalPages,
  total,
  onPageChange,
  onView,
  onEdit,
  onDelete,
  onStartRecording,
}: HistoryTableProps) {
  if (loading) {
    return (
      <div className="rounded-2xl bg-white border border-slate-200 p-12 flex flex-col items-center justify-center gap-3 shadow-xs">
        <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
        <p className="text-sm font-medium text-slate-600">Loading transcriptions...</p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center shadow-xs">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <FileText className="h-6 w-6" />
        </div>
        <h3 className="text-base font-semibold text-slate-900">No transcriptions found</h3>
        <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
          Start a live recording or create a new transcription manually to see your saved history here.
        </p>
        <button
          type="button"
          onClick={onStartRecording}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors cursor-pointer"
        >
          Start Transcribing
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
      <div
        tabIndex={0}
        role="region"
        aria-label="Transcription history table"
        className="table-wrapper"
      >
        <table className="text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th scope="col" className="px-4 py-3.5 w-16">
                ID
              </th>
              <th scope="col" className="px-4 py-3.5 min-w-[180px]">
                Title
              </th>
              <th scope="col" className="px-4 py-3.5 min-w-[260px]">
                Transcription
              </th>
              <th scope="col" className="px-4 py-3.5">
                Language
              </th>
              <th scope="col" className="px-4 py-3.5">
                Duration
              </th>
              <th scope="col" className="px-4 py-3.5 min-w-[160px]">
                Created
              </th>
              <th scope="col" className="px-4 py-3.5 text-right">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                <td className="px-4 py-3.5 font-mono text-xs text-slate-500">
                  #{item.id}
                </td>
                <th scope="row" className="px-4 py-3.5 font-semibold text-slate-900">
                  <button
                    type="button"
                    onClick={() => onView(item)}
                    className="text-left hover:text-indigo-600 transition-colors cursor-pointer line-clamp-1"
                  >
                    {item.title}
                  </button>
                </th>
                <td className="px-4 py-3.5 text-slate-600">
                  <p className="line-clamp-2 max-w-md">{item.text}</p>
                </td>
                <td className="px-4 py-3.5">
                  <span className="inline-flex items-center rounded-md bg-indigo-50 border border-indigo-100 px-2 py-0.5 text-xs font-medium uppercase text-indigo-700">
                    {item.language}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1 text-xs font-medium">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    {formatDuration(item.duration)}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                  {formatDate(item.created_at)}
                </td>
                <td className="px-4 py-3.5 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onView(item)}
                      title="View full transcription"
                      aria-label={`View ${item.title}`}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 transition-colors cursor-pointer"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(item)}
                      title="Edit transcription"
                      aria-label={`Edit ${item.title}`}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 transition-colors cursor-pointer"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item)}
                      title="Delete transcription"
                      aria-label={`Delete ${item.title}`}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-4 py-3 text-xs text-slate-600">
        <div>
          Showing page <span className="font-semibold text-slate-900">{page}</span> of{' '}
          <span className="font-semibold text-slate-900">{totalPages}</span> ({total}{' '}
          total)
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Previous
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
