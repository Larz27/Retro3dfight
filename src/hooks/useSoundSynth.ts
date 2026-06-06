/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useRef, useEffect } from 'react';

export interface SoundSynth {
  playPunch: () => void;
  playKick: () => void;
  playHit: () => void;
  playBlock: () => void;
  playJump: () => void;
  playFireball: () => void;
  playUltimate: () => void;
  playBell: () => void;
  playWin: () => void;
  playLose: () => void;
  playFreeze: () => void;
  playBurn: () => void;
  toggleMute: () => void;
  isMuted: boolean;
}

export function useSoundSynth(): SoundSynth {
  const audioCtxRef = useRef<AudioContext | null>(null);
  const isMutedRef = useRef<boolean>(false);

  const initAudio = () => {
    if (!audioCtxRef.current) {
      // Create and support cross-browser audio context safely
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtxClass) {
        audioCtxRef.current = new AudioCtxClass();
      }
    }
    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
  };

  // Safe wrapper to play synth sounds
  const safePlay = (fn: (ctx: AudioContext) => void) => {
    if (isMutedRef.current) return;
    try {
      initAudio();
      if (audioCtxRef.current && audioCtxRef.current.state === 'running') {
        fn(audioCtxRef.current);
      }
    } catch (err) {
      console.warn('Audio synthesis failed:', err);
    }
  };

  const playPunch = () => {
    safePlay((ctx) => {
      // Punch sound: fast white noise + exponential pitch decay sine
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(150, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.15);
      
      gain.gain.setValueAtTime(0.4, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start();
      osc.stop(ctx.currentTime + 0.16);

      // White noise punch burst
      const bufferSize = ctx.sampleRate * 0.05; // 50ms of noise
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.15, ctx.currentTime);
      noiseGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05);
      noise.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noise.start();
    });
  };

  const playKick = () => {
    safePlay((ctx) => {
      // Kick sound: deeper base punch with slightly longer decay
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(120, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(30, ctx.currentTime + 0.22);
      
      gain.gain.setValueAtTime(0.5, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.22);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start();
      osc.stop(ctx.currentTime + 0.23);

      // Low rumble noise
      const bufferSize = ctx.sampleRate * 0.08;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.15, ctx.currentTime);
      noiseGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);
      noise.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noise.start();
    });
  };

  const playHit = () => {
    safePlay((ctx) => {
      // Impact Hit: louder crunchy noise with medium decay
      const bufferSize = ctx.sampleRate * 0.18;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      
      // Filter for crunchiness
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(350, ctx.currentTime);
      
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.4, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.18);
      
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      
      noise.start();

      // Sharp transient sub punch
      const subOsc = ctx.createOscillator();
      const subGain = ctx.createGain();
      subOsc.type = 'triangle';
      subOsc.frequency.setValueAtTime(90, ctx.currentTime);
      subOsc.frequency.linearRampToValueAtTime(20, ctx.currentTime + 0.12);
      subGain.gain.setValueAtTime(0.3, ctx.currentTime);
      subGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12);
      subOsc.connect(subGain);
      subGain.connect(ctx.destination);
      subOsc.start();
      subOsc.stop(ctx.currentTime + 0.13);
    });
  };

  const playBlock = () => {
    safePlay((ctx) => {
      // Wood/Metal shield knock click
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(300, ctx.currentTime + 0.06);
      
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.06);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.07);
    });
  };

  const playJump = () => {
    safePlay((ctx) => {
      // Jump sound: quick 100ms sweep upwards
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(450, ctx.currentTime + 0.12);
      
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.12);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.13);
    });
  };

  const playFireball = () => {
    safePlay((ctx) => {
      // Magical Fireball: sound sweep from 600Hz down to 200Hz with high gain
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      
      osc.frequency.setValueAtTime(500, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.35);
      
      // Filter sweep to make it swooshy!
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1200, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.35);

      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
      
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start();
      osc.stop(ctx.currentTime + 0.36);
    });
  };

  const playUltimate = () => {
    safePlay((ctx) => {
      // Ultimate sound: Huge riser followed by high crash
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      const gain2 = ctx.createGain();

      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(100, ctx.currentTime);
      osc1.frequency.exponentialRampToValueAtTime(900, ctx.currentTime + 0.6);
      gain1.gain.setValueAtTime(0.15, ctx.currentTime);
      gain1.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.6);

      osc2.type = 'sawtooth';
      osc2.frequency.setValueAtTime(150, ctx.currentTime);
      osc2.frequency.setValueAtTime(300, ctx.currentTime + 0.2);
      osc2.frequency.setValueAtTime(450, ctx.currentTime + 0.4);
      gain2.gain.setValueAtTime(0.1, ctx.currentTime);
      gain2.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.6);

      osc1.connect(gain1);
      osc2.connect(gain2);
      gain1.connect(ctx.destination);
      gain2.connect(ctx.destination);

      osc1.start();
      osc2.start();
      osc1.stop(ctx.currentTime + 0.62);
      osc2.stop(ctx.currentTime + 0.62);

      // Huge explosion overlay
      setTimeout(() => {
        if (isMutedRef.current) return;
        const dur = 0.5;
        const bufferSize = ctx.sampleRate * dur;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        const lowpass = ctx.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.setValueAtTime(400, ctx.currentTime);
        lowpass.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + dur);

        const expGain = ctx.createGain();
        expGain.gain.setValueAtTime(0.45, ctx.currentTime);
        expGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + dur);

        noise.connect(lowpass);
        lowpass.connect(expGain);
        expGain.connect(ctx.destination);
        noise.start();
      }, 200);
    });
  };

  const playBell = () => {
    safePlay((ctx) => {
      // Arcade Bell / Ding sound for round starts
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      const gain2 = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(880, ctx.currentTime); // High A
      gain1.gain.setValueAtTime(0.3, ctx.currentTime);
      gain1.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);

      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1100, ctx.currentTime); // High C#
      gain2.gain.setValueAtTime(0.2, ctx.currentTime);
      gain2.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);

      osc1.connect(gain1);
      osc2.connect(gain2);
      gain1.connect(ctx.destination);
      gain2.connect(ctx.destination);

      osc1.start();
      osc2.start();
      osc1.stop(ctx.currentTime + 0.52);
      osc2.stop(ctx.currentTime + 0.52);
    });
  };

  const playWin = () => {
    safePlay((ctx) => {
      // Heroic retro synth chord progression (e.g., G4 -> B4 -> D5 -> G5)
      const notes = [392.00, 493.88, 587.33, 783.99]; // G Major triad
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.08);
        
        gain.gain.setValueAtTime(0.0, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.15, ctx.currentTime + idx * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.6 + idx * 0.05);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.start();
        osc.stop(ctx.currentTime + 0.8 + idx * 0.05);
      });
    });
  };

  const playLose = () => {
    safePlay((ctx) => {
      // Disappointing sad buzzer sliding down in pitch
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(60, ctx.currentTime + 0.5);
      
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.52);
    });
  };

  const playFreeze = () => {
    safePlay((ctx) => {
      // Crystal icy chime sound
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1200, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.25);
      
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.005, ctx.currentTime + 0.25);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.26);
    });
  };

  const playBurn = () => {
    safePlay((ctx) => {
      // Short continuous crackling burns
      const bufferSize = ctx.sampleRate * 0.15;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (i % 200 < 50 ? 0.3 : 0.01);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1500, ctx.currentTime);
      
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
      
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
    });
  };

  const toggleMute = () => {
    isMutedRef.current = !isMutedRef.current;
  };

  // Pre-initialize on browser events
  useEffect(() => {
    const triggerInit = () => {
      initAudio();
    };
    window.addEventListener('keydown', triggerInit, { once: true });
    window.addEventListener('mousedown', triggerInit, { once: true });
    return () => {
      window.removeEventListener('keydown', triggerInit);
      window.removeEventListener('mousedown', triggerInit);
    };
  }, []);

  return {
    playPunch,
    playKick,
    playHit,
    playBlock,
    playJump,
    playFireball,
    playUltimate,
    playBell,
    playWin,
    playLose,
    playFreeze,
    playBurn,
    toggleMute,
    get isMuted() { return isMutedRef.current; }
  };
}
