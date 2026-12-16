/* =========================================================
   EduGame – TRÒ CHƠI CANVAS 2D & SVG TƯƠNG TÁC (ES Module)
   Gồm: Bóp bong bóng Canvas 2D, Bắt bướm Canvas 2D, Tô chữ Canvas 2D,
   Vẽ tự do Canvas 2D (+ lưu IndexedDB), Tô màu SVG, Nối nét chấm, Tangram
   ========================================================= */
import { el, COLORS, rand, pick, sample, draggable } from '../ui/dom.js';
import { sfx, speak } from '../audio/sound.js';
import { store } from '../storage/db.js';

const PALETTE = ['#ff595e', '#ff924c', '#ffca3a', '#52c468', '#3b9eff', '#9b72ff', '#ff7aa2', '#2ec4b6', '#a46c3e', '#ffffff'];

/* 1. BÓP BONG BÓNG CANVAS 2D (hiệu ứng vỡ hạt lung linh 60fps trên iPad) */
export function bubblePopCanvas(content) {
  return (ctx) => {
    const GOAL = { age3: 8, age4: 10, age5: 12 }[ctx.age] || 8;
    const W = 720, H = 460;
    const cv = el('canvas', { class: 'game-canvas-2d', width: W, height: H });
    const g = cv.getContext('2d');
    ctx.stage.append(cv);
    ctx.setProgress(0, GOAL);

    let popped = 0;
    const bubbles = [];
    const particles = [];

    function spawn() {
      if (popped >= GOAL || bubbles.length >= 6) return;
      const r = { age3: 54, age4: 46, age5: 38 }[ctx.age] || 48;
      bubbles.push({
        x: rand(r + 20, W - r - 20),
        y: H + r + 10,
        r,
        vy: 1.0 + Math.random() * 0.9,
        wobble: Math.random() * Math.PI * 2,
        color: pick(COLORS),
      });
    }

    function burst(x, y, color) {
      for (let i = 0; i < 14; i++) {
        const ang = (Math.PI * 2 * i) / 14;
        particles.push({ x, y, vx: Math.cos(ang) * (2 + Math.random() * 4), vy: Math.sin(ang) * (2 + Math.random() * 4), r: 6 + Math.random() * 6, color, life: 1 });
      }
    }

    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const rect = cv.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * W;
      const y = ((e.clientY - rect.top) / rect.height) * H;
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        if (Math.hypot(x - b.x, y - b.y) <= b.r + 12) {
          bubbles.splice(i, 1);
          burst(b.x, b.y, b.color);
          sfx.pop();
          popped++;
          ctx.setProgress(popped, GOAL);
          speak(content.numWords[popped] || String(popped));
          if (popped >= GOAL) ctx.timeout(() => ctx.finish(3), 850);
          break;
        }
      }
    });

    function tick() {
      // Nền bầu trời pastel
      const sky = g.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#c2e9ff');
      sky.addColorStop(1, '#eef9ff');
      g.fillStyle = sky;
      g.fillRect(0, 0, W, H);

      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        b.y -= b.vy;
        b.wobble += 0.04;
        const bx = b.x + Math.sin(b.wobble) * 14;
        // Bóng 3D pastel
        g.save();
        g.beginPath();
        g.arc(bx, b.y, b.r, 0, Math.PI * 2);
        const grad = g.createRadialGradient(bx - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.1, bx, b.y, b.r);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.35, b.color);
        grad.addColorStop(1, b.color);
        g.globalAlpha = 0.88;
        g.fillStyle = grad;
        g.fill();
        g.lineWidth = 4;
        g.strokeStyle = 'rgba(255,255,255,0.85)';
        g.stroke();
        // Điểm sáng 3D
        g.fillStyle = 'rgba(255,255,255,0.85)';
        g.beginPath();
        g.ellipse(bx - b.r * 0.32, b.y - b.r * 0.32, b.r * 0.2, b.r * 0.12, -0.6, 0, Math.PI * 2);
        g.fill();
        g.restore();
        if (b.y < -b.r - 10) bubbles.splice(i, 1);
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx; p.y += p.vy; p.life -= 0.04;
        if (p.life <= 0) { particles.splice(i, 1); continue; }
        g.save();
        g.globalAlpha = p.life;
        g.fillStyle = p.color;
        g.beginPath();
        g.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      ctx.raf(tick);
    }

    spawn();
    ctx.interval(spawn, 1100);
    ctx.raf(tick);
    ctx.onRepeat = () => ctx.speak('Bé chạm vào bong bóng để bóp nha!');
    ctx.speak('Bé chạm vào bong bóng để bóp nha!');
  };
}

