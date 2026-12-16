/* =========================================================
   EduGame – TRÒ CHƠI ĐẾM SỐ, CHỮ CÁI & KÉO THẢ (ES Module)
   Gồm: Đếm cá trong ao, Cho thỏ ăn cà rốt, Đoàn tàu số 1–10,
   Thẻ 29 chữ cái, Bong bóng chữ cái, Đưa thú về chuồng
   ========================================================= */
import { el, COLORS, rand, pick, shuffle, sample, draggable, inside, stripTone } from '../ui/dom.js';
import { sfx, speak, stopSpeech, PRAISE } from '../audio/sound.js';
import { store } from '../storage/db.js';

/* 1. ĐẾM CÁ TRONG AO */
export function countingPond(content) {
  const CREATURES = [{ e: '🐟', n: 'con cá' }, { e: '🐠', n: 'con cá' }, { e: '🦆', n: 'con vịt' }, { e: '🐢', n: 'con rùa' }, { e: '🐸', n: 'con ếch' }];
  return (ctx) => {
    const ROUNDS = 4;
    const range = { age3: [1, 5], age4: [3, 8], age5: [5, 10] }[ctx.age] || [1, 5];
    let round = 0, n = 0, counted = 0, item = null, lastN = 0, phase = 'count';
    const pond = el('div', { class: 'pond' });
    const answers = el('div', { class: 'answer-row' });
    ctx.stage.append(pond, answers);

    function next() {
      if (round >= ROUNDS) return ctx.finish(3);
      ctx.setProgress(round, ROUNDS);
      do { n = rand(range[0], range[1]); } while (n === lastN);
      lastN = n; counted = 0; phase = 'count'; item = pick(CREATURES);
      pond.innerHTML = ''; answers.innerHTML = '';
      sample([...Array(15).keys()], n).forEach((c) => {
        const col = c % 5, r = Math.floor(c / 5);
        const f = el('button', {
          class: 'critter',
          style: `left:${4 + col * 19 + Math.random() * 5}%; top:${6 + r * 30 + Math.random() * 7}%; animation-delay:${(Math.random() * 2).toFixed(2)}s`,
        }, [el('span', { class: 'critter-emoji', text: item.e })]);
        f.addEventListener('click', () => {
          if (phase !== 'count' || f.classList.contains('counted')) return;
          counted++; f.classList.add('counted');
          f.append(el('span', { class: 'count-badge', text: String(counted) }));
          sfx.note(counted - 1);
          if (counted < n) speak(content.numWords[counted]);
          else { phase = 'answer'; speak(content.numWords[counted]).then(() => ctx.alive && showAnswers()); }
        });
        pond.append(f);
      });
      instruct();
    }

    function instruct() {
      return phase === 'count' ? ctx.speak(['Bé chạm vào từng', item.n, 'để đếm nha!']) : ctx.speak(['Vậy có tất cả mấy', item.n + '?']);
    }

    function showAnswers() {
      const opts = new Set([n]);
      while (opts.size < 3) opts.add(rand(Math.max(1, n - 3), Math.min(10, n + 3)));
      shuffle([...opts]).forEach((v, i) => {
        const b = el('button', { class: 'number-btn', style: `--c:${COLORS[i * 2]}`, text: String(v) });
        b.addEventListener('click', async () => {
          if (phase !== 'answer') return;
          if (v === n) {
            phase = 'done'; store.recordNumber(n, true); b.classList.add('right');
            round++; ctx.setProgress(round, ROUNDS);
            await ctx.correct(['Có', content.numWords[n], item.n + '.']);
            next();
          } else {
            store.recordNumber(n, false); b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 450);
            await ctx.wrong(['Chưa đúng rồi. Bé đếm lại thử nha!']);
          }
        });
        answers.append(b);
      });
      instruct();
    }
    ctx.onRepeat = instruct;
    next();
  };
}

