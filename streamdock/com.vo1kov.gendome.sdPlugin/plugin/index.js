// VO1KOV Gendome — зарядная станция Gendome на кнопках Mirabox Stream Dock.
// Данные и команды идут через приложение Gendome Flick на этом ПК (локальный API).
// Без зависимостей: работает на встроенном в Stream Dock Node 20.
'use strict';

const net = require('net');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

// ---------- лог ----------
const LOG = path.join(__dirname, 'log.txt');
function log(...a) {
  try {
    if (fs.existsSync(LOG) && fs.statSync(LOG).size > 200_000) fs.writeFileSync(LOG, '');
    fs.appendFileSync(LOG, new Date().toISOString() + ' ' + a.map(String).join(' ') + '\n');
  } catch {}
}
process.on('uncaughtException', (e) => log('uncaught', e && e.stack));
process.on('unhandledRejection', (e) => log('unhandled', e && e.stack));

function arg(name) {
  const i = process.argv.indexOf('-' + name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}
const PORT = Number(arg('port'));
const PLUGIN_UUID = arg('pluginUUID');
const REGISTER_EVENT = arg('registerEvent');

// ---------- языки ----------
function appLang() {
  try { return String(JSON.parse(arg('info') || '{}').application.language || 'en'); } catch { return 'en'; }
}
const I18N = {
  en: { soc: 'CHARGE', in: 'INPUT', out: 'OUTPUT', ac: 'AC 220V', dc: 'DC', acin: 'GRID', light: 'LIGHT', screen: 'SCREEN', charge: 'CHARGING', on: 'ON', off: 'OFF', again: 'AGAIN', noapp: 'open Flick', offline: 'offline', login: 'sign in', d: 'd', h: 'h', m: 'm', w: 'W', kw: 'kW', full: 'full', err: 'error' },
  ru: { soc: 'ЗАРЯД', in: 'ВХОД', out: 'ВЫХОД', ac: 'AC 220В', dc: 'DC', acin: 'СЕТЬ', light: 'ПОДСВЕТКА', screen: 'ЭКРАН', charge: 'ЗАРЯДКА', on: 'ВКЛ', off: 'ВЫКЛ', again: 'ЕЩЁ РАЗ', noapp: 'открой Flick', offline: 'не на связи', login: 'нужен вход', d: 'д', h: 'ч', m: 'м', w: 'Вт', kw: 'кВт', full: 'полная', err: 'ошибка' },
  uk: { soc: 'ЗАРЯД', in: 'ВХІД', out: 'ВИХІД', ac: 'AC 220В', dc: 'DC', acin: 'МЕРЕЖА', light: 'ПІДСВІТКА', screen: 'ЕКРАН', charge: 'ЗАРЯДКА', on: 'УВІМК', off: 'ВИМК', again: 'ЩЕ РАЗ', noapp: 'відкрий Flick', offline: 'не на звʼязку', login: 'потрібен вхід', d: 'д', h: 'г', m: 'хв', w: 'Вт', kw: 'кВт', full: 'повна', err: 'помилка' },
  pl: { soc: 'BATERIA', in: 'WEJŚCIE', out: 'WYJŚCIE', ac: 'AC 230V', dc: 'DC', acin: 'SIEĆ', light: 'ŚWIATŁO', screen: 'EKRAN', charge: 'ŁADOWANIE', on: 'WŁ', off: 'WYŁ', again: 'JESZCZE', noapp: 'otwórz Flick', offline: 'offline', login: 'zaloguj', d: 'd', h: 'h', m: 'm', w: 'W', kw: 'kW', full: 'pełna', err: 'błąd' },
  es: { soc: 'CARGA', in: 'ENTRADA', out: 'SALIDA', ac: 'AC 230V', dc: 'DC', acin: 'RED', light: 'LUCES', screen: 'PANTALLA', charge: 'CARGAR', on: 'SÍ', off: 'NO', again: 'OTRA VEZ', noapp: 'abre Flick', offline: 'sin conexión', login: 'inicia sesión', d: 'd', h: 'h', m: 'm', w: 'W', kw: 'kW', full: 'llena', err: 'error' },
  it: { soc: 'CARICA', in: 'INGRESSO', out: 'USCITA', ac: 'AC 230V', dc: 'DC', acin: 'RETE', light: 'LUCI', screen: 'SCHERMO', charge: 'RICARICA', on: 'ON', off: 'OFF', again: 'ANCORA', noapp: 'apri Flick', offline: 'offline', login: 'accedi', d: 'g', h: 'h', m: 'm', w: 'W', kw: 'kW', full: 'piena', err: 'errore' },
  de: { soc: 'AKKU', in: 'EINGANG', out: 'AUSGANG', ac: 'AC 230V', dc: 'DC', acin: 'NETZ', light: 'LICHT', screen: 'DISPLAY', charge: 'LADEN', on: 'AN', off: 'AUS', again: 'NOCHMAL', noapp: 'Flick öffnen', offline: 'offline', login: 'anmelden', d: 'T', h: 'h', m: 'm', w: 'W', kw: 'kW', full: 'voll', err: 'Fehler' },
  fr: { soc: 'CHARGE', in: 'ENTRÉE', out: 'SORTIE', ac: 'AC 230V', dc: 'DC', acin: 'SECTEUR', light: 'LUMIÈRE', screen: 'ÉCRAN', charge: 'RECHARGE', on: 'ON', off: 'OFF', again: 'ENCORE', noapp: 'ouvrir Flick', offline: 'hors ligne', login: 'connexion', d: 'j', h: 'h', m: 'm', w: 'W', kw: 'kW', full: 'pleine', err: 'erreur' },
  zh: { soc: '电量', in: '输入', out: '输出', ac: 'AC 输出', dc: 'DC', acin: '市电', light: '灯光', screen: '屏幕', charge: '充电', on: '开', off: '关', again: '再按一次', noapp: '打开 Flick', offline: '离线', login: '需要登录', d: '天', h: '时', m: '分', w: 'W', kw: 'kW', full: '已满', err: '错误' },
  ja: { soc: '残量', in: '入力', out: '出力', ac: 'AC 出力', dc: 'DC', acin: '商用電源', light: 'ライト', screen: '画面', charge: '充電', on: 'オン', off: 'オフ', again: 'もう一度', noapp: 'Flickを開く', offline: 'オフライン', login: 'ログイン', d: '日', h: '時', m: '分', w: 'W', kw: 'kW', full: '満充電', err: 'エラー' },
  ko: { soc: '잔량', in: '입력', out: '출력', ac: 'AC 출력', dc: 'DC', acin: '전력망', light: '조명', screen: '화면', charge: '충전', on: '켜짐', off: '꺼짐', again: '한 번 더', noapp: 'Flick 열기', offline: '오프라인', login: '로그인', d: '일', h: '시', m: '분', w: 'W', kw: 'kW', full: '완충', err: '오류' },
};
function pickLang(code) {
  const c = String(code || '').toLowerCase();
  if (c.startsWith('uk')) return I18N.uk;
  if (c.startsWith('ru') || c.startsWith('be')) return I18N.ru;
  for (const k of ['pl', 'es', 'it', 'de', 'fr', 'zh', 'ja', 'ko']) if (c.startsWith(k)) return I18N[k];
  return I18N.en;
}
let T = pickLang(appLang());
const CJK = () => T === I18N.zh || T === I18N.ja || T === I18N.ko;

// ---------- минимальный WebSocket-клиент ----------
class WS {
  constructor(port, onOpen, onMessage, onClose) {
    this.buf = Buffer.alloc(0);
    this.open = false;
    const key = crypto.randomBytes(16).toString('base64');
    this.sock = net.connect(port, '127.0.0.1', () => {
      this.sock.write(
        `GET / HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n` +
          `Sec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`,
      );
    });
    this.sock.on('data', (d) => {
      this.buf = Buffer.concat([this.buf, d]);
      if (!this.open) {
        const end = this.buf.indexOf('\r\n\r\n');
        if (end < 0) return;
        this.buf = this.buf.subarray(end + 4);
        this.open = true;
        onOpen();
      }
      this.parse(onMessage);
    });
    this.sock.on('close', onClose);
    this.sock.on('error', (e) => log('ws error', e.message));
    this.frag = [];
  }
  parse(onMessage) {
    for (;;) {
      const b = this.buf;
      if (b.length < 2) return;
      const fin = b[0] & 0x80, op = b[0] & 0x0f;
      let len = b[1] & 0x7f, off = 2;
      if (len === 126) { if (b.length < 4) return; len = b.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (b.length < 10) return; len = Number(b.readBigUInt64BE(2)); off = 10; }
      const masked = b[1] & 0x80;
      let mask;
      if (masked) { if (b.length < off + 4) return; mask = b.subarray(off, off + 4); off += 4; }
      if (b.length < off + len) return;
      let payload = Buffer.from(b.subarray(off, off + len));
      if (masked) for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i & 3];
      this.buf = b.subarray(off + len);
      if (op === 0x8) { this.sock.end(); return; }
      if (op === 0x9) { this.frame(0xA, payload); continue; }
      if (op === 0x1 || op === 0x0) {
        this.frag.push(payload);
        if (fin) { const msg = Buffer.concat(this.frag).toString('utf8'); this.frag = []; onMessage(msg); }
      }
    }
  }
  frame(op, data) {
    const len = data.length;
    let head;
    if (len < 126) { head = Buffer.alloc(2); head[1] = 0x80 | len; }
    else if (len < 65536) { head = Buffer.alloc(4); head[1] = 0x80 | 126; head.writeUInt16BE(len, 2); }
    else { head = Buffer.alloc(10); head[1] = 0x80 | 127; head.writeBigUInt64BE(BigInt(len), 2); }
    head[0] = 0x80 | op;
    const mask = crypto.randomBytes(4);
    const out = Buffer.from(data);
    for (let i = 0; i < out.length; i++) out[i] ^= mask[i & 3];
    this.sock.write(Buffer.concat([head, mask, out]));
  }
  send(obj) { if (this.open) this.frame(0x1, Buffer.from(JSON.stringify(obj), 'utf8')); }
}

