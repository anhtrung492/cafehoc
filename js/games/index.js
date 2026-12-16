/* =========================================================
   EduGame – ĐĂNG KÝ ĐỦ 43 TRÒ CHƠI CHO 10 CHỦ ĐỀ BÉ 3–5 TUỔI (ES Module)
   1. Màu sắc (4)       2. Hình dạng (4)     3. Đếm số (5)
   4. Chữ cái (4)       5. Động vật (4)      6. Tư duy logic (5)
   7. Trí nhớ (3)       8. Quan sát (4)      9. Vận động tinh (4)
   10. Âm nhạc & Thế giới xung quanh (6)
   ========================================================= */
import { COLORS, rand, pick, shuffle, sample } from '../ui/dom.js';
import { quiz, flashcard, match, sortOrder, memory, spotDiff, puzzle, hiddenObj, classify, simonSays } from './engine-core.js';
import { bubblePopCanvas, butterflyCanvas, traceLetterCanvas, freeDrawCanvas, coloringSVG, connectDotsCanvas, tangramBuilder } from './engine-canvas.js';
import { xylophoneGame, animalBandGame } from './engine-music.js';
import { countingPond, feedBunny, numberTrain, letterCards, balloonLetters, animalsToBarn } from './engine-count.js';

const wrapShapeSvg = (inner, fill = '#ff7aa2', stroke = '#4a3b2f') =>
  `<svg viewBox="0 0 100 100" width="84" height="84"><g fill="${fill}" stroke="${stroke}" stroke-width="4">${inner}</g></svg>`;

const colorDropSvg = (hex, size = 64) =>
  `<svg viewBox="0 0 80 80" width="${size}" height="${size}"><circle cx="40" cy="40" r="32" fill="${hex}" stroke="#fff" stroke-width="5"/><ellipse cx="29" cy="27" rx="9" ry="5" fill="rgba(255,255,255,0.65)" transform="rotate(-30 29 27)"/></svg>`;

/* Tranh tô màu SVG cho trò ms-to-mau */
const COLORING_PICS = [
  {
    name: 'Bông hoa nắng',
    svg: `<svg viewBox="0 0 320 260" class="color-svg">
      <rect x="0" y="0" width="320" height="260" rx="22" fill="#f3fbff"/>
      <rect data-paint x="0" y="195" width="320" height="65" fill="#d9f99d" stroke="#4a3b2f" stroke-width="3"/>
      <rect data-paint x="152" y="135" width="16" height="75" rx="6" fill="#ffffff" stroke="#4a3b2f" stroke-width="3"/>
      <ellipse data-paint cx="132" cy="175" rx="24" ry="12" transform="rotate(-24 132 175)" fill="#ffffff" stroke="#4a3b2f" stroke-width="3"/>
      <ellipse data-paint cx="188" cy="175" rx="24" ry="12" transform="rotate(24 188 175)" fill="#ffffff" stroke="#4a3b2f" stroke-width="3"/>
      <circle data-paint cx="160" cy="62" r="28" fill="#ffffff" stroke="#4a3b2f" stroke-width="3"/>
      <circle data-paint cx="204" cy="95" r="28" fill="#ffffff" stroke="#4a3b2f" stroke-width="3"/>
      <circle data-paint cx="188" cy="140" r="28" fill="#ffffff" stroke="#4a3b2f" stroke-width="3"/>
      <circle data-paint cx="132" cy="140" r="28" fill="#ffffff" stroke="#4a3b2f" stroke-width="3"/>
      <circle data-paint cx="116" cy="95" r="28" fill="#ffffff" stroke="#4a3b2f" stroke-width="3"/>
      <circle data-paint cx="160" cy="105" r="30" fill="#ffffff" stroke="#4a3b2f" stroke-width="3"/>
      <circle cx="150" cy="100" r="4" fill="#4a3b2f"/><circle cx="170" cy="100" r="4" fill="#4a3b2f"/>
      <path d="M150 112 Q160 122 170 112" fill="none" stroke="#4a3b2f" stroke-width="3" stroke-linecap="round"/>
      <circle data-paint cx="55" cy="48" r="24" fill="#ffffff" stroke="#4a3b2f" stroke-width="3"/>
    </svg>`,
  },
  {
    name: 'Ngôi nhà dễ thương',
    svg: `<svg viewBox="0 0 320 260" class="color-svg">
      <rect x="0" y="0" width="320" height="260" rx="22" fill="#eef8ff"/>
      <rect data-paint x="0" y="205" width="320" height="55" fill="#dcfce7" stroke="#4a3b2f" stroke-width="3"/>
      <rect data-paint x="84" y="112" width="152" height="100" rx="8" fill="#ffffff" stroke="#4a3b2f" stroke-width="3"/>
      <polygon data-paint points="160,34 62,116 258,116" fill="#ffffff" stroke="#4a3b2f" stroke-width="3" stroke-linejoin="round"/>
      <rect data-paint x="138" y="152" width="44" height="60" rx="6" fill="#ffffff" stroke="#4a3b2f" stroke-width="3"/>
      <rect data-paint x="98" y="132" width="28" height="28" rx="5" fill="#ffffff" stroke="#4a3b2f" stroke-width="3"/>
      <rect data-paint x="194" y="132" width="28" height="28" rx="5" fill="#ffffff" stroke="#4a3b2f" stroke-width="3"/>
      <circle data-paint cx="268" cy="52" r="24" fill="#ffffff" stroke="#4a3b2f" stroke-width="3"/>
    </svg>`,
  },
  {
    name: 'Bạn bướm cầu vồng',
    svg: `<svg viewBox="0 0 320 260" class="color-svg">
      <rect x="0" y="0" width="320" height="260" rx="22" fill="#fff9ed"/>
      <ellipse data-paint cx="104" cy="96" rx="54" ry="42" fill="#ffffff" stroke="#4a3b2f" stroke-width="3"/>
      <ellipse data-paint cx="216" cy="96" rx="54" ry="42" fill="#ffffff" stroke="#4a3b2f" stroke-width="3"/>
      <ellipse data-paint cx="116" cy="166" rx="40" ry="34" fill="#ffffff" stroke="#4a3b2f" stroke-width="3"/>
      <ellipse data-paint cx="204" cy="166" rx="40" ry="34" fill="#ffffff" stroke="#4a3b2f" stroke-width="3"/>
      <circle data-paint cx="100" cy="94" r="16" fill="#ffffff" stroke="#4a3b2f" stroke-width="3"/>
      <circle data-paint cx="220" cy="94" r="16" fill="#ffffff" stroke="#4a3b2f" stroke-width="3"/>
      <rect data-paint x="148" y="66" width="24" height="122" rx="12" fill="#ffffff" stroke="#4a3b2f" stroke-width="3"/>
      <circle data-paint cx="160" cy="56" r="18" fill="#ffffff" stroke="#4a3b2f" stroke-width="3"/>
      <path d="M152 40 Q140 16 128 24" fill="none" stroke="#4a3b2f" stroke-width="3" stroke-linecap="round"/>
      <path d="M168 40 Q180 16 192 24" fill="none" stroke="#4a3b2f" stroke-width="3" stroke-linecap="round"/>
    </svg>`,
  },
];

