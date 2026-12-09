import { ArrowRight, AudioWaveform, Database, Globe, History, Mic, ShieldCheck } from 'lucide-react';

interface LandingPageProps {
  onStartTranscribing: () => void;
  onViewHistory: () => void;
}

const FEATURES = [
  {
    icon: Mic,
    title: 'Real-Time Audio Streaming',
    description:
      'Streams 16kHz microphone audio over WebSockets with live incremental updates and a high-accuracy final pass.',
  },
  {
    icon: Globe,
    title: 'Hindi, English & Hinglish',
    description:
      'Built for natural Hindi-English code-switching as well as pure English, pure Hindi, and automatic language detection.',
  },
  {
    icon: Database,
    title: 'PostgreSQL Persistence',
    description:
      'Automatically saves completed transcriptions with full search, language filtering, sorting, editing, and deletion.',
  },
  {
    icon: ShieldCheck,
    title: 'Self-Hosted & Private',
    description:
      'Runs open-source faster-whisper locally on your own backend with zero paid external speech APIs.',
  },
];

export function LandingPage({ onStartTranscribing, onViewHistory }: LandingPageProps) {
  return (
    <div className="max-w-5xl mx-auto space-y-10 py-4 sm:py-8">
      {/* Hero Card */}
      <section className="rounded-3xl bg-white border border-slate-200 shadow-xs p-8 sm:p-12">
        <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 border border-indigo-100 px-3.5 py-1 text-xs font-semibold text-indigo-700 mb-6">
          <AudioWaveform className="h-3.5 w-3.5" />
          Self-Hosted Multilingual Speech-to-Text
        </div>

        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 max-w-3xl leading-[1.15]">
          VoiceFlow AI
        </h1>
        <p className="mt-4 text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
          Convert live microphone speech into accurate text in real time. Engineered for
          multilingual conversations—especially{' '}
          <span className="font-semibold text-slate-800">Hindi-English code-switching (Hinglish)</span>
          —with instant PostgreSQL storage and a searchable history dashboard.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3.5">
          <button
            type="button"
            onClick={onStartTranscribing}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors cursor-pointer"
          >
            <Mic className="h-4 w-4" />
            Start Transcribing
            <ArrowRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onViewHistory}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <History className="h-4 w-4 text-slate-500" />
            View History
          </button>
        </div>
      </section>

      {/* Feature Grid */}
      <section aria-label="Key capabilities" className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {FEATURES.map((feature) => {
          const Icon = feature.icon;
          return (
            <div
              key={feature.title}
              className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs hover:border-indigo-200 transition-colors"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 mb-4">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="text-base font-semibold text-slate-900">{feature.title}</h2>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                {feature.description}
              </p>
            </div>
          );
        })}
      </section>
    </div>
  );
}
