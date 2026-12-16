/* =========================================================
   EduGame – KHÁM PHÁ ÂM NHẠC WEB AUDIO API (ES Module)
   1) Đàn Xylophone cầu vồng 8 phím + Chế độ đánh theo bài hát thiếu nhi
   2) Dàn nhạc Thú Cưng (trống, chuông, tiếng kêu tổng hợp bằng Web Audio)
   ========================================================= */
import { el } from '../ui/dom.js';
import { sfx, XYLO_NOTES } from '../audio/sound.js';

export function xylophoneGame(content) {
  return (ctx) => {
    const songs = content.songs;
    let songIdx = 0, step = 0, freeMode = false, freeCount = 0;

    const modeBar = el('div', { class: 'map-filters' });
    const xyloBox = el('div', { class: 'xylo-stage' });
    const barsWrap = el('div', { class: 'xylo-bars' });
    xyloBox.append(barsWrap);
    ctx.stage.append(modeBar, xyloBox);

    const barBtns = XYLO_NOTES.map((n, i) => {
      const b = el('button', {
        class: 'xylo-bar',
        style: `--c:${n.color}; --h:${100 - i * 5}%`,
        on: { pointerdown: (e) => { e.preventDefault(); hit(i); } },
      }, [
        el('span', { class: 'xylo-dot' }),
        el('span', { class: 'xylo-lbl', text: n.name }),
        el('span', { class: 'xylo-dot' }),
      ]);
      barsWrap.append(b);
      return b;
    });

    function spawnNote(idx) {
      const sp = el('span', { class: 'music-float', text: idx % 2 === 0 ? '🎵' : '🎶', style: `left:${10 + idx * 11}%` });
      xyloBox.append(sp);
      setTimeout(() => sp.remove(), 950);
    }

    function updateGuide() {
      barBtns.forEach((b) => b.classList.remove('guide'));
      if (!freeMode) {
        const song = songs[songIdx];
        if (song && step < song.notes.length) barBtns[song.notes[step]].classList.add('guide');
        ctx.setProgress(step, song.notes.length);
      }
    }

    function renderModes() {
      modeBar.innerHTML = '';
      songs.forEach((s, i) => {
        modeBar.append(el('button', {
          class: 'filter-pill' + (!freeMode && songIdx === i ? ' active' : ''),
          text: s.title,
          on: { click: () => { freeMode = false; songIdx = i; step = 0; renderModes(); updateGuide(); sfx.tap(); } },
        }));
      });
      modeBar.append(el('button', {
        class: 'filter-pill' + (freeMode ? ' active' : ''),
        text: '🎶 Đánh tự do',
        on: { click: () => { freeMode = true; freeCount = 0; renderModes(); updateGuide(); ctx.setProgress(0, 10); sfx.tap(); } },
      }));
    }

    async function hit(i) {
      sfx.xylophone(i);
      barBtns[i].classList.remove('hit'); void barBtns[i].offsetWidth; barBtns[i].classList.add('hit');
      spawnNote(i);

      if (freeMode) {
        freeCount++;
        ctx.setProgress(Math.min(freeCount, 10), 10);
        if (freeCount === 10) ctx.timeout(() => ctx.finish(3), 700);
        return;
      }
      const song = songs[songIdx];
      if (i === song.notes[step]) {
        step++;
        updateGuide();
        if (step >= song.notes.length) {
          await ctx.correct(['Bé đánh đàn hay quá trời!']);
          ctx.finish(3);
        }
      }
    }

    renderModes();
    updateGuide();
    ctx.onRepeat = () => ctx.speak('Bé chạm vào phím đàn đang sáng để đánh thành bài hát nha!');
    ctx.speak('Bé chạm vào phím đàn đang sáng để đánh thành bài hát nha!');
  };
}

export function animalBandGame() {
  return (ctx) => {
    const GOAL = 10;
    let taps = 0;
    const players = [
      { emoji: '🐻', label: 'Trống lớn', kind: 'kick', color: '#ff924c' },
      { emoji: '🐰', label: 'Trống nhỏ', kind: 'snare', color: '#ff7aa2' },
      { emoji: '⭐', label: 'Chuông vàng', kind: 'bell', color: '#ffca3a' },
      { emoji: '🐱', label: 'Mèo Meo', kind: 'meow', color: '#9b72ff' },
      { emoji: '🐶', label: 'Cún Gâu', kind: 'woof', color: '#3b9eff' },
      { emoji: '🦆', label: 'Vịt Cạp', kind: 'quack', color: '#52c468' },
    ];
    const grid = el('div', { class: 'band-grid' });
    ctx.stage.append(grid);
    ctx.setProgress(0, GOAL);

    players.forEach((p) => {
      const btn = el('button', { class: 'band-card', style: `--c:${p.color}` }, [
        el('span', { class: 'band-emoji', text: p.emoji }),
        el('span', { class: 'band-lbl', text: p.label }),
      ]);
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sfx.drum(p.kind);
        btn.classList.remove('bounce-in'); void btn.offsetWidth; btn.classList.add('bounce-in');
        taps++;
        ctx.setProgress(Math.min(taps, GOAL), GOAL);
        if (taps === GOAL) ctx.timeout(() => ctx.finish(3), 750);
      });
      grid.append(btn);
    });

    ctx.onRepeat = () => ctx.speak('Bé chạm vào các bạn thú và chiếc trống để tạo bản nhạc vui nha!');
    ctx.speak('Bé chạm vào các bạn thú và chiếc trống để tạo bản nhạc vui nha!');
  };
}
