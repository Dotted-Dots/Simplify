import { useCallback } from "react";

function createReverb(ctx: AudioContext, duration = 1.4, decay = 0.6) {
  const length = Math.floor(ctx.sampleRate * duration);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
    }
  }
  const conv = ctx.createConvolver();
  conv.buffer = impulse;
  return conv;
}

function playOrganicSound(type: "tink" | "thud" | "flick") {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();

    if (type === "tink") {
      // Futuristic reverb-drenched synth pad — two harmonics, slow attack, long shimmer
      const reverb = createReverb(ctx, 1.8, 0.7);
      const masterGain = ctx.createGain();
      reverb.connect(masterGain);
      masterGain.connect(ctx.destination);

      // Dry path (subtle direct signal)
      const dryGain = ctx.createGain();
      dryGain.gain.value = 0.08;
      dryGain.connect(ctx.destination);

      // Wet path into reverb
      masterGain.gain.value = 0.18;

      // Chord: perfect fifth (C5 + G5) → pure, open, futuristic
      const frequencies = [523.25, 784.0, 392.0]; // C5, G5, G4
      const delays     = [0,      0.04,  0.09];

      frequencies.forEach((freq, idx) => {
        const t = ctx.currentTime + delays[idx];

        const osc = ctx.createOscillator();
        const osc2 = ctx.createOscillator(); // sub-harmonic shimmer
        const env = ctx.createGain();
        const lpf = ctx.createBiquadFilter();

        osc.type = "sine";
        osc.frequency.value = freq;

        osc2.type = "sine";
        osc2.frequency.value = freq * 2.005; // octave + tiny detune → shimmer
        osc2.detune.value = 6;

        lpf.type = "lowpass";
        lpf.frequency.value = 2200;
        lpf.Q.value = 0.6;

        osc.connect(lpf);
        osc2.connect(lpf);
        lpf.connect(env);
        env.connect(reverb);
        env.connect(dryGain);

        // Slow attack, long smooth decay — pad feel
        const vol = idx === 0 ? 0.32 : idx === 1 ? 0.22 : 0.14;
        env.gain.setValueAtTime(0, t);
        env.gain.linearRampToValueAtTime(vol, t + 0.09 + idx * 0.03);
        env.gain.setValueAtTime(vol, t + 0.15 + idx * 0.02);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 1.4 + idx * 0.2);

        osc.start(t);
        osc.stop(t + 1.6);
        osc2.start(t + 0.06);
        osc2.stop(t + 1.6);
      });

      // Very high ethereal shimmer on top (1-2 octaves up, filtered)
      const shimmer = ctx.createOscillator();
      const shimGain = ctx.createGain();
      const shimFilter = ctx.createBiquadFilter();
      shimmer.type = "sine";
      shimmer.frequency.setValueAtTime(2093, ctx.currentTime + 0.1);
      shimmer.frequency.linearRampToValueAtTime(2800, ctx.currentTime + 0.9);
      shimFilter.type = "highpass";
      shimFilter.frequency.value = 1800;
      shimGain.gain.setValueAtTime(0, ctx.currentTime + 0.1);
      shimGain.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 0.22);
      shimGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.2);
      shimmer.connect(shimFilter);
      shimFilter.connect(shimGain);
      shimGain.connect(reverb);
      shimmer.start(ctx.currentTime + 0.1);
      shimmer.stop(ctx.currentTime + 1.3);

      setTimeout(() => ctx.close(), 2800);

    } else if (type === "thud") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      filter.type = "lowpass";
      filter.frequency.value = 280;
      osc.type = "sine";
      osc.frequency.setValueAtTime(160, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(60, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.4, ctx.currentTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.22);
      setTimeout(() => ctx.close(), 400);

    } else if (type === "flick") {
      const bufferSize = Math.floor(ctx.sampleRate * 0.04);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 3);
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 3500;
      filter.Q.value = 0.5;
      const gain = ctx.createGain();
      gain.gain.value = 0.28;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start(ctx.currentTime);
      setTimeout(() => ctx.close(), 300);
    }
  } catch {
    // Audio not available
  }
}

export function useAudio() {
  const playSound = useCallback((type: "correct" | "wrong" | "navigate") => {
    if (type === "correct") playOrganicSound("tink");
    else if (type === "wrong") playOrganicSound("thud");
    else if (type === "navigate") playOrganicSound("flick");
  }, []);

  return { playSound };
}
