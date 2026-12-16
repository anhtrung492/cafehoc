/* =========================================================
   EduGame – BỘ KHUNG TRÒ CHƠI CỐT LÕI (ES Module)
   quiz, flashcard, match (SVG), sortOrder, memory, spotDiff,
   puzzle (SVG + Canvas), hiddenObj, classify, simonSays
   ========================================================= */
import { el, COLORS, rand, pick, shuffle, sample } from '../ui/dom.js';
import { sfx, speak, stopSpeech, PRAISE } from '../audio/sound.js';
import { store } from '../storage/db.js';

export function quiz(cfg) {
  return (ctx) => {
    const pool = typeof cfg.makeQuestions === 'function' ? cfg.makeQuestions(ctx) : sample(cfg.questions, Math.min(cfg.rounds || 5, cfg.questions.length));
    let idx = 0, locked = false, cur = null;
    const promptBox = el('div', { class: 'eq-prompt' });
    const grid = el('div', { class: 'eq-grid' });
    ctx.stage.append(promptBox, grid);

    function next() {
      if (idx >= pool.length) return ctx.finish(3);
      ctx.setProgress(idx, pool.length);
      locked = false;
      cur = pool[idx];
      promptBox.innerHTML = '';
      grid.innerHTML = '';
      if (cur.visualHtml) promptBox.append(el('div', { class: 'eq-vis-html', html: cur.visualHtml }));
      else if (cur.visual) promptBox.append(el('div', { class: 'eq-visual' + (cur.shadow ? ' is-shadow' : ''), text: cur.visual }));
      if (cur.qText) promptBox.append(el('div', { class: 'eq-qtext', text: cur.qText }));

      const opts = cur.keepOrder ? cur.options : shuffle(cur.options);
      opts.forEach((opt, i) => {
        const o = typeof opt === 'object' ? opt : { label: String(opt), value: opt };
        const isRight = o.correct === true || (cur.answer != null && o.value === cur.answer);
        const btn = el('button', {
          class: 'eq-opt' + (o.big ? ' big-emoji-opt' : ''),
          style: `--c:${o.color || COLORS[(i + idx) % COLORS.length]}`,
        }, [
          o.emoji ? el('span', { class: 'eq-opt-emoji' + (o.shadow ? ' is-shadow' : ''), text: o.emoji }) : null,
          o.svg ? el('span', { class: 'eq-opt-svg', html: o.svg }) : null,
          o.label ? el('span', { class: 'eq-opt-lbl', text: o.label }) : null,
        ]);
        btn.addEventListener('click', () => choose(btn, isRight, o));
        grid.append(btn);
      });
      ask();
    }

    function ask() { return ctx.speak(cur.say || cur.qText || cfg.intro || 'Bé chọn hình đúng nha!'); }

    async function choose(btn, ok, o) {
      if (locked) return;
      if (ok) {
        locked = true;
        btn.classList.add('right');
        if (cur.recordNum != null) store.recordNumber(cur.recordNum, true);
        if (cur.shadow) promptBox.querySelector('.is-shadow')?.classList.remove('is-shadow');
        idx++; ctx.setProgress(idx, pool.length);
        await ctx.correct(cur.explain || o.explain || null);
        next();
      } else {
        if (cur.recordNum != null) store.recordNumber(cur.recordNum, false);
        btn.classList.remove('shake'); void btn.offsetWidth; btn.classList.add('shake');
        await ctx.wrong(cur.wrongHint || null);
      }
    }
    ctx.onRepeat = ask;
    next();
  };
}

