import * as THREE from 'three';

export class SpatialAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private droneOsc: OscillatorNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;
  private heartbeatTimer = 0;
  private noiseBuffer: AudioBuffer | null = null;
  private volume = 0.7;
  private nightmare = false;
  private unlocked = false;

  public unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.22;
      this.musicGain.connect(this.masterGain);

      this.noiseBuffer = this.buildNoiseBuffer(1.5);
      this.startAmbientDrone();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
  }

  public setConfig(volume: number, nightmare: boolean) {
    this.volume = volume;
    this.nightmare = nightmare;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.05);
    }
    if (this.droneOsc && this.ctx) {
      this.droneOsc.frequency.setTargetAtTime(nightmare ? 42 : 55, this.ctx.currentTime, 0.2);
    }
  }

  public updateListener(pos: THREE.Vector3, forward: THREE.Vector3, up: THREE.Vector3) {
    if (!this.ctx || !this.unlocked) return;
    const l = this.ctx.listener;
    if (l.positionX) {
      l.positionX.value = pos.x;
      l.positionY.value = pos.y;
      l.positionZ.value = pos.z;
      l.forwardX.value = forward.x;
      l.forwardY.value = forward.y;
      l.forwardZ.value = forward.z;
      l.upX.value = up.x;
      l.upY.value = up.y;
      l.upZ.value = up.z;
    }
  }

  public updateChaseHeartbeat(dt: number, isChased: boolean, grannyDist: number) {
    if (!this.ctx || !this.unlocked || !this.musicGain) return;
    if (isChased || grannyDist < 10) {
      const rate = isChased ? 0.42 : Math.max(0.45, grannyDist * 0.085);
      this.heartbeatTimer += dt;
      if (this.heartbeatTimer >= rate) {
        this.heartbeatTimer = 0;
        this.playHeartbeat(isChased ? 0.5 : 0.25);
      }
      if (this.droneFilter) {
        this.droneFilter.frequency.setTargetAtTime(isChased ? 420 : 220, this.ctx.currentTime, 0.15);
      }
    } else if (this.droneFilter) {
      this.droneFilter.frequency.setTargetAtTime(120, this.ctx.currentTime, 0.3);
    }
  }

  private buildNoiseBuffer(seconds: number): AudioBuffer {
    const sr = this.ctx!.sampleRate;
    const buf = this.ctx!.createBuffer(1, sr * seconds, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  private startAmbientDrone() {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = this.nightmare ? 42 : 55;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 120;

    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.18;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 25;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    osc.connect(filter);
    filter.connect(this.musicGain);
    osc.start();
    lfo.start();
    this.droneOsc = osc;
    this.droneFilter = filter;
  }

  private createSpatialNode(worldPos?: THREE.Vector3): AudioNode {
    if (!this.ctx || !this.masterGain) throw new Error('Audio not initialized');
    if (!worldPos) return this.masterGain;
    const panner = this.ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 2.0;
    panner.maxDistance = 32.0;
    panner.rolloffFactor = 1.45;
    panner.positionX.value = worldPos.x;
    panner.positionY.value = worldPos.y;
    panner.positionZ.value = worldPos.z;
    panner.connect(this.masterGain);
    return panner;
  }

  private playHeartbeat(gainAmt: number) {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(64, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.16);
    g.gain.setValueAtTime(gainAmt, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.24);
  }

  public playDayIntro() {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(92, t);
    osc.frequency.exponentialRampToValueAtTime(28, t + 1.4);
    g.gain.setValueAtTime(0.65, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.6);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 1.65);
  }

  public playFootstep(worldPos: THREE.Vector3 | undefined, isGranny: boolean, inWater = false) {
    if (!this.ctx || !this.noiseBuffer || !this.unlocked) return;
    const t = this.ctx.currentTime;
    const dest = this.createSpatialNode(worldPos);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = inWater ? 'bandpass' : 'lowpass';
    filter.frequency.value = inWater ? 950 : isGranny ? 210 : 340;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(isGranny ? 0.52 : 0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (inWater ? 0.22 : 0.12));

    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start(t);
    src.stop(t + 0.25);
  }

  public playCreak(worldPos?: THREE.Vector3) {
    if (!this.ctx || !this.unlocked) return;
    const t = this.ctx.currentTime;
    const dest = this.createSpatialNode(worldPos);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(165, t);
    osc.frequency.linearRampToValueAtTime(125, t + 0.2);
    osc.frequency.linearRampToValueAtTime(195, t + 0.42);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 340;
    f.Q.value = 4;
    g.gain.setValueAtTime(0.28, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    osc.connect(f);
    f.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + 0.46);
  }

  public playDoor(open: boolean, worldPos?: THREE.Vector3) {
    if (!this.ctx || !this.unlocked) return;
    const t = this.ctx.currentTime;
    const dest = this.createSpatialNode(worldPos);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(open ? 190 : 250, t);
    osc.frequency.exponentialRampToValueAtTime(open ? 290 : 120, t + 0.32);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 420;
    g.gain.setValueAtTime(0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    osc.connect(f);
    f.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + 0.36);
  }

  public playDrop(noiseLevel: 'low' | 'medium' | 'high', worldPos?: THREE.Vector3, isGlass = false) {
    if (!this.ctx || !this.noiseBuffer || !this.unlocked) return;
    const t = this.ctx.currentTime;
    const dest = this.createSpatialNode(worldPos);

    if (isGlass) {
      for (let i = 0; i < 4; i++) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = 1800 + i * 740 + Math.random() * 400;
        g.gain.setValueAtTime(0.24, t + i * 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.25 + i * 0.04);
        osc.connect(g);
        g.connect(dest);
        osc.start(t + i * 0.03);
        osc.stop(t + 0.32);
      }
      return;
    }

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    const baseF = noiseLevel === 'high' ? 140 : noiseLevel === 'medium' ? 220 : 320;
    osc.frequency.setValueAtTime(baseF, t);
    osc.frequency.exponentialRampToValueAtTime(55, t + 0.14);
    g.gain.setValueAtTime(noiseLevel === 'high' ? 0.55 : noiseLevel === 'medium' ? 0.35 : 0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + 0.18);
  }

  public playLockUnlock(worldPos?: THREE.Vector3) {
    if (!this.ctx || !this.unlocked) return;
    const t = this.ctx.currentTime;
    const dest = this.createSpatialNode(worldPos);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(720, t);
    osc.frequency.setValueAtTime(980, t + 0.06);
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + 0.18);
  }

  public playShotgun() {
    if (!this.ctx || !this.noiseBuffer || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(2400, t);
    f.frequency.exponentialRampToValueAtTime(160, t + 0.65);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.95, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
    src.connect(f);
    f.connect(g);
    g.connect(this.masterGain);
    src.start(t);
    src.stop(t + 0.75);
  }

  public playCrossbow() {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.12);
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  public playBearTrapSnap(worldPos?: THREE.Vector3) {
    if (!this.ctx || !this.noiseBuffer || !this.unlocked) return;
    const t = this.ctx.currentTime;
    const dest = this.createSpatialNode(worldPos);
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 1100;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.75, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    src.connect(f);
    f.connect(g);
    g.connect(dest);
    src.start(t);
    src.stop(t + 0.2);
  }

  public playChaseStinger() {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    [520, 554, 740].forEach((freq) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.linearRampToValueAtTime(freq * 1.12, t + 0.4);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  public playGrannyVoice(kind: 'see_you' | 'where' | 'attack', worldPos?: THREE.Vector3) {
    if (!this.ctx || !this.unlocked) return;
    const t = this.ctx.currentTime;
    const dest = this.createSpatialNode(worldPos);
    const osc = this.ctx.createOscillator();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc.type = 'sawtooth';
    f.type = 'bandpass';
    f.Q.value = 5.5;

    if (kind === 'attack') {
      osc.frequency.setValueAtTime(280, t);
      osc.frequency.exponentialRampToValueAtTime(640, t + 0.25);
      f.frequency.setValueAtTime(1100, t);
      g.gain.setValueAtTime(0.65, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(f);
      f.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 0.58);
      return;
    }

    const base = kind === 'see_you' ? 190 : 145;
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.linearRampToValueAtTime(base * 0.85, t + 0.5);
    f.frequency.setValueAtTime(kind === 'see_you' ? 780 : 620, t);
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
    osc.connect(f);
    f.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + 0.62);
  }

  public playCarEngine(rev = false) {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(rev ? 68 : 48, t);
    osc.frequency.linearRampToValueAtTime(rev ? 135 : 58, t + 0.45);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 280;
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    osc.connect(f);
    f.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.58);
  }

  public playBellAlarm(worldPos?: THREE.Vector3) {
    if (!this.ctx || !this.unlocked) return;
    const t = this.ctx.currentTime;
    const dest = this.createSpatialNode(worldPos);
    for (let i = 0; i < 4; i++) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = i % 2 === 0 ? 1240 : 1480;
      g.gain.setValueAtTime(0.28, t + i * 0.14);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.14 + 0.12);
      osc.connect(g);
      g.connect(dest);
      osc.start(t + i * 0.14);
      osc.stop(t + i * 0.14 + 0.13);
    }
  }

  public dispose() {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
