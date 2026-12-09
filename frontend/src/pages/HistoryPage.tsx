import { useCallback, useEffect, useState } from 'react';
import { DeleteConfirmationDialog } from '../components/DeleteConfirmationDialog';
import { EditTranscriptionModal } from '../components/EditTranscriptionModal';
import { HistoryTable } from '../components/HistoryTable';
import { NewTranscriptionModal } from '../components/NewTranscriptionModal';
import { SearchAndFilters } from '../components/SearchAndFilters';
import { ViewTranscriptionModal } from '../components/ViewTranscriptionModal';
import {
  createTranscription,
  deleteTranscription,
  fetchTranscriptions,
  updateTranscription,
} from '../services/api';
import type {
  SortOrder,
  Transcription,
  TranscriptionCreatePayload,
  TranscriptionUpdatePayload,
} from '../types/transcription';

interface HistoryPageProps {
  onToast: (type: 'success' | 'error' | 'info', message: string) => void;
  onStartRecording: () => void;
}

export function HistoryPage({ onToast, onStartRecording }: HistoryPageProps) {
  const [items, setItems] = useState<Transcription[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [language, setLanguage] = useState('all');
  const [sort, setSort] = useState<SortOrder>('newest');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [viewingItem, setViewingItem] = useState<Transcription | null>(null);
  const [editingItem, setEditingItem] = useState<Transcription | null>(null);
  const [deletingItem, setDeletingItem] = useState<Transcription | null>(null);
  const [creatingNew, setCreatingNew] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const loadTranscriptions = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchTranscriptions({
        search: debouncedSearch,
        language,
        sort,
        page,
        pageSize: 10,
      });
      setItems(data.items);
      setTotalPages(data.total_pages);
      setTotal(data.total);
    } catch (err) {
      onToast(
        'error',
        err instanceof Error ? err.message : 'Failed to load transcription history.'
      );
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, language, sort, page, onToast]);

  useEffect(() => {
    void loadTranscriptions();
  }, [loadTranscriptions]);

  const handleLanguageChange = (val: string) => {
    setLanguage(val);
    setPage(1);
  };

  const handleSortChange = (val: SortOrder) => {
    setSort(val);
    setPage(1);
  };

  const handleCreate = async (payload: TranscriptionCreatePayload) => {
    await createTranscription(payload);
    onToast('success', 'Transcription created.');
    await loadTranscriptions();
  };

  const handleUpdate = async (id: number, payload: TranscriptionUpdatePayload) => {
    await updateTranscription(id, payload);
    onToast('success', 'Transcription updated.');
    await loadTranscriptions();
  };

  const handleDelete = async (id: number) => {
    await deleteTranscription(id);
    onToast('success', 'Transcription deleted.');
    if (items.length === 1 && page > 1) {
      setPage((prev) => prev - 1);
    } else {
      await loadTranscriptions();
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Transcription History
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Search, filter, edit, and manage all transcriptions stored in PostgreSQL.
        </p>
      </div>

      <SearchAndFilters
        search={search}
        onSearchChange={setSearch}
        language={language}
        onLanguageChange={handleLanguageChange}
        sort={sort}
        onSortChange={handleSortChange}
        onCreateNew={() => setCreatingNew(true)}
      />

      <HistoryTable
        items={items}
        loading={loading}
        page={page}
        totalPages={totalPages}
        total={total}
        onPageChange={setPage}
        onView={setViewingItem}
        onEdit={setEditingItem}
        onDelete={setDeletingItem}
        onStartRecording={onStartRecording}
      />

      <ViewTranscriptionModal
        transcription={viewingItem}
        onClose={() => setViewingItem(null)}
      />

      <EditTranscriptionModal
        transcription={editingItem}
        onClose={() => setEditingItem(null)}
        onSave={handleUpdate}
      />

      <NewTranscriptionModal
        open={creatingNew}
        onClose={() => setCreatingNew(false)}
        onCreate={handleCreate}
      />

      <DeleteConfirmationDialog
        transcription={deletingItem}
        onClose={() => setDeletingItem(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
