// Synthesised sound only: no audio files, no network. A short noise burst
// for a hit, a filtered sweep for a special, a low thump for a heavy.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function burst(duration, frequency, type, gainValue, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }

  return {
    hit(heavy) {
      burst(heavy ? 0.16 : 0.09, heavy ? 160 : 220, 'square', 0.16, 60);
    },
    block() {
      burst(0.06, 900, 'triangle', 0.08, 500);
    },
    special() {
      burst(0.28, 300, 'sawtooth', 0.1, 1200);
    },
    ko() {
      burst(0.5, 90, 'sine', 0.22, 40);
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