/* 2. BẮT BƯỚM LƯỚT TAY CANVAS 2D (tập vận động tinh cho bé 3–5 tuổi) */
export function butterflyCanvas(content) {
  return (ctx) => {
    const GOAL = { age3: 7, age4: 9, age5: 11 }[ctx.age] || 8;
    const W = 720, H = 460;
    const cv = el('canvas', { class: 'game-canvas-2d', width: W, height: H });
    const g = cv.getContext('2d');
    ctx.stage.append(cv);
    ctx.setProgress(0, GOAL);

    let caught = 0, cooldown = 0, wing = 0;
    const bf = { x: W / 2, y: H / 2, tx: rand(90, W - 90), ty: rand(90, H - 90), color: '#ff7aa2' };
    const sparks = [];

    function addSpark(x, y, col, n = 1) {
      for (let i = 0; i < n; i++) {
        sparks.push({ x, y, vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.5) * 5, r: 6 + Math.random() * 7, color: col || pick(COLORS), life: 1 });
      }
    }

    function checkHit(e) {
      const rect = cv.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * W;
      const y = ((e.clientY - rect.top) / rect.height) * H;
      addSpark(x, y, '#ffca3a', 1);
      if (cooldown > 0 || caught >= GOAL) return;
      if (Math.hypot(x - bf.x, y - bf.y) < 62) {
        caught++;
        cooldown = 28;
        sfx.sparkle();
        addSpark(bf.x, bf.y, bf.color, 18);
        ctx.setProgress(caught, GOAL);
        speak(content.numWords[caught] || String(caught));
        if (caught >= GOAL) {
          ctx.timeout(() => ctx.finish(3), 750);
        } else {
          bf.x = rand(100, W - 100);
          bf.y = rand(90, H - 90);
          bf.tx = rand(90, W - 90);
          bf.ty = rand(90, H - 90);
          bf.color = pick(COLORS);
        }
      }
    }
    cv.addEventListener('pointermove', checkHit);
    cv.addEventListener('pointerdown', (e) => { e.preventDefault(); checkHit(e); });

    function drawButterfly(x, y, flap, col) {
      g.save();
      g.translate(x, y);
      const s = 0.72 + Math.sin(flap) * 0.25;
      g.fillStyle = col;
      g.strokeStyle = '#5a4636';
      g.lineWidth = 3.5;
      // 4 cánh tròn dễ thương
      [[-28 * s, -14, 28 * s, 22], [28 * s, -14, 28 * s, 22], [-22 * s, 16, 20 * s, 16], [22 * s, 16, 20 * s, 16]].forEach(([cx, cy, rx, ry]) => {
        g.beginPath(); g.ellipse(cx, cy, Math.max(6, rx), ry, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      });
      // Thân bướm
      g.fillStyle = '#5a4636';
      g.beginPath(); g.ellipse(0, 2, 7, 26, 0, 0, Math.PI * 2); g.fill();
      g.restore();
    }

    function tick() {
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#d8f3ff');
      bg.addColorStop(0.75, '#eefbe8');
      bg.addColorStop(1, '#b8e994');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);

      if (cooldown > 0) cooldown--;
      wing += 0.22;
      const dx = bf.tx - bf.x, dy = bf.ty - bf.y;
      const d = Math.hypot(dx, dy);
      const spd = { age3: 1.7, age4: 2.3, age5: 3.1 }[ctx.age] || 2;
      if (d < 16) { bf.tx = rand(90, W - 90); bf.ty = rand(90, H - 90); }
      else { bf.x += (dx / d) * spd; bf.y += (dy / d) * spd; }

      drawButterfly(bf.x, bf.y, wing, bf.color);

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx; s.y += s.vy; s.life -= 0.04;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        g.save();
        g.globalAlpha = s.life;
        g.fillStyle = s.color;
        g.beginPath(); g.arc(s.x, s.y, s.r * s.life, 0, Math.PI * 2); g.fill();
        g.restore();
      }
      ctx.raf(tick);
    }
    ctx.raf(tick);
    ctx.onRepeat = () => ctx.speak('Bé chạm vào con bướm đang bay nha!');
    ctx.speak('Bé chạm vào con bướm đang bay nha!');
  };
}

