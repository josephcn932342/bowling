/* 全部即時合成，沒有外部音檔。 */
const Sound = (() => {
  let ac, out, noise, rollG, rollF, sizG, muted = false;
  function unlock() {
    if (!ac) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      ac = new A(); out = ac.createDynamicsCompressor();
      const g = ac.createGain(); g.gain.value = 0.9; out.connect(g).connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const n = ac.createBufferSource(); n.buffer = noise; n.loop = true;
      rollF = ac.createBiquadFilter(); rollF.type = 'lowpass'; rollF.frequency.value = 180; rollF.Q.value = 2;
      rollG = ac.createGain(); rollG.gain.value = 0; n.connect(rollF).connect(rollG).connect(out); n.start();
      const hi = ac.createBiquadFilter(); hi.type = 'highpass'; hi.frequency.value = 4200; sizG = ac.createGain(); sizG.gain.value = 0; n.connect(hi).connect(sizG).connect(out);
    }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  }
  const ok = () => ac && ac.state === 'running' && !muted;
  function burst(freq, q, dur, vol, at = 0, type = 'bandpass') {
    if (!ok()) return; const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 1.5, dur + 0.05);
  }
  function tone(freq, dur, vol, at = 0, type = 'triangle', to) {
    if (!ok()) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05);
  }
  const N = m => 440 * 2 ** ((m - 69) / 12);
  return {
    unlock, ready: () => !!ac && ac.state === 'running',
    get muted() { return muted; }, set muted(v) { muted = v; if (rollG) rollG.gain.value = sizG.gain.value = 0; },
    roll(l, v) { if (!rollG) return; const t = ac.currentTime; rollG.gain.setTargetAtTime(ok() ? l : 0, t, 0.06); rollF.frequency.setTargetAtTime(110 + v * 26, t, 0.1); },
    sizzle(l) { if (sizG) sizG.gain.setTargetAtTime(ok() ? l : 0, ac.currentTime, 0.08); },
    splash(v = 1) { burst(900, 0.6, 0.22, 0.32 * v); burst(2600, 0.8, 0.12, 0.16 * v, 0.03); tone(420, 0.12, 0.12 * v, 0.02, 'sine', 180); },
    tear() { burst(3200, 1.4, 0.09, 0.5); burst(1800, 1, 0.16, 0.4, 0.06); },
    pop(n = 0) { tone(N(72 + Math.min(12, n * 2)), 0.12, 0.24); tone(N(79 + Math.min(12, n * 2)), 0.16, 0.16, 0.05); },
    ding() { tone(N(88), 0.5, 0.22, 0, 'sine'); tone(N(95), 0.4, 0.1, 0.02, 'sine'); },
    flip() { burst(1500, 1, 0.08, 0.35); tone(170, 0.08, 0.3, 0.02, 'sine', 90); },
    fire() { burst(420, 0.5, 0.7, 0.7); burst(1100, 0.5, 0.4, 0.3, 0.05); },
    beep(hi) { tone(hi ? N(81) : N(69), hi ? 0.4 : 0.14, 0.25, 0, 'square'); },
    drop() { tone(95, 0.25, 0.7, 0, 'sine', 45); burst(300, 1, 0.12, 0.5); },
    pin(f) { const v = Math.min(0.75, 0.08 + f * 0.09), p = 900 + Math.random() * 900; burst(p, 9, 0.1, v); tone(p * 0.62, 0.07, v * 0.5, 0, 'square'); },
    crash(v) { burst(700, 0.7, 0.35, Math.min(1, 0.35 + v * 0.07)); burst(2100, 1.2, 0.16, 0.4); tone(120, 0.2, 0.6, 0, 'sine', 50); },
    gutter() { tone(150, 0.4, 0.5, 0, 'sine', 55); burst(220, 1, 0.5, 0.5); },
    whoosh() { burst(500, 0.8, 0.28, 0.4); burst(1200, 0.8, 0.18, 0.2, 0.05); },
    click() { tone(620, 0.05, 0.18, 0, 'square'); },
    turn() { tone(N(67), 0.14, 0.2); tone(N(74), 0.22, 0.2, 0.11); },
    good() { [60, 64, 69, 72].forEach((m, i) => tone(N(m), 0.2, 0.22, i * 0.08)); },
    strike() { [57, 64, 69, 73, 76, 81].forEach((m, i) => { tone(N(m), 0.32, 0.24, i * 0.075); tone(N(m + 12), 0.2, 0.1, i * 0.075, 'square'); }); [69, 73, 76].forEach(m => tone(N(m), 0.9, 0.16, 0.5)); burst(5000, 0.5, 0.7, 0.2, 0.45, 'highpass'); },
    sad() { tone(N(58), 0.25, 0.2); tone(N(54), 0.45, 0.2, 0.2); }
  };
})();
