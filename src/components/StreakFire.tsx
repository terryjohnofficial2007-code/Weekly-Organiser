import React from 'react';

export interface FlameStageInfo {
  stage: number;
  stageName: string;
  isKindled: boolean;
  daysToKindle: number;
  nextTierDays: number;
  progressLabel: string;
  containerTone: string;
}

export function getFlameStageInfo(streakDays: number): FlameStageInfo {
  if (streakDays <= 0) {
    return {
      stage: 0,
      stageName: 'Unlit',
      isKindled: false,
      daysToKindle: 7,
      nextTierDays: 7,
      progressLabel: 'Log in today to light your first spark',
      containerTone:
        'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700',
    };
  }
  if (streakDays === 1) {
    return {
      stage: 1,
      stageName: 'First Spark',
      isKindled: false,
      daysToKindle: 6,
      nextTierDays: 7,
      progressLabel: 'Day 1/7 · Log in daily to kindle the fire',
      containerTone:
        'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-500/50',
    };
  }
  if (streakDays <= 3) {
    return {
      stage: 2,
      stageName: 'Warm Ember',
      isKindled: false,
      daysToKindle: 7 - streakDays,
      nextTierDays: 7,
      progressLabel: `Day ${streakDays}/7 · ${7 - streakDays} more ${
        7 - streakDays === 1 ? 'day' : 'days'
      } to kindle`,
      containerTone:
        'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-400/60',
    };
  }
  if (streakDays <= 6) {
    return {
      stage: 3,
      stageName: 'Rising Flame',
      isKindled: false,
      daysToKindle: 7 - streakDays,
      nextTierDays: 7,
      progressLabel: `Day ${streakDays}/7 · Almost kindled (${7 - streakDays}d left)`,
      containerTone:
        'bg-orange-50 dark:bg-orange-950/60 border-orange-300 dark:border-orange-400/70',
    };
  }
  if (streakDays < 14) {
    const weekNum = Math.floor(streakDays / 7);
    return {
      stage: 4,
      stageName: 'Kindled Fire',
      isKindled: true,
      daysToKindle: 0,
      nextTierDays: 14,
      progressLabel: `Kindled (Week ${weekNum}) · ${14 - streakDays}d to Blazing`,
      containerTone:
        'bg-orange-50 dark:bg-orange-950/70 border-orange-400 dark:border-orange-400',
    };
  }
  if (streakDays < 30) {
    const weekNum = Math.floor(streakDays / 7);
    return {
      stage: 5,
      stageName: 'Blazing Fire',
      isKindled: true,
      daysToKindle: 0,
      nextTierDays: 30,
      progressLabel: `Blazing (Week ${weekNum}) · ${30 - streakDays}d to Radiant`,
      containerTone:
        'bg-red-50 dark:bg-red-950/65 border-red-400 dark:border-orange-400',
    };
  }
  const weekNum = Math.floor(streakDays / 7);
  return {
    stage: 6,
    stageName: 'Radiant Blaze',
    isKindled: true,
    daysToKindle: 0,
    nextTierDays: Math.ceil((streakDays + 1) / 30) * 30,
    progressLabel: `Radiant Blaze · Week ${weekNum} (${streakDays}d)`,
    containerTone:
      'bg-sky-50 dark:bg-sky-950/60 border-sky-400 dark:border-sky-400',
  };
}

interface StreakFireProps {
  streakDays: number;
}

