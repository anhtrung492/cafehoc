/* =========================================================
   EduGame – TIỆN ÍCH DOM, CẢM ỨNG, PHÁO HOA & KHÓA PHỤ HUYNH (ES Module)
   ========================================================= */
import { stopSpeech, speak } from '../audio/sound.js';
import { store } from '../storage/db.js';

export const COLORS = ['#ff7aa2', '#ffca3a', '#4ea8ff', '#52c468', '#9b72ff', '#ff924c', '#2ec4b6', '#ff595e'];

export const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
export const sample = (arr, n) => shuffle(arr).slice(0, n);
export const stripTone = (s) =>
  s.normalize('NFD').replace(/[\u0300\u0301\u0303\u0309\u0323]/g, '').normalize('NFC');

export const inside = (x, y, node) => {
  const r = node.getBoundingClientRect();
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
};

export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const k in attrs) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k === 'html') node.innerHTML = v;
    else if (k === 'style') node.style.cssText = v;
    else if (k === 'on') for (const ev in v) node.addEventListener(ev, v[ev]);
    else node.setAttribute(k, v === true ? '' : v);
  }
  children.forEach((c) => {
    if (c == null || c === false) return;
    node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  });
  return node;
}

export function img(src, fallbackEmoji = '⭐', cls = '') {
  const wrap = el('span', { class: 'img-wrap ' + cls });
  const im = el('img', { src, alt: '', draggable: 'false' });
  im.onerror = () => {
    wrap.innerHTML = '';
    wrap.append(el('span', { class: 'img-fallback', text: fallbackEmoji }));
  };
  wrap.append(im);
  return wrap;
}

export function mascotBubble(text = '', small = false) {
  return el('div', { class: 'mascot-talk' + (small ? ' small' : '') }, [
    img('assets/images/mascot.jpg', '🦉', 'mascot-img'),
    el('div', { class: 'bubble', 'data-bubble': '', text }),
  ]);
}

export function draggable(node, opts) {
  let sx = 0, sy = 0, dragging = false, pid = null;
  node.style.touchAction = 'none';
  node.addEventListener('pointerdown', (e) => {
    if (pid !== null) return;
    pid = e.pointerId;
    sx = e.clientX; sy = e.clientY; dragging = false;
    try { node.setPointerCapture(pid); } catch { /* bỏ qua */ }
  });
  node.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pid) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (!dragging && Math.hypot(dx, dy) > 8) {
      dragging = true;
      node.classList.add('dragging');
      opts.onStart?.(e.clientX, e.clientY);
    }
    if (dragging) {
      if (!opts.customMove) node.style.transform = `translate(${dx}px, ${dy}px) scale(1.12)`;
      opts.onMove?.(e.clientX, e.clientY, dx, dy);
    }
  });
  const end = (e) => {
    if (e.pointerId !== pid) return;
    pid = null;
    const wasDrag = dragging;
    dragging = false;
    node.classList.remove('dragging');
    if (!opts.customMove) node.style.transform = '';
    if (wasDrag) opts.onDrop?.(e.clientX, e.clientY);
    else if (e.type === 'pointerup') opts.onTap?.();
  };
  node.addEventListener('pointerup', end);
  node.addEventListener('pointercancel', end);
}

let cleanups = [];
export function mount(node) {
  cleanups.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } });
  cleanups = [];
  stopSpeech();
  const app = document.getElementById('app');
  app.innerHTML = '';
  app.append(node);
}
export function onUnmount(fn) {
  cleanups.push(fn);
}

export function confetti(count = 40) {
  const layer = el('div', { class: 'confetti-layer' });
  const pieces = ['⭐', '🌟', '🎈', '🎉', '💖', '✨'];
  for (let i = 0; i < count; i++) {
    layer.append(el('span', {
      class: 'confetti',
      text: Math.random() < 0.5 ? pick(pieces) : '',
      style: `left:${Math.random() * 100}%; animation-delay:${Math.random() * 0.7}s; animation-duration:${2 + Math.random() * 1.4}s; background:${Math.random() < 0.5 ? pick(COLORS) : 'transparent'}`,
    }));
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), 3800);
}

