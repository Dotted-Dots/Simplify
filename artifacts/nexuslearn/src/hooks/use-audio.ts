import { useCallback } from "react";

function playOrganicSound(type: "tink" | "thud" | "flick") {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();

    if (type === "tink") {
      // Futuristic "victory arpeggio" — 4-note rising sequence with shimmer
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
      const delays = [0, 0.06, 0.12, 0.19];

      notes.forEach((freq, i) => {
        const t = ctx.currentTime + delays[i];
        const osc = ctx.createOscillator();
        const osc2 = ctx.createOscillator(); // slight detune for shimmer
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();

        osc.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        filter.type = "lowpass";
        filter.frequency.value = 4000 + i * 800;

        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.setValueAtTime(freq * 1.003, t + 0.02); // micro-bend

        osc2.type = "sine";
        osc2.frequency.setValueAtTime(freq * 1.006, t); // detuned shimmer

        const vol = i === notes.length - 1 ? 0.22 : 0.18;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(vol, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t + (i === notes.length - 1 ? 0.55 : 0.22));

        osc.start(t); osc.stop(t + 0.6);
        osc2.start(t); osc2.stop(t + 0.6);
      });

      // Final chord "bloom" — all three top notes at once after arpeggio
      [659.25, 783.99, 1046.5].forEach((freq, i) => {
        const t = ctx.currentTime + 0.28;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = "sine";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.07, t + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        osc.start(t); osc.stop(t + 0.55);
      });

      // High shimmer sweep on top
      const sweep = ctx.createOscillator();
      const sweepGain = ctx.createGain();
      const sweepFilter = ctx.createBiquadFilter();
      sweep.connect(sweepFilter);
      sweepFilter.connect(sweepGain);
      sweepGain.connect(ctx.destination);
      sweepFilter.type = "highpass";
      sweepFilter.frequency.value = 3000;
      sweep.type = "sine";
      sweep.frequency.setValueAtTime(2093, ctx.currentTime + 0.18);
      sweep.frequency.exponentialRampToValueAtTime(4186, ctx.currentTime + 0.45);
      sweepGain.gain.setValueAtTime(0, ctx.currentTime + 0.18);
      sweepGain.gain.linearRampToValueAtTime(0.09, ctx.currentTime + 0.24);
      sweepGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
      sweep.start(ctx.currentTime + 0.18);
      sweep.stop(ctx.currentTime + 0.6);

      setTimeout(() => ctx.close(), 800);

    } else if (type === "thud") {
      // Muted 'thud' — low, very short, like a muted drum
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
      // Paper-flick — brief broadband transient
      const bufferSize = ctx.sampleRate * 0.04;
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
  } catch (e) {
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