// ---------- Gendome Flick: адрес и ключ ----------
const APP_DIR = path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), 'com.sergvo1kov.gendome-flick');
function apiBase() {
  let port = 47123;
  try { port = Number(JSON.parse(fs.readFileSync(path.join(APP_DIR, 'settings.json'), 'utf8')).apiPort) || port; } catch {}
  return `http://127.0.0.1:${port}`;
}
function apiToken() {
  try { return fs.readFileSync(path.join(APP_DIR, 'api-token.txt'), 'utf8').trim(); } catch { return ''; }
}

// ---------- данные ----------
const state = { s: null, at: 0, error: null };
let fetching = null;
async function fetchSummary(force) {
  if (fetching) return fetching;
  if (!force && state.at && Date.now() - state.at < 10_000) return;
  fetching = (async () => {
    try {
      const res = await fetch(apiBase() + '/api/summary', { signal: AbortSignal.timeout(4000) });
      if (!res.ok) { state.error = 'noapp'; return; }
      const j = await res.json();
      if (!j.loggedIn) { state.error = 'login'; state.s = null; return; }
      state.s = j.soc == null ? null : j;
      state.error = j.soc == null ? 'login' : null;
      state.at = Date.now();
    } catch { state.error = 'noapp'; }
  })();
  try { await fetching; } finally { fetching = null; }
}

