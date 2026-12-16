/* =========================================================
   EduGame – LƯU TRỮ CỤC BỘ: IndexedDB + LocalStorage (ES Module)
   Stores trong IndexedDB 'EduGameDB':
     - profiles    : hồ sơ các bé, sao, tiến độ, thú cưng, kho báu, danh hiệu
     - artworks    : tranh vẽ Canvas 2D bé đã lưu (Phòng Tranh của Bé)
     - playHistory : lịch sử lượt chơi cho Khu Phụ Huynh
   LocalStorage ('edugame.prefs.v1'):
     - activeProfileId & cài đặt âm thanh / thời gian chơi tức thì
   ========================================================= */

const DB_NAME = 'EduGameDB';
const DB_VER = 1;
const PREFS_KEY = 'edugame.prefs.v1';

export const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const DEFAULT_SETTINGS = {
  activeProfileId: '',
  rate: 0.95,
  voiceVol: 1.0,
  bgm: true,
  bgmVol: 0.22,
  sfx: true,
  breakMinutes: 15,
  dailyLimitMinutes: 35,
};

function makeProfile(name = 'Bé Bông', avatar = '🐣', age = 'age3') {
  return {
    id: 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
    name,
    avatar,
    age, // 'age3' | 'age4' | 'age5'
    stars: 0,
    stickers: [],
    album: { scene: 'meadow', placed: [] },
    games: {},
    letters: {},
    numbers: {},
    dailyPlay: { date: todayStr(), minutes: 0 },
    pet: { type: 'owl', name: 'Cú Bông', level: 1, xp: 0, food: 3, happy: 88, hunger: 82, clean: 86, accessory: '', unlockedAcc: [] },
    quests: { date: todayStr(), todayPlays: 0, todayWorlds: [], todayPetCare: 0, claimedDaily: [], claimedMilestones: [] },
    treasure: { opened: [], keys: 1 },
    titles: { active: 'mam-non', unlocked: ['mam-non'] },
    checkin: { lastDate: '', streak: 0 },
  };
}

function normalizeProfile(raw) {
  const base = makeProfile(raw?.name, raw?.avatar, raw?.age);
  const p = Object.assign(base, raw || {});
  if (!['age3', 'age4', 'age5'].includes(p.age)) p.age = 'age3';
  p.stickers = Array.isArray(p.stickers) ? p.stickers : [];
  p.album = Object.assign({ scene: 'meadow', placed: [] }, p.album);
  p.album.placed = Array.isArray(p.album.placed) ? p.album.placed : [];
  p.games = p.games || {};
  p.letters = p.letters || {};
  p.numbers = p.numbers || {};
  const today = todayStr();
  if (!p.dailyPlay || p.dailyPlay.date !== today) p.dailyPlay = { date: today, minutes: 0 };
  p.pet = Object.assign(base.pet, p.pet || {});
  p.pet.unlockedAcc = Array.isArray(p.pet.unlockedAcc) ? p.pet.unlockedAcc : [];
  p.quests = Object.assign(base.quests, p.quests || {});
  if (p.quests.date !== today) {
    p.quests = { ...p.quests, date: today, todayPlays: 0, todayWorlds: [], todayPetCare: 0, claimedDaily: [] };
  }
  p.quests.todayWorlds = Array.isArray(p.quests.todayWorlds) ? p.quests.todayWorlds : [];
  p.quests.claimedDaily = Array.isArray(p.quests.claimedDaily) ? p.quests.claimedDaily : [];
  p.quests.claimedMilestones = Array.isArray(p.quests.claimedMilestones) ? p.quests.claimedMilestones : [];
  p.treasure = Object.assign(base.treasure, p.treasure || {});
  p.treasure.opened = Array.isArray(p.treasure.opened) ? p.treasure.opened : [];
  p.titles = Object.assign(base.titles, p.titles || {});
  p.titles.unlocked = Array.isArray(p.titles.unlocked) && p.titles.unlocked.length ? p.titles.unlocked : ['mam-non'];
  p.checkin = Object.assign(base.checkin, p.checkin || {});
  return p;
}

