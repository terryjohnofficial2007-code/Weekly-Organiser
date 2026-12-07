import React, { useEffect } from 'react';
import { BookOpen, ExternalLink, Library, X } from 'lucide-react';

interface ExternalLibrariesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const LIBRARIES = [
  {
    name: 'OceanofPDF',
    url: 'https://oceanofpdf.com/',
    description: 'Browse and read downloadable books and study resources online.',
  },
  {
    name: "Anna's Archive",
    url: 'https://annas-archive.gl/',
    description: 'Search across open online book collections, papers, and archives.',
  },
];

export const ExternalLibrariesModal: React.FC<ExternalLibrariesModalProps> = ({
  isOpen,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="external-libraries-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-sky-400/60 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-sky-50/60 dark:bg-slate-800/60">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-900/60 border border-sky-200 dark:border-sky-500/50 flex items-center justify-center text-sky-700 dark:text-sky-300 shrink-0">
              <Library className="w-4 h-4" />
            </span>
            <h2
              id="external-libraries-title"
              className="font-display text-base font-bold text-slate-900 dark:text-white"
            >
              External Libraries
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close external libraries dialog"
            className="p-1 text-slate-400 hover:text-slate-700 dark:text-slate-300 dark:hover:text-white rounded-md transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <p className="text-xs sm:text-[13px] leading-relaxed text-slate-600 dark:text-slate-200">
            To assist those who may require to read online books, consider clicking the links below.
            These are external online libraries:
          </p>

          <div className="space-y-3">
            {LIBRARIES.map((lib) => (
              <div
                key={lib.url}
                className="rounded-xl border border-slate-200 dark:border-sky-400/50 bg-slate-50/80 dark:bg-slate-800/55 p-3.5"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <BookOpen className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                    <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {lib.name}
                    </span>
                  </div>

                  <a
                    href={lib.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-3d-sky-sm inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white whitespace-nowrap shrink-0"
                  >
                    <span>Visit</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <a
                  href={lib.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 inline-block font-mono text-xs text-sky-700 dark:text-sky-300 hover:underline break-all"
                >
                  {lib.url}
                </a>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1">
                  {lib.description}
                </p>
              </div>
            ))}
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
