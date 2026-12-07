import React, { useEffect, useState } from 'react';
import { ArrowRight, RefreshCw } from 'lucide-react';
import type { OpeningQuote } from '../lib/quotes';

interface QuoteSplashPageProps {
  appTitle: string;
  subtitleStat: string;
  quote: OpeningQuote;
  onNextQuote: () => void;
  onContinue: () => void;
}

const AUTO_ADVANCE_MS = 5500;

export const QuoteSplashPage: React.FC<QuoteSplashPageProps> = ({
  appTitle,
  subtitleStat,
  quote,
  onNextQuote,
  onContinue,
}) => {
  const [autoPaused, setAutoPaused] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onContinue();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setAutoPaused(true);
        onNextQuote();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onContinue, onNextQuote]);

  useEffect(() => {
    if (autoPaused) return;
    const start = Date.now();
    const timer = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, (elapsed / AUTO_ADVANCE_MS) * 100);
      setProgress(pct);
      if (elapsed >= AUTO_ADVANCE_MS) {
        window.clearInterval(timer);
        onContinue();
      }
    }, 50);

    return () => window.clearInterval(timer);
  }, [autoPaused, quote.id, onContinue]);

  const attribution = quote.source
    ? `${quote.author} · ${quote.source}`
    : `${quote.author} · ${quote.category}`;

  return (
    <div
      className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-white flex flex-col items-center justify-between px-6 py-12 sm:py-16 transition-colors"
      onMouseEnter={() => setAutoPaused(true)}
    >
      {/* Top Brand Wordmark & Live App Context */}
      <div className="text-center pt-4 sm:pt-6">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          {appTitle}
        </h1>
        <p className="mt-1.5 text-xs sm:text-sm text-slate-500 dark:text-slate-300 font-mono tabular-nums">
          {subtitleStat}
        </p>
      </div>

      {/* Centered Quote Canvas */}
      <main className="my-auto py-12 max-w-2xl w-full text-center flex flex-col items-center">
        <blockquote className="font-display text-xl sm:text-3xl font-semibold tracking-tight leading-snug text-slate-900 dark:text-white text-balance">
          {quote.text}
        </blockquote>
        <p className="mt-6 text-xs sm:text-sm text-slate-500 dark:text-slate-300">
          {attribution}
        </p>
      </main>

      {/* Bottom Controls & Subtle Progress Line */}
      <div className="w-full max-w-xs flex flex-col items-center gap-4 pb-2">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => {
              setAutoPaused(true);
              onNextQuote();
            }}
            className="btn-3d inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 hover:text-slate-900 dark:text-slate-200 dark:hover:text-white bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 dark:hover:border-sky-400 rounded-lg whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Another quote</span>
          </button>

          <button
            type="button"
            onClick={onContinue}
            className="btn-3d-sky inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-semibold bg-sky-600 hover:bg-sky-700 text-white border border-sky-500/40 dark:border-sky-400 rounded-lg whitespace-nowrap"
          >
            <span>Enter Planner</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div
          className="w-28 h-1 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"
          aria-hidden="true"
        >
          <div
            className="h-full bg-slate-500 dark:bg-sky-400 transition-[width] duration-75"
            style={{ width: `${autoPaused ? 100 : progress}%` }}
          />
        </div>
      </div>
    </div>
  );
};