export function flashcard(cfg) {
  return (ctx) => {
    const items = typeof cfg.items === 'function' ? cfg.items(ctx) : cfg.items;
    const goal = Math.min(items.length, cfg.goal || (ctx.age === 'age3' ? 5 : 6));
    const seen = new Set();
    let curIdx = -1;

    const grid = el('div', { class: 'fc-grid' });
    items.forEach((it, i) => {
      grid.append(el('button', {
        class: 'fc-tile',
        style: `--c:${it.color || COLORS[i % COLORS.length]}`,
        on: { click: () => { sfx.tap(); open(i); } },
      }, [
        el('span', { class: 'fc-emoji', text: it.emoji }),
        el('span', { class: 'fc-title', text: it.title }),
        it.sub ? el('span', { class: 'fc-sub', text: it.sub }) : null,
      ]));
    });

    const card = el('div', { class: 'letter-card fc-big-card' });
    const ov = el('div', { class: 'overlay letter-overlay hidden' }, [
      el('button', { class: 'nav-btn', text: '◀', on: { click: () => open((curIdx + items.length - 1) % items.length) } }),
      card,
      el('button', { class: 'nav-btn', text: '▶', on: { click: () => open((curIdx + 1) % items.length) } }),
      el('button', { class: 'close-btn', text: '✖', on: { click: close } }),
    ]);
    ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
    ctx.stage.append(grid, ov);
    ctx.setProgress(0, goal);

    function open(i) {
      curIdx = i;
      const it = items[i];
      const col = it.color || COLORS[i % COLORS.length];
      card.innerHTML = '';
      card.style.setProperty('--c', col);
      card.append(
        el('div', { class: 'big-emoji', text: it.emoji }),
        el('div', { class: 'fc-big-title', style: `color:${col}`, text: it.title }),
        it.sub ? el('div', { class: 'fc-big-sub', text: it.sub }) : null,
        it.fact ? el('p', { class: 'fc-fact', text: it.fact }) : null
      );
      card.classList.remove('flip-in'); void card.offsetWidth; card.classList.add('flip-in');
      ov.classList.remove('hidden');
      seen.add(i);
      grid.children[i].classList.add('seen');
      ctx.setProgress(Math.min(seen.size, goal), goal);
      ctx.speak(it.say || `${it.title}. ${it.fact || it.sub || ''}`).then(() => {
        if (seen.size >= goal && !ctx.finished) ctx.timeout(() => { close(); ctx.finish(3); }, 500);
      });
    }
    function close() { ov.classList.add('hidden'); stopSpeech(); }

    ctx.onRepeat = () => {
      if (curIdx >= 0 && !ov.classList.contains('hidden')) open(curIdx);
      else ctx.speak(cfg.intro || 'Bé chạm vào từng thẻ để khám phá nha!');
    };
    ctx.speak(cfg.intro || 'Bé chạm vào từng thẻ để khám phá nha!');
  };
}

