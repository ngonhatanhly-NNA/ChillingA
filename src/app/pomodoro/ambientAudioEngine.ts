export type AmbientSoundMode = 'off' | 'rain' | 'brown';

export const AMBIENT_SOUND_LABELS: Record<AmbientSoundMode, string> = {
  off: 'Tắt',
  rain: 'Mưa nhẹ',
  brown: 'Brown Noise',
};

interface WindowWithWebkitAudio extends Window {
  webkitAudioContext?: typeof AudioContext;
}

function resolveAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const win = window as WindowWithWebkitAudio;
  return window.AudioContext ?? win.webkitAudioContext ?? null;
}

/**
 * Create a seamless looping noise AudioBuffer synthesized procedurally in memory.
 */
function fillBrownNoiseChannel(channelData: Float32Array): void {
  let lastOut = 0;
  for (let i = 0; i < channelData.length; i += 1) {
    const white = Math.random() * 2 - 1;
    lastOut = (lastOut + 0.02 * white) / 1.02;
    channelData[i] = Math.max(-1, Math.min(1, lastOut * 3.2));
  }
  // Smooth boundary crossfade for seamless loop
  const fadeSamples = Math.min(512, Math.floor(channelData.length / 8));
  for (let i = 0; i < fadeSamples; i += 1) {
    const ratio = i / fadeSamples;
    channelData[i] *= ratio;
    channelData[channelData.length - 1 - i] *= ratio;
  }
}

function fillPinkShapedRainChannel(channelData: Float32Array): void {
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  for (let i = 0; i < channelData.length; i += 1) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + white * 0.099046;
    b1 = 0.963 * b1 + white * 0.2965164;
    b2 = 0.57 * b2 + white * 1.0526913;
    const pink = (b0 + b1 + b2 + b3 + white * 0.1848) * 0.14;
    b3 = white * 0.5362;
    // Subtle occasional soft droplet impulse
    const droplet = Math.random() > 0.9982 ? (Math.random() * 2 - 1) * 0.22 : 0;
    channelData[i] = Math.max(-1, Math.min(1, pink + droplet));
  }
  const fadeSamples = Math.min(512, Math.floor(channelData.length / 8));
  for (let i = 0; i < fadeSamples; i += 1) {
    const ratio = i / fadeSamples;
    channelData[i] *= ratio;
    channelData[channelData.length - 1 - i] *= ratio;
  }
}

export class ProceduralAmbientAudio {
  private context: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeSource: AudioBufferSourceNode | null = null;
  private lfoOscillator: OscillatorNode | null = null;
  private activeNodes: AudioNode[] = [];
  private currentMode: AmbientSoundMode = 'off';
  private volume = 0.35;

  public isSupported(): boolean {
    return resolveAudioContextConstructor() !== null;
  }

  public getMode(): AmbientSoundMode {
    return this.currentMode;
  }

  public getVolume(): number {
    return this.volume;
  }

  public setVolume(nextVolume: number): void {
    const clamped = Math.max(0, Math.min(1, nextVolume));
    this.volume = clamped;
    if (this.context && this.masterGain && this.currentMode !== 'off') {
      this.masterGain.gain.setTargetAtTime(
        this.targetGainForMode(this.currentMode),
        this.context.currentTime,
        0.08,
      );
    }
  }

  public setMode(mode: AmbientSoundMode): AmbientSoundMode {
    if (mode === this.currentMode) {
      return this.currentMode;
    }

    this.stopCurrentGraph();
    this.currentMode = mode;

    if (mode === 'off') {
      return this.currentMode;
    }

    const AudioCtx = resolveAudioContextConstructor();
    if (!AudioCtx) {
      return this.currentMode;
    }

    try {
      if (!this.context) {
        this.context = new AudioCtx();
      }
      if (this.context.state === 'suspended' && typeof this.context.resume === 'function') {
        void this.context.resume();
      }

      const ctx = this.context;
      const sampleRate = ctx.sampleRate || 44100;
      const bufferDurationSeconds = 4;
      const buffer = ctx.createBuffer(
        1,
        Math.floor(sampleRate * bufferDurationSeconds),
        sampleRate,
      );
      const channelData = buffer.getChannelData(0);

      if (mode === 'brown') {
        fillBrownNoiseChannel(channelData);
      } else {
        fillPinkShapedRainChannel(channelData);
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      masterGain.gain.setTargetAtTime(
        this.targetGainForMode(mode),
        ctx.currentTime,
        0.18,
      );

      if (mode === 'brown') {
        const lowpass = ctx.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.value = 380;
        lowpass.Q.value = 0.7;

        source.connect(lowpass);
        lowpass.connect(masterGain);
        masterGain.connect(ctx.destination);
        this.activeNodes = [source, lowpass, masterGain];
      } else {
        const lowpass = ctx.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.value = 1850;
        lowpass.Q.value = 0.45;

        const highpass = ctx.createBiquadFilter();
        highpass.type = 'highpass';
        highpass.frequency.value = 260;

        // Gentle rain shimmer modulation
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.type = 'sine';
        lfo.frequency.value = 0.18;
        lfoGain.gain.value = 260;
        lfo.connect(lfoGain);
        lfoGain.connect(lowpass.frequency);
        lfo.start();

        source.connect(highpass);
        highpass.connect(lowpass);
        lowpass.connect(masterGain);
        masterGain.connect(ctx.destination);
        this.lfoOscillator = lfo;
        this.activeNodes = [source, highpass, lowpass, lfo, lfoGain, masterGain];
      }

      source.start();
      this.activeSource = source;
      this.masterGain = masterGain;
    } catch {
      this.stopCurrentGraph();
    }

    return this.currentMode;
  }

  public dispose(): void {
    this.stopCurrentGraph();
    this.currentMode = 'off';
    if (this.context && typeof this.context.close === 'function') {
      void this.context.close();
    }
    this.context = null;
  }

  private targetGainForMode(mode: AmbientSoundMode): number {
    if (mode === 'off') {
      return 0;
    }
    return mode === 'brown' ? this.volume * 0.45 : this.volume * 0.35;
  }

  private stopCurrentGraph(): void {
    if (this.activeSource) {
      try {
        this.activeSource.stop();
      } catch {
        // Source may already be stopped
      }
      this.activeSource = null;
    }
    if (this.lfoOscillator) {
      try {
        this.lfoOscillator.stop();
      } catch {
        // Oscillator may already be stopped
      }
      this.lfoOscillator = null;
    }
    for (const node of this.activeNodes) {
      try {
        node.disconnect();
      } catch {
        // Ignore disconnect errors on already disposed nodes
      }
    }
    this.activeNodes = [];
    this.masterGain = null;
  }
}
