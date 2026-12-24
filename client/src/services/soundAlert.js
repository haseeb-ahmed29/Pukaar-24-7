let audioCtx = null;
let alarmInterval = null;

function ensureAudioContext() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx) audioCtx = new AudioContextClass();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function unlockAudioContext() {
  const ctx = ensureAudioContext();
  if (!ctx) return false;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.01);
    return true;
  } catch {
    return false;
  }
}

export function playSosAlertChime() {
  try {
    const ctx = ensureAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    // Dual-tone emergency dispatch siren cadence
    const sequence = [
      { freq: 960, start: 0, dur: 0.18 },
      { freq: 720, start: 0.2, dur: 0.18 },
      { freq: 960, start: 0.42, dur: 0.18 },
      { freq: 1180, start: 0.64, dur: 0.24 },
    ];
    sequence.forEach((step) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(step.freq, now + step.start);
      gain.gain.setValueAtTime(0.14, now + step.start);
      gain.gain.exponentialRampToValueAtTime(0.001, now + step.start + step.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + step.start);
      osc.stop(now + step.start + step.dur + 0.01);
    });
  } catch {
    // autoplay may block until user interacts
  }
}

export function startRepeatingAlarm() {
  playSosAlertChime();
  if (alarmInterval) return;
  alarmInterval = setInterval(() => {
    playSosAlertChime();
  }, 2400);
}

export function stopRepeatingAlarm() {
  if (alarmInterval) {
    clearInterval(alarmInterval);
    alarmInterval = null;
  }
}
