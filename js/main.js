/* =========================================================
   EduGame – ĐIỂM KHỞI CHẠY ES MODULE CHÍNH
   Nạp 4 tệp JSON dữ liệu cục bộ, khởi tạo IndexedDB + LocalStorage,
   đăng ký Service Worker hoạt động 100% Offline trên iPad.
   ========================================================= */
import { store } from './storage/db.js';
import { setAudioManifest } from './audio/sound.js';
import { startBreakMonitor } from './ui/dom.js';
import { startBackgroundAutoCycle } from './ui/theme-bg.js';
import { buildGameRegistry } from './games/index.js';
import { createRunner } from './ui/runner.js';
import { createGamification } from './ui/gamification.js';
import { createScreens } from './ui/screens.js';

async function loadJson(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Không tải được ${path} (${res.status})`);
  return res.json();
}

async function bootstrap() {
  try {
    const [catalog, content, rewards, audioManifest] = await Promise.all([
      loadJson('./data/catalog.json'),
      loadJson('./data/content.json'),
      loadJson('./data/rewards.json'),
      loadJson('./data/audio-manifest.json'),
    ]);

    setAudioManifest(audioManifest);
    await store.init(catalog, rewards);

    const registry = buildGameRegistry(content);
    const nav = {};
    const runner = createRunner({ catalog, registry, nav });
    const gamification = createGamification({ rewards, nav });
    const screens = createScreens({ catalog, content, rewards, nav });

    Object.assign(nav, screens, gamification, runner);

    startBackgroundAutoCycle(45000);
    startBreakMonitor();
    nav.showWelcome();

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js').catch(() => { /* bỏ qua nếu môi trường chặn SW */ });
    }
  } catch (err) {
    console.error('Lỗi khởi động EduGame:', err);
    const app = document.getElementById('app');
    if (app) {
      app.innerHTML = `<div class="screen welcome"><div class="welcome-card"><h2>⚠️ Không tải được dữ liệu EduGame</h2><p>Ứng dụng dùng JavaScript ES Modules nên cần mở qua máy chủ web tĩnh (HTTP/HTTPS hoặc GitHub Pages), không mở trực tiếp bằng file://.</p><p style="font-size:14px;opacity:0.75">${String(err.message || err)}</p></div></div>`;
    }
  }
}

bootstrap();