/* 3. TẬP TÔ CHỮ CANVAS 2D (có mũi tên chỉ hướng & bút chì xem mẫu) */
const STROKES = {
  o: [[[50, 26], [30, 32], [24, 52], [32, 72], [50, 78], [68, 72], [76, 52], [68, 32], [50, 26]]],
  c: [[[70, 34], [52, 26], [32, 34], [26, 52], [32, 70], [52, 78], [70, 70]]],
  i: [[[50, 34], [50, 78]], [[50, 20], [50, 22]]],
  l: [[[50, 18], [50, 78]]],
  t: [[[50, 20], [50, 74], [62, 78]], [[34, 38], [66, 38]]],
  u: [[[32, 32], [32, 68], [46, 78], [66, 68]], [[68, 32], [68, 78]]],
  a: [[[64, 36], [48, 28], [30, 40], [28, 62], [44, 76], [64, 68]], [[66, 32], [66, 78]]],
  e: [[[30, 52], [72, 52], [66, 34], [48, 28], [30, 42], [30, 64], [48, 78], [68, 72]]],
  b: [[[32, 18], [32, 78]], [[34, 46], [54, 34], [70, 48], [68, 68], [50, 78], [34, 70]]],
  d: [[[66, 44], [48, 34], [30, 46], [32, 68], [50, 78], [66, 68]], [[68, 18], [68, 78]]],
  đ: [[[66, 44], [48, 34], [30, 46], [32, 68], [50, 78], [66, 68]], [[68, 18], [68, 78]], [[52, 26], [82, 26]]],
  m: [[[22, 34], [22, 78]], [[24, 44], [38, 34], [50, 46], [50, 78]], [[52, 44], [66, 34], [78, 46], [78, 78]]],
  n: [[[32, 34], [32, 78]], [[34, 46], [52, 34], [68, 46], [68, 78]]],
  ô: [[[50, 32], [30, 38], [26, 56], [34, 74], [50, 78], [68, 74], [74, 56], [68, 38], [50, 32]], [[38, 22], [50, 12], [62, 22]]],
};

function samplePolyline(pts, step) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [x1, y1] = pts[i - 1], [x2, y2] = pts[i];
    const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / step));
    for (let k = 1; k <= n; k++) out.push([x1 + ((x2 - x1) * k) / n, y1 + ((y2 - y1) * k) / n]);
  }
  return out;
}

