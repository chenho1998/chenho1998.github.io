// A tiny sound maker. Games describe their sounds with tone() and hiss(); no audio files needed.
export function synth(store, portal) {
  let ac, bus, noise, loop;
  const level = () => store.muted || portal.muted ? 0 : 0.85;
  const s = {
    wake() {                                    // browsers only allow sound after a tap or key press
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      if (!ac) {
        ac = new A(); bus = ac.createGain(); bus.gain.value = level(); bus.connect(ac.createDynamicsCompressor()).connect(ac.destination);
        noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        const src = ac.createBufferSource(), f = ac.createBiquadFilter(); src.buffer = noise; src.loop = true; loop = { f, g: ac.createGain() }; loop.g.gain.value = 0; src.connect(f).connect(loop.g).connect(bus); src.start();
      }
      if (ac.state === 'suspended') ac.resume().catch(() => {});
    },
    sleep(on) { if (ac) (on ? ac.suspend() : ac.resume()).catch(() => {}); },
    mute() { store.muted = !store.muted; s.sync(); },
    sync() { if (bus) bus.gain.value = level(); },
    tone(type, from, to, len, vol, at = 0) {
      if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len * 0.7);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(bus); o.start(t); o.stop(t + len);
    },
    hiss(type, from, to, q, len, vol, at = 0) {
      if (!ac) return; const t = ac.currentTime + at, src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); src.connect(f).connect(g).connect(bus); src.start(t, Math.random() * 0.5); src.stop(t + len);
    },
    hum(vol, type = 'highpass', freq = 4200) { if (ac) { loop.f.type = type; loop.f.frequency.value = freq; loop.g.gain.setTargetAtTime(vol, ac.currentTime, 0.03); } },   // the running timer
    run(notes, gap, play) { notes.forEach((n, i) => play(n, i * gap)); },
  };
  return s;
}