/* Tranh Puzzle SVG cho trò qs-puzzle */
const PUZZLE_SCENES = [
  {
    name: 'Ngôi nhà cầu vồng',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">
      <rect width="300" height="300" fill="#bfe8ff"/>
      <path d="M25 220 A125 125 0 0 1 275 220" fill="none" stroke="#ff7aa2" stroke-width="18"/>
      <path d="M43 220 A107 107 0 0 1 257 220" fill="none" stroke="#ffca3a" stroke-width="18"/>
      <path d="M61 220 A89 89 0 0 1 239 220" fill="none" stroke="#52c468" stroke-width="18"/>
      <rect y="210" width="300" height="90" fill="#86efac"/>
      <rect x="85" y="135" width="130" height="95" rx="10" fill="#fff3c4" stroke="#5a4636" stroke-width="5"/>
      <polygon points="150,70 68,140 232,140" fill="#ff7aa2" stroke="#5a4636" stroke-width="5" stroke-linejoin="round"/>
      <rect x="130" y="172" width="40" height="58" rx="8" fill="#ff924c" stroke="#5a4636" stroke-width="4"/>
      <circle cx="52" cy="52" r="28" fill="#ffca3a"/>
    </svg>`,
  },
  {
    name: 'Cá voi đại dương',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">
      <rect width="300" height="165" fill="#d8f3ff"/>
      <rect y="155" width="300" height="145" fill="#60b7ff"/>
      <circle cx="242" cy="54" r="30" fill="#ffca3a"/>
      <ellipse cx="148" cy="185" rx="82" ry="52" fill="#3b82f6" stroke="#1e3a8a" stroke-width="5"/>
      <path d="M222 185 Q265 142 276 168 Q260 185 276 205 Q250 220 222 185 Z" fill="#3b82f6" stroke="#1e3a8a" stroke-width="4"/>
      <ellipse cx="132" cy="204" rx="54" ry="22" fill="#dbeafe"/>
      <circle cx="104" cy="172" r="8" fill="#1e293b"/>
      <path d="M148 134 Q138 92 115 98 M148 134 Q158 92 182 98" fill="none" stroke="#93c5fd" stroke-width="8" stroke-linecap="round"/>
    </svg>`,
  },
  {
    name: 'Tên lửa vũ trụ',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">
      <rect width="300" height="300" fill="#312e81"/>
      <circle cx="55" cy="60" r="10" fill="#fde047"/><circle cx="245" cy="70" r="12" fill="#fde047"/>
      <circle cx="238" cy="225" r="24" fill="#f9a8d4"/><circle cx="62" cy="235" r="16" fill="#67e8f9"/>
      <polygon points="150,35 196,115 196,205 104,205 104,115" fill="#f8fafc" stroke="#1e1b4b" stroke-width="5" stroke-linejoin="round"/>
      <polygon points="150,35 196,115 104,115" fill="#ff595e" stroke="#1e1b4b" stroke-width="5" stroke-linejoin="round"/>
      <polygon points="104,165 68,215 104,205" fill="#ff924c" stroke="#1e1b4b" stroke-width="4"/>
      <polygon points="196,165 232,215 196,205" fill="#ff924c" stroke="#1e1b4b" stroke-width="4"/>
      <circle cx="150" cy="150" r="26" fill="#38bdf8" stroke="#1e1b4b" stroke-width="5"/>
      <polygon points="124,205 176,205 150,268" fill="#ffca3a"/>
    </svg>`,
  },
];

/* Hình nối nét chấm cho trò vd-noi-cham */
const DOT_SHAPES = [
  { name: 'ngôi nhà xinh', fill: '#ffe5ec', pts: [[210, 56], [326, 152], [300, 290], [120, 290], [94, 152]] },
  { name: 'ngôi sao vàng', fill: '#fff3b0', pts: [[210, 44], [254, 134], [352, 150], [280, 222], [296, 306], [210, 262], [124, 306], [140, 222], [68, 150], [166, 134]] },
  { name: 'chiếc thuyền buồm', fill: '#dbeafe', pts: [[210, 58], [320, 198], [350, 210], [310, 286], [110, 286], [70, 210]] },
];

export function buildGameRegistry(content) {
  const { colors, shapes, animals, letters, numWords } = content;

  return {
    /* ==================== 1. MÀU SẮC (4 trò) ==================== */
    'ms-cau-vong': flashcard({
      intro: 'Bé chạm vào từng màu cầu vồng để nghe tên màu nha!',
      goal: 6,
      items: colors.map((c) => ({
        emoji: c.emoji,
        title: c.name,
        sub: c.example,
        color: c.hex,
        say: `${c.name}. ${c.example.replace(/^[^\p{L}]+/u, '')}`,
      })),
    }),

    'ms-chon-mau': quiz({
      intro: 'Bé chạm vào đúng màu nha!',
      makeQuestions(ctx) {
        const optCount = ctx.age === 'age3' ? 3 : 4;
        return sample(colors, 5).map((target) => {
          const choices = shuffle([target, ...sample(colors.filter((c) => c.id !== target.id), optCount - 1)]);
          return {
            qText: `Bé chạm vào ${target.name.toLowerCase()} nha!`,
            say: `Bé chạm vào ${target.name} nha!`,
            options: choices.map((c) => ({
              svg: colorDropSvg(c.hex, 72),
              label: c.name,
              color: c.hex,
              correct: c.id === target.id,
              explain: `Đúng rồi, đây là ${target.name}!`,
            })),
          };
        });
      },
    }),

    'ms-to-mau': coloringSVG(COLORING_PICS),

    'ms-pha-mau': quiz({
      intro: 'Bé đoán xem khi pha hai màu lại với nhau sẽ ra màu gì nha!',
      questions: [
        {
          visualHtml: `<div class="mix-eq">${colorDropSvg('#ff595e', 56)}<span>+</span>${colorDropSvg('#ffca3a', 56)}<span>=</span><span class="mix-q">?</span></div>`,
          qText: 'Màu đỏ pha màu vàng ra màu gì ta?',
          say: 'Màu đỏ pha màu vàng ra màu gì ta?',
          options: [
            { svg: colorDropSvg('#ff924c', 58), label: 'Màu cam', color: '#ff924c', correct: true, explain: 'Đỏ pha vàng ra màu cam rực rỡ!' },
            { svg: colorDropSvg('#3b9eff', 58), label: 'Màu xanh dương', color: '#3b9eff' },
            { svg: colorDropSvg('#9b72ff', 58), label: 'Màu tím', color: '#9b72ff' },
          ],
        },
        {
          visualHtml: `<div class="mix-eq">${colorDropSvg('#ffca3a', 56)}<span>+</span>${colorDropSvg('#3b9eff', 56)}<span>=</span><span class="mix-q">?</span></div>`,
          qText: 'Màu vàng pha xanh dương ra màu gì?',
          say: 'Màu vàng pha xanh dương ra màu gì ta?',
          options: [
            { svg: colorDropSvg('#52c468', 58), label: 'Màu xanh lá', color: '#52c468', correct: true, explain: 'Vàng pha xanh dương ra màu xanh lá cây!' },
            { svg: colorDropSvg('#ff7aa2', 58), label: 'Màu hồng', color: '#ff7aa2' },
            { svg: colorDropSvg('#ff595e', 58), label: 'Màu đỏ', color: '#ff595e' },
          ],
        },
        {
          visualHtml: `<div class="mix-eq">${colorDropSvg('#ff595e', 56)}<span>+</span>${colorDropSvg('#3b9eff', 56)}<span>=</span><span class="mix-q">?</span></div>`,
          qText: 'Màu đỏ pha xanh dương ra màu gì?',
          say: 'Màu đỏ pha xanh dương ra màu gì ta?',
          options: [
            { svg: colorDropSvg('#9b72ff', 58), label: 'Màu tím', color: '#9b72ff', correct: true, explain: 'Đỏ pha xanh dương ra màu tím mộng mơ!' },
            { svg: colorDropSvg('#ffca3a', 58), label: 'Màu vàng', color: '#ffca3a' },
            { svg: colorDropSvg('#52c468', 58), label: 'Màu xanh lá', color: '#52c468' },
          ],
        },
        {
          visualHtml: `<div class="mix-eq">${colorDropSvg('#ff595e', 56)}<span>+</span>${colorDropSvg('#f8fafc', 56)}<span>=</span><span class="mix-q">?</span></div>`,
          qText: 'Màu đỏ pha màu trắng ra màu gì?',
          say: 'Màu đỏ pha màu trắng ra màu gì ta?',
          options: [
            { svg: colorDropSvg('#ff7aa2', 58), label: 'Màu hồng', color: '#ff7aa2', correct: true, explain: 'Đỏ pha trắng ra màu hồng xinh xắn!' },
            { svg: colorDropSvg('#a46c3e', 58), label: 'Màu nâu', color: '#a46c3e' },
            { svg: colorDropSvg('#52c468', 58), label: 'Màu xanh lá', color: '#52c468' },
          ],
        },
      ],
    }),

    /* ==================== 2. HÌNH DẠNG (4 trò) ==================== */
    'hh-hinh-gi': quiz({
      intro: 'Bé nhìn kỹ xem đây là hình gì nha!',
      makeQuestions(ctx) {
        const optCount = ctx.age === 'age3' ? 3 : 4;
        return sample(shapes, 5).map((sh, i) => {
          const col = COLORS[i % COLORS.length];
          const choices = shuffle([sh, ...sample(shapes.filter((x) => x.id !== sh.id), optCount - 1)]);
          return {
            visualHtml: wrapShapeSvg(sh.svg, col),
            qText: 'Đây là hình gì ta?',
            say: 'Đây là hình gì ta?',
            options: choices.map((c) => ({
              label: c.name.charAt(0).toUpperCase() + c.name.slice(1),
              correct: c.id === sh.id,
              explain: `Đúng rồi, đây là ${sh.name}!`,
            })),
          };
        });
      },
    }),

    'hh-ghep-bong': match({
      intro: 'Bé nối hình màu bên trái với chiếc bóng giống hệt bên phải nha!',
      rounds: 3,
      makePairs(n) {
        return sample(shapes, Math.min(n, shapes.length)).map((sh, i) => ({
          id: sh.id,
          leftSvg: wrapShapeSvg(sh.svg, COLORS[i % COLORS.length]),
          rightSvg: wrapShapeSvg(sh.svg, '#334155', '#1e293b'),
          sayLeft: sh.name,
        }));
      },
    }),

    'hh-tangram': tangramBuilder(),

    'hh-tim-hinh-giong': quiz({
      intro: 'Bé tìm đồ vật có hình dạng giống hình mẫu nha!',
      questions: [
        {
          visualHtml: wrapShapeSvg(shapes[0].svg, '#ff7aa2'),
          qText: 'Đồ vật nào có dạng hình tròn?',
          say: 'Đồ vật nào có dạng hình tròn?',
          options: [
            { emoji: '⚽', label: 'Trái banh', correct: true, explain: 'Trái banh tròn quay!' },
            { emoji: '📖', label: 'Quyển sách' },
            { emoji: '🍕', label: 'Miếng pizza' },
          ],
        },
        {
          visualHtml: wrapShapeSvg(shapes[1].svg, '#4ea8ff'),
          qText: 'Đồ vật nào có dạng hình vuông?',
          say: 'Đồ vật nào có dạng hình vuông?',
          options: [
            { emoji: '🎁', label: 'Hộp quà', correct: true, explain: 'Hộp quà vuông vắn thật đẹp!' },
            { emoji: '🍉', label: 'Miếng dưa hấu' },
            { emoji: '🎈', label: 'Bong bóng' },
          ],
        },
        {
          visualHtml: wrapShapeSvg(shapes[2].svg, '#ffca3a'),
          qText: 'Đồ vật nào có dạng hình tam giác?',
          say: 'Đồ vật nào có dạng hình tam giác?',
          options: [
            { emoji: '🍕', label: 'Miếng pizza', correct: true, explain: 'Miếng pizza hình tam giác thơm ngon!' },
            { emoji: '🍪', label: 'Bánh quy tròn' },
            { emoji: '📺', label: 'Cái tivi' },
          ],
        },
        {
          visualHtml: wrapShapeSvg(shapes[3].svg, '#52c468'),
          qText: 'Đồ vật nào có dạng hình chữ nhật?',
          say: 'Đồ vật nào có dạng hình chữ nhật?',
          options: [
            { emoji: '📖', label: 'Quyển sách', correct: true, explain: 'Quyển sách có dạng hình chữ nhật!' },
            { emoji: '⚽', label: 'Trái banh' },
            { emoji: '⭐', label: 'Ngôi sao' },
          ],
        },
        {
          visualHtml: wrapShapeSvg(shapes[4].svg, '#ff924c'),
          qText: 'Đồ vật nào có dạng ngôi sao?',
          say: 'Đồ vật nào có dạng ngôi sao?',
          options: [
            { emoji: '⭐', label: 'Ngôi sao sáng', correct: true, explain: 'Ngôi sao năm cánh lấp lánh!' },
            { emoji: '🎁', label: 'Hộp quà' },
            { emoji: '🍩', label: 'Bánh vòng' },
          ],
        },
      ],
    }),

    /* ==================== 3. ĐẾM SỐ (5 trò) ==================== */
    'ds-dem-ca': countingPond(content),
    'ds-cho-tho-an': feedBunny(content),

    'ds-noi-so': match({
      intro: 'Bé nối chữ số bên trái với nhóm đồ vật có đúng số lượng bên phải nha!',
      rounds: 3,
      makePairs(n, ctx) {
        const max = { age3: 5, age4: 7, age5: 9 }[ctx.age] || 5;
        const icons = ['🍎', '⭐', '🌸', '🐟', '🍓', '🎈', '🦋', '🍌', '🧁'];
        const nums = sample([...Array(max).keys()].map((i) => i + 1), n);
        return nums.map((num, idx) => {
          const ic = icons[(num + idx) % icons.length];
          return {
            id: 'n_' + num,
            left: String(num),
            leftClass: 'match-big-num',
            right: ic.repeat(num),
            rightClass: 'match-emoji-group',
            sayLeft: numWords[num],
            recordNum: num,
          };
        });
      },
    }),

    'ds-doan-tau': numberTrain(content),

    'ds-so-thieu': quiz({
      intro: 'Bé tìm số còn thiếu trong dãy số nha!',
      makeQuestions(ctx) {
        const maxStart = { age3: 2, age4: 5, age5: 7 }[ctx.age] || 3;
        return Array.from({ length: 5 }, (_, k) => {
          const start = rand(1, maxStart);
          const seq = [start, start + 1, start + 2, start + 3];
          const hole = rand(1, 2);
          const ans = seq[hole];
          const disp = seq.map((v, i) => (i === hole ? '❓' : String(v))).join('  ➜  ');
          const opts = new Set([ans]);
          while (opts.size < 3) opts.add(rand(1, Math.min(10, start + 5)));
          return {
            visual: disp,
            qText: 'Số nào đang trốn ở dấu hỏi chấm?',
            say: 'Số nào còn thiếu trong dãy số này ta?',
            recordNum: ans,
            answer: ans,
            options: shuffle([...opts]).map((v) => ({
              label: String(v),
              value: v,
              big: true,
              explain: `Đúng rồi, đó là số ${numWords[ans]}!`,
            })),
          };
        });
      },
    }),

    /* ==================== 4. CHỮ CÁI (4 trò) ==================== */
    'cc-the-chu': letterCards(content),
    'cc-bong-bay': balloonLetters(content),
    'cc-to-chu': traceLetterCanvas(content),

    'cc-hoa-thuong': match({
      intro: 'Bé nối chữ in hoa bên trái với chữ thường giống nhau bên phải nha!',
      rounds: 3,
      makePairs(n, ctx) {
        const subset = ctx.age === 'age3' ? letters.slice(0, 12) : letters;
        return sample(subset, n).map((L) => ({
          id: L.ch,
          left: L.ch.toUpperCase(),
          leftClass: 'match-big-num',
          right: L.ch,
          rightClass: 'match-big-num',
          sayLeft: L.say,
          recordLetter: L.ch,
        }));
      },
    }),

    /* ==================== 5. ĐỘNG VẬT (4 trò) ==================== */
    'dv-the-gioi': flashcard({
      intro: 'Bé chạm vào từng bạn động vật để nghe tên và khám phá nha!',
      goal: 6,
      items: animals.map((a, i) => ({
        emoji: a.emoji,
        title: a.name,
        sub: a.sound,
        fact: a.fact,
        color: COLORS[i % COLORS.length],
        say: `${a.name}. ${a.fact}`,
      })),
    }),

    'dv-song-o-dau': classify({
      intro: 'Bé đưa các bạn động vật về đúng ngôi nhà của mình nha!',
      count: 7,
      bins: [
        { id: 'farm', emoji: '🏡', name: 'Nông trại', color: '#ffca3a' },
        { id: 'forest', emoji: '🌳', name: 'Khu rừng', color: '#52c468' },
        { id: 'sea', emoji: '🌊', name: 'Đại dương', color: '#3b9eff' },
      ],
      items: animals.map((a) => ({ emoji: a.emoji, name: a.name, bin: a.home })),
    }),

    'dv-ve-chuong': animalsToBarn(),

    'dv-an-gi': quiz({
      intro: 'Bé chọn món ăn yêu thích cho bạn động vật nha!',
      makeQuestions() {
        const foods = [
          { e: '🐟', n: 'Con cá' }, { e: '🦴', n: 'Cục xương' }, { e: '🥕', n: 'Cà rốt' },
          { e: '🌿', n: 'Cỏ xanh' }, { e: '🌽', n: 'Hạt bắp' }, { e: '🍌', n: 'Trái chuối' },
        ];
        return sample(animals.slice(0, 7), 5).map((an) => {
          const distractors = sample(foods.filter((f) => f.e !== an.food), 2);
          return {
            visual: an.emoji,
            qText: `${an.name} thích ăn món gì nhất ta?`,
            say: `${an.name} thích ăn món gì nhất ta?`,
            options: shuffle([
              { emoji: an.food, label: an.foodName, correct: true, explain: `${an.name} thích ăn ${an.foodName.toLowerCase()} lắm!` },
              ...distractors.map((f) => ({ emoji: f.e, label: f.n })),
            ]),
          };
        });
      },
    }),

    /* ==================== 6. TƯ DUY LOGIC (5 trò) ==================== */
    'lg-to-nho': quiz({
      intro: 'Bé quan sát thật kỹ xem hình nào to hơn, nhỏ hơn hay dài hơn nha!',
      questions: [
        {
          qText: 'Bạn nào TO HƠN?',
          say: 'Trong hai bạn này, bạn nào to hơn?',
          options: [
            { emoji: '🐘', label: 'Con voi', big: true, correct: true, explain: 'Con voi to lớn hơn con chuột nhiều!' },
            { emoji: '🐭', label: 'Con chuột' },
          ],
        },
        {
          qText: 'Quả nào NHỎ HƠN?',
          say: 'Quả nào nhỏ hơn ta?',
          options: [
            { emoji: '🍒', label: 'Quả cherry', correct: true, explain: 'Quả cherry bé xíu nhỏ hơn dưa hấu!' },
            { emoji: '🍉', label: 'Quả dưa hấu', big: true },
          ],
        },
        {
          qText: 'Bạn nào CAO HƠN?',
          say: 'Bạn nào cao hơn ta?',
          options: [
            { emoji: '🦒', label: 'Hươu cao cổ', big: true, correct: true, explain: 'Hươu cao cổ có chiếc cổ thật cao!' },
            { emoji: '🐰', label: 'Bạn thỏ con' },
          ],
        },
        {
          qText: 'Chiếc bút nào DÀI HƠN?',
          say: 'Bé nhìn xem chiếc bút nào dài hơn nha!',
          options: [
            { svg: '<svg viewBox="0 0 180 44" width="140" height="36"><rect x="8" y="10" width="136" height="24" rx="6" fill="#ffca3a" stroke="#4a3b2f" stroke-width="3"/><polygon points="144,10 172,22 144,34" fill="#ff924c" stroke="#4a3b2f" stroke-width="3"/></svg>', label: 'Bút vàng', correct: true, explain: 'Chiếc bút màu vàng dài hơn đó bé!' },
            { svg: '<svg viewBox="0 0 180 44" width="140" height="36"><rect x="46" y="10" width="66" height="24" rx="6" fill="#3b9eff" stroke="#4a3b2f" stroke-width="3"/><polygon points="112,10 136,22 112,34" fill="#ff924c" stroke="#4a3b2f" stroke-width="3"/></svg>', label: 'Bút xanh' },
          ],
        },
        {
          qText: 'Xe nào TO HƠN?',
          say: 'Xe nào to hơn ta?',
          options: [
            { emoji: '🚌', label: 'Xe buýt', big: true, correct: true, explain: 'Xe buýt to lớn chở được nhiều người!' },
            { emoji: '🚲', label: 'Xe đạp' },
          ],
        },
      ],
    }),

    'lg-nhieu-it': quiz({
      intro: 'Bé so sánh xem nhóm nào nhiều hơn hay ít hơn nha!',
      makeQuestions(ctx) {
        const items = [
          { e: '🍓', n: 'dâu tây' }, { e: '⭐', n: 'ngôi sao' }, { e: '🎈', n: 'bong bóng' },
          { e: '🍎', n: 'trái táo' }, { e: '🦋', n: 'con bướm' },
        ];
        return items.map((it, idx) => {
          const askMore = idx % 2 === 0;
          const a = rand(1, 3);
          const b = a + rand(2, ctx.age === 'age3' ? 2 : 3);
          return {
            qText: askMore ? `Nhóm nào có NHIỀU ${it.n} hơn?` : `Nhóm nào có ÍT ${it.n} hơn?`,
            say: askMore ? `Nhóm nào có nhiều ${it.n} hơn?` : `Nhóm nào có ít ${it.n} hơn?`,
            options: shuffle([
              { emoji: it.e.repeat(b), label: `${b} cái`, correct: askMore, explain: `${b} nhiều hơn ${a} đó bé!` },
              { emoji: it.e.repeat(a), label: `${a} cái`, correct: !askMore, explain: `${a} ít hơn ${b} đó bé!` },
            ]),
          };
        });
      },
    }),

    'lg-quy-luat': quiz({
      intro: 'Bé tìm hình tiếp theo theo đúng quy luật nha!',
      makeQuestions(ctx) {
        const base = [
          { seq: '🍎 🍌 🍎 🍌 ❓', ans: '🍎', opts: ['🍎', '🍌', '🍇'] },
          { seq: '🔴 🔵 🔴 🔵 ❓', ans: '🔴', opts: ['🔴', '🔵', '🟢'] },
          { seq: '⭐ 🌙 ⭐ 🌙 ❓', ans: '⭐', opts: ['⭐', '🌙', '☀️'] },
          { seq: '🐱 🐶 🐱 🐶 ❓', ans: '🐱', opts: ['🐱', '🐶', '🐰'] },
          { seq: '🌸 🌸 🍀 🌸 🌸 ❓', ans: '🍀', opts: ['🍀', '🌸', '🌻'] },
        ];
        const hard = [
          { seq: '🚗 🚌 🚲 🚗 🚌 ❓', ans: '🚲', opts: ['🚲', '🚗', '🚌'] },
          { seq: '🍓 🍊 🍇 🍓 🍊 ❓', ans: '🍇', opts: ['🍇', '🍓', '🍊'] },
        ];
        const list = ctx.age === 'age5' ? [...base.slice(0, 3), ...hard] : base;
        return list.map((p) => ({
          visual: p.seq,
          qText: 'Hình nào điền vào dấu hỏi chấm?',
          say: 'Hình nào đứng tiếp theo theo đúng quy luật ta?',
          answer: p.ans,
          options: p.opts.map((e) => ({ emoji: e, value: e, big: true })),
        }));
      },
    }),

    'lg-khac-nhom': quiz({
      intro: 'Bé tìm hình nào không cùng nhóm với các hình còn lại nha!',
      questions: [
        { qText: 'Hình nào KHÔNG CÙNG NHÓM?', say: 'Hình nào không cùng nhóm trái cây ta?', options: [{ emoji: '🍎', label: 'Táo' }, { emoji: '🍌', label: 'Chuối' }, { emoji: '🍇', label: 'Nho' }, { emoji: '🚗', label: 'Xe hơi', correct: true, explain: 'Xe hơi là phương tiện, còn lại là trái cây!' }] },
        { qText: 'Hình nào KHÔNG CÙNG NHÓM?', say: 'Hình nào không cùng nhóm động vật ta?', options: [{ emoji: '🐶', label: 'Chó' }, { emoji: '🐱', label: 'Mèo' }, { emoji: '🐰', label: 'Thỏ' }, { emoji: '🧁', label: 'Bánh kem', correct: true, explain: 'Bánh kem là món ăn, còn lại là động vật!' }] },
        { qText: 'Hình nào KHÔNG CÙNG NHÓM?', say: 'Hình nào không cùng nhóm xe cộ ta?', options: [{ emoji: '🚌', label: 'Xe buýt' }, { emoji: '🚂', label: 'Tàu hỏa' }, { emoji: '✈️', label: 'Máy bay' }, { emoji: '🌸', label: 'Bông hoa', correct: true, explain: 'Bông hoa là thực vật, còn lại là xe cộ!' }] },
        { qText: 'Hình nào KHÔNG CÙNG NHÓM?', say: 'Bạn nào không sống dưới biển ta?', options: [{ emoji: '🐳', label: 'Cá voi' }, { emoji: '🐙', label: 'Bạch tuộc' }, { emoji: '🐟', label: 'Cá nhỏ' }, { emoji: '🦁', label: 'Sư tử', correct: true, explain: 'Sư tử sống trên cạn, còn lại sống dưới nước!' }] },
        { qText: 'Hình nào KHÔNG CÙNG NHÓM?', say: 'Đồ nào không phải đồ mặc ta?', options: [{ emoji: '👕', label: 'Áo thun' }, { emoji: '👒', label: 'Cái nón' }, { emoji: '👟', label: 'Đôi giày' }, { emoji: '⚽', label: 'Trái banh', correct: true, explain: 'Trái banh là đồ chơi, còn lại là trang phục!' }] },
      ],
    }),

    'lg-trinh-tu': sortOrder({
      intro: 'Bé sắp xếp các hình theo đúng thứ tự xảy ra nha!',
      rounds: [
        {
          title: '🐣 Bạn gà lớn lên thế nào?',
          say: 'Bé xếp thứ tự từ quả trứng đến con gà lớn nha!',
          doneSay: 'Đúng rồi! Trứng nở thành gà con rồi thành gà lớn!',
          items: [
            { key: '1', emoji: '🥚', label: 'Quả trứng' },
            { key: '2', emoji: '🐣', label: 'Nở trứng' },
            { key: '3', emoji: '🐥', label: 'Gà con' },
            { key: '4', emoji: '🐔', label: 'Gà lớn' },
          ],
        },
        {
          title: '☀️ Một ngày vui của bé',
          say: 'Bé xếp thứ tự từ sáng đến tối nha!',
          doneSay: 'Bé giỏi quá! Sáng, trưa, chiều rồi đến buổi tối!',
          items: [
            { key: '1', emoji: '🌅', label: 'Buổi sáng' },
            { key: '2', emoji: '☀️', label: 'Buổi trưa' },
            { key: '3', emoji: '🌇', label: 'Buổi chiều' },
            { key: '4', emoji: '🌙', label: 'Buổi tối' },
          ],
        },
        {
          title: '🧼 Thói quen bé ngoan',
          say: 'Bé xếp thứ tự rửa tay, ăn cơm rồi đánh răng nha!',
          doneSay: 'Bé ngoan quá! Rửa tay sạch trước khi ăn và đánh răng sau khi ăn!',
          items: [
            { key: '1', emoji: '🧼', label: 'Rửa tay' },
            { key: '2', emoji: '🍚', label: 'Ăn cơm' },
            { key: '3', emoji: '🪥', label: 'Đánh răng' },
          ],
        },
      ],
    }),

    /* ==================== 7. TRÍ NHỚ (3 trò) ==================== */
    'tn-lat-the': memory({
      mode: 'pairs',
      icons: ['🐶', '🐱', '🐰', '🐻', '🦊', '🐼', '🦁', '🐸', '🦋', '🍓'],
    }),

    'tn-vi-tri': memory({
      mode: 'position',
      icons: ['🐶', '🐱', '🐰', '🐻', '🦊', '🐼', '🦁', '🐘', '🐵', '🐸'],
    }),

    'tn-chuoi-mau': simonSays({
      intro: 'Bé nhìn đèn màu sáng theo thứ tự rồi bấm lại cho đúng nha!',
    }),

    /* ==================== 8. QUAN SÁT (4 trò) ==================== */
    'qs-khac-biet': spotDiff({
      scenes: [
        {
          bg: 'linear-gradient(#c6ecff 0%, #c6ecff 62%, #b7f0a6 62%)',
          items: [
            { x: 18, y: 20, e: '☀️', alt: '🌙', sz: 46 },
            { x: 64, y: 18, e: '☁️', sz: 46 },
            { x: 25, y: 62, e: '🌳', sz: 54 },
            { x: 56, y: 66, e: '🐶', alt: '🐱', sz: 48 },
            { x: 82, y: 74, e: '🌷', alt: '🌻', sz: 44 },
          ],
        },
        {
          bg: 'linear-gradient(#99e2ff 0%, #5bb8ff 100%)',
          items: [
            { x: 24, y: 28, e: '🐳', sz: 54 },
            { x: 72, y: 24, e: '🐠', alt: '🐡', sz: 46 },
            { x: 46, y: 58, e: '🐙', alt: '🦀', sz: 48 },
            { x: 20, y: 76, e: '🐚', sz: 42 },
            { x: 78, y: 74, e: '⭐', alt: '💎', sz: 44 },
          ],
        },
        {
          bg: 'linear-gradient(#ffe8f3 0%, #fff3c4 65%, #bbf7d0 65%)',
          items: [
            { x: 20, y: 22, e: '🌈', sz: 50 },
            { x: 74, y: 24, e: '🦋', alt: '🐝', sz: 44 },
            { x: 46, y: 58, e: '🏡', sz: 56 },
            { x: 22, y: 74, e: '🍄', alt: '🍓', sz: 44 },
            { x: 80, y: 72, e: '🐰', alt: '🦊', sz: 48 },
          ],
        },
      ],
    }),

    'qs-vat-an': hiddenObj({
      intro: 'Bé nhìn thanh gợi ý phía trên rồi chạm vào các đồ vật đang ẩn trốn nha!',
      bg: 'linear-gradient(180deg, #d7f3ff 0%, #fef9c3 55%, #bbf7d0 100%)',
      targets: [
        { e: '🐶', n: 'Cún' }, { e: '🍓', n: 'Dâu' }, { e: '🎈', n: 'Bóng' },
        { e: '⭐', n: 'Sao' }, { e: '🦋', n: 'Bướm' }, { e: '👑', n: 'Vương miện' },
        { e: '🚗', n: 'Xe hơi' }, { e: '🍦', n: 'Kem' },
      ],
    }),

    'qs-bong-den': quiz({
      intro: 'Bé nhìn bóng đen rồi đoán xem đó là bạn nào nha!',
      makeQuestions() {
        const items = [
          { e: '🐘', n: 'Con voi' }, { e: '🦒', n: 'Hươu cao cổ' }, { e: '🦋', n: 'Con bướm' },
          { e: '🚗', n: 'Chiếc xe hơi' }, { e: '🚀', n: 'Tên lửa' }, { e: '🐳', n: 'Cá voi' },
          { e: '🐰', n: 'Con thỏ' }, { e: '🌳', n: 'Cái cây' },
        ];
        return sample(items, 5).map((t) => {
          const choices = shuffle([t, ...sample(items.filter((x) => x.e !== t.e), 2)]);
          return {
            visual: t.e,
            shadow: true,
            qText: 'Đây là bóng của ai ta?',
            say: 'Đây là bóng của ai ta? Bé đoán thử xem!',
            options: choices.map((c) => ({
              emoji: c.e,
              label: c.n,
              correct: c.e === t.e,
              explain: `Đúng rồi, đó là ${t.n}!`,
            })),
          };
        });
      },
    }),

    'qs-puzzle': puzzle({ scenes: PUZZLE_SCENES }),

    /* ==================== 9. VẬN ĐỘNG TINH (4 trò) ==================== */
    'vd-bong-bong': bubblePopCanvas(content),
    'vd-bat-buom': butterflyCanvas(content),
    'vd-ve-tu-do': freeDrawCanvas(),
    'vd-noi-cham': connectDotsCanvas(DOT_SHAPES, content),

    /* ==================== 10. ÂM NHẠC & THẾ GIỚI (6 trò) ==================== */
    'an-dan-phim': xylophoneGame(content),
    'an-dan-nhac-thu': animalBandGame(),

    'an-thoi-tiet': quiz({
      intro: 'Bé khám phá thời tiết và bốn mùa cùng Cú Bông nha!',
      questions: [
        { visual: '🌧️', qText: 'Trời mưa rồi, bé cần mang theo gì?', say: 'Trời đang mưa, ra ngoài bé cần mang theo gì?', options: [{ emoji: '☂️', label: 'Cây dù', correct: true, explain: 'Đúng rồi! Mang dù để không bị ướt nha!' }, { emoji: '🕶️', label: 'Kính râm' }, { emoji: '🍦', label: 'Cây kem' }] },
        { visual: '☀️', qText: 'Trời nắng to, bé nên đội gì khi đi chơi?', say: 'Trời nắng to, bé nên đội gì nha?', options: [{ emoji: '👒', label: 'Cái nón', correct: true, explain: 'Đội nón giúp bé che nắng thật mát!' }, { emoji: '🧣', label: 'Khăn len' }, { emoji: '🧤', label: 'Găng tay' }] },
        { visual: '❄️', qText: 'Mùa đông lạnh quá, bé mặc gì cho ấm?', say: 'Trời lạnh quá, bé mặc gì cho ấm?', options: [{ emoji: '🧥', label: 'Áo khoác ấm', correct: true, explain: 'Mặc áo khoác ấm để không bị cảm lạnh!' }, { emoji: '🩳', label: 'Quần đùi' }, { emoji: '🩱', label: 'Đồ bơi' }] },
        { visual: '🌈', qText: 'Cầu vồng bảy sắc thường hiện ra khi nào?', say: 'Cầu vồng thường hiện ra khi nào ta?', options: [{ emoji: '🌦️', label: 'Sau cơn mưa nắng', correct: true, explain: 'Ánh nắng chiếu qua hạt mưa tạo thành cầu vồng đẹp lắm!' }, { emoji: '🌙', label: 'Giữa đêm tối' }, { emoji: '❄️', label: 'Khi tuyết rơi' }] },
        { visual: '🌸', qText: 'Mùa nào trăm hoa đua nở và có Tết vui?', say: 'Mùa nào hoa nở rực rỡ nhất ta?', options: [{ emoji: '🌸', label: 'Mùa xuân', correct: true, explain: 'Mùa xuân ấm áp, hoa mai hoa đào nở rực rỡ!' }, { emoji: '🍂', label: 'Mùa thu' }, { emoji: '❄️', label: 'Mùa đông' }] },
      ],
    }),

    'an-vong-doi-cay': sortOrder({
      intro: 'Bé xếp đúng quá trình lớn lên của cây xanh nha!',
      rounds: [
        {
          title: '🌱 Vòng đời của cây táo',
          say: 'Bé xếp từ hạt nhỏ đến cây có trái táo đỏ nha!',
          doneSay: 'Tuyệt vời! Từ hạt giống nhỏ đã mọc thành cây táo sum suê!',
          items: [
            { key: '1', emoji: '🌰', label: 'Hạt giống' },
            { key: '2', emoji: '🌱', label: 'Nảy mầm' },
            { key: '3', emoji: '🌳', label: 'Cây xanh' },
            { key: '4', emoji: '🍎', label: 'Ra trái' },
          ],
        },
        {
          title: '🌸 Hoa xinh nở rộ',
          say: 'Bé xếp từ mầm non đến khi bông hoa nở rộ nha!',
          doneSay: 'Bông hoa nở rực rỡ thật đẹp!',
          items: [
            { key: '1', emoji: '🌱', label: 'Mầm non' },
            { key: '2', emoji: '🌿', label: 'Lá xanh' },
            { key: '3', emoji: '🌷', label: 'Nụ hoa' },
            { key: '4', emoji: '🌸', label: 'Hoa nở' },
          ],
        },
      ],
    }),

    'an-he-mat-troi': flashcard({
      intro: 'Bé chạm vào từng hành tinh để khám phá Hệ Mặt Trời nha!',
      goal: 5,
      items: [
        { emoji: '☀️', title: 'Mặt Trời', sub: 'Ngôi sao ấm áp', fact: 'Mặt Trời tỏa ánh sáng và hơi ấm cho mọi hành tinh!', color: '#ffca3a' },
        { emoji: '🌍', title: 'Trái Đất', sub: 'Ngôi nhà của bé', fact: 'Trái Đất có đại dương xanh, cây cối và chúng ta đang sống ở đây!', color: '#3b9eff' },
        { emoji: '🌙', title: 'Mặt Trăng', sub: 'Bạn của đêm khuya', fact: 'Mặt Trăng quay quanh Trái Đất và tỏa sáng dịu êm ban đêm!', color: '#9b72ff' },
        { emoji: '🔴', title: 'Sao Hỏa', sub: 'Hành tinh Đỏ', fact: 'Sao Hỏa có lớp cát bụi màu đỏ cam cực kỳ thú vị!', color: '#ff595e' },
        { emoji: '🪐', title: 'Sao Thổ', sub: 'Chiếc nhẫn xinh', fact: 'Sao Thổ có chiếc vòng băng lấp lánh quay xung quanh!', color: '#ff924c' },
        { emoji: '🚀', title: 'Tên Lửa', sub: 'Bay vào vũ trụ', fact: 'Tên lửa đưa các cô chú phi hành gia đi khám phá không gian!', color: '#2ec4b6' },
      ],
    }),

    'an-phan-loai-rac': classify({
      intro: 'Bé bỏ rác vào đúng thùng tái chế hoặc rác hữu cơ để bảo vệ Trái Đất nha!',
      count: 6,
      bins: [
        { id: 'recycle', emoji: '♻️', name: 'Tái chế', color: '#3b9eff' },
        { id: 'organic', emoji: '🍃', name: 'Hữu cơ', color: '#52c468' },
      ],
      items: [
        { emoji: '🧴', name: 'Chai nhựa', bin: 'recycle' },
        { emoji: '📦', name: 'Hộp giấy', bin: 'recycle' },
        { emoji: '🥫', name: 'Lon nước', bin: 'recycle' },
        { emoji: '📰', name: 'Giấy báo cũ', bin: 'recycle' },
        { emoji: '🍌', name: 'Vỏ chuối', bin: 'organic' },
        { emoji: '🍎', name: 'Lõi táo', bin: 'organic' },
        { emoji: '🍂', name: 'Lá cây khô', bin: 'organic' },
        { emoji: '🥚', name: 'Vỏ trứng', bin: 'organic' },
      ],
    }),
  };
}