export function traceLetterCanvas(content) {
  return (ctx) => {
    const ROUNDS = 4;
    const pools = { age3: ['o', 'c', 'i', 'l', 'u', 'a'], age4: ['a', 'b', 'c', 'd', 'e', 'o', 'ô', 't'], age5: Object.keys(STROKES) };
    const order = sample(pools[ctx.age] || pools.age3, ROUNDS);
    let round = 0, ch = '', strokes = [], curStroke = 0, pts = [], hitIdx = 0, drawing = false, doneRound = false, color = COLORS[0], demoT = -1, lastP = null;

    const SIZE = 360;
    const canvas = el('canvas', { class: 'trace-canvas', width: SIZE, height: SIZE });
    const g = canvas.getContext('2d');
    const paint = document.createElement('canvas');
    paint.width = SIZE; paint.height = SIZE;
    const pg = paint.getContext('2d');

    const preview = el('div', { class: 'trace-side' });
    const clearBtn = el('button', { class: 'big-btn yellow trace-tool', text: '🔄 Tô lại' });
    const demoBtn = el('button', { class: 'big-btn blue trace-tool', text: '✏️ Xem mẫu' });
    ctx.stage.append(el('div', { class: 'trace-layout' }, [el('div', { class: 'trace-board' }, [canvas]), el('div', { class: 'trace-panel' }, [preview, demoBtn, clearBtn])]));

    const px = (v) => (v / 100) * SIZE;
    const loadStroke = (si) => { curStroke = si; pts = samplePolyline(strokes[si], 7); hitIdx = 0; };

    function render() {
      g.clearRect(0, 0, SIZE, SIZE);
      g.strokeStyle = '#d7ecff'; g.lineWidth = 2;
      [0.25, 0.5, 0.78].forEach((r) => { g.beginPath(); g.moveTo(16, SIZE * r); g.lineTo(SIZE - 16, SIZE * r); g.stroke(); });

      strokes.forEach((st, idx) => {
        g.save();
        g.lineCap = 'round'; g.lineJoin = 'round';
        g.strokeStyle = idx < curStroke ? color : '#e3e8f0';
        g.lineWidth = 28;
        g.beginPath();
        st.forEach(([x, y], i) => (i ? g.lineTo(px(x), px(y)) : g.moveTo(px(x), px(y))));
        g.stroke();
        if (idx === curStroke && !doneRound) {
          g.setLineDash([8, 10]); g.strokeStyle = '#ff7aa2'; g.lineWidth = 4; g.stroke();
        }
        g.restore();
      });
      g.drawImage(paint, 0, 0);

      if (!doneRound && pts.length) {
        const cur = pts[Math.min(hitIdx, pts.length - 1)];
        const nxt = pts[Math.min(hitIdx + 2, pts.length - 1)];
        const pulse = 1 + 0.14 * Math.sin(performance.now() / 180);
        g.save();
        g.fillStyle = '#ffca3a'; g.strokeStyle = '#fff'; g.lineWidth = 4;
        g.beginPath(); g.arc(px(cur[0]), px(cur[1]), 14 * pulse, 0, Math.PI * 2); g.fill(); g.stroke();
        if (Math.hypot(nxt[0] - cur[0], nxt[1] - cur[1]) > 0.5) {
          const ang = Math.atan2(nxt[1] - cur[1], nxt[0] - cur[0]);
          g.translate(px(cur[0]) + Math.cos(ang) * 28, px(cur[1]) + Math.sin(ang) * 28);
          g.rotate(ang);
          g.fillStyle = '#ff595e';
          g.beginPath(); g.moveTo(10, 0); g.lineTo(-8, -8); g.lineTo(-4, 0); g.lineTo(-8, 8); g.closePath(); g.fill();
        }
        g.restore();
      }
      if (demoT >= 0 && pts.length) {
        const [dx, dy] = pts[Math.min(pts.length - 1, Math.floor(demoT))];
        g.font = '36px serif';
        g.fillText('✏️', px(dx) - 6, px(dy) + 8);
        demoT += 0.35;
        if (demoT >= pts.length) demoT = -1;
      }
      ctx.raf(render);
    }

    function canvasPos(e) {
      const r = canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 };
    }

    async function onPoint(p) {
      if (doneRound) return;
      const tol = ctx.age === 'age3' ? 18 : 15;
      let adv = false;
      for (let look = 0; look <= 4 && hitIdx + look < pts.length; look++) {
        const [tx, ty] = pts[hitIdx + look];
        if (Math.hypot(p.x - tx, p.y - ty) <= tol) { hitIdx = hitIdx + look + 1; adv = true; break; }
      }
      if (lastP) {
        pg.strokeStyle = color; pg.lineWidth = 26; pg.lineCap = 'round'; pg.lineJoin = 'round';
        pg.beginPath(); pg.moveTo(px(lastP.x), px(lastP.y)); pg.lineTo(px(p.x), px(p.y)); pg.stroke();
      }
      lastP = p;
      if (adv) sfx.note(hitIdx);
      if (hitIdx >= pts.length) {
        pg.save(); pg.strokeStyle = color; pg.lineWidth = 28; pg.lineCap = 'round'; pg.lineJoin = 'round';
        pg.beginPath(); strokes[curStroke].forEach(([x, y], i) => (i ? pg.lineTo(px(x), px(y)) : pg.moveTo(px(x), px(y)))); pg.stroke(); pg.restore();
        sfx.sparkle();
        if (curStroke + 1 < strokes.length) { loadStroke(curStroke + 1); lastP = null; }
        else {
          doneRound = true; drawing = false;
          store.recordLetter(ch, true);
          round++; ctx.setProgress(round, ROUNDS);
          const L = content.letters.find((x) => x.ch === ch);
          await ctx.correct(['Bé tô xong chữ', L.say, 'rồi!']);
          next();
        }
      }
    }

    canvas.addEventListener('pointerdown', (e) => { if (doneRound) return; e.preventDefault(); drawing = true; try { canvas.setPointerCapture(e.pointerId); } catch {} lastP = canvasPos(e); onPoint(lastP); });
    canvas.addEventListener('pointermove', (e) => { if (drawing && !doneRound) onPoint(canvasPos(e)); });
    const stop = () => { drawing = false; lastP = null; };
    canvas.addEventListener('pointerup', stop); canvas.addEventListener('pointercancel', stop);
    clearBtn.addEventListener('click', () => { sfx.tap(); pg.clearRect(0, 0, SIZE, SIZE); doneRound = false; loadStroke(0); });
    demoBtn.addEventListener('click', () => { sfx.tap(); demoT = 0; });

    function next() {
      if (round >= ROUNDS) return ctx.finish(3);
      ctx.setProgress(round, ROUNDS);
      ch = order[round]; strokes = STROKES[ch] || STROKES.o; color = COLORS[round % COLORS.length];
      doneRound = false; demoT = 0; pg.clearRect(0, 0, SIZE, SIZE); loadStroke(0);
      const L = content.letters.find((x) => x.ch === ch);
      preview.innerHTML = '';
      preview.append(el('div', { class: 'trace-sample', style: `color:${color}`, text: ch }), el('div', { class: 'trace-emoji', text: L.emoji }), el('div', { class: 'trace-word', text: L.word }));
      ask();
    }
    function ask() {
      const L = content.letters.find((x) => x.ch === ch);
      return ctx.speak(['Bé tô chữ', L.say, 'theo mũi tên nha!']);
    }
    ctx.onRepeat = ask;
    next();
    ctx.raf(render);
  };
}

