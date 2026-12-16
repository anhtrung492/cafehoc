/* =========================================================
   EduGame – ÂM THANH WEB AUDIO API & GIỌNG ĐỌC OFFLINE (ES Module)
   Gồm: hiệu ứng âm thanh, nhạc nền hộp nhạc, đàn Xylophone 8 phím,
   bộ trống & nhạc cụ Web Audio, giọng đọc MP3 offline + dự phòng.
   ========================================================= */
import { store } from '../storage/db.js';

let actx = null;
let bgmTimer = null;
let bgmStep = 0;
let bgmDucked = false;
let audioMap = {};
let speakToken = 0;
let currentAudio = null;

const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
let viVoices = [];
function refreshVoices() {
  if (!synth) return;
  viVoices = synth.getVoices().filter((v) => /^vi([-_]|$)/i.test(v.lang));
}
if (synth) {
  refreshVoices();
  synth.onvoiceschanged = refreshVoices;
}

export function setAudioManifest(map) {
  audioMap = map || {};
}
export function audioClipCount() {
  return Object.keys(audioMap).length;
}

export function unlockAudio() {
  if (!actx && typeof window !== 'undefined') {
    const C = window.AudioContext || window.webkitAudioContext;
    if (C) actx = new C();
  }
  if (actx && actx.state === 'suspended') actx.resume();
  if (store.settings.bgm) bgm.start();
  return actx;
}

function tone(freq, start, dur, type = 'sine', vol = 0.2, freqEnd = null) {
  if (!store.settings.sfx) return;
  const c = unlockAudio();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  const t = c.currentTime + start;
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (freqEnd) o.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.04);
}

const SCALE = [262, 294, 330, 349, 392, 440, 494, 523, 587, 659, 698, 784, 880, 988, 1047];
// 8 nốt đàn Xylophone C5 → C6
export const XYLO_NOTES = [
  { name: 'Đô',  freq: 523.25, color: '#ff595e' },
  { name: 'Rê',  freq: 587.33, color: '#ff924c' },
  { name: 'Mi',  freq: 659.25, color: '#ffca3a' },
  { name: 'Pha', freq: 698.46, color: '#8ac926' },
  { name: 'Son', freq: 783.99, color: '#2ec4b6' },
  { name: 'La',  freq: 880.00, color: '#3b9eff' },
  { name: 'Si',  freq: 987.77, color: '#8b5cf6' },
  { name: 'Đố',  freq: 1046.5, color: '#ff7aa2' },
];

export const sfx = {
  correct() { tone(660, 0, 0.14, 'triangle', 0.22); tone(880, 0.11, 0.28, 'triangle', 0.22); },
  wrong() { tone(330, 0, 0.2, 'sine', 0.14, 230); },
  pop() { tone(420, 0, 0.08, 'square', 0.06, 1380); tone(920, 0.02, 0.06, 'sine', 0.09); },
  tap() { tone(720, 0, 0.06, 'sine', 0.12); },
  win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.26, 'triangle', 0.18)); },
  note(i) { tone(SCALE[Math.abs(i) % SCALE.length], 0, 0.32, 'triangle', 0.18); },
  whoosh() { tone(220, 0, 0.22, 'sawtooth', 0.04, 780); },
  jump() { tone(280, 0, 0.16, 'sine', 0.16, 620); },
  gift() { [523, 659, 784, 1047, 1318].forEach((f, i) => tone(f, i * 0.08, 0.28, 'sine', 0.16)); },
  sparkle() { tone(1047, 0, 0.09, 'sine', 0.12); tone(1318, 0.06, 0.12, 'sine', 0.12); tone(1568, 0.12, 0.18, 'sine', 0.1); },
  xylophone(idx) {
    const n = XYLO_NOTES[idx % XYLO_NOTES.length];
    const c = unlockAudio();
    if (!c) return;
    // Âm chính + họa âm gỗ sáng trong
    [1, 2.76].forEach((mul, k) => {
      const o = c.createOscillator();
      const g = c.createGain();
      const t = c.currentTime;
      o.type = 'sine';
      o.frequency.setValueAtTime(n.freq * mul, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(k === 0 ? 0.28 : 0.08, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (k === 0 ? 0.55 : 0.14));
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + 0.6);
    });
  },
  drum(kind) {
    const c = unlockAudio();
    if (!c) return;
    const t = c.currentTime;
    if (kind === 'kick') {
      tone(150, 0, 0.24, 'sine', 0.35, 42);
    } else if (kind === 'snare') {
      const buf = c.createBuffer(1, c.sampleRate * 0.14, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.35));
      const src = c.createBufferSource();
      const g = c.createGain();
      src.buffer = buf;
      g.gain.setValueAtTime(0.24, t);
      src.connect(g).connect(c.destination);
      src.start(t);
    } else if (kind === 'bell') {
      tone(1318, 0, 0.4, 'sine', 0.18);
      tone(2637, 0, 0.25, 'sine', 0.08);
    } else if (kind === 'meow') {
      tone(620, 0, 0.16, 'triangle', 0.18, 920);
      tone(920, 0.14, 0.24, 'triangle', 0.16, 480);
    } else if (kind === 'woof') {
      tone(320, 0, 0.12, 'sawtooth', 0.12, 160);
      tone(360, 0.14, 0.14, 'sawtooth', 0.12, 150);
    } else if (kind === 'quack') {
      tone(520, 0, 0.12, 'square', 0.07, 410);
      tone(540, 0.15, 0.12, 'square', 0.07, 400);
    }
  },
};

