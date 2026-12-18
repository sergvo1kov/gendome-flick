// Gendome Flick — UI
import { t, lang, LANGS, setLang, locale, startAutoTranslate, nativeStrings } from './i18n.js';
const T = globalThis.__TAURI__;
const isTauri = !!T?.core;
const REPO = 'sergvo1kov/gendome-flick';

/* ============================== helpers ============================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const invoke = (cmd, args) => (isTauri ? T.core.invoke(cmd, args) : Promise.reject('Запустите приложение, а не страницу в браузере'));
const store = {
	get(k, d) { try { const v = localStorage.getItem('gf.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
	set(k, v) { try { localStorage.setItem('gf.' + k, JSON.stringify(v)); } catch {} },
};
const W = (v) => (v == null ? '—' : Math.round(v).toLocaleString(locale()));
const U = { W: t('Вт'), V: t('В'), mV: t('мВ'), Hz: t('Гц') };
const fmtMin = (m) => {
	if (m == null || m <= 0) return '';
	const hh = Math.floor(m / 60), mm = m % 60;
	if (hh >= 24) { const d = Math.floor(hh / 24); return t('{0} д {1} ч', d, hh % 24); }
	return hh ? t('{0} ч {1} мин', hh, String(mm).padStart(2, '0')) : t('{0} мин', mm);
};
const ago = (ms) => {
	if (!ms) return '';
	const s = Math.max(0, Math.round((Date.now() - ms) / 1000));
	if (s < 45) return 'только что';
	if (s < 3600) return t('{0} мин назад', Math.round(s / 60));
	return new Date(ms).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
};
document.addEventListener('mousedown', (e) => {
	if (e.button !== 0 || !e.target.closest('button') || e.target.closest('input, select, textarea')) return;
	e.preventDefault();
});

const ICON = {
	plug: '<svg viewBox="0 0 24 24"><path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4" /></svg>',
	sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>',
	wind: '<svg viewBox="0 0 24 24"><path d="M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7" /></svg>',
	ac: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M9.5 9v3M14.5 9v3M12 15v.01" /></svg>',
	dc: '<svg viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="10" rx="3" /><path d="M7 12h4M15 10v4M13 12h4" /></svg>',
	usb: '<svg viewBox="0 0 24 24"><path d="M12 3v14M8 7l4-4 4 4M7 11v2a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-2" /><circle cx="12" cy="19" r="2" /></svg>',
	bell: '<svg viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0" /></svg>',
	bolt: '<svg viewBox="0 0 24 24"><path d="M13 3 5 14h6l-1 7 8-11h-6z" /></svg>',
	grid: '<svg viewBox="0 0 24 24"><path d="M12 2 7 9h10zM9 9l-3 13M15 9l3 13M7.5 15h9M6.6 19h10.8" /></svg>',
	clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>',
	refresh: '<svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-2.6-6.4M21 3v6h-6" /></svg>',
	warn: '<svg viewBox="0 0 24 24"><path d="M12 3 2 20h20zM12 10v4M12 17v.01" /></svg>',
	shield: '<svg viewBox="0 0 24 24"><path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z" /></svg>',
	cal: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 3v4M16 3v4M3 10h18" /></svg>',
	cell: '<svg viewBox="0 0 24 24"><rect x="7" y="4" width="10" height="17" rx="2" /><path d="M10 2h4" /></svg>',
	copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2.5" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></svg>',
	car: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="3.5" /><path d="M12 3.5v2M12 18.5v2" /></svg>',
	wireless: '<svg viewBox="0 0 24 24"><rect x="7" y="13" width="10" height="7" rx="2" /><path d="M8.5 9.5a5 5 0 0 1 7 0M6 7a8.5 8.5 0 0 1 12 0" /></svg>',
	speaker: '<svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6L8 10zM16.5 9a4 4 0 0 1 0 6" /></svg>',
	gh: '<svg viewBox="0 0 24 24" aria-hidden="true" style="fill:currentColor;stroke:none"><path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.56-.29-5.25-1.28-5.25-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.26 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z"/></svg>',
};

/* ------------------------------ appearance ------------------------------ */
const LOOK_DEFAULT = { theme: 'dark', tint: 42, blur: 100, glow: 100, bg: 'flow', palette: 'indigo' };
const look = () => ({ ...LOOK_DEFAULT, ...store.get('look', {}) });
const lightMq = matchMedia('(prefers-color-scheme: light)');
function applyLook(l = look()) {
	const root = document.documentElement;
	root.classList.toggle('light', l.theme === 'light' || (l.theme === 'system' && lightMq.matches));
	root.dataset.bg = l.bg;
	root.dataset.palette = ['indigo', 'night', 'flat'].includes(l.palette) ? l.palette : 'indigo';
	root.style.setProperty('--blur-k', (l.blur / 100).toFixed(2));
	root.style.setProperty('--tint-a', (l.tint / 100).toFixed(2));
	root.style.setProperty('--blob-k', (l.glow / 100).toFixed(2));
}
function setLook(patch) { const l = { ...look(), ...patch }; store.set('look', l); applyLook(l); }
lightMq.addEventListener?.('change', () => applyLook());
applyLook();

/* accent follows the battery level */
function setAccentRgb(r, g, b, r2, g2, b2) {
	const s = document.documentElement.style;
	s.setProperty('--accent', `rgb(${r}, ${g}, ${b})`);
	s.setProperty('--accent-rgb', `${r}, ${g}, ${b}`);
	s.setProperty('--accent-2', `rgb(${r2}, ${g2}, ${b2})`);
}
function accentFor(sum) {
	if (!sum || sum.soc == null) return setAccentRgb(46, 210, 160, 255, 181, 71);
	if (sum.mode === 'charging') return setAccentRgb(40, 190, 255, 120, 255, 214);
	if (sum.soc <= 20) return setAccentRgb(255, 93, 108, 255, 140, 70);
	if (sum.soc <= 50) return setAccentRgb(240, 170, 60, 255, 110, 80);
	return setAccentRgb(40, 214, 150, 120, 230, 200);
}

/* ============================== controls ============================== */
function toggle(on, onChange) {
	const el = h(`<button class="toggle ${on ? 'on' : ''}" role="switch" aria-checked="${!!on}"></button>`);
	el.addEventListener('click', () => { const v = !el.classList.contains('on'); el.classList.toggle('on', v); el.setAttribute('aria-checked', v); onChange(v, el); });
	el.set = (v) => { el.classList.toggle('on', !!v); el.setAttribute('aria-checked', !!v); };
	return el;
}
function seg(options, value, onChange, cls = '') {
	const el = h(`<div class="seg ${cls}"><i class="thumb"></i></div>`);
	const thumb = el.firstElementChild;
	const place = (animate = true) => {
		const b = el.querySelector('button.active');
		if (!b) { thumb.style.opacity = 0; return; }
		thumb.style.opacity = 1;
		if (!animate) thumb.style.transition = 'none';
		thumb.style.width = b.offsetWidth + 'px';
		thumb.style.transform = `translateX(${b.offsetLeft}px)`;
		if (!animate) requestAnimationFrame(() => (thumb.style.transition = ''));
	};
	for (const o of options) {
		const b = h(`<button class="${o.v === value ? 'active' : ''}">${o.label}</button>`);
		b.addEventListener('click', () => {
			if (b.classList.contains('active')) return;
			el.querySelectorAll('button').forEach((x) => x.classList.remove('active'));
			b.classList.add('active'); place(); onChange(o.v);
		});
		el.appendChild(b);
	}
	new ResizeObserver(() => place(false)).observe(el);
	return el;
}
function range({ min, max, step = 1, value, fmt = (v) => v, unit = '', onInput, onChange }) {
	const wrap = h(`<div class="range-row"><div class="range"><input type="range" min="${min}" max="${max}" step="${step}" value="${value}"></div><div class="range-val num"></div></div>`);
	const input = wrap.querySelector('input'); const box = wrap.querySelector('.range'); const out = wrap.querySelector('.range-val');
	const sync = () => {
		const v = Number(input.value); box.style.setProperty('--p', ((v - min) / (max - min)) * 100 + '%');
		out.innerHTML = `${fmt(v)}${unit ? `<small>${unit}</small>` : ''}`;
	};
	input.addEventListener('input', () => { sync(); onInput?.(Number(input.value)); });
	input.addEventListener('change', () => onChange?.(Number(input.value)));
	sync();
	wrap.value = () => Number(input.value);
	wrap.set = (v) => { input.value = v; sync(); };
	return wrap;
}
function card(inner = '', cls = '') { return h(`<div class="glass lit card ${cls}">${inner}</div>`); }
function row(label, hint, control, cls = '') {
	const r = h(`<div class="card-row ${cls}"><div><div class="label">${label}</div>${hint ? `<div class="hint">${hint}</div>` : ''}</div></div>`);
	if (control) r.appendChild(control);
	return r;
}

