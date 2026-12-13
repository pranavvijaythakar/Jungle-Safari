'use strict';

function createJungleAudio(button) {
  let context;
  let active = false;
  let timer;
  let sources = [];

  function bird(at, pitch, length) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(pitch, at);
    oscillator.frequency.exponentialRampToValueAtTime(pitch * 1.34, at + length * 0.43);
    oscillator.frequency.exponentialRampToValueAtTime(pitch * 0.82, at + length);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.032, at + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(at);
    oscillator.stop(at + length + 0.02);
  }

  function begin() {
    context ??= new (window.AudioContext || window.webkitAudioContext)();
    context.resume();
    if (active) return;
    active = true;
    const buffer = context.createBuffer(1, context.sampleRate * 3, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    for (const [low, high, volume] of [[250, 1700, 0.02], [70, 400, 0.013]]) {
      const noise = context.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = (low + high) / 2;
      filter.Q.value = 0.45;
      const gain = context.createGain();
      gain.gain.value = volume;
      noise.connect(filter).connect(gain).connect(context.destination);
      noise.start();
      sources.push(noise);
    }
    timer = setInterval(() => {
      if (context.state !== 'running') return;
      const now = context.currentTime + 0.04;
      const pitch = 720 + Math.random() * 1350;
      bird(now, pitch, 0.12 + Math.random() * 0.2);
      if (Math.random() > 0.4) bird(now + 0.18, pitch * 1.05, 0.14);
    }, 1600);
    button.textContent = 'Sound on';
    button.setAttribute('aria-pressed', 'true');
  }

  function stop() {
    if (!active) return;
    active = false;
    clearInterval(timer);
    for (const source of sources) source.stop();
    sources = [];
    context.suspend();
    button.textContent = 'Sound off';
    button.setAttribute('aria-pressed', 'false');
  }

  button.addEventListener('click', () => active ? stop() : begin());
  return { begin, stop };
}
