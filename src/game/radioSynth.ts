import { RadioStationId } from './types';

// Authentic Levantine Arabic Maqam frequencies (D4 root)
const MAQAM_BAYATI: number[] = [293.66, 319.7, 349.23, 392.0, 440.0, 466.16, 523.25, 587.33];
const MAQAM_HIJAZ: number[] = [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 523.25, 587.33];
const MAQAM_KURD: number[] = [293.66, 311.13, 349.23, 392.0, 440.0, 466.16, 523.25, 587.33];

// Folk / Dabke melodic motifs (indices into scale, -1 = rest)
const FOLK_MELODIES: { scale: number[]; notes: number[]; drone: number }[] = [
  // Motif 1: Inspired by Dalouna dance phrasing (Maqam Bayati)
  {
    scale: MAQAM_BAYATI,
    drone: 146.83,
    notes: [
      2, 2, 3, 2, 1, 0, 1, 2,
      3, 3, 4, 3, 2, 1, 2, -1,
      2, 3, 4, 3, 2, 1, 0, 1,
      2, 1, 0, 0, 0, -1, 2, 1,
    ],
  },
  // Motif 2: Inspired by Zarif Al-Tool upbeat phrasing (Maqam Bayati)
  {
    scale: MAQAM_BAYATI,
    drone: 146.83,
    notes: [
      0, 1, 2, 3, 4, 4, 3, 2,
      3, 4, 5, 4, 3, 2, 1, -1,
      4, 3, 2, 3, 1, 2, 0, 1,
      2, 2, 1, 0, 0, -1, -1, 0,
    ],
  },
  // Motif 3: Mountain Dabke (Maqam Hijaz)
  {
    scale: MAQAM_HIJAZ,
    drone: 146.83,
    notes: [
      0, 1, 2, 3, 3, 4, 3, 2,
      2, 3, 4, 5, 4, 3, 2, 1,
      0, 1, 2, 1, 2, 3, 2, 1,
      0, 0, 1, 0, 0, -1, 0, 2,
    ],
  },
];

// Serene Taqasim motifs for Tarab Al-Jabal
const TARAB_MELODIES: { scale: number[]; notes: number[] }[] = [
  {
    scale: MAQAM_BAYATI,
    notes: [0, -1, 2, 3, 4, -1, 3, 2, 1, 2, 0, -1, 4, 5, 4, 3, 2, -1, 1, 0, -1, 2, 3, 1, 0, -1, -1, -1],
  },
  {
    scale: MAQAM_KURD,
    notes: [0, 1, 2, -1, 3, 4, -1, 5, 4, 3, 2, -1, 1, 2, 3, 1, 0, -1, 4, 3, 2, 1, 0, -1, -1, -1],
  },
  {
    scale: MAQAM_HIJAZ,
    notes: [0, -1, 1, 2, 3, -1, 4, 3, 2, 1, 2, -1, 3, 4, 5, 4, 3, -1, 2, 1, 0, -1, -1, -1],
  },
];

// Warm studio bed arpeggios for Interviews (Hawar)
const TALK_CHORDS: number[][] = [
  [146.83, 220.0, 293.66, 349.23], // Dm
  [174.61, 220.0, 261.63, 349.23], // F
  [196.0, 246.94, 293.66, 392.0], // G
  [164.81, 220.0, 293.66, 329.63], // Asus4
];

export class PalestinianRadioSynth {
  private ctx: AudioContext | null = null;
  private outGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private station: RadioStationId = 'off';
  private volume = 0.62;
  private active = false; // true when audio unlocked & sound enabled & game not paused
  private timer: number | null = null;
  private step = 0;
  private phraseIndex = 0;

  public attach(ctx: AudioContext, destination: AudioNode, noiseBuffer: AudioBuffer | null): void {
    this.ctx = ctx;
    this.noiseBuffer = noiseBuffer;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(destination);
    this.outGain = gain;
    this.syncGain();
    this.restartScheduler();
  }

  public setState(station: RadioStationId, volume: number, active: boolean, playTuneFx = false): void {
    const stationChanged = station !== this.station;
    this.station = station;
    this.volume = Math.min(1, Math.max(0, volume));
    this.active = active;
    this.syncGain();

    if (playTuneFx && stationChanged && station !== 'off' && this.active) {
      this.playTuningSweep();
    }

    if (stationChanged) {
      this.step = 0;
      if (station === 'akhbar' && this.active) {
        this.playNewsJingle(0.18);
      }
      this.restartScheduler();
    } else if (!this.active || station === 'off' || station === 'dispatch') {
      this.stopScheduler();
    } else if (this.timer === null) {
      this.restartScheduler();
    }
  }