/* 2. CHO THỎ ĂN CÀ RỐT (kéo thả hoặc chạm) */
export function feedBunny(content) {
  return (ctx) => {
    const ROUNDS = 4;
    const range = { age3: [1, 3], age4: [2, 6], age5: [4, 9] }[ctx.age] || [1, 3];
    let round = 0, want = 0, lastWant = 0, busy = false;
    const bunnyNeed = el('div', { class: 'need-bubble' });
    const bunny = el('div', { class: 'bunny' }, [el('span', { class: 'bunny-emoji', text: '🐰' }), bunnyNeed]);
    const basketItems = el('div', { class: 'basket-items' });
    const basket = el('div', { class: 'basket' }, [basketItems, el('span', { class: 'basket-label', text: '🧺' })]);
    const pile = el('div', { class: 'pile' });
    const doneBtn = el('button', { class: 'big-btn green check-btn', text: '✔ Xong rồi' });
    ctx.stage.append(el('div', { class: 'feed-layout' }, [el('div', { class: 'feed-left' }, [bunny, basket]), el('div', { class: 'feed-right' }, [pile, doneBtn])]));

    const inBasket = () => basketItems.children.length;
    function toggle(c) {
      if (busy) return;
      if (c.parentNode === basketItems) { pile.append(c); sfx.whoosh(); }
      else { basketItems.append(c); sfx.note(inBasket() - 1); }
      speak(content.numWords[inBasket()]);
      c.classList.remove('bounce-in'); void c.offsetWidth; c.classList.add('bounce-in');
    }

    function next() {
      if (round >= ROUNDS) return ctx.finish(3);
      ctx.setProgress(round, ROUNDS);
      busy = false;
      do { want = rand(range[0], range[1]); } while (want === lastWant);
      lastWant = want;
      bunnyNeed.innerHTML = '';
      bunnyNeed.append(el('b', { text: String(want) }), el('span', { class: 'need-hint', text: ctx.age === 'age3' ? '🥕'.repeat(want) : '🥕' }));
      basketItems.innerHTML = ''; pile.innerHTML = '';
      for (let i = 0; i < Math.min(11, want + rand(2, 4)); i++) {
        const c = el('div', { class: 'carrot', text: '🥕' });
        draggable(c, {
          onTap: () => toggle(c),
          onDrop: (x, y) => {
            const inB = c.parentNode === basketItems;
            if ((!inB && inside(x, y, basket)) || (inB && !inside(x, y, basket))) toggle(c);
          },
        });
        pile.append(c);
      }
      instruct();
    }

    function instruct() { return ctx.speak(['Thỏ muốn ăn', content.numWords[want], 'củ cà rốt. Bé cho thỏ ăn nha!']); }

    doneBtn.addEventListener('click', async () => {
      if (busy) return;
      const have = inBasket();
      if (have === want) {
        busy = true; store.recordNumber(want, true); bunny.classList.add('eating');
        round++; ctx.setProgress(round, ROUNDS);
        await ctx.correct(['Thỏ ăn no rồi. Cảm ơn bé nha!']);
        bunny.classList.remove('eating');
        next();
      } else if (have === 0) {
        await ctx.wrong(['Bé chưa cho thỏ củ nào hết. Bé kéo cà rốt vào giỏ nha!']);
      } else if (have < want) {
        store.recordNumber(want, false);
        await ctx.wrong(['Bé mới cho thỏ', content.numWords[have], 'củ. Thỏ muốn', content.numWords[want], 'củ lận. Bé cho thêm nha!']);
      } else {
        store.recordNumber(want, false);
        await ctx.wrong(['Nhiều quá rồi! Thỏ chỉ muốn', content.numWords[want], 'củ thôi. Bé lấy bớt ra nha!']);
      }
    });
    ctx.onRepeat = instruct;
    next();
  };
}