document.addEventListener('pointermove', (e) => {
	const g = e.target.closest?.('.glass.lit'); if (!g) return;
	const r = g.getBoundingClientRect();
	g.style.setProperty('--mx', e.clientX - r.left + 'px'); g.style.setProperty('--my', e.clientY - r.top + 'px');
});

function toast(text, err = false) {
	const t = h(`<div class="toast ${err ? 'err' : ''}"><i></i><span>${esc(text)}</span></div>`);
	$('#toasts').appendChild(t);
	setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, err ? 5200 : 2400);
}
function openSheet(title, body, foot) {
	const sheet = $('#sheet'); const scrim = $('#scrim');
	sheet.innerHTML = `<div class="sheet-head"><h2>${title}</h2><button class="icon-btn" data-x><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="sheet-body"></div><div class="sheet-foot"></div>`;
	sheet.querySelector('.sheet-body').appendChild(body);
	if (foot) sheet.querySelector('.sheet-foot').appendChild(foot); else sheet.querySelector('.sheet-foot').remove();
	sheet.style.width = 'min(560px, calc(100vw - 60px))';
	sheet.hidden = false; scrim.hidden = false; sheet.classList.remove('out'); scrim.classList.remove('out');
	let closed = false;
	const close = () => {
		if (closed) return; closed = true;
		sheet.classList.add('out'); scrim.classList.add('out');
		setTimeout(() => { sheet.hidden = true; scrim.hidden = true; sheet.innerHTML = ''; }, 220);
		document.removeEventListener('keydown', onEsc);
		sheet._onClose?.();
	};
	const onEsc = (e) => { if (e.key === 'Escape') close(); };
	document.addEventListener('keydown', onEsc);
	sheet.querySelector('[data-x]').onclick = close; scrim.onclick = close;
	return close;
}
function confirmSheet(title, text, okLabel, danger = false) {
	return new Promise((resolve) => {
		const foot = h(`<div style="display:flex;gap:10px"><button class="btn ghost">Отмена</button><button class="btn ${danger ? 'danger' : 'primary'}">${okLabel}</button></div>`);
		let done = false;
		const close = openSheet(title, h(`<div style="color:var(--text-2);font-weight:400;line-height:1.55">${text}</div>`), foot);
		$('#sheet')._onClose = () => { if (!done) resolve(false); $('#sheet')._onClose = null; };
		const [no, yes] = foot.querySelectorAll('button');
		no.onclick = () => close();
		yes.onclick = () => { done = true; resolve(true); close(); };
	});
}

/* ============================== state ============================== */
let snap = { loggedIn: false, loading: true, devices: [], summary: null };
let settings = null;
let login = { busy: false, error: '' };
const sum = () => snap.summary;

/* ============================== navigation ============================== */
let page = 'home';
const RENDER = {};
function go(p, force = false) {
	if (p === page && !force) return;
	const prev = $(`#page-${page}`); const next = $(`#page-${p}`);
	const swap = () => {
		$$('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.page === p));
		moveIndicator();
		if (prev && prev !== next) { prev.classList.remove('enter', 'leave'); prev.hidden = true; }
		page = p;
		RENDER[p]?.(next, true);
		next.hidden = false; next.scrollTop = 0;
		next.classList.remove('enter'); void next.offsetWidth; next.classList.add('enter');
		clearTimeout(next._enterT); next._enterT = setTimeout(() => next.classList.remove('enter'), 950);
		updateOffline();
	};
	if (prev && prev !== next && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
		try { document.startViewTransition(swap); return; } catch {}
	}
	swap();
}
function moveIndicator() {
	const a = $('.nav-item.active'); if (!a) { $('#navIndicator').style.opacity = 0; return; }
	const ind = $('#navIndicator');
	ind.style.opacity = 1;
	ind.style.width = a.offsetWidth + 'px';
	ind.style.transform = `translateX(${a.offsetLeft}px)`;
}
$$('.nav-item').forEach((b) => b.addEventListener('click', () => go(b.dataset.page)));

if (isTauri) {
	const w = T.window.getCurrentWindow();
	$('#winMin').onclick = () => w.minimize();
	$('#winMax').onclick = () => w.toggleMaximize();
	$('#winClose').onclick = () => w.close();
} else {
	document.body.classList.add('web');
	$('.win-controls').style.visibility = 'hidden';
}

/* ============================== chrome: pill, sidebar, offline ============================== */
function updateChrome() {
	const s = sum();
	const pill = $('#devicePill');
	const online = !!s?.online;
	pill.classList.toggle('on', snap.loggedIn && online);
	$('#pillText').textContent = !snap.loggedIn ? 'Не выполнен вход'
		: !s ? (snap.error ? 'Нет данных' : 'Загрузка…')
		: `${s.model || s.name || 'Gendome'} · ${t(online ? 'онлайн' : 'не на связи')}`;
	const pb = $('#pillBatt');
	pb.hidden = s?.soc == null;
	if (s?.soc != null) pb.innerHTML = `<b class="num">${s.soc}%</b>`;

	const upd = refreshing ? 'обновляю…' : snap.error ? 'ошибка обновления' : snap.fetchedAt ? t('обновлено {0}', ago(snap.fetchedAt)) : '';
	if (refreshing) pill.classList.remove('on');
	pill.classList.toggle('demo', !!snap.error && snap.loggedIn);
	pill.title = [snap.error, s ? `${s.name || ''} · Wi-Fi ${s.wifiVersion || '—'} · MCU ${s.mcuVersion || '—'}` : ''].filter(Boolean).join('\n');
	accentFor(s);
}

let peekOffline = false;
function updateStationOff() {
	const s = sum();
	const off = !!(snap.loggedIn && s && !s.online && page !== 'settings' && page !== 'history' && !peekOffline);
	$('#stationOff').hidden = !off;
	$$('.page').forEach((p) => p.classList.toggle('dimmed', off && p.id === `page-${page}`));
	if (off && s.updatedAt) $('#offLast').textContent = t('Последние данные от {0}', new Date(s.updatedAt).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }));
	else $('#offLast').textContent = '';
	if (s?.online) peekOffline = false;
}
$('#offRetry').onclick = async () => {
	const b = $('#offRetry'); b.disabled = true;
	await invoke('refresh_now').catch(() => {});
	setTimeout(() => (b.disabled = false), 4000);
};
$('#offPeek').onclick = () => { peekOffline = true; updateStationOff(); };

function updateOffline() {
	updateStationOff();
	const box = $('#offline');
	const need = !snap.loggedIn && !snap.loading && page !== 'settings';
	box.hidden = !need;
	if (!need) return;
	$('#offlineTitle').textContent = login.busy ? 'Ждём вход в браузере…' : 'Войдите в аккаунт Gendome';
	$('#offlineText').innerHTML = login.busy
		? `<ol class="steps">
			<li>В браузере войдите в Gendome и нажмите <b>«Разрешить»</b>.</li>
			<li>Откроется <b>my.home-assistant.io</b>. Если спросит адрес, впишите <code>http://127.0.0.1:8123</code>.</li>
			<li>Нажмите <b>«Link account»</b>, и приложение само поймает вход.</li>
		</ol>`
		: `<p>Gendome Flick берёт данные станции из облака Gendome, как официальное приложение. Нужен ваш аккаунт Gendome.</p>${login.error ? `<p class="err">${esc(login.error)}</p>` : ''}`;
	const act = $('#offlineActions'); act.innerHTML = '';
	if (login.busy) {
		const c = h('<button class="btn ghost">Отмена</button>'); c.onclick = () => invoke('login_cancel'); act.appendChild(c);
	} else {
		const b = h(`<button class="btn primary">${ICON.bolt}Войти через браузер</button>`); b.onclick = doLogin; act.appendChild(b);
	}
}

async function doLogin() {
	login = { busy: true, error: '' }; updateOffline();
	try {
		await invoke('login');
		login = { busy: false, error: '' };
		snap = { ...snap, loggedIn: true, loading: true };
		toast('Вход выполнен');
	} catch (e) {
		login = { busy: false, error: String(e) === 'cancelled' ? '' : String(e) };
	}
	updateOffline(); rerender();
}

/* ============================== battery tank ============================== */
let tankShown = false;
function animateTank() {
	requestAnimationFrame(() => requestAnimationFrame(() => {
		$$('.tank-fill[data-p]', $('#page-home')).forEach((f) => f.style.setProperty('--p', f.dataset.p));
		tankShown = true;
	}));
}

