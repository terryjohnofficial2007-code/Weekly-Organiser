import React, { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Camera,
  Check,
  Cloud,
  Coffee,
  Copy,
  HardDrive,
  LogOut,
  Moon,
  MoreVertical,
  Pencil,
  Quote,
  Share2,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DEFAULT_SAMURAI_AVATAR } from '../lib/constants';
import { compressAvatarFile } from '../lib/utils';
import { CoffeeModal } from './CoffeeModal';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  title: string;
  onTitleChange: (nextTitle: string) => void;
  avatar: string;
  onAvatarChange: (dataUrl: string) => void;
  onAvatarError?: (message: string) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  user: User | null;
  cloudError: string | null;
  onGoogleLogin: () => void;
  onLogout: () => void;
  onShowQuotePage: () => void;
  onShareSuccess?: (message: string) => void;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  onTitleChange,
  avatar,
  onAvatarChange,
  onAvatarError,
  isDark,
  onToggleTheme,
  user,
  cloudError,
  onGoogleLogin,
  onLogout,
  onShowQuotePage,
  onShareSuccess,
  soundEnabled = true,
  onToggleSound,
}) => {
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const shareRef = useRef<HTMLDivElement>(null);
  const shareInputRef = useRef<HTMLInputElement>(null);

  const [draftTitle, setDraftTitle] = useState(title);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [coffeeOpen, setCoffeeOpen] = useState(false);
  const [shareLink, setShareLink] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setDraftTitle(title);
  }, [title]);

  useEffect(() => {
    if (!menuOpen && !shareOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (menuOpen && menuRef.current && !menuRef.current.contains(target)) {
        setMenuOpen(false);
      }
      if (shareOpen && shareRef.current && !shareRef.current.contains(target)) {
        setShareOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setShareOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen, shareOpen]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressedDataUrl = await compressAvatarFile(file, 256);
      onAvatarChange(compressedDataUrl);
    } catch {
      onAvatarError?.('Could not read that image. Please try another photo.');
    }
  };

  const commitTitle = () => {
    setIsEditingTitle(false);
    const cleaned = draftTitle.trim() || 'Weekly Planner Pro';
    setDraftTitle(cleaned);
    if (cleaned !== title) {
      onTitleChange(cleaned);
    }
  };

  const copyShareUrl = async (url: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else if (shareInputRef.current) {
        shareInputRef.current.select();
        document.execCommand('copy');
      }
      setCopied(true);
      onShareSuccess?.('Invite link copied—share it with friends to plan and focus together.');
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleOpenShare = async () => {
    setMenuOpen(false);
    const nextOpen = !shareOpen;
    if (!nextOpen) {
      setShareOpen(false);
      return;
    }
    const generated = `${window.location.origin}/?invite=focus`;
    setShareLink(generated);
    setShareOpen(true);
    await copyShareUrl(generated);
  };

  const handleNativeShare = async () => {
    if (!shareLink || typeof navigator === 'undefined' || !navigator.share) return;
    try {
      await navigator.share({
        title: `${title} — Join & Focus`,
        text: 'Plan your week and run focus sessions with me here:',
        url: shareLink,
      });
    } catch {
      // User cancelled share sheet or unsupported in embedded iframe
    }
  };

  const supportsNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <header className="flex flex-col gap-3 pb-4 mb-4 border-b border-slate-200 dark:border-slate-800 md:flex-row md:items-center md:justify-between">
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleAvatarUpload}
        aria-label="Upload custom profile picture"
      />

      {/* Brand / Avatar / Editable Title */}
      <div className="flex items-center gap-3.5 min-w-0">
        <button
          type="button"
          onClick={() => avatarInputRef.current?.click()}
          className="relative group shrink-0 w-12 h-12 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          title="Click to upload custom profile picture"
          aria-label="Upload custom profile picture"
        >
          <span className="block w-full h-full rounded-full overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-900">
            <img
              src={avatar || DEFAULT_SAMURAI_AVATAR}
              alt="Planner profile avatar"
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.src = DEFAULT_SAMURAI_AVATAR;
              }}
              className="w-full h-full object-cover transition duration-150 group-hover:brightness-80"
            />
          </span>
          <span
            aria-hidden="true"
            className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-sky-600 dark:bg-sky-500 text-white border-2 border-slate-50 dark:border-slate-950 flex items-center justify-center shadow-xs group-hover:scale-110 transition-transform"
          >
            <Camera className="w-2.5 h-2.5" />
          </span>
        </button>

        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-0.5">
            Hello, how would you like to use your time today?
          </p>
          <div className="flex items-center gap-2">
            {isEditingTitle ? (
              <input
                type="text"
                value={draftTitle}
                autoFocus
                maxLength={48}
                onChange={(e) => setDraftTitle(e.target.value)}
                onBlur={commitTitle}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitTitle();
                  if (e.key === 'Escape') {
                    setDraftTitle(title);
                    setIsEditingTitle(false);
                  }
                }}
                className="font-display text-xl sm:text-2xl font-bold tracking-tight bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-sky-500 dark:border-sky-400 rounded-lg px-2 py-0.5 -ml-2 focus:outline-none w-full max-w-sm"
              />
            ) : (
              <button
                type="button"
                onClick={() => setIsEditingTitle(true)}
                className="group inline-flex items-center gap-2 text-left rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 max-w-full"
                title="Click to rename planner"
                aria-label={`Rename ${title}`}
              >
                <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white truncate">
                  {title}
                </h1>
                <Pencil className="w-3.5 h-3.5 text-slate-400 dark:text-slate-400 group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors shrink-0" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-300 mt-0.5">
            {user ? (
              <>
                <Cloud className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>{cloudError ? cloudError : 'Cloud sync active'}</span>
              </>
            ) : (
              <>
                <HardDrive className="w-3 h-3 text-slate-400 dark:text-slate-300 shrink-0" />
                <span>Saved locally on this device</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Right Action Controls: Compact & User-Friendly */}
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <PWAInstallButton />

        <button
          type="button"
          onClick={() => {
            setMenuOpen(false);
            setShareOpen(false);
            setCoffeeOpen(true);
          }}
          className="btn-3d-coffee inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-amber-900 dark:text-amber-100 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/70 border border-amber-300 dark:border-amber-500/60 rounded-lg whitespace-nowrap shrink-0"
          title="Support this project"
        >
          <Coffee className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300 shrink-0" />
          <span>Buy me a coffee</span>
        </button>

        {/* Compact Share Invite Link Button + Popover */}
        <div ref={shareRef} className="relative">
          <button
            type="button"
            onClick={() => {
              void handleOpenShare();
            }}
            aria-expanded={shareOpen}
            aria-haspopup="dialog"
            className="btn-3d inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-white bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 dark:hover:border-sky-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            title="Generate an invite link to share with friends"
          >
            <Share2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            <span>Share</span>
          </button>

          {shareOpen && (
            <div
              role="dialog"
              aria-label="Share invite link"
              className="absolute right-0 mt-2 w-72 sm:w-80 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-sky-400/60 shadow-lg p-3.5 z-40"
            >
              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                Invite friends to plan & focus
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-300 mt-0.5">
                Share this link so friends can join the site and start their own focus sessions.
              </p>

              <div className="mt-2.5 flex items-center gap-1.5">
                <input
                  ref={shareInputRef}
                  type="text"
                  readOnly
                  value={shareLink}
                  onFocus={(e) => e.currentTarget.select()}
                  aria-label="Generated invite link"
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                <button
                  type="button"
                  onClick={() => {
                    void copyShareUrl(shareLink);
                  }}
                  className="btn-3d-sky-sm inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white rounded-lg whitespace-nowrap shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              {supportsNativeShare && (
                <button
                  type="button"
                  onClick={() => {
                    void handleNativeShare();
                  }}
                  className="btn-3d-sm mt-2 w-full py-1.5 text-xs font-medium text-slate-700 dark:text-white bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
                >
                  Send via device share menu
                </button>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          className="btn-3d p-2 text-slate-600 dark:text-white bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 dark:hover:border-sky-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Compact More Options Menu (User-friendly items only) */}
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setShareOpen(false);
              setMenuOpen((prev) => !prev);
            }}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label="More planner options"
            title="More options"
            className="btn-3d p-2 text-slate-600 dark:text-white bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 dark:hover:border-sky-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              aria-label="Planner options"
              className="absolute right-0 mt-2 w-52 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-sky-400/60 shadow-lg py-1.5 z-40"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onShowQuotePage();
                }}
                className="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5"
              >
                <Quote className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                <span>View Daily Quote</span>
              </button>

              {onToggleSound && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onToggleSound();
                    setMenuOpen(false);
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between gap-2"
                >
                  <span className="flex items-center gap-2.5">
                    {soundEnabled ? (
                      <Volume2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                    )}
                    <span>Completion Chimes</span>
                  </span>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {soundEnabled ? 'On' : 'Muted'}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>

        {user ? (
          <div className="flex items-center gap-2 bg-white dark:bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 shrink-0">
            <img
              src={user.photoURL || avatar || DEFAULT_SAMURAI_AVATAR}
              alt={user.displayName || 'Google user'}
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.src = DEFAULT_SAMURAI_AVATAR;
              }}
              className="w-6 h-6 rounded-md object-cover bg-slate-200 dark:bg-slate-800"
            />
            <span className="hidden sm:inline text-xs font-semibold text-slate-800 dark:text-white truncate max-w-[110px]">
              {user.displayName || 'Account'}
            </span>
            <button
              type="button"
              onClick={onLogout}
              className="p-1 text-slate-400 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 transition-colors rounded-md"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onGoogleLogin}
            className="btn-3d inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-white bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 dark:hover:border-sky-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>Sign in</span>
          </button>
        )}
      </div>

      <CoffeeModal isOpen={coffeeOpen} onClose={() => setCoffeeOpen(false)} />
    </header>
  );
};