async function post(pathname, body) {
  try {
    const res = await fetch(apiBase() + pathname, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Gendome-Flick-Token': apiToken() },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(40_000),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || j.ok === false) { log('command failed', res.status, j.error || ''); return false; }
    return true;
  } catch (e) { log('command error', e.message); return false; }
}
const command = (cmd, payload) => post('/api/command', { command: cmd, payload });
const props = (p) => post('/api/props', { props: p });

// ---------- рисование (SVG без '#', '%' и '&' — так требует Stream Dock) ----------
const C = {
  bg: 'rgb(8,10,12)', track: 'rgb(36,40,44)', text: 'rgb(245,247,250)', dim: 'rgb(150,156,162)',
  high: 'rgb(48,209,88)', mid: 'rgb(255,159,10)', low: 'rgb(255,69,58)', charge: 'rgb(10,132,255)',
  in: 'rgb(100,210,255)', out: 'rgb(255,159,10)', on: 'rgb(48,209,88)', off: 'rgb(72,76,82)', busy: 'rgb(255,159,10)', grey: 'rgb(90,94,100)',
};
const LIGHTS = [
  [255, 'rgb(60,64,70)'], [0, 'rgb(245,245,245)'], [1, 'rgb(255,77,94)'], [2, 'rgb(255,154,60)'], [3, 'rgb(255,216,74)'],
  [4, 'rgb(61,220,132)'], [5, 'rgb(46,230,214)'], [6, 'rgb(61,139,255)'], [7, 'rgb(166,107,255)'],
];
const FONT = `font-family="Segoe UI, Microsoft YaHei, Yu Gothic, Malgun Gothic, Arial, sans-serif"`;
function esc(s) { return String(s).replace(/[&<>%#]/g, ''); }
function fitW(text, maxW) {
  const em = [...String(text)].reduce((a, ch) => a + (ch.charCodeAt(0) > 0x2e80 ? 1 : ch === ' ' ? 0.3 : 0.62), 0);
  return Math.floor(maxW / Math.max(1, em));
}
function arc(cx, cy, r, f) {
  const p = Math.max(0, Math.min(0.9999, f));
  if (p <= 0) return '';
  const a0 = -Math.PI / 2, a1 = a0 + p * 2 * Math.PI;
  const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
  const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${p > 0.5 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}
function svg(inner) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144"><rect width="144" height="144" fill="${C.bg}"/>${inner}</svg>`;
}
const label = (t, y = 44, col = C.dim) => `<text x="72" y="${y}" ${FONT} font-weight="800" font-size="${Math.min(20, fitW(t, 86))}" fill="${col}" text-anchor="middle">${esc(t)}</text>`;
const bottom = (t, col = C.text, size = 19) => (t ? `<text x="72" y="116" ${FONT} font-weight="700" font-size="${Math.min(size, fitW(t, 84))}" fill="${col}" text-anchor="middle">${esc(t)}</text>` : '');
function big(t, col = C.text) {
  const s = String(t);
  const fs = Math.min(s.length >= 4 ? 40 : s.length === 3 ? 48 : 58, fitW(s, 100));
  return `<text x="72" y="${72 + fs * 0.36}" ${FONT} font-weight="800" font-size="${fs}" fill="${col}" text-anchor="middle">${esc(s)}</text>`;
}
function ringKey(lbl, frac, color, center, under) {
  return svg(`<circle cx="72" cy="72" r="64" fill="none" stroke="${C.track}" stroke-width="11"/>` +
    (frac > 0 ? `<path d="${arc(72, 72, 64, frac)}" fill="none" stroke="${color}" stroke-width="11" stroke-linecap="round"/>` : '') +
    label(lbl) + big(center) + bottom(under, C.text, 18));
}
function statusKey(lbl, msg) {
  return svg(`<circle cx="72" cy="72" r="64" fill="none" stroke="${C.track}" stroke-width="11"/>` + label(lbl) + big('--', C.dim) + bottom(msg, C.busy, 15));
}

// значки для кнопок-переключателей (контуром, 40×40 вокруг центра)
const ICONS = {
  ac: '<rect x="-17" y="-17" width="34" height="34" rx="8"/><path d="M-6 -6v6M6 -6v6M0 8v1"/>',
  dc: '<rect x="-20" y="-11" width="40" height="22" rx="6"/><path d="M-11 0h8M7 -4v8M3 0h8"/>',
  acin: '<path d="M-8 -20v10M8 -20v10M-14 -10h28v6a14 14 0 0 1 -28 0zM0 10v10"/>',
  light: '<circle cx="0" cy="-4" r="13"/><path d="M-6 13h12M-4 19h8"/>',
  screen: '<rect x="-20" y="-16" width="40" height="27" rx="5"/><path d="M-8 19h16M0 11v8"/>',
  charge: '<path d="M3 -20 -12 3h11l-3 17 15 -23h-11z"/>',
};
function toggleKey(lbl, icon, on, opts = {}) {
  const col = opts.busy ? C.busy : on == null ? C.grey : on ? (opts.color || C.on) : C.off;
  const state = opts.text || (on == null ? '--' : on ? T.on : T.off);
  return svg(`<rect x="5" y="5" width="134" height="134" rx="26" fill="none" stroke="${col}" stroke-width="${on && !opts.busy ? 6 : 4}"/>` +
    label(lbl, 40) +
    `<g transform="translate(72 70)" fill="${opts.fill || 'none'}" stroke="${on ? C.text : C.dim}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${ICONS[icon]}</g>` +
    bottom(state, opts.busy ? C.busy : on ? col : C.dim, 19));
}

// ---------- формат ----------
function fmtW(w) {
  if (w == null) return '--';
  w = Math.round(w);
  return w >= 1000 ? `${(w / 1000).toFixed(1)}` : String(w);
}
function unitW(w) { return w != null && Math.round(w) >= 1000 ? T.kw : T.w; }
function fmtTime(m) {
  if (!m || m <= 0) return '';
  const sp = CJK() ? '' : ' ';
  if (m >= 1440) return `${Math.floor(m / 1440)}${T.d}${sp}${Math.floor((m % 1440) / 60)}${T.h}`;
  if (m >= 60) return `${Math.floor(m / 60)}${T.h}${sp}${m % 60}${T.m}`;
  return `${m}${T.m}`;
}
const socColor = (s) => (!s.online ? C.grey : s.mode === 'charging' ? C.charge : s.soc <= 20 ? C.low : s.soc <= 50 ? C.mid : C.high);

// ---------- действия ----------
const ACTIONS = ['soc', 'input', 'output', 'acout', 'dcout', 'acin', 'light', 'screen', 'charge'];
const keys = new Map(); // context -> { id, pending, until, armed }
const lastScreen = { v: 80 };

function render(k) {
  const id = k.id;
  const s = state.s;
  const titles = { soc: T.soc, input: T.in, output: T.out, acout: T.ac, dcout: T.dc, acin: T.acin, light: T.light, screen: T.screen, charge: T.charge };
  if (!s) return statusKey(titles[id], state.error === 'login' ? T.login : T.noapp);
  if (!s.online && !['soc'].includes(id)) return statusKey(titles[id], T.offline);
  switch (id) {
    case 'soc': return ringKey(T.soc, s.soc / 100, socColor(s), s.soc, !s.online ? T.offline : s.soc >= 100 && s.mode !== 'discharging' ? T.full : fmtTime(s.remainingMin));
    case 'input': return ringKey(T.in, (s.inputW || 0) / 3000, C.in, fmtW(s.inputW), unitW(s.inputW));
    case 'output': return ringKey(T.out, (s.outputW || 0) / 3000, C.out, fmtW(s.outputW), unitW(s.outputW));
    case 'acout': return toggleKey(T.ac, 'ac', s.acOutput, { busy: k.pending, text: k.armed ? T.again : k.pending ? '...' : null, color: k.armed ? C.busy : null });
    case 'dcout': return toggleKey(T.dc, 'dc', s.dcOutput, { busy: k.pending, text: k.pending ? '...' : null });
    case 'acin': return toggleKey(T.acin, 'acin', s.acInput, { busy: k.pending, text: k.pending ? '...' : null });
    case 'screen': {
      if (s.screenBrightness > 0) lastScreen.v = s.screenBrightness;
      return toggleKey(T.screen, 'screen', s.screenBrightness == null ? null : s.screenBrightness > 0, { busy: k.pending, text: k.pending ? '...' : null });
    }
    case 'light': {
      const cur = LIGHTS.find(([v]) => v === s.topLight) || LIGHTS[0];
      const on = s.topLight != null && s.topLight !== 255;
      return toggleKey(T.light, 'light', on, { busy: k.pending, color: cur[1], fill: on ? cur[1] : 'none', text: k.pending ? '...' : null });
    }
    case 'charge': {
      const w = k.preview ?? s.acChargePower;
      return svg(`<rect x="5" y="5" width="134" height="134" rx="26" fill="none" stroke="${k.pending || k.preview != null ? C.busy : C.charge}" stroke-width="5"/>` +
        label(T.charge, 40) +
        `<g transform="translate(72 66) scale(0.8)" fill="none" stroke="${C.text}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${ICONS.charge}</g>` +
        bottom(w == null ? '--' : `${fmtW(w)} ${unitW(w)}`, k.preview != null ? C.busy : C.text, 22));
    }
  }
  return svg('');
}

let ws;
function draw(context) {
  const k = keys.get(context);
  if (!k || !ws) return;
  ws.send({ event: 'setImage', context, payload: { target: 0, image: 'data:image/svg+xml;charset=utf8,' + render(k) } });
}
function drawAll() { for (const c of keys.keys()) draw(c); }
async function refresh(force) { await fetchSummary(force); drawAll(); }

async function run(context, fn) {
  const k = keys.get(context);
  if (!k || k.pending) return;
  k.pending = true; draw(context);
  const ok = await fn();
  k.pending = false;
  if (!ok) ws.send({ event: 'showAlert', context });
  else ws.send({ event: 'showOk', context });
  await new Promise((r) => setTimeout(r, 1500));
  await refresh(true);
}

const CHARGE_MODES = [900, 1500, 3000];
function onKey(context) {
  const k = keys.get(context);
  const s = state.s;
  if (!k) return;
  if (!s || (!s.online && k.id !== 'soc')) { refresh(true); return; }
  switch (k.id) {
    case 'soc': case 'input': case 'output': refresh(true); break;
    case 'acout':
      if (s.acOutput && !k.armed) {
        // выключение AC требует второго нажатия: квартира может сидеть на АВР
        k.armed = true; draw(context);
        clearTimeout(k.armT); k.armT = setTimeout(() => { k.armed = false; draw(context); }, 2500);
        return;
      }
      k.armed = false;
      run(context, () => command('SET_AC_OUTPUT_ENABLED', { enabled: !s.acOutput }));
      break;
    case 'dcout': run(context, () => command('SET_DC_OUTPUT_ENABLED', { enabled: !s.dcOutput })); break;
    case 'acin': run(context, () => command('SET_AC_INPUT_ENABLED', { enabled: !s.acInput })); break;
    case 'screen': {
      const on = s.screenBrightness > 0;
      run(context, () => props({ 8: on ? 0 : Math.max(10, lastScreen.v) }));
      break;
    }
    case 'light': {
      const i = LIGHTS.findIndex(([v]) => v === s.topLight);
      const next = LIGHTS[(i + 1) % LIGHTS.length][0];
      run(context, () => props({ 181: next, 182: next }));
      break;
    }
    case 'charge': {
      if (k.preview != null) { const w = k.preview; k.preview = null; run(context, () => command('SET_AC_CHARGE_POWER', { power: w })); break; }
      const cur = s.acChargePower || 900;
      const next = CHARGE_MODES.find((m) => m > cur) ?? CHARGE_MODES[0];
      run(context, () => command('SET_AC_CHARGE_POWER', { power: next }));
      break;
    }
  }
}
function onDial(context, ticks) {
  const k = keys.get(context);
  const s = state.s;
  if (!k || !s || !s.online) return;
  if (k.id === 'charge') {
    const base = k.preview ?? s.acChargePower ?? 900;
    k.preview = Math.max(500, Math.min(3000, base + (ticks > 0 ? 100 : -100)));
    draw(context);
    clearTimeout(k.dialT); k.dialT = setTimeout(() => { const w = k.preview; k.preview = null; if (w != null) run(context, () => command('SET_AC_CHARGE_POWER', { power: w })); }, 1500);
  } else if (k.id === 'light') {
    const i = Math.max(0, LIGHTS.findIndex(([v]) => v === s.topLight));
    const next = LIGHTS[(i + (ticks > 0 ? 1 : -1) + LIGHTS.length) % LIGHTS.length][0];
    s.topLight = next; draw(context);
    clearTimeout(k.dialT); k.dialT = setTimeout(() => run(context, () => props({ 181: next, 182: next })), 900);
  } else if (k.id === 'screen' && s.screenBrightness != null) {
    const v = Math.max(0, Math.min(100, s.screenBrightness + (ticks > 0 ? 10 : -10)));
    s.screenBrightness = v; draw(context);
    clearTimeout(k.dialT); k.dialT = setTimeout(() => run(context, () => props({ 8: v })), 900);
  }
}

function onMessage(raw) {
  let m;
  try { m = JSON.parse(raw); } catch { return; }
  const { event, context, action, payload } = m;
  switch (event) {
    case 'willAppear': {
      const id = String(action || '').split('.').pop();
      keys.set(context, { id: ACTIONS.includes(id) ? id : 'soc' });
      draw(context);
      refresh(false);
      break;
    }
    case 'willDisappear': keys.delete(context); break;
    case 'keyUp': onKey(context); break;
    case 'dialDown': onKey(context); break;
    case 'dialRotate': onDial(context, (payload && payload.ticks) || 0); break;
  }
}

function start() {
  if (!PORT || !PLUGIN_UUID) { log('no args', JSON.stringify(process.argv)); return; }
  ws = new WS(PORT, () => { ws.send({ event: REGISTER_EVENT, uuid: PLUGIN_UUID }); log('registered'); }, onMessage, () => process.exit(0));
  setInterval(() => { if (keys.size) refresh(false); }, 15_000);
}

if (require.main === module) start();
module.exports = { render, state, setLang: (c) => { T = pickLang(c); }, keys };