/* ============================== pages ============================== */
function pageHead(title, sub, extra) {
	const el = h(`<div class="page-head"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div><div class="head-actions" style="display:flex;gap:8px;align-items:center"></div></div>`);
	if (extra) el.lastElementChild.appendChild(extra);
	return el;
}
let refreshing = false;
function refreshBtn() {
	const b = h(`<button class="btn ghost sm">${ICON.refresh}Обновить</button>`);
	b.onclick = async () => {
		refreshing = true; updateChrome();
		await invoke('refresh_now').catch(() => {});
		setTimeout(() => { refreshing = false; updateChrome(); }, 2500);
	};
	return b;
}
function noData(el) {
	el.appendChild(card(`<h3>Нет данных о станции</h3><p class="sub" style="margin:0">${snap.loading ? 'Загружаю данные из облака…' : esc(snap.error || 'На аккаунте не найдено станций.')}</p>`));
}

RENDER.home = (el) => {
	el.innerHTML = '';
	const s = sum();
	el.appendChild(pageHead('Обзор', s?.updatedAt ? t('Данные станции от {0} · облако обновляется раз в минуту', new Date(s.updatedAt).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })) : 'Состояние станции в реальном времени', refreshBtn()));
	if (!s) return noData(el);

	const rem = s.online ? fmtMin(s.remainingMin) : '';
	const modeText = !s.online ? 'Станция не на связи' : s.mode === 'charging' ? 'Заряжается' : s.mode === 'discharging' ? 'Работает от батареи' : 'В ожидании';
	const modeSub = !s.online ? 'Нет связи станции с облаком: проверьте Wi-Fi и интернет.'
		: s.mode === 'charging' ? t('Заряжается мощностью {0} Вт', W(s.inputW))
		: s.mode === 'discharging' ? t('Нагрузка {0} Вт', W(s.outputW))
		: 'Нет ни зарядки, ни нагрузки';
	const pct = Math.max(0, Math.min(100, s.soc ?? 0));
	const stItem = (icon, title, sub, on, onText, offText, bad = false) => `<div class="st-item ${on ? 'on' : bad ? 'bad' : ''}"><div class="ctl-ico">${icon}</div><div class="t">${title}<small>${sub}</small></div><span class="v">${on ? onText : offText}</span></div>`;
	const hero = h(`<div class="f-hero stagger">
		<div class="glass lit f-tank-card">
			<div class="tank-row"><div><div class="kicker">${esc(s.name || 'Gendome')}</div><div class="f-mode" style="margin-top:6px">${modeText}</div><div class="f-mode-sub">${modeSub}</div></div>${rem ? `<div class="when"><div class="f-mode num">≈ ${rem}</div><div class="f-mode-sub">${s.mode === 'charging' ? 'до полного заряда' : 'до разряда'}</div></div>` : ''}</div>
			<div class="tank ${s.mode === 'charging' ? 'charging' : ''}"><div class="tank-body"><div class="tank-fill" style="--p:${tankShown ? pct / 100 : 0}" data-p="${pct / 100}"></div>
				<div class="tank-text"><div class="pct">${s.soc ?? '—'}<small>${s.soc != null ? '%' : ''}</small></div></div></div><div class="tank-cap"></div></div>
		</div>
		<div class="glass lit f-status">
			<div class="kicker" style="margin:0 0 4px 2px">Состояние</div>
			${s.gridPresent == null || !s.online ? '' : stItem(ICON.grid, 'Сеть 220 В', s.gridVoltage != null ? `${s.gridVoltage} ${U.V} · ${s.gridHz ?? '—'} ${U.Hz}` : 'нет данных', s.gridPresent, 'есть', 'нет', true)}
			${stItem(ICON.ac, 'AC-выход', `${W(s.acOutputW)} ${U.W}`, s.acOutput, 'вкл', 'выкл')}
			${stItem(ICON.dc, 'DC-выход', `${W(s.dcOutputW)} ${U.W}`, s.dcOutput, 'вкл', 'выкл')}
			${stItem(ICON.plug, 'Зарядка от сети', t('до {0} Вт', W(s.acChargePower)), s.acInput, 'вкл', 'выкл')}
		</div>
	</div>`);
	el.appendChild(hero);
	const flow = h(`<div class="f-flow stagger">
		<div class="glass lit flow-card in"><div class="flow-head"><div class="kicker">Вход</div><div class="flow-total num">${W(s.inputW)}<small>${U.W}</small></div></div>
			<div class="flow-lines">${flowLine(ICON.plug, 'Сеть', s.acInputW)}${flowLine(ICON.sun, 'Солнце', s.solarW)}${s.windW ? flowLine(ICON.wind, 'Ветер', s.windW) : ''}</div></div>
		<div class="glass lit flow-card out"><div class="flow-head"><div class="kicker">Выход</div><div class="flow-total num">${W(s.outputW)}<small>${U.W}</small></div></div>
			<div class="flow-lines">${flowLine(ICON.ac, 'AC', s.acOutputW)}${flowLine(ICON.usb, 'DC, USB', s.dcOutputW)}</div></div>
	</div>`);
	el.appendChild(flow);


	const P = s.ports || {};
	const portItems = [
		...(P.usbA || []).map((w, i) => [ICON.usb, `USB-A ${i + 1}`, w]),
		...(P.usbC || []).map((w, i) => [ICON.usb, `USB-C ${i + 1}`, w]),
		[ICON.wireless, t('Qi'), P.wireless, t('Беспроводная зарядка')],
		// 164 is the car socket; 59 is the separate RV/XT60 output; 106 is only the DC total (shown in «Выход»)
		[ICON.car, t('Прикуриватель'), P.dc12v, t('Автомобильный разъём 12 В')],
		...(P.car12v ? [[ICON.dc, t('RV 12 В'), P.car12v, t('Выход RV / XT60, 12 В')]] : []),
	].filter(([, , w]) => w != null);
	if (portItems.length) {
		const pc = h(`<div class="glass lit card mt14"><div class="flow-head"><div class="kicker">${t('Порты')}</div><div class="hint" style="margin:0">${t('мощность по каждому выходу')}</div></div><div class="ports"></div></div>`);
		const box = pc.querySelector('.ports');
		for (const [ic, name, w, tip] of portItems) box.appendChild(h(`<div class="flow-line ${w > 0 ? 'active' : ''}" title="${esc(tip || name)}"><span>${ic}${name}</span><b class="num">${W(w)} ${U.W}</b></div>`));
		el.appendChild(pc);
	}
	const faultList = activeFaults(s);
	if (faultList.length) {
		el.insertBefore(h(`<div class="warn-box" style="margin-bottom:14px">${ICON.warn}<div><b>${t('Станция сообщает о неисправности')}:</b> ${faultList.map((f) => esc(t(f.name))).join(', ')}. ${t('Подробности на вкладке «Батарея».')}</div></div>`), el.querySelector('.f-hero'));
	}

	const stats = h('<div class="grid g3 mt14 stagger"></div>');
	stats.appendChild(stat(ICON.cell, 'Батарея', s.packVoltage != null ? `${s.packVoltage.toFixed(1)}<small>${U.V}</small>` : '—', s.cellDeltaMv != null ? t('разброс ячеек {0} мВ', s.cellDeltaMv) : 'нет данных', false, () => go('battery')));
	stats.appendChild(stat(ICON.bolt, 'Зарядка от сети', s.acChargePower != null ? `${W(s.acChargePower)}<small>${U.W}</small>` : '—', 'максимальная мощность', false, () => go('control')));
	stats.appendChild(stat(ICON.shield, 'Защита батареи', s.socMin != null ? `${s.socMin}–${s.socMax}<small>%</small>` : '—', 'рабочий диапазон заряда', false, () => go('control')));
	el.appendChild(stats);
	animateTank();
};
function flowLine(icon, label, w) {
	return `<div class="flow-line ${w > 0 ? 'active' : ''}"><span>${icon}${label}</span><b class="num">${W(w)} ${U.W}</b></div>`;
}
function stat(icon, k, v, sub, beta = false, onClick) {
	const el = h(`<div class="glass lit stat ${onClick ? 'click' : ''}"><div class="k kicker">${icon}${k}${beta ? ' <span class="beta">бета</span>' : ''}</div><div class="v num">${v}</div><div class="hint" style="margin:0">${sub}</div></div>`);
	if (onClick) el.onclick = onClick;
	return el;
}

