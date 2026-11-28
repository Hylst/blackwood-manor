// ═══════════════════════════════════════════
// MOTEUR AUDIO AVANCÉ - MANOIR RAVENSHOLLOW
// ═══════════════════════════════════════════

type RoomId = 'attic' | 'master' | 'nursery' | 'hallway' | 'library' | 'dining' | 'kitchen' | 'basement';

export class HauntedAudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private reverb: ConvolverNode | null = null;
  private dryGain: GainNode | null = null;
  private wetGain: GainNode | null = null;
  private delay: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;
  private delayGain: GainNode | null = null;
  private isPlaying = false;
  private currentRoom: RoomId | null = null;
  private musicNodes: AudioNode[] = [];
  private musicGain: GainNode | null = null;
  private ambienceLoop: number | null = null;
  private heartBeatLoop: number | null = null;
  private roomTimers: number[] = [];

  private getCtx() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.4;

      // Reverb
      this.reverb = this.ctx.createConvolver();
      this.reverb.buffer = this.createImpulseResponse(3.5, 2.5);
      this.dryGain = this.ctx.createGain();
      this.wetGain = this.ctx.createGain();
      this.dryGain.gain.value = 0.7;
      this.wetGain.gain.value = 0.3;
      this.dryGain.connect(this.master);
      this.reverb.connect(this.wetGain).connect(this.master);

      // A small feedback delay gives every hit a haunted tail without needing audio files.
      this.delay = this.ctx.createDelay(1.5);
      this.delay.delayTime.value = 0.42;
      this.delayFeedback = this.ctx.createGain();
      this.delayFeedback.gain.value = 0.22;
      this.delayGain = this.ctx.createGain();
      this.delayGain.gain.value = 0.1;
      this.delay.connect(this.delayFeedback).connect(this.delay);
      this.delay.connect(this.delayGain).connect(this.master);

      this.master.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private createImpulseResponse(duration: number, decay: number): AudioBuffer {
    const ctx = this.getCtx();
    const rate = ctx.sampleRate;
    const length = rate * duration;
    const impulse = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
      }
    }
    return impulse;
  }

  private connectFX(node: AudioNode): { stop(): void } {
    node.connect(this.dryGain!);
    node.connect(this.reverb!);
    node.connect(this.delay!);
    return {
      stop: () => { try { (node as any).stop?.(); } catch {} }
    };
  }

  private schedule(callback: () => void, delay: number) {
    const id = window.setTimeout(callback, delay);
    this.roomTimers.push(id);
    return id;
  }

  setVolume(v: number) {
    if (this.master) this.master.gain.value = Math.max(0, Math.min(1, v));
  }

  // ═══════════════════════════════════════════
  // AMBIANCE CONTINUE AVEC MUSIQUE PROCÉDURALE
  // ═══════════════════════════════════════════
  start(room: RoomId) {
    if (this.isPlaying) this.stop();
    this.isPlaying = true;
    this.currentRoom = room;

    const ctx = this.getCtx();
    const now = ctx.currentTime;

    // Base drone layer
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0;
    droneGain.gain.linearRampToValueAtTime(0.03, now + 3);
    this.musicGain = droneGain;

    // Dissonant minor chord per room
    const roomChords: Record<RoomId, number[]> = {
      attic: [55, 65.4, 82.4],           // A minor add9 tension
      master: [48.9, 61.7, 73.4, 92.5],  // C#m dark
      nursery: [65.4, 77.8, 98, 130.8],  // high eerie
      hallway: [41.2, 51.9, 61.7],       // E deep
      library: [43.7, 55, 82.4, 110],    // low drone minor
      dining: [36.7, 55, 65.4, 87.3],   // D minor
      kitchen: [49, 61.7, 73.4],        // meat cleaver
      basement: [27.5, 32.7, 41.2, 55], // lowest, darkest
    };

    const chord = roomChords[room];

    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = i === 0 ? 'sawtooth' : 'sine';
      osc.frequency.value = freq;
      oscGain.gain.value = 0.04 / (i + 1);

      // Slow LFO per voice
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.03 + i * 0.02;
      lfoGain.gain.value = 0.5 + i * 0.3;
      lfo.connect(lfoGain).connect(osc.frequency);
      lfo.start();

      osc.connect(oscGain).connect(droneGain);
      osc.start();
      this.musicNodes.push(osc, oscGain, lfo, lfoGain);
    });

    // LPF for warmth
    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 400;
    lpf.Q.value = 2;
    droneGain.connect(lpf);
    lpf.connect(this.dryGain!);
    lpf.connect(this.reverb!);
    this.musicNodes.push(lpf);

    // Wind noise
    const windBuf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const windData = windBuf.getChannelData(0);
    for (let i = 0; i < windData.length; i++) windData[i] = (Math.random() * 2 - 1);
    const wind = ctx.createBufferSource();
    wind.buffer = windBuf;
    wind.loop = true;
    const windBpf = ctx.createBiquadFilter();
    windBpf.type = 'bandpass';
    windBpf.frequency.value = 250;
    windBpf.Q.value = 0.6;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.015;
    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.07;
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 100;
    windLfo.connect(windLfoGain).connect(windBpf.frequency);
    windLfo.start();
    wind.connect(windBpf).connect(windGain).connect(this.master!);
    wind.start();
    this.musicNodes.push(wind, windBpf, windGain, windLfo, windLfoGain);

    // Connect drone to master
    droneGain.connect(this.dryGain!);

    // Random ambient events
    this.scheduleAmbientEvents(room);
  }

  private scheduleAmbientEvents(room: RoomId) {
    const creak = () => {
      if (!this.isPlaying || this.currentRoom !== room) return;
      this.playCreak();
      const delay = 6000 + Math.random() * 18000;
      this.schedule(creak, delay);
    };
    creak();

    // Room-specific events
    if (room === 'attic') {
      const floorboard = () => {
        if (!this.isPlaying || this.currentRoom !== room) return;
        this.playFootstep();
        this.schedule(floorboard, 3000 + Math.random() * 6000);
      };
      floorboard();
    }
    if (room === 'nursery' || room === 'hallway') {
      const musicBox = () => {
        if (!this.isPlaying || this.currentRoom !== room) return;
        this.playMusicBoxChime();
        this.schedule(musicBox, 8000 + Math.random() * 12000);
      };
      musicBox();
    }
    if (room === 'library') {
      const pageTurn = () => {
        if (!this.isPlaying || this.currentRoom !== room) return;
        this.playPageTurn();
        this.schedule(pageTurn, 5000 + Math.random() * 8000);
      };
      pageTurn();
    }
    if (room === 'dining') {
      const glass = () => {
        if (!this.isPlaying || this.currentRoom !== room) return;
        this.playGlassTink();
        this.schedule(glass, 7000 + Math.random() * 10000);
      };
      glass();
    }
    if (room === 'kitchen') {
      const knife = () => {
        if (!this.isPlaying || this.currentRoom !== room) return;
        this.playMetalScrape();
        this.schedule(knife, 10000 + Math.random() * 15000);
      };
      knife();
    }
    if (room === 'basement') {
      const chain = () => {
        if (!this.isPlaying || this.currentRoom !== room) return;
        this.playChainRattle();
        this.schedule(chain, 4000 + Math.random() * 9000);
      };
      chain();
      const drip = () => {
        if (!this.isPlaying || this.currentRoom !== room) return;
        this.playWaterDrip();
        this.schedule(drip, 2000 + Math.random() * 4000);
      };
      drip();
    }

    this.scheduleMusicalMotif(room);
  }

  private scheduleMusicalMotif(room: RoomId) {
    const play = () => {
      if (!this.isPlaying || this.currentRoom !== room) return;
      const ctx = this.getCtx();
      const now = ctx.currentTime;
      const roots: Record<RoomId, number> = {
        attic: 220,
        master: 184.99,
        nursery: 261.63,
        hallway: 164.81,
        library: 196,
        dining: 146.83,
        kitchen: 233.08,
        basement: 110,
      };
      const patterns: Record<RoomId, number[]> = {
        attic: [0, 7, 10, 14, 10, 7],
        master: [0, 3, 7, 11, 7, 3],
        nursery: [12, 15, 19, 15, 12, 10, 7],
        hallway: [0, 5, 7, 12, 7, 5],
        library: [0, 2, 7, 9, 14, 9, 7],
        dining: [0, 3, 8, 10, 8, 3],
        kitchen: [0, 1, 6, 7, 6, 1],
        basement: [-12, 0, 1, 6, 1, 0],
      };
      patterns[room].forEach((semi, i) => {
        const freq = roots[room] * Math.pow(2, semi / 12);
        this.playMotifNote(freq, now + i * (room === 'nursery' ? 0.22 : 0.28), room);
      });
      this.schedule(play, 7000 + Math.random() * 9000);
    };
    this.schedule(play, 1600 + Math.random() * 2500);
  }

  private playMotifNote(freq: number, start: number, room: RoomId) {
    const ctx = this.getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    osc.type = room === 'nursery' ? 'sine' : room === 'basement' ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(freq, start);
    osc.detune.setValueAtTime((Math.random() - 0.5) * 9, start);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(room === 'basement' ? 550 : 1800, start);
    filter.Q.value = 4;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(room === 'basement' ? 0.035 : 0.025, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + (room === 'nursery' ? 1.3 : 0.9));
    osc.connect(filter).connect(gain);
    this.connectFX(gain);
    osc.start(start);
    osc.stop(start + 1.4);
  }

  // ═══════════════════════════════════════════
  // SOUND EFFECTS
  // ═══════════════════════════════════════════

  playCreak() {
    const ctx = this.getCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    const base = 35 + Math.random() * 90;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.3 + 8, now + 0.6 + Math.random() * 0.6);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 300 + Math.random() * 200;
    filter.Q.value = 3;
    osc.connect(filter).connect(gain);
    this.connectFX(gain);
    osc.start(now);
    osc.stop(now + 1);
  }

  playFootstep() {
    const ctx = this.getCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(70 + Math.random() * 30, now);
    osc.frequency.exponentialRampToValueAtTime(25, now + 0.08);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    this.connectFX(gain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playDoorSlam() {
    const ctx = this.getCtx();
    const now = ctx.currentTime;

    // Impact
    const impact = ctx.createOscillator();
    const impactGain = ctx.createGain();
    impact.type = 'square';
    impact.frequency.setValueAtTime(55, now);
    impact.frequency.exponentialRampToValueAtTime(18, now + 0.4);
    impactGain.gain.setValueAtTime(0.2, now);
    impactGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    const iLpf = ctx.createBiquadFilter();
    iLpf.type = 'lowpass'; iLpf.frequency.value = 180;
    impact.connect(iLpf).connect(impactGain);
    this.connectFX(impactGain);
    impact.start(now);
    impact.stop(now + 0.7);

    // Impact noise
    const bufSize = ctx.sampleRate * 0.2;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.04));
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const nGain = ctx.createGain();
    nGain.gain.value = 0.12;
    noise.connect(nGain);
    this.connectFX(nGain);
    noise.start(now);

    // Long reverb tail
    const tail = ctx.createOscillator();
    const tGain = ctx.createGain();
    tail.type = 'sine';
    tail.frequency.value = 25;
    tGain.gain.setValueAtTime(0, now + 0.1);
    tGain.gain.linearRampToValueAtTime(0.06, now + 0.2);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 2);
    tail.connect(tGain);
    this.connectFX(tGain);
    tail.start(now + 0.1);
    tail.stop(now + 2.1);
  }

  playPageTurn() {
    const ctx = this.getCtx();
    const now = ctx.currentTime;
    const bufSize = ctx.sampleRate * 0.5;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const t = i / ctx.sampleRate;
      data[i] = (Math.random() * 2 - 1) * Math.exp(-t * 5) * (0.8 + Math.sin(t * 800) * 0.3) * (0.5 + Math.random() * 0.5);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bpf = ctx.createBiquadFilter();
    bpf.type = 'bandpass';
    bpf.frequency.value = 1800 + Math.random() * 1500;
    bpf.Q.value = 1.5;
    const g = ctx.createGain();
    g.gain.value = 0.1;
    src.connect(bpf).connect(g);
    this.connectFX(g);
    src.start(now);
  }

  playGlassTink() {
    const ctx = this.getCtx();
    const now = ctx.currentTime;
    [2000, 3100, 4200].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq * (1 + (Math.random() - 0.5) * 0.02);
      g.gain.setValueAtTime(0, now + i * 0.03);
      g.gain.linearRampToValueAtTime(0.04, now + i * 0.03 + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.03 + 1.5);
      osc.connect(g);
      this.connectFX(g);
      osc.start(now + i * 0.03);
      osc.stop(now + i * 0.03 + 1.6);
    });
  }

  playMetalScrape() {
    const ctx = this.getCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(800, now);
    osc.frequency.linearRampToValueAtTime(400, now + 0.4);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 3000;
    filt.Q.value = 8;
    osc.connect(filt).connect(g);
    this.connectFX(g);
    osc.start(now);
    osc.stop(now + 0.6);
  }

  playChainRattle() {
    const ctx = this.getCtx();
    const now = ctx.currentTime;
    for (let i = 0; i < 6; i++) {
      const t = now + i * 0.08 + Math.random() * 0.05;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(200 + Math.random() * 400, t);
      osc.frequency.exponentialRampToValueAtTime(50 + Math.random() * 50, t + 0.1);
      g.gain.setValueAtTime(0.02 + Math.random() * 0.02, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass'; filt.frequency.value = 1000;
      osc.connect(filt).connect(g);
      this.connectFX(g);
      osc.start(t);
      osc.stop(t + 0.15);
    }
  }

  playWaterDrip() {
    const ctx = this.getCtx();
    const now = ctx.currentTime;
    // Bubble
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800 + Math.random() * 400, now);
    osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
    g.gain.setValueAtTime(0.03, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(g);
    this.connectFX(g);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playMusicBoxChime() {
    const ctx = this.getCtx();
    const now = ctx.currentTime;
    // Simple nursery melody in minor key
    const notes = [0, 3, 5, 7, 8, 7, 5, 3];
    const baseFreq = 523.25;
    notes.forEach((semi, i) => {
      const t = now + i * 0.3;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = baseFreq * Math.pow(2, semi / 12);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.03, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0005, t + 0.8);
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 4000;
      osc.connect(filt).connect(g);
      this.connectFX(g);
      osc.start(t);
      osc.stop(t + 0.9);
    });
  }

  playGhostWhisper() {
    const ctx = this.getCtx();
    const now = ctx.currentTime;

    // Layered whisper
    const bufSize = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.9));
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const merge = ctx.createGain();
    [300, 2200, 3400].forEach(freq => {
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 7;
      const g = ctx.createGain();
      g.gain.value = freq === 300 ? 0.08 : 0.04;
      src.connect(f).connect(g).connect(merge);
    });

    const whisperGain = ctx.createGain();
    whisperGain.gain.setValueAtTime(0, now);
    whisperGain.gain.linearRampToValueAtTime(0.15, now + 0.5);
    whisperGain.gain.linearRampToValueAtTime(0.15, now + 1.8);
    whisperGain.gain.exponentialRampToValueAtTime(0.001, now + 2.8);

    merge.connect(whisperGain);
    this.connectFX(whisperGain);
    src.start(now);

    // Ghostly tone underneath
    const tone = ctx.createOscillator();
    const tg = ctx.createGain();
    tone.type = 'sine';
    tone.frequency.value = 180 + Math.random() * 80;
    tg.gain.setValueAtTime(0, now + 0.2);
    tg.gain.linearRampToValueAtTime(0.03, now + 0.5);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 2.5);
    tone.connect(tg);
    this.connectFX(tg);
    tone.start(now + 0.2);
    tone.stop(now + 2.6);
  }

  playHeartbeat() {
    const ctx = this.getCtx();
    const now = ctx.currentTime;
    const beats = [0, 0.3, 0.6, 0.9];
    beats.forEach(beat => {
      const t = now + beat;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(45, t);
      osc.frequency.exponentialRampToValueAtTime(12, t + 0.12);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(beat % 3 === 0 ? 0.18 : 0.12, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass'; filt.frequency.value = 50;
      osc.connect(filt).connect(g);
      this.connectFX(g);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  playThunder() {
    const ctx = this.getCtx();
    const now = ctx.currentTime;

    // Deep rumble
    const rumble = ctx.createOscillator();
    const rg = ctx.createGain();
    rumble.type = 'sawtooth';
    rumble.frequency.value = 25;
    rg.gain.setValueAtTime(0.2, now);
    rg.gain.linearRampToValueAtTime(0.3, now + 0.15);
    rg.gain.exponentialRampToValueAtTime(0.001, now + 3);
    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass'; lpf.frequency.value = 80; lpf.Q.value = 3;
    rumble.connect(lpf).connect(rg);
    this.connectFX(rg);
    rumble.start(now);
    rumble.stop(now + 3.1);

    // Crack
    const bufSize = ctx.sampleRate * 0.4;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.06));
    const crack = ctx.createBufferSource();
    crack.buffer = buf;
    const cg = ctx.createGain();
    cg.gain.value = 0.18;
    const cf = ctx.createBiquadFilter();
    cf.type = 'highpass'; cf.frequency.value = 2000;
    crack.connect(cf).connect(cg);
    this.connectFX(cg);
    crack.start(now);

    // Mid rumble
    const mid = ctx.createOscillator();
    const mg = ctx.createGain();
    mid.type = 'square';
    mid.frequency.setValueAtTime(80, now);
    mid.frequency.exponentialRampToValueAtTime(30, now + 0.8);
    mg.gain.setValueAtTime(0.1, now);
    mg.gain.exponentialRampToValueAtTime(0.001, now + 1);
    mid.connect(mg);
    this.connectFX(mg);
    mid.start(now);
    mid.stop(now + 1.1);
  }

  playHoverTick(roomId: RoomId) {
    const ctx = this.getCtx();
    const now = ctx.currentTime;
    const roots: Record<RoomId, number> = {
      attic: 880,
      master: 739.99,
      nursery: 1046.5,
      hallway: 659.25,
      library: 784,
      dining: 587.33,
      kitchen: 932.33,
      basement: 440,
    };
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(roots[roomId] * (0.98 + Math.random() * 0.04), now);
    filter.type = 'bandpass';
    filter.frequency.value = roots[roomId];
    filter.Q.value = 8;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.025, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(filter).connect(gain);
    this.connectFX(gain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  playSpectralSurge(intensity = 1) {
    const ctx = this.getCtx();
    const now = ctx.currentTime;
    const layers = Math.max(3, Math.min(8, Math.floor(3 + intensity * 5)));
    for (let i = 0; i < layers; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const start = now + i * 0.035;
      osc.type = i % 2 ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(80 + Math.random() * 220, start);
      osc.frequency.exponentialRampToValueAtTime(500 + Math.random() * 1200, start + 0.45 + Math.random() * 0.3);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(600 + Math.random() * 1600, start);
      filter.Q.value = 3 + Math.random() * 5;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.035 * intensity, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.8);
      osc.connect(filter).connect(gain);
      this.connectFX(gain);
      osc.start(start);
      osc.stop(start + 0.9);
    }

    // A breath of noise fills the surge like air being sucked from the room.
    const bufSize = ctx.sampleRate * 0.55;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const t = i / bufSize;
      data[i] = (Math.random() * 2 - 1) * Math.sin(t * Math.PI) * 0.35;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const ng = ctx.createGain();
    const nf = ctx.createBiquadFilter();
    nf.type = 'highpass';
    nf.frequency.value = 900;
    ng.gain.value = 0.08 * intensity;
    noise.connect(nf).connect(ng);
    this.connectFX(ng);
    noise.start(now);
  }

  playRoomTransition(activity: number, roomId: RoomId) {
    const ctx = this.getCtx();
    const now = ctx.currentTime;

    // Dramatic entrance - deeper than door slam
    const impact = ctx.createOscillator();
    const ig = ctx.createGain();
    impact.type = 'sine';
    const base = 30 + activity * 0.5;
    impact.frequency.setValueAtTime(base, now);
    impact.frequency.exponentialRampToValueAtTime(15, now + 0.5);
    ig.gain.setValueAtTime(0.25, now);
    ig.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    impact.connect(ig);
    this.connectFX(ig);
    impact.start(now);
    impact.stop(now + 0.8);

    // Screech for high activity
    if (activity > 70) {
      const screech = ctx.createOscillator();
      const sg = ctx.createGain();
      screech.type = 'sawtooth';
      screech.frequency.setValueAtTime(1200 + Math.random() * 600, now);
      screech.frequency.exponentialRampToValueAtTime(300, now + 0.5);
      sg.gain.setValueAtTime(0.04, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      screech.connect(sg);
      this.connectFX(sg);
      screech.start(now);
      screech.stop(now + 0.7);
    }

    // Special room sounds
    if (roomId === 'basement') this.playChainRattle();
    if (roomId === 'dining') this.playGlassTink();
    if (roomId === 'library') this.playPageTurn();
    if (roomId === 'kitchen') this.playMetalScrape();
    if (roomId === 'nursery') this.playMusicBoxChime();
    if (roomId === 'attic') {
      // Wood creak sequence
      [0.1, 0.4, 0.7].forEach(d => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.value = 60 + Math.random() * 40;
        g.gain.setValueAtTime(0.04, now + d);
        g.gain.exponentialRampToValueAtTime(0.001, now + d + 0.3);
        o.connect(g);
        this.connectFX(g);
        o.start(now + d);
        o.stop(now + d + 0.4);
      });
    }
  }

  stop() {
    this.isPlaying = false;
    if (this.ambienceLoop) { clearTimeout(this.ambienceLoop); this.ambienceLoop = null; }
    if (this.heartBeatLoop) { clearInterval(this.heartBeatLoop); this.heartBeatLoop = null; }
    this.roomTimers.forEach(id => window.clearTimeout(id));
    this.roomTimers = [];
    try {
      this.musicNodes.forEach(n => { try { (n as any).stop?.(); } catch {} try { (n as any).disconnect?.(); } catch {} });
    } catch {}
    this.musicNodes = [];
    if (this.musicGain) {
      try { this.musicGain.disconnect(); } catch {}
      this.musicGain = null;
    }
    this.currentRoom = null;
  }
}

export const audioEngine = new HauntedAudioEngine();
