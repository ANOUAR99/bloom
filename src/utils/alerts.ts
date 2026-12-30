let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;
  if (!audioCtx) {
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {
      // Ignore autoplay restrictions
    });
  }
  return audioCtx;
}

/**
 * Plays a gentle pastel harmonic chime using the Web Audio API (no external audio files).
 */
export function playGentleChime(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Soft major-9 arpeggio: C5 -> E5 -> G5 -> D6
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);

      const start = now + idx * 0.14;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.09, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.9);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.95);
    });
  } catch {
    // Gracefully ignore audio errors on restricted browsers
  }
}

export function triggerGentleVibration(): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([120, 70, 120]);
    }
  } catch {
    // Ignore vibration errors
  }
}

export type NotificationSupportStatus =
  | 'unsupported'
  | 'default'
  | 'granted'
  | 'denied';

export function getNotificationStatus(): NotificationSupportStatus {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationSupportStatus> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    const permission = await Notification.requestPermission();
    return permission;
  } catch {
    return getNotificationStatus();
  }
}

export function sendCompletionNotification(title: string, body: string): void {
  try {
    if (getNotificationStatus() !== 'granted') return;
    new Notification(title, {
      body,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      tag: 'bloom-session-complete',
    });
  } catch {
    // Android Chrome sometimes requires ServiceWorkerRegistration.showNotification
    try {
      if ('serviceWorker' in navigator) {
        void navigator.serviceWorker.ready.then((reg) => {
          void reg.showNotification(title, {
            body,
            icon: '/icons/icon-192.png',
            badge: '/icons/icon-192.png',
            tag: 'bloom-session-complete',
          });
        });
      }
    } catch {
      // Ignore notification delivery errors
    }
  }
}
