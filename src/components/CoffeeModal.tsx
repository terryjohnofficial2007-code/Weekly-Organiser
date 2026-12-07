import React, { useEffect, useState } from 'react';
import { Check, Coffee, Copy, Globe, Smartphone, X } from 'lucide-react';

interface CoffeeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const MPESA_LOCAL = '0729229867';
const MPESA_INTL = '+254729229867';
const MPESA_INTL_DISPLAY = '+254 729 229 867';

export const CoffeeModal: React.FC<CoffeeModalProps> = ({ isOpen, onClose }) => {
  const [copiedKey, setCopiedKey] = useState<'local' | 'intl' | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const copyValue = async (value: string, key: 'local' | 'intl') => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      }
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2200);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="coffee-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-sky-400/60 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-amber-50/60 dark:bg-amber-950/25">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/60 border border-amber-200 dark:border-amber-500/50 flex items-center justify-center text-amber-800 dark:text-amber-300 shrink-0">
              <Coffee className="w-4 h-4" />
            </span>
            <h2
              id="coffee-modal-title"
              className="font-display text-base font-bold text-slate-900 dark:text-white"
            >
              ☕ Enjoying this little project?
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close support dialog"
            className="p-1 text-slate-400 hover:text-slate-700 dark:text-slate-300 dark:hover:text-white rounded-md transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <div className="space-y-2.5 text-xs sm:text-[13px] leading-relaxed text-slate-600 dark:text-slate-200">
            <p>
              This project is built with curiosity, dedication, and a genuine love for creating
              useful things. If you&apos;ve found it helpful for organizing your week or staying
              focused, consider buying me a coffee to support its continued development.
            </p>
            <p>
              Your generosity—no matter how small—is sincerely appreciated. There&apos;s absolutely
              no obligation: enjoying the project is already wonderful support.
            </p>
            <p className="font-medium text-slate-900 dark:text-white">
              Thank you for being part of the journey!
            </p>
          </div>

          {/* M-Pesa Payment Cards: Kenya & Abroad */}
          <div className="space-y-2.5 pt-1">
            {/* Kenyan Users */}
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-500/45 bg-emerald-50/60 dark:bg-emerald-950/30 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-900 dark:text-emerald-300">
                  <Smartphone className="w-3.5 h-3.5 shrink-0" />
                  <span>In Kenya · M-Pesa Send Money</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void copyValue(MPESA_LOCAL, 'local');
                  }}
                  className="btn-3d-emerald-sm inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-emerald-600 hover:bg-emerald-700 text-white shrink-0"
                >
                  {copiedKey === 'local' ? (
                    <>
                      <Check className="w-3 h-3" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <div className="mt-1.5 font-mono tabular-nums text-base font-bold text-slate-900 dark:text-white tracking-wide">
                {MPESA_LOCAL}
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1">
                Go to M-Pesa → Send Money → enter <span className="font-mono">{MPESA_LOCAL}</span>{' '}
                and any amount.
              </p>
            </div>

            {/* Abroad / International Users */}
            <div className="rounded-xl border border-slate-200 dark:border-sky-400/50 bg-slate-50/80 dark:bg-slate-800/55 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                  <Globe className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                  <span>Outside Kenya · Global to M-Pesa</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void copyValue(MPESA_INTL, 'intl');
                  }}
                  className="btn-3d-sky-sm inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-sky-600 hover:bg-sky-700 text-white shrink-0"
                >
                  {copiedKey === 'intl' ? (
                    <>
                      <Check className="w-3 h-3" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <div className="mt-1.5 font-mono tabular-nums text-sm font-bold text-slate-900 dark:text-white tracking-wide">
                {MPESA_INTL_DISPLAY}
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1">
                Send directly to M-Pesa Kenya via Sendwave, Remitly, WorldRemit, Wise, or PayPal
                Xoom using <span className="font-mono">{MPESA_INTL}</span>.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="btn-3d px-4 py-1.5 text-xs font-medium text-slate-700 dark:text-white bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
