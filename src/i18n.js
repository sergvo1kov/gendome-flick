// Gendome Flick — translations. Russian strings are the keys; every other language maps them.
import en from './lang/en.js';
import uk from './lang/uk.js';
import pl from './lang/pl.js';
import es from './lang/es.js';
import it from './lang/it.js';
import zh from './lang/zh.js';
import ja from './lang/ja.js';
import ko from './lang/ko.js';

export const LANGS = [
	['ru', 'Русский'], ['uk', 'Українська'], ['en', 'English'], ['pl', 'Polski'], ['es', 'Español'],
	['it', 'Italiano'], ['zh', '中文'], ['ja', '日本語'], ['ko', '한국어'],
];
const DICTS = { en, uk, pl, es, it, zh, ja, ko };
const LOCALES = { ru: 'ru-RU', uk: 'uk-UA', en: 'en-GB', pl: 'pl-PL', es: 'es-ES', it: 'it-IT', zh: 'zh-CN', ja: 'ja-JP', ko: 'ko-KR' };

function detect() {
	try { const saved = JSON.parse(localStorage.getItem('gf.lang') ?? 'null'); if (saved && (saved === 'ru' || DICTS[saved])) return saved; } catch {}
	const nav = (navigator.languages?.[0] ?? navigator.language ?? 'en').slice(0, 2).toLowerCase();
	if (nav === 'ru' || DICTS[nav]) return nav;
	if (nav === 'be' || nav === 'kk') return 'ru';
	return 'en';
}
export const lang = detect();
export const locale = () => LOCALES[lang] ?? 'en-GB';
export function setLang(code) { try { localStorage.setItem('gf.lang', JSON.stringify(code)); } catch {} }

/** Translate a Russian source string; {0}, {1}… are replaced by the arguments. */
export function t(s, ...args) {
	let r = s;
	if (lang !== 'ru') r = DICTS[lang]?.[s] ?? en[s] ?? s;
	return args.length ? r.replace(/\{(\d+)\}/g, (m, i) => (args[i] !== undefined ? args[i] : m)) : r;
}

const CYR = /[А-Яа-яЁёІіЇїЄєҐґ]/;
function translateNode(n) {
	if (n.nodeType === 3) {
		const v = n.nodeValue; if (!v || !CYR.test(v)) return;
		const k = v.trim(); const r = t(k);
		if (r !== k) n.nodeValue = v.replace(k, r);
		return;
	}
	if (n.nodeType !== 1 || n.tagName === 'SCRIPT' || n.tagName === 'STYLE' || n.tagName === 'OPTION') return;
	for (const a of ['title', 'placeholder', 'aria-label']) {
		const v = n.getAttribute?.(a); if (v && CYR.test(v)) { const r = t(v); if (r !== v) n.setAttribute(a, r); }
	}
	for (const c of n.childNodes) translateNode(c);
}
/** Translate the static UI and everything rendered later (pages, dialogs, toasts). */
export function startAutoTranslate(root = document.body) {
	document.documentElement.lang = lang;
	if (lang === 'ru') return;
	translateNode(root);
	new MutationObserver((list) => {
		for (const m of list) {
			if (m.type === 'characterData') translateNode(m.target);
			else m.addedNodes.forEach(translateNode);
		}
	}).observe(root, { childList: true, subtree: true, characterData: true });
}

// Strings the native side (tray, notifications, errors, login page) shows.
const NATIVE = [
	'Открыть Gendome Flick', 'Обновить', 'Закрыть программу',
	'Станция не на связи', 'Gendome перестала отвечать облаку: нет Wi-Fi или интернета.', 'Станция снова на связи', 'Данные Gendome опять обновляются.',
	'Пропала сеть', 'Станция больше не получает питание от сети.', 'Заряд {0}%.', 'Сеть вернулась', 'На вход станции снова пришло напряжение.',
	'Низкий заряд станции', 'Осталось {0}%.', 'Станция заряжена',
	'Нужно войти в аккаунт Gendome', 'Вход в Gendome недействителен: {0}', 'Облако Gendome просит запрашивать реже, подождите минуту',
	'Некорректный идентификатор устройства', 'Нет связи с сервером входа Gendome: {0}', 'Ошибка входа (HTTP {0}) {1}', 'Нет связи с облаком Gendome: {0}',
	'Нет прав на это действие: {0}', 'Облако Gendome: HTTP {0} {1}', 'Ошибка облака {0}', 'Облако Gendome не отвечает', 'Неизвестная команда',
	'станция не ответила', 'команда отклонена', 'команда не выполнена', 'Станция: {0}', 'Станция не подтвердила команду за 30 секунд', 'Облако не вернуло номер команды',
	'Порт {0} занят другой программой (может, запущен Home Assistant?). Закройте её и попробуйте снова.',
	'Готово! Можно закрыть эту вкладку и вернуться в Gendome Flick.', 'Gendome Flick ждёт ответ от Gendome…', 'Вход не выполнен. Вернитесь в Gendome Flick и попробуйте снова.',
	'Код входа не пришёл за 5 минут. Попробуйте ещё раз.', 'Вход отклонён в Gendome.', 'Gendome вернул ошибку: {0}', 'Ошибка ожидания входа',
	'{0} ч {1} мин', '{0} мин', '{0} Вт', 'Gendome Flick — войдите в аккаунт Gendome', 'не на связи', 'заряжается, ещё {0}', 'заряжается',
	'разряжается, хватит на {0}', 'разряжается', 'ожидание', '{0}: {1}, {2}\nВход {3} · Выход {4}',
	'Порт {0} занят: {1}', 'Не удалось открыть браузер: {0}', 'Разрешены только https-ссылки', 'Недопустимый адрес обновления',
	'Не удалось скачать обновление: {0}', 'Скачанный файл не похож на установщик', 'Не удалось запустить установщик: {0}',
	'Облако Gendome не приняло эту команду от Gendome Flick: {0}',
];
export function nativeStrings() {
	const out = {};
	if (lang === 'ru') return out;
	for (const k of NATIVE) out[k] = t(k);
	return out;
}
