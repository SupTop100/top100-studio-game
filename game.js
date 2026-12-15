// Студия за минуту — игра TOP100 по урокам «Съёмка за минуту» (гайд TOP100 по съёмке).
// Три экрана: комната (свет и камера) → вы в кадре (одежда и петличка) → перед записью (подготовка).
// Правила игры и источники — README.md. Тексты «почему» — из гайда; чего в гайде нет — помечено в README.
(function () {
'use strict';
const C = NY.C;
const CFG = window.GAME_CONFIG || {};
const QS = new URLSearchParams(location.search);
const SRC = ((QS.get('src') || 'direct').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 20)) || 'direct';
const R2 = QS.get('r') === '2'; // второй заход 03.01: «попробуйте ещё раз» (Лиза 15.12)
const DEBUG = QS.get('screen'); // ?screen=s1|s1hint|s1me|s1win|s1done|s2|s2try|s2lav|s2done|s3|final|finalp (&look=, &hero=b) — только для проверки картинок, без счётчика

// ---------- Счётчик: только сумма событий по источнику, без IP, cookies и ID ----------
const sentEv = {};
function track(ev) {
  if (DEBUG || !CFG.trackUrl || sentEv[ev]) return;
  sentEv[ev] = 1;
  const body = JSON.stringify({ game: CFG.game || 'studio-1', src: SRC, ev });
  try {
    if (navigator.sendBeacon && navigator.sendBeacon(CFG.trackUrl, body)) return;
    fetch(CFG.trackUrl, { method: 'POST', body, mode: 'no-cors', keepalive: true });
  } catch (e) { /* счётчик не должен ломать игру */ }
}
// «Первый раз на этом устройстве»: флаг в localStorage, наружу уходит только событие
function firstTime(key) {
  try { const k = 'top100_studio1_' + (R2 ? 'r2_' : '') + key; if (localStorage.getItem(k)) return false; localStorage.setItem(k, '1'); return true; }
  catch (e) { return false; }
}

// ---------- Данные экрана 1: комната, вид сверху (360×440) ----------
const SP = {
  wall:   { x: 180, y: 92 },  mid:   { x: 180, y: 208 }, window: { x: 62,  y: 246 },
  front:  { x: 180, y: 368 }, side:  { x: 298, y: 262 }, bwall:  { x: 118, y: 22 },
  swall:  { x: 326, y: 352 }
};
const ITEMS = [
  { id: 'me', name: 'Вы', spots: {
    mid:    { ok: true, label: 'в центре', text: 'В центре всё работает на вас:' + why([
      [C.orange, 'от стены за спиной есть запас — тень от лампы упадёт на пол, а не на фон;'],
      [C.blue, 'не у окна — свет оттуда меняется с каждой тучкой, а вечером его нет. Лампа светит одинаково в любую погоду;'],
      [C.green, 'не у края — перед вами остаётся место для лампы и штатива с телефоном.']]) },
    wall:   { label: 'у стены', text: 'Вплотную к стене тень от лампы ляжет на фон, и вы с ним сольётесь.' },
    window: { label: 'у окна', soft: true, text: 'Лицом к окну снимать можно: свет будет спереди. Но он меняется с каждой тучкой, а вечером его нет. Для уголка на весь январь нужен свет, который не зависит от погоды, — поищите место получше.' },
    front:  { label: 'у края', text: 'У края перед вами не останется места: лампе и штативу с телефоном нужно встать между вами и краем комнаты.' } } },
  { id: 'lamp', name: 'Лампа', spots: {
    front:  { ok: true, label: 'спереди', text: 'Спереди свет ложится ровно, без резких теней.' },
    side:   { label: 'сбоку', text: 'Свет сбоку уводит половину лица в тень и искажает черты.' },
    window: { label: 'у окна', text: 'У окна лампа тоже светит сбоку: тень ляжет на другую половину лица.' },
    wall:   { label: 'за спиной', text: 'Свет из-за спины: лицо тёмное, а вокруг светлый ореол.' } } },
  { id: 'phone', name: 'Телефон', spots: {
    front:  { ok: true, label: 'спереди', text: 'Камера смотрит прямо на вас, а свет идёт оттуда же. Снимаем на основную камеру.' },
    side:   { label: 'сбоку', text: 'Сбоку камера снимет вас в профиль, и взгляд уйдёт мимо зрителя.' },
    window: { label: 'у окна', text: 'От окна камера тоже снимет вас сбоку, в профиль.' },
    wall:   { label: 'за спиной', text: 'Из-за спины камера снимет только затылок 🙂' } } },
  { id: 'garland', name: 'Гирлянда', spots: {
    bwall:  { ok: true, label: 'на стену-фон', text: 'Огоньки за спиной делают кадр интереснее, а картинку — дороже. Это лишь один вариант фона: подойдёт и любимый фикус или кресло, а можно и без декора.' },
    swall:  { label: 'на боковую стену', text: 'На боковой стене гирлянду не будет видно в кадре.' },
    window: { label: 'на окно', text: 'Окно мы зашториваем, и за шторой огоньков не видно.' },
    front:  { label: 'у камеры', text: 'Огоньки у камеры светят в объектив и спорят с вами за внимание.' } } }
];
// Переключатели: true — верное положение (люстра выключена, шторы закрыты). Можно переключать туда и обратно
const TOGS = [
  { id: 'chand', name: 'Люстра', st: ['вкл', 'выкл'],
    ok: 'Люстра выключена: свет сверху клал тени под глаза и нос.',
    no: 'Люстра снова включена: свет сверху кладёт тени под глаза и нос, и лицо выглядит уставшим.' },
  { id: 'curt', name: 'Шторы', st: ['открыты', 'закрыты'],
    ok: 'Шторы закрыты: свет из окна меняется с каждой тучкой, а лампа светит ровно всегда.',
    no: 'Шторы открыты: свет из окна падает сбоку и меняется с каждой тучкой — то ярче, то темнее.' }
];
function why(rows) {
  return '<ul class="why">' + rows.map(([c, t]) => `<li><i style="background:${c}"></i><span>${t}</span></li>`).join('') + '</ul>';
}

// ---------- Данные экрана 2: вы в кадре (240×420) ----------
// Образы: верного и неверного нет, это примерка (Лиза 15.12)
const LOOKS = [
  { id: 'sweater', name: 'Однотонный свитер', text: 'Спокойно и уютно: ничего не отвлекает от лица.' },
  { id: 'shirt',   name: 'Рубашка с узором',  text: 'Деловой стиль, а мягкий узор не спорит с лицом.' },
  { id: 'xmas',    name: 'Новогодний свитер', text: 'Празднично: для новогодних роликов самое то.' },
  { id: 'blazer',  name: 'Пиджак и футболка', text: 'Собранно и современно: для экспертных роликов.' }
];
const LOOK_COL = {
  sweater: { base: C.blue,    dark: '#5F7AD0' },
  shirt:   { base: '#DCE5F7', dark: '#9FB3E3' },
  xmas:    { base: C.green,   dark: '#23804F' },
  blazer:  { base: '#7E2433', dark: '#5C1824' },   // бордовый (Лиза 15.12)
  none:    { base: '#E8E4DD', dark: '#CFC9BF' }
};
const LAV = {
  collar: { x: 120, y: 216, ok: true, label: 'у ворота', text: 'Близко ко рту: голос заметно громче шума вокруг.' },
  belt:   { x: 120, y: 400, label: 'на поясе', text: 'На поясе далеко ото рта: голос тише, а шум прежний.' },
  sleeve: { x: 40,  y: 318, label: 'на рукаве', text: 'Руки двигаются: микрофон будет шуршать и гулять — то ближе ко рту, то дальше.' },
  cam:    { x: 200, y: 52,  label: 'у телефона', text: 'Телефон стоит далеко: голос тише, а шум прежний. Петличку цепляем на себя.' }
};

// ---------- Данные экрана 3: перед кнопкой «Запись» ----------
const PREP = [
  { t: 'Закрыть дверь и выключить уведомления', ok: true,  why: 'Пусть весь мир подождёт: в тишине проще сосредоточиться.' },
  { t: 'Сразу записывать весь ролик целиком',   ok: false, why: 'Без пробы ошибку найдёте через час записи. Сначала — короткий тестовый дубль.' },
  { t: 'Проверить заряд телефона и микрофона',  ok: true,  why: 'Севшая батарейка посреди записи — самая обидная пересъёмка.' },
  { t: 'Включить фронтальную камеру, чтобы видеть себя', ok: false, why: 'Основная камера снимает лучше: объектив светлее, матрица крупнее. Видеть себя поможет зеркало за телефоном.' },
  { t: 'Снять тестовый дубль на 10 секунд',     ok: true,  why: 'Он ловит ошибки до основной записи: кадр, свет, звук.' },
  { t: 'Включить люстру — пусть будет ярче',    ok: false, why: 'Люстра кладёт тени под глаза. Хватит лампы спереди.' },
  { t: 'Разговориться: скороговорка или пара фраз', ok: true, why: 'Речь разогрета — первый дубль звучит бодрее.' }
];
const PREP_OK = PREP.filter(p => p.ok).length;

// ---------- Состояние ----------
let S;
function reset(hero) {
  S = { screen: 'start', hero: hero || 'a', mistakes: 0,
    s1: { placed: {}, tog: {}, tries: {}, sel: null, msg: null },
    s2: { look: null, clothes: null, lav: false, tries: 0, msg: null },
    s3: { picked: {}, tries: 0, msg: null } };
}
reset();

// ---------- Рисунки ----------
const svgOpen = vb => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg">`;
function topGarland() {
  return `<div class="gar">${NY.garland(460, 44, { spans: 3, sag: 9, top: 9, per: 5, hookSize: 18 })}</div>`;
}
function header(pill) {
  return `${topGarland()}<div class="top"><img src="logo.svg" alt="TOP100"><div class="pill"><i></i>${pill}</div></div>`;
}
function icon(id, on) {
  const st = 'stroke-linecap="round" stroke-linejoin="round"';
  switch (id) {
    case 'me': return `<svg viewBox="0 0 40 40"><circle cx="20" cy="14" r="8" fill="${C.ink}"/><path d="M6 36 C6 26 13 22 20 22 C27 22 34 26 34 36Z" fill="${C.blue}"/></svg>`;
    case 'lamp': return `<svg viewBox="0 0 40 40"><circle cx="20" cy="17" r="11" fill="none" stroke="${C.orange}" stroke-width="5"/><rect x="18.5" y="28" width="3" height="9" fill="${C.ink}"/></svg>`;
    case 'phone': return `<svg viewBox="0 0 40 40"><rect x="13" y="5" width="14" height="22" rx="3" fill="${C.blue}"/><path d="M20 27 L20 31 M20 31 L12 38 M20 31 L28 38 M20 31 L20 38" stroke="${C.ink}" stroke-width="2.5" ${st} fill="none"/></svg>`;
    case 'garland': return `<svg viewBox="0 0 40 40"><path d="M3 12 Q20 26 37 12" fill="none" stroke="${C.ink}" stroke-width="2"/><circle cx="10" cy="20" r="4" fill="${C.orange}"/><circle cx="20" cy="24" r="4" fill="${C.green}"/><circle cx="30" cy="20" r="4" fill="${C.blue}"/></svg>`;
    case 'chand': return `<svg viewBox="0 0 40 40"><g stroke="${C.beige}" stroke-width="3" ${st} fill="none"><line x1="20" y1="5" x2="20" y2="15"/><path d="M8 19 Q20 29 32 19"/><line x1="8" y1="19" x2="8" y2="26"/><line x1="20" y1="24" x2="20" y2="31"/><line x1="32" y1="19" x2="32" y2="26"/></g>${on ? `<line x1="7" y1="7" x2="33" y2="33" stroke="${C.orange}" stroke-width="3" ${st}/>` : `<circle cx="20" cy="24" r="15" fill="#FFE7A3" opacity=".6"/>`}</svg>`;
    case 'curt': return on
      ? `<svg viewBox="0 0 40 40"><rect x="6" y="6" width="28" height="28" rx="3" fill="#BFD3F5"/><path d="M6 6 L20.5 6 Q18 20 20.5 34 L6 34Z M34 6 L19.5 6 Q22 20 19.5 34 L34 34Z" fill="${C.beige}"/></svg>`
      : `<svg viewBox="0 0 40 40"><rect x="6" y="6" width="28" height="28" rx="3" fill="#BFD3F5"/><path d="M6 6 L11 6 Q9 20 11 34 L6 34Z M34 6 L29 6 Q31 20 29 34 L34 34Z" fill="${C.beige}"/></svg>`;
  }
  return '';
}

function roomSVG() {
  const s = S.s1, P = s.placed, T = s.tog;
  let o = svgOpen('0 0 360 440');
  o += `<rect width="360" height="440" fill="#F3F1ED"/>`;
  for (let y = 84; y < 440; y += 44) o += `<line x1="12" y1="${y}" x2="348" y2="${y}" stroke="#ECE8E1" stroke-width="2"/>`;
  // окно: свет, если шторы открыты
  if (!T.curt) o += `<polygon points="12,192 12,300 150,336 150,160" fill="#FFE7A3" opacity=".5"/>`;
  // люстра: свечение сверху
  if (!T.chand) o += `<circle class="glow" cx="262" cy="156" r="78" fill="#FFE7A3" opacity=".55"/>`;
  // конус света от лампы к вам
  if (P.lamp && P.me) o += `<polygon points="180,232 128,342 232,342" fill="${C.orange}" opacity=".16"/>`;
  // стены
  o += `<rect x="0" y="0" width="360" height="44" fill="#D9D2C6"/><rect x="0" y="44" width="12" height="396" fill="#D9D2C6"/><rect x="348" y="44" width="12" height="396" fill="#D9D2C6"/>`;
  o += `<text x="16" y="20" class="wl">Стена за вами — это фон</text>`;
  // окно и шторы
  o += `<g class="tog" data-a="tog" data-id="curt"><rect x="0" y="188" width="14" height="116" fill="#BFD3F5"/>`;
  if (T.curt) o += `<path d="M10 186 L24 186 Q20 216 24 246 Q20 276 24 306 L10 306Z" fill="${C.beige}"/>`;
  else o += `<path d="M10 182 L22 182 Q19 190 22 198 L10 198Z M10 294 L22 294 Q19 302 22 310 L10 310Z" fill="${C.beige}"/>`;
  o += `<rect x="12" y="170" width="60" height="150" fill="transparent"/><text x="20" y="178" class="wl">Шторы: ${T.curt ? 'закрыты' : 'открыты'}</text></g>`;
  // ёлка и подарок
  o += `<g transform="translate(284 50)">${NY.tree(62)}</g><g transform="translate(260 92)">${NY.gift(28)}</g>`;
  // люстра
  o += `<g class="tog" data-a="tog" data-id="chand" transform="translate(262 156)"><circle r="40" fill="transparent"/><circle r="22" fill="#fff"/>`;
  o += `<g stroke="${C.beige}" stroke-width="4" stroke-linecap="round" fill="none"><line x1="0" y1="-14" x2="0" y2="-3"/><path d="M-13 2 Q0 12 13 2"/><line x1="-13" y1="2" x2="-13" y2="9"/><line x1="0" y1="7" x2="0" y2="13"/><line x1="13" y1="2" x2="13" y2="9"/></g>`;
  if (T.chand) o += `<line x1="-24" y1="-24" x2="24" y2="24" stroke="${C.orange}" stroke-width="5" stroke-linecap="round"/>`;
  o += `<text x="0" y="40" text-anchor="middle" class="wl">Люстра · ${T.chand ? 'выкл' : 'вкл'}</text></g>`;
  // гирлянда на стене-фоне
  if (P.garland) {
    o += `<path d="M16 34 Q62 46 108 34 Q154 46 200 34 Q246 46 292 34 Q320 42 344 34" fill="none" stroke="${C.ink}" stroke-width="2"/>`;
    const cols = [C.orange, C.green, C.blue, C.beige];
    for (let k = 0, x = 30; x <= 332; x += 23, k++) o += `<circle class="bulb b${k % 4 + 1}" cx="${x}" cy="${41 + (k % 2) * 3}" r="5.5" fill="${cols[k % 4]}"/>`;
  }
  // лампа и телефон спереди
  if (P.lamp) o += `<circle cx="180" cy="368" r="36" fill="none" stroke="${C.orange}" stroke-width="13"/><text x="228" y="364" class="wl">Лампа</text>`;
  if (P.phone) o += `<rect x="168" y="349" width="24" height="38" rx="6" fill="${C.blue}"/><text x="228" y="382" class="wl">Телефон</text>`;
  // вы
  if (P.me) o += `<ellipse cx="180" cy="220" rx="46" ry="19" fill="${C.blue}"/><circle cx="180" cy="208" r="26" fill="${C.ink}"/><text x="144" y="206" text-anchor="end" class="wl" style="font-weight:600;fill:#161616">Вы</text>`;
  // точки для выбранного предмета
  if (s.sel) {
    const it = ITEMS.find(i => i.id === s.sel);
    const hint = (s.tries[it.id] || 0) >= 3;
    for (const [id, sp] of Object.entries(it.spots)) {
      const p = SP[id], cls = 'spot' + (hint && sp.ok ? ' hint' : '');
      const ly = id === 'bwall' ? p.y + 36 : p.y + 40;
      o += `<g class="${cls}" data-a="spot" data-id="${id}"><circle class="r" cx="${p.x}" cy="${p.y}" r="22"/><circle cx="${p.x}" cy="${p.y}" r="34" fill="transparent"/>`;
      o += `<text x="${p.x}" y="${ly}" text-anchor="middle">${hint && sp.ok ? 'сюда' : sp.label}</text></g>`;
    }
  }
  return o + '</svg>';
}

function outfitSVG(id) {
  const L = LOOK_COL[id] || LOOK_COL.none;
  const torso = 'M28 420 L28 270 C28 222 66 200 104 196 L136 196 C174 200 212 222 212 270 L212 420 Z';
  const arms = ['M50 240 C32 276 30 322 44 352 C56 372 84 372 106 364', 'M190 240 C208 276 210 322 196 352 C184 372 156 372 134 364'];
  let fill = L.base, o = '';
  if (id === 'shirt') {
    fill = 'url(#pt-shirt)';
    o += `<defs><pattern id="pt-shirt" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="${L.base}"/><circle cx="3.5" cy="3.5" r="1.5" fill="${L.dark}"/><circle cx="10.5" cy="10.5" r="1.5" fill="${L.dark}"/></pattern></defs>`;
  }
  o += `<path d="${torso}" fill="${fill}" stroke="${L.dark}" stroke-width="2"${id ? '' : ' stroke-dasharray="6 6"'}/>`;
  switch (id) {
    case 'sweater': o += `<path d="M98 196 Q120 220 142 196" stroke="${L.dark}" stroke-width="11" fill="none"/>`; break;
    case 'shirt': o += `<line x1="120" y1="222" x2="120" y2="420" stroke="${L.dark}" stroke-width="2"/><circle cx="126" cy="262" r="3" fill="#fff"/><circle cx="126" cy="300" r="3" fill="#fff"/><circle cx="126" cy="338" r="3" fill="#fff"/><path d="M103 194 L120 224 L96 232 Z M137 194 L120 224 L144 232 Z" fill="${fill}" stroke="${L.dark}" stroke-width="2" stroke-linejoin="round"/>`; break;
    case 'xmas': {
      let f = '';
      for (const x of [76, 120, 164]) f += `<g transform="translate(${x - 14} 274) scale(.28)">${NY.flakeBody('#fff')}</g>`;
      o += `<path d="M98 196 Q120 220 142 196" stroke="${L.dark}" stroke-width="11" fill="none"/><rect x="29" y="264" width="182" height="44" fill="#2B9161"/>${f}<rect x="29" y="316" width="182" height="10" fill="${C.orange}"/>`;
      break;
    }
    case 'blazer': o += `<path d="M100 197 L140 197 L126 312 L114 312 Z" fill="#fff"/><path d="M100 197 L86 256 L116 314 M140 197 L154 256 L124 314" stroke="${L.dark}" stroke-width="3" fill="none" stroke-linejoin="round"/><circle cx="120" cy="334" r="4" fill="${L.dark}"/>`; break;
    default: o += `<text x="120" y="300" text-anchor="middle" style="font:500 15px Inter,sans-serif;fill:#9a968f">примерьте образ</text>`;
  }
  // руки: контур и заливка поверх корпуса
  o += `<g fill="none" stroke-linecap="round">${arms.map(a => `<path d="${a}" stroke="${L.dark}" stroke-width="34"/>`).join('')}${arms.map(a => `<path d="${a}" stroke="${fill}" stroke-width="30"/>`).join('')}</g>`;
  return o;
}

function personSVG(hero, clothes, lav) {
  const skin = '#EFC4A3', hair = hero === 'a' ? '#5A3B2B' : '#3A2A22';
  let o = '';
  if (hero === 'a') o += `<path d="M72 118 C68 70 94 54 120 54 C146 54 172 70 168 118 L176 214 C156 228 84 228 64 214 Z" fill="${hair}"/>`;
  o += `<rect x="106" y="158" width="28" height="44" rx="10" fill="${skin}"/>`;
  o += outfitSVG(clothes);
  o += `<ellipse cx="109" cy="364" rx="14" ry="12" fill="${skin}"/><ellipse cx="131" cy="364" rx="14" ry="12" fill="${skin}"/><path d="M121 356 L121 372" stroke="#D9A887" stroke-width="1.5" stroke-linecap="round"/>`;
  o += `<ellipse cx="82" cy="124" rx="6" ry="10" fill="${skin}"/><ellipse cx="158" cy="124" rx="6" ry="10" fill="${skin}"/><ellipse cx="120" cy="120" rx="38" ry="46" fill="${skin}"/>`;
  o += `<circle cx="105" cy="122" r="4.2" fill="${C.ink}"/><circle cx="135" cy="122" r="4.2" fill="${C.ink}"/><circle cx="106.6" cy="120.4" r="1.4" fill="#fff"/><circle cx="136.6" cy="120.4" r="1.4" fill="#fff"/>`;
  o += `<path d="M97 110 Q105 105 113 109 M127 109 Q135 105 143 110" stroke="${hair}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  o += `<path d="M108 143 Q120 152 132 143" stroke="#B5523A" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  o += `<circle cx="96" cy="137" r="7" fill="${C.orange}" opacity=".2"/><circle cx="144" cy="137" r="7" fill="${C.orange}" opacity=".2"/>`;
  if (hero === 'a') o += `<path d="M80 114 C78 78 100 64 122 64 C146 64 164 80 160 114 C150 94 132 86 116 86 C102 88 88 98 80 114Z" fill="${hair}"/>`;
  else o += `<path d="M82 112 C80 76 100 62 122 62 C148 62 162 80 158 110 C150 92 136 84 118 84 C104 84 90 94 82 112Z" fill="${hair}"/>`;
  if (lav) o += `<path d="M120 222 C124 250 128 280 125 330" stroke="${C.ink}" stroke-width="1.6" fill="none"/><rect x="114" y="209" width="12" height="16" rx="4" fill="${C.ink}"/><rect x="116.5" y="205" width="7" height="6" rx="2" fill="#4a4a4a"/>`;
  return o;
}

function frameSVG() {
  const s = S.s2;
  let o = svgOpen('0 0 240 420');
  o += `<rect width="240" height="420" fill="#F3EEE6"/>`;
  o += `<g transform="translate(0 2) scale(.62)">${NY.garland(388, 52, { spans: 2, sag: 9, top: 8, per: 6, hookSize: 14 })}</g>`;
  o += `<g transform="translate(176 150)">${NY.tree(60)}</g>`;
  o += personSVG(S.hero, s.clothes || s.look, s.lav);
  if (s.clothes && !s.lav) {
    const hint = s.tries >= 3;
    for (const [id, p] of Object.entries(LAV)) {
      o += `<g class="spot${hint && p.ok ? ' hint' : ''}" data-a="lav" data-id="${id}"><circle class="r" cx="${p.x}" cy="${p.y}" r="17"/><circle cx="${p.x}" cy="${p.y}" r="28" fill="transparent"/>`;
      const [lx, ly, an] = id === 'belt' ? [p.x + 22, p.y + 5, 'start'] : [p.x, p.y + 32, 'middle'];
      o += `<text x="${lx}" y="${ly}" text-anchor="${an}" style="paint-order:stroke;stroke:#F3EEE6;stroke-width:4px">${hint && p.ok ? 'сюда' : p.label}</text></g>`;
    }
  }
  return o + '</svg>';
}

function heroCard(h) {
  return `<button class="hero" data-a="hero" data-id="${h}">${svgOpen('20 46 200 220')}<rect x="20" y="46" width="200" height="220" fill="#F3EEE6"/>${personSVG(h, 'sweater', false)}</svg>${h === 'a' ? 'Героиня' : 'Герой'}</button>`;
}

function msgHTML(m) {
  if (!m) return '';
  const ic = { ok: '✓', no: '✕', hint: '?', info: 'i' }[m.k];
  return `<div class="msg ${m.k}" id="msg"><span class="ic">${ic}</span><div>${m.t}</div></div>`;
}

// ---------- Экраны ----------
function viewStart() {
  return `${header('Съёмка за минуту · игра')}
  <div class="card start"><div class="step">${R2 ? 'Второй заход · 3 шага · 2 минуты' : 'Игра · 3 шага · 2 минуты'}</div>
   <h1>Студия за минуту</h1>
   <p class="lead">${R2
     ? 'Вы прошли уроки про свет, камеру и звук. Попробуйте ещё раз — уверены, теперь получится с первого раза!'
     : 'На этой неделе вы получаете новогодние контент-планы. Соберите для них домашнюю студию: свет, кадр и звук по правилам гайда TOP100. Ошиблись — подскажем, почему не так.'}</p>
   <div class="steps3"><div><b style="background:${C.orange}">1</b>Расставить комнату</div><div><b style="background:${C.blue}">2</b>Подобрать образ и прицепить петличку</div><div><b style="background:${C.green}">3</b>Подготовиться к записи</div></div>
   <p class="lead" style="margin-top:16px;color:#161616;font-weight:500">Кто будет в кадре? Нажмите, чтобы начать</p>
   <div class="heroes">${heroCard('a')}${heroCard('b')}</div>
  </div>`;
}

function viewS1() {
  const s = S.s1, done = s1Done();
  let tray = '';
  for (const it of ITEMS) {
    const t = s.tries[it.id] || 0, isDone = !!s.placed[it.id];
    let dots = '';
    if (!isDone) for (let k = 0; k < 3; k++) dots += `<i class="${k < t ? 'x' : ''}"></i>`;
    tray += `<button class="chip${isDone ? ' done' : ''}${s.sel === it.id ? ' sel' : ''}" data-a="item" data-id="${it.id}">${icon(it.id)}${it.name}<span class="tries">${dots}</span></button>`;
  }
  for (const tg of TOGS) { const on = !!s.tog[tg.id]; tray += `<button class="chip${on ? ' done' : ''}" data-a="tog" data-id="${tg.id}">${icon(tg.id, on)}${tg.name}<span class="st">${tg.st[on ? 1 : 0]}</span></button>`; }
  const m = s.msg || { k: 'info', t: 'Нажмите на предмет внизу, затем — куда его поставить. Люстру и шторы переключайте нажатием. На каждый предмет три попытки, потом подскажем.' };
  return `${header('Шаг 1 из 3')}
  <div class="scr"><div class="step">Комната · вид сверху</div><h1>Расставьте студию</h1></div>
  <div class="stage">${roomSVG()}</div>
  ${msgHTML(m)}
  ${done ? `<button class="next green" data-a="go" data-id="s2">Посмотрим в камеру →</button>` : `<div class="tray">${tray}</div>`}`;
}

function viewS2() {
  const s = S.s2;
  let opts = '';
  if (!s.clothes) for (const c of LOOKS) opts += `<button class="opt${s.look === c.id ? ' on' : ''}" data-a="look" data-id="${c.id}"><svg viewBox="20 186 200 150">${outfitSVG(c.id).replace(/pt-shirt/g, 'pt-shirt-i')}</svg>${c.name}</button>`;
  const m = s.msg || { k: 'info', t: 'Нажимайте на образы — примерьте, как они смотрятся в кадре. Определились — нажмите «Выбрать».' };
  const pick = s.clothes ? '' : `<div class="opts">${opts}</div>` + (s.look ? `<button class="next" data-a="choose">Выбрать этот образ</button>` : '');
  return `${header('Шаг 2 из 3')}
  <div class="scr"><div class="step">Вы в кадре · вид с телефона</div><h1>${s.lav ? 'Кадр готов!' : s.clothes ? 'Куда прицепить петличку?' : 'Примерьте образ'}</h1></div>
  <div class="phone"><span class="rec">● REC</span><div class="scrn">${frameSVG()}</div></div>
  ${msgHTML(m)}
  ${s.lav ? `<button class="next green" data-a="go" data-id="s3">Последний шаг →</button>` : pick}`;
}

function viewS3() {
  const s = S.s3, found = Object.keys(s.picked).filter(i => PREP[i].ok).length, done = found === PREP_OK;
  const hint = s.tries >= 3 && !done;
  let list = '';
  PREP.forEach((p, i) => {
    const st = s.picked[i];
    const cls = st ? (p.ok ? ' ok' : ' no') : (hint && p.ok ? ' hint' : '');
    list += `<button class="it${cls}" data-a="prep" data-id="${i}" ${st ? 'disabled' : ''}>${p.t}${st ? `<small>${p.why}</small>` : ''}</button>`;
  });
  const m = s.msg || { k: 'info', t: `Выберите ${PREP_OK} верных шага. Ошибётесь — расскажем, почему.` };
  return `${header('Шаг 3 из 3')}
  <div class="scr"><div class="step">Перед кнопкой «Запись»</div><h1>Что сделать до записи?</h1></div>
  ${msgHTML(m)}
  <div class="count">Найдено ${found} из ${PREP_OK}</div>
  <div class="list">${list}</div>
  ${done ? `<button class="next green" data-a="go" data-id="final">Готово! →</button>` : ''}`;
}

function viewFinal() {
  const perfect = S.mistakes === 0;
  const back = CFG.backUrl
    ? `<a class="next" href="${CFG.backUrl}" style="text-align:center;text-decoration:none">Вернуться в канал</a>`
    : `<div class="note" style="font-size:14px;color:#6f6c67">Закройте окно игры — вы вернётесь к посту в канале.</div>`;
  const home = [
    [C.orange, 'Найдите угол, где можно отойти от стены, а лампу поставить спереди.'],
    [C.blue, 'Отметьте бумажным скотчем на полу, где стоят лампа, штатив и вы.'],
    [C.green, 'Запишите настройки света и сфотографируйте, как всё стоит.'],
    [C.beige, R2 ? 'Дальше пришли, включили, сняли — без настройки, хоть каждую неделю.' : 'Дальше пришли, включили, сняли — и новогодний план, и январь без настройки.']
  ].map(([c, t]) => `<li><i style="background:${c}"></i><span>${t}</span></li>`).join('');
  return `${header('Студия готова')}
  <div class="card fin"><div class="step">${R2 ? 'Второй заход · три шага из трёх' : 'Три шага из трёх'}</div>
   <h1>${R2 && perfect ? 'С первого раза! 🎉' : 'Студия готова! 🎉'}</h1>
   <p class="lead">${R2
     ? (perfect ? 'Уроки не прошли даром: свет, кадр и звук — по правилам, без единой ошибки.' : 'Вы снова собрали студию по правилам. Ещё один заход — и будет с первого раза.')
     : 'Расставили один раз — и снимайте в этом уголке новогодний план и весь январь. Подробно про свет, камеру и звук — в следующих постах канала.'}</p>
   <div class="score"><span>${perfect ? 'Без единой ошибки' : 'Ошибок: ' + S.mistakes}</span><span>${S.hero === 'a' ? 'Героиня' : 'Герой'} в кадре</span></div>
  </div>
  ${perfect
    ? `<div class="bonus"><b>Бонус для отличников</b><p>Поздравляем — ни одной ошибки! Ещё приём из урока «Свет»: светлая стена рядом — бесплатный софтбокс. Чем больше светящая поверхность, тем мягче тени: направьте небольшую лампу на стену или лист ватмана, и отражённый свет мягко подсветит лицо.</p></div>`
    : `<div class="locked">🔒 <b>Бонус-факт</b> открывается тем, кто пройдёт без ошибок. Теперь вы знаете все «почему» — попробуете ещё раз?</div>`}
  ${R2 ? `<div class="home"><h2>Праздники пройдут — правила останутся</h2><p class="lead" style="margin-top:8px">Свет спереди, вы — подальше от стены, микрофон — ближе ко рту. Гирлянда и ёлка — лишь один вариант фона: за спиной может быть и ничего, и любимый фикус или кресло.</p></div>` : ''}
  <div class="home"><h2>Сделайте так дома — один&nbsp;раз</h2><ul>${home}</ul></div>
  <div class="cta">Понравилось? Поделитесь реакцией под постом в канале: кое-кто старается делать наш совместный путь интересным.</div>
  ${back}
  <button class="ghost" data-a="again">Сыграть ещё раз</button>
  <p class="note">Игра по гайду TOP100 по съёмке. ${CFG.trackUrl ? 'Мы ничего не сохраняем о вас — только считаем, сколько раз игру открыли и прошли.' : 'Мы ничего не сохраняем о вас.'}</p>`;
}

// ---------- Логика ----------
function s1Done() { const s = S.s1; return ITEMS.every(i => s.placed[i.id]) && TOGS.every(t => s.tog[t.id]); }

function onItem(id) {
  const s = S.s1;
  if (s.placed[id]) { s.msg = { k: 'ok', t: '<b>Уже на месте.</b> ' + ITEMS.find(i => i.id === id).spots[s.placed[id]].text }; s.sel = null; return; }
  s.sel = s.sel === id ? null : id;
  if (s.sel) {
    const it = ITEMS.find(i => i.id === id);
    s.msg = (s.tries[id] || 0) >= 3
      ? { k: 'hint', t: `<b>Подсказка:</b> место для «${it.name}» подсвечено зелёным.` }
      : { k: 'info', t: `Куда поставить: <b>${it.name}</b>? Нажмите на кружок в комнате.` };
  }
}
function onSpot(spot) {
  const s = S.s1, it = ITEMS.find(i => i.id === s.sel);
  if (!it || !it.spots[spot]) return;
  const sp = it.spots[spot];
  if (sp.ok) {
    s.placed[it.id] = spot; s.sel = null;
    s.msg = { k: 'ok', t: '<b>Верно!</b> ' + sp.text + (s1Done() ? ' <b>Студия расставлена.</b>' : '') };
  } else if (sp.soft) {
    s.msg = { k: 'info', t: '<b>Можно, но…</b> ' + sp.text };
  } else {
    S.mistakes++;
    const n = s.tries[it.id] = (s.tries[it.id] || 0) + 1;
    s.msg = n >= 3
      ? { k: 'hint', t: '<b>Почему не так:</b> ' + sp.text + '<br><b>Подсказка:</b> правильное место подсвечено зелёным.' }
      : { k: 'no', t: '<b>Почему не так:</b> ' + sp.text, shake: true };
  }
}
function onTog(id) {
  const s = S.s1, tg = TOGS.find(t => t.id === id);
  s.tog[id] = !s.tog[id]; s.sel = null;
  s.msg = s.tog[id]
    ? { k: 'ok', t: '<b>Верно!</b> ' + tg.ok + (s1Done() ? ' <b>Студия расставлена.</b>' : '') }
    : { k: 'no', t: '<b>Так хуже:</b> ' + tg.no, shake: true };
}
function onLook(id) {
  const s = S.s2, c = LOOKS.find(x => x.id === id);
  s.look = id;
  s.msg = { k: 'info', t: `<b>${c.name}.</b> ${c.text} Примерьте другие или нажмите «Выбрать».` };
}
function onChoose() {
  const s = S.s2;
  if (!s.look) return;
  s.clothes = s.look;
  s.msg = { k: 'ok', t: '<b>Отличный выбор!</b> Теперь нажмите, куда прицепить петличку.' };
}
function onLav(id) {
  const s = S.s2, p = LAV[id];
  if (p.ok) { s.lav = true; s.msg = { k: 'ok', t: '<b>Верно!</b> ' + p.text + ' <b>Кадр готов.</b>' }; }
  else {
    S.mistakes++; s.tries++;
    s.msg = s.tries >= 3
      ? { k: 'hint', t: '<b>Почему не так:</b> ' + p.text + '<br><b>Подсказка:</b> правильное место подсвечено зелёным.' }
      : { k: 'no', t: '<b>Почему не так:</b> ' + p.text, shake: true };
  }
}
function onPrep(i) {
  const s = S.s3, p = PREP[i];
  if (s.picked[i]) return;
  s.picked[i] = true;
  if (p.ok) {
    const found = Object.keys(s.picked).filter(k => PREP[k].ok).length;
    s.msg = { k: 'ok', t: '<b>Верно!</b> ' + p.why + (found === PREP_OK ? ' <b>Можно записывать!</b>' : '') };
  } else {
    S.mistakes++; s.tries++;
    s.msg = s.tries >= 3
      ? { k: 'hint', t: '<b>Почему не так:</b> ' + p.why + '<br><b>Подсказка:</b> верные шаги подсвечены зелёным.' }
      : { k: 'no', t: '<b>Почему не так:</b> ' + p.why, shake: true };
  }
}

function go(screen) {
  if (screen === 's2') track('s1');
  if (screen === 's3') track('s2');
  if (screen === 'final') { track('finish'); if (firstTime('finish')) track('finish_u'); if (S.mistakes === 0) track('perfect'); confetti(); }
  S.screen = screen;
  render(); window.scrollTo(0, 0);
}

function confetti() {
  const box = document.getElementById('confetti'), cols = [C.orange, C.green, C.blue, C.beige, '#FFD166'];
  let h = '';
  for (let i = 0; i < 70; i++) h += `<i style="left:${Math.random() * 100}%;background:${cols[i % 5]};animation-duration:${2.2 + Math.random() * 2}s;animation-delay:${Math.random() * .6}s;transform:rotate(${Math.random() * 180}deg)"></i>`;
  box.innerHTML = h;
  setTimeout(() => { box.innerHTML = ''; }, 5200);
}

// ---------- Отрисовка и нажатия ----------
const app = document.getElementById('app');
function render() {
  const v = { start: viewStart, s1: viewS1, s2: viewS2, s3: viewS3, final: viewFinal }[S.screen];
  app.innerHTML = v();
  const cur = S.screen === 's1' ? S.s1 : S.screen === 's2' ? S.s2 : S.screen === 's3' ? S.s3 : null;
  if (cur && cur.msg && cur.msg.shake) { const m = document.getElementById('msg'); if (m) m.classList.add('shake'); cur.msg.shake = false; }
}
app.addEventListener('click', e => {
  const t = e.target.closest('[data-a]');
  if (!t || t.disabled) return;
  const a = t.dataset.a, id = t.dataset.id;
  if (a === 'hero') { reset(id); S.screen = 's1'; render(); window.scrollTo(0, 0); return; }
  if (a === 'item') onItem(id);
  else if (a === 'spot') onSpot(id);
  else if (a === 'tog') onTog(id);
  else if (a === 'look') onLook(id);
  else if (a === 'choose') onChoose();
  else if (a === 'lav') onLav(id);
  else if (a === 'prep') onPrep(+id);
  else if (a === 'go') return go(id);
  else if (a === 'again') { reset(S.hero); S.screen = 'start'; render(); window.scrollTo(0, 0); return; }
  render();
});

// ---------- Старт ----------
if (DEBUG) {
  const solve1 = () => { ITEMS.forEach(i => { S.s1.placed[i.id] = Object.keys(i.spots).find(k => i.spots[k].ok); }); TOGS.forEach(t => { S.s1.tog[t.id] = true; }); };
  const solve2 = () => { S.s2.clothes = 'xmas'; S.s2.lav = true; };
  if (QS.get('hero')) S.hero = QS.get('hero');
  if (DEBUG === 's1') { S.screen = 's1'; S.s1.placed.me = 'mid'; S.s1.sel = 'lamp'; S.s1.tries.lamp = 1; S.s1.msg = { k: 'no', t: '<b>Почему не так:</b> ' + ITEMS[1].spots.side.text }; }
  if (DEBUG === 's1hint') { S.screen = 's1'; S.s1.sel = 'me'; S.s1.tries.me = 3; S.s1.msg = { k: 'hint', t: '<b>Почему не так:</b> ' + ITEMS[0].spots.window.text + '<br><b>Подсказка:</b> правильное место подсвечено зелёным.' }; }
  if (DEBUG === 's1done') { S.screen = 's1'; solve1(); S.s1.msg = { k: 'ok', t: '<b>Верно!</b> ' + TOGS[0].ok + ' <b>Студия расставлена.</b>' }; }
  if (DEBUG === 's1me') { S.screen = 's1'; S.s1.placed.me = 'mid'; S.s1.tog.chand = true; S.s1.msg = { k: 'ok', t: '<b>Верно!</b> ' + ITEMS[0].spots.mid.text }; }
  if (DEBUG === 's1win') { S.screen = 's1'; S.s1.sel = 'me'; S.s1.msg = { k: 'info', t: '<b>Можно, но…</b> ' + ITEMS[0].spots.window.text }; }
  if (DEBUG === 's2') { S.screen = 's2'; }
  if (DEBUG === 's2try') { S.screen = 's2'; onLook(QS.get('look') || 'shirt'); }
  if (DEBUG === 's2lav') { S.screen = 's2'; S.s2.look = S.s2.clothes = QS.get('look') || 'shirt'; S.s2.msg = { k: 'ok', t: '<b>Отличный выбор!</b> Теперь нажмите, куда прицепить петличку.' }; }
  if (DEBUG === 's2done') { S.screen = 's2'; solve2(); S.s2.msg = { k: 'ok', t: '<b>Верно!</b> ' + LAV.collar.text + ' <b>Кадр готов.</b>' }; }
  if (DEBUG === 's3') { S.screen = 's3'; S.s3.picked = { 0: true, 1: true }; S.s3.tries = 1; S.s3.msg = { k: 'no', t: '<b>Почему не так:</b> ' + PREP[1].why }; }
  if (DEBUG === 'final') { S.screen = 'final'; S.mistakes = 3; }
  if (DEBUG === 'finalp') { S.screen = 'final'; S.mistakes = 0; }
} else {
  track('open');
  if (firstTime('open')) track('open_u');
}
render();
})();
