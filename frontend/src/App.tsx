import { useCallback, useState } from 'react';
import { Navigation, type PageView } from './components/Navigation';
import { ToastContainer } from './components/Toast';
import { HistoryPage } from './pages/HistoryPage';
import { LandingPage } from './pages/LandingPage';
import { TranscribePage } from './pages/TranscribePage';
import type { ToastMessage } from './types/transcription';

export function App() {
  const [currentPage, setCurrentPage] = useState<PageView>('landing');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((type: ToastMessage['type'], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navigation currentPage={currentPage} onNavigate={setCurrentPage} />

      <main className="lg:pl-64">
        <div className="px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          {currentPage === 'landing' && (
            <LandingPage
              onStartTranscribing={() => setCurrentPage('transcribe')}
              onViewHistory={() => setCurrentPage('history')}
            />
          )}

          {currentPage === 'transcribe' && (
            <TranscribePage
              onToast={addToast}
              onViewHistory={() => setCurrentPage('history')}
            />
          )}

          {currentPage === 'history' && (
            <HistoryPage
              onToast={addToast}
              onStartRecording={() => setCurrentPage('transcribe')}
            />
          )}
        </div>
      </main>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
