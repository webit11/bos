// Audio synthesizer and player helper using Web Audio API and HTML5 Audio

export type SoundType = 'bell' | 'chime' | 'ding' | 'digital';
export type RepeatCountType = '1x' | '2x' | '3x' | 'until_opened';

interface PlaySoundOptions {
  type: SoundType;
  customAudio?: string;
  enableRepetition?: boolean;
  repeatCount?: RepeatCountType;
}

// Keep track of active intervals for looping/repetition
let activeIntervals: number[] = [];

/**
 * Stop all active repeating notification sounds
 */
export const stopAllSounds = () => {
  activeIntervals.forEach(intervalId => {
    window.clearInterval(intervalId);
  });
  activeIntervals = [];
};

/**
 * Plays a single instance of the sound synthetically or from custom base64 string
 */
export const playSingleSound = (type: SoundType, customAudio?: string) => {
  // Trigger device vibration if supported
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    try {
      navigator.vibrate([300, 150, 300]);
    } catch (e) {
      console.warn("Vibration failed:", e);
    }
  }

  if (customAudio && customAudio.trim() !== '') {
    try {
      const audio = new Audio(customAudio);
      audio.volume = 0.5;
      audio.play().catch(err => {
        console.warn("Failed to play custom audio, falling back to synthetic", err);
        playSyntheticFallback(type);
      });
      return;
    } catch (err) {
      console.warn("Custom audio error, falling back to synthetic", err);
    }
  }

  playSyntheticFallback(type);
};

const playSyntheticFallback = (type: SoundType) => {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const now = ctx.currentTime;

    if (type === 'digital') {
      // High-pitch dual tech beep
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(880, now); // A5
      gain1.gain.setValueAtTime(0.08, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.12);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1046.50, now + 0.15); // C6
      gain2.gain.setValueAtTime(0.08, now + 0.15);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.15);
      osc2.stop(now + 0.3);
    } else if (type === 'ding') {
      // Simple sharp ding
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(987.77, now); // B5
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    } else if (type === 'chime') {
      // Arpeggio of three ascending chime notes
      const frequencies = [523.25, 659.25, 783.99]; // C5, E5, G5
      frequencies.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.15);
        gain.gain.setValueAtTime(0.12, now + idx * 0.15);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.15 + 0.6);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.15);
        osc.stop(now + idx * 0.15 + 0.6);
      });
    } else {
      // 'bell' - Traditional resonance bell
      const harmonics = [440, 554.37, 659.25, 880, 1200];
      harmonics.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        // Diminish higher harmonics
        const vol = 0.15 / (idx + 1);
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.2);
      });
    }
  } catch (err) {
    console.error("Web Audio playback failed", err);
  }
};

/**
 * Triggers configured sound with optional repetition
 */
export const playConfiguredSound = (options: PlaySoundOptions) => {
  const { type, customAudio, enableRepetition, repeatCount } = options;
  
  // Stop existing sounds before starting a new sequence
  stopAllSounds();

  // Always play the first sound immediately
  playSingleSound(type, customAudio);

  if (!enableRepetition || !repeatCount || repeatCount === '1x') {
    return;
  }

  let totalPlays = 1;
  let targetPlays = 1;
  if (repeatCount === '2x') targetPlays = 2;
  if (repeatCount === '3x') targetPlays = 3;
  if (repeatCount === 'until_opened') targetPlays = -1; // Infinite until stopped

  const intervalDuration = 4000; // Repeat every 4 seconds
  const intervalId = window.setInterval(() => {
    if (targetPlays !== -1 && totalPlays >= targetPlays) {
      window.clearInterval(intervalId);
      activeIntervals = activeIntervals.filter(id => id !== intervalId);
      return;
    }
    
    playSingleSound(type, customAudio);
    totalPlays++;
  }, intervalDuration);

  activeIntervals.push(intervalId);
};
