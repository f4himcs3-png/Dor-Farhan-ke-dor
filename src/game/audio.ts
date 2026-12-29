import * as THREE from 'three';
import { RoomKind } from './types';

export type VoiceClipKey =
  | 'ammu_start'
  | 'ammu_close'
  | 'ammu_caught'
  | 'farhan_start'
  | 'farhan_stumble'
  | 'farhan_caught';

const VOICE_CLIP_URLS: Record<VoiceClipKey, string> = {
  ammu_start: './assets/aistudio/ammu_start.mp3_be5faab0.wav',
  ammu_close: './assets/aistudio/ammu_close.mp3_b292f5a3.wav',
  ammu_caught: './assets/aistudio/ammu_caught.mp3_452bfc18.wav',
  farhan_start: './assets/aistudio/farhan_start.mp3_8035c31c.wav',
  farhan_stumble: './assets/aistudio/farhan_stumble.mp3_3b333fb0.wav',
  farhan_caught: './assets/aistudio/farhan_caught.mp3_012fec45.wav',
};

const VOICE_COOLDOWNS_MS: Record<VoiceClipKey, number> = {
  ammu_start: 15000,
  ammu_close: 6500,
  ammu_caught: 2500,
  farhan_start: 3500,
  farhan_stumble: 2200,
  farhan_caught: 2500,
};

const AMMU_START_CLOSE_MIN_GAP_MS = 15000;

/**
 * Pure Web Audio API + Three.js PositionalAudio synthesizer for "Chase the Farhan",
 * enhanced with pre-fetched Bangla character voice clips, cooldown/anti-overlap
 * guards, spatial routing for Ammu, and clean synthesized fallbacks if any clip fails.
 */
export class SoundEngine {
  private listener: THREE.AudioListener | null = null;
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientSource: AudioBufferSourceNode | null = null;
  private farhanVoiceGain: GainNode | null = null;
  private farhanVoiceSource: AudioBufferSourceNode | null = null;
  private farhanVoicePlayingUntil = 0;
  private ammuVoicePlayingUntil = 0;

  // Spatial Three.js PositionalAudio attached directly to Ammu's 3D root
  private ammuVoicePos: THREE.PositionalAudio | null = null;
  private ammuStepPos: THREE.PositionalAudio | null = null;
  private ammuStepFilter: BiquadFilterNode | null = null;
  private ammuShoutBuf: AudioBuffer | null = null;
  private ammuStepBufTile: AudioBuffer | null = null;
  private ammuStepBufWood: AudioBuffer | null = null;
  private ammuStepBufCement: AudioBuffer | null = null;
  private ammuScoldBuf: AudioBuffer | null = null;

  // Uploaded Bangla voice clip buffers & loading state
  private rawVoiceData: Partial<Record<VoiceClipKey, ArrayBuffer>> = {};
  private voiceBuffers: Partial<Record<VoiceClipKey, AudioBuffer>> = {};
  private voiceFailed: Partial<Record<VoiceClipKey, boolean>> = {};
  private voiceDecodeInFlight: Partial<Record<VoiceClipKey, Promise<AudioBuffer | null>>> = {};
  private voiceLastPlayedMs: Partial<Record<VoiceClipKey, number>> = {};
  private lastAmmuStartReplayMs = -Infinity;
  private pendingVoiceTimers: number[] = [];
  private prefetchStarted = false;
  private voiceSessionId = 0;

  private pendingCamera: THREE.PerspectiveCamera | null = null;
  private pendingAmmuRoot: THREE.Object3D | null = null;
  private muted: boolean;
  private unlocked = false;

  constructor(initialMuted = false) {
    this.muted = initialMuted;
    // Start downloading raw audio bytes immediately so the first tap plays crisply
    this.prefetchVoiceBytes();
  }

  private prefetchVoiceBytes(): void {
    if (this.prefetchStarted || typeof fetch === 'undefined') return;
    this.prefetchStarted = true;
    (Object.keys(VOICE_CLIP_URLS) as VoiceClipKey[]).forEach((key) => {
      void this.fetchRawClip(key);
    });
  }

  private async fetchRawClip(key: VoiceClipKey): Promise<ArrayBuffer | null> {
    const cached = this.rawVoiceData[key];
    if (cached) return cached;
    if (this.voiceFailed[key]) return null;
    try {
      const res = await fetch(VOICE_CLIP_URLS[key]);
      if (!res.ok) {
        this.voiceFailed[key] = true;
        return null;
      }
      const data = await res.arrayBuffer();
      this.rawVoiceData[key] = data;
      // If AudioContext is already ready, decode immediately in background
      if (this.ctx && !this.voiceBuffers[key]) {
        void this.ensureVoiceDecoded(key);
      }
      return data;
    } catch {
      this.voiceFailed[key] = true;
      return null;
    }
  }