/* 4. VẼ TRANH TỰ DO CANVAS 2D + LƯU TRANH VÀO INDEXEDDB */
export function freeDrawCanvas() {
  return (ctx) => {
    let color = PALETTE[0], size = 14, stamp = '', drawing = false, strokes = 0;
    const cv = el('canvas', { class: 'draw-canvas', width: 640, height: 420 });
    const g = cv.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 640, 420);

    const pal = el('div', { class: 'paint-palette' });
    PALETTE.forEach((c, i) => {
      const b = el('button', {
        class: 'swatch' + (i === 0 ? ' active' : ''),
        style: `background:${c}`,
        on: { click: () => { stamp = ''; color = c; pal.querySelectorAll('.swatch').forEach((x) => x.classList.remove('active')); b.classList.add('active'); sfx.tap(); } },
      });
      pal.append(b);
    });

    const stamps = el('div', { class: 'stamp-row' }, ['⭐', '🌸', '🌈', '🦋', '☀️', '❤️'].map((em) =>
      el('button', { class: 'small-btn', text: em, on: { click: () => { stamp = em; sfx.tap(); } } })
    ));
    const clearBtn = el('button', { class: 'small-btn', text: '🧹 Xóa bảng', on: { click: () => { g.fillStyle = '#fff'; g.fillRect(0, 0, 640, 420); sfx.whoosh(); } } });
    const saveBtn = el('button', {
      class: 'big-btn green',
      text: '💾 Lưu vào Phòng Tranh!',
      on: {
        click: async () => {
          const dataUrl = cv.toDataURL('image/png');
          await store.saveArtwork(dataUrl, 'Tranh bé vẽ ' + new Date().toLocaleDateString('vi-VN'));
          sfx.gift();
          ctx.finish(3);
        },
      },
    });

    ctx.stage.append(el('div', { class: 'paint-layout' }, [cv, el('div', { class: 'paint-tools' }, [pal, stamps, clearBtn, saveBtn])]));
    ctx.setProgress(0, 5);

    const pos = (e) => {
      const r = cv.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * 640, y: ((e.clientY - r.top) / r.height) * 420 };
    };
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const p = pos(e);
      if (stamp) {
        g.font = '48px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(stamp, p.x, p.y); sfx.pop();
        strokes++; ctx.setProgress(Math.min(strokes, 5), 5);
        return;
      }
      drawing = true;
      try { cv.setPointerCapture(e.pointerId); } catch {}
      g.beginPath(); g.moveTo(p.x, p.y);
      g.strokeStyle = color; g.lineWidth = size; g.lineCap = 'round'; g.lineJoin = 'round';
    });
    cv.addEventListener('pointermove', (e) => { if (drawing) { const p = pos(e); g.lineTo(p.x, p.y); g.stroke(); } });
    const end = () => { if (drawing) { drawing = false; strokes++; ctx.setProgress(Math.min(strokes, 5), 5); } };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    ctx.onRepeat = () => ctx.speak('Bé chọn màu hoặc hình dán rồi vẽ bức tranh thật đẹp nha!');
    ctx.speak('Bé chọn màu hoặc hình dán rồi vẽ bức tranh thật đẹp nha!');
  };
}