const FAULT_NAMES = { board: 'Плата управления', board2: 'Плата управления (доп.)', battery: 'Батарея', inverter: 'Инвертор', packA: 'Доп. батарея A', packB: 'Доп. батарея B', batteryWarn: 'Предупреждения батареи' };
const activeFaults = (s) => Object.entries(s?.faults || {}).filter(([k, b]) => b.length && FAULT_NAMES[k]).map(([k, bits]) => ({ key: k, name: FAULT_NAMES[k], bits }));

/* ------------------------------ control ------------------------------ */
let busyCmd = 0;
async function runCommand(command, payload, okText) {
	const s = sum(); if (!s?.deviceId) return false;
	busyCmd++;
	try {
		await invoke('send_command', { deviceId: String(s.deviceId), command, payload });
		toast(okText || 'Готово');
		return true;
	} catch (e) {
		toast(String(e), true);
		return false;
	} finally {
		busyCmd--;
	}
}

let schedule = { loaded: false, enabled: null, error: '' };
async function loadSchedule() {
	const s = sum(); if (!s?.deviceId) return;
	try {
		const r = await invoke('get_schedule', { deviceId: String(s.deviceId) });
		const v = r?.status ?? r?.open ?? r?.enabled;
		schedule = { loaded: true, enabled: v == null ? null : ['1', 'true', 'on'].includes(String(v).toLowerCase()), error: '' };
	} catch (e) {
		schedule = { loaded: true, enabled: null, error: String(e) };
	}
	if (page === 'control' && !busyCmd) RENDER.control($('#page-control'));
}

RENDER.control = (el, entering) => {
	el.innerHTML = '';
	const s = sum();
	el.appendChild(pageHead('Управление', 'Команды уходят на станцию через облако Gendome, подтверждение приходит за несколько секунд', refreshBtn()));
	if (!s) return noData(el);
	if (entering && !schedule.loaded) loadSchedule();
	const offline = !s.online;

	const outs = card(`<h3>Выходы и вход</h3><p class="sub">Включение и выключение розеток станции и зарядки от сети</p>`);
	const sw = (icon, label, hint, key, command, power, confirmOff) => {
		const on = !!s[key];
		const r = h(`<div class="ctl-row"><div class="ctl-left"><div class="ctl-ico ${on ? 'on' : ''}">${icon}</div><div><div class="label">${label}</div><div class="hint">${hint}</div></div></div><div style="display:flex;align-items:center;gap:10px"></div></div>`);
		if (power != null) r.lastElementChild.appendChild(h(`<span class="ctl-power">${W(power)} ${U.W}</span>`));
		const tg = toggle(on, async (v, btn) => {
			if (!v && confirmOff) {
				const ok = await confirmSheet(confirmOff.title, confirmOff.text, 'Выключить', true);
				if (!ok) { btn.set(true); return; }
			}
			btn.classList.add('busy');
			const ok = await runCommand(command, { enabled: v }, `${t(label)}: ${t(v ? 'включено' : 'выключено')}`);
			btn.classList.remove('busy');
			if (!ok) btn.set(!v); else r.querySelector('.ctl-ico').classList.toggle('on', v);
		});
		if (offline || s[key] == null) tg.disabled = true;
		r.lastElementChild.appendChild(tg);
		return r;
	};
	outs.appendChild(sw(ICON.ac, 'AC-выход 220 В', 'Розетки станции', 'acOutput', 'SET_AC_OUTPUT_ENABLED', s.acOutputW, {
		title: 'Выключить AC-выход?',
		text: 'Розетки станции обесточатся. Если станция подключена к квартире через АВР как резерв, то при отключении света квартира останется без питания, пока выход снова не включат.',
	}));
	outs.appendChild(sw(ICON.dc, 'DC-выход', 'USB, Type-C и 12 В', 'dcOutput', 'SET_DC_OUTPUT_ENABLED', s.dcOutputW));
	outs.appendChild(sw(ICON.plug, 'Зарядка от сети (AC-вход)', 'Станция берёт энергию из розетки', 'acInput', 'SET_AC_INPUT_ENABLED', s.acInputW, {
		title: 'Выключить зарядку от сети?',
		text: 'Станция перестанет заряжаться от розетки и будет питать нагрузку от батареи.',
	}));
	if (s.buzzer != null) outs.appendChild(sw(ICON.speaker, 'Звуковой сигнал', 'Пищалка станции', 'buzzer', 'SET_BUZZER_ENABLED'));
	if (offline) outs.appendChild(h(`<div class="warn-box" style="margin-top:14px">${ICON.warn}<div>Станция не на связи с облаком: команды сейчас не дойдут.</div></div>`));

	// charge power: simple modes for everyone, exact slider for advanced users
	const chg = card(`<h3>Мощность зарядки от сети</h3><p class="sub">Чем ниже, тем бережнее для батареи и проводки, но дольше зарядка</p>`);
	const cur = s.acChargePower ?? 900;
	const MODES = [{ v: 900, label: 'Бережная', sub: '900 Вт' }, { v: 1500, label: 'Сбалансированная', sub: '1500 Вт' }, { v: 3000, label: 'Максимальная', sub: '3000 Вт' }];
	const curMode = MODES.find((m) => m.v === cur)?.v ?? 'custom';
	const applyPower = async (v) => {
		if (v === (sum()?.acChargePower ?? cur)) { toast('Уже установлено'); return; }
		await runCommand('SET_AC_CHARGE_POWER', { power: v }, t('Мощность зарядки: {0} Вт', v));
	};
	const adv = h(`<div class="adv-power" ${curMode === 'custom' || store.get('advPower', false) ? '' : 'hidden'}></div>`);
	const modeSeg = seg([...MODES.map((m) => ({ v: m.v, label: `${t(m.label)}<span class="seg-sub">${W(m.v)} ${U.W}</span>` })), { v: 'custom', label: `${t('Своя')}<span class="seg-sub">${curMode === 'custom' ? `${W(cur)} ${U.W}` : '…'}</span>` }], curMode, (v) => {
		if (v === 'custom') { adv.hidden = false; return; }
		applyPower(v);
	}, 'full tall accent');
	if (offline) modeSeg.querySelectorAll('button').forEach((b) => (b.disabled = true));
	chg.appendChild(modeSeg);
	const pr = range({ min: 500, max: 3000, step: 50, value: Math.min(3000, Math.max(500, cur)), unit: ' ' + U.W, fmt: (v) => v.toLocaleString(locale()) });
	adv.appendChild(h(`<div class="kicker" style="margin:16px 0 4px">${t('Точная настройка')}</div>`));
	adv.appendChild(pr);
	const presets = h('<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"></div>');
	for (const p of [500, 900, 1500, 2200, 3000]) {
		const b = h(`<button class="btn ghost sm">${p >= 1000 ? `${(p / 1000).toLocaleString(locale())} ${t('кВт')}` : `${p} ${U.W}`}</button>`); b.onclick = () => pr.set(p); presets.appendChild(b);
	}
	adv.appendChild(presets);
	const chgApply = h(`<div class="apply-row"><button class="btn primary">Применить</button></div>`);
	chgApply.firstElementChild.disabled = offline;
	chgApply.firstElementChild.onclick = async (e) => { const btn = e.currentTarget; btn.disabled = true; await applyPower(pr.value()); btn.disabled = false; };
	adv.appendChild(chgApply);
	chg.appendChild(adv);
	const advToggle = h(`<button class="link-btn" style="margin-top:12px">${adv.hidden ? t('Для продвинутых: точная мощность') : t('Скрыть точную настройку')}</button>`);
	advToggle.onclick = () => { adv.hidden = !adv.hidden; store.set('advPower', !adv.hidden); advToggle.textContent = adv.hidden ? t('Для продвинутых: точная мощность') : t('Скрыть точную настройку'); };
	chg.appendChild(advToggle);

	// battery protection
	const prot = card(`<h3>Защита батареи</h3><p class="sub">Станция не будет разряжать батарею ниже нижней границы и заряжать выше верхней</p>`);
	const lo0 = s.socMin ?? 5, hi0 = s.socMax ?? 100;
	const lo = range({ min: 0, max: 50, step: 1, value: lo0, unit: '%' });
	const hi = range({ min: 50, max: 100, step: 1, value: hi0, unit: '%' });
	const dual = h('<div class="dual"></div>');
	const col = (t, r) => { const c = h(`<div><div class="hint" style="margin:0 0 4px">${t}</div></div>`); c.appendChild(r); return c; };
	dual.appendChild(col('Не разряжать ниже', lo)); dual.appendChild(col('Не заряжать выше', hi));
	prot.appendChild(dual);
	const protApply = h('<div class="apply-row"><button class="btn primary">Применить</button></div>');
	protApply.firstElementChild.disabled = offline || s.socMin == null;
	protApply.firstElementChild.onclick = async (e) => {
		const a = lo.value(), b = hi.value(); const btn = e.currentTarget;
		if (a >= b) return toast('Нижняя граница должна быть меньше верхней', true);
		if (a === lo0 && b === hi0) return toast('Уже установлено');
		btn.disabled = true;
		await runCommand('SET_BATTERY_PROTECTION_RANGE', { lowerSoc: a, upperSoc: b }, t('Защита батареи: {0}–{1}%', a, b));
		btn.disabled = false;
	};
	prot.appendChild(protApply);

	// schedule
	const sch = card(`<h3>Зарядка по расписанию</h3><p class="sub">Само расписание (время, мощность) настраивается в приложении Gendome. Здесь его можно включить или выключить.</p>`);
	const schRow = h(`<div class="ctl-row"><div class="ctl-left"><div class="ctl-ico">${ICON.cal}</div><div><div class="label">Расписание</div><div class="hint">${!schedule.loaded ? 'Загружаю…' : schedule.error ? esc(schedule.error) : schedule.enabled == null ? 'Расписание не задано' : schedule.enabled ? 'Включено' : 'Выключено'}</div></div></div></div>`);
	const stg = toggle(!!schedule.enabled, async (v, btn) => {
		btn.classList.add('busy');
		try {
			await invoke('set_schedule_enabled', { deviceId: String(s.deviceId), enabled: v });
			schedule.enabled = v; toast(t(v ? 'Расписание включено' : 'Расписание выключено'));
		} catch (e) { btn.set(!v); toast(String(e), true); }
		btn.classList.remove('busy');
	});
	if (!schedule.loaded || schedule.enabled == null || offline) stg.disabled = true;
	schRow.appendChild(stg);
	sch.appendChild(schRow);

	// screen and lights: written through the same cloud channel the official app uses
	const LIGHT = [[255, 'Выкл', '#3a3f48'], [0, 'Белый', '#f4f4f4'], [1, 'Красный', '#ff4d5e'], [2, 'Оранжевый', '#ff9a3c'], [3, 'Жёлтый', '#ffd84a'], [4, 'Зелёный', '#3ddc84'], [5, 'Бирюзовый', '#2ee6d6'], [6, 'Синий', '#3d8bff'], [7, 'Фиолетовый', '#a66bff']];
	const setProps = async (props, okText) => {
		busyCmd++;
		try { await invoke('set_properties', { deviceId: String(s.deviceId), props }); toast(okText); return true; }
		catch (e) { toast(String(e), true); return false; }
		finally { busyCmd--; }
	};
	const scr = card(`<h3>Экран и подсветка <span class="beta">бета</span></h3><p class="sub">Команды идут тем же путём, что и в приложении Gendome. Это неофициальный способ: если Gendome его поменяет, раздел временно перестанет работать.</p>`);
	const lightPicker = (label, keys, cur) => {
		const r = h(`<div class="ctl-row" style="flex-direction:column;align-items:stretch;gap:10px"><div class="label">${label}</div><div class="swatches" style="gap:9px"></div></div>`);
		const box = r.querySelector('.swatches');
		for (const [v, name, c] of LIGHT) {
			const b = h(`<button class="swatch ${v === cur ? 'sel' : ''}" title="${name}" style="--c:${c};width:30px;height:30px"></button>`);
			if (v === 255) b.innerHTML = '<svg viewBox="0 0 24 24" style="width:16px;height:16px;margin:auto;fill:none;stroke:#fff;stroke-width:2"><path d="M6 6l12 12"/></svg>';
			b.disabled = offline;
			b.onclick = async () => {
				const prev = box.querySelector('.sel');
				box.querySelectorAll('.swatch').forEach((x) => x.classList.remove('sel')); b.classList.add('sel');
				const ok = await setProps(Object.fromEntries(keys.map((k) => [k, v])), `${t(label)}: ${t(name)}`);
				if (!ok) { b.classList.remove('sel'); prev?.classList.add('sel'); }
			};
			box.appendChild(b);
		}
		return r;
	};
	// the station drives both light strips together, so they share one picker
	scr.appendChild(lightPicker('Подсветка', ['181', '182'], s.topLight ?? s.bottomLight));
	const slide = (label, key, cur, min, max, unit, okFmt) => {
		const r = h(`<div class="ctl-row" style="flex-direction:column;align-items:stretch;gap:6px"><div class="label">${label}</div></div>`);
		const rg = range({ min, max, step: 1, value: cur ?? min, unit, onChange: (v) => setProps({ [key]: v }, okFmt(v)) });
		if (offline || cur == null) rg.querySelector('input').disabled = true;
		r.appendChild(rg);
		return r;
	};
	scr.appendChild(slide('Яркость подсветки', '25', s.lightBrightness, 0, 100, '%', (v) => t('Яркость подсветки: {0}%', v)));
	// the station turns its screen off at 0 % brightness, so on/off is brightness 0 ↔ the last level
	if (s.screenBrightness > 0) store.set('lastScreen', s.screenBrightness);
	const scrRow = h(`<div class="ctl-row"><div class="ctl-left"><div class="ctl-ico ${s.screenBrightness > 0 ? 'on' : ''}"><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="13" rx="2.5"/><path d="M8 21h8M12 17v4"/></svg></div><div><div class="label">${t('Экран станции')}</div><div class="hint">${t('Выключение = яркость 0 %')}</div></div></div></div>`);
	const scrTg = toggle(s.screenBrightness > 0, async (v, btn) => {
		btn.classList.add('busy');
		const level = v ? Math.max(10, store.get('lastScreen', 80)) : 0;
		const ok = await setProps({ 8: level }, t(v ? 'Экран включён' : 'Экран выключен'));
		btn.classList.remove('busy');
		if (!ok) btn.set(!v); else scrRow.querySelector('.ctl-ico').classList.toggle('on', v);
	});
	if (offline || s.screenBrightness == null) scrTg.disabled = true;
	scrRow.appendChild(scrTg);
	scr.appendChild(scrRow);
	scr.appendChild(slide('Яркость экрана', '8', s.screenBrightness, 0, 100, '%', (v) => t('Яркость экрана: {0}%', v)));
	scr.appendChild(slide('Экран гаснет через', '10', s.screenSleep, 0, 60, ' ' + t('мин'), (v) => t('Экран гаснет через {0} мин', v)));

	const grid = h('<div class="grid g2 stagger" style="align-items:start"></div>');
	const left = h('<div class="grid" style="align-content:start;grid-template-columns:minmax(0,1fr)"></div>');
	left.appendChild(outs); left.appendChild(sch);
	const right = h('<div class="grid" style="align-content:start;grid-template-columns:minmax(0,1fr)"></div>');
	right.appendChild(chg); right.appendChild(prot); right.appendChild(scr);
	grid.appendChild(left); grid.appendChild(right);
	el.appendChild(grid);
};

