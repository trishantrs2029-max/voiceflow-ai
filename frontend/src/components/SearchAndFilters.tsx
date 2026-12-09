import { ArrowUpDown, Filter, Plus, Search } from 'lucide-react';
import type { SortOrder } from '../types/transcription';

interface SearchAndFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  language: string;
  onLanguageChange: (value: string) => void;
  sort: SortOrder;
  onSortChange: (value: SortOrder) => void;
  onCreateNew: () => void;
}

export function SearchAndFilters({
  search,
  onSearchChange,
  language,
  onLanguageChange,
  sort,
  onSortChange,
  onCreateNew,
}: SearchAndFiltersProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
      <div className="flex flex-1 flex-wrap items-center gap-3">
        {/* Search Input */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by title or content..."
            aria-label="Search transcriptions"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>

        {/* Language Filter */}
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-slate-400" />
          <select
            value={language}
            onChange={(e) => onLanguageChange(e.target.value)}
            aria-label="Filter by language"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none"
          >
            <option value="all">All Languages</option>
            <option value="hi-en">Hinglish (hi-en)</option>
            <option value="en">English (en)</option>
            <option value="hi">Hindi (hi)</option>
            <option value="auto">Auto-Detected</option>
          </select>
        </div>

        {/* Sort Order */}
        <div className="flex items-center gap-2">
          <ArrowUpDown className="h-4 w-4 text-slate-400" />
          <select
            value={sort}
            onChange={(e) => onSortChange(e.target.value as SortOrder)}
            aria-label="Sort transcriptions"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>
        </div>
      </div>

      <button
        type="button"
        onClick={onCreateNew}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors cursor-pointer shrink-0"
      >
        <Plus className="h-4 w-4" />
        New Transcription
      </button>
    </div>
  );
}
