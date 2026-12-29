/* Clothes: what is with the dhobi and the ironing person, and what is waiting to go or to be put away.
 * One scene, like Sabzi: a cupboard of clothes on top, a spread-out towel in the middle, the six stages along the bottom.
 *   Drag a garment down from the cupboard: a colour spectrum opens. Straight down leaves it cream; sliding left or right
 *   gives it the colour under the finger. Letting go lays it on the towel, beside others of its type. One drag is one garment.
 *   The towel shows one stage at a time (tap a stage to see it). Drag a garment from the towel onto a stage to move it there,
 *   or up into the cupboard to put it away. Tap it for its details, to change its colour, or to move it without dragging.
 * The share button makes a picture of the stage on the towel, to send on WhatsApp: for clothes that are out, a copy of what was handed over.
 * One row per garment: {id, item, color: '#rrggbb', state, since, x, y}. "since" is the day it reached its stage;
 * x and y are where it lies on the towel (0..1).
 * Clothes.use({ all() -> rows, apply(puts, delIds), today() -> 'YYYY-MM-DD' }) plugs in where it is kept.
 * Without it, this device only (localStorage).
 * --cl-off (CSS) is how much of the screen height the page around it needs.
 * Clothes.mount(host) -> { render() }   Clothes.summary() -> stages that have clothes, for a read-only list
 */