/* ------------------------------ battery ------------------------------ */
RENDER.battery = (el) => {
	el.innerHTML = '';
	const s = sum();
	el.appendChild(pageHead('Батарея', 'Напряжение ячеек LFP-батареи по данным станции', refreshBtn()));
	if (!s) return noData(el);
	const cells = s.cells || [];
	const top = h('<div class="grid g4 stagger"></div>');
	const max = cells.length ? Math.max(...cells) : null, min = cells.length ? Math.min(...cells) : null;
	top.appendChild(stat(ICON.cell, 'Заряд', s.soc != null ? `${s.soc}<small>%</small>` : '—', s.mode === 'charging' ? 'заряжается' : s.mode === 'discharging' ? 'разряжается' : 'ожидание'));
	top.appendChild(stat(ICON.bolt, 'Напряжение', s.packVoltage != null ? `${s.packVoltage.toFixed(2)}<small>${U.V}</small>` : '—', t('сумма {0} ячеек', cells.length), true));
	top.appendChild(stat(ICON.cell, 'Мин / макс', min != null ? `${min.toFixed(3)}<small>–${max.toFixed(3)} ${U.V}</small>` : '—', 'по ячейкам', true));
	top.appendChild(stat(ICON.shield, 'Разброс', s.cellDeltaMv != null ? `${s.cellDeltaMv}<small>${U.mV}</small>` : '—', s.cellDeltaMv == null ? '' : s.cellDeltaMv <= 30 ? 'отличная балансировка' : s.cellDeltaMv <= 80 ? 'в норме' : 'стоит понаблюдать', true));
	el.appendChild(top);

	const tC = (v) => (v == null ? '—' : `${Math.round(v * 10) / 10}<small>°C</small>`);
	const temps = h('<div class="grid g4 mt14 stagger"></div>');
	temps.appendChild(stat(ICON.cell, 'Батарея', tC(s.tempBattery), s.tempCellMin != null ? t('ячейки {0}–{1} °C', s.tempCellMin, s.tempCellMax) : '', true));
	temps.appendChild(stat(ICON.sun, 'Солнечный контроллер', tC(s.tempMppt), 'температура MPPT', true));
	temps.appendChild(stat(ICON.grid, 'Окружающая среда', tC(s.tempAmbient), 'датчик температуры станции', true));
	temps.appendChild(stat(ICON.bolt, 'Ток батареи', s.batteryCurrent != null ? `${s.batteryCurrent}<small>${t('А')}</small>` : '—', 'плюс — разряд, минус — заряд', true));
	el.appendChild(temps);

	const c = card(`<h3>Ячейки <span class="beta">бета</span></h3><p class="sub">Расшифровка неофициальная: Gendome не публикует описание этих полей. Шкала от 3,0 до 3,65 В.</p>`, 'mt14');
	if (!cells.length) c.appendChild(h('<p class="hint">Станция не передала напряжения ячеек.</p>'));
	else {
		const grid = h('<div class="cells"></div>');
		cells.forEach((v, i) => {
			const p = Math.max(4, Math.min(100, ((v - 3.0) / 0.65) * 100));
			const cls = v === max && max - min > 0.005 ? 'hi' : v === min && max - min > 0.005 ? 'lo' : '';
			grid.appendChild(h(`<div class="cell ${cls}"><div class="fill" style="height:${p}%"></div><div class="cn">#${i + 1}</div><div class="cv">${v.toFixed(3)}</div></div>`));
		});
		c.appendChild(grid);
	}
	el.appendChild(c);

	const diag = card(`<h3>${t('Диагностика')} <span class="beta">бета</span></h3><p class="sub">${t('Сигналы неисправностей, которые передаёт станция. Номера — коды из её протокола.')}</p>`, 'mt14');
	const F = s.faults || {};
	const groups = Object.keys(FAULT_NAMES).filter((k) => F[k]);
	if (!groups.length) diag.appendChild(h(`<p class="hint">${t('Станция не передала данные диагностики.')}</p>`));
	for (const k of groups) {
		const bits = F[k];
		diag.appendChild(h(`<div class="st-item ${bits.length ? 'bad' : 'on'}" style="margin-top:8px"><div class="ctl-ico">${bits.length ? ICON.warn : ICON.shield}</div><div class="t">${esc(t(FAULT_NAMES[k]))}<small>${bits.length ? esc(t('коды: {0}', bits.join(', '))) : ''}</small></div><span class="v">${bits.length ? t('есть сигнал') : t('в норме')}</span></div>`));
	}
	el.appendChild(diag);

	const dev = snap.devices?.find((d) => String(d.deviceId) === String(s.deviceId));
	const raw = dev?.rawProperties || {};
	const keys = Object.keys(raw).filter((k) => raw[k] !== '' && raw[k] != null).sort((a, b) => parseFloat(a) - parseFloat(b));
	const rc = card(`<h3>Все данные станции <span class="beta">для опытных</span></h3><p class="sub">Сырые точки данных, как их отдаёт облако. Пригодится, чтобы расшифровать новые поля.</p>`, 'mt14');
	const rg = h('<div class="raw-grid"></div>');
	for (const k of keys) rg.appendChild(h(`<div title="${esc(k)}: ${esc(raw[k])}"><span>${esc(k)}</span><b>${esc(raw[k])}</b></div>`));
	rc.appendChild(rg);
	el.appendChild(rc);
};

