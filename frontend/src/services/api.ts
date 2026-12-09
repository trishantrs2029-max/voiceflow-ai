import type {
  PaginatedTranscriptions,
  SortOrder,
  Transcription,
  TranscriptionCreatePayload,
  TranscriptionUpdatePayload,
} from '../types/transcription';

const API_BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) || 'http://localhost:8000';
const WS_BASE_URL = (import.meta.env.VITE_WS_URL as string | undefined) || 'ws://localhost:8000';

export function getTranscribeWebSocketUrl(): string {
  return `${WS_BASE_URL.replace(/\/$/, '')}/ws/transcribe`;
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const errorBody = await response.json();
      if (typeof errorBody?.detail === 'string') {
        message = errorBody.detail;
      } else if (Array.isArray(errorBody?.detail) && errorBody.detail.length > 0) {
        message = errorBody.detail.map((d: { msg?: string }) => d.msg).filter(Boolean).join(', ');
      }
    } catch {
      // keep default status message
    }
    throw new Error(message);
  }
  return response.json() as Promise<T>;
}

export async function fetchTranscriptions(params: {
  search?: string;
  language?: string;
  sort?: SortOrder;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedTranscriptions> {
  const query = new URLSearchParams();
  if (params.search?.trim()) query.set('search', params.search.trim());
  if (params.language && params.language !== 'all') query.set('language', params.language);
  if (params.sort) query.set('sort', params.sort);
  query.set('page', String(params.page ?? 1));
  query.set('page_size', String(params.pageSize ?? 10));

  const res = await fetch(`${API_BASE_URL}/api/transcriptions?${query.toString()}`);
  return handleResponse<PaginatedTranscriptions>(res);
}

export async function fetchTranscriptionById(id: number): Promise<Transcription> {
  const res = await fetch(`${API_BASE_URL}/api/transcriptions/${id}`);
  return handleResponse<Transcription>(res);
}

export async function createTranscription(
  payload: TranscriptionCreatePayload
): Promise<Transcription> {
  const res = await fetch(`${API_BASE_URL}/api/transcriptions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse<Transcription>(res);
}

export async function updateTranscription(
  id: number,
  payload: TranscriptionUpdatePayload
): Promise<Transcription> {
  const res = await fetch(`${API_BASE_URL}/api/transcriptions/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse<Transcription>(res);
}

export async function deleteTranscription(id: number): Promise<{ message: string; id: number }> {
  const res = await fetch(`${API_BASE_URL}/api/transcriptions/${id}`, {
    method: 'DELETE',
  });
  return handleResponse<{ message: string; id: number }>(res);
}