  private ensureVoiceDecoded(key: VoiceClipKey): Promise<AudioBuffer | null> {
    if (this.voiceBuffers[key]) return Promise.resolve(this.voiceBuffers[key]!);
    if (this.voiceFailed[key] || !this.ctx) return Promise.resolve(null);
    const existing = this.voiceDecodeInFlight[key];
    if (existing) return existing;

    const task = (async (): Promise<AudioBuffer | null> => {
      try {
        const raw = this.rawVoiceData[key] ?? (await this.fetchRawClip(key));
        if (!raw || !this.ctx) return null;
        // Slice a copy so decodeAudioData never detaches cached ArrayBuffer
        const copy = raw.slice(0);
        const decoded = await this.ctx.decodeAudioData(copy);
        this.voiceBuffers[key] = decoded;
        return decoded;
      } catch {
        this.voiceFailed[key] = true;
        return null;
      } finally {
        delete this.voiceDecodeInFlight[key];
      }
    })();

    this.voiceDecodeInFlight[key] = task;
    return task;
  }

  private preloadAndDecodeAllVoices(): void {
    (Object.keys(VOICE_CLIP_URLS) as VoiceClipKey[]).forEach((key) => {
      void this.ensureVoiceDecoded(key);
    });
  }

  public bindSceneObjects(camera: THREE.PerspectiveCamera, ammuRoot: THREE.Object3D): void {
    this.pendingCamera = camera;
    this.pendingAmmuRoot = ammuRoot;
    if (this.unlocked) {
      this.setupSpatialNodes();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.74, now, 0.03);
    }
    if (this.listener) {
      this.listener.setMasterVolume(muted ? 0 : 0.92);
    }
    if (muted) {
      this.stopVoices();
    }
  }

  public resumeIfNeeded(): void {
    if (!this.ctx || !this.unlocked) return;
    const state = this.ctx.state as string;
    if (state === 'suspended' || state === 'interrupted') {
      void this.ctx.resume().catch(() => {});
    }
  }

  public unlock(): void {
    if (this.unlocked && this.ctx) {
      this.resumeIfNeeded();
      this.preloadAndDecodeAllVoices();
      return;
    }

    try {
      this.listener = new THREE.AudioListener();
      this.listener.setMasterVolume(this.muted ? 0 : 0.92);
      this.ctx = this.listener.context;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.74;
      this.masterGain.connect(this.ctx.destination);

      this.farhanVoiceGain = this.ctx.createGain();
      this.farhanVoiceGain.gain.value = 0.92;
      this.farhanVoiceGain.connect(this.masterGain);

      const sr = this.ctx.sampleRate;
      const len = sr * 2;
      this.noiseBuffer = this.ctx.createBuffer(1, len, sr);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      // Pre-bake AudioBuffers for spatial PositionalAudio fallbacks & footsteps on Ammu
      this.ammuShoutBuf = this.bakeAmmuShoutBuffer(sr);
      this.ammuStepBufTile = this.bakeAmmuStepBuffer(sr, 265, 0.62, 0.078);
      this.ammuStepBufWood = this.bakeAmmuStepBuffer(sr, 162, 0.34, 0.095);
      this.ammuStepBufCement = this.bakeAmmuStepBuffer(sr, 215, 0.72, 0.088);
      this.ammuScoldBuf = this.bakeAmmuScoldBuffer(sr);

      this.setupIndoorAmbient();
      this.setupSpatialNodes();
      this.unlocked = true;
      this.preloadAndDecodeAllVoices();
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    } catch {
      // Ignore if audio context creation is blocked.
    }
  }

  private setupSpatialNodes(): void {
    if (!this.listener || !this.pendingCamera || !this.pendingAmmuRoot || !this.ctx) return;
    if (this.listener.parent !== this.pendingCamera) {
      this.pendingCamera.add(this.listener);
    }
    if (!this.ammuVoicePos) {
      this.ammuVoicePos = new THREE.PositionalAudio(this.listener);
      this.ammuVoicePos.setRefDistance(2.8);
      this.ammuVoicePos.setMaxDistance(24);
      this.ammuVoicePos.setRolloffFactor(1.25);
      this.ammuVoicePos.setDistanceModel('inverse');
      this.ammuVoicePos.setVolume(1.15);
      this.pendingAmmuRoot.add(this.ammuVoicePos);
    }
    if (!this.ammuStepPos) {
      this.ammuStepPos = new THREE.PositionalAudio(this.listener);
      this.ammuStepPos.setRefDistance(2.0);
      this.ammuStepPos.setMaxDistance(20);
      this.ammuStepPos.setRolloffFactor(1.5);
      this.ammuStepPos.setDistanceModel('inverse');
      this.ammuStepPos.setVolume(0.88);
      // Distance-controlled lowpass filter so Ammu's sandals sound muffled far away & sharp up close
      this.ammuStepFilter = this.ctx.createBiquadFilter();
      this.ammuStepFilter.type = 'lowpass';
      this.ammuStepFilter.frequency.value = 3200;
      this.ammuStepFilter.Q.value = 0.7;
      this.ammuStepPos.setFilter(this.ammuStepFilter);
      this.pendingAmmuRoot.add(this.ammuStepPos);
    }
  }

  private clearPendingVoiceTimers(): void {
    while (this.pendingVoiceTimers.length > 0) {
      const id = this.pendingVoiceTimers.pop();
      if (id !== undefined) window.clearTimeout(id);
    }
  }

  private scheduleVoice(delayMs: number, cb: () => void): void {
    const session = this.voiceSessionId;
    const id = window.setTimeout(() => {
      const idx = this.pendingVoiceTimers.indexOf(id);
      if (idx >= 0) this.pendingVoiceTimers.splice(idx, 1);
      if (session !== this.voiceSessionId || this.muted) return;
      cb();
    }, delayMs);
    this.pendingVoiceTimers.push(id);
  }

  /** Stops all currently playing character voice lines and cancels queued responses */
  public stopVoices(): void {
    this.voiceSessionId++;
    this.clearPendingVoiceTimers();
    this.ammuVoicePlayingUntil = 0;
    this.farhanVoicePlayingUntil = 0;
    try {
      if (this.ammuVoicePos?.isPlaying) this.ammuVoicePos.stop();
    } catch {
      // ignore
    }
    try {
      this.farhanVoiceSource?.stop();
    } catch {
      // ignore
    }
    this.farhanVoiceSource = null;
  }

  private canPlayCooldown(key: VoiceClipKey, bypassCooldown = false): boolean {
    if (bypassCooldown) return true;
    const now = performance.now();
    const last = this.voiceLastPlayedMs[key] ?? -Infinity;
    return now - last >= VOICE_COOLDOWNS_MS[key];
  }

  private playAmmuClip(
    key: VoiceClipKey,
    options?: {
      interrupt?: boolean;
      bypassCooldown?: boolean;
      volume?: number;
      fallback?: () => void;
      onStarted?: (durationSec: number) => void;
    },
  ): void {
    if (this.muted || !this.ctx) return;
    if (!this.canPlayCooldown(key, options?.bypassCooldown)) return;
    const nowMs = performance.now();
    if (!options?.interrupt && nowMs < this.ammuVoicePlayingUntil - 80) return;

    const session = this.voiceSessionId;
    const startWithBuffer = (buf: AudioBuffer | null) => {
      if (this.muted || !this.ctx || session !== this.voiceSessionId) return;
      if (!buf) {
        options?.fallback?.();
        return;
      }
      if (!options?.interrupt && performance.now() < this.ammuVoicePlayingUntil - 80) return;
      if (!this.canPlayCooldown(key, options?.bypassCooldown)) return;

      this.voiceLastPlayedMs[key] = performance.now();
      const vol = options?.volume ?? 1.15;

      // Prefer spatialized Three.js PositionalAudio attached directly to Ammu's 3D root
      if (this.ammuVoicePos) {
        try {
          if (this.ammuVoicePos.isPlaying) this.ammuVoicePos.stop();
          this.ammuVoicePos.setVolume(vol);
          this.ammuVoicePos.setBuffer(buf);
          this.ammuVoicePos.setPlaybackRate(1.0);
          this.ammuVoicePos.play();
          this.ammuVoicePlayingUntil = performance.now() + buf.duration * 1000;
          options?.onStarted?.(buf.duration);
          return;
        } catch {
          // Fall through to non-spatial master gain below
        }
      }

      if (!this.masterGain) {
        options?.fallback?.();
        return;
      }
      try {
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const g = this.ctx.createGain();
        g.gain.value = Math.min(1.0, vol * 0.85);
        src.connect(g);
        g.connect(this.masterGain);
        src.start();
        this.ammuVoicePlayingUntil = performance.now() + buf.duration * 1000;
        options?.onStarted?.(buf.duration);
      } catch {
        options?.fallback?.();
      }
    };

    const cached = this.voiceBuffers[key];
    if (cached) {
      startWithBuffer(cached);
    } else if (this.voiceFailed[key]) {
      this.voiceLastPlayedMs[key] = nowMs;
      options?.fallback?.();
    } else {
      void this.ensureVoiceDecoded(key).then((buf) => {
        if (buf) startWithBuffer(buf);
        else if (session === this.voiceSessionId) options?.fallback?.();
      });
    }
  }

  private playFarhanClip(
    key: VoiceClipKey,
    options?: {
      interrupt?: boolean;
      bypassCooldown?: boolean;
      volume?: number;
      fallback?: () => void;
      onStarted?: (durationSec: number) => void;
    },
  ): void {
    if (this.muted || !this.ctx || !this.farhanVoiceGain) return;
    if (!this.canPlayCooldown(key, options?.bypassCooldown)) return;
    const nowMs = performance.now();
    if (!options?.interrupt && nowMs < this.farhanVoicePlayingUntil - 80) return;

    const session = this.voiceSessionId;
    const startWithBuffer = (buf: AudioBuffer | null) => {
      if (this.muted || !this.ctx || !this.farhanVoiceGain || session !== this.voiceSessionId) return;
      if (!buf) {
        options?.fallback?.();
        return;
      }
      if (!options?.interrupt && performance.now() < this.farhanVoicePlayingUntil - 80) return;
      if (!this.canPlayCooldown(key, options?.bypassCooldown)) return;

      try {
        if (options?.interrupt && this.farhanVoiceSource) {
          this.farhanVoiceSource.stop();
          this.farhanVoiceSource = null;
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const g = this.ctx.createGain();
        g.gain.value = options?.volume ?? 0.95;
        src.connect(g);
        g.connect(this.farhanVoiceGain);
        src.onended = () => {
          if (this.farhanVoiceSource === src) this.farhanVoiceSource = null;
        };
        src.start();
        this.farhanVoiceSource = src;
        this.voiceLastPlayedMs[key] = performance.now();
        this.farhanVoicePlayingUntil = performance.now() + buf.duration * 1000;
        options?.onStarted?.(buf.duration);
      } catch {
        options?.fallback?.();
      }
    };

    const cached = this.voiceBuffers[key];
    if (cached) {
      startWithBuffer(cached);
    } else if (this.voiceFailed[key]) {
      this.voiceLastPlayedMs[key] = nowMs;
      options?.fallback?.();
    } else {
      void this.ensureVoiceDecoded(key).then((buf) => {
        if (buf) startWithBuffer(buf);
        else if (session === this.voiceSessionId) options?.fallback?.();
      });
    }
  }

  private bakeAmmuShoutBuffer(sr: number): AudioBuffer {
    const dur = 0.56;
    const len = Math.floor(sr * dur);
    const buf = this.ctx!.createBuffer(1, len, sr);
    const ch = buf.getChannelData(0);
    let phase = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      let sample = 0;
      if (t < 0.21) {
        const p = t / 0.21;
        const f = 460 + (680 - 460) * p;
        phase += (2 * Math.PI * f) / sr;
        const env = Math.sin(Math.min(1, p * 4) * Math.PI * 0.5) * Math.max(0, 1 - p * 0.6);
        sample = (Math.sin(phase) * 0.65 + Math.sin(phase * 2) * 0.25) * env;
      } else if (t >= 0.22 && t < 0.54) {
        const p = (t - 0.22) / 0.32;
        const f = 540 + (415 - 540) * p;
        phase += (2 * Math.PI * f) / sr;
        const env = Math.sin(Math.min(1, p * 5) * Math.PI * 0.5) * Math.pow(1 - p, 1.3);
        sample = (Math.sin(phase) * 0.65 + Math.sin(phase * 2.02) * 0.28) * env;
      }
      ch[i] = Math.max(-0.9, Math.min(0.9, sample * 0.65));
    }
    return buf;
  }

  private bakeAmmuStepBuffer(
    sr: number,
    baseFreq: number,
    slapAmt: number,
    dur: number,
  ): AudioBuffer {
    const len = Math.floor(sr * dur);
    const buf = this.ctx!.createBuffer(1, len, sr);
    const ch = buf.getChannelData(0);
    let phase = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const p = t / dur;
      const f = baseFreq * Math.pow(0.32, p);
      phase += (2 * Math.PI * f) / sr;
      const slap = (Math.random() * 2 - 1) * Math.exp(-p * 15) * slapAmt;
      const thump = Math.sin(phase) * Math.exp(-p * 8.5) * 0.62;
      ch[i] = Math.max(-0.95, Math.min(0.95, (slap + thump) * 0.72));
    }
    return buf;
  }

  private bakeAmmuScoldBuffer(sr: number): AudioBuffer {
    const dur = 0.85;
    const len = Math.floor(sr * dur);
    const buf = this.ctx!.createBuffer(1, len, sr);
    const ch = buf.getChannelData(0);
    const notes = [
      { t0: 0, t1: 0.22, f0: 420, f1: 390 },
      { t0: 0.24, t1: 0.46, f0: 375, f1: 345 },
      { t0: 0.48, t1: 0.82, f0: 335, f1: 270 },
    ];
    let phase = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      let s = 0;
      for (const n of notes) {
        if (t >= n.t0 && t < n.t1) {
          const p = (t - n.t0) / (n.t1 - n.t0);
          const f = n.f0 + (n.f1 - n.f0) * p;
          phase += (2 * Math.PI * f) / sr;
          const env = Math.sin(Math.min(1, p * 6) * Math.PI * 0.5) * (1 - p * 0.8);
          s = (Math.sin(phase) * 0.5 + Math.sin(phase * 2) * 0.22) * env;
        }
      }
      ch[i] = s * 0.55;
    }
    return buf;
  }

  private setupIndoorAmbient(): void {
    if (!this.ctx || !this.noiseBuffer || !this.masterGain) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 180;
    filter.Q.value = 0.8;

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 2.6;
    lfoGain.gain.value = 40;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = 0.0;

    src.connect(filter);
    filter.connect(this.ambientGain);
    this.ambientGain.connect(this.masterGain);
    src.start();
    this.ambientSource = src;
  }

  public setAmbientActive(active: boolean): void {
    if (!this.ctx || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    this.ambientGain.gain.cancelScheduledValues(now);
    this.ambientGain.gain.setTargetAtTime(active ? 0.04 : 0.012, now, 0.25);
  }

  /**
   * Surface-aware footstep synthesizer tailored to all 5 Bangladeshi house surfaces:
   * - living (terrazzo mosaic or soft shotoronji rug in center lane)
   * - dining (glossy ceramic tile tap)
   * - kitchen (crisp bright glazed tile clack)
   * - bedroom (warm wooden floor muted thump)
   * - veranda (gritty red-oxide / cement slap)
   */
  public playFootstep(surface: RoomKind | boolean, onCenterRug = false): void {
    if (this.muted || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const room: RoomKind = typeof surface === 'boolean' ? (surface ? 'living' : 'bedroom') : surface;

    let bodyFreq = 185;
    let bodyEnd = 62;
    let bodyGain = 0.07;
    let noiseFreq = 1150;
    let noiseQ = 1.4;
    let noiseGain = 0.04;
    let dur = 0.055;

    if (room === 'living' && onCenterRug) {
      // Soft woven shotoronji carpet runner
      bodyFreq = 118;
      bodyEnd = 46;
      bodyGain = 0.068;
      noiseFreq = 580;
      noiseQ = 0.9;
      noiseGain = 0.032;
      dur = 0.065;
    } else if (room === 'living' || room === 'dining') {
      // Polished mosaic / glossy ceramic tile
      bodyFreq = room === 'dining' ? 235 : 205;
      bodyEnd = 74;
      bodyGain = 0.068;
      noiseFreq = room === 'dining' ? 2050 : 1650;
      noiseQ = 2.0;
      noiseGain = 0.046;
      dur = 0.048;
    } else if (room === 'kitchen') {
      // Bright hard glazed kitchen tile clack
      bodyFreq = 278;
      bodyEnd = 88;
      bodyGain = 0.064;
      noiseFreq = 2650;
      noiseQ = 2.4;
      noiseGain = 0.052;
      dur = 0.044;
    } else if (room === 'bedroom') {
      // Warm wooden plank / muted room acoustic
      bodyFreq = 148;
      bodyEnd = 52;
      bodyGain = 0.078;
      noiseFreq = 760;
      noiseQ = 1.1;
      noiseGain = 0.03;
      dur = 0.062;
    } else if (room === 'courtyard') {
      // Open brick & packed-earth courtyard thud-grit
      bodyFreq = 132;
      bodyEnd = 48;
      bodyGain = 0.082;
      noiseFreq = 980;
      noiseQ = 0.95;
      noiseGain = 0.062;
      dur = 0.062;
    } else {
      // Veranda gritty cement / red-oxide floor slap
      bodyFreq = 175;
      bodyEnd = 58;
      bodyGain = 0.072;
      noiseFreq = 1420;
      noiseQ = 1.25;
      noiseGain = 0.058;
      dur = 0.056;
    }

    const jitter = 0.93 + Math.random() * 0.14;
    const osc = this.ctx.createOscillator();
    const gBody = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(bodyFreq * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(bodyEnd, now + dur);
    gBody.gain.setValueAtTime(bodyGain, now);
    gBody.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.008);
    osc.connect(gBody);
    gBody.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.014);

    // Filtered noise slap for unmistakable surface texture
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(noiseFreq * jitter, now);
    filter.Q.value = noiseQ;
    const gNoise = this.ctx.createGain();
    gNoise.gain.setValueAtTime(noiseGain, now);
    gNoise.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.85);
    src.connect(filter);
    filter.connect(gNoise);
    gNoise.connect(this.masterGain);
    src.start(now, Math.random() * 1.4, dur + 0.01);
  }

  /** Spatialized sandal step emitted from Ammu's 3D position with distance lowpass falloff */
  public playAmmuSpatialFootstep(surface: RoomKind = 'living', distanceMeters = 3.0): void {
    if (this.muted || !this.ammuStepPos) return;
    const buf =
      surface === 'bedroom' || surface === 'courtyard'
        ? this.ammuStepBufWood
        : surface === 'veranda'
          ? this.ammuStepBufCement
          : this.ammuStepBufTile;
    if (!buf) return;
    try {
      if (this.ammuStepFilter && this.ctx) {
        // Closer = sharper bright sandal slap; farther = warm muffled hall echo
        const proximity = THREE.MathUtils.clamp(1 - (distanceMeters - 1.5) / 14.0, 0, 1);
        const cutoff = 520 + proximity * proximity * 3800;
        this.ammuStepFilter.frequency.setTargetAtTime(cutoff, this.ctx.currentTime, 0.04);
      }
      if (this.ammuStepPos.isPlaying) this.ammuStepPos.stop();
      this.ammuStepPos.setBuffer(buf);
      this.ammuStepPos.setPlaybackRate(0.92 + Math.random() * 0.16);
      this.ammuStepPos.play();
    } catch {
      // ignore if audio buffer not yet ready
    }
  }

  /** Crisp stereo-panned swipe whoosh matching left/right lane change direction */
  public playLaneSwitch(direction: -1 | 1 = 1): void {
    if (this.muted || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(direction > 0 ? 480 : 620, now);
    filter.frequency.exponentialRampToValueAtTime(direction > 0 ? 1850 : 1420, now + 0.088);
    filter.Q.value = 1.8;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.022);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.115);

    src.connect(filter);
    filter.connect(g);
    if (typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.setValueAtTime(-direction * 0.25, now);
      panner.pan.linearRampToValueAtTime(direction * 0.55, now + 0.095);
      g.connect(panner);
      panner.connect(this.masterGain);
    } else {
      g.connect(this.masterGain);
    }
    src.start(now, Math.random() * 1.2, 0.13);
  }

  /** Quick passing air whoosh when narrowly passing an obstacle or ducking under a curtain */
  public playNearMissWhoosh(pan = 0, speedNorm = 0.5): void {
    if (this.muted || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(920 + speedNorm * 450, now);
    filter.frequency.exponentialRampToValueAtTime(340, now + 0.14);
    filter.Q.value = 2.1;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.075 + speedNorm * 0.035, now + 0.028);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    src.connect(filter);
    filter.connect(g);
    if (typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = THREE.MathUtils.clamp(pan, -0.7, 0.7);
      g.connect(panner);
      panner.connect(this.masterGain);
    } else {
      g.connect(this.masterGain);
    }
    src.start(now, Math.random(), 0.16);
  }

  public playJump(gliding = false): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(gliding ? 280 : 215, now);
    osc.frequency.exponentialRampToValueAtTime(gliding ? 590 : 510, now + 0.13);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.018);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  public playLand(hard = false, surface: RoomKind = 'living'): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const base = surface === 'kitchen' || surface === 'dining' ? 148 : surface === 'bedroom' ? 96 : 118;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(hard ? base * 1.18 : base, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.095);
    g.gain.setValueAtTime(hard ? 0.24 : 0.13, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.12);
    if (hard) this.playFootstep(surface, false);
  }

  public playSlide(surface: RoomKind = 'living'): void {
    if (this.muted || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const startFreq =
      surface === 'kitchen' || surface === 'dining'
        ? 2150
        : surface === 'veranda'
          ? 1850
          : 1380;
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.28);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now, Math.random() * 0.8, 0.32);
  }

  /** Layered metallic coin-combo chime climbing a cheerful pentatonic scale */
  public playParcelCollect(streak: number, pan = 0): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const scale = [
      587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98,
    ];
    const idx = Math.min(Math.max(0, streak - 1), scale.length - 1);
    const octaveBoost = streak > scale.length ? 1 + Math.min(0.18, (streak - scale.length) * 0.015) : 1;
    const freq = scale[idx] * octaveBoost;

    const out: AudioNode =
      typeof this.ctx.createStereoPanner === 'function'
        ? (() => {
            const p = this.ctx!.createStereoPanner();
            p.pan.value = THREE.MathUtils.clamp(pan, -0.5, 0.5);
            p.connect(this.masterGain!);
            return p;
          })()
        : this.masterGain;

    // Bright coin fundamental
    const osc1 = this.ctx.createOscillator();
    const g1 = this.ctx.createGain();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);
    osc1.frequency.setValueAtTime(freq * 1.25, now + 0.042);
    g1.gain.setValueAtTime(0.001, now);
    g1.gain.linearRampToValueAtTime(0.17, now + 0.01);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc1.connect(g1);
    g1.connect(out);
    osc1.start(now);
    osc1.stop(now + 0.24);

    // Subtle metallic sparkle overtone
    const osc2 = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2.0, now + 0.036);
    g2.gain.setValueAtTime(0.001, now + 0.036);
    g2.gain.linearRampToValueAtTime(0.085, now + 0.048);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc2.connect(g2);
    g2.connect(out);
    osc2.start(now + 0.036);
    osc2.stop(now + 0.28);
  }

  public playTierUp(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const start = now + i * 0.055;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.16, start + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  public playPowerUp(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [440, 554.37, 659.25, 880, 1108.73].forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const start = now + i * 0.045;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.17, start + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.34);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  }

  public playShieldBreak(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 4; i++) {
      const t = now + i * 0.032;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(420 - i * 65 + Math.random() * 60, t);
      osc.frequency.exponentialRampToValueAtTime(110, t + 0.08);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.1);
    }
  }

  public playHit(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.22);
    g.gain.setValueAtTime(0.26, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playSplash(): void {
    if (this.muted || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2100, now);
    filter.frequency.exponentialRampToValueAtTime(360, now + 0.55);
    filter.Q.value = 0.7;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.38, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.65);
  }

  /** Cartoon warning chirp played 1 second before Ammu throws her sandal */
  public playSandalWarning(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [0, 0.16].forEach((offset, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + offset;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(idx === 0 ? 740 : 980, t);
      osc.frequency.exponentialRampToValueAtTime(idx === 0 ? 640 : 880, t + 0.09);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.13);
    });
  }

  /** Zippy cartoon spinning-sandal throw whoosh */
  public playSandalThrow(): void {
    if (this.muted || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(1650, now + 0.12);
    filter.frequency.exponentialRampToValueAtTime(520, now + 0.3);
    filter.Q.value = 2.8;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now, Math.random() * 0.8, 0.34);
  }

  // ---------- UPLOADED BANGLA VOICE CUES + CLEAN SYNTH FALLBACKS ----------

  private playSynthAmmuShout(): void {
    if (this.muted) return;
    if (this.ammuVoicePos && this.ammuShoutBuf) {
      try {
        if (this.ammuVoicePos.isPlaying) this.ammuVoicePos.stop();
        this.ammuVoicePos.setBuffer(this.ammuShoutBuf);
        this.ammuVoicePos.setPlaybackRate(0.98 + Math.random() * 0.06);
        this.ammuVoicePos.play();
        return;
      } catch {
        // fallback below
      }
    }
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.18);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  /**
   * Chase/run start sequence: plays ammu_start ("Darao bolchi!") spatially from Ammu.
   * Uses bundled ./assets/aistudio/ammu_start.mp3_be5faab0.wav (public/assets/audio/Ammu_start.mp3 not present).
   */
  public playChaseStart(): void {
    if (this.muted) return;
    this.stopVoices();
    this.lastAmmuStartReplayMs = performance.now();
    this.playAmmuClip('ammu_start', {
      interrupt: true,
      bypassCooldown: true,
      volume: 1.25,
      fallback: () => this.playSynthAmmuShout(),
    });
  }

  /** Replays Ammu's "Darao bolchi!" voice when she gets close, at least 15 seconds apart */
  public playAmmuStartWhenClose(): boolean {
    if (this.muted) return false;
    const now = performance.now();
    if (now - this.lastAmmuStartReplayMs < AMMU_START_CLOSE_MIN_GAP_MS) return false;
    if (now < this.ammuVoicePlayingUntil - 80 || now < this.farhanVoicePlayingUntil - 120) {
      return false;
    }
    this.lastAmmuStartReplayMs = now;
    this.playAmmuClip('ammu_start', {
      interrupt: false,
      bypassCooldown: false,
      volume: 1.22,
      fallback: () => this.playSynthAmmuShout(),
    });
    return true;
  }

  /** Brief start reaction for Farhan (called right after intro jump / as sprint begins) */
  public playFarhanStart(): void {
    if (this.muted) return;
    const waitMs = Math.max(0, this.ammuVoicePlayingUntil - performance.now() - 250);
    if (waitMs > 40) {
      this.scheduleVoice(Math.min(waitMs, 2400), () => {
        this.playFarhanClip('farhan_start', { interrupt: false, volume: 0.92 });
      });
      return;
    }
    this.playFarhanClip('farhan_start', { interrupt: false, volume: 0.92 });
  }

  /** Plays ammu_close.mp3 when Ammu gets close or Farhan nearly misses (strict cooldown) */
  public playAmmuClose(bypassCooldown = false): void {
    if (this.muted) return;
    // Don't talk over Farhan's active stumble yell
    if (!bypassCooldown && performance.now() < this.farhanVoicePlayingUntil - 180) return;
    this.playAmmuClip('ammu_close', {
      interrupt: false,
      bypassCooldown,
      volume: 1.2,
      fallback: () => {
        if (bypassCooldown) this.playSynthAmmuShout();
      },
    });
  }

  /** Backward-compatible helper delegating to spatial Ammu close/shout cue */
  public playAmmuShout(): void {
    this.playAmmuClose(false);
  }

  public playSurpriseJump(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.13);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.24);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.22, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  private playSynthStumble(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [330, 246.94, 196].forEach((f, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + i * 0.055;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.65, t + 0.09);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.11);
    });
  }

  /** Plays stumble thud + farhan_stumble.mp3, then queues ammu_close.mp3 cleanly */
  public playStumble(): void {
    this.playSynthStumble();
    if (this.muted) return;
    this.playFarhanClip('farhan_stumble', {
      interrupt: true,
      volume: 0.96,
      onStarted: (durSec) => {
        // Queue Ammu's taunt right after Farhan trips so the two lines feel alive without colliding
        const delayMs = Math.max(900, Math.round(durSec * 1000) - 220);
        this.scheduleVoice(delayMs, () => {
          this.playAmmuClose(false);
        });
      },
      fallback: () => {
        this.playAmmuClose(false);
      },
    });
  }

  private playSynthCaughtScold(): void {
    if (this.muted) return;
    if (this.ammuVoicePos && this.ammuScoldBuf) {
      try {
        if (this.ammuVoicePos.isPlaying) this.ammuVoicePos.stop();
        this.ammuVoicePos.setBuffer(this.ammuScoldBuf);
        this.ammuVoicePos.setPlaybackRate(1.0);
        this.ammuVoicePos.play();
        return;
      } catch {
        // fallback below
      }
    }
    this.playSynthStumble();
  }

  /**
   * Game Over sequence: plays ammu_caught.mp3 spatially from Ammu with farhan_caught.mp3
   * overlapping comedically (or playing immediately as fallback if ammu_caught fails to load).
   */
  public playCaughtScold(): void {
    if (this.muted) return;
    this.stopVoices();
    let farhanScheduled = false;
    const triggerFarhanCaught = (delayMs: number, volume: number) => {
      if (farhanScheduled) return;
      farhanScheduled = true;
      if (delayMs <= 0) {
        this.playFarhanClip('farhan_caught', {
          interrupt: true,
          bypassCooldown: true,
          volume,
          fallback: () => this.playSynthCaughtScold(),
        });
      } else {
        this.scheduleVoice(delayMs, () => {
          this.playFarhanClip('farhan_caught', {
            interrupt: true,
            bypassCooldown: true,
            volume,
          });
        });
      }
    };

    this.playAmmuClip('ammu_caught', {
      interrupt: true,
      bypassCooldown: true,
      volume: 1.25,
      onStarted: (durSec) => {
        // Let Ammu scold first, then overlap Farhan's apology near the tail for comic timing
        const overlapDelay = Math.max(950, Math.min(2000, Math.round(durSec * 650)));
        triggerFarhanCaught(overlapDelay, 0.78);
      },
      fallback: () => {
        // Immediate fallback to Farhan's caught clip (or synth scold if both fail)
        triggerFarhanCaught(0, 0.96);
      },
    });
  }

  public dispose(): void {
    this.stopVoices();
    try {
      this.ambientSource?.stop();
      this.ammuStepPos?.stop();
    } catch {
      // ignore
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