/* ------------------------------ history ------------------------------ */
const isLight = () => document.documentElement.classList.contains('light');
const SERIES_COLORS = () => (isLight() ? { in: '#1f8fc2', out: '#c97c14', soc: '#1f9e6e' } : { in: '#2fa8d8', out: '#d4891f', soc: '#2bb37f' });
const GAP_MS = 10 * 60 * 1000;
let histRange = store.get('histRange', 24);

/** Energy in Wh from power samples; gaps over 10 minutes are not counted. */
function energyWh(rows, key) {
	let wh = 0;
	for (let i = 1; i < rows.length; i++) {
		const dt = rows[i].t - rows[i - 1].t;
		if (dt > GAP_MS || rows[i - 1][key] == null) continue;
		wh += rows[i - 1][key] * (dt / 3600000);
	}
	return wh;
}
const fmtWh = (wh) => (wh >= 1000 ? `${(wh / 1000).toLocaleString(locale(), { maximumFractionDigits: 2 })} ${t('кВт·ч')}` : `${Math.round(wh)} ${t('Вт·ч')}`);

/** Line chart with a crosshair tooltip. series: [{ key, name, color }]; one y-axis, one unit. */
function lineChart(rows, series, { yMax, unit, height = 220, from, to }) {
	const W0 = 1000, H0 = height, L = 46, R = 12, T = 12, B = 26;
	const x = (tt) => L + ((tt - from) / (to - from)) * (W0 - L - R);
	const y = (v) => T + (1 - v / yMax) * (H0 - T - B);
	const ticks = 4;
	// the SVG stretches to the card width, so text is HTML on top of it (SVG text would stretch too)
	let grid = '', labels = '';
	const pctX = (px) => (px / W0) * 100, pctY = (py) => (py / H0) * 100;
	for (let i = 0; i <= ticks; i++) {
		const v = (yMax / ticks) * i;
		grid += `<line x1="${L}" x2="${W0 - R}" y1="${y(v)}" y2="${y(v)}" class="ch-grid"/>`;
		labels += `<span class="ch-axis ch-y" style="top:${pctY(y(v))}%;right:${100 - pctX(L - 8)}%">${Math.round(v).toLocaleString(locale())}</span>`;
	}
	const span = to - from;
	const step = span <= 6 * 3600e3 ? 3600e3 : span <= 24 * 3600e3 ? 4 * 3600e3 : 24 * 3600e3;
	for (let tt = Math.ceil(from / step) * step; tt <= to; tt += step) {
		const d = new Date(tt);
		const lab = step >= 24 * 3600e3 ? d.toLocaleDateString(locale(), { day: 'numeric', month: 'short' }) : d.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
		labels += `<span class="ch-axis ch-x" style="left:${pctX(x(tt))}%">${lab}</span>`;
	}
	let paths = '';
	for (const sr of series) {
		let d = '', prev = null;
		for (const r of rows) {
			const v = r[sr.key]; if (v == null) { prev = null; continue; }
			d += `${!prev || r.t - prev > GAP_MS ? 'M' : 'L'}${x(r.t).toFixed(1)},${y(Math.min(v, yMax)).toFixed(1)}`;
			prev = r.t;
		}
		paths += `<path d="${d}" fill="none" stroke="${sr.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`;
	}
	const legend = series.length > 1 ? `<div class="ch-legend">${series.map((sr) => `<span><i style="background:${sr.color}"></i>${esc(t(sr.name))}</span>`).join('')}</div>` : '';
	const wrap = h(`<div class="chart">${legend}<div class="ch-box"><svg viewBox="0 0 ${W0} ${H0}" preserveAspectRatio="none" style="height:${height}px">${grid}${paths}<line class="ch-cross" y1="${T}" y2="${H0 - B}" x1="0" x2="0" style="display:none"/></svg>${labels}<div class="ch-tip" hidden></div></div></div>`);
	const svg = wrap.querySelector('svg'), tip = wrap.querySelector('.ch-tip'), cross = wrap.querySelector('.ch-cross');
	const box = wrap.querySelector('.ch-box');
	box.addEventListener('pointermove', (e) => {
		if (!rows.length) return;
		const rc = svg.getBoundingClientRect();
		const px = ((e.clientX - rc.left) / rc.width) * W0;
		const tt = from + ((px - L) / (W0 - L - R)) * (to - from);
		let best = rows[0];
		for (const r of rows) if (Math.abs(r.t - tt) < Math.abs(best.t - tt)) best = r;
		if (Math.abs(best.t - tt) > GAP_MS) { tip.hidden = true; cross.style.display = 'none'; return; }
		cross.setAttribute('x1', x(best.t)); cross.setAttribute('x2', x(best.t)); cross.style.display = '';
		tip.innerHTML = `<div class="ch-tip-t">${new Date(best.t).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>` +
			series.map((sr) => `<div><i style="background:${sr.color}"></i>${esc(t(sr.name))}<b>${best[sr.key] == null ? '—' : `${Math.round(best[sr.key]).toLocaleString(locale())} ${unit}`}</b></div>`).join('');
		tip.hidden = false;
		const bx = box.getBoundingClientRect();
		const left = e.clientX - bx.left;
		tip.style.left = `${Math.min(left + 14, bx.width - tip.offsetWidth - 4)}px`;
		tip.style.top = '8px';
	});
	box.addEventListener('pointerleave', () => { tip.hidden = true; cross.style.display = 'none'; });
	return wrap;
}