function openIDB() {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') return resolve(null);
    try {
      const req = indexedDB.open(DB_NAME, DB_VER);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('profiles')) {
          db.createObjectStore('profiles', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('artworks')) {
          const art = db.createObjectStore('artworks', { keyPath: 'id' });
          art.createIndex('byProfile', 'profileId', { unique: false });
        }
        if (!db.objectStoreNames.contains('playHistory')) {
          const hist = db.createObjectStore('playHistory', { keyPath: 'id', autoIncrement: true });
          hist.createIndex('byProfile', 'profileId', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function txRun(db, storeName, mode, fn) {
  if (!db) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, mode);
      const store = tx.objectStore(storeName);
      const req = fn(store);
      if (req && typeof req === 'object' && 'onsuccess' in req) {
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } else {
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      }
    } catch {
      resolve(null);
    }
  });
}

export class EduStore {
  constructor() {
    this.db = null;
    this.settings = this._loadPrefs();
    this.profiles = [];
    this.catalog = null;
    this.rewards = null;
  }

  _loadPrefs() {
    try {
      const raw = JSON.parse(localStorage.getItem(PREFS_KEY));
      return Object.assign({}, DEFAULT_SETTINGS, raw || {});
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  saveSettings() {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(this.settings));
    } catch { /* bỏ qua */ }
  }

  async init(catalog, rewards) {
    this.catalog = catalog;
    this.rewards = rewards;
    this.db = await openIDB();

    let loaded = await txRun(this.db, 'profiles', 'readonly', (s) => s.getAll());
    if (Array.isArray(loaded) && loaded.length) {
      this.profiles = loaded.map(normalizeProfile);
    } else {
      // Dự phòng nếu môi trường không hỗ trợ IndexedDB hoặc lần chạy đầu tiên
      const fallback = this._loadFallbackProfiles();
      this.profiles = fallback.length ? fallback.map(normalizeProfile) : [makeProfile('Bé Bông', '🐣', 'age3')];
      await this.saveAllProfiles();
    }

    if (!this.profiles.some((p) => p.id === this.settings.activeProfileId)) {
      this.settings.activeProfileId = this.profiles[0].id;
      this.saveSettings();
    }
  }

