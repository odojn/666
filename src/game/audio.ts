import { EngineSoundProfile, RadioStationId } from './types';
import { PalestinianRadioSynth } from './radioSynth';

export class GameAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineSub: OscillatorNode | null = null;
  private engineMid: OscillatorNode | null = null;
  private engineAir: OscillatorNode | null = null;
  private engineHarm: OscillatorNode | null = null;
  private turboOsc: OscillatorNode | null = null;
  private turboGain: GainNode | null = null;
  private engineLfo: OscillatorNode | null = null;
  private engineLfoGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private hornOsc1: OscillatorNode | null = null;
  private hornOsc2: OscillatorNode | null = null;
  private hornFilter: BiquadFilterNode | null = null;
  private hornGain: GainNode | null = null;
  private screechGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = true;
  private unlocked = false;
  private lastGear = 'N';
  private radioSynth = new PalestinianRadioSynth();
  private radioStation: RadioStationId = 'turath';
  private radioVolume = 0.62;
  private radioPlaying = false;

  public unlock(): void {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = this.enabled ? 0.56 : 0;
      master.connect(ctx.destination);
      this.masterGain = master;

      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      // Pink-ish softer noise for warmer wind, rain & radio squelch
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.14) * 1.8));
      }
      this.noiseBuffer = buf;

      // Warm layered engine synth (sub-bass sine + smooth triangle + gentle filtered saw)
      const engFilter = ctx.createBiquadFilter();
      engFilter.type = 'lowpass';
      engFilter.frequency.value = 170;
      engFilter.Q.value = 1.1;

      const engGain = ctx.createGain();
      engGain.gain.value = 0;

      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.value = 46;

      const mid = ctx.createOscillator();
      mid.type = 'triangle';
      mid.frequency.value = 92;

      const air = ctx.createOscillator();
      air.type = 'sawtooth';
      air.frequency.value = 46;
      const airTrim = ctx.createGain();
      airTrim.gain.value = 0.25;

      // Extra warm upper harmonic layer for fuller automotive growl
      const harm = ctx.createOscillator();
      harm.type = 'triangle';
      harm.frequency.value = 138;
      const harmTrim = ctx.createGain();
      harmTrim.gain.value = 0.18;

      // Subtle TDI / sport turbo spool whistle (high-pass soft sine)
      const turboOsc = ctx.createOscillator();
      turboOsc.type = 'sine';
      turboOsc.frequency.value = 920;
      const turboGain = ctx.createGain();
      turboGain.gain.value = 0;
      turboOsc.connect(turboGain);
      turboGain.connect(master);
      turboOsc.start();

      // Rhythmic 4-cylinder chug LFO (classic Peugeot / diesel tactile purr)
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 11.5;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.0;
      lfo.connect(lfoGain);
      lfoGain.connect(engGain.gain);
      lfo.start();

      sub.connect(engFilter);
      mid.connect(engFilter);
      air.connect(airTrim);
      airTrim.connect(engFilter);
      harm.connect(harmTrim);
      harmTrim.connect(engFilter);
      engFilter.connect(engGain);
      engGain.connect(master);

      sub.start();
      mid.start();
      air.start();
      harm.start();
      this.engineSub = sub;
      this.engineMid = mid;
      this.engineAir = air;
      this.engineHarm = harm;
      this.turboOsc = turboOsc;
      this.turboGain = turboGain;
      this.engineLfo = lfo;
      this.engineLfoGain = lfoGain;
      this.engineFilter = engFilter;
      this.engineGain = engGain;

      // Rich warm dual-tone brassy taxi horn (F4 + A4 major third chord — classic & pleasant!)
      const hGain = ctx.createGain();
      hGain.gain.value = 0;
      const hOsc1 = ctx.createOscillator();
      hOsc1.type = 'sawtooth';
      hOsc1.frequency.value = 349.23;
      const hOsc2 = ctx.createOscillator();
      hOsc2.type = 'triangle';
      hOsc2.frequency.value = 440.0;
      const hFilter = ctx.createBiquadFilter();
      hFilter.type = 'lowpass';
      hFilter.frequency.value = 1280;
      hFilter.Q.value = 0.9;
      hOsc1.connect(hFilter);
      hOsc2.connect(hFilter);
      hFilter.connect(hGain);
      hGain.connect(master);
      hOsc1.start();
      hOsc2.start();
      this.hornOsc1 = hOsc1;
      this.hornOsc2 = hOsc2;
      this.hornFilter = hFilter;
      this.hornGain = hGain;

      // Smooth wind rush ambience that rises softly with speed
      const wSrc = ctx.createBufferSource();
      wSrc.buffer = buf;
      wSrc.loop = true;
      const wFilter = ctx.createBiquadFilter();
      wFilter.type = 'bandpass';
      wFilter.frequency.value = 340;
      wFilter.Q.value = 0.8;
      const wGain = ctx.createGain();
      wGain.gain.value = 0;
      wSrc.connect(wFilter);
      wFilter.connect(wGain);
      wGain.connect(master);
      wSrc.start();
      this.windFilter = wFilter;
      this.windGain = wGain;

      // Softened tire drift screech
      const scSrc = ctx.createBufferSource();
      scSrc.buffer = buf;
      scSrc.loop = true;
      const scFilter = ctx.createBiquadFilter();
      scFilter.type = 'bandpass';
      scFilter.frequency.value = 1320;
      scFilter.Q.value = 3.2;
      const scGain = ctx.createGain();
      scGain.gain.value = 0;
      scSrc.connect(scFilter);
      scFilter.connect(scGain);
      scGain.connect(master);
      scSrc.start();
      this.screechGain = scGain;

      // Rain ambience loop
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = buf;
      rainSrc.loop = true;
      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.value = 920;
      rainFilter.Q.value = 0.55;
      const rainGain = ctx.createGain();
      rainGain.gain.value = 0;
      rainSrc.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(master);
      rainSrc.start();
      this.rainGain = rainGain;

      this.radioSynth.attach(ctx, master, buf);
      this.radioSynth.setState(this.radioStation, this.radioVolume, this.enabled && this.radioPlaying, false);
      this.unlocked = true;
    } catch {
      // ignore
    }
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(enabled ? 0.56 : 0, this.ctx.currentTime, 0.05);
    }
    this.radioSynth.setState(this.radioStation, this.radioVolume, this.enabled && this.radioPlaying, false);
  }

  public setRadioState(
    station: RadioStationId,
    volume: number,
    playing: boolean,
    playTuneFx = false,
  ): void {
    this.radioStation = station;
    this.radioVolume = Math.min(1, Math.max(0, volume));
    this.radioPlaying = playing;
    this.radioSynth.setState(this.radioStation, this.radioVolume, this.enabled && this.radioPlaying, playTuneFx);
  }

  public updateEngine(
    active: boolean,
    speedRatio: number,
    rpmPct: number,
    throttle: number,
    isElectric = false,
    gear = '1',
    profile: EngineSoundProfile = 'peugeot',
  ): void {
    if (
      !this.ctx ||
      !this.engineGain ||
      !this.engineSub ||
      !this.engineMid ||
      !this.engineAir ||
      !this.engineFilter
    )
      return;
    const now = this.ctx.currentTime;
    if (!active || !this.enabled) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      if (this.engineLfoGain) this.engineLfoGain.gain.setTargetAtTime(0, now, 0.08);
      if (this.turboGain) this.turboGain.gain.setTargetAtTime(0, now, 0.08);
      if (this.windGain) this.windGain.gain.setTargetAtTime(0, now, 0.12);
      return;
    }

    const effProfile: EngineSoundProfile = isElectric ? 'electric' : profile;

    // Tactile gear-shift dip + soft exhaust puff on upshift
    if (effProfile !== 'electric' && gear !== this.lastGear && gear !== 'N' && this.lastGear !== 'N') {
      this.engineGain.gain.setTargetAtTime(0.02, now, 0.012);
      if (this.noiseBuffer && this.masterGain && throttle > 0.25) {
        const puff = this.ctx.createBufferSource();
        puff.buffer = this.noiseBuffer;
        const pf = this.ctx.createBiquadFilter();
        pf.type = 'bandpass';
        pf.frequency.setValueAtTime(effProfile === 'skoda_tdi' ? 1150 : 340, now);
        pf.Q.value = 1.6;
        const pg = this.ctx.createGain();
        pg.gain.setValueAtTime(0.042, now);
        pg.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        puff.connect(pf);
        pf.connect(pg);
        pg.connect(this.masterGain);
        puff.start(now);
        puff.stop(now + 0.13);
      }
    }
    this.lastGear = gear;

    // Distinct horn tuning (Peugeot bright French dual-tone vs deeper German Skoda/Mercedes)
    if (this.hornOsc1 && this.hornOsc2) {
      if (effProfile === 'peugeot') {
        this.hornOsc1.frequency.setTargetAtTime(392.0, now, 0.12);
        this.hornOsc2.frequency.setTargetAtTime(493.88, now, 0.12);
      } else {
        this.hornOsc1.frequency.setTargetAtTime(349.23, now, 0.12);
        this.hornOsc2.frequency.setTargetAtTime(440.0, now, 0.12);
      }
    }

    if (effProfile === 'electric') {
      const f = 148 + speedRatio * 390;
      this.engineSub.frequency.setTargetAtTime(f * 0.5, now, 0.05);
      this.engineMid.frequency.setTargetAtTime(f, now, 0.05);
      this.engineAir.frequency.setTargetAtTime(f * 1.98, now, 0.05);
      this.engineHarm?.frequency.setTargetAtTime(f * 3.01, now, 0.05);
      this.engineFilter.frequency.setTargetAtTime(620 + speedRatio * 680, now, 0.06);
      this.engineGain.gain.setTargetAtTime(0.018 + speedRatio * 0.038 + throttle * 0.018, now, 0.08);
      if (this.turboOsc && this.turboGain) {
        this.turboOsc.frequency.setTargetAtTime(520 + speedRatio * 960, now, 0.06);
        this.turboGain.gain.setTargetAtTime(speedRatio * 0.009 + throttle * 0.006, now, 0.08);
      }
      if (this.engineLfoGain) this.engineLfoGain.gain.setTargetAtTime(0, now, 0.08);
    } else if (effProfile === 'peugeot') {
      // Classic warm throaty Peugeot 406 / 301 / 508 4-cylinder French purr
      const baseFreq = 48 + rpmPct * 86 + speedRatio * 30;
      this.engineSub.frequency.setTargetAtTime(baseFreq, now, 0.04);
      this.engineMid.frequency.setTargetAtTime(baseFreq * 1.5, now, 0.04);
      this.engineAir.frequency.setTargetAtTime(baseFreq * 2.01, now, 0.04);
      this.engineHarm?.frequency.setTargetAtTime(baseFreq * 3.0, now, 0.04);
      this.engineFilter.frequency.setTargetAtTime(220 + rpmPct * 460 + throttle * 210, now, 0.055);
      this.engineGain.gain.setTargetAtTime(0.062 + rpmPct * 0.056 + throttle * 0.038, now, 0.07);
      if (this.turboGain) this.turboGain.gain.setTargetAtTime(0, now, 0.08);
      if (this.engineLfo && this.engineLfoGain) {
        this.engineLfo.frequency.setTargetAtTime(12 + rpmPct * 20, now, 0.05);
        this.engineLfoGain.gain.setTargetAtTime(0.013 + throttle * 0.012, now, 0.07);
      }
    } else if (effProfile === 'skoda_tdi') {
      // Crisp German Skoda Octavia/Superb TDI diesel growl + real turbo spool whistle!
      const baseFreq = 40 + rpmPct * 72 + speedRatio * 32;
      this.engineSub.frequency.setTargetAtTime(baseFreq, now, 0.045);
      this.engineMid.frequency.setTargetAtTime(baseFreq * 2.0, now, 0.045);
      this.engineAir.frequency.setTargetAtTime(baseFreq * 2.98, now, 0.045);
      this.engineHarm?.frequency.setTargetAtTime(baseFreq * 1.5, now, 0.045);
      this.engineFilter.frequency.setTargetAtTime(175 + rpmPct * 390 + throttle * 195, now, 0.06);
      this.engineGain.gain.setTargetAtTime(0.058 + rpmPct * 0.05 + throttle * 0.034, now, 0.075);
      if (this.turboOsc && this.turboGain) {
        this.turboOsc.frequency.setTargetAtTime(1050 + rpmPct * 1280, now, 0.06);
        this.turboGain.gain.setTargetAtTime(Math.max(0, (rpmPct - 0.18) * throttle * 0.018), now, 0.09);
      }
      if (this.engineLfo && this.engineLfoGain) {
        this.engineLfo.frequency.setTargetAtTime(10 + rpmPct * 15, now, 0.06);
        this.engineLfoGain.gain.setTargetAtTime(0.01 + throttle * 0.008, now, 0.07);
      }
    } else if (effProfile === 'van_diesel') {
      // Heavy Mercedes Vito / Sprinter / Caddy deep diesel torque rumble
      const baseFreq = 33 + rpmPct * 56 + speedRatio * 20;
      this.engineSub.frequency.setTargetAtTime(baseFreq, now, 0.055);
      this.engineMid.frequency.setTargetAtTime(baseFreq * 1.98, now, 0.055);
      this.engineAir.frequency.setTargetAtTime(baseFreq * 1.02, now, 0.055);
      this.engineHarm?.frequency.setTargetAtTime(baseFreq * 2.5, now, 0.055);
      this.engineFilter.frequency.setTargetAtTime(145 + rpmPct * 290 + throttle * 145, now, 0.065);
      this.engineGain.gain.setTargetAtTime(0.068 + rpmPct * 0.048 + throttle * 0.032, now, 0.08);
      if (this.turboOsc && this.turboGain) {
        this.turboOsc.frequency.setTargetAtTime(860 + rpmPct * 880, now, 0.07);
        this.turboGain.gain.setTargetAtTime(Math.max(0, (rpmPct - 0.25) * throttle * 0.012), now, 0.1);
      }
      if (this.engineLfo && this.engineLfoGain) {
        this.engineLfo.frequency.setTargetAtTime(8.5 + rpmPct * 12.5, now, 0.065);
        this.engineLfoGain.gain.setTargetAtTime(0.016 + throttle * 0.012, now, 0.075);
      }
    } else {
      // Sport turbo mountain sedan — punchy high-rev exhaust + whistling boost!
      const baseFreq = 46 + rpmPct * 98 + speedRatio * 38;
      this.engineSub.frequency.setTargetAtTime(baseFreq, now, 0.035);
      this.engineMid.frequency.setTargetAtTime(baseFreq * 1.99, now, 0.035);
      this.engineAir.frequency.setTargetAtTime(baseFreq * 2.5, now, 0.035);
      this.engineHarm?.frequency.setTargetAtTime(baseFreq * 3.01, now, 0.035);
      this.engineFilter.frequency.setTargetAtTime(250 + rpmPct * 540 + throttle * 240, now, 0.05);
      this.engineGain.gain.setTargetAtTime(0.06 + rpmPct * 0.058 + throttle * 0.04, now, 0.065);
      if (this.turboOsc && this.turboGain) {
        this.turboOsc.frequency.setTargetAtTime(1180 + rpmPct * 1450, now, 0.05);
        this.turboGain.gain.setTargetAtTime(Math.max(0, (rpmPct - 0.15) * throttle * 0.022), now, 0.08);
      }
      if (this.engineLfoGain) this.engineLfoGain.gain.setTargetAtTime(0.006, now, 0.08);
    }

    // Smooth highway wind rush above moderate speed
    if (this.windGain && this.windFilter) {
      const windLevel = Math.max(0, (speedRatio - 0.28) * 0.065);
      this.windGain.gain.setTargetAtTime(windLevel, now, 0.16);
      this.windFilter.frequency.setTargetAtTime(300 + speedRatio * 680, now, 0.16);
    }
  }

  public setScreech(intensity: number): void {
    if (!this.ctx || !this.screechGain) return;
    const clamped = this.enabled ? Math.min(0.08, Math.max(0, intensity * 0.08)) : 0;
    this.screechGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.05);
  }

  public setRain(active: boolean): void {
    if (!this.ctx || !this.rainGain) return;
    this.rainGain.gain.setTargetAtTime(active && this.enabled ? 0.062 : 0, this.ctx.currentTime, 0.22);
  }

  public setHorn(on: boolean): void {
    if (!this.ctx || !this.hornGain || !this.hornFilter) return;
    const now = this.ctx.currentTime;
    this.hornGain.gain.setTargetAtTime(on && this.enabled ? 0.145 : 0, now, on ? 0.018 : 0.055);
    this.hornFilter.frequency.setTargetAtTime(on ? 1420 : 900, now, 0.03);
  }

  public playSiren(): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    filt.type = 'lowpass';
    filt.frequency.value = 1800;
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.linearRampToValueAtTime(920, now + 0.2);
    osc.frequency.linearRampToValueAtTime(620, now + 0.4);
    osc.frequency.linearRampToValueAtTime(920, now + 0.6);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    osc.connect(filt);
    filt.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.74);
  }

  public playPhoneRing(): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const t0 = now + i * 0.26;
      osc.frequency.setValueAtTime(523.25, t0);
      g.gain.setValueAtTime(0.09, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.2);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.22);
    }
  }

  public playShutter(): void {
    if (!this.ctx || !this.noiseBuffer || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    src.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.09);
  }

  public playRadioChatter(): void {
    if (!this.ctx || !this.noiseBuffer || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;

    const beep1 = this.ctx.createOscillator();
    const b1g = this.ctx.createGain();
    beep1.type = 'sine';
    beep1.frequency.setValueAtTime(1318.5, now);
    b1g.gain.setValueAtTime(0.04, now);
    b1g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    beep1.connect(b1g);
    b1g.connect(this.masterGain);
    beep1.start(now);
    beep1.stop(now + 0.06);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1480, now + 0.06);
    bp.Q.value = 2.4;
    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(0.001, now + 0.06);
    sg.gain.linearRampToValueAtTime(0.032, now + 0.12);
    sg.gain.linearRampToValueAtTime(0.012, now + 0.34);
    sg.gain.linearRampToValueAtTime(0.026, now + 0.5);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    src.connect(bp);
    bp.connect(sg);
    sg.connect(this.masterGain);
    src.start(now + 0.06);
    src.stop(now + 0.75);

    const beep2 = this.ctx.createOscillator();
    const b2g = this.ctx.createGain();
    beep2.type = 'sine';
    beep2.frequency.setValueAtTime(1046.5, now + 0.74);
    beep2.frequency.setValueAtTime(880, now + 0.79);
    b2g.gain.setValueAtTime(0.035, now + 0.74);
    b2g.gain.exponentialRampToValueAtTime(0.001, now + 0.87);
    beep2.connect(b2g);
    b2g.connect(this.masterGain);
    beep2.start(now + 0.74);
    beep2.stop(now + 0.89);
  }

  public playImpact(strength = 0.7): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.24);
    gain.gain.setValueAtTime(Math.min(0.4, 0.16 + strength * 0.22), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.3);

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 720;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(Math.min(0.24, strength * 0.18), now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      src.connect(filter);
      filter.connect(ng);
      ng.connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.24);
    }
  }

  public playBump(): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(86, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.12);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playChime(type: 'clear' | 'arrive' | 'fuel' | 'click' | 'warn'): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const notes: Record<string, number[]> = {
      clear: [523.25, 659.25, 783.99],
      arrive: [523.25, 659.25, 783.99, 1046.5],
      fuel: [440, 554.37, 659.25],
      click: [660],
      warn: [392, 330],
    };
    const seq = notes[type] || [520];
    seq.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const t0 = now + idx * 0.085;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(type === 'click' ? 0.065 : 0.11, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + (type === 'arrive' ? 0.48 : 0.24));
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.52);
    });
  }

  public playGearShift(): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.065);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1250, now + 0.015);
      bp.Q.value = 3.0;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.08, now + 0.015);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(this.masterGain);
      src.start(now + 0.015);
      src.stop(now + 0.085);
    }
  }

  public playGearGrind(): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(98, now);
    osc.frequency.linearRampToValueAtTime(68, now + 0.22);
    const lfo = this.ctx.createOscillator();
    const lfoG = this.ctx.createGain();
    lfo.frequency.value = 46;
    lfoG.gain.value = 28;
    lfo.connect(lfoG);
    lfoG.connect(osc.frequency);
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 420;
    filt.Q.value = 2.0;
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(filt);
    filt.connect(g);
    g.connect(this.masterGain);
    lfo.start(now);
    osc.start(now);
    lfo.stop(now + 0.25);
    osc.stop(now + 0.25);
  }

  public playStarter(): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.linearRampToValueAtTime(165, now + 0.14);
    osc.frequency.linearRampToValueAtTime(125, now + 0.26);
    osc.frequency.linearRampToValueAtTime(210, now + 0.36);
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 520;
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    osc.connect(filt);
    filt.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.44);
  }

  public playNearMiss(combo = 1): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const pitchMult = Math.min(1.8, 1 + (combo - 1) * 0.14);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420 * pitchMult, now);
    osc.frequency.exponentialRampToValueAtTime(760 * pitchMult, now + 0.14);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playCoinPickup(): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const notes = [880, 1174.66, 1567.98];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + i * 0.045;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.21);
    });
  }

  public playTurboBurst(): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.28);
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(280, now);
    filt.frequency.exponentialRampToValueAtTime(1100, now + 0.28);
    filt.Q.value = 1.6;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    osc.connect(filt);
    filt.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  public playDoorSound(kind: 'open' | 'close'): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    if (kind === 'open') {
      // Crisp metallic latch click + light release
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.055);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.075);

      if (this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1700, now + 0.025);
        bp.Q.value = 2.6;
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(0.08, now + 0.025);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        src.connect(bp);
        bp.connect(ng);
        ng.connect(this.masterGain);
        src.start(now + 0.025);
        src.stop(now + 0.12);
      }
    } else {
      // Solid damped car-door close thud
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(138, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.18);

      if (this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(480, now);
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(0.16, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        src.connect(lp);
        lp.connect(ng);
        ng.connect(this.masterGain);
        src.start(now);
        src.stop(now + 0.13);
      }
    }
  }

  public dispose(): void {
    this.radioSynth.dispose();
    this.setHorn(false);
    this.setScreech(0);
    this.setRain(false);
    [
      this.engineSub,
      this.engineMid,
      this.engineAir,
      this.engineHarm,
      this.turboOsc,
      this.engineLfo,
      this.hornOsc1,
      this.hornOsc2,
    ].forEach((o) => {
      try {
        o?.stop();
      } catch {
        // noop
      }
    });
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
