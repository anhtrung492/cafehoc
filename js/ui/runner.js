/* =========================================================
   EduGame – KHUNG CHẠY TRÒ CHƠI & MÀN KHEN THƯỞNG (ES Module)
   ========================================================= */
import { el, img, mascotBubble, mount, onUnmount, confetti, pick } from './dom.js';
import { sfx, bgm, speak, PRAISE, TRY } from '../audio/sound.js';
import { store } from '../storage/db.js';

export function createRunner({ catalog, registry, nav }) {
  function runGame(gameId) {
    const meta = catalog.games.find((g) => g.id === gameId);
    const startFn = registry[gameId];
    if (!meta || !startFn) {
      nav.showMap(false);
      return;
    }
    const world = catalog.worlds.find((w) => w.id === meta.world);
    const stage = el('div', { class: 'stage' });
    const dots = el('div', { class: 'progress-dots' });
    const repeatBtn = el('button', { class: 'icon-btn repeat-btn', text: '🔊', title: 'Nghe lại' });
    const bgmBtn = el('button', {
      class: 'icon-btn',
      text: store.settings.bgm ? '🎵' : '🔇',
      title: 'Bật/tắt nhạc nền',
      on: { click: () => { bgmBtn.textContent = bgm.toggle() ? '🎵' : '🔇'; } },
    });

    const screen = el('div', { class: 'screen game-screen', style: `--c:${world?.color || '#4ea8ff'}` }, [
      el('div', { class: 'game-top' }, [
        el('button', { class: 'icon-btn', text: '⬅', title: 'Quay lại', on: { click: () => { sfx.tap(); nav.showWorld(meta.world, false); } } }),
        mascotBubble(meta.title, true),
        dots,
        repeatBtn,
        bgmBtn,
      ]),
      stage,
    ]);
    mount(screen);

    const timers = new Set();
    const intervals = new Set();
    const rafs = new Set();
    const listeners = [];

    const ctx = {
      stage,
      meta,
      age: store.profile().age || 'age3',
      alive: true,
      finished: false,
      onRepeat: null,
      setProgress(cur, total) {
        dots.innerHTML = '';
        const n = Math.min(12, Math.max(1, total));
        const filled = total > 12 ? Math.round((cur / total) * n) : cur;
        for (let i = 0; i < n; i++) {
          dots.append(el('span', { class: 'dot' + (i < filled ? ' on' : '') }));
        }
      },
      speak(parts) {
        if (!ctx.alive) return Promise.resolve();
        return speak(parts);
      },
      async correct(extra = null) {
        if (!ctx.alive) return;
        sfx.correct();
        const parts = [pick(PRAISE)];
        if (Array.isArray(extra)) parts.push(...extra);
        else if (extra) parts.push(extra);
        await speak(parts);
        await ctx.wait(180);
      },
      async wrong(extra = null) {
        if (!ctx.alive) return;
        sfx.wrong();
        await speak(extra || pick(TRY));
      },
      timeout(fn, ms) {
        const id = setTimeout(() => { timers.delete(id); if (ctx.alive) fn(); }, ms);
        timers.add(id);
        return id;
      },
      interval(fn, ms) {
        const id = setInterval(() => { if (ctx.alive) fn(); }, ms);
        intervals.add(id);
        return id;
      },
      raf(fn) {
        const id = requestAnimationFrame((t) => { rafs.delete(id); if (ctx.alive) fn(t); });
        rafs.add(id);
        return id;
      },
      wait(ms) {
        return new Promise((resolve) => ctx.timeout(resolve, ms));
      },
      listen(target, ev, fn, opts) {
        target.addEventListener(ev, fn, opts);
        listeners.push([target, ev, fn, opts]);
      },
      async finish(stars = 3) {
        if (!ctx.alive || ctx.finished) return;
        ctx.finished = true;
        sfx.win();
        confetti(48);
        await store.finishGame(meta, stars);
        showReward(meta, stars);
      },
    };

    repeatBtn.addEventListener('click', () => {
      sfx.tap();
      ctx.onRepeat?.();
    });

    onUnmount(() => {
      ctx.alive = false;
      timers.forEach((id) => clearTimeout(id));
      intervals.forEach((id) => clearInterval(id));
      rafs.forEach((id) => cancelAnimationFrame(id));
      listeners.forEach(([t, ev, fn, o]) => t.removeEventListener(ev, fn, o));
    });

    try {
      startFn(ctx);
    } catch (err) {
      console.error('Lỗi khởi chạy trò chơi:', gameId, err);
      stage.append(el('div', { class: 'error', text: 'Úi! Có lỗi nhỏ khi mở trò chơi này. Bé thử lại nha!' }));
    }
  }

  function showReward(meta, stars) {
    const gifts = store.availableGifts();
    const chests = store.openableChestsCount();
    const quests = store.claimableQuestsCount();
    const petName = store.profile().pet.name;

    const actions = [
      el('button', { class: 'big-btn blue', text: '🔁 Chơi lại', on: { click: () => { sfx.tap(); runGame(meta.id); } } }),
      el('button', { class: 'big-btn green', text: '🗺️ Chọn trò khác', on: { click: () => { sfx.tap(); nav.showWorld(meta.world, false); } } }),
    ];
    if (gifts > 0) {
      actions.unshift(el('button', { class: 'big-btn yellow gift-pulse', text: `🎁 Mở quà (${gifts})`, on: { click: () => { sfx.gift(); nav.showAlbum(true); } } }));
    } else if (chests > 0) {
      actions.unshift(el('button', { class: 'big-btn yellow gift-pulse', text: `💎 Mở rương (${chests})`, on: { click: () => { sfx.gift(); nav.showTreasureMap(); } } }));
    } else if (quests > 0) {
      actions.unshift(el('button', { class: 'big-btn yellow gift-pulse', text: `📋 Nhận thưởng (${quests})`, on: { click: () => { sfx.gift(); nav.showQuests(); } } }));
    }

    const ov = el('div', { class: 'overlay' }, [
      el('div', { class: 'reward-card' }, [
        img('assets/images/mascot-cheer.jpg', '🦉', 'reward-mascot'),
        el('h2', { text: 'Hoan hô bé giỏi quá! 🎉' }),
        el('div', { class: 'reward-stars' }, [1, 2, 3].map((i) =>
          el('span', { class: 'reward-star' + (i <= stars ? ' on' : ''), style: `animation-delay:${i * 0.14}s`, text: '⭐' })
        )),
        el('p', { class: 'pet-bonus-hint', text: `+${stars} ⭐ · +1 🍎 thức ăn & +15 XP cho ${petName}!` }),
        gifts > 0 ? el('p', { class: 'gift-hint', text: `🎁 Bé có ${gifts} hộp quà Sticker mới đang chờ mở!` }) : null,
        el('div', { class: 'reward-actions' }, actions),
      ]),
    ]);
    document.body.append(ov);
    onUnmount(() => ov.remove());
    speak(['Hoan hô! Bé hoàn thành trò chơi rồi, giỏi quá trời luôn!']);
  }

  return { runGame };
}
