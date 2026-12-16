/* =========================================================
   EduGame – LƯU TRỮ CỤC BỘ: IndexedDB + LocalStorage (ES Module)
   Stores trong IndexedDB 'EduGameDB':
     - profiles    : hồ sơ các bé, sao, tiến độ học, thú cưng nâng cao, album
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

function makeDefaultPet() {
  return {
    type: 'owl',
    name: 'Cú Bông',
    level: 1,
    xp: 0,
    food: 6,
    happy: 88,
    hunger: 82,
    clean: 86,
    energy: 90,
    accessory: 'bow',
    unlockedAcc: ['bow'],
    room: 'meadow',
    unlockedRooms: ['meadow'],
    sleeping: false,
    lastCareAt: Date.now(),
    careStats: { feeds: 0, baths: 0, plays: 0, naps: 0 },
  };
}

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
    pet: makeDefaultPet(),
  };
}

function normalizeProfile(raw) {
  const base = makeProfile(raw?.name, raw?.avatar, raw?.age);
  const p = {
    id: raw?.id || base.id,
    name: raw?.name || base.name,
    avatar: raw?.avatar || base.avatar,
    age: ['age3', 'age4', 'age5'].includes(raw?.age) ? raw.age : 'age3',
    stars: Number(raw?.stars) || 0,
    stickers: Array.isArray(raw?.stickers) ? raw.stickers : [],
    album: Object.assign({ scene: 'meadow', placed: [] }, raw?.album || {}),
    games: raw?.games || {},
    letters: raw?.letters || {},
    numbers: raw?.numbers || {},
    dailyPlay: raw?.dailyPlay && raw.dailyPlay.date === todayStr() ? raw.dailyPlay : { date: todayStr(), minutes: 0 },
    pet: Object.assign(makeDefaultPet(), raw?.pet || {}),
  };
  p.album.placed = Array.isArray(p.album.placed) ? p.album.placed : [];
  p.pet.unlockedAcc = Array.isArray(p.pet.unlockedAcc) ? Array.from(new Set(['bow', ...p.pet.unlockedAcc])) : ['bow'];
  p.pet.unlockedRooms = Array.isArray(p.pet.unlockedRooms) ? Array.from(new Set(['meadow', ...p.pet.unlockedRooms])) : ['meadow'];
  p.pet.careStats = Object.assign({ feeds: 0, baths: 0, plays: 0, naps: 0 }, p.pet.careStats || {});
  p.pet.energy = typeof p.pet.energy === 'number' ? p.pet.energy : 90;
  p.pet.room = p.pet.room || 'meadow';
  p.pet.lastCareAt = p.pet.lastCareAt || Date.now();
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

  /* ---------------- Thú cưng ảo nâng cao ---------------- */
  petDef(type = this.profile().pet.type) {
    const list = this.rewards?.pets || [];
    return list.find((x) => x.id === type) || list[0] || { id: 'owl', name: 'Cú Bông', icon: '🦉', color: '#ffba49', body: '#f5c28b', belly: '#fff3db', accent: '#7ab8f5' };
  }

  petStage(level = this.profile().pet.level) {
    const stages = this.rewards?.petStages || [{ minLv: 1, title: 'Bé Xíu', scale: 0.9 }];
    let cur = stages[0];
    for (const s of stages) if (level >= s.minLv) cur = s;
    return cur;
  }

  petNeedXp(level = this.profile().pet.level) {
    return 40 + (level - 1) * 15;
  }

  addPetXp(xp) {
    const p = this.profile();
    p.pet.xp += xp;
    let leveled = false;
    while (p.pet.xp >= this.petNeedXp(p.pet.level) && p.pet.level < 12) {
      p.pet.xp -= this.petNeedXp(p.pet.level);
      p.pet.level++;
      leveled = true;
    }
    return leveled;
  }

  /** Giảm nhẹ chỉ số theo thời gian thực để thú cưng luôn sống động */
  refreshPetStats() {
    const p = this.profile();
    const now = Date.now();
    const mins = Math.floor((now - (p.pet.lastCareAt || now)) / 60000);
    if (mins < 5) return false;
    const steps = Math.min(20, Math.floor(mins / 5));
    if (p.pet.sleeping) {
      p.pet.energy = Math.min(100, p.pet.energy + steps * 6);
      p.pet.hunger = Math.max(25, p.pet.hunger - steps * 2);
      if (p.pet.energy >= 100) p.pet.sleeping = false;
    } else {
      p.pet.hunger = Math.max(20, p.pet.hunger - steps * 2);
      p.pet.happy = Math.max(25, p.pet.happy - steps * 1);
      p.pet.clean = Math.max(25, p.pet.clean - steps * 1);
      p.pet.energy = Math.max(20, p.pet.energy - steps * 1);
    }
    p.pet.lastCareAt = now;
    this.saveProfile(p);
    return true;
  }

  petNeedsAttention() {
    const pet = this.profile().pet;
    return pet.hunger < 55 || pet.clean < 55 || pet.energy < 50 || pet.happy < 55;
  }

  /* ---------------- Tiến độ trò chơi, chữ cái, số ---------------- */
  async finishGame(gameMeta, stars = 3) {
    const p = this.profile();
    const g = p.games[gameMeta.id] || { plays: 0, stars: 0 };
    g.plays++;
    g.stars = Math.max(g.stars, stars);
    p.games[gameMeta.id] = g;
    p.stars += stars;
    // Thưởng trực tiếp cho thú cưng mỗi khi bé học xong 1 trò
    p.pet.food += 2;
    p.pet.happy = Math.min(100, p.pet.happy + 5);
    this.addPetXp(20);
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

  /* ---------------- Album Sticker ---------------- */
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
    return JSON.stringify({ version: 2, exportedAt: new Date().toISOString(), settings: this.settings, profiles: this.profiles }, null, 2);
  }
}

export const store = new EduStore();
