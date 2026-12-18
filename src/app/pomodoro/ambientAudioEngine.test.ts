import { describe, expect, it, vi } from 'vitest';
import { ProceduralAmbientAudio } from './ambientAudioEngine';

describe('ProceduralAmbientAudio', () => {
  it('handles environments without Web Audio API gracefully', () => {
    const audio = new ProceduralAmbientAudio();
    expect(audio.getMode()).toBe('off');

    expect(audio.setMode('rain')).toBe('rain');
    expect(audio.getMode()).toBe('rain');

    expect(audio.setMode('brown')).toBe('brown');
    expect(audio.getMode()).toBe('brown');

    audio.setVolume(0.8);
    expect(audio.getVolume()).toBe(0.8);

    expect(audio.setMode('off')).toBe('off');
    audio.dispose();
  });

  it('builds procedural audio graph for rain and brown noise when AudioContext exists', () => {
    const stopMock = vi.fn();
    const startMock = vi.fn();
    const connectMock = vi.fn();
    const disconnectMock = vi.fn();
    const closeMock = vi.fn().mockResolvedValue(undefined);

    class FakeAudioContext {
      public sampleRate = 44100;
      public currentTime = 0;
      public state = 'running';
      public destination = {};
      public createBuffer(_channels: number, length: number) {
        const data = new Float32Array(length);
        return {
          getChannelData: () => data,
        };
      }
      public createBufferSource() {
        return {
          buffer: null,
          loop: false,
          connect: connectMock,
          disconnect: disconnectMock,
          start: startMock,
          stop: stopMock,
        };
      }
      public createBiquadFilter() {
        return {
          type: 'lowpass',
          frequency: { value: 0 },
          Q: { value: 0 },
          connect: connectMock,
          disconnect: disconnectMock,
        };
      }
      public createGain() {
        return {
          gain: {
            value: 0,
            setValueAtTime: vi.fn(),
            setTargetAtTime: vi.fn(),
          },
          connect: connectMock,
          disconnect: disconnectMock,
        };
      }
      public createOscillator() {
        return {
          type: 'sine',
          frequency: { value: 0 },
          connect: connectMock,
          disconnect: disconnectMock,
          start: startMock,
          stop: stopMock,
        };
      }
      public close = closeMock;
    }

    const originalAudioContext = window.AudioContext;
    Object.defineProperty(window, 'AudioContext', {
      value: FakeAudioContext,
      configurable: true,
    });

    try {
      const audio = new ProceduralAmbientAudio();
      expect(audio.isSupported()).toBe(true);

      audio.setMode('brown');
      expect(startMock).toHaveBeenCalled();

      audio.setMode('rain');
      expect(stopMock).toHaveBeenCalled();

      audio.dispose();
      expect(closeMock).toHaveBeenCalled();
    } finally {
      Object.defineProperty(window, 'AudioContext', {
        value: originalAudioContext,
        configurable: true,
      });
    }
  });
});