/* 3. ĐOÀN TÀU SỐ 1–10 */
export function numberTrain(content) {
  return (ctx) => {
    const seqs = { age3: [[1, 2, 3, 4], [1, 2, 3, 4, 5]], age4: [[1, 2, 3, 4, 5], [6, 7, 8, 9, 10]], age5: [[1, 2, 3, 4, 5], [6, 7, 8, 9, 10]] }[ctx.age] || [[1, 2, 3, 4]];
    let round = 0, seq = [], placed = [], locked = false, slots = [];
    const train = el('div', { class: 'train-row' });
    const yard = el('div', { class: 'train-yard' });
    ctx.stage.append(el('div', { class: 'train-track' }, [train]), yard);

    function renderTrain() {
      train.innerHTML = ''; train.classList.remove('train-go'); slots = [];
      train.append(el('div', { class: 'train-engine', text: '🚂' }));
      seq.forEach((n, i) => {
        const filled = placed[i] != null;
        const s = el('div', { class: 'train-slot' + (filled ? ' filled' : ''), style: filled ? `--c:${COLORS[i % COLORS.length]}` : '' }, [
          el('span', { class: filled ? 'car-num' : 'car-ghost', text: filled ? String(placed[i]) : (ctx.age === 'age3' ? String(n) : '?') }),
          el('span', { class: 'car-wheels', text: '● ●' }),
        ]);
        slots.push(s); train.append(s);
      });
    }

    async function tryPlace(num, idx, car) {
      if (locked || placed[idx] != null) return;
      if (num === seq[idx]) {
        placed[idx] = num; car.classList.add('used'); store.recordNumber(num, true); sfx.note(idx); renderTrain();
        if (placed.every((v) => v != null)) {
          locked = true; train.classList.add('train-go');
          round++; ctx.setProgress(round, seqs.length);
          await ctx.correct(['Đoàn tàu chạy rồi!']);
          next();
        } else speak(content.numWords[num]);
      } else {
        car.classList.remove('shake'); void car.offsetWidth; car.classList.add('shake');
        await ctx.wrong(['Chưa đúng thứ tự rồi, bé thử lại nha!']);
      }
    }

    function next() {
      if (round >= seqs.length) return ctx.finish(3);
      ctx.setProgress(round, seqs.length);
      seq = seqs[round]; placed = seq.map(() => null); locked = false; renderTrain();
      yard.innerHTML = '';
      shuffle(seq).forEach((n, i) => {
        const car = el('div', { class: 'train-car', style: `--c:${COLORS[(i + round) % COLORS.length]}` }, [
          el('span', { class: 'car-num', text: String(n) }),
          el('span', { class: 'car-wheels', text: '● ●' }),
        ]);
        draggable(car, {
          onTap() { if (!car.classList.contains('used')) { const k = placed.findIndex((v) => v == null); if (k >= 0) tryPlace(n, k, car); } },
          onDrop(x, y) { if (!car.classList.contains('used')) for (let k = 0; k < slots.length; k++) if (inside(x, y, slots[k])) { tryPlace(n, k, car); return; } },
        });
        yard.append(car);
      });
      ctx.speak(['Bé xếp các toa tàu từ', content.numWords[seq[0]], 'đến', content.numWords[seq[seq.length - 1]], 'nha!']);
    }
    ctx.onRepeat = () => ctx.speak(['Bé xếp các toa tàu từ', content.numWords[seq[0]], 'đến', content.numWords[seq[seq.length - 1]], 'nha!']);
    next();
  };
}

