export type LanguageOption = 'auto' | 'hi-en' | 'en' | 'hi';

export type RecordingStatus =
  | 'idle'
  | 'requesting_mic'
  | 'connecting'
  | 'recording'
  | 'paused'
  | 'finalizing'
  | 'error';

export interface Transcription {
  id: number;
  title: string;
  text: string;
  language: string;
  duration: number;
  created_at: string;
  updated_at: string;
}

export interface PaginatedTranscriptions {
  items: Transcription[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface TranscriptionCreatePayload {
  title: string;
  text: string;
  language: string;
  duration: number;
}

export interface TranscriptionUpdatePayload {
  title?: string;
  text?: string;
  language?: string;
  duration?: number;
}

export type SortOrder = 'newest' | 'oldest';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}