RENDER.history = async (el) => {
	let rows = [];
	try { rows = (await invoke('get_history', { hours: histRange })) || []; } catch {}
	el.innerHTML = '';
	el.appendChild(pageHead('История', 'Копится на этом компьютере, пока Gendome Flick запущен. Хранится 7 дней.', seg([{ v: 6, label: t('6 ч') }, { v: 24, label: t('24 ч') }, { v: 168, label: t('7 дн') }], histRange, (v) => { histRange = v; store.set('histRange', v); RENDER.history(el); })));
	const to = Date.now(), from = to - histRange * 3600e3;
	if (rows.length < 2) {
		el.appendChild(card(`<h3>${t('Пока мало данных')}</h3><p class="sub" style="margin:0">${t('Графики появятся, когда приложение соберёт хотя бы несколько минут данных станции.')}</p>`));
		return;
	}
	const C = SERIES_COLORS();
	const tiles = h('<div class="grid g4 stagger"></div>');
	const socs = rows.map((r) => r.soc).filter((v) => v != null);
	tiles.appendChild(stat(ICON.plug, 'Получено от сети', fmtWh(energyWh(rows, 'grid')), t('за выбранный период')));
	tiles.appendChild(stat(ICON.sun, 'Получено от солнца', fmtWh(energyWh(rows, 'solar')), t('за выбранный период')));
	tiles.appendChild(stat(ICON.ac, 'Отдано нагрузке', fmtWh(energyWh(rows, 'out')), t('за выбранный период')));
	tiles.appendChild(stat(ICON.cell, 'Заряд', socs.length ? `${Math.min(...socs)}–${Math.max(...socs)}<small>%</small>` : '—', t('минимум и максимум')));
	el.appendChild(tiles);

	const c1 = card(`<h3>${t('Заряд')}, %</h3>`, 'mt14');
	c1.appendChild(lineChart(rows, [{ key: 'soc', name: 'Заряд', color: C.soc }], { yMax: 100, unit: '%', height: 180, from, to }));
	el.appendChild(c1);
	const maxP = Math.max(100, ...rows.map((r) => Math.max(r.in ?? 0, r.out ?? 0)));
	const nice = [200, 500, 1000, 1500, 2000, 3000, 4000, 6000].find((v) => v >= maxP) ?? Math.ceil(maxP / 1000) * 1000;
	const c2 = card(`<h3>${t('Мощность')}, ${U.W}</h3>`, 'mt14');
	c2.appendChild(lineChart(rows, [{ key: 'in', name: 'Вход', color: C.in }, { key: 'out', name: 'Выход', color: C.out }], { yMax: nice, unit: U.W, height: 220, from, to }));
	el.appendChild(c2);
};