export function holdButton(label, onDone, ms = 2500, onTap = null) {
  const fill = el('span', { class: 'hold-fill' });
  const b = el('button', { class: 'hold-btn' }, [fill, el('span', { class: 'hold-label', text: label })]);
  let raf = null, held = 0, start = 0;
  const reset = () => { cancelAnimationFrame(raf); raf = null; b.style.setProperty('--p', 0); };
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    start = performance.now();
    held = 0;
    const step = (now) => {
      held = now - start;
      const p = Math.min(1, held / ms);
      b.style.setProperty('--p', p);
      if (p >= 1) { reset(); onDone(); } else raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  });
  b.addEventListener('pointerup', () => {
    const wasTap = raf !== null && held < 350;
    reset();
    if (wasTap && onTap) onTap();
  });
  ['pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, reset));
  return b;
}

export function openParentGate(onPass) {
  const a = rand(6, 9), b = rand(4, 9);
  const ans = a * b;
  const opts = new Set([ans]);
  while (opts.size < 4) opts.add(ans + pick([-6, -4, -3, -2, 1, 2, 3, 4, 6]));
  const err = el('p', { class: 'gate-err' });
  const ov = el('div', { class: 'overlay gate-overlay' }, [
    el('div', { class: 'reward-card gate-card' }, [
      el('h3', { text: '🔒 Dành cho Phụ huynh' }),
      el('p', { text: 'Trả lời phép tính để mở khóa:' }),
      el('div', { class: 'gate-math', text: `${a} × ${b} = ?` }),
      el('div', { class: 'gate-opts' }, shuffle([...opts]).map((v) =>
        el('button', {
          class: 'small-btn gate-opt',
          text: String(v),
          on: { click: () => { if (v === ans) { ov.remove(); onPass(); } else err.textContent = 'Chưa đúng, phụ huynh thử lại nhé!'; } },
        })
      )),
      err,
      el('div', { class: 'gate-or' }, [
        holdButton('Hoặc giữ 2.5 giây để mở', () => { ov.remove(); onPass(); }),
        el('button', { class: 'small-btn', text: '✖ Đóng', on: { click: () => ov.remove() } }),
      ]),
    ]),
  ]);
  document.body.append(ov);
}

let playedMs = 0, lastTick = Date.now(), extraDaily = 0;
export function resetPlayTimer() { playedMs = 0; lastTick = Date.now(); }

export function startBreakMonitor() {
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  setInterval(() => {
    const now = Date.now();
    const dt = now - lastTick;
    lastTick = now;
    if (document.hidden || document.querySelector('.break-overlay, .parent, .welcome')) return;
    playedMs += dt;
    store.addPlayMinutes(dt / 60000);
    const s = store.settings;
    const todayMin = store.profile().dailyPlay.minutes;

    if (s.dailyLimitMinutes > 0 && todayMin >= s.dailyLimitMinutes + extraDaily) {
      stopSpeech();
      const ov = el('div', { class: 'overlay break-overlay' }, [
        el('div', { class: 'reward-card' }, [
          img('assets/images/mascot.jpg', '🦉', 'reward-mascot'),
          el('h2', { text: 'Hết giờ chơi hôm nay rồi! 🌙' }),
          el('p', { text: `Hôm nay bé đã chơi ${Math.round(todayMin)} phút rồi. Mai mình lại chơi tiếp nha!` }),
          holdButton('Phụ huynh: giữ để thêm 15 phút', () => { extraDaily += 15; playedMs = 0; ov.remove(); }),
        ]),
      ]);
      document.body.append(ov);
      speak('Hết giờ chơi hôm nay rồi! Mai mình lại chơi tiếp nha!');
      return;
    }
    if (s.breakMinutes > 0 && playedMs > s.breakMinutes * 60000) {
      stopSpeech();
      const ov = el('div', { class: 'overlay break-overlay' }, [
        el('div', { class: 'reward-card' }, [
          img('assets/images/mascot.jpg', '🦉', 'reward-mascot'),
          el('h2', { text: 'Bé nghỉ mắt chút nha! 😴' }),
          el('p', { text: 'Bé đã chơi lâu rồi. Mình đi uống nước, nhìn ra xa một chút nha!' }),
          holdButton('Phụ huynh: giữ để chơi tiếp', () => { playedMs = 0; ov.remove(); }),
        ]),
      ]);
      document.body.append(ov);
      speak('Bé đã chơi lâu rồi. Mình nghỉ mắt chút nha!');
    }
  }, 15000);
}