export const StreakFire: React.FC<StreakFireProps> = ({ streakDays }) => {
  const info = getFlameStageInfo(streakDays);

  // Subtle growth multiplier for days 1–6 before reaching full kindling at day 7
  const preKindleScale =
    streakDays <= 0
      ? 1
      : streakDays < 7
      ? 0.62 + (streakDays - 1) * 0.06
      : 1;

  return (
    <div
      className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${info.containerTone}`}
      title={`${info.stageName} — ${info.progressLabel}`}
      aria-hidden="true"
    >
      {info.stage === 0 ? (
        <svg viewBox="0 0 32 32" className="w-6 h-6 text-slate-400 dark:text-slate-500">
          <path
            d="M16 5c1.5 3.8 5.2 6.3 5.2 11.2a5.2 5.2 0 1 1-10.4 0c0-2.6 1.2-4.8 2.4-6.4.4 1.4 1.3 2.1 2.2 2.1.2-2.7.1-4.8.6-6.9Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : info.stage <= 3 ? (
        /* Days 1–6: Progressive Spark -> Ember -> Rising Flame */
        <svg
          viewBox="0 0 32 32"
          className="w-7 h-7 transition-transform duration-300"
          style={{ transform: `scale(${preKindleScale})`, transformOrigin: 'center 85%' }}
        >
          {/* Outer Flame */}
          <path
            d={
              info.stage === 1
                ? 'M16 11c1.8 2.8 3.6 4.9 3.6 8.2a3.6 3.6 0 1 1-7.2 0c0-2.8 1.8-5.1 3.6-8.2Z'
                : info.stage === 2
                ? 'M16 7.5c2.5 3.6 5.4 6.5 5.4 11.2a5.4 5.4 0 1 1-10.8 0c0-4.2 2.7-7.4 5.4-11.2Z'
                : 'M16.4 4.5c1.2 4.1 6.2 6.9 6.2 12.6a6.6 6.6 0 1 1-13.2 0c0-3.2 1.4-6.1 3.1-8.2.3 1.7 1.3 2.6 2.3 2.6.2-2.6.5-4.9 1.6-7Z'
            }
            fill={info.stage === 1 ? '#f59e0b' : info.stage === 2 ? '#f97316' : '#ea580c'}
          />
          {/* Inner Core */}
          <path
            d={
              info.stage === 1
                ? 'M16 15.5c.9 1.3 1.6 2.3 1.6 3.8a1.6 1.6 0 1 1-3.2 0c0-1.4.7-2.5 1.6-3.8Z'
                : 'M16 13.5c1.4 2 2.8 3.6 2.8 6a2.8 2.8 0 1 1-5.6 0c0-2.3 1.3-4 2.8-6Z'
            }
            fill="#fde047"
          />
        </svg>
      ) : (
        /* Days 7+: Kindled Fire, Blazing Fire, and Radiant Blue-Core Blaze */
        <svg
          viewBox="0 0 36 36"
          className="w-8 h-8 flame-kindled"
        >
          {/* Side licks for stage 5 & 6 */}
          {info.stage >= 5 && (
            <>
              <path
                d="M9.5 23.5c-2.2-3.1-1.3-6.6.8-8.8-.2 2.4.9 3.7 2.2 4.5-.8 1.5-1.5 2.9-3 4.3Z"
                fill={info.stage === 6 ? '#f97316' : '#ef4444'}
              />
              <path
                d="M26.5 23.5c2.2-3.1 1.3-6.6-.8-8.8.2 2.4-.9 3.7-2.2 4.5.8 1.5 1.5 2.9 3 4.3Z"
                fill={info.stage === 6 ? '#f97316' : '#ef4444'}
              />
            </>
          )}

          {/* Outer Mantle */}
          <path
            d="M18.5 3.5c1.5 5.2 8.2 8.7 8.2 15.9a8.7 8.7 0 1 1-17.4 0c0-4.2 1.9-7.9 4.2-10.6.4 2.1 1.6 3.3 2.9 3.3.3-3.4.7-6.1 2.1-8.6Z"
            fill={info.stage === 6 ? '#f97316' : info.stage === 5 ? '#dc2626' : '#ea580c'}
          />

          {/* Mid Flame */}
          <path
            d="M18.2 10.5c1.2 3.3 5.1 5.6 5.1 10.4a5.3 5.3 0 1 1-10.6 0c0-2.9 1.2-5.4 2.7-7.1.3 1.4 1.1 2.1 1.9 2.1.2-2 .4-3.7.9-5.4Z"
            fill={info.stage === 6 ? '#facc15' : '#f59e0b'}
          />

          {/* Hot Inner Core (Gold -> Electric Blue-White at Stage 6) */}
          <path
            d="M18 17.2c1.2 1.8 2.6 3.4 2.6 5.6a2.6 2.6 0 1 1-5.2 0c0-2.2 1.4-3.8 2.6-5.6Z"
            fill={info.stage === 6 ? '#38bdf8' : '#fef08a'}
          />
          {info.stage === 6 && (
            <circle cx="18" cy="23.5" r="1.4" fill="#ffffff" />
          )}

          {/* Rising Ember Sparks */}
          <circle cx="10.5" cy="8.5" r="1.1" fill={info.stage === 6 ? '#38bdf8' : '#fbbf24'} />
          <circle cx="25.5" cy="7" r="1.2" fill={info.stage === 6 ? '#7dd3fc' : '#fb923c'} />
          {info.stage >= 5 && (
            <circle cx="18" cy="2" r="1" fill={info.stage === 6 ? '#ffffff' : '#fde047'} />
          )}
        </svg>
      )}
    </div>
  );
};