  private syncGain(): void {
    if (!this.ctx || !this.outGain) return;
    const target = this.active && this.station !== 'off' ? this.volume * 0.42 : 0;
    this.outGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.06);
  }

  private stopScheduler(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  private restartScheduler(): void {
    this.stopScheduler();
    if (!this.ctx || !this.outGain || !this.active) return;
    if (this.station === 'off' || this.station === 'dispatch') return;

    const intervalMs =
      this.station === 'turath'
        ? 245 // ~122 BPM eighth notes (lively Dabke)
        : this.station === 'tarab'
          ? 410 // relaxed expressive evening oud
          : this.station === 'akhbar'
            ? 480 // steady newsroom ambient pulse
            : 540; // cozy warm interview bed

    this.timer = window.setInterval(() => {
      if (!this.active || !this.ctx || this.ctx.state !== 'running') return;
      this.tick();
    }, intervalMs);
  }

  private tick(): void {
    if (!this.ctx || !this.outGain) return;
    const now = this.ctx.currentTime + 0.02;

    if (this.station === 'turath') {
      this.tickFolk(now);
    } else if (this.station === 'tarab') {
      this.tickTarab(now);
    } else if (this.station === 'akhbar') {
      this.tickNews(now);
    } else if (this.station === 'hawar') {
      this.tickTalk(now);
    }

    this.step++;
  }

  private tickFolk(now: number): void {
    const motif = FOLK_MELODIES[this.phraseIndex % FOLK_MELODIES.length];
    const idx = this.step % motif.notes.length;
    const barStep = this.step % 8;

    // Classic Maqsum / Dabke darbouka rhythm: DUM - TAK - - TAK DUM - TAK -
    if (barStep === 0 || barStep === 4) {
      this.playDum(now, barStep === 0 ? 0.34 : 0.25);
    }
    if (barStep === 2 || barStep === 6) {
      this.playTak(now, 0.16);
    }
    if (barStep % 2 === 1) {
      this.playRiq(now, 0.055);
    }

    // Subtle warm drone bass pulse on beat 1 of each measure
    if (barStep === 0) {
      this.playOudPluck(motif.drone, now, 0.72, 0.14, 520);
    }

    // Oud main melody
    const noteDegree = motif.notes[idx];
    if (noteDegree >= 0) {
      const freq = motif.scale[Math.min(motif.scale.length - 1, noteDegree)];
      this.playOudPluck(freq, now, 0.34, 0.22, 1850);
      // Every second phrase, add a breathy Nay/Shababa harmony layer
      if (this.phraseIndex % 2 === 1 && idx % 2 === 0) {
        this.playNayNote(freq * 2, now, 0.44, 0.085);
      }
    }

    if (idx === motif.notes.length - 1) {
      this.phraseIndex++;
    }
  }

  private tickTarab(now: number): void {
    const motif = TARAB_MELODIES[this.phraseIndex % TARAB_MELODIES.length];
    const idx = this.step % motif.notes.length;

    // Warm drone fifth every 8 steps
    if (idx % 8 === 0) {
      this.playSoftPad(146.83, now, 3.3, 0.065);
      this.playSoftPad(220.0, now, 3.3, 0.048);
    }

    const noteDegree = motif.notes[idx];
    if (noteDegree >= 0) {
      const freq = motif.scale[Math.min(motif.scale.length - 1, noteDegree)];
      // Expressive plucked oud note with gentle resonance
      this.playOudPluck(freq, now, 0.78, 0.2, 1320);
      if (idx % 4 === 0) {
        this.playNayNote(freq * 1.0, now + 0.08, 0.95, 0.09);
      }
    }

    // Soft sparse frame drum accent
    if (idx % 8 === 0) {
      this.playDum(now, 0.14);
    } else if (idx % 8 === 4) {
      this.playTak(now, 0.065);
    }

    if (idx === motif.notes.length - 1) {
      this.phraseIndex++;
    }
  }

  private tickNews(now: number): void {
    // Re-trigger short crisp newsroom sting every 40 ticks (~19 seconds)
    if (this.step > 0 && this.step % 40 === 0) {
      this.playNewsJingle(0.0);
    }
    const pulseStep = this.step % 8;
    // Soft modern newsroom bed pulse
    const bassFreq = pulseStep < 4 ? 146.83 : 164.81;
    if (pulseStep === 0 || pulseStep === 4) {
      this.playSoftPad(bassFreq, now, 1.85, 0.048);
    }
    if (pulseStep % 2 === 0) {
      this.playTickTone(pulseStep === 0 ? 587.33 : 440, now, 0.035);
    }
  }

  private tickTalk(now: number): void {
    const chordIdx = Math.floor(this.step / 8) % TALK_CHORDS.length;
    const chord = TALK_CHORDS[chordIdx];
    const beat = this.step % 8;

    if (beat === 0) {
      this.playSoftPad(chord[0], now, 4.2, 0.045);
      this.playSoftPad(chord[2], now, 4.2, 0.032);
    }
    // Gentle cozy arpeggio pluck every 2 beats
    if (beat % 2 === 0) {
      const note = chord[(beat / 2) % chord.length];
      this.playOudPluck(note, now, 0.82, 0.085, 980);
    }
  }

  public playTuningSweep(): void {
    if (!this.ctx || !this.noiseBuffer || !this.outGain) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2.8;
    bp.frequency.setValueAtTime(620, now);
    bp.frequency.exponentialRampToValueAtTime(2200, now + 0.14);
    bp.frequency.exponentialRampToValueAtTime(980, now + 0.28);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.outGain);
    src.start(now);
    src.stop(now + 0.32);
  }

  private playNewsJingle(delayOffset = 0): void {
    if (!this.ctx || !this.outGain) return;
    const base = this.ctx.currentTime + delayOffset + 0.02;
    const notes = [392.0, 523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.outGain) return;
      const t = base + i * 0.1;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      osc.connect(g);
      g.connect(this.outGain);
      osc.start(t);
      osc.stop(t + 0.42);
    });
  }

  private playTickTone(freq: number, now: number, amp: number): void {
    if (!this.ctx || !this.outGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(amp, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(g);
    g.connect(this.outGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  private playOudPluck(freq: number, now: number, dur: number, amp: number, cutoffStart: number): void {
    if (!this.ctx || !this.outGain) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = 'triangle';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 1.0035, now); // subtle double-course oud shimmer

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(cutoffStart, now);
    filter.frequency.exponentialRampToValueAtTime(380, now + dur * 0.8);

    const g2 = this.ctx.createGain();
    g2.gain.value = 0.28;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(amp, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(env);
    env.connect(this.outGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.04);
    osc2.stop(now + dur + 0.04);
  }

  private playNayNote(freq: number, now: number, dur: number, amp: number): void {
    if (!this.ctx || !this.outGain) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 5.2;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = freq * 0.009;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(amp, now + dur * 0.22);
    env.gain.setValueAtTime(amp * 0.85, now + dur * 0.65);
    env.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(env);
    env.connect(this.outGain);

    osc.start(now);
    lfo.start(now);
    osc.stop(now + dur + 0.05);
    lfo.stop(now + dur + 0.05);
  }

  private playSoftPad(freq: number, now: number, dur: number, amp: number): void {
    if (!this.ctx || !this.outGain) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(amp, now + dur * 0.25);
    env.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(env);
    env.connect(this.outGain);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  private playDum(now: number, amp: number): void {
    if (!this.ctx || !this.outGain) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(148, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.16);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(amp, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(g);
    g.connect(this.outGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  private playTak(now: number, amp: number): void {
    if (!this.ctx || !this.outGain) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.06);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(amp, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g);
    g.connect(this.outGain);
    osc.start(now);
    osc.stop(now + 0.09);

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1850;
      bp.Q.value = 1.6;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(amp * 0.65, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(this.outGain);
      src.start(now);
      src.stop(now + 0.065);
    }
  }

  private playRiq(now: number, amp: number): void {
    if (!this.ctx || !this.noiseBuffer || !this.outGain) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 4800;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(amp, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.outGain);
    src.start(now);
    src.stop(now + 0.055);
  }

  public dispose(): void {
    this.stopScheduler();
    this.ctx = null;
    this.outGain = null;
    this.noiseBuffer = null;
  }
}
