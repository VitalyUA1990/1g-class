let sharedAudioCtx: AudioContext | null = null;
let unlockAttached = false;

function ensureAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  return sharedAudioCtx;
}

function attachGlobalAudioUnlock() {
  if (unlockAttached || typeof window === 'undefined') return;
  unlockAttached = true;

  const unlock = () => {
    const ctx = ensureAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  };

  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('touchstart', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
}

if (typeof window !== 'undefined') {
  attachGlobalAudioUnlock();
}

function scheduleTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  volume: number,
  type: OscillatorType
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function playTone(
  freq: number,
  startOffset: number,
  duration: number,
  volume = 0.08,
  type: OscillatorType = 'sine'
) {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    ctx
      .resume()
      .then(() => scheduleTone(ctx, freq, startOffset, duration, volume, type))
      .catch(() => {});
    return;
  }

  scheduleTone(ctx, freq, startOffset, duration, volume, type);
}

export function playSoftTap(enabled = true) {
  if (!enabled) return;
  playTone(523.25, 0, 0.07, 0.04, 'triangle');
}

export function playSuccessChime(enabled = true) {
  if (!enabled) return;
  playTone(523.25, 0, 0.14, 0.07, 'sine');
  playTone(659.25, 0.09, 0.16, 0.07, 'sine');
  playTone(783.99, 0.18, 0.24, 0.08, 'triangle');
}

export function playGentleRetryChime(enabled = true) {
  if (!enabled) return;
  playTone(392.0, 0, 0.12, 0.05, 'sine');
  playTone(349.23, 0.11, 0.18, 0.05, 'sine');
}

export function playVictoryFanfare(enabled = true) {
  if (!enabled) return;
  playTone(523.25, 0, 0.12, 0.07, 'triangle');
  playTone(659.25, 0.1, 0.12, 0.07, 'triangle');
  playTone(783.99, 0.2, 0.14, 0.07, 'triangle');
  playTone(1046.5, 0.32, 0.32, 0.09, 'sine');
}

export function playPianoNote(freq: number, enabled = true) {
  if (!enabled) return;
  playTone(freq, 0, 0.36, 0.11, 'triangle');
}