(function (global) {
  'use strict';
  var KEY = 'hb-clothes-v1', HINT = 'hb-clothes-hint', LIFT = 46, LATE = 4;

  /* go: what happens to everything on the towel next; next: where it goes ('' = put away) */
  var STATES = [
    { id: 'wash-ready', part: 'Wash', short: 'Prepared', en: 'Prepared for wash', next: 'wash-out', go: 'given for wash', one: 'Given for wash' },
    { id: 'wash-out', part: 'Wash', short: 'Out', en: 'Out for wash', next: 'wash-back', go: 'came back', one: 'Came back' },
    { id: 'wash-back', part: 'Wash', short: 'Returned', en: 'Returned from wash', next: 'iron-ready', go: 'to be ironed', one: 'To be ironed' },
    { id: 'iron-ready', part: 'Ironing', short: 'Prepared', en: 'Prepared for ironing', next: 'iron-out', go: 'given for ironing', one: 'Given for ironing' },
    { id: 'iron-out', part: 'Ironing', short: 'Out', en: 'Out for ironing', next: 'iron-back', go: 'came back', one: 'Came back' },
    { id: 'iron-back', part: 'Ironing', short: 'Returned', en: 'Returned from ironing', next: '', go: 'put away', one: 'Put away' }
  ];

  /* The spectrum, left to right. Colours in between are mixed. */
  var CREAM = '#f7ebc8';
  var STOPS = [['White', '#ffffff'], ['Cream', CREAM], ['Yellow', '#f5cf3d'], ['Mustard', '#c9962c'], ['Orange', '#ee8433'], ['Red', '#d2352f'], ['Maroon', '#7d1f2f'],
    ['Magenta', '#c2307c'], ['Pink', '#f39bbd'], ['Lavender', '#b79be0'], ['Purple', '#6f3fa8'], ['Navy', '#22345f'], ['Blue', '#2f6fce'], ['Light blue', '#9ccbee'],
    ['Teal', '#1f8f95'], ['Green', '#3b9457'], ['Olive', '#7c7a35'], ['Brown', '#855a36'], ['Grey', '#9ba1aa'], ['Black', '#26282d']];

  /* Drawings on a 48 x 48 square. f = the cloth in its colour, t = trim (a gold border), l = a line in the outline colour. */
  var f = function (d) { return '<path class="f" d="' + d + '"/>'; }, t = function (d) { return '<path class="t" d="' + d + '"/>'; }, l = function (d) { return '<path class="l" d="' + d + '"/>'; };
  var SKIRT = 'M18 8H30L43 42Q24 47 5 42Z';
  var ART = {
    kurta: f('M18 4L8 9L3 25L9 27L13 17L11 44H37L35 17L39 27L45 25L40 9L30 4Q24 9 18 4Z') + l('M24 7V19M21.5 19H26.5M13 34V44M35 34V44'),
    suit: f('M16 27L10 45H20L24 33L28 45H38L32 27Z') + f('M19 3L10 7L6 18L11 20L14 14L11 33H37L34 14L37 20L42 18L38 7L29 3Q24 8 19 3Z') + t('M12 29H36') + l('M24 6V13'),
    kurtaset: f('M16 28L14 45H22L24 34L26 45H34L32 28Z') + f('M19 3L10 7L5 20L10 22L14 14L13 34H35L34 14L38 22L43 20L38 7L29 3Q24 8 19 3Z') + l('M24 6V16'),
    trousers: f('M14 4H34L37 44H27L24 18L21 44H11Z') + l('M14 9H34M24 9V18'),
    jeans: f('M14 4H34L37 44H27L24 18L21 44H11Z') + l('M14 9H34M24 9V18M15 9Q15 15 13.5 15M33 9Q33 15 34.5 15M12 39H21M27 39H36'),
    shorts: f('M12 10H36L40 34H27L24 22L21 34H8Z') + l('M12 15H36M24 15V22'),
    shirt: f('M17 6L6 11L3 24L10 26L13 20V43H35V20L38 26L45 24L42 11L31 6L24 12Z') + l('M17 6L20 15L24 12L28 15L31 6M24 12V43M28 22H32V27H28Z'),
    tshirt: f('M17 7L4 13L8 23L13 20V42H35V20L40 23L44 13L31 7Q24 14 17 7Z'),
    blouse: f('M15 10L5 16L9 27L15 24V35H33V24L39 27L43 16L33 10Q31 20 24 20Q17 20 15 10Z') + t('M15 33H33'),
    petticoat: f(SKIRT) + l('M17 12H31M24 12L22 17M24 12L26 17'),
    saree: f('M9 5H39V43H9Z') + t('M9 38H39M34 5V43') + l('M15 5V34M21 5V34M27 5V34'),
    veshti: f('M7 9H41V41H7Z') + t('M7 36H41M7 12H41') + l('M24 9V41'),
    lungi: f('M9 7H39V42H9Z') + l('M16 7V42M24 7V42M32 7V42M9 15H39M9 24H39M9 33H39'),
    dhoti: f('M13 5H35L40 40L27 43L24 27L21 43L8 40Z') + l('M13 10H35M24 10L17 38M24 10V27M24 10L31 38') + t('M9 37L20.5 40'),
    dupatta: f('M11 5Q24 23 37 5L42 10Q41 25 38 42H29Q32 27 32 19Q24 25 16 19Q16 27 19 42H10Q7 25 6 10Z') + t('M9.5 37H18M30 37H38.5'),
    top: f('M15 5H19Q19 15 24 15Q29 15 29 5H33Q33 16 38 19L36 43Q24 46 12 43L10 19Q15 16 15 5Z') + l('M12 38Q24 41 36 38'),
    skirt: f('M15 9H33L40 37Q24 41 8 37Z') + l('M14 14H34M19 14L15 38M24 14V39M29 14L33 38'),
    leggings: f('M15 4H33L34 18L30 45H25L24 20L23 45H18L14 18Z') + l('M15 8H33'),
    dress: f('M18 5L11 9L14 17L18 15L17 21L8 42Q24 47 40 42L31 21L30 15L34 17L37 9L30 5Q24 11 18 5Z') + l('M17 21H31'),
    nightie: f('M18 4L9 8L11 20L16 18L10 44H38L32 18L37 20L39 8L30 4Q24 10 18 4Z') + l('M15.5 20H32.5M24 7V13'),
    other: f('M24 15L44 30Q46 35 41 35H7Q2 35 4 30Z') + l('M24 15V12Q29 11 28 7Q26 3 22 5Q20 6 20 8')
  };

  /* One shelf per line, five garments each. */
  var ITEMS = [
    ['top', 'Top'], ['dress', 'Dress'], ['skirt', 'Skirt'], ['leggings', 'Leggings'], ['nightie', 'Nightie'],            /* women, western */
    ['suit', 'Salwar suit'], ['saree', 'Saree'], ['blouse', 'Blouse'], ['petticoat', 'Petticoat'], ['dupatta', 'Dupatta'],   /* women, Indian */
    ['shirt', 'Shirt'], ['tshirt', 'T-shirt'], ['trousers', 'Trousers'], ['jeans', 'Jeans'], ['shorts', 'Shorts'],           /* men, western */
    ['kurta', 'Kurta'], ['kurtaset', 'Kurta set'], ['dhoti', 'Dhoti'], ['veshti', 'Veshti'], ['lungi', 'Lungi']              /* men, Indian */
  ].map(function (a) { return { id: a[0], en: a[1] }; });

  var CSS = `
.cl { --tw: #ffffff; --tw2: #5f9fb8; --dc: #22577a; --is: 58px; --bh: 56px; width: 100%; max-width: 480px; margin: 0 auto; -webkit-user-select: none; user-select: none; -webkit-tap-highlight-color: transparent; }
.cl.iron { --tw2: #c98a6b; --dc: #8a3f1d; }
.cl button { font: inherit; cursor: pointer; }
.cl button:focus-visible, .cl input:focus-visible { outline: 3px solid #ffb703; outline-offset: 1px; }
.cl-frame { position: relative; border: 4px solid var(--dc); border-radius: 18px; overflow: hidden; background: #E3D7BF; color: #1b2430; display: flex; flex-direction: column; height: clamp(540px, calc(100svh - var(--cl-off, 196px)), 760px); }

.cl-cup { position: relative; flex: 0 0 auto; background: #4b2f1a; padding: 5px 6px 0; box-shadow: 0 5px 8px rgba(0,0,0,.35); z-index: 1; }
.cl-grid { background: linear-gradient(#6d4526, #5d3a1f) 0 0 / 100% var(--bh); display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); }
.cl-bin { touch-action: none; background: none; border: 0; border-bottom: 5px solid #a87442; padding: 3px 0 2px; color: #fff; text-align: center; min-width: 0; height: var(--bh); }
.cl .cl-bin { cursor: grab; }
.cl-bin svg { width: 40px; height: 34px; display: block; margin: 0 auto; pointer-events: none; filter: drop-shadow(0 2px 1px rgba(0,0,0,.4)); }
.cl-bin span { display: block; font-size: 11.5px; font-weight: 600; line-height: 13px; white-space: nowrap; margin: 0 -4px; pointer-events: none; }
.cl-bin.bump svg { animation: cl-bump .35s; }
@keyframes cl-bump { 50% { transform: translateY(9px); } }
.cl-away { position: absolute; inset: 0; display: none; align-items: center; justify-content: center; background: rgba(40,24,12,.72); color: #fff; font-size: 21px; font-weight: 800; border: 4px dashed rgba(255,255,255,.6); }
.cl.taking .cl-away { display: flex; }
.cl-away.over { background: rgba(31,138,76,.92); border-style: solid; }

.cl-banner { flex: 0 0 40px; display: flex; align-items: center; justify-content: space-between; gap: 8px; background: var(--dc); color: #fff; padding: 0 6px 0 12px; }
.cl-banner b { font-size: 19px; white-space: nowrap; }
.cl-undo { background: #fff; color: var(--dc); border: 0; border-radius: 14px; height: 30px; padding: 0 14px; font-size: 14px; font-weight: 800 !important; }

.cl-banner b { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.cl-share { flex: 0 0 auto; width: 40px; height: 34px; border: 0; background: none; color: #fff; padding: 0; display: grid; place-items: center; }
.cl-share[hidden] { display: none; }
.cl-share svg, .cl-dlg svg { width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.cl-dlg { width: min(440px, calc(100vw - 24px)); max-width: none; max-height: calc(100dvh - 24px); border: 0; border-radius: 18px; padding: 12px; background: #fff; color: #1b2430; font: 15px/1.4 var(--font-body, system-ui, sans-serif); }
.cl-dlg::backdrop { background: rgba(10,15,25,.65); }
.cl-dlg img { display: block; width: 100%; max-height: calc(100dvh - 230px); object-fit: contain; border: 1px solid #dde2ea; border-radius: 10px; background: #f4f6f9; -webkit-touch-callout: default; }
.cl-dlg p { margin: 8px 2px; text-align: center; color: #5b6676; font-size: 14px; }
.cl-dlg div { display: flex; gap: 8px; }
.cl-dlg button, .cl-dlg a { flex: 1; display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 46px; border: 0; border-radius: 12px; font: inherit; font-weight: 700; text-decoration: none; cursor: pointer; background: #e9edf3; color: #1b2430; }
.cl-dlg .go { background: #1f7a45; color: #fff; }
.cl-dlg [hidden] { display: none; }
.cl-dlg .pick { margin-bottom: 10px; } .cl-dlg .pick [aria-pressed=true] { background: #1b2430; color: #fff; }
.cl-floor { position: relative; flex: 1; min-height: 0; }
.cl-towel { position: absolute; left: 10px; right: 10px; top: 12px; bottom: 8px; border-radius: 6px; background-color: var(--tw);
  background-image: radial-gradient(rgba(60,70,90,.09) 1px, transparent 1.6px), linear-gradient(90deg, transparent 10px, var(--tw2) 10px 15px, transparent 15px 19px, var(--tw2) 19px 21px, transparent 21px calc(100% - 21px), var(--tw2) calc(100% - 21px) calc(100% - 19px), transparent calc(100% - 19px) calc(100% - 15px), var(--tw2) calc(100% - 15px) calc(100% - 10px), transparent calc(100% - 10px));
  background-size: 5px 5px, 100% 100%; box-shadow: 0 7px 14px rgba(0,0,0,.3); }
.cl-towel::before, .cl-towel::after { content: ""; position: absolute; top: 2px; bottom: 2px; width: 7px; background: repeating-linear-gradient(180deg, #fff 0 3px, rgba(0,0,0,.18) 3px 4px, transparent 4px 6px); }
.cl-towel::before { left: -7px; } .cl-towel::after { right: -7px; }
.cl-towel.over { box-shadow: 0 0 0 5px #2B9348, 0 7px 14px rgba(0,0,0,.3); }
.cl-empty { position: absolute; inset: 0; display: grid; place-items: end center; text-align: center; padding: 10px 34px 16px; font-size: 16px; font-weight: 700; color: var(--dc); pointer-events: none; }
.cl .cl-ci { position: absolute; width: var(--is); height: var(--is); transform: translate(-50%, -50%); touch-action: none; cursor: grab; background: none; border: 0; padding: 0; border-radius: 12px; }
.cl-ci svg { width: 100%; height: 100%; display: block; pointer-events: none; filter: drop-shadow(0 3px 2px rgba(0,0,0,.35)); }
.cl-ci.sel { background: rgba(255,255,255,.8); box-shadow: 0 0 0 3px var(--dc); z-index: 2; }
.cl-ci.pop { animation: cl-pop .35s; }
@keyframes cl-pop { 0% { transform: translate(-50%, -50%) scale(1.5); } 60% { transform: translate(-50%, -50%) scale(.92); } 100% { transform: translate(-50%, -50%) scale(1); } }
.cl-ci i { position: absolute; right: -4px; top: -4px; font-style: normal; font-size: 12px; font-weight: 800; line-height: 18px; padding: 0 5px; border-radius: 9px; background: #b3261e; color: #fff; border: 1.5px solid #fff; pointer-events: none; }

.cl-spec { position: absolute; left: 0; right: 0; bottom: 0; top: 0; pointer-events: none; opacity: 0; clip-path: inset(0 calc(100% - var(--ox)) 0 var(--ox)); transition: clip-path .22s ease-out, opacity .12s; z-index: 3; }
.cl-spec.on { opacity: 1; clip-path: inset(0); }
.cl-band { position: absolute; left: 0; right: 0; top: 0; height: 40px; background: var(--sp); box-shadow: 0 2px 6px rgba(0,0,0,.4); }
.cl-wash { position: absolute; left: 0; right: 0; top: 40px; bottom: 0; background: var(--sp); opacity: .42; }
.cl-mark { position: absolute; top: -3px; width: 18px; height: 46px; margin-left: -9px; border: 3px solid #fff; border-radius: 9px; box-shadow: 0 0 0 2px #1b2430, inset 0 0 0 1px rgba(0,0,0,.4); }
.cl-ghost { position: fixed; left: 0; top: 0; width: 92px; height: 92px; transform: translate(-50%, -50%); pointer-events: none; z-index: 1000; display: none; }
.cl-ghost svg { width: 100%; height: 100%; display: block; filter: drop-shadow(0 10px 7px rgba(0,0,0,.4)); }
.cl-ghost b { position: absolute; left: 50%; bottom: 100%; transform: translateX(-50%); white-space: nowrap; background: #1b2430; color: #fff; border-radius: 13px; padding: 3px 11px; font: 700 15px/20px var(--font-body, system-ui, sans-serif); }

.cl-acts { flex: 0 0 46px; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 0 8px 4px; }
.cl-btn { background: var(--dc); color: #fff; border: 0; border-radius: 12px; min-height: 40px; padding: 4px 14px; font-size: 15px; font-weight: 700 !important; white-space: nowrap; }
.cl-btn.alt { background: #fff; color: var(--dc); box-shadow: inset 0 0 0 2px var(--dc); }
.cl-sheet { position: absolute; left: 6px; right: 6px; bottom: 4px; z-index: 4; background: #fff; border-radius: 14px; padding: 8px 10px 10px; box-shadow: 0 -2px 14px rgba(0,0,0,.35); display: grid; gap: 8px; }
.cl-sheet p { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 14px; }
.cl-pic { flex: 0 0 46px; width: 46px; height: 46px; background: #eceff4; border-radius: 10px; } .cl-pic svg { width: 46px; height: 46px; display: block; padding: 3px; }
.cl-sheet p > span { flex: 1; min-width: 0; }
.cl-sheet p b { font-size: 16px; overflow-wrap: anywhere; }
.cl-sheet .cl-x { background: none; border: 0; width: 40px; height: 36px; font-size: 24px; line-height: 1; color: #1b2430; flex: 0 0 auto; }
.cl-sheet > div { display: flex; gap: 8px; flex-wrap: wrap; }
.cl .cl-sheet input[type=range] { -webkit-appearance: none; appearance: none; width: 100%; height: 34px; margin: 0; padding: 0; border: 1px solid #5b6676; border-radius: 10px; background: var(--sp); touch-action: none; }
.cl-sheet input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 18px; height: 40px; border: 3px solid #fff; border-radius: 9px; background: transparent; box-shadow: 0 0 0 2px #1b2430; }
.cl-sheet input[type=range]::-moz-range-thumb { width: 12px; height: 34px; border: 3px solid #fff; border-radius: 9px; background: transparent; box-shadow: 0 0 0 2px #1b2430; }

.cl-flow { flex: 0 0 auto; display: grid; grid-template-columns: 1fr 1fr; gap: 6px; padding: 5px 5px 6px; background: #fff; border-top: 1px solid rgba(0,0,0,.15); }
.cl-part { --pc: #22577a; --pb: #e3eff5; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 3px; }
.cl-part.i { --pc: #8a3f1d; --pb: #f8e9e1; }
.cl-part h3 { grid-column: 1 / -1; margin: 0; font-size: 13px; line-height: 16px; color: var(--pc); text-align: center; }
.cl-st { background: var(--pb); color: var(--pc); border: 2px solid transparent; border-radius: 10px; padding: 2px 0 4px; min-width: 0; min-height: 48px; text-align: center; }
.cl-st b { display: block; font-size: 20px; line-height: 22px; font-variant-numeric: tabular-nums; }
.cl-st span { display: block; font-size: 11px; font-weight: 600; line-height: 14px; letter-spacing: -.2px; }
.cl-st[aria-pressed=true] { background: var(--pc); color: #fff; }
.cl.taking .cl-st:not([aria-pressed=true]) { border: 2px dashed var(--pc); }
.cl .cl-st.over { background: #2B9348; color: #fff; border: 2px solid #1c6b33; }
.cl-hand { position: absolute; left: 12%; top: 60px; font-size: 50px; line-height: 1; z-index: 5; pointer-events: none; filter: drop-shadow(0 4px 4px rgba(0,0,0,.4)); animation: cl-hand 4s ease-in-out infinite; }
@keyframes cl-hand { 0% { transform: none; opacity: 0; } 10% { opacity: 1; } 45% { transform: translateY(190px); } 75% { transform: translate(190px, 190px); opacity: 1; } 88%, 100% { transform: translate(190px, 190px); opacity: 0; } }
@media (max-height: 760px) {
  .cl { --bh: 47px; } .cl-bin svg { height: 26px; } .cl-bin { padding-top: 2px; }
  .cl-frame { height: clamp(490px, calc(100svh - var(--cl-off, 172px)), 760px); }
  .cl-banner { flex-basis: 34px; } .cl-undo { height: 26px; } .cl-banner b { font-size: 17px; } .cl-band { height: 34px; } .cl-wash { top: 34px; } .cl-mark { height: 40px; }
  .cl-acts { flex-basis: 40px; } .cl-btn { min-height: 34px; }
  .cl-empty { font-size: 14px; }
}
@media (prefers-reduced-motion: reduce) { .cl * { animation: none !important; transition: none !important; } .cl-hand { display: none; } }
svg.g { stroke-linejoin: round; stroke-linecap: round; }
svg.g .f { fill: var(--cl); stroke: var(--cs); stroke-width: 1.8; }
svg.g .l { fill: none; stroke: var(--cs); stroke-width: 1.3; }
svg.g .t { fill: none; stroke: #c4902a; stroke-width: 2.4; }
`;
  function inject() {
    if (document.getElementById('cl-css')) return;
    var st = document.createElement('style'); st.id = 'cl-css'; st.textContent = CSS; document.head.appendChild(st);
  }

  /* ---------- where it is kept ---------- */
  function readLocal() { try { return JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch (e) { return []; } }
  var store = {
    all: readLocal,
    apply: function (puts, dels) {
      var gone = dels.concat(puts.map(function (r) { return r.id; }));
      var rows = readLocal().filter(function (r) { return gone.indexOf(r.id) < 0; }).concat(puts);
      try { localStorage.setItem(KEY, JSON.stringify(rows)); } catch (e) { }
    },
    today: function () { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  };
  function use(s) { store = s; }

  /* ---------- colour ---------- */
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
  function safe(h) { return /^#[0-9a-f]{6}$/i.test(h || '') ? h : CREAM; }
  function colorAt(f) {   /* f: 0 = left end of the spectrum, 1 = right end */
    var p = Math.max(0, Math.min(1, f)) * (STOPS.length - 1), i = Math.min(STOPS.length - 2, Math.floor(p)), a = rgb(STOPS[i][1]), b = rgb(STOPS[i + 1][1]);
    return '#' + a.map(function (v, k) { return ('0' + Math.round(v + (b[k] - v) * (p - i)).toString(16)).slice(-2); }).join('');
  }
  function dist(a, b) { a = rgb(a); b = rgb(b); return Math.pow(a[0] - b[0], 2) + Math.pow(a[1] - b[1], 2) + Math.pow(a[2] - b[2], 2); }
  function colorName(h) { h = safe(h); return STOPS.reduce(function (m, s) { return dist(h, s[1]) < dist(h, m[1]) ? s : m; })[0]; }
  function posOf(h) { var best = 0; h = safe(h); for (var i = 1; i <= 380; i++) if (dist(colorAt(i / 380), h) < dist(colorAt(best), h)) best = i / 380; return best; }
  var SPECTRUM = 'linear-gradient(90deg,' + STOPS.map(function (s) { return s[1]; }).join(',') + ')';

  /* ---------- small helpers ---------- */
  function by(list, id) { return list.filter(function (x) { return x.id === id; })[0]; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function nameOf(r) { return (by(ITEMS, r.item) || { en: 'Clothes' }).en; }
  function outline(hex) { var c = rgb(hex); return c[0] * .3 + c[1] * .59 + c[2] * .11 < 75 ? '#aab1bd' : '#3d3423'; }   /* light lines on dark cloth */
  function icon(item, hex) {
    hex = safe(hex);
    return '<svg class="g" viewBox="0 0 48 48" aria-hidden="true" style="--cl:' + hex + ';--cs:' + outline(hex) + '">' + (ART[item] || ART.other) + '</svg>';
  }
  function newId() { return 'cl-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function num(v) { return typeof v === 'number' && isFinite(v) ? clamp(v, 0, 1) : .5; }
  function rows() { return (store.all() || []).filter(function (r) { return r && r.id && by(STATES, r.state); }); }
  function inStage(id) { return rows().filter(function (r) { return r.state === id; }).sort(function (a, b) { return a.id < b.id ? -1 : 1; }); }
  function daysSince(r) { var n = Math.round((Date.parse(store.today()) - Date.parse(r.since)) / 864e5); return isFinite(n) && n > 0 ? n : 0; }
  function sinceText(r) { var n = daysSince(r); return n === 0 ? 'since today' : n === 1 ? 'since yesterday' : 'for ' + n + ' days'; }
  function isLate(r) { return /-out$/.test(r.state) && daysSince(r) >= LATE; }

  /* Where a garment comes to rest. Garments of one type gather, overlapping a little, next to the ones already there; the first of its
     type lies where it was let go. Either way it keeps off the other types while there is room.
     sx, sy: how much of the towel one garment covers. */
  function restSpot(item, x, y, others, sx, sy) {
    var same = others.filter(function (r) { return r.item === item; }), rest = others.filter(function (r) { return r.item !== item; });
    var gap = function (list, px, py) { return list.reduce(function (m, r) { return Math.min(m, Math.hypot((num(r.x) - px) / sx, (num(r.y) - py) / sy)); }, 9); };
    if (same.length) {   /* aim for the middle of the group */
      x = same.reduce(function (t, r) { return t + num(r.x); }, 0) / same.length; y = same.reduce(function (t, r) { return t + num(r.y); }, 0) / same.length;
    }
    var best = null, low = 1e9, apart = same.length ? .9 : 1.15;
    for (var i = -1; i <= 32; i++) for (var j = 0; j <= 20; j++) {
      var px = i < 0 ? clamp(x, .12, .88) : .12 + .76 * i / 32, py = i < 0 ? clamp(y, .16, .84) : .16 + .68 * j / 20;
      var cost = Math.hypot((px - x) / sx, (py - y) / sy) + 9 * Math.max(0, apart - gap(rest, px, py)) + 14 * Math.max(0, .55 - gap(same, px, py));
      if (same.length) cost += 4 * Math.max(0, gap(same, px, py) - .7);
      if (cost < low - 1e-9) { low = cost; best = { x: px, y: py }; }
    }
    return best;
  }
  function round(v) { return Math.round(v * 1000) / 1000; }
  function save(puts, dels) {   /* saves, and returns what would undo it */
    var before = rows(), undo = { puts: [], dels: [] };
    puts.forEach(function (r) { var b = by(before, r.id); if (b) undo.puts.push(JSON.parse(JSON.stringify(b))); else undo.dels.push(r.id); });
    dels.forEach(function (id) { var b = by(before, id); if (b) undo.puts.push(JSON.parse(JSON.stringify(b))); });
    store.apply(puts, dels);
    return undo;
  }
  function withChange(r, o) { var n = JSON.parse(JSON.stringify(r)); Object.keys(o).forEach(function (k) { n[k] = o[k]; }); return n; }

  /* ---------- the picture to share ---------- */
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function dateWords(s) { var a = s.split('-').map(Number), d = new Date(Date.UTC(a[0], a[1] - 1, a[2])); return DAYS[d.getUTCDay()] + ' ' + a[2] + ' ' + MONTHS[a[1] - 1] + ' ' + a[0]; }
  function pictureTitle(st) { return st === 'wash-out' ? 'Given for wash' : st === 'iron-out' ? 'Given for ironing' : by(STATES, st).en; }
  /* One stage as a drawing, 1080 wide and as tall as it needs, with a heading for each day when clothes went on different days.
     Everything is written into it, since a picture cannot see the page's styles. */
  function pictureSVG(st, list) {
    var W = 1080, COLS = 3, CW = 332, CH = 232, y = 226, body = '', c = by(STATES, st).part === 'Wash' ? '#22577a' : '#8a3f1d';
    var text = function (x, ty, size, weight, fill, t, anchor) { return '<text x="' + x + '" y="' + ty + '" font-size="' + size + '" font-weight="' + weight + '" fill="' + fill + '" text-anchor="' + (anchor || 'start') + '">' + esc(t) + '</text>'; };
    var garment = function (r, x, gy, size) {
      var hex = safe(r.color), art = (ART[r.item] || ART.other).replace(/class="f"/g, 'fill="' + hex + '" stroke="' + outline(hex) + '" stroke-width="1.8"').replace(/class="l"/g, 'fill="none" stroke="' + outline(hex) + '" stroke-width="1.3"').replace(/class="t"/g, 'fill="none" stroke="#c4902a" stroke-width="2.4"');
      return '<g transform="translate(' + x + ' ' + gy + ') scale(' + size / 48 + ')">' + art + '</g>';
    };
    var days = list.map(function (r) { return r.since; }).filter(function (d, i, all) { return all.indexOf(d) === i; }).sort().reverse(), out = /-out$/.test(st);
    days = out ? days : [store.today()];
    days.forEach(function (day) {
      var these = out ? list.filter(function (r) { return r.since === day; }) : list;
      var groups = ITEMS.map(function (i) { return { name: i.en, list: these.filter(function (r) { return r.item === i.id; }) }; }).filter(function (g) { return g.list.length; });
      if (days.length > 1) { body += text(48, y + 34, 36, 700, c, dateWords(day)) + text(1032, y + 34, 36, 700, c, String(these.length), 'end'); y += 54; }
      var h = Math.ceil(groups.length / COLS) * CH + 24;
      body += '<rect x="24" y="' + y + '" width="1032" height="' + h + '" rx="26" fill="#fff"/>';
      groups.forEach(function (g, i) {
        var x0 = 42 + (i % COLS) * CW, y0 = y + 22 + Math.floor(i / COLS) * CH, n = g.list.length, size = 136, step = n > 1 ? Math.min(80, (CW - 24 - size) / (n - 1)) : 0, left = x0 + (CW - size - step * (n - 1)) / 2;
        g.list.forEach(function (r, k) { body += garment(r, left + k * step, y0, size); });
        body += text(x0 + CW / 2, y0 + 184, 40, 700, '#1b2430', n + ' × ' + g.name, 'middle');
      });
      y += h + 24;
    });
    return { w: W, h: y, svg: '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + y + '" viewBox="0 0 ' + W + ' ' + y + '" font-family="-apple-system, Roboto, \'Segoe UI\', \'Helvetica Neue\', Arial, sans-serif" stroke-linejoin="round" stroke-linecap="round"><rect width="' + W + '" height="' + y + '" fill="#e8ecf2"/><rect width="' + W + '" height="196" fill="' + c + '"/>' +
      text(48, 96, 68, 700, '#fff', pictureTitle(st)) + text(48, 154, 38, 500, '#fff', dateWords(days.length > 1 ? store.today() : days[0])) + text(1032, 130, 104, 700, '#fff', String(list.length), 'end') + body + '</svg>' };
  }
  /* -> Promise of a PNG file */
  function drawPicture(st, list) {
    return new Promise(function (ok, no) {
      var p = pictureSVG(st, list), img = new Image();
      img.onerror = function () { no(new Error('picture')); };
      img.onload = function () {
        var c = document.createElement('canvas'); c.width = p.w; c.height = p.h; c.getContext('2d').drawImage(img, 0, 0);
        c.toBlob(function (b) { if (b) ok(new File([b], pictureTitle(st).toLowerCase().replace(/ /g, '-') + '-' + store.today() + '.png', { type: 'image/png' })); else no(new Error('picture')); }, 'image/png');
      };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(p.svg);
    });
  }
  var SHAREICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M7.5 7L12 3L16.5 7M5 12V20H19V12"/></svg>';
  /* The picture is shown first and shared on a second tap: phones only open the share menu straight from a tap, with the file ready.
     When clothes that are out went on different days, it starts with the latest handover and offers everything still out. */
  function sharePicture(st) {
    var all = inStage(st); if (!all.length) return;
    var last = all.reduce(function (m, r) { return r.since > m ? r.since : m; }, ''), latest = /-out$/.test(st) ? all.filter(function (r) { return r.since === last; }) : all;
    var d = document.createElement('dialog'), file = null, url = '', turn = 0;
    d.className = 'cl-dlg'; d.setAttribute('aria-label', 'Picture to share: ' + pictureTitle(st));
    d.innerHTML = (latest.length < all.length ? '<div class="pick"><button type="button" data-p="latest" aria-pressed="true">' + (last === store.today() ? 'Given today' : 'Last given') + ' (' + latest.length + ')</button><button type="button" data-p="all" aria-pressed="false">All still out (' + all.length + ')</button></div>' : '') +
      '<img alt=""><p></p><div><button type="button" data-x="1">Close</button><button type="button" class="go" data-s="1">' + SHAREICON + 'Share</button><a class="go">Save picture</a></div>';
    var img = d.querySelector('img'), note = d.querySelector('p'), go = d.querySelector('[data-s]'), saveLink = d.querySelector('a');
    function show(list) {
      var mine = ++turn; file = null;
      return drawPicture(st, list).then(function (f) {
        if (mine !== turn) return;
        var can = false; try { can = !!(navigator.share && navigator.canShare && navigator.canShare({ files: [f] })); } catch (e) { }
        if (url) URL.revokeObjectURL(url);
        file = f; url = URL.createObjectURL(f); img.src = url; img.alt = pictureTitle(st) + ', ' + list.length + (list.length === 1 ? ' garment' : ' garments');
        go.hidden = !can; saveLink.hidden = can; saveLink.href = url; saveLink.download = f.name;
        note.textContent = can ? 'Tap Share, then choose WhatsApp.' : 'Save the picture, then attach it in WhatsApp.';
      });
    }
    d.addEventListener('close', function () { d.remove(); if (url) URL.revokeObjectURL(url); });
    d.addEventListener('click', function (e) {
      if (e.target === d || e.target.closest('[data-x]')) return d.close();
      var p = e.target.closest('[data-p]');
      if (p) { d.querySelectorAll('[data-p]').forEach(function (b) { b.setAttribute('aria-pressed', b === p); }); return show(p.dataset.p === 'all' ? all : latest); }
      if (e.target.closest('[data-s]') && file) navigator.share({ files: [file] }).then(function () { d.close(); }, function (err) {
        if (err && err.name === 'AbortError') return;   /* the person closed the share menu */
        note.textContent = 'Sharing is not allowed here. Press and hold the picture to save or send it.';
      });
    });
    show(latest).then(function () { document.body.appendChild(d); d.showModal(); }, function () { console.error('Clothes: the picture could not be made'); });
  }

  /* ---------- the scene ---------- */
  function mount(host) {
    inject();
    var stage = null, sel = null, undo = null, dragging = false, stale = false, pop = null, given = '';
    var ghost = document.querySelector('.cl-ghost');
    if (!ghost) { ghost = document.createElement('div'); ghost.className = 'cl-ghost'; document.body.appendChild(ghost); }
    function hinted() { try { return localStorage.getItem(HINT) === '1'; } catch (e) { return false; } }
    function setHinted() { try { localStorage.setItem(HINT, '1'); } catch (e) { } var h = host.querySelector('.cl-hand'); if (h) h.remove(); }
    function vib(ms) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { } }

    host.innerHTML = '<div class="cl" style="--sp:' + SPECTRUM + '"><div class="cl-frame">' +
      '<div class="cl-cup"><div class="cl-grid">' + ITEMS.map(function (i) {
        return '<button type="button" class="cl-bin" data-item="' + i.id + '" aria-label="' + i.en + ': drag onto the towel">' + icon(i.id, CREAM) + '<span>' + i.en + '</span></button>';
      }).join('') + '</div><div class="cl-away">Put away in the cupboard</div></div>' +
      '<div class="cl-floor" style="display:flex;flex-direction:column"><div class="cl-banner"><b></b><button type="button" class="cl-undo" data-cl="undo">Undo</button><button type="button" class="cl-share" data-cl="share" aria-label="Share this stage as a picture" title="Share this stage as a picture">' + SHAREICON + '</button></div>' +
      '<div class="cl-floor"><div class="cl-towel"><div class="cl-empty"></div><div class="cl-items"></div></div><div class="cl-sheetbox"></div></div>' +
      '<div class="cl-spec"><div class="cl-band"><div class="cl-mark"></div></div><div class="cl-wash"></div></div></div>' +
      '<div class="cl-acts"></div><div class="cl-flow">' + ['Wash', 'Ironing'].map(function (p) {
        return '<div class="cl-part' + (p === 'Wash' ? '' : ' i') + '"><h3>' + p + '</h3>' + STATES.filter(function (s) { return s.part === p; }).map(function (s) {
          return '<button type="button" class="cl-st" data-cl="stage" data-v="' + s.id + '"><b></b><span>' + s.short + '</span></button>';
        }).join('') + '</div>';
      }).join('') + '</div>' + (hinted() ? '' : '<div class="cl-hand" aria-hidden="true">👆</div>') + '</div></div>';
    var q = function (c) { return host.querySelector(c); };
    var root = q('.cl'), cup = q('.cl-cup'), away = q('.cl-away'), towel = q('.cl-towel'), itemsEl = q('.cl-items'), spec = q('.cl-spec'), band = q('.cl-band'), mark = q('.cl-mark'),
      sheet = q('.cl-sheetbox'), acts = q('.cl-acts'), chips = [].slice.call(host.querySelectorAll('.cl-st'));

    function inside(el, x, y) { var r = el.getBoundingClientRect(); return r.width > 0 && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }
    function frac(x, y) { var r = towel.getBoundingClientRect(); return { x: clamp((x - r.left) / r.width, .12, .88), y: clamp((y - r.top) / r.height, .16, .84) }; }
    function spot(item, x, y, others) {
      var r = towel.getBoundingClientRect(), s = parseFloat(root.style.getPropertyValue('--is')) || 58;
      var p = restSpot(item, x, y, others, s / (r.width || 340), s / (r.height || 240));
      return { x: round(p.x), y: round(p.y) };
    }
    /* Follow one finger until it lifts. h.start, h.move(x, y, dx, dy), h.end(moved, x, y, cancelled) */
    function follow(ev, h) {
      if (dragging || ev.button) return;
      var el = ev.currentTarget, id = ev.pointerId, sx = ev.clientX, sy = ev.clientY, lx = sx, ly = sy, moved = false;
      try { el.setPointerCapture(id); } catch (e) { }
      dragging = true;
      function move(e) {
        if (e.pointerId !== id) return;
        if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) > 8) { moved = true; setHinted(); ghost.style.display = 'block'; vib(12); h.start(); }
        if (moved) { ghost.style.left = e.clientX + 'px'; ghost.style.top = (e.clientY - LIFT) + 'px'; h.move(e.clientX, e.clientY, e.clientX - lx, e.clientY - ly, e.clientY - sy); }
        lx = e.clientX; ly = e.clientY;
      }
      function up(e) {
        if (e.pointerId !== id) return;
        el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
        ghost.style.display = 'none'; dragging = false;
        h.end(moved, e.clientX, e.clientY, e.type === 'pointercancel');
        if (stale) { stale = false; render(); }
      }
      el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    }

    /* From the cupboard: the spectrum opens on the way down */
    function addNew(item, hex, x, y) {
      var p = spot(item, x, y, inStage(stage)), r = { id: newId(), item: item, color: hex, state: stage, since: store.today(), x: p.x, y: p.y };
      undo = save([r], []); pop = r.id; sel = null; vib(20); render();
    }
    host.querySelectorAll('.cl-bin').forEach(function (bin) {
      var item = bin.dataset.item;
      bin.addEventListener('pointerdown', function (ev) {
        var hex = CREAM, side = 0, sliding = false, open = false;
        follow(ev, {
          start: function () { sel = null; sheet.innerHTML = ''; ghost.innerHTML = icon(item, hex) + '<b></b>'; },
          move: function (x, y, dx, dy, down) {
            var b = band.getBoundingClientRect(), f = (x - b.left - 10) / (b.width - 20);
            if (!open && down > 22) { open = true; spec.style.setProperty('--ox', clamp(x - b.left, 0, b.width) + 'px'); void spec.offsetWidth; spec.classList.add('on'); }
            /* A finger coming down is never perfectly straight: only a move that is mostly sideways starts choosing a colour. */
            if (open && !sliding) { side = Math.abs(dx) > Math.abs(dy) ? side + dx : side * .7; if (Math.abs(side) > 11) sliding = true; }
            if (sliding) hex = colorAt(f);
            mark.style.left = (10 + (sliding ? clamp(f, 0, 1) : posOf(CREAM)) * (b.width - 20)) + 'px';
            ghost.firstChild.outerHTML = icon(item, hex);
            ghost.lastChild.textContent = open ? colorName(hex) : by(ITEMS, item).en;
            towel.classList.toggle('over', !inside(cup, x, y - LIFT) && inside(root, x, y - LIFT));
          },
          end: function (moved, x, y, cancelled) {
            var ok = towel.classList.contains('over'); towel.classList.remove('over'); spec.classList.remove('on');
            if (!moved) { bin.classList.remove('bump'); void bin.offsetWidth; bin.classList.add('bump'); return; }
            if (ok && !cancelled) { var p = frac(x, y - LIFT); addNew(item, hex, p.x, p.y); }
          }
        });
      });
      bin.addEventListener('click', function (e) { if (e.detail === 0) addNew(item, CREAM, .5, .5); });   /* keyboard and screen readers */
    });

    /* On the towel: to a stage, back to the cupboard, or somewhere else on the towel */
    function moveTo(list, to) {
      if (to === '') { undo = save([], list.map(function (r) { return r.id; })); }
      else {
        var taken = inStage(to), empty = !taken.length;   /* an empty towel gets them just as they lay */
        undo = save(list.map(function (r) {
          var p = empty ? { x: num(r.x), y: num(r.y) } : spot(r.item, num(r.x), num(r.y), taken), n = withChange(r, { state: to, since: store.today(), x: p.x, y: p.y });
          taken.push(n); return n;
        }), []);
      }
      given = /-out$/.test(to) ? to : ''; sel = null; vib(20); render();
    }
    function grab(ev, r) {
      var target = null;
      follow(ev, {
        start: function () { sel = null; sheet.innerHTML = ''; root.classList.add('taking'); var el = ev.target.closest('.cl-ci'); if (el) el.style.opacity = '.25'; ghost.innerHTML = icon(r.item, r.color) + '<b>' + esc(nameOf(r)) + '</b>'; },
        move: function (x, y) {
          target = chips.filter(function (c) { return inside(c, x, y) && c.dataset.v !== stage; })[0] || (inside(away, x, y - LIFT) ? away : inside(towel, x, y - LIFT) ? towel : null);
          chips.concat([away, towel]).forEach(function (c) { c.classList.toggle('over', c === target); });
        },
        end: function (moved, x, y, cancelled) {
          root.classList.remove('taking'); chips.concat([away, towel]).forEach(function (c) { c.classList.remove('over'); });
          if (!moved) { sel = sel === r.id ? null : r.id; return render(); }
          if (cancelled || !target || !by(rows(), r.id)) return render();
          if (target === away) return moveTo([r], '');
          if (target === towel) { var p = frac(x, y - LIFT); save([withChange(r, { x: round(p.x), y: round(p.y) })], []); return render(); }
          moveTo([r], target.dataset.v);
        }
      });
    }

    function renderSheet() {
      var r = sel && by(rows(), sel);
      if (!r) { sheet.innerHTML = ''; return; }
      var s = by(STATES, r.state);
      sheet.innerHTML = '<div class="cl-sheet"><p><i class="cl-pic">' + icon(r.item, r.color) + '</i><span><b>' + esc(nameOf(r)) + '</b> · <span class="cl-cn">' + colorName(r.color) + '</span> · ' + sinceText(r) + '</span><button type="button" class="cl-x" data-cl="close" aria-label="Close">×</button></p>' +
        '<input type="range" class="cl-range" min="0" max="1000" value="' + Math.round(posOf(r.color) * 1000) + '" aria-label="Colour" aria-valuetext="' + colorName(r.color) + '">' +
        '<div><button type="button" class="cl-btn" data-cl="one" data-v="' + s.next + '">' + s.one + '</button>' + (s.next ? '<button type="button" class="cl-btn alt" data-cl="one" data-v="">Put away</button>' : '') + '</div></div>';
    }
    function render() {
      if (dragging) { stale = true; return; }
      if (!stage) stage = (STATES.filter(function (s) { return inStage(s.id).length; })[0] || STATES[0]).id;
      var s = by(STATES, stage), list = inStage(stage), n = list.length;
      if (sel && !by(list, sel)) sel = null;
      root.classList.toggle('iron', s.part === 'Ironing');
      root.style.setProperty('--is', (n > 20 ? 42 : n > 12 ? 50 : 58) + 'px');
      q('.cl-banner b').textContent = s.en;
      q('.cl-undo').hidden = !undo;
      q('.cl-share').hidden = !n;
      q('.cl-empty').textContent = n ? '' : 'Drag clothes down onto the towel. Slide left or right on the way to choose the colour.';
      itemsEl.innerHTML = list.map(function (r) {
        return '<button type="button" class="cl-ci' + (r.id === sel ? ' sel' : '') + (r.id === pop ? ' pop' : '') + '" data-id="' + esc(r.id) + '" style="left:' + num(r.x) * 100 + '%;top:' + num(r.y) * 100 + '%" aria-label="' + esc(nameOf(r)) + ', ' + colorName(r.color) + ', ' + sinceText(r) + '">' + icon(r.item, r.color) + (isLate(r) ? '<i>' + daysSince(r) + 'd</i>' : '') + '</button>';
      }).join('');
      pop = null;
      acts.innerHTML = n ? '<button type="button" class="cl-btn" data-cl="all" data-v="' + s.next + '">' + (n > 1 ? 'All ' + n + ': ' + s.go : s.one) + '</button>' +
        (stage === 'wash-back' ? '<button type="button" class="cl-btn alt" data-cl="all" data-v="">' + (n > 1 ? 'Put all away' : 'Put away') + '</button>' : '') :
        given && inStage(given).length ? '<button type="button" class="cl-btn" data-cl="share" data-v="' + given + '">Share what was ' + (given === 'wash-out' ? 'given for wash' : 'given for ironing') + '</button>' : '';
      chips.forEach(function (c) {
        var st = by(STATES, c.dataset.v), k = inStage(st.id).length;
        c.firstChild.textContent = k; c.setAttribute('aria-pressed', st.id === stage); c.setAttribute('aria-label', st.en + ': ' + k);
      });
      renderSheet();
    }

    itemsEl.addEventListener('pointerdown', function (ev) {
      var el = ev.target.closest('.cl-ci'), r = el && by(rows(), el.dataset.id); if (!r) return;
      grab({ currentTarget: itemsEl, target: el, pointerId: ev.pointerId, clientX: ev.clientX, clientY: ev.clientY, button: ev.button }, r);
    });
    towel.addEventListener('click', function (e) {
      var el = e.target.closest('.cl-ci');
      if (el && e.detail === 0) { sel = sel === el.dataset.id ? null : el.dataset.id; render(); }
    });
    host.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cl]'); if (!b) return;
      var a = b.dataset.cl, v = b.dataset.v;
      if (a === 'stage') { stage = v; sel = null; undo = null; given = ''; render(); }
      else if (a === 'share') sharePicture(v || stage);
      else if (a === 'close') { sel = null; render(); }
      else if (a === 'undo' && undo) { var u = undo; undo = null; given = ''; store.apply(u.puts, u.dels); render(); }
      else if (a === 'all') moveTo(inStage(stage), v);
      else if (a === 'one') { var r = by(rows(), sel); if (r) moveTo([r], v); }
    });
    host.addEventListener('input', function (e) {   /* show the colour while sliding; save it on letting go */
      if (!e.target.classList.contains('cl-range')) return;
      var hex = colorAt(e.target.value / 1000), r = by(rows(), sel), el = itemsEl.querySelector('.sel'); if (!r || !el) return;
      el.querySelector('svg').outerHTML = icon(r.item, hex); sheet.querySelector('.cl-pic').innerHTML = icon(r.item, hex); sheet.querySelector('.cl-cn').textContent = colorName(hex); e.target.setAttribute('aria-valuetext', colorName(hex));
    });
    host.addEventListener('change', function (e) {
      var r = by(rows(), sel); if (!r) return;
      if (!e.target.classList.contains('cl-range')) return;
      undo = save([withChange(r, { color: colorAt(e.target.value / 1000) })], []);
      q('.cl-undo').hidden = false;
    });
    render();
    return { render: render };
  }

  /* Stages that have clothes in them, for a read-only list (the phone screen). */
  function summary() {
    inject();
    return STATES.map(function (s) { var l = inStage(s.id); return { id: s.id, en: s.en, n: l.length, icon: l.length ? icon(l[0].item, l[0].color) : '' }; }).filter(function (s) { return s.n; });
  }

  global.Clothes = { STATES: STATES, ITEMS: ITEMS, use: use, mount: mount, summary: summary, icon: icon, colorAt: colorAt, colorName: colorName, posOf: posOf };
})(window);
