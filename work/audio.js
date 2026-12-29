'use strict';

// Procedural dark-fantasy Gothic BGM synthesizer & SFX mixer (zero external audio files required).
function createAudioEngine(resources) {
  let ctx = null;
  let masterBgm = null;
  let masterSfx = null;
  let muted = false;
  let bgmVol = 0.45;
  let sfxVol = 0.85;
  let stage = 'abbey';
  let intensity = 0; // 0 = lobby, 1 = normal combat, 2 = elite/boss
  let playing = false;
  let timer = null;
  let stepIndex = 0;
  const buffers = {};
  let unlocked = false;

  const rain = (typeof Audio !== 'undefined' && resources && resources.rain) ? new Audio(resources.rain) : null;
  if (rain) { rain.loop = true; rain.volume = 0.5; }

  // Stage-specific gothic musical scales (MIDI notes) & chord progressions
  const THEMES = {
    abbey: {
      bpm: [76, 98, 126],
      chords: [[50, 53, 57, 62], [46, 50, 53, 58], [48, 52, 55, 60], [45, 49, 52, 57]], // Dm - Bb - C - A
      arp: [62, 65, 69, 74, 72, 69, 65, 64, 62, 69, 70, 69, 67, 65, 64, 61],
      padType: 'sawtooth', leadType: 'triangle', filterFreq: 920
    },
    crypt: {
      bpm: [70, 92, 120],
      chords: [[54, 57, 61, 66], [52, 55, 59, 64], [50, 54, 57, 62], [49, 53, 56, 61]], // F#m - Em - D - C#
      arp: [78, 73, 76, 81, 78, 74, 73, 69, 78, 81, 83, 81, 76, 73, 71, 68],
      padType: 'sine', leadType: 'sine', filterFreq: 1450
    },
    sanctum: {
      bpm: [84, 108, 138],
      chords: [[49, 53, 56, 61], [50, 54, 57, 62], [47, 50, 54, 59], [49, 53, 56, 60]], // C# Phrygian Dominant
      arp: [61, 62, 65, 68, 69, 68, 65, 62, 61, 68, 70, 68, 65, 64, 62, 61],
      padType: 'sawtooth', leadType: 'sawtooth', filterFreq: 1120
    },
    grove: {
      bpm: [74, 96, 122],
      chords: [[52, 55, 59, 64], [48, 52, 55, 60], [50, 54, 57, 62], [47, 50, 54, 59]], // Em - C - D - Bm
      arp: [76, 71, 74, 79, 76, 74, 71, 67, 76, 79, 81, 79, 74, 71, 69, 67],
      padType: 'sine', leadType: 'triangle', filterFreq: 1320
    },
    forge: {
      bpm: [82, 104, 132],
      chords: [[45, 48, 52, 57], [46, 50, 53, 58], [43, 46, 50, 55], [45, 49, 52, 57]], // Am - Bb - Gm - A
      arp: [57, 58, 62, 64, 65, 64, 62, 58, 57, 64, 67, 65, 64, 62, 61, 57],
      padType: 'sawtooth', leadType: 'square', filterFreq: 980
    }
  };

  const midiToHz = m => 440 * Math.pow(2, (m - 69) / 12);
  const clamp01 = v => Math.max(0, Math.min(1, Number(v) || 0));

  function syncGains() {
    if (masterBgm && ctx) {
      masterBgm.gain.setTargetAtTime(muted ? 0 : bgmVol * 0.34, ctx.currentTime, 0.06);
    }
    if (masterSfx && ctx) {
      masterSfx.gain.setTargetAtTime(muted ? 0 : sfxVol, ctx.currentTime, 0.03);
    }
    if (rain) {
      const wantRain = !muted && playing && stage === 'abbey' && bgmVol > 0.01;
      rain.volume = clamp01(sfxVol * 0.48);
      if (wantRain) rain.play().catch(() => {});
      else rain.pause();
    }
  }

  function unlock() {
    if (unlocked) {
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
      syncGains();
      return;
    }
    unlocked = true;
    try {
      const AC = typeof AudioContext !== 'undefined' ? AudioContext : (typeof webkitAudioContext !== 'undefined' ? webkitAudioContext : null);
      if (!AC) return;
      ctx = new AC();
      masterBgm = ctx.createGain();
      masterSfx = ctx.createGain();
      masterBgm.connect(ctx.destination);
      masterSfx.connect(ctx.destination);
      syncGains();
      if (resources) {
        for (const n of ['rush', 'shatter', 'bolt', 'strike', 'crush', 'stride']) {
          if (!resources[n] || typeof resources[n] !== 'string' || !resources[n].includes(',')) continue;
          const bytes = Uint8Array.from(atob(resources[n].split(',')[1]), v => v.charCodeAt(0));
          ctx.decodeAudioData(bytes.buffer).then(buf => { buffers[n] = buf; }).catch(() => {});
        }
      }
    } catch {
      ctx = null;
    }
  }

  function playNote(freq, dur, vol, type, filterHz, detune = 0) {
    if (!ctx || !masterBgm || muted || bgmVol <= 0.005) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const flt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (detune) osc.detune.setValueAtTime(detune, now);
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(filterHz, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + Math.min(0.06, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(flt).connect(g).connect(masterBgm);
    osc.start(now);
    osc.stop(now + dur + 0.04);
  }

  function playPerc(accent) {
    if (!ctx || !masterBgm || muted || bgmVol <= 0.005) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(accent ? 115 : 82, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.14);
    g.gain.setValueAtTime(accent ? 0.42 : 0.22, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(g).connect(masterBgm);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  function scheduleNext() {
    if (!playing) return;
    const theme = THEMES[stage] || THEMES.abbey;
    const bpm = theme.bpm[Math.min(2, Math.max(0, intensity))];
    const stepMs = Math.round((60000 / bpm) / 2); // eighth note
    if (ctx && ctx.state === 'running' && !muted && bgmVol > 0.005) {
      const bar = Math.floor(stepIndex / 8) % theme.chords.length;
      const beat = stepIndex % 8;
      const chord = theme.chords[bar];
      // Organ / Choir Pad on bar start
      if (beat === 0) {
        const dur = (stepMs * 8.2) / 1000;
        for (let i = 0; i < chord.length; i++) {
          playNote(midiToHz(chord[i]), dur, 0.075, theme.padType, theme.filterFreq, i % 2 ? 5 : -5);
        }
        // Deep cathedral bass pedal
        playNote(midiToHz(chord[0] - 12), dur, 0.14, 'sawtooth', intensity >= 2 ? 320 : 210);
      }
      // Melancholic Gothic Arpeggio
      if (intensity >= 1 || beat % 2 === 0) {
        const note = theme.arp[stepIndex % theme.arp.length];
        const arpDur = (stepMs * (stage === 'crypt' ? 2.4 : 1.3)) / 1000;
        playNote(midiToHz(note), arpDur, intensity >= 2 ? 0.13 : 0.09, theme.leadType, theme.filterFreq * 1.4);
      }
      // Dynamic Boss / Combat War Percussion + Low Brass
      if (intensity >= 1 && (beat === 0 || beat === 4 || (intensity >= 2 && (beat === 2 || beat === 6 || beat === 7)))) {
        playPerc(beat === 0 || (intensity >= 2 && beat === 4));
      }
      if (intensity >= 2 && (beat === 0 || beat === 3 || beat === 6)) {
        playNote(midiToHz(chord[0] - 12), 0.24, 0.15, 'sawtooth', 480);
      }
    }
    stepIndex = (stepIndex + 1) % 64;
    if (typeof setTimeout === 'function') timer = setTimeout(scheduleNext, stepMs);
  }

  function startBgm() {
    if (playing) { syncGains(); return; }
    playing = true;
    syncGains();
    scheduleNext();
  }

  function stopBgm() {
    playing = false;
    if (timer && typeof clearTimeout === 'function') { clearTimeout(timer); timer = null; }
    if (rain) rain.pause();
  }

  function playSfx(name, vol = 0.5, rate = 1) {
    if (muted || sfxVol <= 0.005 || !ctx || !masterSfx) return;
    if (buffers[name]) {
      const node = ctx.createBufferSource();
      const gain = ctx.createGain();
      node.buffer = buffers[name];
      node.playbackRate.value = rate;
      gain.gain.value = vol;
      node.connect(gain).connect(masterSfx);
      node.start(0, name === 'crush' ? 0.084 : 0);
      return;
    }
    // Synthesized fallback for special 3.0 effects (ult, timestop, loot)
    if (name === 'ult' || name === 'timestop' || name === 'loot') {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = name === 'timestop' ? 'sine' : 'sawtooth';
      const f0 = name === 'timestop' ? 660 : name === 'loot' ? 520 : 180;
      const f1 = name === 'timestop' ? 92 : name === 'loot' ? 1040 : 48;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f1, now + (name === 'loot' ? 0.24 : 0.65));
      g.gain.setValueAtTime(vol * 0.45, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + (name === 'loot' ? 0.28 : 0.72));
      osc.connect(g).connect(masterSfx);
      osc.start(now);
      osc.stop(now + 0.75);
    }
  }

  return {
    unlock,
    startBgm,
    stopBgm,
    playSfx,
    setStage(id) { if (THEMES[id]) { stage = id; syncGains(); } },
    setIntensity(lv) { intensity = Math.max(0, Math.min(2, lv | 0)); },
    setMuted(m) { muted = Boolean(m); syncGains(); },
    setBgmVolume(v) { bgmVol = clamp01(v); syncGains(); },
    setSfxVolume(v) { sfxVol = clamp01(v); syncGains(); },
    getState() { return { muted, bgmVol, sfxVol, stage, intensity, playing }; }
  };
}