  _loadFallbackProfiles() {
    try {
      const raw = JSON.parse(localStorage.getItem('edugame.profiles.fallback'));
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  }

  async saveProfile(p = this.profile()) {
    await txRun(this.db, 'profiles', 'readwrite', (s) => s.put(p));
    try {
      localStorage.setItem('edugame.profiles.fallback', JSON.stringify(this.profiles));
    } catch { /* bỏ qua */ }
  }

  async saveAllProfiles() {
    for (const p of this.profiles) {
      await txRun(this.db, 'profiles', 'readwrite', (s) => s.put(p));
    }
    try {
      localStorage.setItem('edugame.profiles.fallback', JSON.stringify(this.profiles));
    } catch { /* bỏ qua */ }
  }

  profile() {
    const p = this.profiles.find((x) => x.id === this.settings.activeProfileId) || this.profiles[0];
    const today = todayStr();
    if (p.dailyPlay.date !== today) p.dailyPlay = { date: today, minutes: 0 };
    if (p.quests.date !== today) {
      p.quests = { ...p.quests, date: today, todayPlays: 0, todayWorlds: [], todayPetCare: 0, claimedDaily: [] };
    }
    return p;
  }

  setProfile(id) {
    if (this.profiles.some((p) => p.id === id)) {
      this.settings.activeProfileId = id;
      this.saveSettings();
    }
  }

  async addProfile(name, avatar, age = 'age3') {
    const p = makeProfile(name, avatar, age);
    this.profiles.push(p);
    this.settings.activeProfileId = p.id;
    this.saveSettings();
    await this.saveProfile(p);
    return p;
  }

  async updateProfile(id, patch) {
    const p = this.profiles.find((x) => x.id === id);
    if (!p) return;
    Object.assign(p, patch);
    await this.saveProfile(p);
  }

  async deleteProfile(id) {
    if (this.profiles.length <= 1) return false;
    this.profiles = this.profiles.filter((x) => x.id !== id);
    await txRun(this.db, 'profiles', 'readwrite', (s) => s.delete(id));
    if (this.settings.activeProfileId === id) {
      this.settings.activeProfileId = this.profiles[0].id;
      this.saveSettings();
    }
    return true;
  }

  async resetProfile() {
    const p = this.profile();
    const fresh = makeProfile(p.name, p.avatar, p.age);
    fresh.id = p.id;
    const idx = this.profiles.findIndex((x) => x.id === p.id);
    if (idx >= 0) this.profiles[idx] = fresh;
    await this.saveProfile(fresh);
  }

  /* ---------------- Tiến độ trò chơi, chữ cái, số, thú cưng ---------------- */
  countWorldPlays(p, worldId) {
    if (!this.catalog) return 0;
    return this.catalog.games.filter((g) => g.world === worldId && p.games[g.id]?.plays > 0).length;
  }

  totalPlaysCount(p = this.profile()) {
    return Object.values(p.games).reduce((s, g) => s + (g.plays || 0), 0);
  }

  addPetXp(xp) {
    const p = this.profile();
    p.pet.xp += xp;
    let leveled = false;
    while (p.pet.xp >= 50 && p.pet.level < 10) {
      p.pet.xp -= 50;
      p.pet.level++;
      leveled = true;
    }
    return leveled;
  }

  checkTitles() {
    const p = this.profile();
    const unlocked = [];
    (this.rewards?.titles || []).forEach((t) => {
      if (p.titles.unlocked.includes(t.id)) return;
      let ok = false;
      if (t.rule === 'always') ok = true;
      else if (t.rule === 'stars') ok = p.stars >= t.val;
      else if (t.rule === 'petLv') ok = p.pet.level >= t.val;
      else if (t.rule === 'world') ok = t.worlds.reduce((s, w) => s + this.countWorldPlays(p, w), 0) >= t.val;
      else if (t.rule === 'legend') ok = p.stars >= 60 || p.treasure.opened.length >= 5;
      if (ok) {
        p.titles.unlocked.push(t.id);
        unlocked.push(t);
      }
    });
    return unlocked;
  }

  activeTitleObj() {
    const p = this.profile();
    const list = this.rewards?.titles || [];
    return list.find((t) => t.id === p.titles.active) || list[0] || { icon: '🌱', name: 'Bé Ngoan Chăm Chỉ' };
  }

  petStageEmoji() {
    const p = this.profile();
    const def = (this.rewards?.pets || []).find((x) => x.id === p.pet.type) || (this.rewards?.pets || [])[0];
    if (!def) return '🦉';
    const idx = p.pet.level >= 5 ? 3 : p.pet.level >= 3 ? 2 : p.pet.level >= 2 ? 1 : 0;
    return def.stages[idx];
  }

  async finishGame(gameMeta, stars = 3) {
    const p = this.profile();
    const g = p.games[gameMeta.id] || { plays: 0, stars: 0 };
    g.plays++;
    g.stars = Math.max(g.stars, stars);
    p.games[gameMeta.id] = g;
    p.stars += stars;
    p.quests.todayPlays++;
    if (gameMeta.world && !p.quests.todayWorlds.includes(gameMeta.world)) {
      p.quests.todayWorlds.push(gameMeta.world);
    }
    p.pet.food += 1;
    this.addPetXp(15);
    this.checkTitles();
    await this.saveProfile(p);
    await txRun(this.db, 'playHistory', 'readwrite', (s) =>
      s.add({
        profileId: p.id,
        gameId: gameMeta.id,
        title: gameMeta.title,
        world: gameMeta.world,
        stars,
        playedAt: Date.now(),
      })
    );
  }

  seeLetter(ch) {
    const p = this.profile();
    const rec = p.letters[ch] || { seen: 0, right: 0, wrong: 0 };
    rec.seen++;
    p.letters[ch] = rec;
    this.saveProfile(p);
  }

  recordLetter(ch, ok) {
    if (!ch) return;
    const p = this.profile();
    const rec = p.letters[ch] || { seen: 0, right: 0, wrong: 0 };
    if (ok) rec.right++; else rec.wrong++;
    p.letters[ch] = rec;
    this.saveProfile(p);
  }

  recordNumber(n, ok) {
    if (n == null) return;
    const k = String(n);
    const p = this.profile();
    const rec = p.numbers[k] || { right: 0, wrong: 0 };
    if (ok) rec.right++; else rec.wrong++;
    p.numbers[k] = rec;
    this.saveProfile(p);
  }

  addPlayMinutes(mins) {
    const p = this.profile();
    p.dailyPlay.minutes = Math.round((p.dailyPlay.minutes + mins) * 100) / 100;
    this.saveProfile(p);
  }

  /* ---------------- Quà, Sticker, Kho báu, Nhiệm vụ ---------------- */
  availableGifts() {
    const p = this.profile();
    const total = (this.rewards?.stickers || []).length;
    const locked = Math.max(0, total - p.stickers.length);
    return Math.max(0, Math.min(Math.floor(p.stars / 3) - p.stickers.length, locked));
  }

  starsToNextGift() {
    const p = this.profile();
    const total = (this.rewards?.stickers || []).length;
    if (p.stickers.length >= total) return 0;
    return Math.max(0, (p.stickers.length + 1) * 3 - p.stars);
  }

  unlockRandomSticker() {
    if (this.availableGifts() <= 0) return null;
    const p = this.profile();
    const locked = (this.rewards?.stickers || []).filter((s) => !p.stickers.includes(s.id));
    if (!locked.length) return null;
    const chosen = locked[Math.floor(Math.random() * locked.length)];
    p.stickers.push(chosen.id);
    this.saveProfile(p);
    return chosen;
  }

  placeSticker(stickerId, x, y) {
    const p = this.profile();
    const item = {
      uid: 's_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      stickerId,
      x: x ?? 20 + Math.random() * 60,
      y: y ?? 24 + Math.random() * 52,
      rot: Math.floor(Math.random() * 20) - 10,
    };
    p.album.placed.push(item);
    this.saveProfile(p);
    return item;
  }

  moveSticker(uid, x, y) {
    const p = this.profile();
    const it = p.album.placed.find((s) => s.uid === uid);
    if (it) {
      it.x = Math.max(6, Math.min(94, x));
      it.y = Math.max(8, Math.min(92, y));
      this.saveProfile(p);
    }
  }

  removePlaced(uid) {
    const p = this.profile();
    p.album.placed = p.album.placed.filter((s) => s.uid !== uid);
    this.saveProfile(p);
  }

  setScene(sceneId) {
    const p = this.profile();
    p.album.scene = sceneId;
    this.saveProfile(p);
  }

  canDailyCheckin() {
    return this.profile().checkin.lastDate !== todayStr();
  }

  openableChestsCount() {
    const p = this.profile();
    return (this.rewards?.treasureStops || []).filter((st) => !p.treasure.opened.includes(st.id) && p.stars >= st.needStars).length;
  }

  dailyQuests(p = this.profile()) {
    return [
      { id: 'd_play1', icon: '🎮', title: 'Chơi 1 trò bất kỳ hôm nay', cur: p.quests.todayPlays, goal: 1, reward: { stars: 3, food: 2 }, label: '+3 ⭐ · +2 🍎' },
      { id: 'd_play3', icon: '🌟', title: 'Hoàn thành 3 trò chơi hôm nay', cur: p.quests.todayPlays, goal: 3, reward: { stars: 5, food: 3, keys: 1 }, label: '+5 ⭐ · +3 🍎 · +1 🔑' },
      { id: 'd_w2',    icon: '🏝️', title: 'Khám phá 2 vương quốc khác nhau', cur: p.quests.todayWorlds.length, goal: 2, reward: { stars: 4, food: 2 }, label: '+4 ⭐ · +2 🍎' },
      { id: 'd_pet1',  icon: '🐾', title: 'Chăm sóc thú cưng 1 lần', cur: p.quests.todayPetCare, goal: 1, reward: { stars: 2, food: 2 }, label: '+2 ⭐ · +2 🍎' },
    ];
  }

  milestoneQuests(p = this.profile()) {
    const plays = this.totalPlaysCount(p);
    return [
      { id: 'm_p5',   icon: '🎯', title: 'Chơi tổng cộng 5 lượt', cur: plays, goal: 5, reward: { stars: 5, food: 3, keys: 1 }, label: '+5 ⭐ · +3 🍎 · +1 🔑' },
      { id: 'm_p15',  icon: '🚀', title: 'Chơi tổng cộng 15 lượt', cur: plays, goal: 15, reward: { stars: 10, food: 5, keys: 1 }, label: '+10 ⭐ · +5 🍎 · +1 🔑' },
      { id: 'm_s25',  icon: '⭐', title: 'Tích lũy 25 ngôi sao', cur: p.stars, goal: 25, reward: { stars: 6, food: 4 }, label: '+6 ⭐ · +4 🍎' },
      { id: 'm_st6',  icon: '📘', title: 'Sưu tầm 6 sticker Album', cur: p.stickers.length, goal: 6, reward: { stars: 6, food: 4 }, label: '+6 ⭐ · +4 🍎' },
      { id: 'm_pet3', icon: '🦉', title: 'Nuôi thú cưng lên Cấp 3', cur: p.pet.level, goal: 3, reward: { stars: 8, food: 5, keys: 1 }, label: '+8 ⭐ · +5 🍎 · +1 🔑' },
    ];
  }

  claimableQuestsCount() {
    const p = this.profile();
    let n = 0;
    this.dailyQuests(p).forEach((q) => { if (q.cur >= q.goal && !p.quests.claimedDaily.includes(q.id)) n++; });
    this.milestoneQuests(p).forEach((q) => { if (q.cur >= q.goal && !p.quests.claimedMilestones.includes(q.id)) n++; });
    return n;
  }

  /* ---------------- Phòng Tranh & Lịch sử chơi (IndexedDB) ---------------- */
  async saveArtwork(dataUrl, title = 'Tranh của bé') {
    const art = {
      id: 'art_' + Date.now().toString(36),
      profileId: this.profile().id,
      title,
      dataUrl,
      createdAt: Date.now(),
    };
    await txRun(this.db, 'artworks', 'readwrite', (s) => s.put(art));
    return art;
  }

  async getArtworks(profileId = this.profile().id) {
    const list = await txRun(this.db, 'artworks', 'readonly', (s) => s.index('byProfile').getAll(profileId));
    return Array.isArray(list) ? list.sort((a, b) => b.createdAt - a.createdAt) : [];
  }

  async deleteArtwork(artId) {
    await txRun(this.db, 'artworks', 'readwrite', (s) => s.delete(artId));
  }

  async getHistory(profileId = this.profile().id, limit = 15) {
    const list = await txRun(this.db, 'playHistory', 'readonly', (s) => s.index('byProfile').getAll(profileId));
    return Array.isArray(list) ? list.sort((a, b) => b.playedAt - a.playedAt).slice(0, limit) : [];
  }

  async exportBackupJson() {
    return JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), settings: this.settings, profiles: this.profiles }, null, 2);
  }
}

export const store = new EduStore();