/* 5. TÔ MÀU TRANH SVG (chạm vùng tô màu tức thì) */
export function coloringSVG(pics) {
  return (ctx) => {
    let pIdx = 0, curColor = PALETTE[0];
    const svgWrap = el('div', { class: 'paint-svg-wrap' });
    const palEl = el('div', { class: 'paint-palette' });
    PALETTE.forEach((c, i) => {
      const b = el('button', {
        class: 'swatch' + (i === 0 ? ' active' : ''),
        style: `background:${c}`,
        on: { click: () => { sfx.tap(); curColor = c; palEl.querySelectorAll('.swatch').forEach((s) => s.classList.remove('active')); b.classList.add('active'); } },
      });
      palEl.append(b);
    });
    const doneBtn = el('button', { class: 'big-btn green', text: '✨ Xong tranh này!' });
    ctx.stage.append(el('div', { class: 'paint-layout' }, [svgWrap, el('div', { class: 'paint-tools' }, [palEl, doneBtn])]));

    function loadPic() {
      if (pIdx >= pics.length) return ctx.finish(3);
      ctx.setProgress(pIdx, pics.length);
      svgWrap.innerHTML = pics[pIdx].svg;
      svgWrap.querySelectorAll('[data-paint]').forEach((reg) => {
        reg.style.cursor = 'pointer';
        reg.addEventListener('click', () => { reg.setAttribute('fill', curColor); sfx.pop(); });
      });
      ctx.speak('Bé chọn màu bên phải rồi chạm vào hình để tô màu nha!');
    }
    doneBtn.addEventListener('click', async () => { pIdx++; ctx.setProgress(pIdx, pics.length); await ctx.correct(['Tranh bé tô đẹp quá!']); loadPic(); });
    ctx.onRepeat = () => ctx.speak('Bé chọn màu bên phải rồi chạm vào hình để tô màu nha!');
    loadPic();
  };
}

/* 6. VẼ HÌNH NÉT CHẤM CANVAS 2D */
export function connectDotsCanvas(shapes, content) {
  return (ctx) => {
    let sIdx = 0, cur = 0;
    const cv = el('canvas', { class: 'dots-canvas', width: 420, height: 340 });
    const g = cv.getContext('2d');
    ctx.stage.append(cv);
    ctx.setProgress(0, shapes.length);

    function draw(done) {
      const sh = shapes[sIdx];
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, 420, 340);
      if (done) {
        g.fillStyle = sh.fill || '#ffe599';
        g.beginPath(); sh.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
      }
      if (cur > 0) {
        g.strokeStyle = '#ff595e'; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round';
        g.beginPath();
        for (let i = 0; i <= Math.min(cur, sh.pts.length - 1); i++) { const [x, y] = sh.pts[i]; if (i === 0) g.moveTo(x, y); else g.lineTo(x, y); }
        if (done) g.closePath();
        g.stroke();
      }
      sh.pts.forEach(([x, y], i) => {
        const isNext = !done && i === cur;
        g.fillStyle = i < cur ? '#52c468' : (isNext ? '#ffca3a' : '#4ea8ff');
        g.beginPath(); g.arc(x, y, isNext ? 22 : 17, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke();
        g.fillStyle = '#333'; g.font = 'bold 18px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(String(i + 1), x, y);
      });
    }

    cv.addEventListener('pointerdown', async (e) => {
      const sh = shapes[sIdx];
      if (!sh || cur >= sh.pts.length) return;
      const r = cv.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 420;
      const y = ((e.clientY - r.top) / r.height) * 340;
      const [tx, ty] = sh.pts[cur];
      if (Math.hypot(x - tx, y - ty) < 40) {
        sfx.note(cur);
        speak(content.numWords[cur + 1] || String(cur + 1));
        cur++;
        if (cur >= sh.pts.length) {
          draw(true); sIdx++; ctx.setProgress(sIdx, shapes.length);
          await ctx.correct(['Hiện ra ' + sh.name + ' rồi!']);
          if (sIdx >= shapes.length) ctx.finish(3);
          else { cur = 0; draw(false); }
        } else draw(false);
      }
    });

    draw(false);
    ctx.onRepeat = () => ctx.speak('Bé chạm lần lượt các chấm tròn từ số một để vẽ hình nha!');
    ctx.speak('Bé chạm lần lượt các chấm tròn từ số một để vẽ hình nha!');
  };
}

