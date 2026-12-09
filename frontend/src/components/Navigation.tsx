import { useState } from 'react';
import { AudioWaveform, History, Home, Menu, Mic, X } from 'lucide-react';

export type PageView = 'landing' | 'transcribe' | 'history';

interface NavigationProps {
  currentPage: PageView;
  onNavigate: (page: PageView) => void;
}

const NAV_ITEMS: { id: PageView; label: string; icon: typeof Home }[] = [
  { id: 'landing', label: 'Overview', icon: Home },
  { id: 'transcribe', label: 'Live Transcribe', icon: Mic },
  { id: 'history', label: 'History', icon: History },
];

export function Navigation({ currentPage, onNavigate }: NavigationProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (page: PageView) => {
    onNavigate(page);
    setMobileOpen(false);
  };

  return (
    <>
      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between bg-white border-b border-slate-200 px-4 py-3">
        <button
          type="button"
          onClick={() => handleNav('landing')}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
            <AudioWaveform className="h-4 w-4" />
          </div>
          <span className="text-base font-semibold tracking-tight text-slate-900">
            VoiceFlow AI
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-slate-900/20 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <nav
            aria-label="Mobile Navigation"
            className="relative z-50 w-64 max-w-[80vw] bg-white border-r border-slate-200 p-4 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-2.5 px-2 py-2 mb-6">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                  <AudioWaveform className="h-4 w-4" />
                </div>
                <span className="text-base font-semibold text-slate-900">VoiceFlow AI</span>
              </div>
              <ul className="space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = currentPage === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleNav(item.id)}
                        className={`w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                          active
                            ? 'bg-indigo-50 text-indigo-700'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        <Icon className={`h-4 w-4 ${active ? 'text-indigo-600' : 'text-slate-400'}`} />
                        {item.label}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div className="border-t border-slate-100 pt-4 px-2 text-xs text-slate-500">
              Self-hosted Whisper • Hinglish Ready
            </div>
          </nav>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200">
        <div className="flex flex-col flex-1 px-4 py-5 justify-between">
          <div>
            <button
              type="button"
              onClick={() => handleNav('landing')}
              className="flex items-center gap-2.5 px-2 mb-7 text-left group"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs group-hover:bg-indigo-700 transition-colors">
                <AudioWaveform className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-semibold tracking-tight text-slate-900">
                  VoiceFlow AI
                </div>
                <div className="text-[11px] font-medium text-slate-500">
                  Multilingual Speech Studio
                </div>
              </div>
            </button>

            <nav aria-label="Main Navigation">
              <ul className="space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = currentPage === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleNav(item.id)}
                        aria-current={active ? 'page' : undefined}
                        className={`w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                          active
                            ? 'bg-indigo-50 text-indigo-700'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 ${active ? 'text-indigo-600' : 'text-slate-400'}`}
                        />
                        {item.label}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5">
            <div className="text-xs font-semibold text-slate-800 mb-1">
              Open-Source Engine
            </div>
            <p className="text-[11px] leading-relaxed text-slate-500">
              Powered by self-hosted <span className="font-medium text-slate-700">faster-whisper</span> with English, Hindi &amp; Hinglish support.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