/* ------------------------------ updates ------------------------------ */
let appVersion = '';
let updateInfo = null;
const semver = (v) => String(v).replace(/^v/, '').split(/[.-]/).map((x) => parseInt(x, 10) || 0);
const newerThan = (a, b) => { const x = semver(a); const y = semver(b); for (let i = 0; i < 3; i++) { if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0); } return false; };
async function checkUpdates(manual = false) {
	try {
		const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } });
		if (r.status === 404) { updateInfo = { newer: false }; if (manual) toast('Релизов пока нет'); return; }
		const j = await r.json();
		const asset = j.assets?.find((a) => /setup\.exe$/i.test(a.name)) ?? j.assets?.find((a) => /\.exe$/i.test(a.name));
		const was = updateInfo?.newer ? updateInfo.version : null;
		updateInfo = { version: j.tag_name.replace(/^v/, ''), newer: newerThan(j.tag_name, appVersion), url: asset?.browser_download_url ?? j.html_url, notes: j.body ?? '' };
		$('#updBadge').hidden = !updateInfo.newer;
		if (manual) toast(updateInfo.newer ? t('Доступна версия {0}', updateInfo.version) : 'У вас последняя версия');
		else if (updateInfo.newer && was !== updateInfo.version) {
			invoke('notify_user', { title: t('Вышло обновление Gendome Flick'), body: t('Версия {0}. Обновить можно в Настройках.', updateInfo.version) }).catch(() => {});
		}
	} catch { if (manual) toast('Не удалось проверить обновления', true); }
}
function releaseNotesHtml(body = '') {
	// only the first bullet list: the release notes start with what's new in this version
	const items = [];
	for (const l of body.split('\n')) {
		if (/^\s*-\s+/.test(l)) items.push(l.replace(/^\s*-\s+/, '').replace(/\*\*|`/g, ''));
		else if (l.trim() && items.length) break;
	}
	items.splice(6);
	return items.length ? `<ul class="update-notes">${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : '';
}
function updatesCard(el) {
	const up = card('<h3>Обновления</h3><p class="sub">Новые версии выходят на GitHub. Приложение проверяет их при запуске и каждые 6 часов, а ставит само, без удаления старой версии.</p>');
	const urow = h(`<div class="card-row" style="border:0;padding:0;margin:0"><div><div class="label">Версия <span class="num">${esc(appVersion || '—')}</span></div><div class="hint">${updateInfo ? (updateInfo.newer ? t('Доступна версия {0}', esc(updateInfo.version)) : 'У вас последняя версия') : 'Ещё не проверялось'}</div></div></div>`);
	const chk = h(`<button class="btn ghost sm">${ICON.refresh}Проверить</button>`);
	chk.onclick = async () => { chk.disabled = true; await checkUpdates(true); chk.disabled = false; RENDER.settings(el); };
	urow.appendChild(chk); up.appendChild(urow);
	if (updateInfo?.newer) {
		const box = h(`<div class="update-box"><div style="flex:1"><div class="label">${t('Вышла версия {0}', esc(updateInfo.version))}</div>${releaseNotesHtml(updateInfo.notes)}</div></div>`);
		const dl = h(`<button class="btn primary sm">Обновить</button>`);
		dl.onclick = async () => {
			if (!/\.exe$/i.test(updateInfo.url)) return invoke('open_url', { url: updateInfo.url });
			dl.disabled = true; dl.textContent = 'Скачиваю и устанавливаю…';
			try { await invoke('update_install', { url: updateInfo.url }); }
			catch (e) { toast(t('Не удалось обновить: {0}', e), true); dl.disabled = false; dl.textContent = 'Обновить'; }
		};
		box.appendChild(dl); up.appendChild(box);
	}
	return up;
}

/* ------------------------------ settings ------------------------------ */
async function saveSettings(patch) {
	settings = { ...settings, ...patch };
	try { settings = await invoke('set_settings', { settings }); } catch (e) { toast(String(e), true); }
}
RENDER.settings = async (el) => {
	if (!settings) { try { settings = await invoke('get_settings'); } catch { settings = {}; } }
	el.innerHTML = '';
	el.appendChild(pageHead('Настройки'));
	const grid = h('<div class="grid g2 stagger" style="align-items:start"></div>');
	const left = h('<div class="grid"></div>'); const right = h('<div class="grid"></div>');

	// account
	const p = snap.profile || {};
	const acc = card('<h3>Аккаунт Gendome</h3>');
	if (snap.loggedIn) {
		acc.appendChild(row(esc(p.email || p.username || 'Вход выполнен'), p.region ? t('Регион {0}', esc(p.region)) : '', (() => {
			const b = h('<button class="btn ghost sm">Выйти</button>');
			b.onclick = async () => {
				if (!(await confirmSheet('Выйти из аккаунта?', 'Приложение перестанет получать данные станции, пока вы снова не войдёте.', 'Выйти', true))) return;
				await invoke('logout').catch(() => {}); snap = { loggedIn: false, devices: [], summary: null }; rerender();
			};
			return b;
		})()));
		if ((snap.devices || []).length > 1) {
			const sel = h('<select class="textbox"></select>');
			for (const d of snap.devices) sel.appendChild(h(`<option value="${esc(d.deviceId)}" ${String(d.deviceId) === String(sum()?.deviceId) ? 'selected' : ''}>${esc(d.name || d.model || d.deviceId)}</option>`));
			sel.onchange = () => saveSettings({ deviceId: sel.value });
			acc.appendChild(row('Станция', 'Какую показывать в трее и на обзоре', sel));
		}
	} else {
		const b = h('<button class="btn primary sm">Войти</button>'); b.onclick = () => { go('home'); doLogin(); };
		acc.appendChild(row('Вход не выполнен', 'Нужен аккаунт Gendome', b));
	}
	left.appendChild(acc);

	// app
	const app = card('<h3>Приложение</h3>');
	let auto = false; try { auto = await invoke('autostart_get'); } catch {}
	app.appendChild(row('Запуск вместе с Windows', 'Сразу в трей, без окна', toggle(auto, async (v, b) => { try { b.set(await invoke('autostart_set', { enabled: v })); } catch (e) { b.set(!v); toast(String(e), true); } })));
	const langSel = h(`<select class="textbox" style="min-width:170px">${LANGS.map(([c, n]) => `<option value="${c}" ${c === lang ? 'selected' : ''}>${n}</option>`).join('')}</select>`);
	langSel.onchange = () => { setLang(langSel.value); location.reload(); };
	app.appendChild(row('Язык интерфейса', 'Окно перезапустится', langSel));
	app.appendChild(row('Закрытие окна сворачивает в трей', 'Иначе крестик закрывает приложение', toggle(settings.closeToTray !== false, (v) => saveSettings({ closeToTray: v }))));
	const pollSeg = seg([{ v: 60, label: '1 мин' }, { v: 120, label: '2 мин' }, { v: 300, label: '5 мин' }], settings.pollSecs || 60, (v) => saveSettings({ pollSecs: v }));
	app.appendChild(row('Обновлять данные', 'Чаще раза в минуту облако не даёт', pollSeg));
	const quit = h('<button class="btn danger sm">Закрыть</button>'); quit.onclick = () => invoke('app_quit');
	app.appendChild(row('Закрыть Gendome Flick', 'Значок исчезнет из трея', quit));
	left.appendChild(app);
	left.appendChild(updatesCard(el));

	// notifications
	const nt = card('<h3>Уведомления</h3><p class="sub">Приходят, даже когда окно закрыто и приложение в трее</p>');
	nt.appendChild(row('Пропала / вернулась сеть <span class="beta">бета</span>', 'По напряжению на входе станции', toggle(settings.notifyGrid !== false, (v) => saveSettings({ notifyGrid: v }))));
	nt.appendChild(row('Низкий заряд', t('Когда заряд опускается ниже {0}%', settings.lowThreshold ?? 20), toggle(settings.notifyLow !== false, (v) => saveSettings({ notifyLow: v }))));
	const thr = range({ min: 5, max: 60, step: 5, value: settings.lowThreshold ?? 20, unit: '%', onChange: (v) => { saveSettings({ lowThreshold: v }); RENDER.settings(el); } });
	const thrRow = h('<div class="card-row"></div>'); thrRow.appendChild(thr); nt.appendChild(thrRow);
	nt.appendChild(row('Станция полностью заряжена', '', toggle(!!settings.notifyFull, (v) => saveSettings({ notifyFull: v }))));
	nt.appendChild(row('Станция не на связи', 'Нет Wi-Fi или интернета у станции', toggle(settings.notifyOffline !== false, (v) => saveSettings({ notifyOffline: v }))));
	right.appendChild(nt);

	// local API
	let info = {}; try { info = await invoke('api_info'); } catch {}
	const api = card('<h3>Для виджетов и плагинов</h3><p class="sub">Rainmeter и Stream Dock берут данные у Gendome Flick, без своего входа в облако. Доступно только на этом компьютере.</p>');
	api.appendChild(row('Локальный API', info.error ? esc(info.error) : 'Данные станции для виджетов', toggle(settings.apiEnabled !== false, (v) => saveSettings({ apiEnabled: v }))));
	api.appendChild(row('Управление из плагинов', 'Stream Dock может включать выходы, подсветку и экран. Доступ только по ключу, который знают плагины на этом ПК.', toggle(settings.apiControl !== false, (v) => saveSettings({ apiControl: v }))));
	const urlRow = h(`<div class="card-row"><div class="api-url"><span class="code">${esc(info.url || '')}</span></div></div>`);
	const cp = h(`<button class="icon-btn" title="Скопировать">${ICON.copy}</button>`);
	cp.onclick = () => navigator.clipboard?.writeText(info.url || '').then(() => toast('Адрес скопирован'), () => toast('Не удалось скопировать', true));
	urlRow.appendChild(cp);
	api.appendChild(urlRow);
	right.appendChild(api);

	// appearance
	const l = look();
	const ap = card('<h3>Внешний вид</h3>');
	ap.appendChild(row('Тема', '', seg([{ v: 'dark', label: 'Тёмная' }, { v: 'light', label: 'Светлая' }, { v: 'system', label: 'Системная' }], l.theme, (v) => setLook({ theme: v }))));
	ap.appendChild(row('Цвет фона', '', seg([{ v: 'indigo', label: 'Индиго' }, { v: 'night', label: 'Ночь' }, { v: 'flat', label: 'Ровный' }], look().palette, (v) => setLook({ palette: v }))));
	ap.appendChild(row('Фон', '', seg([{ v: 'flow', label: 'Поток' }, { v: 'aurora', label: 'Сияние' }, { v: 'pulse', label: 'Пульс' }, { v: 'orbit', label: 'Орбита' }], l.bg, (v) => setLook({ bg: v })), 'glow-only'));
	const tintR = h('<div class="card-row"><div class="label" style="min-width:150px">Затемнение</div></div>'); tintR.appendChild(range({ min: 0, max: 90, value: l.tint, unit: '%', onInput: (v) => setLook({ tint: v }) })); ap.appendChild(tintR);
	const glowR = h('<div class="card-row glow-only"><div class="label" style="min-width:150px">Свечение фона</div></div>'); glowR.appendChild(range({ min: 0, max: 150, value: l.glow, unit: '%', onInput: (v) => setLook({ glow: v }) })); ap.appendChild(glowR);
	left.appendChild(ap);

	// about
	const ver = appVersion;
	const ab = card(`<div class="about"><img src="assets/logo.png" alt=""><div><div class="t">Gendome Flick ${ver ? `<span class="hint" style="font-size:13px">v${esc(ver)}</span>` : ''}</div><div class="hint">Монитор и пульт для зарядной станции Gendome.</div><div class="author">Создал <span class="link author-link" data-url="https://github.com/sergvo1kov" title="github.com/sergvo1kov">${ICON.gh}Сергей Волков</span></div></div></div>`);
	ab.appendChild(h('<p class="hint" style="margin:14px 0 0">Неофициальное приложение, не связано с Gendome. Использует облачный API, который Gendome открыл для Home Assistant.</p>'));

	grid.appendChild(left); grid.appendChild(right);
	el.appendChild(grid);
	ab.classList.add('mt14');
	el.appendChild(ab);
	$$('[data-url]', el).forEach((a) => (a.onclick = () => invoke('open_url', { url: a.dataset.url }).catch(() => {})));
};

/* Pages are rebuilt off-screen and swapped in at once, keeping the scroll position:
   a refresh, a button or new data must never throw the page back to the top. */
for (const name of Object.keys(RENDER)) {
	const build = RENDER[name];
	RENDER[name] = async (target, entering) => {
		const el = target._real || target;
		const top = entering ? 0 : el.scrollTop;
		const shadow = el.cloneNode(false);
		shadow._real = el;
		await build(shadow, entering);
		el.replaceChildren(...shadow.childNodes);
		el.scrollTop = top;
	};
}

/* ============================== data flow ============================== */
function rerender() {
	updateChrome();
	updateOffline();
	const el = $(`#page-${page}`);
	// don't yank controls from under the user while a command runs or a slider is held
	if (page === 'control' && (busyCmd || document.activeElement?.matches?.('input[type=range]'))) return;
	if (page === 'settings') return; // settings don't depend on live data
	RENDER[page]?.(el, false);
}
function onSnapshot(s) {
	const prevDev = sum()?.deviceId;
	snap = s || snap;
	if (!snap.loggedIn) { schedule = { loaded: false, enabled: null, error: '' }; }
	if (sum()?.deviceId !== prevDev) schedule = { loaded: false, enabled: null, error: '' };
	refreshing = false;
	rerender();
}

async function boot() {
	startAutoTranslate(document.body);
	if (isTauri) {
		invoke('set_strings', { strings: nativeStrings() }).catch(() => {});
		await T.event.listen('snapshot', (e) => onSnapshot(e.payload));
		try { onSnapshot(await invoke('get_snapshot')); } catch {}
	} else {
		snap = { loggedIn: false, loading: false, devices: [], summary: null };
	}
	go('home', true);
	requestAnimationFrame(moveIndicator);
	window.addEventListener('resize', moveIndicator);
	if (isTauri) {
		try { appVersion = await T.app.getVersion(); } catch {}
		setTimeout(() => checkUpdates(false), 4000);
		setInterval(() => checkUpdates(false), 6 * 3600 * 1000);
	}
	setInterval(updateChrome, 30000);
}
boot();