const MELODY = [
  523, 659, 784, 659, 880, 784, 659, 0,
  587, 659, 784, 587, 523, 0, 392, 0,
  523, 659, 784, 1047, 880, 784, 659, 0,
  587, 784, 659, 587, 523, 0, 0, 0,
];

export const bgm = {
  start() {
    if (bgmTimer || !store.settings.bgm) return;
    bgmTimer = setInterval(() => {
      if (document.hidden || !store.settings.bgm || !actx || actx.state !== 'running') return;
      const f = MELODY[bgmStep++ % MELODY.length];
      if (!f) return;
      const vol = (store.settings.bgmVol || 0.22) * 0.17 * (bgmDucked ? 0.28 : 1);
      if (vol <= 0.001) return;
      const o = actx.createOscillator();
      const g = actx.createGain();
      const t = actx.currentTime;
      o.type = 'sine';
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      o.connect(g).connect(actx.destination);
      o.start(t);
      o.stop(t + 0.45);
    }, 460);
  },
  stop() {
    if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
  },
  toggle() {
    store.settings.bgm = !store.settings.bgm;
    store.saveSettings();
    if (store.settings.bgm) { unlockAudio(); this.start(); } else this.stop();
    return store.settings.bgm;
  },
  duck(on) { bgmDucked = !!on; },
};

/* ---------------- Giọng đọc offline (MP3 cục bộ -> Web Speech dự phòng) ---------------- */
function setSpeakingUI(on) {
  bgm.duck(on);
  document.querySelectorAll('.mascot-img, .repeat-btn').forEach((n) => n.classList.toggle('speaking', !!on));
}

export function stopSpeech() {
  if (synth) synth.cancel();
  if (currentAudio) {
    currentAudio.onended = currentAudio.onerror = null;
    currentAudio.pause();
    currentAudio = null;
  }
  setSpeakingUI(false);
}

export const normAudioKey = (s) =>
  String(s)
    .trim()
    .toLowerCase()
    .replace(/[!?.,…:"'“”–—]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export function setBubble(text) {
  document.querySelectorAll('[data-bubble]').forEach((b) => {
    b.textContent = text;
    b.classList.remove('bubble-pop');
    void b.offsetWidth;
    b.classList.add('bubble-pop');
  });
}

function resolveUrls(parts, fullText) {
  const fullKey = normAudioKey(fullText);
  if (fullKey && audioMap[fullKey]) return ['audio/' + audioMap[fullKey]];
  const sents = fullText.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
  if (sents.length > 1 && sents.every((s) => audioMap[normAudioKey(s)])) {
    return sents.map((s) => 'audio/' + audioMap[normAudioKey(s)]);
  }
  if (parts.length && parts.every((p) => audioMap[normAudioKey(p)])) {
    return parts.map((p) => 'audio/' + audioMap[normAudioKey(p)]);
  }
  return null;
}

function playClips(urls, token) {
  setSpeakingUI(true);
  const rate = Math.max(0.75, Math.min(1.25, store.settings.rate || 0.95));
  const vol = Math.max(0, Math.min(1, store.settings.voiceVol ?? 1));
  const audios = urls.map((u) => {
    const a = new Audio(u);
    a.preload = 'auto';
    a.playbackRate = rate;
    a.volume = vol;
    return a;
  });
  return audios
    .reduce(
      (p, a) =>
        p.then(
          () =>
            new Promise((resolve) => {
              if (token !== speakToken) return resolve();
              currentAudio = a;
              let done = false;
              const fin = () => { if (!done) { done = true; resolve(); } };
              a.onended = fin;
              a.onerror = fin;
              const pr = a.play();
              if (pr && pr.catch) pr.catch(fin);
            })
        ),
      Promise.resolve()
    )
    .then(() => {
      if (token === speakToken) {
        currentAudio = null;
        setSpeakingUI(false);
      }
    });
}

function ttsFallback(text, token) {
  return new Promise((resolve) => {
    refreshVoices();
    const v = viVoices.find((x) => /HoaiMy|NamMinh|Natural|Google/i.test(x.name)) || viVoices[0];
    if (!synth || !v) {
      setTimeout(resolve, Math.min(1800, 600 + text.length * 30));
      return;
    }
    setSpeakingUI(true);
    let done = false;
    const fin = () => {
      if (!done) {
        done = true;
        clearTimeout(guard);
        if (token === speakToken) setSpeakingUI(false);
        resolve();
      }
    };
    const guard = setTimeout(fin, 1800 + text.length * 110);
    const u = new SpeechSynthesisUtterance(text);
    u.lang = v.lang || 'vi-VN';
    u.voice = v;
    u.rate = store.settings.rate || 0.95;
    u.volume = store.settings.voiceVol ?? 1;
    u.onend = fin;
    u.onerror = fin;
    setTimeout(() => { if (token === speakToken) synth.speak(u); else fin(); }, 30);
  });
}

export function speak(parts) {
  if (!Array.isArray(parts)) parts = [parts];
  parts = parts.flat().filter((p) => p != null && p !== '').map(String);
  const text = parts.join(' ').replace(/\s+([!?.,])/g, '$1');
  setBubble(text);
  stopSpeech();
  const token = ++speakToken;
  if (!text) return Promise.resolve();
  const urls = resolveUrls(parts, text);
  if (urls) return playClips(urls, token);
  return ttsFallback(text, token);
}

export const PRAISE = ['Giỏi quá!', 'Đúng rồi!', 'Bé giỏi quá trời!', 'Hay quá nha!', 'Tuyệt vời!', 'Đúng rồi, giỏi ghê!'];
export const TRY = ['Chưa đúng rồi, bé thử lại nha!', 'Thử lại nha bé!', 'Gần đúng rồi, bé thử lần nữa nha!'];