export function match(cfg) {
  return (ctx) => {
    const rounds = cfg.rounds || 3;
    const perRound = { age3: 3, age4: 4, age5: 4 }[ctx.age] || 3;
    let round = 0, selL = null, matched = 0, locked = false;

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'match-lines');
    const colL = el('div', { class: 'match-col' });
    const colR = el('div', { class: 'match-col' });
    const board = el('div', { class: 'match-board' }, [svg, colL, colR]);
    ctx.stage.append(board);

    const lines = [];
    function redraw() {
      const br = board.getBoundingClientRect();
      svg.setAttribute('viewBox', `0 0 ${br.width} ${br.height}`);
      svg.innerHTML = '';
      lines.forEach(({ l, r, color }) => {
        const lr = l.getBoundingClientRect(), rr = r.getBoundingClientRect();
        const x1 = lr.right - br.left, y1 = lr.top + lr.height / 2 - br.top;
        const x2 = rr.left - br.left, y2 = rr.top + rr.height / 2 - br.top;
        const mx = (x1 + x2) / 2;
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`);
        path.setAttribute('stroke', color);
        path.setAttribute('stroke-width', '8');
        path.setAttribute('stroke-linecap', 'round');
        path.setAttribute('fill', 'none');
        svg.appendChild(path);
      });
    }
    ctx.listen(window, 'resize', redraw);

    function next() {
      if (round >= rounds) return ctx.finish(3);
      ctx.setProgress(round, rounds);
      selL = null; matched = 0; locked = false; lines.length = 0;
      svg.innerHTML = ''; colL.innerHTML = ''; colR.innerHTML = '';

      const pool = typeof cfg.makePairs === 'function' ? cfg.makePairs(perRound, ctx) : sample(cfg.pairs, perRound);
      const rightPool = shuffle(pool);

      pool.forEach((p, i) => {
        const color = COLORS[i % COLORS.length];
        const b = el('button', { class: 'match-card' + (p.leftClass ? ' ' + p.leftClass : ''), style: `--c:${color}` }, [
          p.leftSvg ? el('span', { class: 'eq-opt-svg', html: p.leftSvg }) : el('span', { class: p.leftShadow ? 'is-shadow' : '', text: p.left }),
        ]);
        b.addEventListener('click', () => {
          if (locked || b.classList.contains('done')) return;
          sfx.tap();
          colL.querySelectorAll('.match-card').forEach((n) => n.classList.remove('selected'));
          b.classList.add('selected');
          selL = { btn: b, item: p };
          if (p.sayLeft) speak(p.sayLeft);
        });
        colL.append(b);
      });

      rightPool.forEach((p) => {
        const b = el('button', { class: 'match-card' + (p.rightClass ? ' ' + p.rightClass : ''), style: '--c:#4ea8ff' }, [
          p.rightSvg ? el('span', { class: 'eq-opt-svg' + (p.rightShadow ? ' is-shadow' : ''), html: p.rightSvg }) : el('span', { class: p.rightShadow ? 'is-shadow' : '', text: p.right }),
        ]);
        b.addEventListener('click', async () => {
          if (locked || b.classList.contains('done')) return;
          if (!selL) { sfx.tap(); speak('Bé chọn ô bên trái trước nha!'); return; }
          if (selL.item.id === p.id) {
            const color = selL.btn.style.getPropertyValue('--c') || '#52c468';
            selL.btn.classList.remove('selected'); selL.btn.classList.add('done');
            b.classList.add('done'); b.style.setProperty('--c', color);
            lines.push({ l: selL.btn, r: b, color });
            redraw();
            if (p.recordLetter) store.recordLetter(p.recordLetter, true);
            if (p.recordNum != null) store.recordNumber(p.recordNum, true);
            selL = null; matched++;
            sfx.correct();
            if (matched >= pool.length) {
              locked = true; round++; ctx.setProgress(round, rounds);
              await ctx.correct();
              next();
            } else speak(pick(PRAISE));
          } else {
            b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
            await ctx.wrong();
          }
        });
        colR.append(b);
      });
      ask();
    }
    function ask() { return ctx.speak(cfg.intro || 'Bé nối hai ô tương ứng với nhau nha!'); }
    ctx.onRepeat = ask;
    next();
  };
}

export function sortOrder(cfg) {
  return (ctx) => {
    const rounds = typeof cfg.rounds === 'function' ? cfg.rounds(ctx) : cfg.rounds;
    let rIdx = 0, cur = null, placed = [], locked = false;
    const titleEl = el('div', { class: 'eq-qtext' });
    const slotRow = el('div', { class: 'sort-slots' });
    const tray = el('div', { class: 'sort-tray' });
    ctx.stage.append(titleEl, slotRow, tray);

    function renderSlots() {
      slotRow.innerHTML = '';
      cur.items.forEach((_, i) => {
        const it = placed[i];
        slotRow.append(el('div', { class: 'sort-slot' + (it ? ' filled' : '') }, [
          el('span', { class: 'sort-num', text: String(i + 1) }),
          it ? el('span', { class: 'sort-val', text: it.emoji ? `${it.emoji} ${it.label || ''}` : it.label }) : el('span', { class: 'slot-ghost', text: '?' }),
        ]));
      });
    }

    async function pickItem(item, btn) {
      if (locked || btn.classList.contains('used')) return;
      const expected = cur.items[placed.length];
      if (item.key === expected.key) {
        placed.push(item);
        btn.classList.add('used');
        sfx.note(placed.length - 1);
        renderSlots();
        if (placed.length >= cur.items.length) {
          locked = true; rIdx++; ctx.setProgress(rIdx, rounds.length);
          await ctx.correct(cur.doneSay || null);
          next();
        }
      } else {
        btn.classList.remove('shake'); void btn.offsetWidth; btn.classList.add('shake');
        await ctx.wrong('Chưa đúng thứ tự rồi, bé thử lại nha!');
      }
    }

    function next() {
      if (rIdx >= rounds.length) return ctx.finish(3);
      ctx.setProgress(rIdx, rounds.length);
      cur = rounds[rIdx]; placed = []; locked = false;
      titleEl.textContent = cur.title || '';
      renderSlots();
      tray.innerHTML = '';
      let sh = shuffle(cur.items);
      if (sh.every((x, i) => x.key === cur.items[i].key) && sh.length > 1) sh.reverse();
      sh.forEach((it, i) => {
        const b = el('button', { class: 'sort-tile', style: `--c:${COLORS[(i + rIdx) % COLORS.length]}` }, [
          it.emoji ? el('span', { class: 'sort-tile-em', text: it.emoji }) : null,
          it.label ? el('span', { class: 'sort-tile-lb', text: it.label }) : null,
        ]);
        b.addEventListener('click', () => pickItem(it, b));
        tray.append(b);
      });
      ctx.speak(cur.say || cfg.intro || 'Bé xếp đúng thứ tự từ một đến cuối nha!');
    }
    ctx.onRepeat = () => ctx.speak(cur?.say || cfg.intro || 'Bé xếp đúng thứ tự nha!');
    next();
  };
}

export function memory(cfg) {
  return (ctx) => {
    const icons = cfg.icons || ['🐶', '🐱', '🐰', '🐻', '🦊', '🐼', '🦁', '🐸', '🦋', '🍎'];
    if (cfg.mode === 'position') {
      const rounds = 4;
      const count = { age3: 4, age4: 6, age5: 8 }[ctx.age] || 4;
      let round = 0, target = '', locked = true;
      const prompt = el('div', { class: 'eq-qtext' });
      const grid = el('div', { class: 'mem-grid' });
      ctx.stage.append(prompt, grid);

      function next() {
        if (round >= rounds) return ctx.finish(3);
        ctx.setProgress(round, rounds);
        locked = true;
        const picked = sample(icons, count);
        target = pick(picked);
        prompt.textContent = '👀 Bé nhớ kỹ vị trí các bạn thú nha!';
        grid.innerHTML = '';
        const cards = picked.map((em) => {
          const c = el('button', { class: 'mem-card flipped' }, [
            el('span', { class: 'mem-front', text: em }),
            el('span', { class: 'mem-back', text: '❓' }),
          ]);
          c.addEventListener('click', async () => {
            if (locked || c.classList.contains('flipped')) return;
            c.classList.add('flipped');
            if (em === target) {
              locked = true; round++; ctx.setProgress(round, rounds);
              await ctx.correct();
              next();
            } else {
              sfx.wrong();
              ctx.timeout(() => c.classList.remove('flipped'), 650);
            }
          });
          grid.append(c);
          return c;
        });
        ctx.speak('Bé nhớ kỹ vị trí các hình nha!');
        ctx.timeout(() => {
          cards.forEach((c) => c.classList.remove('flipped'));
          locked = false;
          prompt.textContent = `Bạn ${target} trốn ở ô nào ta?`;
          ctx.speak('Bạn ấy trốn ở ô nào ta? Bé chạm vào ô đúng nha!');
        }, 2600);
      }
      ctx.onRepeat = () => ctx.speak('Bé tìm xem bạn ấy trốn ở ô nào nha!');
      next();
      return;
    }

    const pairCount = { age3: 3, age4: 4, age5: 6 }[ctx.age] || 3;
    const chosen = sample(icons, pairCount);
    const deck = shuffle([...chosen, ...chosen]);
    let open = [], matched = 0, busy = false;
    const grid = el('div', { class: 'mem-grid' });
    ctx.stage.append(grid);
    ctx.setProgress(0, pairCount);

    deck.forEach((em) => {
      const card = el('button', { class: 'mem-card', 'data-em': em }, [
        el('span', { class: 'mem-front', text: em }),
        el('span', { class: 'mem-back', text: '⭐' }),
      ]);
      card.addEventListener('click', () => {
        if (busy || card.classList.contains('flipped') || card.classList.contains('matched')) return;
        sfx.tap();
        card.classList.add('flipped');
        open.push(card);
        if (open.length === 2) {
          busy = true;
          const [a, b] = open;
          if (a.dataset.em === b.dataset.em) {
            sfx.correct();
            a.classList.add('matched'); b.classList.add('matched');
            open = []; busy = false; matched++;
            ctx.setProgress(matched, pairCount);
            if (matched >= pairCount) ctx.timeout(() => ctx.finish(3), 700);
          } else {
            ctx.timeout(() => { a.classList.remove('flipped'); b.classList.remove('flipped'); open = []; busy = false; }, 820);
          }
        }
      });
      grid.append(card);
    });
    ctx.onRepeat = () => ctx.speak('Bé lật hai thẻ giống nhau để tìm cặp nha!');
    ctx.speak('Bé lật hai thẻ giống nhau để tìm cặp nha!');
  };
}

export function spotDiff(cfg) {
  return (ctx) => {
    const scenes = cfg.scenes;
    let sIdx = 0;
    const wrap = el('div', { class: 'diff-wrap' });
    ctx.stage.append(wrap);

    function load() {
      if (sIdx >= scenes.length) return ctx.finish(3);
      const sc = scenes[sIdx];
      const diffs = sc.items.filter((x) => x.alt);
      const found = new Set();
      ctx.setProgress(0, diffs.length);
      wrap.innerHTML = '';

      const makeBoard = (isRight) => {
        const b = el('div', { class: 'diff-board', style: `background:${sc.bg}` });
        sc.items.forEach((it, idx) => {
          const btn = el('button', {
            class: 'diff-item',
            style: `left:${it.x}%; top:${it.y}%; font-size:${it.sz || 50}px`,
            text: isRight && it.alt ? it.alt : it.e,
            'data-i': String(idx),
          });
          btn.addEventListener('click', async () => {
            if (it.alt && !found.has(idx)) {
              found.add(idx); sfx.sparkle();
              wrap.querySelectorAll(`[data-i="${idx}"]`).forEach((n) => n.classList.add('found'));
              ctx.setProgress(found.size, diffs.length);
              if (found.size >= diffs.length) { sIdx++; await ctx.correct(['Bé tìm ra hết điểm khác biệt rồi!']); load(); }
              else speak(pick(PRAISE));
            } else sfx.tap();
          });
          b.append(btn);
        });
        return b;
      };
      wrap.append(makeBoard(false), makeBoard(true));
      ctx.speak('Bé chạm vào điểm khác nhau giữa hai bức tranh nha!');
    }
    ctx.onRepeat = () => ctx.speak('Bé chạm vào điểm khác nhau giữa hai bức tranh nha!');
    load();
  };
}

export function puzzle(cfg) {
  return (ctx) => {
    const scenes = cfg.scenes;
    const size = ctx.age === 'age5' ? 3 : 2;
    let round = 0, selected = -1, order = [], locked = false;
    const ref = el('div', { class: 'puz-ref' });
    const board = el('div', { class: 'puz-board' });
    ctx.stage.append(el('div', { class: 'puz-layout' }, [board, ref]));

    function sliceTile(imgObj, r, c, n) {
      const cv = el('canvas', { width: 150, height: 150, class: 'puz-cv' });
      const g = cv.getContext('2d');
      const sw = imgObj.width / n, sh = imgObj.height / n;
      g.drawImage(imgObj, c * sw, r * sh, sw, sh, 0, 0, 150, 150);
      return cv;
    }

    function loadRound() {
      if (round >= scenes.length) return ctx.finish(3);
      ctx.setProgress(round, scenes.length);
      locked = false; selected = -1;
      const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(scenes[round].svg);
      const im = new Image();
      im.onload = () => {
        ref.innerHTML = '';
        ref.append(el('div', { class: 'puz-ref-lbl', text: 'Hình mẫu' }), el('img', { src: url, class: 'puz-ref-img' }));
        order = [...Array(size * size).keys()];
        do { order = shuffle(order); } while (order.every((v, i) => v === i));
        render(im);
      };
      im.src = url;
      ctx.speak('Bé chạm vào hai mảnh ghép để đổi chỗ cho đúng bức tranh nha!');
    }

    function render(im) {
      board.innerHTML = '';
      board.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
      order.forEach((pieceIdx, pos) => {
        const r = Math.floor(pieceIdx / size), c = pieceIdx % size;
        const tile = el('button', { class: 'puz-tile' + (selected === pos ? ' selected' : '') }, [sliceTile(im, r, c, size)]);
        tile.addEventListener('click', async () => {
          if (locked) return;
          sfx.tap();
          if (selected < 0) { selected = pos; render(im); }
          else if (selected === pos) { selected = -1; render(im); }
          else {
            [order[selected], order[pos]] = [order[pos], order[selected]];
            selected = -1;
            render(im);
            if (order.every((v, i) => v === i)) {
              locked = true; round++; ctx.setProgress(round, scenes.length);
              await ctx.correct(['Bé ghép xong bức tranh rồi!']);
              loadRound();
            }
          }
        });
        board.append(tile);
      });
    }
    ctx.onRepeat = () => ctx.speak('Bé chạm vào hai mảnh ghép để đổi chỗ cho đúng bức tranh nha!');
    loadRound();
  };
}

export function hiddenObj(cfg) {
  return (ctx) => {
    const targets = sample(cfg.targets, { age3: 4, age4: 5, age5: 6 }[ctx.age] || 4);
    const clutter = cfg.clutter || ['🌿', '🌸', '☁️', '🍂', '🪨', '🍄', '🌾', '🌼', '🪵', '🐚', '⭐', '🎈'];
    const found = new Set();
    const bar = el('div', { class: 'hidden-bar' });
    const scene = el('div', { class: 'hidden-scene', style: `background:${cfg.bg || 'linear-gradient(#c8f0ff,#c4f0b4)'}` });
    ctx.stage.append(bar, scene);
    ctx.setProgress(0, targets.length);

    function renderBar() {
      bar.innerHTML = '';
      bar.append(el('span', { class: 'hidden-lbl', text: 'Tìm: ' }));
      targets.forEach((t) => bar.append(el('span', { class: 'hidden-chip' + (found.has(t.e) ? ' done' : ''), text: `${t.e} ${t.n}` })));
    }
    renderBar();

    const slots = shuffle([...Array(28).keys()]);
    const all = [
      ...targets.map((t) => ({ e: t.e, isTarget: true })),
      ...Array.from({ length: 28 - targets.length }, () => ({ e: pick(clutter), isTarget: false })),
    ];
    all.forEach((it, idx) => {
      const sl = slots[idx], col = sl % 7, row = Math.floor(sl / 7);
      const btn = el('button', {
        class: 'hidden-item',
        style: `left:${4 + col * 13.5 + Math.random() * 4}%; top:${8 + row * 22 + Math.random() * 6}%; transform:rotate(${rand(-16, 16)}deg)`,
        text: it.e,
      });
      btn.addEventListener('click', () => {
        if (it.isTarget && !found.has(it.e)) {
          found.add(it.e); btn.classList.add('found'); sfx.sparkle();
          renderBar(); ctx.setProgress(found.size, targets.length);
          if (found.size >= targets.length) ctx.timeout(() => ctx.finish(3), 650);
          else speak(pick(PRAISE));
        } else sfx.tap();
      });
      scene.append(btn);
    });
    ctx.onRepeat = () => ctx.speak(cfg.intro || 'Bé quan sát kỹ và chạm vào các đồ vật cần tìm nha!');
    ctx.speak(cfg.intro || 'Bé quan sát kỹ và chạm vào các đồ vật cần tìm nha!');
  };
}

export function classify(cfg) {
  return (ctx) => {
    const items = sample(cfg.items, Math.min(cfg.count || 7, cfg.items.length));
    let idx = 0, locked = false;
    const card = el('div', { class: 'cls-card' });
    const bins = el('div', { class: 'cls-bins' });
    ctx.stage.append(card, bins);
    ctx.setProgress(0, items.length);

    cfg.bins.forEach((b) => {
      const binEl = el('button', { class: 'cls-bin', style: `--c:${b.color}` }, [
        el('span', { class: 'cls-bin-em', text: b.emoji }),
        el('span', { class: 'cls-bin-name', text: b.name }),
      ]);
      binEl.addEventListener('click', () => choose(binEl, b.id));
      bins.append(binEl);
    });

    function show() {
      if (idx >= items.length) return ctx.finish(3);
      locked = false;
      const it = items[idx];
      card.innerHTML = '';
      card.append(el('div', { class: 'cls-em', text: it.emoji }), el('div', { class: 'cls-name', text: it.name }));
      card.classList.remove('bounce-in'); void card.offsetWidth; card.classList.add('bounce-in');
    }

    async function choose(binEl, binId) {
      if (locked) return;
      if (items[idx].bin === binId) {
        locked = true; binEl.classList.add('right'); sfx.correct();
        idx++; ctx.setProgress(idx, items.length);
        ctx.timeout(() => { binEl.classList.remove('right'); show(); }, 550);
      } else {
        binEl.classList.remove('shake'); void binEl.offsetWidth; binEl.classList.add('shake');
        await ctx.wrong('Chưa đúng giỏ rồi, bé thử giỏ khác nha!');
      }
    }
    show();
    ctx.onRepeat = () => ctx.speak(cfg.intro || 'Bé phân loại đồ vật vào đúng giỏ nha!');
    ctx.speak(cfg.intro || 'Bé phân loại đồ vật vào đúng giỏ nha!');
  };
}

export function simonSays(cfg) {
  return (ctx) => {
    const pads = cfg.pads || [
      { id: 0, color: '#ff595e', emoji: '🔴', label: 'Đỏ', note: 0 },
      { id: 1, color: '#ffca3a', emoji: '🟡', label: 'Vàng', note: 2 },
      { id: 2, color: '#3b9eff', emoji: '🔵', label: 'Xanh dương', note: 4 },
      { id: 3, color: '#52c468', emoji: '🟢', label: 'Xanh lá', note: 7 },
    ];
    const maxLen = { age3: 3, age4: 4, age5: 5 }[ctx.age] || 3;
    let seq = [rand(0, pads.length - 1)], step = 0, showing = true;
    const grid = el('div', { class: 'simon-grid' });
    const btns = pads.map((p) => {
      const b = el('button', { class: 'simon-pad', style: `--c:${p.color}` }, [
        el('span', { class: 'simon-em', text: p.emoji }),
        el('span', { class: 'simon-lb', text: p.label }),
      ]);
      b.addEventListener('click', () => press(p.id));
      grid.append(b);
      return b;
    });
    ctx.stage.append(grid);
    ctx.setProgress(0, maxLen);

    async function flash(id) {
      btns[id].classList.add('lit');
      sfx.xylophone(pads[id].note);
      await ctx.wait(480);
      btns[id].classList.remove('lit');
      await ctx.wait(220);
    }

    async function playSeq() {
      showing = true;
      await ctx.wait(450);
      for (const id of seq) { if (!ctx.alive) return; await flash(id); }
      step = 0; showing = false;
    }

    async function press(id) {
      if (showing) return;
      btns[id].classList.add('lit');
      sfx.xylophone(pads[id].note);
      ctx.timeout(() => btns[id].classList.remove('lit'), 220);
      if (id === seq[step]) {
        step++;
        if (step >= seq.length) {
          ctx.setProgress(seq.length, maxLen);
          if (seq.length >= maxLen) { ctx.timeout(() => ctx.finish(3), 500); return; }
          sfx.correct();
          seq.push(rand(0, pads.length - 1));
          playSeq();
        }
      } else {
        sfx.wrong();
        await ctx.wrong('Chưa đúng thứ tự rồi. Bé xem lại chuỗi màu nha!');
        playSeq();
      }
    }
    ctx.onRepeat = playSeq;
    ctx.speak(cfg.intro || 'Bé xem kỹ đèn sáng theo thứ tự rồi bấm lại cho đúng nha!').then(() => playSeq());
  };
}
