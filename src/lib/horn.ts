let context: AudioContext | null = null;

/** Two notes a fourth apart, close to the air horn on a lorry. Only ever plays on a press. */
export function honk() {
  try {
    context ??= new AudioContext();
    const ctx = context;
    void ctx.resume();
    const out = ctx.createGain();
    const soften = ctx.createBiquadFilter();
    soften.type = "lowpass";
    soften.frequency.value = 1900;
    soften.connect(out).connect(ctx.destination);
    const beats: [number, number][] = [
      [0, 0.16],
      [0.22, 0.62],
    ];
    out.gain.value = 0;
    for (const [at, end] of beats) {
      const t = ctx.currentTime + at;
      out.gain.setValueAtTime(0, t);
      out.gain.linearRampToValueAtTime(0.13, t + 0.025);
      out.gain.setValueAtTime(0.13, ctx.currentTime + end - 0.05);
      out.gain.linearRampToValueAtTime(0, ctx.currentTime + end);
    }
    for (const hz of [311, 415, 417]) {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = hz;
      o.connect(soften);
      o.start();
      o.stop(ctx.currentTime + 0.7);
    }
  } catch {
    // No audio device: the lamps still flash.
  }
}
