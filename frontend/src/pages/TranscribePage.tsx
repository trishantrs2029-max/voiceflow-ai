import { useCallback, useEffect, useRef, useState } from 'react';
import { LiveTranscriptionDisplay } from '../components/LiveTranscriptionDisplay';
import { RecordingControls } from '../components/RecordingControls';
import { createTranscription, getTranscribeWebSocketUrl } from '../services/api';
import type { LanguageOption, RecordingStatus } from '../types/transcription';

interface TranscribePageProps {
  onToast: (type: 'success' | 'error' | 'info', message: string) => void;
  onViewHistory: () => void;
}

const TARGET_SAMPLE_RATE = 16000;

function downsampleTo16k(input: Float32Array, inputSampleRate: number): Float32Array {
  if (inputSampleRate === TARGET_SAMPLE_RATE) {
    return input;
  }
  const ratio = inputSampleRate / TARGET_SAMPLE_RATE;
  const newLength = Math.round(input.length / ratio);
  const result = new Float32Array(newLength);
  for (let i = 0; i < newLength; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(Math.floor((i + 1) * ratio), input.length);
    let sum = 0;
    let count = 0;
    for (let j = start; j < end; j++) {
      sum += input[j];
      count++;
    }
    result[i] = count > 0 ? sum / count : 0;
  }
  return result;
}