/* 4. THẺ 29 CHỮ CÁI TIẾNG VIỆT */
export function letterCards(content) {
  function highlight(word, ch) {
    const w = el('span', { class: 'word' });
    let done = false;
    [...word].forEach((c) => {
      if (!done && stripTone(c.toLowerCase()) === ch) { w.append(el('b', { text: c })); done = true; }
      else w.append(document.createTextNode(c));
    });
    return w;
  }
  return (ctx) => {
    const letters = content.letters;
    const GOAL = ctx.age === 'age3' ? 6 : 8;
    const viewed = new Set();
    let cur = -1;
    const grid = el('div', { class: 'letter-grid' });
    letters.forEach((L, i) => {
      grid.append(el('button', { class: 'letter-tile', style: `--c:${COLORS[i % COLORS.length]}`, text: L.ch, on: { click: () => { sfx.tap(); open(i); } } }));
    });
    const card = el('div', { class: 'letter-card' });
    const big = el('div', { class: 'overlay letter-overlay hidden' }, [
      el('button', { class: 'nav-btn', text: '◀', on: { click: () => open((cur + letters.length - 1) % letters.length) } }),
      card,
      el('button', { class: 'nav-btn', text: '▶', on: { click: () => open((cur + 1) % letters.length) } }),
      el('button', { class: 'close-btn', text: '✖', on: { click: close } }),
    ]);
    big.addEventListener('click', (e) => { if (e.target === big) close(); });
    ctx.stage.append(grid, big);
    ctx.setProgress(0, GOAL);

    function open(i) {
      cur = i;
      const L = letters[i];
      card.innerHTML = '';
      card.style.setProperty('--c', COLORS[i % COLORS.length]);
      card.append(el('div', { class: 'big-letter', text: `${L.ch.toUpperCase()} ${L.ch}` }), el('div', { class: 'big-emoji', text: L.emoji }), highlight(L.word, L.ch));
      card.classList.remove('flip-in'); void card.offsetWidth; card.classList.add('flip-in');
      big.classList.remove('hidden');
      store.seeLetter(L.ch);
      viewed.add(i);
      ctx.setProgress(Math.min(viewed.size, GOAL), GOAL);
      ctx.speak([L.say + '.', L.say + ',', L.phrase + '.']).then(() => { if (viewed.size >= GOAL && !ctx.finished) { close(); ctx.finish(3); } });
    }
    function close() { big.classList.add('hidden'); stopSpeech(); }
    ctx.onRepeat = () => (cur >= 0 && !big.classList.contains('hidden')) ? open(cur) : ctx.speak('Bé chạm vào chữ cái để nghe đọc nha!');
    ctx.speak('Bé chạm vào chữ cái để nghe đọc nha!');
  };
}

/* 5. BONG BÓNG CHỮ CÁI */
export function balloonLetters(content) {
  return (ctx) => {
    const ROUNDS = 5;
    const pool = ctx.age === 'age3' ? ['a', 'o', 'e', 'i', 'u', 'b', 'c', 'm'] : content.letters.map((l) => l.ch);
    const count = { age3: 3, age4: 4, age5: 5 }[ctx.age] || 3;
    let round = 0, target = '', last = '', locked = false;
    const row = el('div', { class: 'balloon-row' });
    ctx.stage.append(row);

    const byCh = (c) => content.letters.find((l) => l.ch === c);
    function next() {
      if (round >= ROUNDS) return ctx.finish(3);
      ctx.setProgress(round, ROUNDS);
      locked = false;
      do { target = pick(pool); } while (target === last);
      last = target;
      row.innerHTML = '';
      shuffle([target, ...sample(pool.filter((c) => c !== target), count - 1)]).forEach((ch, i) => {
        const b = el('button', {
          class: 'balloon',
          style: `--c:${COLORS[(i + round) % COLORS.length]}; animation-delay:${(Math.random() * 1.4).toFixed(2)}s`,
        }, [el('span', { text: ch })]);
        b.addEventListener('click', async () => {
          if (locked) return;
          if (ch === target) {
            locked = true; store.recordLetter(target, true); sfx.pop(); b.classList.add('popped');
            round++; ctx.setProgress(round, ROUNDS);
            await ctx.correct();
            next();
          } else {
            store.recordLetter(target, false); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
            await ctx.wrong(['Đây là chữ', byCh(ch).say + '.', 'Bé tìm chữ', byCh(target).say, 'nha!']);
          }
        });
        row.append(b);
      });
      ask();
    }
    function ask() { const L = byCh(target); return ctx.speak(['Chữ', L.say, 'đâu ta? Bé chạm vào chữ', L.say, 'nha!']); }
    ctx.onRepeat = ask;
    next();
  };
}