/* 7. XẾP HÌNH TANGRAM SVG */
export function tangramBuilder() {
  return (ctx) => {
    let count = 0;
    const board = el('div', { class: 'builder-canvas', style: 'background:linear-gradient(#fff9db,#fef3c7)' }, [
      el('div', { class: 'builder-guide', html: '<svg viewBox="0 0 200 180" width="210" height="185"><polygon points="100,18 172,90 28,90" fill="rgba(0,0,0,0.07)" stroke="#999" stroke-dasharray="6 4" stroke-width="3"/><rect x="54" y="90" width="92" height="76" fill="rgba(0,0,0,0.07)" stroke="#999" stroke-dasharray="6 4" stroke-width="3"/></svg>' }),
    ]);
    const parts = [
      { n: 'Tam giác to', svg: '<svg viewBox="0 0 80 80"><polygon points="40,6 76,74 4,74" fill="#ff595e" stroke="#4a3b2f" stroke-width="3"/></svg>' },
      { n: 'Tam giác nhỏ', svg: '<svg viewBox="0 0 80 80"><polygon points="40,18 68,70 12,70" fill="#ffca3a" stroke="#4a3b2f" stroke-width="3"/></svg>' },
      { n: 'Hình vuông', svg: '<svg viewBox="0 0 80 80"><rect x="12" y="12" width="56" height="56" fill="#3b9eff" stroke="#4a3b2f" stroke-width="3"/></svg>' },
      { n: 'Bình hành', svg: '<svg viewBox="0 0 80 80"><polygon points="22,18 74,18 58,64 6,64" fill="#52c468" stroke="#4a3b2f" stroke-width="3"/></svg>' },
      { n: 'Hình thoi', svg: '<svg viewBox="0 0 80 80"><polygon points="40,8 70,40 40,72 10,40" fill="#9b72ff" stroke="#4a3b2f" stroke-width="3"/></svg>' },
    ];
    const tray = el('div', { class: 'builder-tray' });
    parts.forEach((pt) => {
      tray.append(el('button', {
        class: 'builder-part',
        on: {
          click: () => {
            sfx.pop();
            const item = el('div', { class: 'placed-sticker builder-item', style: `left:${rand(24, 76)}%; top:${rand(26, 74)}%; transform:translate(-50%,-50%)` }, [
              el('span', { class: 'placed-svg', html: pt.svg }),
            ]);
            let sl = parseFloat(item.style.left), st = parseFloat(item.style.top), rot = 0;
            draggable(item, {
              customMove: true,
              onStart() { sl = parseFloat(item.style.left); st = parseFloat(item.style.top); sfx.tap(); },
              onMove(cx, cy, dx, dy) {
                const r = board.getBoundingClientRect();
                item.style.left = Math.max(8, Math.min(92, sl + (dx / r.width) * 100)) + '%';
                item.style.top = Math.max(8, Math.min(92, st + (dy / r.height) * 100)) + '%';
              },
              onTap() { rot = (rot + 45) % 360; item.style.transform = `translate(-50%,-50%) rotate(${rot}deg)`; sfx.tap(); },
            });
            board.append(item);
            count++; ctx.setProgress(Math.min(count, 4), 4);
          },
        },
      }, [el('span', { class: 'part-svg', html: pt.svg }), el('span', { class: 'part-nm', text: pt.n })]));
    });
    const doneBtn = el('button', { class: 'big-btn green', text: '✨ Hoàn thành!', on: { click: () => count > 0 ? ctx.finish(3) : speak('Bé chọn hình ghép lên bảng trước nha!') } });
    ctx.stage.append(board, tray, doneBtn);
    ctx.setProgress(0, 4);
    ctx.onRepeat = () => ctx.speak('Bé chạm hình bên dưới rồi kéo xếp vào khung hình mẫu, chạm vào hình để xoay nha!');
    ctx.speak('Bé chạm hình bên dưới rồi kéo xếp vào khung hình mẫu, chạm vào hình để xoay nha!');
  };
}
