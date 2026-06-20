// Safe web-audio synthesizer for gamified Duolingo sound pings and countdown ticking
class SoundManager {
  private ctx: AudioContext | null = null;

  private init() {
    if (!this.ctx && typeof window !== "undefined") {
      try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioContextClass) {
          this.ctx = new AudioContextClass();
        }
      } catch (e) {
        console.warn("Web Audio API not supported in this browser.");
      }
    }
  }

  playCorrect() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    
    // Duolingo-style happy rapid rising chord (C4 -> E4 -> G4 -> C5)
    this.playTone(261.63, 0.08, now); // C4
    this.playTone(329.63, 0.08, now + 0.08); // E4
    this.playTone(392.00, 0.08, now + 0.16); // G4
    this.playTone(523.25, 0.25, now + 0.24, "triangle"); // C5
  }

  playIncorrect() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    
    // Sad falling low buzz (G3 -> Eb3)
    this.playTone(196.00, 0.15, now, "sawtooth", 0.1); 
    this.playTone(155.56, 0.35, now + 0.12, "sawtooth", 0.1);
  }

  playTick() {
    this.init();
    if (!this.ctx) return;
    
    // Crisp tick sound for countdown timer
    this.playTone(800, 0.02, this.ctx.currentTime, "sine", 0.05);
  }

  playHurry() {
    this.init();
    if (!this.ctx) return;
    
    // Quick warning tone
    this.playTone(440, 0.04, this.ctx.currentTime, "square", 0.05);
  }

  playJoined() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    
    // Bright ascending scale
    this.playTone(349.23, 0.1, now); // F4
    this.playTone(440.00, 0.1, now + 0.1); // A4
    this.playTone(523.25, 0.2, now + 0.2, "sine", 0.15); // C5
  }

  private playTone(freq: number, duration: number, time: number, type: OscillatorType = "sine", volume = 0.15) {
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, time);

      gainNode.gain.setValueAtTime(volume, time);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, time + duration);

      osc.connect(gainNode);
      gainNode.connect(this.ctx.destination);

      osc.start(time);
      osc.stop(time + duration);
    } catch (e) {
      // Ignored
    }
  }
}

export const sounds = new SoundManager();
export default sounds;
