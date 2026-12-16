/* =========================================================
   EduGame – NHIỆM VỤ · KHO BÁU · THÚ CƯNG · DANH HIỆU · ALBUM · PHÒNG TRANH
   Lưu dữ liệu bằng IndexedDB (tranh vẽ & hồ sơ) + LocalStorage (ES Module)
   ========================================================= */
import { el, mascotBubble, mount, confetti, draggable, inside, pick } from './dom.js';
import { sfx, speak, PRAISE } from '../audio/sound.js';
import { store, todayStr } from '../storage/db.js';

export function createGamification({ rewards, nav }) {
  function topHeader(title, rightEl = null) {
    const p = store.profile();
    return el('div', { class: 'top-bar' }, [
      el('button', { class: 'icon-btn', text: '⬅', title: 'Về bản đồ', on: { click: () => { sfx.tap(); nav.showMap(false); } } }),
      mascotBubble(title, true),
      rightEl || el('div', { class: 'star-badge', text: `⭐ ${p.stars}` }),
    ]);
  }

  /* ==================== 1. HỆ THỐNG NHIỆM VỤ ==================== */
  function showQuests(tab = 'daily') {
    const p = store.profile();
    const list = tab === 'daily' ? store.dailyQuests(p) : store.milestoneQuests(p);
    const claimedArr = tab === 'daily' ? p.quests.claimedDaily : p.quests.claimedMilestones;

    const tabs = el('div', { class: 'map-filters' }, [
      el('button', { class: 'filter-pill' + (tab === 'daily' ? ' active' : ''), text: '☀️ Nhiệm vụ hôm nay', on: { click: () => { sfx.tap(); showQuests('daily'); } } }),
      el('button', { class: 'filter-pill' + (tab === 'mile' ? ' active' : ''), text: '🏆 Cột mốc phiêu lưu', on: { click: () => { sfx.tap(); showQuests('mile'); } } }),
    ]);

    const cards = list.map((q) => {
      const done = q.cur >= q.goal;
      const claimed = claimedArr.includes(q.id);
      const pct = Math.min(100, Math.round((q.cur / q.goal) * 100));

      const right = claimed
        ? el('span', { class: 'q-done-tag', text: '✔ Đã nhận' })
        : done
          ? el('button', {
              class: 'big-btn yellow q-claim-btn gift-pulse',
              text: '🎁 Nhận quà',
              on: {
                click: async () => {
                  claimedArr.push(q.id);
                  p.stars += q.reward.stars || 0;
                  p.pet.food += q.reward.food || 0;
                  p.treasure.keys += q.reward.keys || 0;
                  store.checkTitles();
                  await store.saveProfile(p);
                  sfx.gift();
                  confetti(36);
                  speak('Chúc mừng bé nhận được phần thưởng nhiệm vụ!');
                  showQuests(tab);
                },
              },
            })
          : el('span', { class: 'q-progress-txt', text: `${Math.min(q.cur, q.goal)}/${q.goal}` });

      return el('div', { class: 'quest-card' + (done && !claimed ? ' ready' : '') + (claimed ? ' claimed' : '') }, [
        el('span', { class: 'quest-icon', text: q.icon }),
        el('div', { class: 'quest-info' }, [
          el('div', { class: 'quest-title', text: q.title }),
          el('div', { class: 'quest-reward', text: q.label }),
          el('div', { class: 'quest-bar' }, [el('div', { class: 'quest-bar-fill', style: `width:${pct}%` })]),
        ]),
        right,
      ]);
    });

    mount(el('div', { class: 'screen gm-screen' }, [
      topHeader('Hoàn thành nhiệm vụ để nhận sao và thức ăn cho thú cưng nha!'),
      tabs,
      el('div', { class: 'gm-scroll' }, cards),
    ]));
    speak('Bé xem các nhiệm vụ hôm nay và bấm nhận quà khi xong nha!');
  }

  /* ==================== 2. BẢN ĐỒ KHO BÁU ==================== */
  function showTreasureMap() {
    const p = store.profile();
    const summary = el('div', { class: 'tr-summary' }, [
      el('span', { class: 'tr-chip', text: `⭐ ${p.stars} sao` }),
      el('span', { class: 'tr-chip key-chip', text: `🔑 ${p.treasure.keys} chìa khóa` }),
      el('span', { class: 'tr-chip', text: `💎 ${p.treasure.opened.length}/${rewards.treasureStops.length} rương` }),
    ]);

    const nodes = rewards.treasureStops.map((st, idx) => {
      const opened = p.treasure.opened.includes(st.id);
      const canOpen = !opened && (p.stars >= st.needStars || p.treasure.keys > 0);
      const byKey = !opened && p.stars < st.needStars && p.treasure.keys > 0;

      const action = opened
        ? el('span', { class: 'q-done-tag', text: '✨ Đã mở' })
        : canOpen
          ? el('button', {
              class: 'big-btn yellow q-claim-btn gift-pulse',
              text: byKey ? '🔑 Mở bằng chìa' : '🎁 Mở rương!',
              on: {
                click: async () => {
                  if (byKey) p.treasure.keys = Math.max(0, p.treasure.keys - 1);
                  p.treasure.opened.push(st.id);
                  p.stars += st.reward.stars || 0;
                  p.pet.food += st.reward.food || 0;
                  if (st.reward.acc && !p.pet.unlockedAcc.includes(st.reward.acc)) {
                    p.pet.unlockedAcc.push(st.reward.acc);
                    p.pet.accessory = st.reward.acc;
                  }
                  store.checkTitles();
                  await store.saveProfile(p);
                  sfx.gift();
                  confetti(46);
                  speak(`Hoan hô! Bé mở được rương kho báu ${st.name} rồi!`);
                  showTreasureMap();
                },
              },
            })
          : el('span', { class: 'tr-lock', text: `🔒 Cần ${st.needStars} ⭐` });

      return el('div', { class: 'tr-node' + (opened ? ' opened' : canOpen ? ' ready' : '') }, [
        el('div', { class: 'tr-step-num', text: String(idx + 1) }),
        el('div', { class: 'tr-icon', text: st.icon }),
        el('div', { class: 'tr-body' }, [
          el('div', { class: 'tr-name', text: st.name }),
          el('div', { class: 'tr-rw', text: st.reward.label }),
        ]),
        action,
      ]);
    });

    mount(el('div', { class: 'screen gm-screen' }, [
      topHeader('Thu thập thật nhiều ngôi sao để mở hết rương kho báu nha!'),
      summary,
      el('div', { class: 'gm-scroll' }, nodes),
    ]));
    speak('Chào mừng bé đến bản đồ kho báu! Chạm vào rương đang sáng để mở quà nha!');
  }

  /* ==================== 3. THÚ CƯNG ẢO ==================== */
  function showPet() {
    const p = store.profile();
    const petDef = rewards.pets.find((x) => x.id === p.pet.type) || rewards.pets[0];
    const accObj = rewards.petAccessories.find((a) => a.id === p.pet.accessory);

    const switchRow = el('div', { class: 'pet-switch-row' }, rewards.pets.map((pt) =>
      el('button', {
        class: 'filter-pill' + (pt.id === p.pet.type ? ' active' : ''),
        text: `${pt.stages[2]} ${pt.name}`,
        on: {
          click: async () => {
            sfx.tap();
            p.pet.type = pt.id;
            p.pet.name = pt.name;
            await store.saveProfile(p);
            showPet();
          },
        },
      })
    ));

    const room = el('div', { class: 'pet-room', style: `--pc:${petDef.color}` });
    const spriteBtn = el('button', {
      class: 'pet-sprite-btn',
      on: {
        click: () => {
          sfx.jump();
          spriteBtn.classList.remove('pet-hop'); void spriteBtn.offsetWidth; spriteBtn.classList.add('pet-hop');
          spawnFloat('💖');
          speak(`${p.pet.name} thích được bé chơi cùng lắm!`);
        },
      },
    }, [
      accObj ? el('span', { class: 'pet-hat', text: accObj.emoji }) : null,
      el('span', { class: 'pet-big-emoji', text: store.petStageEmoji() }),
    ]);

    function spawnFloat(em) {
      const sp = el('span', { class: 'pet-float', text: em, style: `left:${35 + Math.random() * 30}%; top:35%` });
      room.append(sp);
      setTimeout(() => sp.remove(), 1100);
    }

    room.append(
      el('div', { class: 'pet-lv-pill', text: `${p.pet.name} · Cấp ${p.pet.level}` }),
      spriteBtn,
      el('div', { class: 'pet-xp-wrap' }, [
        el('div', { class: 'pet-xp-bar' }, [el('div', { class: 'pet-xp-fill', style: `width:${Math.min(100, p.pet.xp * 2)}%` })]),
        el('div', { class: 'pet-xp-lbl', text: `Kinh nghiệm: ${p.pet.xp}/50 XP · 🍎 ${p.pet.food} thức ăn` }),
      ])
    );

    const meter = (label, val, col) =>
      el('div', { class: 'pet-meter' }, [
        el('span', { class: 'pm-lbl', text: label }),
        el('div', { class: 'pm-bar' }, [el('div', { class: 'pm-fill', style: `width:${val}%; background:${col}` })]),
      ]);

    async function doCare(kind) {
      if (kind === 'feed') {
        if (p.pet.food <= 0) {
          sfx.wrong();
          speak('Hết táo rồi! Bé chơi thêm một trò chơi để có thêm táo cho thú cưng nha!');
          return;
        }
        p.pet.food--;
        p.pet.hunger = Math.min(100, p.pet.hunger + 18);
        p.pet.happy = Math.min(100, p.pet.happy + 8);
        spawnFloat('🍎');
      } else if (kind === 'play') {
        p.pet.happy = Math.min(100, p.pet.happy + 15);
        spawnFloat('🎵');
      } else if (kind === 'wash') {
        p.pet.clean = Math.min(100, p.pet.clean + 20);
        spawnFloat('🫧');
      }
      p.quests.todayPetCare++;
      const leveled = store.addPetXp(15);
      store.checkTitles();
      await store.saveProfile(p);
      if (leveled) { sfx.win(); confetti(35); speak(`Hoan hô! ${p.pet.name} đã lên cấp ${p.pet.level} rồi!`); }
      else { sfx.sparkle(); speak(pick(PRAISE)); }
      showPet();
    }

    const accRow = el('div', { class: 'pet-acc-row' }, [
      el('span', { class: 'acc-title', text: 'Phụ kiện:' }),
      el('button', {
        class: 'acc-btn' + (!p.pet.accessory ? ' active' : ''),
        text: '✖',
        title: 'Bỏ phụ kiện',
        on: { click: async () => { sfx.tap(); p.pet.accessory = ''; await store.saveProfile(p); showPet(); } },
      }),
      ...rewards.petAccessories.map((a) => {
        const owned = p.pet.unlockedAcc.includes(a.id);
        return el('button', {
          class: 'acc-btn' + (p.pet.accessory === a.id ? ' active' : '') + (!owned ? ' locked' : ''),
          text: owned ? a.emoji : '🔒',
          title: owned ? a.name : `${a.name} (Mở rương kho báu để nhận)`,
          on: {
            click: async () => {
              if (!owned) { sfx.wrong(); speak('Bé mở rương kho báu để nhận phụ kiện xinh này nha!'); return; }
              sfx.sparkle();
              p.pet.accessory = a.id;
              await store.saveProfile(p);
              showPet();
            },
          },
        });
      }),
    ]);

    const panel = el('div', { class: 'pet-panel' }, [
      el('div', { class: 'pet-stats' }, [
        meter('😊 Vui vẻ', p.pet.happy, '#ff7aa2'),
        meter('🍎 No bụng', p.pet.hunger, '#ffca3a'),
        meter('🫧 Sạch sẽ', p.pet.clean, '#4ea8ff'),
      ]),
      el('div', { class: 'pet-actions' }, [
        el('button', { class: 'big-btn yellow pet-act', text: `🍎 Cho ăn (${p.pet.food})`, on: { click: () => doCare('feed') } }),
        el('button', { class: 'big-btn blue pet-act', text: '🎾 Chơi đùa', on: { click: () => doCare('play') } }),
        el('button', { class: 'big-btn green pet-act', text: '🛁 Tắm mát', on: { click: () => doCare('wash') } }),
      ]),
      accRow,
    ]);

    mount(el('div', { class: 'screen gm-screen' }, [
      topHeader(`Chăm sóc bạn ${p.pet.name} lớn thật nhanh nha!`),
      switchRow,
      el('div', { class: 'gm-scroll' }, [el('div', { class: 'pet-layout' }, [room, panel])]),
    ]));
  }

  /* ==================== 4. DANH HIỆU & QUÀ ĐIỂM DANH 7 NGÀY ==================== */
  function showTitlesAndGifts() {
    const p = store.profile();
    const canClaim = store.canDailyCheckin();
    const curStreak = p.checkin.streak % 7;

    const daysStrip = el('div', { class: 'checkin-strip' }, rewards.dailyGifts.map((g, i) => {
      const done = i < curStreak;
      const isToday = canClaim && i === curStreak;
      return el('div', { class: 'day-box' + (done ? ' done' : '') + (isToday ? ' today' : '') }, [
        el('div', { class: 'day-num', text: `Ngày ${g.day}` }),
        el('div', { class: 'day-em', text: done ? '✅' : isToday ? '🎁' : '🎀' }),
        el('div', { class: 'day-lb', text: g.label }),
      ]);
    }));

    const claimBtn = el('button', {
      class: 'big-btn ' + (canClaim ? 'yellow gift-pulse' : 'green'),
      text: canClaim ? `🎁 Nhận quà Ngày ${curStreak + 1}` : '✅ Hôm nay bé đã nhận quà rồi!',
      on: {
        click: async () => {
          if (!canClaim) { sfx.tap(); speak('Hôm nay bé nhận quà rồi, mai quay lại nhận tiếp nha!'); return; }
          const g = rewards.dailyGifts[curStreak];
          p.checkin.lastDate = todayStr();
          p.checkin.streak++;
          p.stars += g.stars || 0;
          p.pet.food += g.food || 0;
          p.treasure.keys += g.keys || 0;
          store.checkTitles();
          await store.saveProfile(p);
          sfx.gift();
          confetti(44);
          speak('Hoan hô! Bé đã nhận quà điểm danh hôm nay rồi!');
          showTitlesAndGifts();
        },
      },
    });

    const titlesGrid = el('div', { class: 'titles-grid' }, rewards.titles.map((t) => {
      const owned = p.titles.unlocked.includes(t.id);
      const active = p.titles.active === t.id;
      return el('button', {
        class: 'title-card' + (active ? ' active' : owned ? ' owned' : ' locked'),
        on: {
          click: async () => {
            if (!owned) { sfx.tap(); speak(`Để mở danh hiệu ${t.name}, bé hãy ${t.desc}`); return; }
            sfx.sparkle();
            p.titles.active = t.id;
            await store.saveProfile(p);
            speak(`Bé đang đeo danh hiệu ${t.name}!`);
            showTitlesAndGifts();
          },
        },
      }, [
        el('div', { class: 'title-ic', text: t.icon }),
        el('div', { class: 'title-nm', text: t.name }),
        el('div', { class: 'title-ds', text: t.desc }),
        el('div', { class: 'title-lock-txt', text: active ? '⭐ Đang đeo' : owned ? 'Chạm để đeo' : '🔒 Chưa mở' }),
      ]);
    }));

    mount(el('div', { class: 'screen gm-screen' }, [
      topHeader('Điểm danh mỗi ngày để nhận quà và đeo danh hiệu thật oai nha!'),
      el('div', { class: 'gm-scroll gm-sections' }, [
        el('div', { class: 'gm-box' }, [el('h3', { text: '🎁 Quà điểm danh 7 ngày' }), daysStrip, claimBtn]),
        el('div', { class: 'gm-box' }, [el('h3', { text: '👑 Bộ sưu tập Danh hiệu' }), titlesGrid]),
      ]),
    ]));
  }

  /* ==================== 5. ALBUM STICKER ==================== */
  function showAlbum(autoPromptGift = false) {
    const p = store.profile();
    const gifts = store.availableGifts();
    const toNext = store.starsToNextGift();

    const controls = el('div', { class: 'album-controls' }, [
      gifts > 0
        ? el('button', {
            class: 'big-btn yellow album-open-btn gift-pulse',
            text: `🎁 Mở hộp quà (${gifts})`,
            on: { click: openGiftModal },
          })
        : el('span', { class: 'album-status', text: toNext > 0 ? `⭐ Thêm ${toNext} sao để nhận Sticker mới!` : '👑 Bé đã sưu tầm đủ 24 Sticker!' }),
      el('div', { class: 'scene-switcher' }, rewards.albumScenes.map((sc) =>
        el('button', {
          class: 'scene-btn' + (p.album.scene === sc.id ? ' active' : ''),
          text: `${sc.icon} ${sc.name}`,
          on: { click: () => { sfx.tap(); store.setScene(sc.id); showAlbum(false); } },
        })
      )),
    ]);

    const canvas = el('div', { class: `album-canvas scene-${p.album.scene}` });
    const trash = el('div', { class: 'album-trash hidden', text: '🗑️ Kéo vào đây để cất' });
    canvas.append(trash);

    if (!p.album.placed.length) {
      canvas.append(el('div', { class: 'album-empty', text: 'Bé chạm vào Sticker bên dưới để dán lên bức tranh nha! ✨' }));
    }

    p.album.placed.forEach((pl) => {
      const def = rewards.stickers.find((s) => s.id === pl.stickerId);
      if (!def) return;
      const node = el('div', {
        class: 'placed-sticker',
        text: def.emoji,
        style: `left:${pl.x}%; top:${pl.y}%; transform:translate(-50%,-50%) rotate(${pl.rot}deg)`,
      });
      let sx = pl.x, sy = pl.y;
      draggable(node, {
        customMove: true,
        onStart() { sx = pl.x; sy = pl.y; trash.classList.remove('hidden'); sfx.tap(); },
        onMove(cx, cy, dx, dy) {
          const r = canvas.getBoundingClientRect();
          const nx = Math.max(6, Math.min(94, sx + (dx / r.width) * 100));
          const ny = Math.max(8, Math.min(92, sy + (dy / r.height) * 100));
          node.style.left = nx + '%'; node.style.top = ny + '%';
          trash.classList.toggle('hot', inside(cx, cy, trash));
        },
        onDrop(cx, cy) {
          trash.classList.add('hidden');
          trash.classList.remove('hot');
          if (inside(cx, cy, trash)) { store.removePlaced(pl.uid); sfx.whoosh(); showAlbum(false); }
          else { store.moveSticker(pl.uid, parseFloat(node.style.left), parseFloat(node.style.top)); sfx.pop(); }
        },
        onTap() { sfx.pop(); speak(def.name); },
      });
      canvas.append(node);
    });

    const tray = el('div', { class: 'sticker-tray' }, rewards.stickers.map((st) => {
      const owned = p.stickers.includes(st.id);
      return el('button', {
        class: 'tray-sticker' + (owned ? '' : ' locked'),
        title: owned ? `Dán ${st.name}` : 'Chưa mở khóa',
        on: {
          click: () => {
            if (!owned) { sfx.tap(); speak('Bé chơi thêm để mở khóa Sticker này nha!'); return; }
            sfx.pop();
            store.placeSticker(st.id);
            showAlbum(false);
          },
        },
      }, [
        el('span', { class: 'tray-emoji', text: st.emoji }),
        !owned ? el('span', { class: 'tray-lock', text: '🔒' }) : null,
      ]);
    }));

    function openGiftModal() {
      const got = store.unlockRandomSticker();
      if (!got) return;
      sfx.gift();
      confetti(48);
      const ov = el('div', { class: 'overlay' }, [
        el('div', { class: 'reward-card' }, [
          el('div', { class: 'gift-big-emoji', text: got.emoji }),
          el('h2', { text: got.name }),
          el('p', { text: 'Bé vừa mở được Sticker mới toanh! Dán ngay lên Album nha!' }),
          el('button', {
            class: 'big-btn green',
            text: '✨ Dán lên tranh!',
            on: { click: () => { ov.remove(); store.placeSticker(got.id); showAlbum(false); } },
          }),
        ]),
      ]);
      document.body.append(ov);
      speak(`Tuyệt quá! Bé nhận được Sticker ${got.name}!`);
    }

    mount(el('div', { class: 'screen gm-screen' }, [
      topHeader('Album Sticker của bé! Chạm Sticker để dán và kéo đi khắp nơi nha!'),
      controls,
      canvas,
      tray,
    ]));
    if (autoPromptGift && gifts > 0) openGiftModal();
  }

  /* ==================== 6. PHÒNG TRANH CỦA BÉ (IndexedDB) ==================== */
  async function showGallery() {
    const listWrap = el('div', { class: 'gm-scroll' }, [
      el('div', { class: 'gm-box', text: 'Đang mở Phòng Tranh của bé...' }),
    ]);
    mount(el('div', { class: 'screen gm-screen' }, [
      topHeader('Phòng Tranh lưu toàn bộ tác phẩm bé đã vẽ trên máy nha!'),
      el('div', { class: 'map-filters' }, [
        el('button', { class: 'big-btn green', text: '🖌️ Vẽ thêm tranh mới!', on: { click: () => { sfx.tap(); nav.runGame('vd-ve-tu-do'); } } }),
      ]),
      listWrap,
    ]));

    const arts = await store.getArtworks();
    listWrap.innerHTML = '';
    if (!arts.length) {
      listWrap.append(el('div', { class: 'gm-box' }, [
        el('div', { style: 'font-size:64px', text: '🎨' }),
        el('h3', { text: 'Chưa có bức tranh nào!' }),
        el('p', { text: 'Bé bấm "Vẽ thêm tranh mới" rồi bấm Lưu để trưng bày ở đây nha!' }),
      ]));
      return;
    }

    const grid = el('div', { class: 'gallery-grid' }, arts.map((art) =>
      el('div', { class: 'art-card' }, [
        el('img', { src: art.dataUrl, alt: art.title, class: 'art-thumb' }),
        el('div', { class: 'art-meta' }, [
          el('div', { class: 'art-title', text: art.title }),
          el('div', { class: 'art-actions' }, [
            el('a', { class: 'small-btn primary', href: art.dataUrl, download: `${art.id}.png`, text: '⬇ Tải' }),
            el('button', {
              class: 'small-btn danger',
              text: '🗑️ Xóa',
              on: {
                click: async () => {
                  sfx.whoosh();
                  await store.deleteArtwork(art.id);
                  showGallery();
                },
              },
            }),
          ]),
        ]),
      ])
    ));
    listWrap.append(grid);
  }

  return { showQuests, showTreasureMap, showPet, showTitlesAndGifts, showAlbum, showGallery };
}
