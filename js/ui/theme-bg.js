/* =========================================================
   EduGame – BỘ HÌNH NỀN PASTEL TỰ ĐỘNG THAY ĐỔI MƯỢT MÀ (ES Module)
   5 hình nền hoạt hình pastel 16:9 chuyển cảnh cross-fade êm dịu, 100% offline
   ========================================================= */

export const BACKGROUNDS = [
  { id: 'meadow',  name: 'Đồng cỏ nắng mai',    url: 'assets/images/background.jpg',                  fallback: 'linear-gradient(#bde7ff, #eaf8ff)' },
  { id: 'rainbow', name: 'Cầu vồng kẹo ngọt',   url: 'assets/images/backgrounds/bg-rainbow.svg',      fallback: 'linear-gradient(#ffdce9, #e8fbff)' },
  { id: 'ocean',   name: 'Đại dương xanh mát',  url: 'assets/images/backgrounds/bg-ocean.svg',        fallback: 'linear-gradient(#bdeaff, #fff0bf)' },
  { id: 'forest',  name: 'Khu rừng cổ tích',    url: 'assets/images/backgrounds/bg-forest.svg',       fallback: 'linear-gradient(#dce8ff, #e5fae8)' },
  { id: 'sunset',  name: 'Mây hồng sao sáng',   url: 'assets/images/backgrounds/bg-sunset.svg',       fallback: 'linear-gradient(#d8ccff, #fff4d2)' },
];

let curIdx = 0;
let activeLayer = 0;
let layers = [];
let timer = null;
let lastSwitchAt = 0;

function ensureStage() {
  if (layers.length === 2) return;
  let stage = document.getElementById('bg-stage');
  if (!stage) {
    stage = document.createElement('div');
    stage.id = 'bg-stage';
    stage.setAttribute('aria-hidden', 'true');
    const l0 = document.createElement('div');
    const l1 = document.createElement('div');
    l0.className = 'bg-layer active';
    l1.className = 'bg-layer';
    stage.append(l0, l1);
    document.body.prepend(stage);
    layers = [l0, l1];
  } else {
    layers = Array.from(stage.querySelectorAll('.bg-layer'));
  }
}

export function applyBackground(index) {
  ensureStage();
  if (layers.length < 2) return;
  curIdx = ((index % BACKGROUNDS.length) + BACKGROUNDS.length) % BACKGROUNDS.length;
  const bg = BACKGROUNDS[curIdx];
  const nextLayer = 1 - activeLayer;
  layers[nextLayer].style.backgroundImage = `url('${bg.url}'), ${bg.fallback}`;
  layers[nextLayer].classList.add('active');
  layers[activeLayer].classList.remove('active');
  activeLayer = nextLayer;
  lastSwitchAt = Date.now();
}

export function nextBackground() {
  applyBackground(curIdx + 1);
  return BACKGROUNDS[curIdx];
}

export function currentBackground() {
  return BACKGROUNDS[curIdx];
}

/** Tự động đổi hình nền êm dịu mỗi 45 giây */
export function startBackgroundAutoCycle(intervalMs = 45000) {
  ensureStage();
  const initial = BACKGROUNDS[0];
  if (layers[0]) layers[0].style.backgroundImage = `url('${initial.url}'), ${initial.fallback}`;
  lastSwitchAt = Date.now();
  if (timer) clearInterval(timer);
  timer = setInterval(() => {
    if (document.hidden) return;
    nextBackground();
  }, intervalMs);
}

/** Đổi hình nền nhẹ nhàng khi bé chuyển cảnh (nếu đã quá 20 giây từ lần đổi trước) */
export function maybeRotateBackground() {
  if (Date.now() - lastSwitchAt >= 20000) nextBackground();
}
