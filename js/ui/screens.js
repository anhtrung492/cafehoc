/* =========================================================
   EduGame – CÁC MÀN HÌNH CHÍNH: CHÀO · BẢN ĐỒ 10 CHỦ ĐỀ · THẾ GIỚI · PHỤ HUYNH
   Ưu tiên cảm ứng iPad, tương thích điện thoại & PC, không hiện thanh cuộn
   ========================================================= */
import { el, img, mascotBubble, mount, holdButton, openParentGate, pick, COLORS } from './dom.js';
import { unlockAudio, sfx, bgm, speak, audioClipCount } from '../audio/sound.js';
import { store } from '../storage/db.js';

export function createScreens({ catalog, content, rewards, nav }) {
  let mapFilter = 'all'; // 'all' | 'age'

  /* ==================== 1. MÀN HÌNH CHÀO ==================== */
  function showWelcome() {
    const p = store.profile();
    const titleObj = store.activeTitleObj();
    const ageObj = catalog.ages[p.age] || catalog.ages.age3;

    const titleEl = el('h1', { class: 'title' },
      [...'EduGame'].map((ch, i) => el('span', {
        text: ch,
        style: `color:${COLORS[i % COLORS.length]}; animation-delay:${i * 0.06}s`,
      }))
    );

    const profileBar = el('div', { class: 'profile-bar' }, store.profiles.map((prof) =>
      el('button', {
        class: 'profile-pill' + (prof.id === p.id ? ' active' : ''),
        on: { click: () => { sfx.tap(); store.setProfile(prof.id); showWelcome(); } },
      }, [
        el('span', { class: 'profile-av', text: prof.avatar }),
        el('span', { text: prof.name }),
      ])
    ));

    // 4 đảo hình ảnh minh họa gọn gàng trên màn chào
    const previewWorlds = catalog.worlds.filter((w) => w.img).slice(0, 4);
    const islandsStrip = el('div', { class: 'welcome-islands-strip' }, previewWorlds.map((w) =>
      el('button', {
        class: 'welcome-island-dot',
        style: `--c:${w.color}`,
        on: { click: () => { unlockAudio(); sfx.tap(); nav.showWorld(w.id, true); } },
      }, [
        el('span', { class: 'mini-island-thumb' }, [img(w.img, w.emoji)]),
        el('span', { class: 'mini-island-lbl', text: w.name }),
      ])
    ));

    const playBtn = el('button', {
      class: 'big-btn green play-btn',
      text: '▶ Chơi nào!',
      on: {
        click: () => {
          unlockAudio();
          sfx.win();
          nav.showMap(true);
        },
      },
    });

    const parentBtn = holdButton(
      '🔒 Phụ huynh (chạm hoặc giữ)',
      () => openParentGate(showParent),
      1800,
      () => openParentGate(showParent)
    );

    mount(el('div', { class: 'screen welcome' }, [
      el('div', { class: 'welcome-card' }, [
        titleEl,
        el('div', { class: 'welcome-title-badge', text: `${titleObj.icon} ${titleObj.name} · ${ageObj.label}` }),
        el('div', { class: 'welcome-hero' }, [
          el('span', { class: 'hero-spark s1', text: '✨' }),
          img('assets/images/mascot.jpg', '🦉', 'welcome-mascot'),
          el('span', { class: 'hero-spark s2', text: '⭐' }),
        ]),
        store.profiles.length > 1 ? profileBar : null,
        islandsStrip,
        playBtn,
      ]),
      el('div', { class: 'welcome-footer' }, [parentBtn]),
    ]));
  }

  /* ==================== 2. BẢN ĐỒ PHIÊU LƯU 10 CHỦ ĐỀ ==================== */
  function showMap(greet = false) {
    const p = store.profile();
    const titleObj = store.activeTitleObj();
    const ageObj = catalog.ages[p.age] || catalog.ages.age3;
    const totalGames = catalog.games.length;
    const playedGames = catalog.games.filter((g) => p.games[g.id]?.plays > 0).length;
    const advPct = Math.round((playedGames / totalGames) * 100);

    const questN = store.claimableQuestsCount();
    const chestN = store.openableChestsCount();
    const giftN = store.availableGifts();
    const checkinDot = store.canDailyCheckin();

    const bgmBtn = el('button', {
      class: 'icon-btn',
      text: store.settings.bgm ? '🎵' : '🔇',
      title: 'Bật/tắt nhạc nền',
      on: { click: () => { bgmBtn.textContent = bgm.toggle() ? '🎵' : '🔇'; } },
    });

    const topBar = el('div', { class: 'top-bar' }, [
      el('button', { class: 'icon-btn', text: '🏠', title: 'Trang chủ', on: { click: () => { sfx.tap(); showWelcome(); } } }),
      mascotBubble(`Chào ${p.name}! Hôm nay mình khám phá vương quốc nào ta?`, true),
      bgmBtn,
      el('div', { class: 'star-badge', text: `⭐ ${p.stars}` }),
      el('button', { class: 'icon-btn', text: '⚙️', title: 'Phụ huynh', on: { click: () => openParentGate(showParent) } }),
    ]);

    const hubBar = el('div', { class: 'hub-bar' }, [
      el('button', { class: 'hub-btn', style: '--hc:#f59e0b', on: { click: () => { sfx.tap(); nav.showQuests(); } } }, [
        el('span', { text: '📋 Nhiệm vụ' }),
        questN > 0 ? el('span', { class: 'gift-dot gift-pulse', text: String(questN) }) : null,
      ]),
      el('button', { class: 'hub-btn', style: '--hc:#ec4899', on: { click: () => { sfx.tap(); nav.showTreasureMap(); } } }, [
        el('span', { text: '💎 Kho báu' }),
        chestN > 0 ? el('span', { class: 'gift-dot gift-pulse', text: String(chestN) }) : null,
      ]),
      el('button', { class: 'hub-btn', style: '--hc:#22c55e', on: { click: () => { sfx.tap(); nav.showPet(); } } }, [
        el('span', { text: `${store.petStageEmoji()} ${p.pet.name}` }),
        el('span', { class: 'hub-sub', text: `Lv.${p.pet.level}` }),
      ]),
      el('button', { class: 'hub-btn', style: '--hc:#8b5cf6', on: { click: () => { sfx.tap(); nav.showTitlesAndGifts(); } } }, [
        el('span', { text: '👑 Danh hiệu & Quà' }),
        checkinDot ? el('span', { class: 'gift-dot gift-pulse', text: '!' }) : null,
      ]),
      el('button', { class: 'hub-btn', style: '--hc:#3b9eff', on: { click: () => { sfx.tap(); nav.showAlbum(false); } } }, [
        el('span', { text: '📘 Album' }),
        giftN > 0 ? el('span', { class: 'gift-dot gift-pulse', text: String(giftN) }) : null,
      ]),
      el('button', { class: 'hub-btn', style: '--hc:#14b8a6', on: { click: () => { sfx.tap(); nav.showGallery(); } } }, [
        el('span', { text: '🖼️ Phòng Tranh' }),
      ]),
    ]);

    const advStrip = el('div', { class: 'adv-strip' }, [
      el('span', { class: 'adv-title-pill', text: `${titleObj.icon} ${titleObj.name} · ${ageObj.label}` }),
      el('div', { class: 'adv-bar-wrap' }, [
        el('div', { class: 'adv-bar' }, [el('div', { class: 'adv-bar-fill', style: `width:${advPct}%` })]),
        el('span', { class: 'adv-bar-txt', text: `${playedGames}/${totalGames} trò` }),
      ]),
    ]);

    const filterRow = el('div', { class: 'map-filters' }, [
      el('button', {
        class: 'filter-pill' + (mapFilter === 'all' ? ' active' : ''),
        text: '🗺️ 10 Vương quốc',
        on: { click: () => { sfx.tap(); mapFilter = 'all'; showMap(false); } },
      }),
      el('button', {
        class: 'filter-pill' + (mapFilter === 'age' ? ' active' : ''),
        text: `${ageObj.icon} Phù hợp ${ageObj.name}`,
        on: { click: () => { sfx.tap(); mapFilter = 'age'; showMap(false); } },
      }),
      el('button', {
        class: 'filter-pill',
        text: '🎲 Chơi ngẫu nhiên',
        on: {
          click: () => {
            sfx.sparkle();
            const fit = catalog.games.filter((g) => g.age === p.age);
            nav.runGame(pick(fit.length ? fit : catalog.games).id);
          },
        },
      }),
    ]);

    // Xác định chặng phiêu lưu hiện tại (vương quốc đầu tiên chưa hoàn thành hết)
    let curWorldIdx = catalog.worlds.findIndex((w) => {
      const gs = catalog.games.filter((g) => g.world === w.id);
      return gs.some((g) => !(p.games[g.id]?.plays > 0));
    });
    if (curWorldIdx < 0) curWorldIdx = catalog.worlds.length - 1;

    const worldsToShow = mapFilter === 'age'
      ? catalog.worlds.filter((w) => catalog.games.some((g) => g.world === w.id && g.age === p.age))
      : catalog.worlds;

    const grid = el('div', { class: 'island-grid multi-island' }, worldsToShow.map((w, idx) => {
      const wGames = catalog.games.filter((g) => g.world === w.id);
      const done = wGames.filter((g) => p.games[g.id]?.plays > 0).length;
      const pct = wGames.length ? Math.round((done / wGames.length) * 100) : 0;
      const allDone = done >= wGames.length && wGames.length > 0;
      const globalIdx = catalog.worlds.findIndex((x) => x.id === w.id);
      const isCurrent = globalIdx === curWorldIdx;

      const thumb = el('div', { class: 'island-thumb', style: w.img ? '' : `background:${w.bg}` }, [
        w.img ? img(w.img, w.emoji, 'island-img-fill') : el('span', { class: 'island-big-emoji', text: w.emoji }),
        el('span', { class: 'island-step', text: String(globalIdx + 1) }),
        allDone
          ? el('span', { class: 'island-here done', text: '⭐' })
          : isCurrent
            ? el('span', { class: 'island-here', text: p.avatar })
            : null,
      ]);

      return el('button', {
        class: 'island-card' + (isCurrent ? ' current-stop' : ''),
        style: `--c:${w.color}; animation-delay:${idx * 0.04}s`,
        on: { click: () => { sfx.tap(); showWorld(w.id, true); } },
      }, [
        thumb,
        el('span', { class: 'island-name', text: w.name }),
        el('div', { class: 'island-foot' }, [
          el('div', { class: 'island-mini-bar' }, [el('div', { class: 'island-mini-fill', style: `width:${pct}%` })]),
          el('span', { class: 'island-count', text: `${done}/${wGames.length}` }),
        ]),
      ]);
    }));

    mount(el('div', { class: 'screen map' }, [topBar, hubBar, advStrip, filterRow, grid]));
    if (greet) speak('Chào bé đến với EduGame! Bé chọn một vương quốc để chơi nha!');
  }

  /* ==================== 3. DANH SÁCH TRÒ CHƠI TRONG VƯƠNG QUỐC ==================== */
  function showWorld(worldId, announce = false) {
    const w = catalog.worlds.find((x) => x.id === worldId);
    if (!w) return showMap(false);
    const p = store.profile();
    const games = catalog.games.filter((g) => g.world === worldId);

    const grid = el('div', { class: 'game-grid' }, games.map((g, i) => {
      const rec = p.games[g.id];
      const ageObj = catalog.ages[g.age] || catalog.ages.age3;
      const isMatch = g.age === p.age;
      const stars = rec ? '⭐'.repeat(rec.stars) + '☆'.repeat(3 - rec.stars) : '☆☆☆';
      return el('button', {
        class: 'game-card' + (isMatch ? ' match-level' : ''),
        style: `--c:${w.color}; animation-delay:${i * 0.05}s`,
        on: { click: () => { sfx.tap(); nav.runGame(g.id); } },
      }, [
        el('span', { class: 'game-lv-tag', text: ageObj.label }),
        el('span', { class: 'game-icon', text: g.icon }),
        el('span', { class: 'game-title', text: g.title }),
        el('span', { class: 'game-stars', text: stars }),
      ]);
    }));

    mount(el('div', { class: 'screen island', style: `--c:${w.color}` }, [
      el('div', { class: 'top-bar' }, [
        el('button', { class: 'icon-btn', text: '⬅', title: 'Về bản đồ', on: { click: () => { sfx.tap(); showMap(false); } } }),
        mascotBubble(`${w.emoji} ${w.say}! Bé chọn trò chơi mình thích nha!`, true),
        el('div', { class: 'star-badge', text: `⭐ ${p.stars}` }),
      ]),
      el('h2', { class: 'island-title', text: `${w.emoji} ${w.name}` }),
      grid,
    ]));
    if (announce) speak(`${w.say}. Bé chọn trò chơi mình thích nha!`);
  }

  /* ==================== 4. KHU VỰC PHỤ HUYNH ==================== */
  async function showParent() {
    const p = store.profile();
    const s = store.settings;

    // 1. Hồ sơ các bé
    const profList = el('div', { class: 'parent-profiles' }, store.profiles.map((prof) =>
      el('div', { class: 'parent-prof-row' + (prof.id === p.id ? ' active' : '') }, [
        el('button', {
          class: 'prof-select-btn',
          text: `${prof.avatar} ${prof.name} (${catalog.ages[prof.age]?.name || '3 tuổi'}) · ⭐ ${prof.stars}`,
          on: { click: () => { store.setProfile(prof.id); showParent(); } },
        }),
        store.profiles.length > 1
          ? el('button', {
              class: 'small-btn danger',
              text: '🗑️',
              title: 'Xóa hồ sơ',
              on: { click: async () => { await store.deleteProfile(prof.id); showParent(); } },
            })
          : null,
      ])
    ));

    let chosenAv = content.avatars[0];
    const nameInput = el('input', { class: 'field', placeholder: 'Tên bé mới (VD: Bé Na)', maxlength: '18' });
    const avPicker = el('div', { class: 'avatar-picker' }, content.avatars.map((av, idx) => {
      const b = el('button', {
        class: 'av-btn' + (idx === 0 ? ' active' : ''),
        text: av,
        on: {
          click: () => {
            chosenAv = av;
            avPicker.querySelectorAll('.av-btn').forEach((x) => x.classList.remove('active'));
            b.classList.add('active');
          },
        },
      });
      return b;
    }));

    const addProfBtn = el('button', {
      class: 'small-btn primary',
      text: '➕ Thêm hồ sơ bé',
      on: {
        click: async () => {
          const nm = nameInput.value.trim() || `Bé ${store.profiles.length + 1}`;
          await store.addProfile(nm, chosenAv, 'age3');
          showParent();
        },
      },
    });

    // 2. Độ tuổi 3–5 tuổi
    const ageCard = el('div', { class: 'card' }, [
      el('h3', { text: '🎂 Độ tuổi của bé (tự chỉnh độ khó)' }),
      el('div', { class: 'level-choices' }, Object.entries(catalog.ages).map(([k, info]) =>
        el('button', {
          class: 'level-choice' + (p.age === k ? ' active' : ''),
          on: { click: async () => { await store.updateProfile(p.id, { age: k }); showParent(); } },
        }, [
          el('span', { style: 'font-size:32px', text: info.icon }),
          el('b', { text: info.name }),
        ])
      )),
      el('p', { class: 'hint', text: '• 3 tuổi: ít lựa chọn, phạm vi 1–5, bong bóng to dễ chạm.' }),
      el('p', { class: 'hint', text: '• 4 tuổi: phạm vi 1–8, ghép bóng, tô chữ nhiều nét hơn.' }),
      el('p', { class: 'hint', text: '• 5 tuổi: phạm vi 1–10, puzzle 3×3, chuỗi nhớ 5 bước.' }),
    ]);

    // 3. Âm thanh & Thời gian chơi
    const rateSlider = el('input', {
      type: 'range', class: 'field', min: '0.75', max: '1.15', step: '0.05', value: String(s.rate),
      on: { input: (e) => { s.rate = parseFloat(e.target.value); store.saveSettings(); } },
    });
    const bgmCheck = el('input', {
      type: 'checkbox', checked: s.bgm,
      on: { change: (e) => { s.bgm = e.target.checked; store.saveSettings(); s.bgm ? bgm.start() : bgm.stop(); } },
    });
    const sfxCheck = el('input', {
      type: 'checkbox', checked: s.sfx,
      on: { change: (e) => { s.sfx = e.target.checked; store.saveSettings(); } },
    });
    const breakInput = el('input', {
      type: 'number', class: 'field', min: '0', max: '60', value: String(s.breakMinutes), style: 'width:80px',
      on: { change: (e) => { s.breakMinutes = Math.max(0, parseInt(e.target.value, 10) || 0); store.saveSettings(); } },
    });
    const limitInput = el('input', {
      type: 'number', class: 'field', min: '0', max: '120', value: String(s.dailyLimitMinutes), style: 'width:80px',
      on: { change: (e) => { s.dailyLimitMinutes = Math.max(0, parseInt(e.target.value, 10) || 0); store.saveSettings(); } },
    });

    const audioCard = el('div', { class: 'card' }, [
      el('h3', { text: '🔊 Âm thanh & Nhắc nghỉ mắt' }),
      el('p', { class: 'hint', text: `🎙️ Đã nạp ${audioClipCount()} file giọng đọc offline + Web Audio API.` }),
      el('label', {}, ['Tốc độ giọng đọc: ', rateSlider]),
      el('label', { class: 'inline' }, [bgmCheck, 'Nhạc nền hộp nhạc nhẹ nhàng']),
      el('label', { class: 'inline' }, [sfxCheck, 'Hiệu ứng âm thanh vui nhộn']),
      el('label', {}, ['Nhắc nghỉ mắt sau (phút, 0 = tắt): ', breakInput]),
      el('label', {}, ['Giới hạn chơi mỗi ngày (phút, 0 = tắt): ', limitInput]),
      el('p', { class: 'hint', text: `⏱️ Hôm nay ${p.name} đã chơi: ${Math.round(p.dailyPlay.minutes)} phút.` }),
    ]);

    // 4. Tiến độ chữ cái & số + Lịch sử IndexedDB
    const letterGrid = el('div', { class: 'letter-seen' }, content.letters.map((L) => {
      const rec = p.letters[L.ch];
      let cls = '';
      if (rec) {
        if (rec.right >= 2 && rec.right >= rec.wrong * 2) cls = 'mastered';
        else if (rec.wrong > rec.right) cls = 'weak';
        else cls = 'seen';
      }
      return el('span', { class: cls, text: L.ch });
    }));

    const historyList = el('ul', { class: 'history-list' }, [el('li', { text: 'Đang tải lịch sử chơi từ IndexedDB...' })]);

    const exportBtn = el('button', {
      class: 'small-btn primary',
      text: '💾 Tải file sao lưu JSON',
      on: {
        click: async () => {
          const json = await store.exportBackupJson();
          const blob = new Blob([json], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = el('a', { href: url, download: `edugame-backup-${new Date().toISOString().slice(0, 10)}.json` });
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        },
      },
    });
    const resetBtn = el('button', {
      class: 'small-btn danger',
      text: '🔄 Đặt lại tiến độ của bé này',
      on: {
        click: async () => {
          if (confirm(`Đặt lại toàn bộ sao và tiến độ của ${p.name}?`)) {
            await store.resetProfile();
            showParent();
          }
        },
      },
    });

    const reportCard = el('div', { class: 'card full-span' }, [
      el('h3', { text: `📊 Báo cáo học tập của ${p.avatar} ${p.name}` }),
      el('div', { class: 'legend' }, [
        '29 chữ cái tiếng Việt: ',
        el('span', { class: 'lg mastered', text: 'Thuộc tốt' }),
        el('span', { class: 'lg seen', text: 'Đã làm quen' }),
        el('span', { class: 'lg weak', text: 'Cần ôn thêm' }),
      ]),
      letterGrid,
      el('hr'),
      el('h4', { text: '🕒 Lịch sử chơi gần đây (lưu cục bộ IndexedDB)' }),
      historyList,
      el('div', { style: 'display:flex; gap:10px; flex-wrap:wrap; margin-top:12px;' }, [exportBtn, resetBtn]),
    ]);

    mount(el('div', { class: 'screen parent' }, [
      el('div', { class: 'top-bar' }, [
        el('button', { class: 'icon-btn', text: '⬅', title: 'Quay lại', on: { click: () => showMap(false) } }),
        el('h2', { text: '👨‍👩‍👧 Khu vực Phụ huynh (100% Offline trên thiết bị)' }),
      ]),
      el('div', { class: 'parent-body' }, [
        el('div', { class: 'card' }, [
          el('h3', { text: '👶 Quản lý hồ sơ bé' }),
          profList,
          el('hr'),
          nameInput,
          avPicker,
          addProfBtn,
        ]),
        ageCard,
        audioCard,
        reportCard,
      ]),
    ]));

    // Nạp lịch sử chơi bất đồng bộ từ IndexedDB
    const history = await store.getHistory(p.id, 12);
    historyList.innerHTML = '';
    if (!history.length) {
      historyList.append(el('li', { text: 'Chưa có lượt chơi nào. Bé hãy bắt đầu khám phá 10 vương quốc nha!' }));
    } else {
      history.forEach((h) => {
        const dt = new Date(h.playedAt).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
        historyList.append(el('li', { text: `${dt} — ${h.title} (${'⭐'.repeat(h.stars)})` }));
      });
    }
  }

  return { showWelcome, showMap, showWorld, showParent };
}
