/* =========================================================
   EduGame – THÚ CƯNG ẢO NÂNG CAO · ALBUM STICKER · PHÒNG TRANH (ES Module)
   Đã bỏ hệ thống Nhiệm vụ, Kho báu, Danh hiệu & Quà điểm danh.
   Tập trung nâng cao trải nghiệm Nuôi Thú tương tác trực tiếp trên iPad!
   ========================================================= */
import { el, mascotBubble, mount, onUnmount, confetti, draggable, inside, pick, rand } from './dom.js';
import { sfx, speak, PRAISE } from '../audio/sound.js';
import { store } from '../storage/db.js';
import { renderPetSvg } from './pet-svg.js';

const ROOM_DECOR = {
  meadow: ['☀️', '☁️', '🌻', '🦋'],
  beach:  ['☀️', '🌴', '🐚', '⛵'],
  cloud:  ['🌈', '☁️', '⭐', '✨'],
  space:  ['🌙', '🪐', '⭐', '🚀'],
};

export function createGamification({ rewards, nav }) {
  function topHeader(title, rightNodes = []) {
    const p = store.profile();
    return el('div', { class: 'top-bar' }, [
      el('button', { class: 'icon-btn', text: '⬅', title: 'Về bản đồ', on: { click: () => { sfx.tap(); nav.showMap(false); } } }),
      mascotBubble(title, true),
      ...(rightNodes.length ? rightNodes : [el('div', { class: 'star-badge', text: `⭐ ${p.stars}` })]),
    ]);
  }

  /* ==================== 1. NGÔI NHÀ THÚ CƯNG NÂNG CAO ==================== */
  let petTab = 'feed'; // 'feed' | 'bath' | 'play' | 'sleep' | 'dress'

  function showPet(initialTab = petTab) {
    petTab = initialTab;
    store.refreshPetStats();
    const p = store.profile();
    const pet = p.pet;
    const def = store.petDef(pet.type);
    const stage = store.petStage(pet.level);
    const needXp = store.petNeedXp(pet.level);
    const roomDef = rewards.petRooms.find((r) => r.id === pet.room) || rewards.petRooms[0];

    // Trạng thái biểu cảm tạm thời
    let tempMood = '';
    let bathLeft = 0;
    let ballHits = 0;
    let activeTimers = [];
    const schedule = (fn, ms) => { const id = setTimeout(fn, ms); activeTimers.push(id); return id; };
    onUnmount(() => activeTimers.forEach((id) => clearTimeout(id)));

    const starBadge = el('div', { class: 'star-badge', text: `⭐ ${p.stars}` });
    const foodBadge = el('div', { class: 'star-badge food-badge', text: `🍎 ${pet.food}` });

    // --- Phòng Thú Cưng (bên trái trên iPad ngang / phía trên trên dọc) ---
    const room = el('div', {
      class: 'pet-room-pro' + (pet.sleeping ? ' is-night' : ''),
      style: `--room-bg:${roomDef.bg}`,
    });

    const decorIcons = ROOM_DECOR[roomDef.id] || ROOM_DECOR.meadow;
    const decorLayer = el('div', { class: 'pet-decor-layer' }, [
      el('span', { class: 'pdec d1', text: pet.sleeping ? '🌙' : decorIcons[0] }),
      el('span', { class: 'pdec d2', text: pet.sleeping ? '✨' : decorIcons[1] }),
      el('span', { class: 'pdec d3', text: pet.sleeping ? '⭐' : decorIcons[2] }),
      el('span', { class: 'pdec d4', text: pet.sleeping ? '✨' : decorIcons[3] }),
    ]);

    const nameLabel = el('span', { class: 'pet-name-txt', text: `${pet.name}` });
    const levelLabel = el('span', { class: 'pet-stage-tag', text: `Lv.${pet.level} · ${stage.title}` });
    const renameBtn = el('button', {
      class: 'pet-rename-btn',
      text: '✏️',
      title: 'Đặt tên thú cưng',
      on: {
        click: () => {
          sfx.tap();
          openRenameModal();
        },
      },
    });
    const roomHeader = el('div', { class: 'pet-room-head' }, [nameLabel, renameBtn, levelLabel]);

    const petHitZone = el('div', { class: 'pet-char-wrap', style: `--pscale:${stage.scale}` });
    const interactiveLayer = el('div', { class: 'pet-fx-layer' });

    const xpFill = el('div', { class: 'pet-xp-fill', style: `width:${Math.min(100, Math.round((pet.xp / needXp) * 100))}%` });
    const xpTxt = el('div', { class: 'pet-xp-lbl', text: `Kinh nghiệm: ${pet.xp}/${needXp} XP` });
    const xpBarWrap = el('div', { class: 'pet-xp-wrap' }, [
      el('div', { class: 'pet-xp-bar' }, [xpFill]),
      xpTxt,
    ]);

    room.append(decorLayer, roomHeader, petHitZone, interactiveLayer, xpBarWrap);

    function currentMood() {
      if (tempMood) return tempMood;
      if (pet.sleeping) return 'sleep';
      if (pet.hunger < 45) return 'hungry';
      if (pet.happy >= 85) return 'happy';
      return 'idle';
    }

    function renderCharacter() {
      const curDef = store.petDef(pet.type);
      const curStage = store.petStage(pet.level);
      petHitZone.style.setProperty('--pscale', curStage.scale);
      petHitZone.innerHTML = renderPetSvg({
        def: curDef,
        mood: currentMood(),
        accessory: pet.accessory,
        level: pet.level,
      });
    }

    function spawnFloat(em, xPct = 42 + Math.random() * 16, yPct = 42) {
      const sp = el('span', { class: 'pet-float', text: em, style: `left:${xPct}%; top:${yPct}%` });
      room.append(sp);
      schedule(() => sp.remove(), 1100);
    }

    function hopPet(mood = 'happy', ms = 950) {
      tempMood = mood;
      renderCharacter();
      petHitZone.classList.remove('pet-hop'); void petHitZone.offsetWidth; petHitZone.classList.add('pet-hop');
      schedule(() => { tempMood = ''; renderCharacter(); }, ms);
    }

    // Chạm trực tiếp cưng nựng thú cưng
    petHitZone.addEventListener('pointerdown', async (e) => {
      e.preventDefault();
      if (pet.sleeping) {
        pet.sleeping = false;
        room.classList.remove('is-night');
        await store.saveProfile(p);
        sfx.sparkle();
        hopPet('happy');
        speak(`${pet.name} thức dậy rồi! Chào bé yêu nha!`);
        refreshMetersAndBadges();
        renderDrawer();
        return;
      }
      sfx.jump();
      pet.happy = Math.min(100, pet.happy + 4);
      pet.lastCareAt = Date.now();
      await store.saveProfile(p);
      hopPet('happy');
      spawnFloat(pick(['💖', '✨', '🎵', '💕']));
      refreshMetersAndBadges();
      speak(store.petDef(pet.type).voice || `${pet.name} thích được bé vuốt ve lắm!`);
    });

    // --- Thanh 4 chỉ số + 5 Tab chăm sóc + Ngăn thao tác ---
    const meters = {
      hunger: { fill: el('div', { class: 'pm-fill' }), val: el('span', { class: 'pm-num' }) },
      happy:  { fill: el('div', { class: 'pm-fill' }), val: el('span', { class: 'pm-num' }) },
      clean:  { fill: el('div', { class: 'pm-fill' }), val: el('span', { class: 'pm-num' }) },
      energy: { fill: el('div', { class: 'pm-fill' }), val: el('span', { class: 'pm-num' }) },
    };

    const meterRow = (label, key, color) => {
      meters[key].fill.style.background = color;
      return el('div', { class: 'pet-meter-mini' }, [
        el('div', { class: 'pm-head' }, [el('span', { text: label }), meters[key].val]),
        el('div', { class: 'pm-bar' }, [meters[key].fill]),
      ]);
    };

    const statsGrid = el('div', { class: 'pet-stats-grid' }, [
      meterRow('🍎 No bụng', 'hunger', '#ff924c'),
      meterRow('😊 Vui vẻ', 'happy', '#ff7aa2'),
      meterRow('🫧 Sạch sẽ', 'clean', '#3b9eff'),
      meterRow('💤 Năng lượng', 'energy', '#9b72ff'),
    ]);

    function refreshMetersAndBadges() {
      const curNeed = store.petNeedXp(pet.level);
      const curStage = store.petStage(pet.level);
      starBadge.textContent = `⭐ ${p.stars}`;
      foodBadge.textContent = `🍎 ${pet.food}`;
      nameLabel.textContent = pet.name;
      levelLabel.textContent = `Lv.${pet.level} · ${curStage.title}`;
      xpFill.style.width = `${Math.min(100, Math.round((pet.xp / curNeed) * 100))}%`;
      xpTxt.textContent = `Kinh nghiệm: ${pet.xp}/${curNeed} XP`;
      ['hunger', 'happy', 'clean', 'energy'].forEach((k) => {
        const v = Math.max(0, Math.min(100, Math.round(pet[k])));
        meters[k].fill.style.width = `${v}%`;
        meters[k].val.textContent = `${v}%`;
      });
    }

    async function rewardXp(xpAmt, msg) {
      pet.lastCareAt = Date.now();
      const leveled = store.addPetXp(xpAmt);
      await store.saveProfile(p);
      refreshMetersAndBadges();
      if (leveled) {
        sfx.win();
        confetti(46);
        hopPet('happy', 1500);
        speak(`Hoan hô! ${pet.name} đã lớn lên Cấp ${pet.level} rồi!`);
      } else if (msg) {
        speak(msg);
      }
    }

    // --- Cho thú ăn (chạm hoặc kéo trực tiếp vào miệng thú!) ---
    async function feedFood(food) {
      if (pet.sleeping) {
        sfx.tap();
        speak(`${pet.name} đang ngủ ngon rồi, bé đánh thức bạn ấy dậy trước nha!`);
        return;
      }
      if (food.costStars > 0) {
        if (p.stars < food.costStars) {
          sfx.wrong();
          speak(`Cần ${food.costStars} ngôi sao để mua ${food.name}. Bé chơi thêm trò chơi để kiếm sao nha!`);
          return;
        }
        p.stars -= food.costStars;
      } else {
        if (pet.food < food.costFood) {
          sfx.wrong();
          speak('Hết thức ăn rồi! Bé chơi thêm một trò chơi để có thêm hai phần thức ăn nha!');
          return;
        }
        pet.food -= food.costFood;
      }
      pet.hunger = Math.min(100, pet.hunger + food.hunger);
      pet.happy = Math.min(100, pet.happy + food.happy);
      pet.energy = Math.min(100, pet.energy + food.energy);
      pet.careStats.feeds++;
      sfx.pop();
      spawnFloat(food.emoji, 50, 52);
      spawnFloat('💖', 46, 32);
      hopPet('eating', 1100);
      await rewardXp(food.xp, food.say);
      renderDrawer();
    }

    // --- Tắm bọt xà phòng tương tác chạm vỡ bong bóng ---
    function startBathSession() {
      if (pet.sleeping) {
        speak(`${pet.name} đang ngủ, bé chạm vào bạn ấy để gọi dậy trước nha!`);
        return;
      }
      interactiveLayer.innerHTML = '';
      bathLeft = 7;
      sfx.sparkle();
      speak('Bé chạm vào các bong bóng xà phòng để tắm sạch cho thú cưng nha!');
      for (let i = 0; i < bathLeft; i++) {
        const b = el('button', {
          class: 'pet-soap-bubble',
          text: '🫧',
          style: `left:${22 + rand(0, 56)}%; top:${26 + rand(0, 44)}%; animation-delay:${(i * 0.15).toFixed(2)}s`,
        });
        b.addEventListener('pointerdown', async (e) => {
          e.preventDefault();
          if (b.classList.contains('popped')) return;
          b.classList.add('popped');
          sfx.pop();
          spawnFloat('✨', parseFloat(b.style.left), parseFloat(b.style.top));
          bathLeft--;
          pet.clean = Math.min(100, pet.clean + 6);
          refreshMetersAndBadges();
          if (bathLeft <= 0) {
            interactiveLayer.innerHTML = '';
            pet.clean = 100;
            pet.happy = Math.min(100, pet.happy + 12);
            pet.careStats.baths++;
            hopPet('bath', 1300);
            confetti(24);
            await rewardXp(22, `Sạch thơm bóng loáng rồi! ${pet.name} thích tắm lắm!`);
            renderDrawer();
          }
        });
        interactiveLayer.append(b);
      }
    }

    // --- Mini-game Tung Bóng tương tác ngay trong phòng thú ---
    function startBallGame() {
      if (pet.sleeping) {
        speak(`${pet.name} đang ngủ rồi, bé đánh thức dậy rồi cùng chơi bóng nha!`);
        return;
      }
      if (pet.energy < 15) {
        sfx.wrong();
        speak(`${pet.name} hơi buồn ngủ rồi, bé cho bạn ấy ngủ một giấc hoặc uống sữa nha!`);
        return;
      }
      interactiveLayer.innerHTML = '';
      ballHits = 0;
      const GOAL = 5;
      const ball = el('button', { class: 'pet-play-ball', text: '⚽', style: 'left:72%; top:28%' });
      interactiveLayer.append(ball);
      sfx.jump();
      speak('Bé chạm vào trái banh năm lần để chơi tung bóng cùng thú cưng nha!');

      ball.addEventListener('pointerdown', async (e) => {
        e.preventDefault();
        ballHits++;
        sfx.jump();
        hopPet('happy', 600);
        spawnFloat('⭐', parseFloat(ball.style.left), parseFloat(ball.style.top));
        ball.style.left = `${16 + rand(0, 68)}%`;
        ball.style.top = `${18 + rand(0, 48)}%`;
        pet.happy = Math.min(100, pet.happy + 5);
        pet.energy = Math.max(10, pet.energy - 3);
        refreshMetersAndBadges();
        renderDrawer();

        if (ballHits >= GOAL) {
          interactiveLayer.innerHTML = '';
          pet.happy = 100;
          pet.careStats.plays++;
          confetti(28);
          await rewardXp(25, `Hoan hô! ${pet.name} bắt banh siêu giỏi luôn!`);
          renderDrawer();
        }
      });
    }

    // --- Đổi tên thú cưng ---
    function openRenameModal() {
      const inp = el('input', { class: 'field', value: pet.name, maxlength: '14', style: 'width:100%; font-size:20px; text-align:center;' });
      const ov = el('div', { class: 'overlay' }, [
        el('div', { class: 'reward-card gate-card' }, [
          el('h3', { text: '✏️ Đặt tên cho thú cưng' }),
          inp,
          el('div', { class: 'reward-actions' }, [
            el('button', {
              class: 'big-btn green',
              text: '✔ Lưu tên',
              on: {
                click: async () => {
                  const nm = inp.value.trim();
                  if (nm) {
                    pet.name = nm;
                    await store.saveProfile(p);
                    refreshMetersAndBadges();
                  }
                  ov.remove();
                },
              },
            }),
            el('button', { class: 'small-btn', text: 'Hủy', on: { click: () => ov.remove() } }),
          ]),
        ]),
      ]);
      document.body.append(ov);
    }

    const tabs = [
      { id: 'feed',  label: '🍎 Cho ăn' },
      { id: 'bath',  label: '🛁 Tắm bọt' },
      { id: 'play',  label: '🎾 Tung bóng' },
      { id: 'sleep', label: '🌙 Ngủ ngoan' },
      { id: 'dress', label: '👗 Tủ đồ' },
    ];
    const tabBar = el('div', { class: 'pet-tabs' });
    const drawer = el('div', { class: 'pet-drawer' });

    function renderTabs() {
      tabBar.innerHTML = '';
      tabs.forEach((t) => {
        tabBar.append(el('button', {
          class: 'pet-tab-btn' + (petTab === t.id ? ' active' : ''),
          text: t.label,
          on: {
            click: () => {
              sfx.tap();
              petTab = t.id;
              interactiveLayer.innerHTML = '';
              bathLeft = 0; ballHits = 0;
              renderTabs();
              renderDrawer();
              if (t.id === 'bath') startBathSession();
              if (t.id === 'play') startBallGame();
            },
          },
        }));
      });
    }

    function renderDrawer() {
      drawer.innerHTML = '';
      if (petTab === 'feed') {
        drawer.append(el('p', { class: 'pet-tip', text: 'Chạm hoặc kéo món ăn vào bạn thú cưng nha!' }));
        const grid = el('div', { class: 'pet-food-grid' }, rewards.petFoods.map((f) => {
          const card = el('div', { class: 'pet-food-card' + (f.costStars > 0 ? ' special' : '') }, [
            el('span', { class: 'pf-emoji', text: f.emoji }),
            el('span', { class: 'pf-name', text: f.name }),
            el('span', { class: 'pf-cost', text: f.costStars > 0 ? `⭐ ${f.costStars}` : `🍎 ${f.costFood}` }),
          ]);
          draggable(card, {
            onTap: () => feedFood(f),
            onDrop: (cx, cy) => { if (inside(cx, cy, room)) feedFood(f); },
          });
          return card;
        }));
        drawer.append(grid);
        return;
      }

      if (petTab === 'bath') {
        drawer.append(
          el('p', { class: 'pet-tip', text: bathLeft > 0 ? `Còn ${bathLeft} bong bóng xà phòng! Bé chạm vỡ hết nha! 🫧` : 'Bạn thú cưng sạch thơm rồi! Bé có thể tắm thêm bất cứ lúc nào.' }),
          el('button', { class: 'big-btn blue', text: '🫧 Tạo bong bóng tắm!', on: { click: startBathSession } })
        );
        return;
      }

      if (petTab === 'play') {
        drawer.append(
          el('p', { class: 'pet-tip', text: ballHits > 0 && ballHits < 5 ? `Đã tung trúng ${ballHits}/5 lần! Cố lên nào! ⚽` : 'Chạm trái banh đang bay trong phòng để chơi cùng thú cưng!' }),
          el('button', { class: 'big-btn green', text: '⚽ Thả bóng chơi ngay!', on: { click: startBallGame } })
        );
        return;
      }

      if (petTab === 'sleep') {
        drawer.append(
          el('p', { class: 'pet-tip', text: pet.sleeping ? `${pet.name} đang ngủ say dưới bầu trời sao 🌙` : 'Cho thú cưng đi ngủ để hồi đầy 100% Năng lượng nha!' }),
          el('button', {
            class: 'big-btn ' + (pet.sleeping ? 'yellow' : 'blue'),
            text: pet.sleeping ? '☀️ Đánh thức bạn ấy dậy' : '🌙 Tắt đèn cho thú ngủ',
            on: {
              click: async () => {
                pet.sleeping = !pet.sleeping;
                room.classList.toggle('is-night', pet.sleeping);
                if (pet.sleeping) {
                  pet.energy = Math.min(100, pet.energy + 35);
                  pet.careStats.naps++;
                  sfx.note(0);
                  renderCharacter();
                  await rewardXp(15, `Chúc ${pet.name} ngủ ngon mơ đẹp nha!`);
                } else {
                  pet.energy = 100;
                  sfx.sparkle();
                  hopPet('happy');
                  await store.saveProfile(p);
                  refreshMetersAndBadges();
                  speak(`${pet.name} đã ngủ đủ giấc và tràn đầy năng lượng rồi!`);
                }
                renderDrawer();
              },
            },
          })
        );
        return;
      }

      // Tab 'dress': Đổi thú cưng + 8 phụ kiện + 4 khung cảnh phòng
      const speciesRow = el('div', { class: 'dress-row' }, rewards.pets.map((pt) =>
        el('button', {
          class: 'dress-chip' + (pt.id === pet.type ? ' active' : ''),
          text: `${pt.icon} ${pt.name}`,
          on: {
            click: async () => {
              sfx.sparkle();
              pet.type = pt.id;
              pet.name = pt.name;
              await store.saveProfile(p);
              renderCharacter();
              refreshMetersAndBadges();
              renderDrawer();
              speak(pt.voice);
            },
          },
        })
      ));

      const accRow = el('div', { class: 'dress-row' }, [
        el('button', {
          class: 'dress-chip' + (!pet.accessory ? ' active' : ''),
          text: '✖ Tháo',
          on: { click: async () => { sfx.tap(); pet.accessory = ''; await store.saveProfile(p); renderCharacter(); renderDrawer(); } },
        }),
        ...rewards.petAccessories.map((a) => {
          const owned = pet.unlockedAcc.includes(a.id);
          return el('button', {
            class: 'dress-chip' + (pet.accessory === a.id ? ' active' : '') + (!owned ? ' locked' : ''),
            text: owned ? `${a.emoji} ${a.name}` : `🔒 ${a.emoji} ${a.costStars}⭐`,
            on: {
              click: async () => {
                if (owned) {
                  sfx.sparkle();
                  pet.accessory = a.id;
                  await store.saveProfile(p);
                  hopPet('happy');
                  renderDrawer();
                  speak(`Đeo ${a.name} vào xinh quá đi!`);
                } else if (p.stars >= a.costStars) {
                  p.stars -= a.costStars;
                  pet.unlockedAcc.push(a.id);
                  pet.accessory = a.id;
                  await store.saveProfile(p);
                  sfx.gift();
                  confetti(28);
                  hopPet('happy');
                  refreshMetersAndBadges();
                  renderDrawer();
                  speak(`Hoan hô! Bé đã mở khóa ${a.name} cho ${pet.name}!`);
                } else {
                  sfx.wrong();
                  speak(`Cần ${a.costStars} ngôi sao để đổi ${a.name}. Bé chơi thêm để kiếm sao nha!`);
                }
              },
            },
          });
        }),
      ]);

      const roomRow = el('div', { class: 'dress-row' }, rewards.petRooms.map((rm) => {
        const owned = pet.unlockedRooms.includes(rm.id);
        return el('button', {
          class: 'dress-chip' + (pet.room === rm.id ? ' active' : '') + (!owned ? ' locked' : ''),
          text: owned ? `${rm.emoji} ${rm.name}` : `🔒 ${rm.emoji} ${rm.costStars}⭐`,
          on: {
            click: async () => {
              if (owned) {
                sfx.sparkle();
                pet.room = rm.id;
                await store.saveProfile(p);
                showPet('dress');
              } else if (p.stars >= rm.costStars) {
                p.stars -= rm.costStars;
                pet.unlockedRooms.push(rm.id);
                pet.room = rm.id;
                await store.saveProfile(p);
                sfx.gift();
                confetti(30);
                speak(`Đổi sang phòng ${rm.name} đẹp lung linh luôn!`);
                showPet('dress');
              } else {
                sfx.wrong();
                speak(`Cần ${rm.costStars} ngôi sao để mở khóa phòng ${rm.name} nha!`);
              }
            },
          },
        });
      }));

      drawer.append(
        el('div', { class: 'dress-group' }, [el('div', { class: 'dress-lbl', text: '🐾 Chọn bạn thú cưng:' }), speciesRow]),
        el('div', { class: 'dress-group' }, [el('div', { class: 'dress-lbl', text: '👑 Phụ kiện (đổi bằng ⭐ sao):' }), accRow]),
        el('div', { class: 'dress-group' }, [el('div', { class: 'dress-lbl', text: '🏡 Trang trí phòng:' }), roomRow])
      );
    }

    const panel = el('div', { class: 'pet-panel-pro' }, [statsGrid, tabBar, drawer]);

    mount(el('div', { class: 'screen gm-screen pet-screen' }, [
      topHeader(`Chào mừng bé đến nhà của ${pet.name}! Chạm vào bạn ấy để cưng nựng nha!`, [foodBadge, starBadge]),
      el('div', { class: 'pet-layout-pro' }, [room, panel]),
    ]));

    renderCharacter();
    refreshMetersAndBadges();
    renderTabs();
    renderDrawer();
    if (petTab === 'bath') startBathSession();
    if (petTab === 'play') startBallGame();
  }

  /* ==================== 2. ALBUM STICKER ==================== */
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

  /* ==================== 3. PHÒNG TRANH CỦA BÉ (IndexedDB) ==================== */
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

  return { showPet, showAlbum, showGallery };
}