function floatTo16BitPCM(float32Array: Float32Array): ArrayBuffer {
  const buffer = new ArrayBuffer(float32Array.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < float32Array.length; i++) {
    const s = Math.max(-1, Math.min(1, float32Array[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return buffer;
}

export function TranscribePage({ onToast, onViewHistory }: TranscribePageProps) {
  const [status, setStatus] = useState<RecordingStatus>('idle');
  const [language, setLanguage] = useState<LanguageOption>('hi-en');
  const [customTitle, setCustomTitle] = useState('');
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [partialText, setPartialText] = useState('');
  const [finalText, setFinalText] = useState('');
  const [detectedLanguage, setDetectedLanguage] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [wsDisconnected, setWsDisconnected] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const timerRef = useRef<number | null>(null);
  const statusRef = useRef<RecordingStatus>('idle');
  const durationRef = useRef<number>(0);
  const hasSavedSessionRef = useRef<boolean>(false);
  const customTitleRef = useRef<string>('');
  const languageRef = useRef<LanguageOption>('hi-en');

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    customTitleRef.current = customTitle;
  }, [customTitle]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  const cleanupAudio = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  }, []);

  const cleanupAll = useCallback(() => {
    cleanupAudio();
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }
  }, [cleanupAudio]);

  useEffect(() => {
    return () => {
      cleanupAll();
    };
  }, [cleanupAll]);

  const saveCompletedTranscription = useCallback(
    async (text: string, resolvedLanguage: string, duration: number) => {
      const trimmed = text.trim();
      if (!trimmed || hasSavedSessionRef.current) {
        return;
      }
      hasSavedSessionRef.current = true;

      const defaultTitle = `Voice Note — ${new Date().toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })}`;

      const titleToSave = customTitleRef.current.trim() || defaultTitle;

      try {
        const created = await createTranscription({
          title: titleToSave,
          text: trimmed,
          language: resolvedLanguage || languageRef.current,
          duration: Math.max(duration, durationRef.current),
        });
        setSavedId(created.id);
        onToast('success', `Transcription saved (#${created.id}).`);
      } catch (err) {
        hasSavedSessionRef.current = false;
        const msg = err instanceof Error ? err.message : 'Failed to save transcription.';
        onToast('error', msg);
      }
    },
    [onToast]
  );

  const handleStart = async () => {
    setErrorMessage(null);
    setWsDisconnected(false);
    setPartialText('');
    setFinalText('');
    setDetectedLanguage(null);
    setSavedId(null);
    setDurationSeconds(0);
    durationRef.current = 0;
    hasSavedSessionRef.current = false;

    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('error');
      setErrorMessage('Microphone capture is not supported in this browser.');
      return;
    }

    setStatus('requesting_mic');
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
      mediaStreamRef.current = stream;
    } catch (err) {
      setStatus('error');
      const isDenied =
        err instanceof DOMException &&
        (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError');
      setErrorMessage(
        isDenied
          ? 'Microphone permission was denied. Please allow microphone access in your browser settings and try again.'
          : 'Could not access your microphone. Ensure a microphone is connected.'
      );
      return;
    }

    setStatus('connecting');
    const ws = new WebSocket(getTranscribeWebSocketUrl());
    ws.binaryType = 'arraybuffer';
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(JSON.stringify({ type: 'config', language: languageRef.current }));

      try {
        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const audioCtx = new AudioContextClass({ sampleRate: TARGET_SAMPLE_RATE });
        audioCtxRef.current = audioCtx;

        const source = audioCtx.createMediaStreamSource(stream);
        const processor = audioCtx.createScriptProcessor(4096, 1, 1);
        processorRef.current = processor;

        processor.onaudioprocess = (event) => {
          if (statusRef.current !== 'recording') return;
          if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;

          const inputData = event.inputBuffer.getChannelData(0);
          const downsampled = downsampleTo16k(inputData, audioCtx.sampleRate);
          const pcmBuffer = floatTo16BitPCM(downsampled);
          wsRef.current.send(pcmBuffer);
        };

        source.connect(processor);
        processor.connect(audioCtx.destination);

        setStatus('recording');
        timerRef.current = window.setInterval(() => {
          if (statusRef.current === 'recording') {
            durationRef.current += 1;
            setDurationSeconds(durationRef.current);
          }
        }, 1000);
      } catch (err) {
        cleanupAll();
        setStatus('error');
        setErrorMessage(
          err instanceof Error ? err.message : 'Failed to initialize audio processor.'
        );
      }
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data as string) as {
          type: string;
          text?: string;
          language?: string;
          duration?: number;
          message?: string;
        };

        if (data.type === 'partial') {
          if (typeof data.text === 'string' && data.text.trim()) {
            setPartialText(data.text);
          }
          if (data.language) setDetectedLanguage(data.language);
        } else if (data.type === 'final') {
          const text = data.text ?? '';
          setFinalText(text);
          if (data.language) setDetectedLanguage(data.language);
          setStatus('idle');
          cleanupAll();

          if (text.trim()) {
            void saveCompletedTranscription(
              text,
              data.language || languageRef.current,
              data.duration ?? durationRef.current
            );
          } else {
            onToast('info', 'No speech was detected in the recording.');
          }
        } else if (data.type === 'error') {
          setErrorMessage(data.message || 'Speech recognition error.');
          if (statusRef.current === 'finalizing') {
            setStatus('error');
            cleanupAll();
          }
        }
      } catch {
        // ignore malformed frames
      }
    };

    ws.onerror = () => {
      if (statusRef.current === 'recording' || statusRef.current === 'connecting' || statusRef.current === 'finalizing') {
        setWsDisconnected(true);
        setStatus('error');
        setErrorMessage('WebSocket connection error. Make sure the backend server is running.');
        cleanupAudio();
      }
    };

    ws.onclose = () => {
      if (statusRef.current === 'recording' || statusRef.current === 'paused' || statusRef.current === 'finalizing') {
        setWsDisconnected(true);
        setStatus('idle');
        cleanupAudio();
      }
    };
  };

  const handlePause = () => {
    if (status === 'recording') {
      setStatus('paused');
    }
  };

  const handleResume = () => {
    if (status === 'paused') {
      setStatus('recording');
    }
  };

  const handleStop = () => {
    cleanupAudio();
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      setStatus('finalizing');
      wsRef.current.send(JSON.stringify({ type: 'stop' }));
    } else {
      setStatus('idle');
      setWsDisconnected(true);
    }
  };

  const handleClear = () => {
    setPartialText('');
    setFinalText('');
    setDetectedLanguage(null);
    setSavedId(null);
    setDurationSeconds(0);
    setErrorMessage(null);
    setWsDisconnected(false);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Live Speech-to-Text
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Speak in English, Hindi, or Hinglish. Completed recordings are saved automatically.
          </p>
        </div>

        <button
          type="button"
          onClick={onViewHistory}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          View Saved History
        </button>
      </div>

      {/* Optional Title Input */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs p-4 sm:p-5">
        <label htmlFor="session-title" className="block text-xs font-semibold text-slate-700 mb-1.5">
          Session Title (optional)
        </label>
        <input
          id="session-title"
          type="text"
          value={customTitle}
          disabled={status === 'recording' || status === 'paused' || status === 'finalizing'}
          onChange={(e) => setCustomTitle(e.target.value)}
          placeholder="Leave blank for an auto-generated timestamp title..."
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none disabled:opacity-60"
        />
      </div>

      <RecordingControls
        status={status}
        durationSeconds={durationSeconds}
        language={language}
        onLanguageChange={setLanguage}
        onStart={handleStart}
        onStop={handleStop}
        onPause={handlePause}
        onResume={handleResume}
        errorMessage={errorMessage}
        wsDisconnected={wsDisconnected}
      />

      <LiveTranscriptionDisplay
        partialText={partialText}
        finalText={finalText}
        detectedLanguage={detectedLanguage}
        status={status}
        savedId={savedId}
        onClear={handleClear}
      />
    </div>
  );
}
