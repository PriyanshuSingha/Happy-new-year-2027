/**
 * THE 365 DOORS — Cinematic Beat-Locked Web Audio Orchestral Score
 * Key: D Major / B Minor | Tempo: 100 BPM (beat = 0.6s)
 * Pure synthesized Web Audio: grand piano, warm stereo strings, cello bass,
 * angelic chimes, cinematic harp arpeggios, timpani/taiko hits, heroic brass,
 * risers, cymbal swells, and delicate firework bursts.
 * Zero external audio files — zero missing-file errors!
 */

const NOTE = {
  D2: 73.42, E2: 82.41, Fs2: 92.50, G2: 98.00, A2: 110.00, B2: 123.47, Cs3: 138.59,
  D3: 146.83, E3: 164.81, Fs3: 185.00, G3: 196.00, A3: 220.00, B3: 246.94, Cs4: 277.18,
  D4: 293.66, E4: 329.63, Fs4: 369.99, G4: 392.00, A4: 440.00, B4: 493.88, Cs5: 554.37,
  D5: 587.33, E5: 659.25, Fs5: 739.99, G5: 783.99, A5: 880.00, B5: 987.77, Cs6: 1108.73,
  D6: 1174.66, E6: 1318.51, Fs6: 1479.98, A6: 1760.00,
};

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.reverbNode = null;
    this.isMuted = false;
    this.isInitialized = false;
    this.timers = [];
    this.activeNodes = [];
    this.masterVolume = 0.82;
    this.noiseBuffer = null;
  }

  init() {
    if (this.isInitialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();

      // Master bus: warm glue compressor + soft ceiling
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -11;
      this.compressor.knee.value = 20;
      this.compressor.ratio.value = 3.5;
      this.compressor.attack.value = 0.008;
      this.compressor.release.value = 0.24;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : this.masterVolume;

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Rich concert-hall convolution reverb
      this.reverbNode = this.createReverb(3.6, 2.35);
      this.reverbGain = this.ctx.createGain();
      this.reverbGain.gain.value = 0.44;
      this.reverbNode.connect(this.reverbGain);
      this.reverbGain.connect(this.compressor);

      // Warm dry bus
      this.dryBus = this.ctx.createGain();
      this.dryBus.gain.value = 0.84;
      this.dryBus.connect(this.compressor);

      // Shared reusable white noise buffer
      const sr = this.ctx.sampleRate;
      this.noiseBuffer = this.ctx.createBuffer(1, sr * 4, sr);
      const nd = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

      this.isInitialized = true;
      return true;
    } catch {
      return false;
    }
  }

  createReverb(duration = 3.4, decay = 2.4) {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * duration);
    const impulse = this.ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        data[i] = (Math.random() * 2 - 1) * env * 0.48;
      }
    }
    const convolver = this.ctx.createConvolver();
    convolver.buffer = impulse;
    return convolver;
  }

  setMuted(muted) {
    this.isMuted = muted;
    if (!this.masterGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(muted ? 0 : this.masterVolume, now, 0.06);
  }

  toggleMute() {
    this.setMuted(!this.isMuted);
    return this.isMuted;
  }

  clearScheduled() {
    this.timers.forEach((id) => clearTimeout(id));
    this.timers = [];
    const now = this.ctx ? this.ctx.currentTime : 0;
    this.activeNodes.forEach((node) => {
      try {
        if (node.stop) node.stop(now + 0.06);
      } catch {
        // Ignore already-stopped nodes
      }
    });
    this.activeNodes = [];
  }

  at(delaySec, fn) {
    const id = setTimeout(() => {
      if (this.ctx && this.ctx.state !== 'closed') fn();
    }, Math.max(0, delaySec * 1000));
    this.timers.push(id);
  }

  route(node, wet = 0.48, pan = 0) {
    let target = node;
    if (this.ctx.createStereoPanner && pan !== 0) {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = pan;
      node.connect(panner);
      target = panner;
    }
    target.connect(this.dryBus);
    if (wet > 0) {
      const send = this.ctx.createGain();
      send.gain.value = wet;
      target.connect(send);
      send.connect(this.reverbNode);
    }
  }

  // =========================================================================
  // INSTRUMENT VOICES
  // =========================================================================

  /** Lush cinematic stereo string ensemble pad */
  playStrings(freqs, duration = 4.0, volume = 0.055, cutoff = 1100, attack = 0.9) {
    if (!this.isInitialized) return;
    const now = this.ctx.currentTime;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 0.8;
    filter.frequency.setValueAtTime(Math.max(240, cutoff * 0.42), now);
    filter.frequency.exponentialRampToValueAtTime(cutoff, now + Math.min(duration * 0.45, attack * 1.6));
    filter.frequency.exponentialRampToValueAtTime(Math.max(260, cutoff * 0.58), now + duration);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(volume, now + attack);
    g.gain.setValueAtTime(volume * 0.9, now + Math.max(attack, duration - 1.1));
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    filter.connect(g);
    this.route(g, 0.72, 0);

    freqs.forEach((f, idx) => {
      const detunes = idx % 2 === 0 ? [-7, 5] : [-5, 8];
      detunes.forEach((d) => {
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now);
        osc.detune.value = d;
        osc.connect(filter);
        osc.start(now);
        osc.stop(now + duration + 0.12);
        this.activeNodes.push(osc);
      });
    });
  }

  /** Warm heroic orchestral brass swell */
  playBrassChord(freqs, duration = 3.2, volume = 0.065, cutoff = 1900, attack = 0.25) {
    if (!this.isInitialized) return;
    const now = this.ctx.currentTime;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(360, now);
    filter.frequency.exponentialRampToValueAtTime(cutoff, now + attack * 1.4);
    filter.frequency.exponentialRampToValueAtTime(Math.max(520, cutoff * 0.48), now + duration);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(volume, now + attack);
    g.gain.exponentialRampToValueAtTime(volume * 0.62, now + Math.min(duration * 0.65, attack + 1.1));
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    filter.connect(g);
    this.route(g, 0.56, 0);

    freqs.forEach((f) => {
      [-4, 4].forEach((d) => {
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now);
        osc.detune.value = d;
        osc.connect(filter);
        osc.start(now);
        osc.stop(now + duration + 0.1);
        this.activeNodes.push(osc);
      });
    });
  }

  /** Warm deep cello / sub-bass anchor */
  playBass(freq, duration = 2.4, volume = 0.16) {
    if (!this.isInitialized) return;
    const now = this.ctx.currentTime;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(volume, now + 0.08);
    g.gain.exponentialRampToValueAtTime(volume * 0.65, now + duration * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 340;
    filt.connect(g);
    this.route(g, 0.25, 0);

    const osc1 = this.ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.value = freq;
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.value = freq * 0.5;
    osc1.connect(filt);
    osc2.connect(filt);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.1);
    osc2.stop(now + duration + 0.1);
    this.activeNodes.push(osc1, osc2);
  }

  /** Emotional cinematic concert grand piano */
  playPiano(freq, duration = 2.4, volume = 0.115, pan = 0) {
    if (!this.isInitialized) return;
    const now = this.ctx.currentTime;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(volume, now + 0.014);
    g.gain.exponentialRampToValueAtTime(volume * 0.34, now + 0.32);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(5400, freq * 7.5), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.35), now + duration * 0.65);

    filter.connect(g);
    this.route(g, 0.58, pan);

    [
      { mult: 1, type: 'triangle', amp: 1.0 },
      { mult: 2, type: 'sine', amp: 0.32 },
      { mult: 3, type: 'sine', amp: 0.12 },
      { mult: 4, type: 'sine', amp: 0.04 },
    ].forEach((p) => {
      const osc = this.ctx.createOscillator();
      osc.type = p.type;
      osc.frequency.setValueAtTime(freq * p.mult, now);
      const pg = this.ctx.createGain();
      pg.gain.value = p.amp;
      osc.connect(pg);
      pg.connect(filter);
      osc.start(now);
      osc.stop(now + duration + 0.08);
      this.activeNodes.push(osc);
    });
  }

  /** Shimmering celestial harp/glockenspiel sparkle */
  playHarpArp(freqs, spacing = 0.085, volume = 0.075, duration = 2.0) {
    freqs.forEach((f, i) => {
      const pan = ((i / Math.max(1, freqs.length - 1)) - 0.5) * 0.85;
      this.at(i * spacing, () => this.playChime(f, duration, volume, pan));
    });
  }

  playChime(freq, duration = 2.4, volume = 0.06, pan = 0) {
    if (!this.isInitialized) return;
    const now = this.ctx.currentTime;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(volume, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    this.route(g, 0.78, pan);

    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    osc1.connect(g);
    osc1.start(now);
    osc1.stop(now + duration + 0.08);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2.003, now);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(volume * 0.25, now);
    og.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.5);
    osc2.connect(og);
    og.connect(this.reverbNode);
    osc2.start(now);
    osc2.stop(now + duration * 0.55);

    this.activeNodes.push(osc1, osc2);
  }

  /** Deep cinematic taiko / timpani hit */
  playTaiko(volume = 0.28, pitchStart = 116, pitchEnd = 36, duration = 1.1) {
    if (!this.isInitialized) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitchStart, now);
    osc.frequency.exponentialRampToValueAtTime(pitchEnd, now + 0.28);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(volume, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    this.route(g, 0.42, 0);
    osc.start(now);
    osc.stop(now + duration + 0.08);

    // Subtle skin slap transient
    if (this.noiseBuffer) {
      const slap = this.ctx.createBufferSource();
      slap.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = 260;
      filt.Q.value = 1.1;
      const sg = this.ctx.createGain();
      sg.gain.setValueAtTime(volume * 0.28, now);
      sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      slap.connect(filt);
      filt.connect(sg);
      this.route(sg, 0.45, 0);
      slap.start(now);
      slap.stop(now + 0.18);
      this.activeNodes.push(slap);
    }
    this.activeNodes.push(osc);
  }

  /** Sweeping cymbal / air riser leading directly into major scene hits */
  playRiser(duration = 2.4, volume = 0.11, startFreq = 180, endFreq = 3200) {
    if (!this.isInitialized || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(startFreq, now);
    filt.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    filt.Q.value = 1.9;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(volume, now + duration * 0.94);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filt);
    filt.connect(g);
    this.route(g, 0.65, 0);
    src.start(now);
    src.stop(now + duration + 0.08);
    this.activeNodes.push(src);
  }

  /** Soft celebratory distant firework pop & golden shimmer */
  playFireworkBurst(volume = 0.1) {
    if (!this.isInitialized || this.isMuted || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(480 + Math.random() * 400, now);
    filt.frequency.exponentialRampToValueAtTime(95, now + 0.65);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(volume * 0.72, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.68);
    src.connect(filt);
    filt.connect(g);
    this.route(g, 0.55, (Math.random() - 0.5) * 0.9);
    src.start(now);
    src.stop(now + 0.72);

    this.playChime(1174 + Math.random() * 900, 0.6, volume * 0.12, (Math.random() - 0.5) * 0.7);
  }

  /** Helper: plays a flowing rhythmic piano pattern across a bar */
  playPianoBar(startSec, notes, spacing = 0.3, vol = 0.1, dur = 1.9) {
    notes.forEach((f, i) => {
      const pan = ((i % 4) - 1.5) * 0.22;
      this.at(startSec + i * spacing, () => this.playPiano(f, dur, vol * (i === 0 ? 1.15 : 0.9), pan));
    });
  }

  // =========================================================================
  // ACT I: SCENES 1 -> 2 -> 3 (EXACTLY SYNCED TO 0.0s - 15.0s + SUSPENSE)
  // =========================================================================
  startExperienceScore() {
    this.init();
    this.clearScheduled();

    // ------------------------------------------------------------------
    // SCENE 1: THE AWAKENING (0.0 - 5.0s) — Mysterious wonder in Bm -> G
    // ------------------------------------------------------------------
    this.at(0.15, () => {
      this.playChime(NOTE.D6, 3.6, 0.07); // Golden seed spark ignites
      this.playStrings([NOTE.B2, NOTE.Fs3, NOTE.D4], 5.4, 0.042, 620, 1.8);
      this.playBass(NOTE.B2 * 0.5, 4.8, 0.12);
    });
    // Emotional fragile piano motif ("WHAT IF...")
    this.playPianoBar(0.75, [NOTE.D4, NOTE.Fs4, NOTE.A4, NOTE.B4, NOTE.D5], 0.38, 0.095, 2.6);

    // 2.1s: Golden staircase materializes out of darkness!
    this.at(2.1, () => {
      this.playRiser(2.7, 0.085, 220, 1900);
      this.playStrings([NOTE.G2, NOTE.D3, NOTE.B3, NOTE.Fs4], 3.4, 0.055, 980, 0.9);
      this.playBass(NOTE.G2, 3.0, 0.14);
      this.playHarpArp([NOTE.G4, NOTE.B4, NOTE.D5, NOTE.Fs5, NOTE.A5], 0.11, 0.052, 2.2);
    });
    this.playPianoBar(3.1, [NOTE.D5, NOTE.A4, NOTE.Fs4, NOTE.E4], 0.44, 0.09, 2.1);

    // ------------------------------------------------------------------
    // SCENE 2: THE INFINITE CORRIDOR (5.0 - 12.0s) — Soaring awe & motion!
    // ------------------------------------------------------------------
    // Bar 1 (5.0s): Dmaj9 entry impact + flying strings
    this.at(5.0, () => {
      this.playTaiko(0.28, 128, 38, 1.4);
      this.playStrings([NOTE.D3, NOTE.A3, NOTE.Cs4, NOTE.E4, NOTE.Fs4], 3.4, 0.068, 1450, 0.55);
      this.playBass(NOTE.D2, 3.2, 0.18);
      this.playChime(NOTE.D6, 2.8, 0.052, -0.35);
    });
    this.playPianoBar(5.0, [NOTE.D4, NOTE.A4, NOTE.E5, NOTE.Fs5, NOTE.E5, NOTE.A4, NOTE.D5, NOTE.A4], 0.3, 0.092, 1.8);

    // Rhythmic taiko pulse propelling the corridor glide
    [5.6, 6.2, 6.8, 7.4, 8.0, 8.6, 9.2, 9.8, 10.4, 11.0].forEach((t, idx) => {
      this.at(t, () => this.playTaiko(idx % 4 === 0 ? 0.2 : 0.1, idx % 2 === 0 ? 92 : 76, 36, 0.65));
    });

    // Bar 2 (7.4s): A6 soaring bridge ("365 DOORS.")
    this.at(7.4, () => {
      this.playStrings([NOTE.A2, NOTE.E3, NOTE.Cs4, NOTE.Fs4], 2.6, 0.072, 1650, 0.4);
      this.playBass(NOTE.A2, 2.4, 0.17);
      this.playHarpArp([NOTE.E5, NOTE.A5, NOTE.Cs6], 0.09, 0.045, 1.8);
    });
    this.playPianoBar(7.4, [NOTE.E4, NOTE.A4, NOTE.Cs5, NOTE.Fs5, NOTE.E5, NOTE.Cs5, NOTE.A4, NOTE.E5], 0.29, 0.095, 1.7);

    // Bar 3 (9.8s): Gmaj7 lifting swell ("365 NEW POSSIBILITIES.")
    this.at(9.8, () => {
      this.playStrings([NOTE.G2, NOTE.D3, NOTE.B3, NOTE.Fs4, NOTE.A4], 2.4, 0.078, 1850, 0.35);
      this.playBass(NOTE.G2, 2.2, 0.18);
      this.playRiser(2.1, 0.078, 260, 2200);
    });
    this.playPianoBar(9.8, [NOTE.G4, NOTE.B4, NOTE.D5, NOTE.Fs5, NOTE.A5, NOTE.Fs5, NOTE.D5], 0.3, 0.098, 1.6);

    // ------------------------------------------------------------------
    // SCENE 3: THE CHOSEN DOOR (12.0 - 15.0s+) — Dramatic halt & heartbeat
    // ------------------------------------------------------------------
    this.at(12.0, () => {
      this.playTaiko(0.32, 108, 32, 1.8);
      this.playStrings([NOTE.B2, NOTE.Fs3, NOTE.A3, NOTE.D4, NOTE.Fs4], 6.8, 0.068, 1180, 0.8);
      this.playBass(NOTE.B2 * 0.5, 6.2, 0.19);
      this.playPiano(NOTE.B4, 3.2, 0.12, 0);
    });
    this.at(12.9, () => this.playPiano(NOTE.D5, 2.6, 0.11, -0.2));
    this.at(13.8, () => this.playPiano(NOTE.Fs5, 2.8, 0.115, 0.2));
    this.at(14.7, () => this.playPiano(NOTE.E5, 3.2, 0.11, 0));

    // Suspenseful cinematic heartbeat while waiting for user click / auto-unlock
    [13.4, 14.3, 15.1, 15.9, 16.6, 17.2, 17.8, 18.3, 18.8].forEach((t, i) => {
      this.at(t, () => this.playTaiko(0.14 + Math.min(0.18, i * 0.022), 84, 32, 0.55));
    });
    this.at(14.5, () => this.playRiser(4.6, 0.088, 160, 2600));
  }

  // =========================================================================
  // ACT II: DOOR OPENING -> SCENE 4 SUNRISE -> SCENE 5 "2027" CLIMAX!
  // Exact relative timing locked to triggerOpenDoor() in src/main.js
  // =========================================================================
  triggerDoorOpenScore() {
    if (!this.isInitialized) return;
    this.clearScheduled();

    // 0.0s: Door handles ignite -> short tense glint
    this.at(0.0, () => {
      this.playChime(NOTE.A5, 1.8, 0.075, -0.2);
      this.playChime(NOTE.Cs6, 1.8, 0.075, 0.2);
      this.playRiser(0.55, 0.1, 320, 2400);
    });

    // 0.48s: Doors swing open physically -> MONUMENTAL SUB-BASS BOOM + GOLDEN CHORD!
    this.at(0.48, () => {
      this.playTaiko(0.42, 134, 30, 2.4);
      this.playBrassChord([NOTE.D3, NOTE.A3, NOTE.D4, NOTE.Fs4, NOTE.A4], 3.2, 0.078, 2200, 0.22);
      this.playStrings([NOTE.D3, NOTE.Fs3, NOTE.A3, NOTE.D4, NOTE.Fs4, NOTE.A4], 3.8, 0.082, 2400, 0.4);
      this.playBass(NOTE.D2, 3.0, 0.22);
      this.playHarpArp([NOTE.D5, NOTE.Fs5, NOTE.A5, NOTE.D6, NOTE.Fs6], 0.075, 0.068, 2.4);
    });

    // 1.55s: Surge through blazing portal flash
    this.at(1.55, () => this.playRiser(1.2, 0.13, 280, 4200));

    // ------------------------------------------------------------------
    // SCENE 4: BEYOND THE DOOR (2.75s - 11.2s rel) — Pure golden sunrise euphoria!
    // ------------------------------------------------------------------
    // 2.75s: Emerging over floating islands (Gmaj9)
    this.at(2.75, () => {
      this.playTaiko(0.28, 118, 36, 1.5);
      this.playStrings([NOTE.G2, NOTE.D3, NOTE.Fs3, NOTE.A3, NOTE.B3, NOTE.D4], 3.2, 0.078, 1950, 0.65);
      this.playBass(NOTE.G2, 2.8, 0.18);
      this.playChime(NOTE.D6, 2.8, 0.055, 0.3);
    });
    // Uplifting flying melody!
    this.playPianoBar(2.85, [NOTE.G4, NOTE.B4, NOTE.D5, NOTE.Fs5, NOTE.G5, NOTE.Fs5, NOTE.D5, NOTE.B4], 0.34, 0.105, 2.0);

    // 5.55s: A major soaring lift across the sky-city citadel
    this.at(5.55, () => {
      this.playStrings([NOTE.A2, NOTE.E3, NOTE.A3, NOTE.Cs4, NOTE.E4, NOTE.A4], 3.0, 0.082, 2150, 0.5);
      this.playBass(NOTE.A2, 2.6, 0.18);
      this.playHarpArp([NOTE.E5, NOTE.A5, NOTE.Cs6, NOTE.E6], 0.085, 0.055, 2.0);
    });
    this.playPianoBar(5.6, [NOTE.E4, NOTE.A4, NOTE.Cs5, NOTE.E5, NOTE.A5, NOTE.Fs5, NOTE.E5, NOTE.Cs5], 0.34, 0.108, 2.0);

    // 8.3s: Building orchestral bridge climbing skyward toward "2027"!
    this.at(8.3, () => {
      this.playStrings([NOTE.B2, NOTE.Fs3, NOTE.B3, NOTE.D4, NOTE.Fs4], 2.9, 0.085, 2400, 0.45);
      this.playBass(NOTE.B2, 2.7, 0.19);
      this.playRiser(2.9, 0.115, 240, 3400);
    });
    this.playPianoBar(8.35, [NOTE.B4, NOTE.D5, NOTE.Fs5, NOTE.A5, NOTE.B5, NOTE.A5, NOTE.Fs5], 0.35, 0.11, 2.0);
    [8.9, 9.5, 10.1, 10.55, 10.88].forEach((t, i) => {
      this.at(t, () => this.playTaiko(0.16 + i * 0.04, 96 + i * 8, 34, 0.7));
    });

    // ------------------------------------------------------------------
    // SCENE 5: COALESCING SWIRL (11.2s - 14.0s rel) -> "2027" CLIMAX (14.0s!)
    // ------------------------------------------------------------------
    this.at(11.2, () => {
      this.playStrings([NOTE.A2, NOTE.E3, NOTE.G3, NOTE.Cs4, NOTE.E4, NOTE.A4], 2.9, 0.088, 2500, 0.5);
      this.playBass(NOTE.A2, 2.7, 0.2);
      this.playRiser(2.78, 0.15, 200, 4400);
      this.playHarpArp([NOTE.A4, NOTE.Cs5, NOTE.E5, NOTE.A5, NOTE.Cs6, NOTE.E6, NOTE.A6], 0.22, 0.052, 2.2);
    });

    // Rapid heartbeat timpani leading straight into the 2027 impact!
    [12.2, 12.7, 13.1, 13.42, 13.7].forEach((t, i) => {
      this.at(t, () => this.playTaiko(0.2 + i * 0.045, 100 + i * 12, 34, 0.6));
    });

    // 14.0s REL: FRAME-ACCURATE "2027" SOLID REVEAL & FIREWORKS CLIMAX!
    this.at(14.0, () => {
      this.playTaiko(0.46, 148, 28, 2.6);
      this.playBrassChord([NOTE.D3, NOTE.A3, NOTE.D4, NOTE.Fs4, NOTE.A4, NOTE.D5], 4.2, 0.095, 2800, 0.18);
      this.playStrings([NOTE.D3, NOTE.Fs3, NOTE.A3, NOTE.D4, NOTE.Fs4, NOTE.A4, NOTE.D5], 4.8, 0.095, 2900, 0.35);
      this.playBass(NOTE.D2, 3.8, 0.24);
      this.playHarpArp([NOTE.D5, NOTE.Fs5, NOTE.A5, NOTE.D6, NOTE.Fs6, NOTE.A6], 0.068, 0.072, 2.8);
    });

    // Triumphant celebratory fanfare melody synced with "HAPPY NEW YEAR"
    const climaxMelody = [
      [14.3, NOTE.D5, 1.4],
      [14.85, NOTE.Fs5, 1.3],
      [15.4, NOTE.A5, 2.0],
      [16.25, NOTE.B5, 1.6],
      [16.85, NOTE.A5, 1.4],
      [17.45, NOTE.Fs5, 2.2],
    ];
    climaxMelody.forEach(([t, f, d]) => {
      this.at(t, () => {
        this.playPiano(f, d + 0.8, 0.125, 0.12);
        this.playChime(f, d + 1.2, 0.048, -0.18);
      });
    });

    // 16.4s rel: Grand uplifting Gmaj9 resolution ("365 DOORS. 365 CHANCES.")
    this.at(16.4, () => {
      this.playTaiko(0.28, 114, 34, 1.6);
      this.playStrings([NOTE.G2, NOTE.D3, NOTE.Fs3, NOTE.B3, NOTE.D4, NOTE.A4], 3.8, 0.08, 2200, 0.65);
      this.playBrassChord([NOTE.G2, NOTE.D3, NOTE.B3, NOTE.D4], 3.0, 0.062, 1850, 0.45);
      this.playBass(NOTE.G2, 3.2, 0.2);
    });

    // 18.8s rel: Heartfelt golden piano afterglow for "PRIYANSHU SINGHA ✨"
    this.at(18.8, () => {
      this.playStrings([NOTE.D3, NOTE.A3, NOTE.Cs4, NOTE.Fs4, NOTE.A4], 7.5, 0.065, 1450, 1.3);
      this.playBass(NOTE.D2, 6.2, 0.16);
      this.playHarpArp([NOTE.Fs5, NOTE.A5, NOTE.D6, NOTE.Fs6], 0.16, 0.052, 3.4);
    });
    this.playPianoBar(19.0, [NOTE.D4, NOTE.A4, NOTE.Fs5, NOTE.E5, NOTE.D5, NOTE.A4, NOTE.Fs4], 0.62, 0.095, 3.2);

    // 23.6s rel: Peaceful starry coda fading softly into eternity
    this.at(23.6, () => {
      this.playStrings([NOTE.G2, NOTE.D3, NOTE.A3, NOTE.B3, NOTE.Fs4], 6.5, 0.05, 1080, 1.6);
      this.playPiano(NOTE.D5, 4.5, 0.09, 0);
    });
    this.at(26.4, () => {
      this.playStrings([NOTE.D3, NOTE.A3, NOTE.D4, NOTE.Fs4], 8.0, 0.042, 880, 1.8);
      this.playChime(NOTE.D6, 5.2, 0.045, 0);
    });
  }

  // Triggered separately in main.js? Kept no-op safe so score stays single-source beat-locked
  triggerFinaleClimaxScore() {
    // All Scene 5 climax cues are already precisely scheduled relative to Door Open in triggerDoorOpenScore()
  }

  dispose() {
    this.clearScheduled();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
