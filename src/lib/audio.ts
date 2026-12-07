// Singleton Web Audio API manager & Desktop Notification helper
// Prevents hitting browser AudioContext limits during repeating alarm chimes.

let sharedAudioCtx: AudioContext | null = null;
let alarmLoopId: number | null = null;
const activeAlarmTaskIds = new Set<string>();

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;

  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function playChimeOnce(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const start = now + idx * 0.11;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.28, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  } catch {
    // Ignore audio playback errors when user hasn't interacted yet
  }
}

export function unlockAudioOnUserGesture(): void {
  getAudioContext();
}

export function startAlarmAudio(taskId: string): void {
  activeAlarmTaskIds.add(taskId);
  playChimeOnce();

  if (alarmLoopId === null && typeof window !== 'undefined') {
    alarmLoopId = window.setInterval(() => {
      if (activeAlarmTaskIds.size === 0) {
        stopAllAlarms();
        return;
      }
      playChimeOnce();
    }, 1400);
  }
}

export function stopAlarmAudio(taskId: string): void {
  activeAlarmTaskIds.delete(taskId);
  if (activeAlarmTaskIds.size === 0 && alarmLoopId !== null) {
    window.clearInterval(alarmLoopId);
    alarmLoopId = null;
  }
}

export function stopAllAlarms(): void {
  activeAlarmTaskIds.clear();
  if (alarmLoopId !== null) {
    window.clearInterval(alarmLoopId);
    alarmLoopId = null;
  }
}

export function requestDesktopNotifications(): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission === 'default') {
    void Notification.requestPermission().catch(() => {});
  }
}

export function sendTimerNotification(taskTitle: string): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    try {
      new Notification('Timer Finished — Weekly Planner Pro', {
        body: `Time is up for "${taskTitle}".`,
        tag: `timer-${taskTitle}`,
      });
    } catch {
      // Ignore notification errors in restricted iframes
    }
  }
}

// Subtle Task Completion & Milestone Chimes
export function playCompletionChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const notes = [659.25, 987.77];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const start = now + idx * 0.07;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  } catch {
    // Ignore audio errors
  }
}

export function playMilestoneChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const start = now + idx * 0.09;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.16, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.48);
    });
  } catch {
    // Ignore audio errors
  }
}

// Built-in Ambient Sound Generator (Zero external audio files)
export type AmbientSoundType = 'off' | 'rain' | 'brown' | 'lofi';

let ambientMasterGain: GainNode | null = null;
let ambientStopCallbacks: Array<() => void> = [];

export function stopAmbientSound(): void {
  ambientStopCallbacks.forEach((fn) => {
    try {
      fn();
    } catch {
      // ignore cleanup error
    }
  });
  ambientStopCallbacks = [];
  if (ambientMasterGain) {
    try {
      ambientMasterGain.disconnect();
    } catch {
      // ignore
    }
    ambientMasterGain = null;
  }
}

export function setAmbientVolume(volume: number): void {
  const ctx = getAudioContext();
  if (!ctx || !ambientMasterGain) return;
  const safe = Math.max(0.02, Math.min(0.6, volume));
  ambientMasterGain.gain.setTargetAtTime(safe, ctx.currentTime, 0.08);
}

export function startAmbientSound(mode: AmbientSoundType, volume = 0.22): void {
  stopAmbientSound();
  if (mode === 'off') return;

  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, ctx.currentTime);
    master.gain.linearRampToValueAtTime(Math.max(0.02, Math.min(0.6, volume)), ctx.currentTime + 0.4);
    master.connect(ctx.destination);
    ambientMasterGain = master;

    if (mode === 'rain' || mode === 'brown') {
      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);

      if (mode === 'brown') {
        let lastOut = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          output[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = output[i];
          output[i] *= 3.2;
        }
      } else {
        // Soft rain pink-like spectrum
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99765 * b0 + white * 0.099046;
          b1 = 0.963 * b1 + white * 0.2965164;
          b2 = 0.57 * b2 + white * 1.0526913;
          output[i] = (b0 + b1 + b2 + white * 0.1848) * 0.14;
        }
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      if (mode === 'brown') {
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(340, ctx.currentTime);
      } else {
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1150, ctx.currentTime);
        filter.Q.setValueAtTime(0.6, ctx.currentTime);
      }

      source.connect(filter);
      filter.connect(master);
      source.start();
      ambientStopCallbacks.push(() => {
        source.stop();
        source.disconnect();
        filter.disconnect();
      });
    } else if (mode === 'lofi') {
      // Soft warm Cmaj9 harmonic drone passed through low-pass filter
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(580, ctx.currentTime);
      filter.connect(master);

      const freqs = [130.81, 196.0, 246.94, 293.66];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const oscGain = ctx.createGain();
        osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(f, ctx.currentTime);
        osc.detune.setValueAtTime(idx % 2 === 0 ? -4 : 4, ctx.currentTime);
        oscGain.gain.setValueAtTime(0.08, ctx.currentTime);
        osc.connect(oscGain);
        oscGain.connect(filter);
        osc.start();
        ambientStopCallbacks.push(() => {
          osc.stop();
          osc.disconnect();
          oscGain.disconnect();
        });
      });

      ambientStopCallbacks.push(() => {
        filter.disconnect();
      });
    }
  } catch {
    stopAmbientSound();
  }
}