/* 6. ĐƯA THÚ VỀ CHUỒNG (kéo thả + chạm) */
export function animalsToBarn() {
  const ANIMALS = [
    { id: 'pig', emoji: '🐷', name: 'con heo', color: '#ff8fab' },
    { id: 'cow', emoji: '🐄', name: 'con bò', color: '#4ea8ff' },
    { id: 'chicken', emoji: '🐔', name: 'con gà', color: '#ffca3a' },
    { id: 'duck', emoji: '🦆', name: 'con vịt', color: '#52c468' },
    { id: 'cat', emoji: '🐱', name: 'con mèo', color: '#9b72ff' },
    { id: 'dog', emoji: '🐶', name: 'con chó', color: '#ff924c' },
    { id: 'sheep', emoji: '🐑', name: 'con cừu', color: '#2ec4b6' },
    { id: 'bunny', emoji: '🐰', name: 'con thỏ', color: '#ff7aa2' },
  ];
  return (ctx) => {
    const ROUNDS = 3;
    const count = ctx.age === 'age3' ? 3 : 4;
    let round = 0, homeCount = 0, sel = null, locked = false, barns = [];
    const barnsRow = el('div', { class: 'barn-row' });
    const fieldRow = el('div', { class: 'animal-field' });
    ctx.stage.append(barnsRow, fieldRow);

    async function place(node, an, barn) {
      if (locked || barn.classList.contains('filled') || node.classList.contains('used')) return;
      if (barn.dataset.id === an.id) {
        barn.classList.add('filled'); barn.querySelector('.barn-inside').textContent = an.emoji;
        node.classList.add('used'); node.classList.remove('selected'); sel = null; homeCount++;
        sfx.correct();
        if (homeCount >= count) { locked = true; round++; ctx.setProgress(round, ROUNDS); await ctx.correct(['Các bạn thú về chuồng hết rồi!']); next(); }
        else speak(pick(PRAISE));
      } else {
        barn.classList.remove('shake'); void barn.offsetWidth; barn.classList.add('shake');
        await ctx.wrong(['Chuồng này không phải của bạn ấy. Bé thử chuồng khác nha!']);
      }
    }

    function next() {
      if (round >= ROUNDS) return ctx.finish(3);
      ctx.setProgress(round, ROUNDS);
      homeCount = 0; sel = null; locked = false; barnsRow.innerHTML = ''; fieldRow.innerHTML = ''; barns = [];
      const picked = sample(ANIMALS, count);
      shuffle(picked).forEach((an) => {
        const b = el('div', { class: 'barn', style: `--c:${an.color}`, 'data-id': an.id }, [
          el('div', { class: 'barn-roof' }),
          el('div', { class: 'barn-body' }, [el('span', { class: 'barn-ghost', text: an.emoji }), el('span', { class: 'barn-inside' })]),
          el('div', { class: 'barn-label', text: an.name }),
        ]);
        b.addEventListener('click', () => sel && place(sel.node, sel.an, b));
        barns.push(b); barnsRow.append(b);
      });
      picked.forEach((an) => {
        const node = el('div', { class: 'drag-animal', text: an.emoji });
        draggable(node, {
          onStart() { sfx.tap(); },
          onTap() {
            if (node.classList.contains('used')) return;
            sfx.tap(); fieldRow.querySelectorAll('.drag-animal').forEach((n) => n.classList.remove('selected'));
            node.classList.add('selected'); sel = { node, an }; speak(an.name);
          },
          onDrop(x, y) {
            if (node.classList.contains('used')) return;
            for (const b of barns) if (inside(x, y, b)) { place(node, an, b); return; }
          },
        });
        fieldRow.append(node);
      });
      ctx.speak('Bé kéo từng con vật vào đúng chuồng nha!');
    }
    ctx.onRepeat = () => ctx.speak('Bé kéo từng con vật vào đúng chuồng nha!');
    next();
  };
}
